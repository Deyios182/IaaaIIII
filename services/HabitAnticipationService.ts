/**
 * HabitAnticipationService — Aprendizaje de Hábitos y Anticipación Inteligente
 *
 * Observa transiciones reales del sistema operativo para aprender patrones del usuario:
 * 1. Horarios frecuentes por aplicación/categoría (ej. "suele programar a las 15h")
 * 2. Cadenas de apps asociadas (ej. "cuando abre VS Code suele abrir Spotify/Terminal")
 * 3. Señales de bloqueo o búsqueda intensa (ej. alternar rápido entre IDE y navegador)
 *
 * Persiste todo localmente en localStorage para mejorar con el uso sin depender de la nube.
 */

export interface HabitPattern {
    app: string;
    hour: number;
    count: number;
    lastSeenAt: number;
}

export interface CoOccurrencePattern {
    triggerApp: string;
    companionApp: string;
    count: number;
    lastSeenAt: number;
}

interface PersistedHabits {
    hourlyApps: Record<string, HabitPattern>;       // key: `${app}@${hour}`
    coOccurrences: Record<string, CoOccurrencePattern>; // key: `${triggerApp}->${companionApp}`
}

const HABITS_STORAGE_KEY = 'nova_learned_habits_v1';

// Apps irrelevantes para aprendizaje de hábitos (ruido de sistema)
const IGNORED_APPS = new Set([
    '', 'explorer', 'searchhost', 'shellexperiencehost', 'startmenuexperiencehost',
    'lockapp', 'dwm', 'taskmgr', 'applicationframehost', 'textinputhost',
    'electron', 'nova ia', 'nova', 'browser'
]);

// Compañeros útiles que tiene sentido sugerir abrir
const USEFUL_COMPANIONS = new Set([
    'spotify', 'discord', 'windowsterminal', 'wt', 'chrome', 'msedge', 'firefox',
    'brave', 'code', 'cursor', 'obs64', 'notion', 'slack', 'postman', 'docker desktop'
]);

const ERROR_TITLE_KEYWORDS = ['error', 'exception', 'failed', 'traceback', 'crash', 'bug', 'stack overflow'];

export class HabitAnticipationService {
    private habits: PersistedHabits = { hourlyApps: {}, coOccurrences: {} };
    private recentLaunches: Array<{ app: string; timestamp: number }> = [];
    private recentSwitches: Array<{ app: string; timestamp: number }> = [];
    private lastActiveApp: string = '';

    constructor() {
        this.load();
    }

    private load() {
        try {
            const raw = localStorage.getItem(HABITS_STORAGE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                this.habits = {
                    hourlyApps: parsed.hourlyApps || {},
                    coOccurrences: parsed.coOccurrences || {}
                };
            }
        } catch {
            // Ignorar si localStorage falla
        }
    }

    private save() {
        try {
            localStorage.setItem(HABITS_STORAGE_KEY, JSON.stringify(this.habits));
        } catch {
            // Ignorar si localStorage está lleno
        }
    }

    /** Registra la apertura de una app y aprende asociaciones con apps abiertas recientemente */
    recordAppLaunch(appName: string, now: number = Date.now()) {
        const app = appName.toLowerCase().trim();
        if (!app || IGNORED_APPS.has(app)) return;

        const hour = new Date(now).getHours();
        const hourlyKey = `${app}@${hour}`;
        const existing = this.habits.hourlyApps[hourlyKey];
        this.habits.hourlyApps[hourlyKey] = {
            app,
            hour,
            count: (existing?.count || 0) + 1,
            lastSeenAt: now
        };

        // Asociar con apps abiertas en los últimos 10 minutos
        const windowMs = 10 * 60 * 1000;
        this.recentLaunches = this.recentLaunches.filter(l => now - l.timestamp <= windowMs);

        if (USEFUL_COMPANIONS.has(app)) {
            for (const prev of this.recentLaunches) {
                if (prev.app === app) continue;
                const pairKey = `${prev.app}->${app}`;
                const prevPair = this.habits.coOccurrences[pairKey];
                this.habits.coOccurrences[pairKey] = {
                    triggerApp: prev.app,
                    companionApp: app,
                    count: (prevPair?.count || 0) + 1,
                    lastSeenAt: now
                };
            }
        }

        this.recentLaunches.push({ app, timestamp: now });
        this.save();
    }

    /** Registra cambios de ventana en primer plano para detectar si el usuario está atascado/buscando mucho */
    recordActiveWindowSwitch(activeApp: string, now: number = Date.now()) {
        const app = activeApp.toLowerCase().trim();
        if (!app || IGNORED_APPS.has(app)) return;

        if (app !== this.lastActiveApp) {
            this.lastActiveApp = app;
            this.recentSwitches.push({ app, timestamp: now });
            // Mantener ventana de 5 minutos
            const fiveMin = 5 * 60 * 1000;
            this.recentSwitches = this.recentSwitches.filter(s => now - s.timestamp <= fiveMin);
        }
    }

    /**
     * Dada una app recién abierta y las apps ya corriendo, devuelve el compañero
     * que el usuario suele abrir junto a ella (si tiene confianza >= 3 y aún no está abierto).
     */
    getSuggestedCompanion(launchedApp: string, runningApps: string[]): CoOccurrencePattern | null {
        const trigger = launchedApp.toLowerCase().trim();
        const runningSet = new Set(runningApps.map(a => a.toLowerCase()));

        let best: CoOccurrencePattern | null = null;
        for (const pattern of Object.values(this.habits.coOccurrences)) {
            if (pattern.triggerApp !== trigger) continue;
            if (pattern.count < 3) continue;
            if (runningSet.has(pattern.companionApp)) continue;
            if (!best || pattern.count > best.count) {
                best = pattern;
            }
        }
        return best;
    }

    /**
     * Devuelve un hábito fuerte para la hora actual (±1h) si el usuario aún no está usando esa app.
     */
    getSuggestedHourlyHabit(currentHour: number, runningApps: string[]): HabitPattern | null {
        const runningSet = new Set(runningApps.map(a => a.toLowerCase()));
        let best: HabitPattern | null = null;

        for (const pattern of Object.values(this.habits.hourlyApps)) {
            const hourDiff = Math.abs(pattern.hour - currentHour);
            if (hourDiff > 1 && hourDiff < 23) continue;
            if (pattern.count < 4) continue;
            if (runningSet.has(pattern.app)) continue;
            if (!best || pattern.count > best.count) {
                best = pattern;
            }
        }
        return best;
    }

    /**
     * Detecta si el usuario parece bloqueado depurando (muchos cambios IDE <-> navegador o título con error).
     */
    detectCodingStruggle(activeApp: string, activeWindowTitle: string): { isStruggling: boolean; reason: string } {
        const titleLower = (activeWindowTitle || '').toLowerCase();
        const hasErrorKeyword = ERROR_TITLE_KEYWORDS.some(k => titleLower.includes(k));
        if (hasErrorKeyword) {
            return { isStruggling: true, reason: `ventana con posible error ("${activeWindowTitle.slice(0, 60)}")` };
        }

        // Contar alternancias recientes entre código y navegador
        const codingSet = new Set(['code', 'cursor', 'windsurf', 'antigravity', 'devenv', 'windowsterminal', 'wt']);
        const browserSet = new Set(['chrome', 'msedge', 'firefox', 'brave', 'arc']);
        let pingPongs = 0;
        for (let i = 1; i < this.recentSwitches.length; i++) {
            const prev = this.recentSwitches[i - 1].app;
            const curr = this.recentSwitches[i].app;
            if ((codingSet.has(prev) && browserSet.has(curr)) || (browserSet.has(prev) && codingSet.has(curr))) {
                pingPongs++;
            }
        }

        if (pingPongs >= 6 && (codingSet.has(activeApp.toLowerCase()) || browserSet.has(activeApp.toLowerCase()))) {
            return { isStruggling: true, reason: `${pingPongs} cambios rápidos entre editor y navegador en 5 min` };
        }

        return { isStruggling: false, reason: '' };
    }

    /** Resumen legible de hábitos aprendidos para inspección o contexto de prompt */
    getLearnedHabitsSummary(): string {
        const topHourly = Object.values(this.habits.hourlyApps)
            .filter(h => h.count >= 2)
            .sort((a, b) => b.count - a.count)
            .slice(0, 3)
            .map(h => `${h.app} (~${String(h.hour).padStart(2, '0')}:00, ${h.count}x)`);

        const topPairs = Object.values(this.habits.coOccurrences)
            .filter(p => p.count >= 2)
            .sort((a, b) => b.count - a.count)
            .slice(0, 3)
            .map(p => `${p.triggerApp} → ${p.companionApp} (${p.count}x)`);

        const parts: string[] = [];
        if (topHourly.length > 0) parts.push(`Horarios: ${topHourly.join(', ')}`);
        if (topPairs.length > 0) parts.push(`Secuencias: ${topPairs.join(', ')}`);
        return parts.join(' | ');
    }
}

export const habitAnticipation = new HabitAnticipationService();
