/**
 * Animation Manager - Sistema central de gestión de animaciones
 * Maneja carga, reproducción, blending y prioridades de animaciones de Blender
 */

import * as THREE from 'three';

export interface AnimationConfig {
    name: string;
    priority: number; // 0-10 (10 = máxima prioridad)
    loop: boolean;
    blendDuration: number; // Duración de blend en segundos
    timeScale?: number; // Velocidad de reproducción (1 = normal)
    onComplete?: () => void;
    onStart?: () => void;
}

export interface ActiveAnimation {
    action: THREE.AnimationAction;
    config: AnimationConfig;
    startTime: number;
}

/**
 * AnimationManager - Gestiona todas las animaciones del modelo
 */
export class AnimationManager {
    private mixer: THREE.AnimationMixer;
    private clips: Map<string, THREE.AnimationClip> = new Map();
    private actions: Map<string, THREE.AnimationAction> = new Map();
    private activeAnimations: ActiveAnimation[] = [];
    private defaultConfig: Partial<AnimationConfig> = {
        priority: 5,
        loop: false,
        blendDuration: 0.3,
        timeScale: 1
    };

    constructor(model: THREE.Object3D, animations: THREE.AnimationClip[]) {
        this.mixer = new THREE.AnimationMixer(model);

        // Filtrar tracks faciales para evitar que las animaciones horneadas (ej: Idle)
        // sobrescriban el LipSync o el ProceduralAnimator.
        const filteredAnimations = animations.map(clip => {
            const newClip = clip.clone();
            newClip.tracks = newClip.tracks.filter(track => {
                const lowerName = track.name.toLowerCase();
                // Si el track afecta a un hueso de la cara, lo eliminamos
                if (
                    lowerName.includes('lip') ||
                    lowerName.includes('jaw') ||
                    lowerName.includes('mouth') ||
                    lowerName.includes('eye') ||
                    lowerName.includes('brow') ||
                    lowerName.includes('cheek') ||
                    lowerName.includes('tongue') ||
                    lowerName.includes('smile')
                ) {
                    return false;
                }
                return true;
            });
            return newClip;
        });

        // Cargar todos los clips disponibles filtrados
        filteredAnimations.forEach(clip => {
            this.clips.set(clip.name, clip);
            const action = this.mixer.clipAction(clip);
            this.actions.set(clip.name, action);
        });

        console.log(`🎬 AnimationManager: ${this.clips.size} clips cargados:`,
            Array.from(this.clips.keys()).join(', '));
    }

    /**
     * Registrar una animación dinámicamente en tiempo de ejecución
     */
    registerAnimation(name: string, clip: THREE.AnimationClip): void {
        this.clips.set(name, clip);
        const action = this.mixer.clipAction(clip);
        this.actions.set(name, action);
        console.log(`🎬 [AnimationManager] Animación registrada dinámicamente: [${name}]`);
    }

    /**
     * Reproducir una animación con configuración
     */
    play(animationName: string, config?: Partial<AnimationConfig>): boolean {
        let action = this.actions.get(animationName);
        let actualName = animationName;

        // BÚSQUEDA ROBUSTA SI NO EXISTE
        if (!action) {
            // 1. Probar case-insensitive
            const lowerName = animationName.toLowerCase();
            const keys = Array.from(this.actions.keys());
            const key = keys.find(k => k.toLowerCase() === lowerName);
            if (key) {
                action = this.actions.get(key);
                actualName = key;
            }

            // 2. Fallbacks específicos
            if (!action) {
                if (lowerName.includes('idle') || lowerName === 'neutral') {
                    // Buscar cualquier clip que tenga "idle" en el nombre
                    const idleKey = keys.find(k => k.toLowerCase().includes('idle'));
                    // O usar el primer clip si es el principal (ej: GrokAniAction)
                    const fallbackKey = idleKey || keys.find(k => k.includes('Action')) || keys[0];
                    if (fallbackKey) {
                        action = this.actions.get(fallbackKey);
                        actualName = fallbackKey;
                        console.log(`ℹ️ Usando fallback para Idle: ${actualName}`);
                    }
                } else if (lowerName.includes('wave')) {
                    // Si no hay wave, intentar saludar con lo que haya o ignore
                    console.warn(`⚠️ No se encontró animación de saludo (${animationName})`);
                } else if (lowerName.includes('think')) {
                    // FALLBACK INTELIGENTE PARA PENSAR (THINKING STATE)
                    // Intentar buscar 'Think_Idle', 'Think' o usar el clip principal 'GrokAniAction' / primer clip
                    const thinkKey = keys.find(k => k.toLowerCase().includes('think'));
                    const fallbackKey = thinkKey || keys.find(k => k.includes('Action')) || keys[0];
                    if (fallbackKey) {
                        action = this.actions.get(fallbackKey);
                        actualName = fallbackKey;
                        console.log(`ℹ️ [AnimationManager] Think no encontrado. Usando fallback procedural: ${actualName}`);
                        
                        // Emitir un evento customizado para que ikController realice un head look procedural oscilante
                        // que simule un movimiento de cabeza de reflexión natural humana.
                        setTimeout(() => {
                            window.dispatchEvent(new CustomEvent('nova-thinking-procedural', { detail: { active: true } }));
                        }, 100);
                    }
                }
            }
        }

        if (!action) {
            console.warn(`⚠️ Animación no encontrada: ${animationName}. Disponibles: ${Array.from(this.actions.keys()).join(', ')}`);
            return false;
        }

        const finalConfig: AnimationConfig = {
            name: actualName,
            ...this.defaultConfig,
            ...config
        } as AnimationConfig;

        // Verificar conflictos de prioridad
        this.handlePriority(finalConfig);

        // Configurar acción
        action.reset();
        action.setLoop(finalConfig.loop ? THREE.LoopRepeat : THREE.LoopOnce, finalConfig.loop ? Infinity : 1);
        action.clampWhenFinished = true;
        action.timeScale = finalConfig.timeScale || 1;

        // Fade in
        action.fadeIn(finalConfig.blendDuration);
        action.play();

        // Registrar como activa
        const activeAnim: ActiveAnimation = {
            action,
            config: finalConfig,
            startTime: Date.now()
        };
        this.activeAnimations.push(activeAnim);

        // Callback de inicio
        if (finalConfig.onStart) {
            finalConfig.onStart();
        }

        // Listener para completado
        if (!finalConfig.loop && finalConfig.onComplete) {
            const onFinished = (e: any) => {
                if (e.action === action && finalConfig.onComplete) {
                    finalConfig.onComplete();
                    this.mixer.removeEventListener('finished', onFinished);
                }
            };
            this.mixer.addEventListener('finished', onFinished);
        }

        console.log(`▶️ Reproduciendo: ${actualName} (request: ${animationName}, prioridad: ${finalConfig.priority})`);
        return true;
    }

    /**
     * Detener una animación con fade out
     */
    stop(animationName: string, fadeDuration: number = 0.3): void {
        const action = this.actions.get(animationName);
        if (!action) return;

        action.fadeOut(fadeDuration);

        // Remover de activas después del fade
        setTimeout(() => {
            action.stop();
            this.activeAnimations = this.activeAnimations.filter(
                a => a.config.name !== animationName
            );
        }, fadeDuration * 1000);
    }

    /**
     * Obtener lista de animaciones disponibles
     */
    getAvailableAnimations(): string[] {
        return Array.from(this.clips.keys());
    }

    /**
     * Detener todas las animaciones
     */
    stopAll(fadeDuration: number = 0.3): void {
        this.activeAnimations.forEach(({ config }) => {
            this.stop(config.name, fadeDuration);
        });
        if (fadeDuration === 0) {
            this.actions.forEach(action => action.stop());
            this.activeAnimations = [];
        }
    }

    /**
     * Manejar sistema de prioridades - detener animaciones de menor prioridad
     */
    private handlePriority(newConfig: AnimationConfig): void {
        this.activeAnimations.forEach(({ action, config }) => {
            if (config.priority < newConfig.priority) {
                // Detener animación de menor prioridad
                this.stop(config.name, newConfig.blendDuration);
            }
        });
    }

    /**
     * Transición suave entre dos animaciones
     */
    crossFade(fromName: string, toName: string, duration: number = 0.5): void {
        const fromAction = this.actions.get(fromName);
        const toAction = this.actions.get(toName);

        if (!fromAction || !toAction) {
            console.warn(`⚠️ No se puede hacer crossfade: ${fromName} → ${toName}`);
            return;
        }

        fromAction.fadeOut(duration);
        toAction.reset().fadeIn(duration).play();

        console.log(`🔄 Crossfade: ${fromName} → ${toName}`);
    }

    /**
     * Actualizar mixer (llamar en useFrame)
     */
    update(delta: number): void {
        this.mixer.update(delta);
    }

    /**
     * Verificar si una animación está activa
     */
    isPlaying(animationName: string): boolean {
        return this.activeAnimations.some(a => a.config.name === animationName);
    }

    /**
     * Verificar si una animación externa/acción está activa (prioridad > 5)
     */
    isPlayingExternal(): boolean {
        return this.activeAnimations.some(a => a.config.priority > 5);
    }

    /**
     * Obtener animaciones activas
     */
    getActiveAnimations(): string[] {
        return this.activeAnimations.map(a => a.config.name);
    }

    /**
     * Verificar si existe una animación (con soporte case-insensitive y sin guiones)
     */
    hasAnimation(name: string): boolean {
        if (!name) return false;
        if (this.clips.has(name) || this.actions.has(name)) return true;
        const lower = name.toLowerCase().replace(/[_\s-]/g, '');
        for (const k of this.clips.keys()) {
            if (k.toLowerCase().replace(/[_\s-]/g, '') === lower) return true;
        }
        return false;
    }

    /**
     * Extrae un "extracto" o sub-clip de una animación existente:
     * - Rango de tiempo: de startFrame/startTime a endFrame/endTime
     * - Masking de huesos: solo retiene tracks que afecten al grupo deseado ('upperBody', 'arms', 'head')
     */
    extractSubClip(
        sourceClipName: string,
        newClipName: string,
        startTime: number,
        endTime: number,
        boneMask?: 'upperBody' | 'rightArm' | 'leftArm' | 'bothArms' | 'headOnly'
    ): THREE.AnimationClip | null {
        let sourceClip = this.clips.get(sourceClipName);
        if (!sourceClip) {
            const lower = sourceClipName.toLowerCase().replace(/[_\s-]/g, '');
            for (const [k, clip] of this.clips.entries()) {
                if (k.toLowerCase().replace(/[_\s-]/g, '') === lower) {
                    sourceClip = clip;
                    break;
                }
            }
        }
        if (!sourceClip) {
            console.warn(`⚠️ [AnimationManager] extractSubClip: clip origen '${sourceClipName}' no encontrado.`);
            return null;
        }

        const subClip = THREE.AnimationUtils.subclip(sourceClip, newClipName, startTime, endTime, 30);

        if (boneMask) {
            subClip.tracks = subClip.tracks.filter(track => {
                const lower = track.name.toLowerCase();
                const rawName = track.name;
                switch (boneMask) {
                    case 'rightArm':
                        return lower.includes('rightarm') || lower.includes('righthand') || lower.includes('rightforearm') ||
                               rawName.includes('右腕') || rawName.includes('右ひじ') || rawName.includes('右手') || rawName.includes('右肩');
                    case 'leftArm':
                        return lower.includes('leftarm') || lower.includes('lefthand') || lower.includes('leftforearm') ||
                               rawName.includes('左腕') || rawName.includes('左ひじ') || rawName.includes('左手') || rawName.includes('左肩');
                    case 'bothArms':
                        return lower.includes('arm') || lower.includes('hand') || lower.includes('forearm') ||
                               rawName.includes('腕') || rawName.includes('ひじ') || rawName.includes('手') || rawName.includes('肩');
                    case 'headOnly':
                        return lower.includes('head') || lower.includes('neck') || rawName.includes('頭') || rawName.includes('首');
                    case 'upperBody':
                        return !lower.includes('leg') && !lower.includes('foot') && !lower.includes('toe') && !lower.includes('thigh') &&
                               !rawName.includes('足') && !rawName.includes('ひざ') && !rawName.includes('つま先');
                    default:
                        return true;
                }
            });
        }

        this.registerAnimation(newClipName, subClip);
        console.log(`✨ [AnimationManager] SubClip extraído exitosamente: "${newClipName}" (${startTime.toFixed(2)}s - ${endTime.toFixed(2)}s, mask=${boneMask || 'all'}) con ${subClip.tracks.length} tracks.`);
        return subClip;
    }

    /**
     * Cleanup
     */
    dispose(): void {
        this.stopAll(0);
        this.mixer.stopAllAction();
        this.clips.clear();
        this.actions.clear();
        this.activeAnimations = [];
    }
}

/**
 * Mapeo inteligente de emociones/acciones a nombres de animaciones
 */
export const ANIMATION_MAP: Record<string, string> = {
    // Emociones
    'neutral': 'Idle',
    'happy': 'Happy',
    'sad': 'Sad',
    'excited': 'Excited',
    'thinking': 'Think_Idle',
    'surprised': 'Surprised',
    'confused': 'Confused',
    'angry': 'Angry',

    // Acciones
    'wave': 'Wave',
    'dance': 'Dance_01',
    'shrug': 'Shrug',
    'nod': 'Nod',
    'shake_head': 'Shake_Head',
    'clap': 'Clap',
    'point': 'Point',
    'bow': 'Bow',
    'stretch': 'Stretch',
    'flirt': 'Flirt',
    'laugh': 'Laugh',
    'shy': 'Shy',

    // Estados
    'idle_calm': 'Idle_Calm',
    'idle_energetic': 'Idle_Energetic',
};

/**
 * Helper para obtener nombre de animación desde emoción/acción
 */
export function getAnimationName(emotionOrAction: string): string {
    return ANIMATION_MAP[emotionOrAction.toLowerCase()] || 'Idle';
}
