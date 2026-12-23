/**
 * AnimationMemoryService — Memoria, Aprendizaje y Rotación Inteligente de Animaciones
 *
 * Permite que Nova:
 * 1. Recuerde qué animaciones ha usado recientemente (anti-repetición + exploración de animaciones nuevas).
 * 2. Aprenda qué animaciones funcionan mejor en cada contexto/emoción según tu feedback.
 * 3. Guarde asociaciones explícitas que tú le enseñes por voz (ej. "usa X cuando haya música").
 */

export interface CameraShotRecord {
    preset?: string;
    pos?: [number, number, number];
    look?: [number, number, number];
    score: number;
    uses: number;
    lastUsedAt: number;
}

export interface AnimationMemoryEntry {
    name: string;
    usageCount: number;
    lastUsedAt: number;
    contextScores: Record<string, number>;
    learnedTriggers: string[];
    preferredShots?: CameraShotRecord[];
}

interface PersistedAnimationMemory {
    entries: Record<string, AnimationMemoryEntry>;
}

const ANIM_MEMORY_STORAGE_KEY = 'nova_animation_memory_v1';

class AnimationMemoryService {
    private entries: Record<string, AnimationMemoryEntry> = {};
    private lastPlayed: { name: string; contextTag: string; timestamp: number } | null = null;
    private lastShot: { animName: string; shot: CameraShotRecord; timestamp: number } | null = null;

    constructor() {
        this.load();
    }

    private load() {
        try {
            const raw = localStorage.getItem(ANIM_MEMORY_STORAGE_KEY);
            if (raw) {
                const parsed: PersistedAnimationMemory = JSON.parse(raw);
                this.entries = parsed.entries || {};
            }
        } catch {
            this.entries = {};
        }
    }

    private save() {
        try {
            localStorage.setItem(ANIM_MEMORY_STORAGE_KEY, JSON.stringify({ entries: this.entries }));
        } catch {
            // Ignorar si localStorage está lleno
        }
    }

    private getOrCreate(name: string): AnimationMemoryEntry {
        const key = name.trim();
        if (!this.entries[key]) {
            this.entries[key] = {
                name: key,
                usageCount: 0,
                lastUsedAt: 0,
                contextScores: {},
                learnedTriggers: []
            };
        }
        return this.entries[key];
    }

    /** Registra que Nova acaba de reproducir una animación en un contexto dado */
    recordUsage(animName: string, contextTag: string = 'general') {
        if (!animName || animName.toLowerCase() === 'idle') return;
        const now = Date.now();
        const entry = this.getOrCreate(animName);
        entry.usageCount += 1;
        entry.lastUsedAt = now;
        this.lastPlayed = { name: animName, contextTag: contextTag.toLowerCase(), timestamp: now };
        this.save();
    }

    /**
     * Refuerza positiva o negativamente la última animación reproducida
     * (si ocurrió hace menos de 45 segundos).
     */
    reinforceLastAnimation(delta: number, contextOverride?: string): string | null {
        if (!this.lastPlayed) return null;
        if (Date.now() - this.lastPlayed.timestamp > 45_000) return null;

        const ctx = (contextOverride || this.lastPlayed.contextTag || 'general').toLowerCase();
        const entry = this.getOrCreate(this.lastPlayed.name);
        const current = entry.contextScores[ctx] || 0;
        entry.contextScores[ctx] = Math.max(-10, Math.min(20, current + delta));
        this.save();
        console.log(`🧠 [AnimationMemory] Refuerzo ${delta > 0 ? '+' : ''}${delta} para "${this.lastPlayed.name}" en contexto "${ctx}" (score=${entry.contextScores[ctx]})`);
        return this.lastPlayed.name;
    }

    /**
     * Enseña explícitamente a Nova que una animación pertenece a un contexto/situación.
     */
    teachAssociation(animName: string, contextTag: string, triggerPhrase?: string) {
        const entry = this.getOrCreate(animName);
        const ctx = contextTag.toLowerCase().trim();
        entry.contextScores[ctx] = Math.min(20, (entry.contextScores[ctx] || 0) + 5);
        if (triggerPhrase && !entry.learnedTriggers.includes(triggerPhrase)) {
            entry.learnedTriggers.push(triggerPhrase);
            if (entry.learnedTriggers.length > 8) entry.learnedTriggers.shift();
        }
        this.save();
        console.log(`🎓 [AnimationMemory] Aprendida asociación: "${animName}" → contexto="${ctx}"`, triggerPhrase || '');
    }

    /**
     * Calcula el puntaje inteligente de una animación candidata para un contexto:
     * relevancia semántica + afinidad aprendida + bonus de exploración - penalización por uso reciente.
     */
    scoreCandidate(animName: string, contextTag: string, baseRelevance: number): number {
        const entry = this.entries[animName];
        const ctx = contextTag.toLowerCase();
        const now = Date.now();

        let score = baseRelevance;

        if (!entry || entry.usageCount === 0) {
            // Bonus para explorar animaciones que Nova nunca ha usado
            score += 3.5;
        } else {
            const learned = entry.contextScores[ctx] || 0;
            score += learned * 1.4;

            // Penalización anti-repetición según cuán reciente fue su uso
            const minutesSinceUse = (now - entry.lastUsedAt) / 60_000;
            if (minutesSinceUse < 3) {
                score -= 7.0;
            } else if (minutesSinceUse < 12) {
                score -= 3.5;
            } else if (minutesSinceUse > 60) {
                score += 1.5; // Ligero bonus si hace más de 1h que no se usa
            }
        }

        // Pequeño factor de variedad natural
        score += Math.random() * 1.8;
        return score;
    }

    getEntry(animName: string): AnimationMemoryEntry | undefined {
        return this.entries[animName];
    }

    /** Devuelve un resumen compacto para que Nova recuerde sus favoritas y las aprendidas */
    getMemorySummaryForPrompt(): string {
        const list = Object.values(this.entries);
        if (list.length === 0) return '';

        const learned = list
            .filter(e => e.learnedTriggers.length > 0 || Object.values(e.contextScores).some(s => s >= 3))
            .slice(0, 5)
            .map(e => {
                const topCtx = Object.entries(e.contextScores).sort((a, b) => b[1] - a[1])[0]?.[0];
                const trig = e.learnedTriggers[0];
                return `"${e.name}"${trig ? ` (${trig})` : topCtx ? ` (ideal para ${topCtx})` : ''}`;
            });

        if (learned.length === 0) return '';
        return `\n       - PREFERENCIAS APRENDIDAS DE ANIMACIÓN: ${learned.join(', ')}.`;
    }

    /** Registra una toma de cámara usada durante una animación y aprende si el usuario la eligió */
    recordShot(
        shotData: { preset?: string; pos?: [number, number, number]; look?: [number, number, number] },
        explicitAnimName?: string,
        implicitBoost: number = 1
    ) {
        const now = Date.now();
        const animName = explicitAnimName || (this.lastPlayed && now - this.lastPlayed.timestamp < 90_000 ? this.lastPlayed.name : 'general');
        const entry = this.getOrCreate(animName);
        if (!entry.preferredShots) entry.preferredShots = [];

        let existing = entry.preferredShots.find(s =>
            (shotData.preset && s.preset === shotData.preset) ||
            (!shotData.preset && s.pos && shotData.pos &&
                Math.hypot(s.pos[0] - shotData.pos[0], s.pos[1] - shotData.pos[1], s.pos[2] - shotData.pos[2]) < 0.35)
        );

        if (!existing) {
            existing = {
                preset: shotData.preset,
                pos: shotData.pos,
                look: shotData.look,
                score: implicitBoost,
                uses: 1,
                lastUsedAt: now
            };
            entry.preferredShots.push(existing);
            if (entry.preferredShots.length > 8) {
                entry.preferredShots.sort((a, b) => b.score - a.score);
                entry.preferredShots.pop();
            }
        } else {
            existing.uses += 1;
            existing.lastUsedAt = now;
            existing.score = Math.max(-5, Math.min(20, existing.score + implicitBoost));
            if (shotData.pos) existing.pos = shotData.pos;
            if (shotData.look) existing.look = shotData.look;
        }

        this.lastShot = { animName, shot: existing, timestamp: now };
        this.save();
    }

    /** Refuerza positiva o negativamente la última toma de cámara usada */
    reinforceLastShot(delta: number): string | null {
        if (!this.lastShot || Date.now() - this.lastShot.timestamp > 60_000) return null;
        this.lastShot.shot.score = Math.max(-5, Math.min(20, this.lastShot.shot.score + delta));
        this.save();
        const label = this.lastShot.shot.preset || 'toma personalizada';
        console.log(`📸 [AnimationMemory] Toma "${label}" para "${this.lastShot.animName}" reforzada (${delta > 0 ? '+' : ''}${delta}, score=${this.lastShot.shot.score})`);
        return label;
    }

    /** Devuelve la mejor toma aprendida para una animación (si tiene suficiente confianza) */
    getBestShotForAnimation(animName: string): CameraShotRecord | null {
        const entry = this.entries[animName];
        if (!entry?.preferredShots || entry.preferredShots.length === 0) return null;
        const best = entry.preferredShots
            .filter(s => s.score >= 2)
            .sort((a, b) => b.score - a.score)[0];
        return best || null;
    }

    /** Resumen de mejores tomas aprendidas para inyectar en el prompt */
    getShotSummaryForPrompt(): string {
        const items: string[] = [];
        for (const entry of Object.values(this.entries)) {
            const best = this.getBestShotForAnimation(entry.name);
            if (best) {
                items.push(`"${entry.name}" → ${best.preset || 'ángulo personalizado'}`);
            }
            if (items.length >= 5) break;
        }
        if (items.length === 0) return '';
        return `\n       - MEJORES TOMAS DE CÁMARA APRENDIDAS: ${items.join(', ')}.`;
    }
}

export const animationMemory = new AnimationMemoryService();
