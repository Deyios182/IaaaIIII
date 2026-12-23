import * as THREE from 'three';

interface MeshDeformState {
  mesh: THREE.Mesh;
  origPositions: Float32Array;
  currentOffsets: Float32Array;
  velocities: Float32Array;
  hipsBindMatrix: THREE.Matrix4 | null;
  softRadius: number;
  active: boolean;
}

const _deformStates = new WeakMap<THREE.Mesh, MeshDeformState>();
const _activeMeshes = new Set<MeshDeformState>();

const _tmpVec = new THREE.Vector3();
const _tmpLocalHit = new THREE.Vector3();
const _tmpBindCenter = new THREE.Vector3();
const _tmpDeltaLocal = new THREE.Vector3();
const _tmpBindDelta = new THREE.Vector3();
const _tmpHipsWorldQuat = new THREE.Quaternion();
const _tmpHipsBindQuat = new THREE.Quaternion();
const _tmpMat4 = new THREE.Matrix4();

function getRootObject(bone: THREE.Object3D): THREE.Object3D {
  let curr: THREE.Object3D = bone;
  while (curr.parent && !(curr.parent as any).isScene) {
    curr = curr.parent;
  }
  return curr;
}

function getOrCreateMeshState(mesh: THREE.Mesh, hipsBone: THREE.Bone): MeshDeformState | null {
  const existing = _deformStates.get(mesh);
  if (existing) return existing;

  const geom = mesh.geometry;
  const posAttr = geom?.attributes?.position;
  if (!posAttr || !(posAttr.array instanceof Float32Array)) return null;

  let hipsBindMatrix: THREE.Matrix4 | null = null;
  let softRadius = 0.22;

  const skinned = mesh as THREE.SkinnedMesh;
  if (skinned.isSkinnedMesh && skinned.skeleton) {
    const bones = skinned.skeleton.bones;
    const inverses = skinned.skeleton.boneInverses;
    const hipsIdx = bones.indexOf(hipsBone);
    if (hipsIdx !== -1 && inverses[hipsIdx]) {
      hipsBindMatrix = inverses[hipsIdx].clone().invert();
    } else {
      // Buscar por nombre similar si el skeleton pertenece a otro grupo/clon
      const targetName = hipsBone.name.toLowerCase();
      const altIdx = bones.findIndex(b => b.name.toLowerCase() === targetName);
      if (altIdx !== -1 && inverses[altIdx]) {
        hipsBindMatrix = inverses[altIdx].clone().invert();
      }
    }

    // Estimar escala del modelo en bind-pose mediante distancia pelvis -> cabeza/muslo o boundingBox
    if (!geom.boundingBox) geom.computeBoundingBox();
    if (geom.boundingBox) {
      const size = new THREE.Vector3();
      geom.boundingBox.getSize(size);
      // ~11% de la altura del cuerpo es un radio anatómico ideal para un glúteo individual
      if (size.y > 0.01) {
        softRadius = Math.max(0.08, size.y * 0.115);
      }
    }
  } else {
    if (!geom.boundingBox) geom.computeBoundingBox();
    if (geom.boundingBox) {
      const size = new THREE.Vector3();
      geom.boundingBox.getSize(size);
      if (size.y > 0.01) {
        softRadius = Math.max(0.08, size.y * 0.115);
      }
    }
  }

  const len = posAttr.array.length;
  const state: MeshDeformState = {
    mesh,
    origPositions: new Float32Array(posAttr.array),
    currentOffsets: new Float32Array(len),
    velocities: new Float32Array(len),
    hipsBindMatrix,
    softRadius,
    active: false,
  };
  _deformStates.set(mesh, state);
  return state;
}

function collectCandidateMeshes(hipsBone: THREE.Bone): THREE.Mesh[] {
  const root = getRootObject(hipsBone);
  const result: THREE.Mesh[] = [];
  root.traverse((obj: any) => {
    if (!obj.isMesh || !obj.visible) return;
    const n = (obj.name || '').toLowerCase();
    // Excluir hitbox meshes, armas, props y overlays faciales
    if (
      n.includes('hitbox') ||
      n.includes('weapon') ||
      n.includes('facialoverlay') ||
      n === 'mmd_secondary_weapon'
    ) {
      return;
    }
    if (obj.geometry?.attributes?.position) {
      result.push(obj as THREE.Mesh);
    }
  });
  return result;
}

/**
 * Aplica deformación elástica suave + apachurrado volumétrico (squish & bulge)
 * directamente a los vértices de pechos o glúteos para modelos sin huesos dedicados.
 */
export function applySoftMassDeform(
  anchorBone: THREE.Bone,
  hitboxWorldPos: THREE.Vector3,
  worldDelta: THREE.Vector3,
  isImmediateImpulse: boolean = false,
  isSqueeze: boolean = false
): void {
  if (!anchorBone) return;

  anchorBone.updateWorldMatrix(true, false);
  anchorBone.getWorldQuaternion(_tmpHipsWorldQuat);

  // Coordenada del hitbox relativa al hueso ancla (hips o spine/chest)
  _tmpLocalHit.copy(hitboxWorldPos);
  anchorBone.worldToLocal(_tmpLocalHit);

  // Delta en espacio local del hueso ancla
  _tmpDeltaLocal.copy(worldDelta).applyQuaternion(_tmpHipsWorldQuat.clone().invert());

  // Vector normal hacia afuera del cuerpo desde el ancla al hitbox (para efecto apachurrar/abultar)
  const _outwardDir = _tmpLocalHit.clone().normalize();

  const meshes = collectCandidateMeshes(anchorBone);
  for (const mesh of meshes) {
    const state = getOrCreateMeshState(mesh, anchorBone);
    if (!state || !state.hipsBindMatrix) continue;

    // Convertir posición del hitbox desde espacio ancla al bind-pose de esta malla
    _tmpBindCenter.copy(_tmpLocalHit).applyMatrix4(state.hipsBindMatrix);

    // Convertir delta y dirección saliente desde espacio ancla al bind-pose de esta malla
    _tmpHipsBindQuat.setFromRotationMatrix(state.hipsBindMatrix);
    _tmpBindDelta.copy(_tmpDeltaLocal).applyQuaternion(_tmpHipsBindQuat);
    const bindOutward = _outwardDir.clone().applyQuaternion(_tmpHipsBindQuat).normalize();

    // Desplazamiento contenido y realista (evita conos o efecto "pellizco")
    const maxShift = state.softRadius * 0.24;
    if (_tmpBindDelta.length() > maxShift) {
      _tmpBindDelta.setLength(maxShift);
    }

    const posAttr = mesh.geometry.attributes.position;
    const arr = posAttr.array as Float32Array;
    const orig = state.origPositions;
    const offsets = state.currentOffsets;
    const vels = state.velocities;
    const r = state.softRadius * 1.05;
    const rSq = r * r;
    const dragMag = _tmpBindDelta.length();
    // Aislar hemisferio izquierdo/derecho para poder separar una nalga o apretar un pecho sin arrastrar el otro lado
    const hasSideBias = Math.abs(_tmpBindCenter.x) > state.softRadius * 0.12;
    const sideSign = _tmpBindCenter.x >= 0 ? 1 : -1;
    let modified = false;

    for (let i = 0; i < arr.length; i += 3) {
      // No cruzar la hendidura central: mantiene fija la otra nalga/pecho al separar o apretar una sola
      if (hasSideBias && orig[i] * sideSign < -state.softRadius * 0.02) continue;

      const dx = orig[i] - _tmpBindCenter.x;
      const dy = orig[i + 1] - _tmpBindCenter.y;
      const dz = orig[i + 2] - _tmpBindCenter.z;
      const distSq = dx * dx + dy * dy + dz * dz;
      if (distSq >= rSq) continue;

      let cleftFactor = 1.0;
      if (hasSideBias) {
        const distFromMidline = orig[i] * sideSign;
        cleftFactor = THREE.MathUtils.clamp(distFromMidline / (state.softRadius * 0.18), 0.0, 1.0);
      }

      const dist = Math.sqrt(distSq);
      const normDist = dist / r;
      // Perfil de palma ancha (meseta suave en lugar de pico agudo tipo pellizco)
      const baseCos = 0.5 * (1 + Math.cos(Math.PI * normDist));
      const weight = Math.pow(baseCos, 0.68) * cleftFactor;

      // Efecto apretón volumétrico contenido:
      // Hundimiento suave bajo la mano y ligero redondeo alrededor sin exagerar la malla
      let bulgeX = 0, bulgeY = 0, bulgeZ = 0;
      if (dist > 0.0001 && (isSqueeze || dragMag > 0.0005)) {
        const pressDepth = state.softRadius * (isSqueeze ? 0.085 : 0.05) * cleftFactor;
        const ringBulge = Math.sin(normDist * Math.PI) * (isSqueeze ? 0.12 : 0.07) * (dragMag + state.softRadius * 0.12) * cleftFactor;
        const invDist = 1 / dist;
        bulgeX = dx * invDist * ringBulge - bindOutward.x * weight * pressDepth;
        bulgeY = dy * invDist * ringBulge - bindOutward.y * weight * pressDepth;
        bulgeZ = dz * invDist * ringBulge - bindOutward.z * weight * pressDepth;
      }

      if (isImmediateImpulse) {
        vels[i] += _tmpBindDelta.x * weight * 0.45;
        vels[i + 1] += _tmpBindDelta.y * weight * 0.45;
        vels[i + 2] += _tmpBindDelta.z * weight * 0.45;
      } else {
        const targetOx = _tmpBindDelta.x * weight + bulgeX;
        const targetOy = _tmpBindDelta.y * weight + bulgeY;
        const targetOz = _tmpBindDelta.z * weight + bulgeZ;
        offsets[i] = THREE.MathUtils.lerp(offsets[i], targetOx, 0.5);
        offsets[i + 1] = THREE.MathUtils.lerp(offsets[i + 1], targetOy, 0.5);
        offsets[i + 2] = THREE.MathUtils.lerp(offsets[i + 2], targetOz, 0.5);
        arr[i] = orig[i] + offsets[i];
        arr[i + 1] = orig[i + 1] + offsets[i + 1];
        arr[i + 2] = orig[i + 2] + offsets[i + 2];
      }
      modified = true;
    }

    if (modified) {
      state.active = true;
      _activeMeshes.add(state);
      posAttr.needsUpdate = true;
    }
  }
}

export const applySoftButtDeform = applySoftMassDeform;

/**
 * Actualiza el resorte elástico de todos los vértices deformados al soltar o tras un golpe.
 */
export function updateSoftDeformSprings(delta: number): void {
  if (_activeMeshes.size === 0) return;

  const dt = Math.min(Math.max(delta, 0.001), 0.05);
  const stiffness = 140;
  const damping = 0.84;

  for (const state of Array.from(_activeMeshes)) {
    const posAttr = state.mesh.geometry?.attributes?.position;
    if (!posAttr) {
      _activeMeshes.delete(state);
      continue;
    }

    const arr = posAttr.array as Float32Array;
    const orig = state.origPositions;
    const offsets = state.currentOffsets;
    const vels = state.velocities;
    let maxEnergySq = 0;

    for (let i = 0; i < arr.length; i++) {
      const ox = offsets[i];
      const vx = vels[i];
      if (ox === 0 && vx === 0) continue;

      const accel = -ox * stiffness;
      const newVel = (vx + accel * dt) * damping;
      const newOff = ox + newVel * dt;

      if (Math.abs(newOff) < 0.00015 && Math.abs(newVel) < 0.0005) {
        offsets[i] = 0;
        vels[i] = 0;
        arr[i] = orig[i];
      } else {
        offsets[i] = newOff;
        vels[i] = newVel;
        arr[i] = orig[i] + newOff;
        const e = newOff * newOff + newVel * newVel;
        if (e > maxEnergySq) maxEnergySq = e;
      }
    }

    posAttr.needsUpdate = true;
    if (maxEnergySq === 0) {
      state.active = false;
      _activeMeshes.delete(state);
    }
  }
}

export function resetAllSoftDeforms(): void {
  for (const state of Array.from(_activeMeshes)) {
    const posAttr = state.mesh.geometry?.attributes?.position;
    if (posAttr) {
      (posAttr.array as Float32Array).set(state.origPositions);
      posAttr.needsUpdate = true;
    }
    state.currentOffsets.fill(0);
    state.velocities.fill(0);
    state.active = false;
    _activeMeshes.delete(state);
  }
}
