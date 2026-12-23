import * as THREE from 'three';

export interface VideoPoseProgress {
  progress: number; // 0 a 100
  status: string;
}

export interface EulerAngles {
  x: number;
  y: number;
  z: number;
}

export interface MocapPose {
  upperBody: EulerAngles;
  head: EulerAngles;
  leftArm: EulerAngles;
  leftElbow: EulerAngles;
  rightArm: EulerAngles;
  rightElbow: EulerAngles;
  leftLeg: EulerAngles;
  leftKnee: EulerAngles;
  rightLeg: EulerAngles;
  rightKnee: EulerAngles;
  mouthOpen: number; // 0..1
  blink: number;     // 0..1
}

export interface MocapFrame {
  time: number; // segundos desde inicio
  pose: MocapPose;
}

export interface MocapEditOptions {
  trimStartPct: number; // 0..100
  trimEndPct: number;   // 0..100
  smoothing: number;    // 0..1 (0 = crudo, 0.8 = muy suave)
  intensity: number;    // 0.3..1.6
  mirror: boolean;
  speed: number;        // 0.5..2.0
}

export const DEFAULT_MOCAP_EDIT: MocapEditOptions = {
  trimStartPct: 0,
  trimEndPct: 100,
  smoothing: 0.45,
  intensity: 1.0,
  mirror: false,
  speed: 1.0,
};

export function createNeutralPose(): MocapPose {
  return {
    upperBody: { x: 0, y: 0, z: 0 },
    head: { x: 0, y: 0, z: 0 },
    leftArm: { x: 0, y: 0, z: 0 },
    leftElbow: { x: 0, y: 0, z: 0 },
    rightArm: { x: 0, y: 0, z: 0 },
    rightElbow: { x: 0, y: 0, z: 0 },
    leftLeg: { x: 0, y: 0, z: 0 },
    leftKnee: { x: 0, y: 0, z: 0 },
    rightLeg: { x: 0, y: 0, z: 0 },
    rightKnee: { x: 0, y: 0, z: 0 },
    mouthOpen: 0,
    blink: 0,
  };
}

// Shift-JIS exacto para nombres de huesos y morphs MMD
const MMD_BONE_BYTES: Record<string, number[]> = {
  upperBody: [0x8f, 0xe3, 0x94, 0xbc, 0x90, 0x67], // 上半身
  head: [0x93, 0xaa],                               // 頭
  leftArm: [0x8d, 0xb6, 0x98, 0x72],               // 左腕
  leftElbow: [0x8d, 0xb6, 0x82, 0xd0, 0x82, 0xb6], // 左ひじ
  rightArm: [0x89, 0x45, 0x98, 0x72],              // 右腕
  rightElbow: [0x89, 0x45, 0x82, 0xd0, 0x82, 0xb6],// 右ひじ
  leftLeg: [0x8d, 0xb6, 0x91, 0xab],               // 左足
  leftKnee: [0x8d, 0xb6, 0x82, 0xd0, 0x82, 0xb4],  // 左ひざ
  rightLeg: [0x89, 0x45, 0x91, 0xab],              // 右足
  rightKnee: [0x89, 0x45, 0x82, 0xd0, 0x82, 0xb4], // 右ひざ
};

const MMD_MORPH_BYTES: Record<string, number[]> = {
  mouthOpen: [0x82, 0xa0],                         // あ
  blink: [0x82, 0xdc, 0x82, 0xce, 0x82, 0xbd, 0x82, 0xab], // まばたき
};

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function loadScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) {
      resolve();
      return;
    }
    const s = document.createElement('script');
    s.src = src;
    s.crossOrigin = 'anonymous';
    s.onload = () => resolve();
    s.onerror = () => reject(new Error(`No se pudo cargar ${src}`));
    document.head.appendChild(s);
  });
}

export async function ensureHolistic(): Promise<any> {
  if (!(window as any).Holistic) {
    await loadScript('https://cdn.jsdelivr.net/npm/@mediapipe/holistic/holistic.js');
  }
  const HolisticCtor = (window as any).Holistic;
  if (!HolisticCtor) throw new Error('MediaPipe Holistic no disponible.');

  const holistic = new HolisticCtor({
    locateFile: (file: string) => `https://cdn.jsdelivr.net/npm/@mediapipe/holistic/${file}`,
  });
  holistic.setOptions({
    modelComplexity: 1,
    smoothLandmarks: true,
    enableSegmentation: false,
    refineFaceLandmarks: false,
    minDetectionConfidence: 0.5,
    minTrackingConfidence: 0.5,
  });
  return holistic;
}

/**
 * Convierte MediaPipe Holistic results (poseLandmarks + faceLandmarks)
 * en ángulos anatómicos locales limpios (sin flips ni gimbal lock).
 */
export function solvePoseFromHolistic(results: any): MocapPose | null {
  const lm = results?.poseLandmarks;
  if (!lm || lm.length < 29) return null;

  const pose = createNeutralPose();

  const lSh = lm[11], rSh = lm[12];
  const lElb = lm[13], rElb = lm[14];
  const lWri = lm[15], rWri = lm[16];
  const lHip = lm[23], rHip = lm[24];
  const lKnee = lm[25], rKnee = lm[26];
  const lAnk = lm[27], rAnk = lm[28];
  const nose = lm[0], lEar = lm[7], rEar = lm[8];

  const shCenterX = (lSh.x + rSh.x) * 0.5;
  const shCenterY = (lSh.y + rSh.y) * 0.5;
  const shCenterZ = (lSh.z + rSh.z) * 0.5;
  const hipCenterX = (lHip.x + rHip.x) * 0.5;
  const hipCenterY = (lHip.y + rHip.y) * 0.5;
  const hipCenterZ = (lHip.z + rHip.z) * 0.5;

  // 1. Torso (corrigiendo aspect ratio 16:9 de video/webcam)
  const aspect = 16 / 9;
  const torsoTiltZ = Math.atan2(lSh.y - rSh.y, (lSh.x - rSh.x) * aspect);
  const torsoYaw = clamp((rSh.z - lSh.z) * 1.2, -0.7, 0.7);
  const torsoPitch = clamp((shCenterZ - hipCenterZ) * -1.0, -0.5, 0.6);
  pose.upperBody = {
    x: torsoPitch,
    y: torsoYaw,
    z: clamp(-torsoTiltZ * 0.75, -0.5, 0.5),
  };

  // 2. Cabeza
  const earDx = (lEar.x - rEar.x) * aspect;
  const earDy = lEar.y - rEar.y;
  const headRoll = clamp(-Math.atan2(earDy, Math.abs(earDx) + 0.001) * 0.85, -0.55, 0.55);
  const headYaw = clamp(((nose.x - shCenterX) / (Math.abs(lSh.x - rSh.x) + 0.05)) * -1.15, -0.85, 0.85);
  const headPitch = clamp(((nose.y - shCenterY) + 0.18) * 1.8, -0.55, 0.55);
  pose.head = { x: headPitch, y: headYaw, z: headRoll };

  // 3. Brazos (regla de mano derecha en Three.js/MMD: modelo mira a +Z, brazo izq apunta a +X, brazo der a -X)
  // - Brazo izq (+X): +Z sube, -Y lleva hacia adelante/pecho. Codo izq: -Y dobla hacia adelante/adentro.
  // - Brazo der (-X): -Z sube, +Y lleva hacia adelante/pecho. Codo der: +Y dobla hacia adelante/adentro.
  const shoulderW = Math.max(0.12, Math.abs(lSh.x - rSh.x));

  if ((lElb.visibility ?? 1) > 0.3) {
    const dx = (lElb.x - lSh.x) * aspect;
    const dy = lElb.y - lSh.y;
    const dz = lElb.z - lSh.z;
    const armLen = Math.hypot(dx, dy) || 0.15;
    const upFactor = clamp(-dy / armLen, -1, 1);
    const liftZ = clamp(0.65 + upFactor * 1.55, -0.95, 2.25);

    // Cuánto se acerca la mano/codo hacia el centro del pecho + avance hacia cámara (-dz)
    const lInward = (lWri.visibility ?? 0) > 0.3
      ? clamp((lSh.x - lWri.x) / shoulderW, -0.4, 1.4)
      : 0;
    const lForward = clamp((-dz * 1.4) + (lInward * 0.95), -0.8, 1.55);
    pose.leftArm = { x: 0, y: -lForward, z: liftZ };

    if ((lWri.visibility ?? 1) > 0.3) {
      const v1 = new THREE.Vector3((lElb.x - lSh.x) * aspect, lElb.y - lSh.y, (lElb.z - lSh.z) * 0.5).normalize();
      const v2 = new THREE.Vector3((lWri.x - lElb.x) * aspect, lWri.y - lElb.y, (lWri.z - lElb.z) * 0.5).normalize();
      const bend = Math.acos(clamp(v1.dot(v2), -1, 1));
      const elbowBend = clamp(bend * 1.15 + Math.max(0, lInward) * 0.45, 0, 2.35);
      pose.leftElbow = { x: 0, y: -elbowBend, z: 0 };
    }
  }

  if ((rElb.visibility ?? 1) > 0.3) {
    const dx = (rSh.x - rElb.x) * aspect;
    const dy = rElb.y - rSh.y;
    const dz = rElb.z - rSh.z;
    const armLen = Math.hypot(dx, dy) || 0.15;
    const upFactor = clamp(-dy / armLen, -1, 1);
    const liftZ = clamp(0.65 + upFactor * 1.55, -0.95, 2.25);

    const rInward = (rWri.visibility ?? 0) > 0.3
      ? clamp((rWri.x - rSh.x) / shoulderW, -0.4, 1.4)
      : 0;
    const rForward = clamp((-dz * 1.4) + (rInward * 0.95), -0.8, 1.55);
    pose.rightArm = { x: 0, y: rForward, z: -liftZ };

    if ((rWri.visibility ?? 1) > 0.3) {
      const v1 = new THREE.Vector3((rElb.x - rSh.x) * aspect, rElb.y - rSh.y, (rElb.z - rSh.z) * 0.5).normalize();
      const v2 = new THREE.Vector3((rWri.x - rElb.x) * aspect, rWri.y - rElb.y, (rWri.z - rElb.z) * 0.5).normalize();
      const bend = Math.acos(clamp(v1.dot(v2), -1, 1));
      const elbowBend = clamp(bend * 1.15 + Math.max(0, rInward) * 0.45, 0, 2.35);
      pose.rightElbow = { x: 0, y: elbowBend, z: 0 };
    }
  }

  // 4. Piernas (solo si son claramente visibles en cámara/video)
  if ((lKnee.visibility ?? 0) > 0.55 && (lHip.visibility ?? 0) > 0.55) {
    const dx = lKnee.x - lHip.x;
    const dy = lKnee.y - lHip.y;
    const dz = lKnee.z - lHip.z;
    pose.leftLeg = {
      x: clamp(dz * 1.5, -1.2, 0.8),
      y: 0,
      z: clamp(Math.atan2(dx, dy + 0.01) * 0.7, -0.6, 0.6),
    };
    if ((lAnk.visibility ?? 0) > 0.5) {
      const v1 = new THREE.Vector3(lKnee.x - lHip.x, lKnee.y - lHip.y, (lKnee.z - lHip.z) * 0.5).normalize();
      const v2 = new THREE.Vector3(lAnk.x - lKnee.x, lAnk.y - lKnee.y, (lAnk.z - lKnee.z) * 0.5).normalize();
      const bend = Math.acos(clamp(v1.dot(v2), -1, 1));
      pose.leftKnee = { x: clamp(bend * 0.9, 0, 2.0), y: 0, z: 0 };
    }
  }

  if ((rKnee.visibility ?? 0) > 0.55 && (rHip.visibility ?? 0) > 0.55) {
    const dx = rKnee.x - rHip.x;
    const dy = rKnee.y - rHip.y;
    const dz = rKnee.z - rHip.z;
    pose.rightLeg = {
      x: clamp(dz * 1.5, -1.2, 0.8),
      y: 0,
      z: clamp(Math.atan2(dx, dy + 0.01) * 0.7, -0.6, 0.6),
    };
    if ((rAnk.visibility ?? 0) > 0.5) {
      const v1 = new THREE.Vector3(rKnee.x - rHip.x, rKnee.y - rHip.y, (rKnee.z - rHip.z) * 0.5).normalize();
      const v2 = new THREE.Vector3(rAnk.x - rKnee.x, rAnk.y - rKnee.y, (rAnk.z - rKnee.z) * 0.5).normalize();
      const bend = Math.acos(clamp(v1.dot(v2), -1, 1));
      pose.rightKnee = { x: clamp(bend * 0.9, 0, 2.0), y: 0, z: 0 };
    }
  }

  // 5. Expresiones faciales (boca y parpadeo desde faceLandmarks)
  const flm = results?.faceLandmarks;
  if (flm && flm.length > 386) {
    const upperLip = flm[13], lowerLip = flm[14];
    const faceH = Math.abs(flm[10].y - flm[152].y) || 0.2;
    const mouthDist = Math.abs(lowerLip.y - upperLip.y) / faceH;
    pose.mouthOpen = clamp((mouthDist - 0.025) * 6.5, 0, 1);

    const lEyeDist = Math.abs(flm[159].y - flm[145].y) / faceH;
    const rEyeDist = Math.abs(flm[386].y - flm[374].y) / faceH;
    const avgEye = (lEyeDist + rEyeDist) * 0.5;
    pose.blink = avgEye < 0.032 ? clamp((0.032 - avgEye) / 0.018, 0, 1) : 0;
  }

  return pose;
}

const BONE_KEYS: (keyof Omit<MocapPose, 'mouthOpen' | 'blink'>)[] = [
  'upperBody', 'head', 'leftArm', 'leftElbow', 'rightArm', 'rightElbow',
  'leftLeg', 'leftKnee', 'rightLeg', 'rightKnee',
];

function lerpEuler(a: EulerAngles, b: EulerAngles, t: number): EulerAngles {
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    z: a.z + (b.z - a.z) * t,
  };
}

export function lerpPose(a: MocapPose, b: MocapPose, t: number): MocapPose {
  const out = createNeutralPose();
  for (const k of BONE_KEYS) {
    out[k] = lerpEuler(a[k], b[k], t);
  }
  out.mouthOpen = a.mouthOpen + (b.mouthOpen - a.mouthOpen) * t;
  out.blink = a.blink + (b.blink - a.blink) * t;
  return out;
}

/**
 * Aplica correcciones post-grabación (recorte, espejo, intensidad, suavizado, velocidad).
 */
export function processMocapFrames(frames: MocapFrame[], opts: MocapEditOptions): MocapFrame[] {
  if (!frames || frames.length === 0) return [];

  const totalDur = frames[frames.length - 1].time || 0.001;
  const tStart = (clamp(opts.trimStartPct, 0, 95) / 100) * totalDur;
  const tEnd = (clamp(opts.trimEndPct, 5, 100) / 100) * totalDur;

  let sliced = frames.filter((f) => f.time >= tStart && f.time <= Math.max(tStart + 0.1, tEnd));
  if (sliced.length === 0) sliced = [frames[0]];

  const baseTime = sliced[0].time;
  const speed = clamp(opts.speed, 0.25, 3.0);
  const intensity = clamp(opts.intensity, 0.2, 2.0);
  const alpha = 1 - clamp(opts.smoothing, 0, 0.92);

  const out: MocapFrame[] = [];
  let prevPose: MocapPose | null = null;

  for (const f of sliced) {
    const p = createNeutralPose();
    for (const k of BONE_KEYS) {
      let srcKey = k;
      let flipSign = 1;
      if (opts.mirror) {
        if (k === 'leftArm') { srcKey = 'rightArm'; flipSign = -1; }
        else if (k === 'rightArm') { srcKey = 'leftArm'; flipSign = -1; }
        else if (k === 'leftElbow') { srcKey = 'rightElbow'; flipSign = -1; }
        else if (k === 'rightElbow') { srcKey = 'leftElbow'; flipSign = -1; }
        else if (k === 'leftLeg') { srcKey = 'rightLeg'; flipSign = -1; }
        else if (k === 'rightLeg') { srcKey = 'leftLeg'; flipSign = -1; }
        else if (k === 'leftKnee') { srcKey = 'rightKnee'; flipSign = 1; }
        else if (k === 'rightKnee') { srcKey = 'leftKnee'; flipSign = 1; }
        else { flipSign = -1; }
      }
      const src = f.pose[srcKey];
      p[k] = {
        x: src.x * intensity,
        y: src.y * intensity * (opts.mirror ? flipSign : 1),
        z: src.z * intensity * (opts.mirror ? flipSign : 1),
      };
    }
    p.mouthOpen = f.pose.mouthOpen;
    p.blink = f.pose.blink;

    const smoothed = prevPose ? lerpPose(prevPose, p, alpha) : p;
    prevPose = smoothed;

    out.push({
      time: (f.time - baseTime) / speed,
      pose: smoothed,
    });
  }

  return out;
}

/**
 * Exporta MocapFrame[] a un archivo binario .vmd válido (huesos + morphs faciales).
 */
export function exportMocapToVmd(frames: MocapFrame[]): { blob: Blob; duration: number } {
  interface RawBoneKf { boneKey: string; frame: number; q: THREE.Quaternion; }
  interface RawMorphKf { morphKey: string; frame: number; weight: number; }

  const boneKfs: RawBoneKf[] = [];
  const morphKfs: RawMorphKf[] = [];

  for (const f of frames) {
    const frameIdx = Math.round(f.time * 30);
    for (const k of BONE_KEYS) {
      const e = f.pose[k];
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(e.x, e.y, e.z, 'XYZ'));
      boneKfs.push({ boneKey: k, frame: frameIdx, q });
    }
    morphKfs.push({ morphKey: 'mouthOpen', frame: frameIdx, weight: clamp(f.pose.mouthOpen, 0, 1) });
    morphKfs.push({ morphKey: 'blink', frame: frameIdx, weight: clamp(f.pose.blink, 0, 1) });
  }

  const headerSize = 50;
  const boneRecSize = 111;
  const morphRecSize = 23; // 15 (name) + 4 (frame) + 4 (weight)
  const totalSize = headerSize + 4 + boneKfs.length * boneRecSize + 4 + morphKfs.length * morphRecSize + 12;

  const buf = new ArrayBuffer(totalSize);
  const view = new DataView(buf);
  const u8 = new Uint8Array(buf);

  const magic = 'Vocaloid Motion Data 0002';
  for (let i = 0; i < magic.length; i++) u8[i] = magic.charCodeAt(i);
  const modelName = 'NovaLiveMocap';
  for (let i = 0; i < modelName.length; i++) u8[30 + i] = modelName.charCodeAt(i);

  let offset = 50;
  view.setUint32(offset, boneKfs.length, true);
  offset += 4;

  for (const kf of boneKfs) {
    const bytes = MMD_BONE_BYTES[kf.boneKey] || [];
    for (let i = 0; i < Math.min(15, bytes.length); i++) u8[offset + i] = bytes[i];
    offset += 15;
    view.setUint32(offset, kf.frame, true);
    offset += 4;
    view.setFloat32(offset, 0, true);
    view.setFloat32(offset + 4, 0, true);
    view.setFloat32(offset + 8, 0, true);
    offset += 12;
    view.setFloat32(offset, kf.q.x, true);
    view.setFloat32(offset + 4, kf.q.y, true);
    view.setFloat32(offset + 8, kf.q.z, true);
    view.setFloat32(offset + 12, kf.q.w, true);
    offset += 16;
    for (let i = 0; i < 64; i++) u8[offset + i] = 20;
    offset += 64;
  }

  view.setUint32(offset, morphKfs.length, true);
  offset += 4;
  for (const mk of morphKfs) {
    const bytes = MMD_MORPH_BYTES[mk.morphKey] || [];
    for (let i = 0; i < Math.min(15, bytes.length); i++) u8[offset + i] = bytes[i];
    offset += 15;
    view.setUint32(offset, mk.frame, true);
    offset += 4;
    view.setFloat32(offset, mk.weight, true);
    offset += 4;
  }

  // Camera, Light, SelfShadow = 0
  view.setUint32(offset, 0, true);
  view.setUint32(offset + 4, 0, true);
  view.setUint32(offset + 8, 0, true);

  const duration = frames.length > 0 ? Math.max(0.5, frames[frames.length - 1].time) : 1;
  return { blob: new Blob([buf], { type: 'application/octet-stream' }), duration };
}

/**
 * Presets de 1 clic para armar animaciones fácilmente sin sliders complicados.
 */
export interface QuickPosePreset {
  id: string;
  label: string;
  icon: string;
  generate: () => MocapFrame[];
}

export const QUICK_POSE_PRESETS: QuickPosePreset[] = [
  {
    id: 'wave_hi',
    label: 'Saludo Coqueto',
    icon: 'waving_hand',
    generate: () => {
      const frames: MocapFrame[] = [];
      for (let i = 0; i <= 30; i++) {
        const t = i / 15;
        const p = createNeutralPose();
        const wave = Math.sin(t * Math.PI * 3) * 0.25;
        p.rightArm = { x: 0, y: 0.2, z: -1.1 + wave * 0.4 };
        p.rightElbow = { x: 0, y: -1.3 + wave, z: 0 };
        p.head = { x: -0.05, y: 0.15, z: 0.15 };
        p.upperBody = { x: 0.05, y: 0.08, z: 0.06 };
        p.mouthOpen = 0.25 + Math.max(0, Math.sin(t * Math.PI * 2)) * 0.2;
        frames.push({ time: t, pose: p });
      }
      return frames;
    },
  },
  {
    id: 'hip_sway',
    label: 'Baile Sensual',
    icon: 'music_note',
    generate: () => {
      const frames: MocapFrame[] = [];
      for (let i = 0; i <= 45; i++) {
        const t = i / 15;
        const s = Math.sin(t * Math.PI * 2);
        const p = createNeutralPose();
        p.upperBody = { x: 0.12, y: s * 0.22, z: s * 0.18 };
        p.head = { x: -0.08, y: -s * 0.2, z: -s * 0.15 };
        p.leftArm = { x: 0, y: 0.3, z: 0.4 + s * 0.25 };
        p.leftElbow = { x: 0, y: 1.1, z: 0 };
        p.rightArm = { x: 0, y: -0.3, z: -0.4 + s * 0.25 };
        p.rightElbow = { x: 0, y: -1.1, z: 0 };
        frames.push({ time: t, pose: p });
      }
      return frames;
    },
  },
  {
    id: 'arms_up',
    label: 'Brazos Arriba',
    icon: 'accessibility_new',
    generate: () => {
      const frames: MocapFrame[] = [];
      for (let i = 0; i <= 30; i++) {
        const t = i / 15;
        const lift = Math.sin((t / 2) * Math.PI);
        const p = createNeutralPose();
        p.leftArm = { x: 0, y: 0, z: lift * 1.45 };
        p.rightArm = { x: 0, y: 0, z: -lift * 1.45 };
        p.upperBody = { x: -lift * 0.15, y: 0, z: 0 };
        p.head = { x: -lift * 0.18, y: 0, z: 0 };
        frames.push({ time: t, pose: p });
      }
      return frames;
    },
  },
  {
    id: 'lean_flirt',
    label: 'Inclinación Seductora',
    icon: 'favorite',
    generate: () => {
      const frames: MocapFrame[] = [];
      for (let i = 0; i <= 36; i++) {
        const t = i / 15;
        const k = Math.sin((t / 2.4) * Math.PI);
        const p = createNeutralPose();
        p.upperBody = { x: k * 0.38, y: 0, z: k * 0.1 };
        p.head = { x: -k * 0.28, y: k * 0.15, z: -k * 0.18 };
        p.leftArm = { x: 0, y: 0.4 * k, z: -0.15 * k };
        p.rightArm = { x: 0, y: -0.4 * k, z: 0.15 * k };
        p.blink = k > 0.85 ? 0.9 : 0;
        frames.push({ time: t, pose: p });
      }
      return frames;
    },
  },
];
