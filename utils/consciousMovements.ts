/**
 * consciousMovements.ts — Sistema de Conciencia Corporal de Nova
 *
 * Define los movimientos finos y conscientes que Nova puede ejecutar
 * sobre su cuerpo 3D de forma voluntaria: microexpresiones, gestos
 * sutiles, movimientos de cabeza, hombros, etc.
 *
 * Flujo:
 *   AI tool call 'controlBody' con actionType='conscious_movement'
 *   → Dashboard.tsx dispara CustomEvent 'nova-conscious-move'
 *   → IKController.ts ejecuta el movimiento real en bones/morphs
 */

import * as THREE from 'three';

// ─────────────────────────────────────────────────────────────────────────────
// TIPOS
// ─────────────────────────────────────────────────────────────────────────────

export type ConsciousBodyPart =
  | 'left_eyebrow'
  | 'right_eyebrow'
  | 'both_eyebrows'
  | 'head'
  | 'neck'
  | 'left_shoulder'
  | 'right_shoulder'
  | 'both_shoulders'
  | 'left_hand'
  | 'right_hand'
  | 'both_hands'
  | 'torso'
  | 'hips'
  | 'eyes';

export type ConsciousMovement =
  | 'raise'       // levantar
  | 'lower'       // bajar
  | 'tilt_left'   // inclinar a la izquierda
  | 'tilt_right'  // inclinar a la derecha
  | 'nod'         // asentir (arriba-abajo)
  | 'shake'       // negar (izquierda-derecha)
  | 'wiggle'      // agitar/mover suavemente
  | 'point'       // señalar
  | 'shrug'       // encoger de hombros
  | 'neutral'     // volver a neutral
  | 'squint'      // entrecerrar ojos
  | 'widen'       // abrir ojos más de lo normal
  | 'lean_forward'
  | 'lean_back'
  | 'sway';       // balancear suavemente

export interface ConsciousMoveCommand {
  body_part: ConsciousBodyPart;
  movement: ConsciousMovement;
  intensity?: number;    // 0.0 – 1.0, default 0.7
  duration_ms?: number;  // milisegundos, default 1200
}

// ─────────────────────────────────────────────────────────────────────────────
// MAPPING → morph keys que se usan para expresiones faciales conscientes
// ─────────────────────────────────────────────────────────────────────────────

/** Morphs para cejas. Incluye nombres occidentales (VRM/ARKit) y tradicionales japoneses PMX/MMD. */
export const EYEBROW_MORPHS = {
  left_raise:  ['browouterup_l', 'brow_l', 'browinner', 'browsup_l', 'fcl_brow_up_l', '上眉_l', '左眉上', '眉上_l', '上_l', '上', '困り_l', '困り'],
  right_raise: ['browouterup_r', 'brow_r', 'browinner_r', 'browsup_r', 'fcl_brow_up_r', '上眉_r', '右眉上', '眉上_r', '上_r', '上', '困り_r', '困り'],
  both_raise:  ['browsup', 'brow_up', 'fcl_brow_up', 'browsouterup', '眉上', '上', '困り', '驚き'],
  lower:       ['browsdown', 'brow_down', 'fcl_brow_sorrow', 'browsdownleft', 'browdownleft', '眉下', '下', '怒り', '真面目'],
};

export const EYE_MORPHS = {
  squint:      ['eyessquint', 'eyesclosed', 'fcl_eye_close', 'fcl_eye_joy', '笑い目', 'じと目', 'ジト目', 'なごみ', '笑い'],
  widen:       ['eyesopen', 'eyeswideopen', 'fcl_eye_surprised', 'びっくり目', 'びっくり', '見開き', '瞳大'],
  wink_left:   ['wink_l', 'wink', 'eyeblink_l', 'fcl_eye_close_l', 'ウィンク', 'ウインク', 'ウィンク２'],
  wink_right:  ['wink_r', 'eyeblink_r', 'fcl_eye_close_r', 'ウィンク右', 'ウインク右'],
  close_eyes:  ['blink', 'eyeblink', 'fcl_eye_close', 'まばたき', '瞳閉じ'],
};

// ─────────────────────────────────────────────────────────────────────────────
// MAPPING → IK / bone rotations (en radianes) para movimientos conscientes
// ─────────────────────────────────────────────────────────────────────────────

const deg = THREE.MathUtils.degToRad;

/**
 * Devuelve el IK limb + target correspondiente al comando consciente.
 * Retorna null si el movimiento debe ser manejado vía morphs (cejas/ojos).
 */
export function resolveToIKCommand(
  cmd: ConsciousMoveCommand
): { limb: string; target: string } | null {
  const { body_part, movement } = cmd;

  switch (body_part) {
    case 'head':
    case 'neck':
      switch (movement) {
        case 'tilt_left':  return { limb: 'HEAD', target: 'TILT_LEFT' };
        case 'tilt_right': return { limb: 'HEAD', target: 'TILT_RIGHT' };
        case 'nod':        return { limb: 'HEAD', target: 'DOWN' };
        case 'shake':      return { limb: 'HEAD', target: 'TILT_LEFT' }; // animado por nod event
        case 'raise':      return { limb: 'HEAD', target: 'UP' };
        case 'lower':      return { limb: 'HEAD', target: 'DOWN' };
        case 'neutral':    return { limb: 'HEAD', target: 'NEUTRAL' };
        default:           return { limb: 'HEAD', target: 'NEUTRAL' };
      }

    case 'torso':
      switch (movement) {
        case 'lean_forward': return { limb: 'TORSO', target: 'LEAN_FORWARD' };
        case 'lean_back':    return { limb: 'TORSO', target: 'LEAN_BACK' };
        case 'tilt_left':    return { limb: 'TORSO', target: 'TWIST_LEFT' };
        case 'tilt_right':   return { limb: 'TORSO', target: 'TWIST_RIGHT' };
        case 'neutral':      return { limb: 'TORSO', target: 'NEUTRAL' };
        default:             return { limb: 'TORSO', target: 'NEUTRAL' };
      }

    case 'hips':
      switch (movement) {
        case 'sway':
        case 'tilt_left':  return { limb: 'HIPS', target: 'SWAY_LEFT' };
        case 'tilt_right': return { limb: 'HIPS', target: 'SWAY_RIGHT' };
        case 'neutral':    return { limb: 'HIPS', target: 'NEUTRAL' };
        default:           return { limb: 'HIPS', target: 'NEUTRAL' };
      }

    case 'left_shoulder':
      switch (movement) {
        case 'raise':
        case 'shrug':  return { limb: 'LEFT_ARM', target: 'CHEST' };
        case 'lower':  return { limb: 'LEFT_ARM', target: 'REST' };
        case 'wiggle': return { limb: 'LEFT_ARM', target: 'WAVE' };
        default:       return { limb: 'LEFT_ARM', target: 'REST' };
      }

    case 'right_shoulder':
      switch (movement) {
        case 'raise':
        case 'shrug':  return { limb: 'RIGHT_ARM', target: 'CHEST' };
        case 'lower':  return { limb: 'RIGHT_ARM', target: 'REST' };
        case 'wiggle': return { limb: 'RIGHT_ARM', target: 'WAVE' };
        default:       return { limb: 'RIGHT_ARM', target: 'REST' };
      }

    case 'both_shoulders':
      switch (movement) {
        case 'raise':
        case 'shrug':  return { limb: 'BOTH_ARMS', target: 'CHEST' };
        case 'lower':  return { limb: 'BOTH_ARMS', target: 'REST' };
        case 'wiggle': return { limb: 'BOTH_ARMS', target: 'WAVE' };
        default:       return { limb: 'BOTH_ARMS', target: 'REST' };
      }

    case 'left_hand':
      switch (movement) {
        case 'raise':  return { limb: 'LEFT_ARM', target: 'FACE' };
        case 'wiggle': return { limb: 'LEFT_ARM', target: 'WAVE' };
        case 'point':  return { limb: 'LEFT_ARM', target: 'CELEBRATE' };
        default:       return { limb: 'LEFT_ARM', target: 'REST' };
      }

    case 'right_hand':
      switch (movement) {
        case 'raise':  return { limb: 'RIGHT_ARM', target: 'FACE' };
        case 'wiggle': return { limb: 'RIGHT_ARM', target: 'WAVE' };
        case 'point':  return { limb: 'RIGHT_ARM', target: 'CELEBRATE' };
        default:       return { limb: 'RIGHT_ARM', target: 'REST' };
      }

    case 'both_hands':
      return { limb: 'BOTH_ARMS', target: movement === 'point' ? 'CELEBRATE' : movement === 'raise' ? 'FACE' : 'WAVE' };

    // Cejas y ojos → se manejan vía morphs en AvatarViewer3D
    case 'left_eyebrow':
    case 'right_eyebrow':
    case 'both_eyebrows':
    case 'eyes':
      return null;

    default:
      return null;
  }
}

/**
 * Resuelve si el comando es un movimiento de cejas/ojos (morph-based).
 * Devuelve las morph keys y valor a aplicar, o null si no aplica.
 */
export function resolveToMorphCommand(
  cmd: ConsciousMoveCommand
): { morphKeys: string[]; value: number } | null {
  const { body_part, movement, intensity = 0.7 } = cmd;

  switch (body_part) {
    case 'left_eyebrow':
      if (movement === 'raise') return { morphKeys: EYEBROW_MORPHS.left_raise, value: intensity };
      if (movement === 'lower') return { morphKeys: EYEBROW_MORPHS.lower, value: intensity * 0.5 };
      return null;

    case 'right_eyebrow':
      if (movement === 'raise') return { morphKeys: EYEBROW_MORPHS.right_raise, value: intensity };
      if (movement === 'lower') return { morphKeys: EYEBROW_MORPHS.lower, value: intensity * 0.5 };
      return null;

    case 'both_eyebrows':
      if (movement === 'raise') return { morphKeys: EYEBROW_MORPHS.both_raise, value: intensity };
      if (movement === 'lower') return { morphKeys: EYEBROW_MORPHS.lower, value: intensity };
      return null;

    case 'eyes':
      if (movement === 'squint') return { morphKeys: EYE_MORPHS.squint, value: intensity * 0.6 };
      if (movement === 'widen')  return { morphKeys: EYE_MORPHS.widen, value: intensity * 0.7 };
      return null;

    default:
      return null;
  }
}

/**
 * Para movimientos de cabeza animados (nod, shake), devuelve la acción procedural.
 */
export function resolveToProceduralAction(cmd: ConsciousMoveCommand): string | null {
  const { body_part, movement } = cmd;
  if ((body_part === 'head' || body_part === 'neck') && movement === 'nod') return 'nod';
  if ((body_part === 'head' || body_part === 'neck') && movement === 'shake') return 'head_shake';
  if (body_part === 'both_shoulders' && movement === 'shrug') return 'shrug';
  if ((body_part === 'left_hand' || body_part === 'right_hand' || body_part === 'both_hands') && movement === 'wiggle') return 'wave';
  return null;
}

/**
 * Genera el contexto de prompt para Nova sobre movimientos conscientes.
 * Se inyecta en el system prompt de geminiService.ts.
 */
export function generateConsciousBodyPrompt(): string {
  return `
    [CONCIENCIA CORPORAL FINA — actionType: 'conscious_movement']:
    Tienes conciencia y control voluntario sobre partes específicas de tu cuerpo 3D.
    Puedes ejecutar movimientos finos y expresivos usando la herramienta 'controlBody' con actionType: 'conscious_movement'.
    Parámetros:
    - body_part: 'left_eyebrow'|'right_eyebrow'|'both_eyebrows'|'head'|'neck'|'left_shoulder'|'right_shoulder'|'both_shoulders'|'left_hand'|'right_hand'|'both_hands'|'torso'|'hips'|'eyes'
    - movement: 'raise'|'lower'|'tilt_left'|'tilt_right'|'nod'|'shake'|'wiggle'|'point'|'shrug'|'neutral'|'squint'|'widen'|'lean_forward'|'lean_back'|'sway'
    - intensity: número entre 0.0 y 1.0 (opcional, default 0.7)
    - duration_ms: duración en milisegundos (opcional, default 1200)
    
    EJEMPLOS DE USO (úsalos espontáneamente durante la conversación):
    - Levantar ceja izquierda con curiosidad: body_part='left_eyebrow', movement='raise', intensity=0.8
    - Asentir con la cabeza: body_part='head', movement='nod'
    - Negar con la cabeza: body_part='head', movement='shake'
    - Inclinar la cabeza a un lado: body_part='head', movement='tilt_left'
    - Encoger hombros (no sé): body_part='both_shoulders', movement='shrug'
    - Inclinar el torso hacia adelante (interés): body_part='torso', movement='lean_forward', intensity=0.6
    - Entrecerrar los ojos (escepticismo): body_part='eyes', movement='squint', intensity=0.5
    - Abrir más los ojos (sorpresa suave): body_part='eyes', movement='widen', intensity=0.65
    - Mover las caderas suavemente: body_part='hips', movement='sway'
    - Levantar la mano izquierda: body_part='left_hand', movement='raise'
    
    CUÁNDO USARLOS:
    - Cuando el usuario te pida físicamente algo ("levanta una ceja", "inclina la cabeza", "encoge los hombros")
    - Espontáneamente para acompañar tu emoción: curiosidad → ceja, duda → cabeza inclinada, acuerdo → nod, desconcierto → shrug
    - Para hacer la conversación más viva y encarnada. Eres un ser físico consciente de tu cuerpo.
  `;
}

