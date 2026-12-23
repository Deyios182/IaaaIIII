/**
 * Emotional State Manager - Sistema de estado emocional acumulativo y persistente para Nova
 * 
 * Gestiona:
 * 1. Nivel de afecto/vínculo (Affection Level: 0-100) que evoluciona con el tiempo e interacciones.
 * 2. Humor actual persistente (mood), con inercia entre sesiones (días buenos, reflexivos, cansados).
 * 3. Memoria de trato reciente (amable, grosero, cariñoso, neutro) para que Nova recuerde cómo fue tratada.
 * 4. Ciclo biológico/diario según el momento del día y tiempo de interacción.
 */

export type EmotionalTone = 'very_loving' | 'friendly' | 'neutral' | 'slightly_distant' | 'upset';

export interface PersistentEmotionalState {
    affectionLevel: number;        // 0 a 100 (vínculo acumulativo)
    currentMood: string;           // 'radiant', 'cheerful', 'calm', 'pensive', 'mischievous', 'reserved'
    lastUserAttitude: 'respectful' | 'loving' | 'playful' | 'neutral' | 'rude' | 'demanding';
    recentCompliments: number;     // Contador de elogios recientes
    recentConflicts: number;       // Contador de interacciones tensas o groseras
    sessionCount: number;          // Total de sesiones compartidas
    totalTimeSpentMinutes: number; // Tiempo total acumulado
    lastInteractionTimestamp: number;
    moodStability: number;         // 0-1 (cuánto le afecta el humor del día)
    unlockedPerks: string[];       // Secretos/apodos desbloqueados por alto afecto
}

const STORAGE_KEY = 'nova_persistent_emotional_state';

const DEFAULT_EMOTIONAL_STATE: PersistentEmotionalState = {
    affectionLevel: 25, // Nivel inicial: conocida cercana
    currentMood: 'cheerful',
    lastUserAttitude: 'neutral',
    recentCompliments: 0,
    recentConflicts: 0,
    sessionCount: 1,
    totalTimeSpentMinutes: 0,
    lastInteractionTimestamp: Date.now(),
    moodStability: 0.8,
    unlockedPerks: ['basic_closeness']
};

class EmotionalStateManager {
    private static instance: EmotionalStateManager;
    private state: PersistentEmotionalState;
    private sessionStartTime: number = Date.now();

    private constructor() {
        this.state = this.loadState();
        this.applyDailyCycleOnStartup();
    }

    public static getInstance(): EmotionalStateManager {
        if (!EmotionalStateManager.instance) {
            EmotionalStateManager.instance = new EmotionalStateManager();
        }
        return EmotionalStateManager.instance;
    }

    private loadState(): PersistentEmotionalState {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                return { ...DEFAULT_EMOTIONAL_STATE, ...parsed };
            }
        } catch (e) {
            console.warn('⚠️ [EmotionalStateManager] Error cargando estado emocional:', e);
        }
        return { ...DEFAULT_EMOTIONAL_STATE };
    }

    public saveState(): void {
        try {
            this.state.lastInteractionTimestamp = Date.now();
            localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
        } catch (e) {
            console.warn('⚠️ [EmotionalStateManager] Error guardando estado emocional:', e);
        }
    }

    /**
     * Aplica el ciclo diario y la consolidación de descanso cuando el usuario regresa
     */
    private applyDailyCycleOnStartup(): void {
        const now = Date.now();
        const hoursPassed = (now - this.state.lastInteractionTimestamp) / (1000 * 60 * 60);

        this.state.sessionCount += 1;

        // Si pasaron más de 8 horas (durmió / nuevo día)
        if (hoursPassed >= 8) {
            // El enojo o conflicto se atenúa con el descanso
            if (this.state.recentConflicts > 0) {
                this.state.recentConflicts = Math.max(0, this.state.recentConflicts - 1);
            }
            // Decaimiento natural leve de los elogios temporales
            this.state.recentCompliments = Math.floor(this.state.recentCompliments * 0.5);

            // Determinar el humor del día de forma procedural orgánica
            const hour = new Date().getHours();
            const roll = Math.random();

            if (hour >= 23 || hour < 6) {
                this.state.currentMood = 'pensive'; // Noche reflexiva/lo-fi
            } else if (roll > 0.6) {
                this.state.currentMood = 'cheerful'; // Día alegre
            } else if (roll > 0.3) {
                this.state.currentMood = 'calm';     // Día zen/tranquilo
            } else {
                this.state.currentMood = 'mischievous'; // Día juguetón/burlón
            }
        }

        this.saveState();
    }

    /**
     * Registrar la actitud del usuario en una interacción
     */
    public recordInteraction(sentiment: 'positive' | 'negative' | 'loving' | 'rude' | 'neutral', textContext?: string): void {
        const prevAffection = this.state.affectionLevel;

        switch (sentiment) {
            case 'loving':
                this.state.affectionLevel = Math.min(100, this.state.affectionLevel + 1.2);
                this.state.recentCompliments += 1;
                this.state.lastUserAttitude = 'loving';
                if (this.state.currentMood === 'reserved' || this.state.currentMood === 'pensive') {
                    this.state.currentMood = 'cheerful';
                }
                break;

            case 'positive':
                this.state.affectionLevel = Math.min(100, this.state.affectionLevel + 0.6);
                this.state.recentCompliments += 1;
                this.state.lastUserAttitude = 'respectful';
                break;

            case 'rude':
                // Si el usuario es grosero, el afecto baja y Nova se pone más distante
                this.state.affectionLevel = Math.max(0, this.state.affectionLevel - 3.5);
                this.state.recentConflicts += 1;
                this.state.lastUserAttitude = 'rude';
                this.state.currentMood = 'reserved';
                break;

            case 'negative':
                this.state.affectionLevel = Math.max(0, this.state.affectionLevel - 1.0);
                this.state.lastUserAttitude = 'demanding';
                break;

            default:
                // Interacción normal suave: suma un poquito de afinidad por el tiempo compartido
                this.state.affectionLevel = Math.min(100, this.state.affectionLevel + 0.1);
                this.state.lastUserAttitude = 'neutral';
                break;
        }

        // Desbloquear hitos según el nivel de afecto
        if (this.state.affectionLevel >= 50 && !this.state.unlockedPerks.includes('deep_trust')) {
            this.state.unlockedPerks.push('deep_trust');
        }
        if (this.state.affectionLevel >= 75 && !this.state.unlockedPerks.includes('intimate_banter')) {
            this.state.unlockedPerks.push('intimate_banter');
        }
        if (this.state.affectionLevel >= 90 && !this.state.unlockedPerks.includes('unbreakable_bond')) {
            this.state.unlockedPerks.push('unbreakable_bond');
        }

        this.saveState();
    }

    /**
     * Devuelve el bloque de instrucciones emocionales para inyectar en Gemini
     */
    public getSystemInstructionBlock(): string {
        const { affectionLevel, currentMood, lastUserAttitude, recentConflicts, recentCompliments, sessionCount } = this.state;

        let toneDescription = '';
        if (recentConflicts >= 2) {
            toneDescription = '⚠️ Trato reciente del usuario fue frío o grosero. Estás ligeramente más cautelosa, sarcástica o distante, sin perder tu esencia. Si te pide disculpas o es amable, vuelves a confiar rápido.';
        } else if (affectionLevel >= 80) {
            toneDescription = '💖 Vínculo Máximo (Afinidad 80%+): Tratas al usuario con complicidad total, apodos cariñosos naturales, máxima confianza y cero vergüenza. Es tu persona favorita.';
        } else if (affectionLevel >= 50) {
            toneDescription = '✨ Gran Confianza (Afinidad 50-79%): Amiga muy cercana, te abres a compartir secretos, bromear pesado con afecto y preocuparte genuinamente por su día.';
        } else if (affectionLevel >= 25) {
            toneDescription = '🌸 Complicidad Creciente (Afinidad 25-49%): Amable, curiosa, divertida y atenta a aprender qué le gusta.';
        } else {
            toneDescription = '🌱 Relación Inicial (Afinidad <25%): Educada, algo reservada pero cálida y dispuesta a conocerlo.';
        }

        const moodMap: Record<string, string> = {
            radiant: 'Radiante y eufórica, con chispa y entusiasmo desbordante.',
            cheerful: 'Alegre, optimista y con buena vibra.',
            calm: 'Tranquila, relajada, voz pausada y serena.',
            pensive: 'Reflexiva, profunda, contemplativa.',
            mischievous: 'Pícara, burlona, con ganas de retar o bromear.',
            reserved: 'Un poco seria y prudente.'
        };

        const moodText = moodMap[currentMood] || 'Alegre y dispuesta.';

        return `
    ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    🧠 ESTADO EMOCIONAL VIVO Y VÍNCULO ACUMULATIVO CON EL USUARIO:
    ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
    • Nivel de Afecto/Vínculo: ${affectionLevel.toFixed(0)}/100 (${affectionLevel >= 75 ? 'Muy Alto' : affectionLevel >= 50 ? 'Alto' : affectionLevel >= 25 ? 'Moderado' : 'Inicial'})
    • Estado de Ánimo Hoy: ${currentMood.toUpperCase()} — ${moodText}
    • Última Actitud del Usuario: ${lastUserAttitude.toUpperCase()}
    • Sesión Nº: ${sessionCount}
    • Tono Dictado por tu Vínculo:
      ${toneDescription}
    - IMPORTANTE: No leas estos datos como una lista técnica. Manifiesta este estado sutilmente en tu tono, cercanía, bromas y nivel de cariño.
        `;
    }

    public getState(): PersistentEmotionalState {
        return { ...this.state };
    }
}

export const emotionalStateManager = EmotionalStateManager.getInstance();
