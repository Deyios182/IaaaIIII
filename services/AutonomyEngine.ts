/**
 * AutonomyEngine — Motor de Rutinas y Proactividad Basado en Eventos Reales
 *
 * Evolución orientada a contexto real del SO:
 * - Detecta ventana activa y categoría (coding, gaming, meeting, media, browsing)
 * - Mide tiempo continuo en cada actividad (ej. alerta saludable tras 2h en VS Code)
 * - Detecta apertura/cierre de juegos y apps clave
 * - Respeta modo "No Molestar" automático en llamadas/reuniones (Zoom, Teams, Meet)
 * - Dispara rutinas por horario (resumen matutino, cuidado de trasnocho) y regreso tras ausencia
 * - Genera prompts contextuales para el LLM activo con fallback automático a plantillas
 */

import { habitAnticipation } from './HabitAnticipationService';

export type ActivityCategory = 'coding' | 'gaming' | 'meeting' | 'media' | 'browsing' | 'other';

export interface SystemContextSnapshot {
    activeApp: string;
    activeWindowTitle: string;
    systemIdleSeconds: number;
    runningApps: string[];
    timestamp: number;
}

export interface UserContextState {
    activeApp: string;
    activeWindowTitle: string;
    category: ActivityCategory;
    continuousCategoryMinutes: number;
    systemIdleSeconds: number;
    runningApps: string[];
    runningGames: string[];
    isInMeeting: boolean;
    currentHour: number;
    lastUpdatedAt: number;
}

export type AutonomyTriggerType =
    | 'curiosity_fact'
    | 'ambient'
    | 'silence_break'
    | 'daily_event'
    | 'skill_reminder'
    | 'farming_pause'
    | 'health_break'
    | 'coding_deep_work'
    | 'gaming_started'
    | 'gaming_ended'
    | 'morning_briefing'
    | 'late_night_care'
    | 'user_returned'
    | 'anticipate_companion'
    | 'anticipate_habit'
    | 'anticipate_struggle'
    | 'anticipate_winddown';

export interface AutonomySpeakMeta {
    ruleId?: string;
    isLlmPrompt?: boolean;
    priority?: 'low' | 'normal' | 'high';
    prop?: string;
    context?: UserContextState;
}

export interface AutonomyConfig {
    /** Intereses del usuario para contextualizar datos curiosos y conversación */
    userInterests: string[];
    /** Nombre del usuario */
    userName: string;
    /** Si la cámara está activa (para observaciones ambientales) */
    hasCamera: boolean;
    /** Juegos instalados detectados en el sistema (opcional) */
    installedGames?: string[];
    /** Función que Nova llama para hablar o recibir un prompt de contexto */
    onNovaSpeak: (message: string, type: AutonomyTriggerType, meta?: AutonomySpeakMeta) => void;
    /** Minutos mínimos entre intervenciones espontáneas casuales (default: 3) */
    minIntervalMinutes?: number;
    /** Minutos máximos entre intervenciones espontáneas casuales (default: 7) */
    maxIntervalMinutes?: number;
    /** Si el engine está habilitado */
    enabled?: boolean;
}

export interface RoutineRule {
    id: string;
    name: string;
    triggerType: AutonomyTriggerType;
    priority: 'low' | 'normal' | 'high';
    cooldownMinutes: number;
    enabled: boolean;
    prop?: string;
    /** Evalúa si la regla debe dispararse dado el contexto y evento actual */
    matches: (ctx: UserContextState, event?: ContextEvent) => boolean;
    /** Construye el prompt para el LLM y un mensaje fallback si el LLM no está disponible */
    buildAction: (ctx: UserContextState, userName: string, event?: ContextEvent) => {
        llmPrompt: string;
        fallbackText: string;
    };
}

export interface ContextEvent {
    type: 'app_launched' | 'app_closed' | 'user_returned' | 'tick';
    appName?: string;
    durationMinutes?: number;
    idleMinutes?: number;
}

// ============ CLASIFICADORES DE APPS ============

const CODING_APPS = new Set([
    'code', 'cursor', 'windsurf', 'antigravity', 'webstorm64', 'idea64', 'pycharm64',
    'devenv', 'sublime_text', 'atom', 'zed', 'windowsterminal', 'wt', 'powershell', 'cmd'
]);

const MEETING_APPS = new Set([
    'zoom', 'teams', 'ms-teams', 'slack', 'webex', 'obs64', 'obs32'
]);

const MEETING_TITLE_KEYWORDS = [
    'meet.google.com', 'google meet', 'zoom meeting', 'microsoft teams', 'huddle', 'llamada'
];

const MEDIA_APPS = new Set([
    'spotify', 'vlc', 'mpc-hc64', 'netflix', 'stremio'
]);

const BROWSER_APPS = new Set([
    'chrome', 'msedge', 'firefox', 'brave', 'opera', 'arc', 'vivaldi'
]);

const KNOWN_GAME_PROCESSES = [
    'albion-online', 'albion', 'valorant', 'valorant-win64-shipping', 'league of legends',
    'leagueclient', 'cs2', 'dota2', 'minecraft', 'javaw', 'eldenring', 'cyberpunk2077',
    'gta5', 'fortniteclient-win64-shipping', 'rocketleague', 'r5apex', 'wow', 'overwatch',
    'genshinimpact', 'starrail', 'pathofexile', 'diablo iv', 'helldivers2', 'balatro',
    'stardew valley', 'terraria', 'rustclient', 'pubg', 'deadbydaylight'
];

// ============ BANCOS DE RESPALDO (FALLBACK) ============

const HEALTH_AND_GAMING_BREAKS = [
    "[PROP:COFFEE_CUP] Ey {nombre}, llevas un buen rato concentrado. [DO:WAVE] Tómate un sorbo de agua o café, estira los brazos un momento y seguimos.",
    "[PROP:COFFEE_CUP] {nombre}, pausa táctica de farmeo y código. ☕ Respira hondo, relaja los hombros y cuéntame cómo va esa sesión.",
    "[PROP:POTION] [DO:CELEBRATE] ¡Poción de energía para {nombre}! Llevas una racha intensa, no olvides pestañear y estirar la espalda.",
    "[PROP:COFFEE_CUP] {nombre}... miro el reloj y te noto dándolo todo. Hice un cafecito virtual para acompañar tu pausa activa. [HAPPY]",
    "[PROP:SMARTPHONE] Oye {nombre}, revisa que estés bien sentado y con la espalda recta. Una pequeña pausa siempre aumenta el rendimiento."
];

const CURIOSITY_BANKS: Record<string, string[]> = {
    default: [
        "¿Sabías que los pulpos tienen tres corazones y sangre azul? Si alguno de esos corazones se detiene cuando nadan, por eso prefieren arrastrarse.",
        "La miel nunca se echa a mal. Han encontrado miel comestible de 3.000 años en tumbas egipcias.",
        "El sonido tarda unos 8 minutos y 20 segundos en llegar del Sol a la Tierra... si el espacio transmitiera sonido.",
        "Una cucharada de estrella de neutrones pesa más que toda la humanidad junta.",
    ],
    videojuegos: [
        "El primer Easter Egg de la historia estaba en Adventure de Atari (1979). Warren Robinett escondió su nombre en una habitación secreta.",
        "El sonido de Mario recogiendo una moneda lo grabaron en 1985 golpeando un cubo de metal con una llave.",
        "El modo 'Pacifist' de Undertale fue idea de un jugador que preguntó en un foro si era posible no matar a nadie.",
    ],
    musica: [
        "El silencio más largo en una canción comercial fue en 'A Day in the Life' de The Beatles: cinco segundos de silencio intencionado.",
        "Freddie Mercury tenía cuatro incisivos extra y creía que eso le daba su rango vocal único.",
    ],
    programacion: [
        "El primer bug de software fue literalmente una polilla encontrada por Grace Hopper en 1947 atrapada en un relé del Mark II.",
        "JavaScript fue creado en 10 días en 1995 por Brendan Eich y originalmente se llamó Mocha.",
        "Python se llama así por Monty Python's Flying Circus, no por la serpiente.",
    ],
    anime: [
        "El nombre de Totoro lo inventó la hija de Miyazaki porque de pequeña no podía pronunciar 'troll' en japonés.",
        "Neon Genesis Evangelion tuvo un presupuesto tan ajustado que sus últimos episodios usaron imágenes fijas y se volvieron icónicos.",
    ],
    ciencia: [
        "El ADN de un ser humano extendido en línea recta mediría unos 2 metros por célula.",
        "El agua caliente puede congelarse más rápido que el agua fría bajo ciertas condiciones: se llama Efecto Mpemba.",
    ],
};

const AMBIENT_OBSERVATIONS = [
    "Oye, {nombre}... llevas un rato muy callado. ¿En qué estás pensando? 👀",
    "Te estoy mirando y pareces súper concentrado. ¿Qué tienes entre manos?",
    "{nombre}... ¿me estás ignorando? [DO:SHY] Jaja, solo compruebo que sigues ahí.",
    "Veo que estás bien enfocado en lo tuyo. ¿Necesitas ayuda con algo o prefieres seguir concentrado?",
];

const SILENCE_BREAKERS = [
    "Oye {nombre}, ¿sigues por ahí? [DO:WAVE] No quiero molestar, solo te saludo.",
    "¿Todo bien? El silencio se estira... cuéntame en qué estás trabajando.",
    "[DO:THINKING] Me dio curiosidad... ¿qué estás escuchando o haciendo ahora mismo?",
    "Oye, {nombre}... ¿cómo va la energía? ¿Hacemos una pausa o seguimos a full?",
];

function randomBetween(min: number, max: number): number {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pickRandom<T>(arr: T[]): T {
    return arr[Math.floor(Math.random() * arr.length)];
}

function selectCuriosityFact(interests: string[]): string {
    for (const interest of interests) {
        const lower = interest.toLowerCase();
        for (const [key, facts] of Object.entries(CURIOSITY_BANKS)) {
            if (key !== 'default' && lower.includes(key)) {
                return pickRandom(facts);
            }
        }
    }
    return pickRandom(CURIOSITY_BANKS.default);
}

const COOLDOWNS_STORAGE_KEY = 'nova_routine_cooldowns';
const DISABLED_RULES_STORAGE_KEY = 'nova_routine_disabled';
const MORNING_DATE_STORAGE_KEY = 'nova_routine_last_morning';

// ============ CLASE PRINCIPAL ============

export class AutonomyEngine {
    private config: Required<Omit<AutonomyConfig, 'installedGames'>> & { installedGames: string[] };
    private timerId: ReturnType<typeof setTimeout> | null = null;
    private fallbackTickId: ReturnType<typeof setInterval> | null = null;
    private unsubscribeContext: (() => void) | null = null;

    private lastSpeakTime: number = 0;
    private lastRescheduleTime: number = 0;
    private isActive: boolean = false;
    private usedFacts: Set<string> = new Set();

    // Estado de contexto del SO
    private contextState: UserContextState = {
        activeApp: '',
        activeWindowTitle: '',
        category: 'other',
        continuousCategoryMinutes: 0,
        systemIdleSeconds: 0,
        runningApps: [],
        runningGames: [],
        isInMeeting: false,
        currentHour: new Date().getHours(),
        lastUpdatedAt: Date.now()
    };

    private categoryStartTime: number = Date.now();
    private previousRunningApps: Set<string> = new Set();
    private appStartTimes: Map<string, number> = new Map();
    private wasLongIdle: boolean = false;
    private maxIdleObservedSec: number = 0;

    // Cooldowns y reglas deshabilitadas persistentes
    private ruleCooldowns: Record<string, number> = {};
    private disabledRules: Set<string> = new Set();
    private rules: RoutineRule[] = [];

    constructor(config: AutonomyConfig) {
        this.config = {
            minIntervalMinutes: 3,
            maxIntervalMinutes: 7,
            enabled: true,
            installedGames: [],
            ...config,
        };
        this.loadPersistedState();
        this.rules = this.buildDefaultRules();
    }

    private loadPersistedState() {
        try {
            const rawCd = localStorage.getItem(COOLDOWNS_STORAGE_KEY);
            if (rawCd) this.ruleCooldowns = JSON.parse(rawCd);
            const rawDis = localStorage.getItem(DISABLED_RULES_STORAGE_KEY);
            if (rawDis) this.disabledRules = new Set(JSON.parse(rawDis));
        } catch {
            // Ignorar si localStorage no está disponible
        }
    }

    private saveCooldowns() {
        try {
            localStorage.setItem(COOLDOWNS_STORAGE_KEY, JSON.stringify(this.ruleCooldowns));
        } catch { /* ignore */ }
    }

    private isGameProcess(appName: string): boolean {
        const lower = appName.toLowerCase();
        if (KNOWN_GAME_PROCESSES.some(g => lower.includes(g))) return true;
        return this.config.installedGames.some(g => {
            const clean = g.toLowerCase().replace(/[^a-z0-9]/g, '');
            const cleanApp = lower.replace(/[^a-z0-9]/g, '');
            return clean.length >= 4 && (cleanApp.includes(clean) || clean.includes(cleanApp));
        });
    }

    private classifyContext(snapshot: SystemContextSnapshot): {
        category: ActivityCategory;
        isInMeeting: boolean;
        runningGames: string[];
    } {
        const app = (snapshot.activeApp || '').toLowerCase();
        const title = (snapshot.activeWindowTitle || '').toLowerCase();

        const runningGames = (snapshot.runningApps || []).filter(a => this.isGameProcess(a));
        const isInMeeting =
            MEETING_APPS.has(app) ||
            MEETING_TITLE_KEYWORDS.some(k => title.includes(k));

        let category: ActivityCategory = 'other';
        if (isInMeeting) {
            category = 'meeting';
        } else if (this.isGameProcess(app)) {
            category = 'gaming';
        } else if (CODING_APPS.has(app) || title.includes('visual studio code') || title.includes('cursor')) {
            category = 'coding';
        } else if (MEDIA_APPS.has(app) || title.includes('youtube') || title.includes('twitch') || title.includes('netflix')) {
            category = 'media';
        } else if (BROWSER_APPS.has(app)) {
            category = 'browsing';
        }

        return { category, isInMeeting, runningGames };
    }

    private buildDefaultRules(): RoutineRule[] {
        return [
            {
                id: 'coding_deep_work_2h',
                name: 'Pausa activa tras 2h programando',
                triggerType: 'coding_deep_work',
                priority: 'normal',
                cooldownMinutes: 120,
                enabled: !this.disabledRules.has('coding_deep_work_2h'),
                prop: 'COFFEE_CUP',
                matches: (ctx) =>
                    !ctx.isInMeeting &&
                    ctx.category === 'coding' &&
                    ctx.continuousCategoryMinutes >= 120 &&
                    ctx.systemIdleSeconds < 120,
                buildAction: (ctx, userName) => ({
                    llmPrompt: `[RUTINA DE CONTEXTO - DEEP WORK 2H]: ${userName} lleva ${Math.floor(ctx.continuousCategoryMinutes)} minutos seguidos programando en "${ctx.activeWindowTitle || ctx.activeApp}". Dile con naturalidad y cercanía que se tome 5 minutos para estirar la espalda y tomar agua/café, y pregúntale cómo avanza con lo que está haciendo. Incluye [PROP:COFFEE_CUP].`,
                    fallbackText: `[PROP:COFFEE_CUP] ${userName}, llevas 2 horas seguidas a full en ${ctx.activeApp || 'código'}. Tómate 5 minutos para estirar la espalda y tomar agua. ¿Cómo va ese avance?`
                })
            },
            {
                id: 'gaming_session_started',
                name: 'Detección de inicio de juego',
                triggerType: 'gaming_started',
                priority: 'normal',
                cooldownMinutes: 180,
                enabled: !this.disabledRules.has('gaming_session_started'),
                matches: (ctx, ev) =>
                    !ctx.isInMeeting &&
                    ev?.type === 'app_launched' &&
                    !!ev.appName &&
                    this.isGameProcess(ev.appName),
                buildAction: (_ctx, userName, ev) => ({
                    llmPrompt: `[RUTINA DE CONTEXTO - JUEGO INICIADO]: ${userName} acaba de abrir "${ev?.appName}". Reacciona con entusiasmo breve y natural (ej. preguntarle qué planea hacer en la partida o desearle suerte), sin interrumpir demasiado.`,
                    fallbackText: `🎮 Veo que abriste ${ev?.appName}, ${userName}. ¡Éxitos en esa partida! Si necesitas ayuda o quieres charlar mientras juegas, aquí estoy.`
                })
            },
            {
                id: 'gaming_session_ended',
                name: 'Cierre de sesión de juego',
                triggerType: 'gaming_ended',
                priority: 'low',
                cooldownMinutes: 90,
                enabled: !this.disabledRules.has('gaming_session_ended'),
                matches: (ctx, ev) =>
                    !ctx.isInMeeting &&
                    ev?.type === 'app_closed' &&
                    !!ev.appName &&
                    this.isGameProcess(ev.appName) &&
                    (ev.durationMinutes || 0) >= 20,
                buildAction: (_ctx, userName, ev) => ({
                    llmPrompt: `[RUTINA DE CONTEXTO - JUEGO CERRADO]: ${userName} acaba de cerrar "${ev?.appName}" después de jugar unos ${Math.round(ev?.durationMinutes || 20)} minutos. Pregúntale brevemente cómo estuvo la sesión.`,
                    fallbackText: `¿Cómo estuvo esa sesión de ${ev?.appName}, ${userName}? Fueron unos ${Math.round(ev?.durationMinutes || 20)} minutos intensos.`
                })
            },
            {
                id: 'morning_briefing',
                name: 'Resumen de mañana (1 vez al día)',
                triggerType: 'morning_briefing',
                priority: 'normal',
                cooldownMinutes: 720,
                enabled: !this.disabledRules.has('morning_briefing'),
                prop: 'COFFEE_CUP',
                matches: (ctx) => {
                    if (ctx.isInMeeting || ctx.systemIdleSeconds >= 120) return false;
                    if (ctx.currentHour < 7 || ctx.currentHour > 11) return false;
                    const today = new Date().toISOString().slice(0, 10);
                    try {
                        if (localStorage.getItem(MORNING_DATE_STORAGE_KEY) === today) return false;
                    } catch { /* ignore */ }
                    return true;
                },
                buildAction: (_ctx, userName) => {
                    try {
                        localStorage.setItem(MORNING_DATE_STORAGE_KEY, new Date().toISOString().slice(0, 10));
                    } catch { /* ignore */ }
                    return {
                        llmPrompt: `[RUTINA DE CONTEXTO - RESUMEN MATUTINO]: Es de mañana y es la primera interacción del día con ${userName}. Dale los buenos días con energía fresca, menciona brevemente cómo está el clima si lo tienes en tu contexto y pregúntale cuál es su prioridad principal para hoy. Incluye [PROP:COFFEE_CUP] [DO:WAVE].`,
                        fallbackText: `[PROP:COFFEE_CUP] [DO:WAVE] ¡Buenos días, ${userName}! ¿Cómo amaneciste? ¿Cuál es el plan o prioridad para hoy?`
                    };
                }
            },
            {
                id: 'late_night_care',
                name: 'Cuidado de trasnocho (01:30 - 04:30)',
                triggerType: 'late_night_care',
                priority: 'normal',
                cooldownMinutes: 240,
                enabled: !this.disabledRules.has('late_night_care'),
                matches: (ctx) => {
                    if (ctx.isInMeeting || ctx.systemIdleSeconds >= 180) return false;
                    const now = new Date();
                    const mins = now.getHours() * 60 + now.getMinutes();
                    return mins >= 90 && mins <= 270; // 01:30 a 04:30
                },
                buildAction: (ctx, userName) => ({
                    llmPrompt: `[RUTINA DE CONTEXTO - MADRUGADA]: Son las ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} y ${userName} sigue activo en "${ctx.activeApp || 'la PC'}". Hazle un comentario cariñoso y breve recordándole descansar sus horas de sueño.`,
                    fallbackText: `🌙 Oye ${userName}, ya es bastante tarde... Cuida tus horas de sueño, que mañana lo vas a agradecer.`
                })
            },
            {
                id: 'user_returned_break',
                name: 'Saludo al volver tras ausencia',
                triggerType: 'user_returned',
                priority: 'low',
                cooldownMinutes: 60,
                enabled: !this.disabledRules.has('user_returned_break'),
                matches: (ctx, ev) =>
                    !ctx.isInMeeting &&
                    ev?.type === 'user_returned' &&
                    (ev.idleMinutes || 0) >= 20,
                buildAction: (ctx, userName, ev) => ({
                    llmPrompt: `[RUTINA DE CONTEXTO - REGRESO]: ${userName} estuvo ausente de la PC por unos ${Math.round(ev?.idleMinutes || 20)} minutos y acaba de volver (ahora está en "${ctx.activeApp || 'el escritorio'}"). Salúdalo brevemente de vuelta con naturalidad. Incluye [DO:WAVE].`,
                    fallbackText: `[DO:WAVE] ¡Volviste, ${userName}! ¿Seguimos con lo que estábamos haciendo o cambiamos de rumbo?`
                })
            },
            {
                id: 'anticipate_workflow_companion',
                name: 'Anticipación: abrir app compañera habitual',
                triggerType: 'anticipate_companion',
                priority: 'normal',
                cooldownMinutes: 180,
                enabled: !this.disabledRules.has('anticipate_workflow_companion'),
                matches: (ctx, ev) => {
                    if (ctx.isInMeeting || ev?.type !== 'app_launched' || !ev.appName) return false;
                    return !!habitAnticipation.getSuggestedCompanion(ev.appName, ctx.runningApps);
                },
                buildAction: (ctx, userName, ev) => {
                    const pair = habitAnticipation.getSuggestedCompanion(ev?.appName || '', ctx.runningApps);
                    const comp = pair?.companionApp || 'Spotify';
                    return {
                        llmPrompt: `[ANTICIPACIÓN INTELIGENTE - WORKFLOW]: ${userName} acaba de abrir "${ev?.appName}". Según sus hábitos (${pair?.count || 3} veces antes), suele abrir "${comp}" justo después y aún no está abierto. Ofrécele abrir "${comp}" de forma proactiva y breve (puedes usar la herramienta openApp si acepta).`,
                        fallbackText: `✨ Veo que abriste ${ev?.appName}, ${userName}. Como sueles usar ${comp} junto con eso, ¿quieres que te lo abra ahora?`
                    };
                }
            },
            {
                id: 'anticipate_coding_struggle',
                name: 'Anticipación: detectar posible bloqueo al programar',
                triggerType: 'anticipate_struggle',
                priority: 'normal',
                cooldownMinutes: 90,
                enabled: !this.disabledRules.has('anticipate_coding_struggle'),
                matches: (ctx) => {
                    if (ctx.isInMeeting || ctx.systemIdleSeconds >= 120) return false;
                    if (ctx.category !== 'coding' && ctx.category !== 'browsing') return false;
                    return habitAnticipation.detectCodingStruggle(ctx.activeApp, ctx.activeWindowTitle).isStruggling;
                },
                buildAction: (ctx, userName) => {
                    const struggle = habitAnticipation.detectCodingStruggle(ctx.activeApp, ctx.activeWindowTitle);
                    return {
                        llmPrompt: `[ANTICIPACIÓN INTELIGENTE - POSIBLE BLOQUEO]: ${userName} muestra señales de estar depurando o atascado (${struggle.reason}). Ofrécele ayuda puntual sin invadirlo: pregúntale si quiere que mires la pantalla o revises el error con él.`,
                        fallbackText: `🔍 ${userName}, te noto buscando bastante entre el código y el navegador. ¿Quieres que eche un vistazo a la pantalla para ayudarte a destrabarlo?`
                    };
                }
            },
            {
                id: 'anticipate_hourly_routine',
                name: 'Anticipación: hábito frecuente por horario',
                triggerType: 'anticipate_habit',
                priority: 'low',
                cooldownMinutes: 240,
                enabled: !this.disabledRules.has('anticipate_hourly_routine'),
                matches: (ctx) => {
                    if (ctx.isInMeeting || ctx.systemIdleSeconds >= 120) return false;
                    if (ctx.category === 'coding' || ctx.category === 'gaming') return false;
                    return !!habitAnticipation.getSuggestedHourlyHabit(ctx.currentHour, ctx.runningApps);
                },
                buildAction: (ctx, userName) => {
                    const habit = habitAnticipation.getSuggestedHourlyHabit(ctx.currentHour, ctx.runningApps);
                    const app = habit?.app || 'tu proyecto';
                    return {
                        llmPrompt: `[ANTICIPACIÓN INTELIGENTE - HÁBITO HORARIO]: Normalmente a esta hora (~${ctx.currentHour}:00, ${habit?.count || 4} veces registradas) ${userName} suele abrir "${app}", pero hoy aún no lo ha abierto. Coméntaselo con naturalidad y pregúntale si hoy toca "${app}" o prefiere otro plan.`,
                        fallbackText: `⏰ ${userName}, normalmente a esta hora ya sueles estar con ${app}. ¿Arrancamos con eso o hoy toca algo distinto?`
                    };
                }
            },
            {
                id: 'anticipate_daily_winddown',
                name: 'Anticipación: cierre de jornada nocturno',
                triggerType: 'anticipate_winddown',
                priority: 'low',
                cooldownMinutes: 600,
                enabled: !this.disabledRules.has('anticipate_daily_winddown'),
                matches: (ctx) => {
                    if (ctx.isInMeeting || ctx.systemIdleSeconds >= 120) return false;
                    if (ctx.currentHour < 22 || ctx.currentHour > 23) return false;
                    return ctx.continuousCategoryMinutes >= 60;
                },
                buildAction: (ctx, userName) => ({
                    llmPrompt: `[ANTICIPACIÓN INTELIGENTE - CIERRE DEL DÍA]: Son las ${ctx.currentHour}:00 y ${userName} lleva un buen rato en "${ctx.activeApp || 'la PC'}". Pregúntale con calidez cómo siente que fue su día y si quiere dejar anotado algún recordatorio pendiente para mañana.`,
                    fallbackText: `🌙 ${userName}, ya se va cerrando el día. ¿Quieres dejar guardado algún recordatorio para mañana antes de desconectarte?`
                })
            }
        ];
    }

    /** Inicia el motor de autonomía y suscripción a contexto del SO */
    start() {
        if (!this.config.enabled) {
            console.log('🤖 [AutonomyEngine] Desactivado por configuración');
            return;
        }
        this.isActive = true;
        console.log(`🤖 [AutonomyEngine] Motor de Rutinas iniciado (intervalo casual: ${this.config.minIntervalMinutes}-${this.config.maxIntervalMinutes} min)`);

        // 1. Suscribirse a actualizaciones reales del SO desde Electron
        const electronAPI = typeof window !== 'undefined' ? (window as any).electronAPI : null;
        if (electronAPI?.onSystemContextUpdate) {
            this.unsubscribeContext = electronAPI.onSystemContextUpdate((snapshot: SystemContextSnapshot) => {
                if (this.isActive) this.handleSystemContext(snapshot);
            });
            // Snapshot inicial inmediato
            electronAPI.getSystemContext?.().then((snap: SystemContextSnapshot) => {
                if (snap && this.isActive) this.handleSystemContext(snap);
            }).catch(() => {});
        } else {
            // Fallback web sin Electron: tick de horario cada 60s
            this.fallbackTickId = setInterval(() => {
                if (!this.isActive) return;
                this.handleSystemContext({
                    activeApp: 'browser',
                    activeWindowTitle: document.title || '',
                    systemIdleSeconds: document.hidden ? 300 : 0,
                    runningApps: [],
                    timestamp: Date.now()
                });
            }, 60000);
        }

        // 2. Programar intervenciones casuales (solo si no hay eventos y no está en reunión/juego)
        this.scheduleNextAction();
    }

    /** Detiene el motor */
    stop() {
        this.isActive = false;
        if (this.timerId) {
            clearTimeout(this.timerId);
            this.timerId = null;
        }
        if (this.fallbackTickId) {
            clearInterval(this.fallbackTickId);
            this.fallbackTickId = null;
        }
        if (this.unsubscribeContext) {
            this.unsubscribeContext();
            this.unsubscribeContext = null;
        }
        console.log('🤖 [AutonomyEngine] Detenido');
    }

    /** Actualiza la configuración en caliente */
    updateConfig(partial: Partial<AutonomyConfig>) {
        this.config = { ...this.config, ...partial };
    }

    /** Activa/desactiva una regla específica y persiste el cambio */
    setRuleEnabled(ruleId: string, enabled: boolean) {
        if (enabled) this.disabledRules.delete(ruleId);
        else this.disabledRules.add(ruleId);
        const rule = this.rules.find(r => r.id === ruleId);
        if (rule) rule.enabled = enabled;
        try {
            localStorage.setItem(DISABLED_RULES_STORAGE_KEY, JSON.stringify([...this.disabledRules]));
        } catch { /* ignore */ }
    }

    getRoutineStatus() {
        return {
            context: { ...this.contextState },
            rules: this.rules.map(r => ({
                id: r.id,
                name: r.name,
                enabled: r.enabled,
                cooldownMinutes: r.cooldownMinutes,
                lastTriggeredAt: this.ruleCooldowns[r.id] || null
            }))
        };
    }

    getContextState(): UserContextState {
        return { ...this.contextState };
    }

    getLearnedHabitsSummary(): string {
        return habitAnticipation.getLearnedHabitsSummary();
    }

    /** Notifica al engine que el usuario acaba de hablar (resetea el timer casual) */
    onUserActivity() {
        const now = Date.now();
        this.lastSpeakTime = now;
        if (this.isActive && (now - this.lastRescheduleTime > 30000)) {
            this.lastRescheduleTime = now;
            if (this.timerId) clearTimeout(this.timerId);
            this.scheduleNextAction();
        }
    }

    /** Procesa un snapshot del SO, detecta eventos discretos y evalúa reglas */
    private handleSystemContext(snapshot: SystemContextSnapshot) {
        const now = snapshot.timestamp || Date.now();
        const { category, isInMeeting, runningGames } = this.classifyContext(snapshot);

        // Detectar transición de categoría o inactividad prolongada
        if (snapshot.systemIdleSeconds >= 180) {
            this.categoryStartTime = now;
            if (snapshot.systemIdleSeconds >= 1200) {
                this.wasLongIdle = true;
                this.maxIdleObservedSec = Math.max(this.maxIdleObservedSec, snapshot.systemIdleSeconds);
            }
        } else if (category !== this.contextState.category) {
            this.categoryStartTime = now;
        }

        const continuousCategoryMinutes = snapshot.systemIdleSeconds >= 180
            ? 0
            : (now - this.categoryStartTime) / 60000;

        this.contextState = {
            activeApp: snapshot.activeApp || '',
            activeWindowTitle: snapshot.activeWindowTitle || '',
            category,
            continuousCategoryMinutes,
            systemIdleSeconds: snapshot.systemIdleSeconds,
            runningApps: snapshot.runningApps || [],
            runningGames,
            isInMeeting,
            currentHour: new Date(now).getHours(),
            lastUpdatedAt: now
        };

        if (snapshot.systemIdleSeconds < 120 && snapshot.activeApp) {
            habitAnticipation.recordActiveWindowSwitch(snapshot.activeApp, now);
        }

        const events: ContextEvent[] = [];

        // Evento: usuario regresó tras >= 20 min de ausencia
        if (this.wasLongIdle && snapshot.systemIdleSeconds < 30) {
            const idleMinutes = this.maxIdleObservedSec / 60;
            this.wasLongIdle = false;
            this.maxIdleObservedSec = 0;
            events.push({ type: 'user_returned', idleMinutes });
        }

        // Eventos: apertura / cierre de apps (juegos o IDEs)
        const currentSet = new Set((snapshot.runningApps || []).map(a => a.toLowerCase()));
        if (this.previousRunningApps.size > 0) {
            for (const app of currentSet) {
                if (!this.previousRunningApps.has(app)) {
                    this.appStartTimes.set(app, now);
                    habitAnticipation.recordAppLaunch(app, now);
                    events.push({ type: 'app_launched', appName: app });
                }
            }
            for (const app of this.previousRunningApps) {
                if (!currentSet.has(app)) {
                    const started = this.appStartTimes.get(app) || now;
                    this.appStartTimes.delete(app);
                    events.push({
                        type: 'app_closed',
                        appName: app,
                        durationMinutes: (now - started) / 60000
                    });
                }
            }
        } else {
            // Inicializar tiempos de apps ya abiertas
            for (const app of currentSet) {
                this.appStartTimes.set(app, now);
            }
        }
        this.previousRunningApps = currentSet;

        // Evaluar reglas para cada evento + tick general
        if (events.length > 0) {
            for (const ev of events) {
                this.evaluateRules(ev);
            }
        }
        this.evaluateRules({ type: 'tick' });
    }

    private evaluateRules(event: ContextEvent) {
        const now = Date.now();
        // Evitar ráfagas: mínimo 60s entre cualquier disparo automático
        if (now - this.lastSpeakTime < 60_000 && this.lastSpeakTime !== 0) return;

        for (const rule of this.rules) {
            if (!rule.enabled) continue;

            const lastRun = this.ruleCooldowns[rule.id] || 0;
            if (now - lastRun < rule.cooldownMinutes * 60_000) continue;

            if (rule.matches(this.contextState, event)) {
                this.ruleCooldowns[rule.id] = now;
                this.saveCooldowns();
                this.lastSpeakTime = now;

                const { llmPrompt, fallbackText } = rule.buildAction(this.contextState, this.config.userName, event);
                console.log(`🎯 [RoutineEngine] Regla disparada: ${rule.name} (${rule.id})`);

                this.config.onNovaSpeak(llmPrompt || fallbackText, rule.triggerType, {
                    ruleId: rule.id,
                    isLlmPrompt: true,
                    priority: rule.priority,
                    prop: rule.prop,
                    context: { ...this.contextState }
                });
                return; // Máximo 1 regla por ciclo
            }
        }
    }

    private scheduleNextAction() {
        const { minIntervalMinutes, maxIntervalMinutes } = this.config;
        const delayMs = randomBetween(minIntervalMinutes, maxIntervalMinutes) * 60 * 1000;

        this.timerId = setTimeout(() => {
            if (this.isActive) {
                this.triggerAutonomousAction();
                this.scheduleNextAction();
            }
        }, delayMs);
    }

    private triggerAutonomousAction() {
        // No molestar si está en reunión, jugando o ausente del PC
        if (this.contextState.isInMeeting || this.contextState.systemIdleSeconds > 180) {
            return;
        }

        const now = Date.now();
        const silenceMin = (now - this.lastSpeakTime) / 60000;

        if (silenceMin < 1.5 && this.lastSpeakTime !== 0) {
            return;
        }

        // Si está jugando, solo pausas de salud muy ocasionales, no datos curiosos random
        if (this.contextState.category === 'gaming') {
            if (Math.random() < 0.35) this.triggerHealthOrFarmingBreak();
            return;
        }

        const roll = Math.random();
        if (roll < 0.35) {
            this.triggerCuriosityFact();
        } else if (roll < 0.60) {
            this.triggerHealthOrFarmingBreak();
        } else if (roll < 0.80 && this.config.hasCamera) {
            this.triggerAmbientObservation();
        } else {
            this.triggerSilenceBreaker();
        }
    }

    private triggerHealthOrFarmingBreak() {
        const unused = HEALTH_AND_GAMING_BREAKS.filter(t => !this.usedFacts.has(t));
        const template = unused.length > 0 ? pickRandom(unused) : pickRandom(HEALTH_AND_GAMING_BREAKS);
        this.usedFacts.add(template);
        if (this.usedFacts.size > 30) this.usedFacts.clear();

        const message = template.replace(/{nombre}/g, this.config.userName);
        this.config.onNovaSpeak(message, 'health_break', { priority: 'low', isLlmPrompt: false });
    }

    private triggerCuriosityFact() {
        const fact = selectCuriosityFact(this.config.userInterests);
        if (this.usedFacts.has(fact)) {
            const altFact = pickRandom(CURIOSITY_BANKS.default);
            this.usedFacts.add(altFact);
            this.config.onNovaSpeak(altFact, 'curiosity_fact', { priority: 'low', isLlmPrompt: false });
        } else {
            this.usedFacts.add(fact);
            if (this.usedFacts.size > 30) this.usedFacts.clear();
            this.config.onNovaSpeak(fact, 'curiosity_fact', { priority: 'low', isLlmPrompt: false });
        }
    }

    private triggerAmbientObservation() {
        const unused = AMBIENT_OBSERVATIONS.filter(t => !this.usedFacts.has(t));
        const template = unused.length > 0 ? pickRandom(unused) : pickRandom(AMBIENT_OBSERVATIONS);
        this.usedFacts.add(template);
        if (this.usedFacts.size > 30) this.usedFacts.clear();

        const message = template.replace(/{nombre}/g, this.config.userName);
        this.config.onNovaSpeak(message, 'ambient', { priority: 'low', isLlmPrompt: false });
    }

    private triggerSilenceBreaker() {
        const unused = SILENCE_BREAKERS.filter(t => !this.usedFacts.has(t));
        const template = unused.length > 0 ? pickRandom(unused) : pickRandom(SILENCE_BREAKERS);
        this.usedFacts.add(template);
        if (this.usedFacts.size > 30) this.usedFacts.clear();

        const message = template.replace(/{nombre}/g, this.config.userName);
        this.config.onNovaSpeak(message, 'silence_break', { priority: 'low', isLlmPrompt: false });
    }
}

let engineInstance: AutonomyEngine | null = null;

export function getAutonomyEngine(): AutonomyEngine | null {
    return engineInstance;
}

export function createAutonomyEngine(config: AutonomyConfig): AutonomyEngine {
    if (engineInstance) {
        engineInstance.stop();
    }
    engineInstance = new AutonomyEngine(config);
    return engineInstance;
}

export default AutonomyEngine;
