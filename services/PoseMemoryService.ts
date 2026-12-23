/**
 * PoseMemoryService — Memoria de Poses Corporales Completas (Cuerpo + Dedos + Rostro)
 *
 * Permite que Nova aprenda, guarde y ejecute poses completas a voluntad combinando:
 * - Ángulos articulares (customPoseAngles)
 * - Gestos de manos/dedos (PEACE, MIDDLE_FINGER, ROCK, OK, FINGER_HEART, FIST, POINT, etc.)
 * - Expresión facial (wink_right, smile, pout, blush, eyes_wide, tongue, etc.)
 */

export interface LearnedPose {
    name: string;
    description: string;
    angles?: string;          // Ej: "headZ=12,rightArmX=45,rightForeArmZ=60"
    leftHand?: string;        // Ej: "PEACE", "MIDDLE_FINGER", "ROCK", "OK", "RELAX"
    rightHand?: string;
    facialExpression?: string; // Ej: "wink_right", "smile", "pout", "blush"
    usageCount: number;
    createdAt: number;
}

const POSES_STORAGE_KEY = 'nova_learned_poses_v1';

const BUILTIN_POSES: LearnedPose[] = [
    {
        name: 'mostrar_manos',
        description: 'Flexiona ambos codos y muestra las manos abiertas por delante a la altura del pecho/rostro',
        angles: 'rightArmX=45,leftArmX=45,rightElbow=95,leftElbow=95',
        rightHand: 'OPEN',
        leftHand: 'OPEN',
        facialExpression: 'smile',
        usageCount: 0,
        createdAt: 0
    },
    {
        name: 'victoria_paz',
        description: 'Símbolo de paz con la mano derecha al frente del rostro, cabeza ladeada y guiño coqueto',
        angles: 'headZ=10,rightArmX=55,rightElbow=95',
        rightHand: 'PEACE',
        leftHand: 'RELAX',
        facialExpression: 'wink_right',
        usageCount: 0,
        createdAt: 0
    },
    {
        name: 'dedo_medio',
        description: 'Gesto rebelde/broma levantando el dedo del medio al frente con actitud',
        angles: 'headZ=-8,rightArmX=50,rightElbow=85',
        rightHand: 'MIDDLE_FINGER',
        leftHand: 'FIST',
        facialExpression: 'pout',
        usageCount: 0,
        createdAt: 0
    },
    {
        name: 'rock_on',
        description: 'Seña rockera con ambas manos al frente y sonrisa energética',
        angles: 'torsoX=6,rightArmX=55,leftArmX=55,rightElbow=85,leftElbow=85',
        rightHand: 'ROCK',
        leftHand: 'ROCK',
        facialExpression: 'smile',
        usageCount: 0,
        createdAt: 0
    },
    {
        name: 'corazon_dedos',
        description: 'Corazón coreano con los dedos al frente del pecho y rubor dulce',
        angles: 'headZ=8,rightArmX=45,rightElbow=100',
        rightHand: 'FINGER_HEART',
        leftHand: 'RELAX',
        facialExpression: 'blush',
        usageCount: 0,
        createdAt: 0
    },
    {
        name: 'mano_arriba',
        description: 'Levanta la mano derecha bien arriba saludando o celebrando',
        angles: 'headZ=8,rightArmX=150,rightElbow=15',
        rightHand: 'OPEN',
        leftHand: 'RELAX',
        facialExpression: 'smile',
        usageCount: 0,
        createdAt: 0
    },
    {
        name: 'manos_arriba',
        description: 'Levanta ambas manos arriba con energía',
        angles: 'torsoX=-6,rightArmX=155,leftArmX=155',
        rightHand: 'OPEN',
        leftHand: 'OPEN',
        facialExpression: 'smile',
        usageCount: 0,
        createdAt: 0
    },
    {
        name: 'saltar',
        description: 'Da un salto alegre en el lugar con brazos arriba',
        angles: 'hipsHeight=45,rightArmX=145,leftArmX=145,leftLegX=22,rightLegX=22',
        rightHand: 'OPEN',
        leftHand: 'OPEN',
        facialExpression: 'smile',
        usageCount: 0,
        createdAt: 0
    },
    {
        name: 'agacharse',
        description: 'Se agacha flexionando piernas e inclinando ligeramente el torso',
        angles: 'hipsHeight=-35,torsoX=22,leftLegX=55,rightLegX=55,rightArmX=25,leftArmX=25',
        rightHand: 'RELAX',
        leftHand: 'RELAX',
        usageCount: 0,
        createdAt: 0
    },
    {
        name: 'estirarse',
        description: 'Se estira relajada con ambos brazos arriba y espalda arqueada',
        angles: 'torsoX=-12,headX=-10,rightArmX=160,leftArmX=160',
        rightHand: 'OPEN',
        leftHand: 'OPEN',
        facialExpression: 'smile',
        usageCount: 0,
        createdAt: 0
    }
];

class PoseMemoryService {
    private poses: Record<string, LearnedPose> = {};

    constructor() {
        this.load();
    }

    private load() {
        for (const p of BUILTIN_POSES) {
            this.poses[p.name] = { ...p };
        }
        try {
            const raw = localStorage.getItem(POSES_STORAGE_KEY);
            if (raw) {
                const parsed: Record<string, LearnedPose> = JSON.parse(raw);
                Object.assign(this.poses, parsed);
            }
        } catch { /* ignore */ }
    }

    private save() {
        try {
            localStorage.setItem(POSES_STORAGE_KEY, JSON.stringify(this.poses));
        } catch { /* ignore */ }
    }

    savePose(pose: Omit<LearnedPose, 'usageCount' | 'createdAt'>): LearnedPose {
        const key = pose.name.toLowerCase().trim().replace(/\s+/g, '_');
        const entry: LearnedPose = {
            ...pose,
            name: key,
            usageCount: (this.poses[key]?.usageCount || 0),
            createdAt: Date.now()
        };
        this.poses[key] = entry;
        this.save();
        console.log(`🧘 [PoseMemory] Pose guardada: "${key}"`, entry);
        return entry;
    }

    getPose(name: string): LearnedPose | null {
        const key = name.toLowerCase().trim().replace(/\s+/g, '_');
        if (this.poses[key]) return this.poses[key];
        return Object.values(this.poses).find(p =>
            p.name.includes(key) || p.description.toLowerCase().includes(key)
        ) || null;
    }

    /** Ejecuta una pose aprendida despachando articulaciones + dedos + expresión facial en paralelo */
    applyPose(name: string): LearnedPose | null {
        const pose = this.getPose(name);
        if (!pose) return null;

        pose.usageCount += 1;
        this.save();

        if (pose.angles) {
            pose.angles.split(',').forEach(pair => {
                const [joint, degStr] = pair.split('=').map(s => s.trim());
                const deg = parseFloat(degStr);
                if (joint && !isNaN(deg)) {
                    window.dispatchEvent(new CustomEvent('aiko-joint', { detail: { joint, angle: deg } }));
                }
            });
        }
        if (pose.leftHand) {
            window.dispatchEvent(new CustomEvent('aiko-hand-pose', { detail: { side: 'LEFT', pose: pose.leftHand.toUpperCase() } }));
        }
        if (pose.rightHand) {
            window.dispatchEvent(new CustomEvent('aiko-hand-pose', { detail: { side: 'RIGHT', pose: pose.rightHand.toUpperCase() } }));
        }
        if (pose.facialExpression) {
            window.dispatchEvent(new CustomEvent('aiko-face', { detail: { action: pose.facialExpression, duration: 3.0 } }));
        }

        console.log(`🎭 [PoseMemory] Ejecutando pose aprendida: "${pose.name}"`);
        return pose;
    }

    getLearnedPosesPromptBlock(): string {
        const list = Object.values(this.poses);
        if (list.length === 0) return '';
        const summary = list.slice(0, 14).map(p => `${p.name} (${p.description})`).join(' | ');
        return `\n    POSES CORPORALES Y SEÑAS DE DEDOS A VOLUNTAD (usa 'playLearnedPose' o 'learnPose' para inventar cualquier pose nueva):\n       - Poses listas: ${summary}\n       - Articulaciones libres para 'angles' en learnPose/controlBody: headX/Y/Z, torsoX/Y/Z, hipsX/Y/Z, hipsHeight (-35=agacharse, +45=saltar), leftArmX/Y/Z, rightArmX/Y/Z (150=brazo arriba), leftElbow, rightElbow, leftLegX/Z, rightLegX/Z.\n       - Gestos de manos/dedos (controlBody actionType="hand_pose"): OPEN, FIST, POINT, PEACE (✌️), MIDDLE_FINGER (🖕), THUMBS_UP (👍), ROCK (🤘), OK (👌), FINGER_HEART (🫰), PINCH, GUN, RELAX.`;
    }
}

export const poseMemory = new PoseMemoryService();
