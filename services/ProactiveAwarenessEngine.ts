/**
 * Proactive Awareness Engine - Sistema de consciencia situacional y reacciones proactivas
 * 
 * Monitorea:
 * 1. Fatiga / Tiempo continuo de trabajo frente al PC (notifica a las 2h para descansar).
 * 2. Horarios y cambios biológicos (madrugada, noche tarde, mañana).
 * 3. Inactividad prolongada (saludos espontáneos sutiles al retomar contacto).
 */

export interface ProactiveEvent {
    type: 'fatigue_alert' | 'late_night_care' | 'morning_energy' | 'idle_check';
    message: string;
    suggestedAction?: string;
    timestamp: number;
}

type ProactiveCallback = (event: ProactiveEvent) => void;

class ProactiveAwarenessEngine {
    private static instance: ProactiveAwarenessEngine;
    private sessionStartTime: number = Date.now();
    private lastInteractionTime: number = Date.now();
    private timerId: any = null;
    private listeners: Set<ProactiveCallback> = new Set();
    private hasTriggeredFatigueToday: boolean = false;
    private hasTriggeredLateNight: boolean = false;

    private constructor() {
        this.startMonitoring();
    }

    public static getInstance(): ProactiveAwarenessEngine {
        if (!ProactiveAwarenessEngine.instance) {
            ProactiveAwarenessEngine.instance = new ProactiveAwarenessEngine();
        }
        return ProactiveAwarenessEngine.instance;
    }

    public subscribe(cb: ProactiveCallback): () => void {
        this.listeners.add(cb);
        return () => this.listeners.delete(cb);
    }

    public recordUserActivity(): void {
        this.lastInteractionTime = Date.now();
    }

    private emit(event: ProactiveEvent): void {
        console.log(`⏰ [ProactiveAwareness] Disparando evento proactivo:`, event);
        this.listeners.forEach(cb => cb(event));

        // Enviar notificación de sistema en Electron si la ventana está en segundo plano
        if (typeof window !== 'undefined' && (window as any).electronAPI?.showNotification) {
            (window as any).electronAPI.showNotification('Nova', event.message);
        }
    }

    private startMonitoring(): void {
        if (typeof window === 'undefined') return;

        // Verificar cada 5 minutos
        this.timerId = setInterval(() => {
            this.checkConditions();
        }, 5 * 60 * 1000);

        // Verificación inicial a los 30 segundos
        setTimeout(() => this.checkConditions(), 30000);
    }

    private checkConditions(): void {
        const now = new Date();
        const hour = now.getHours();
        const sessionDurationMinutes = (Date.now() - this.sessionStartTime) / (1000 * 60);

        // 1. Alerta de descanso / fatiga si lleva 2 horas seguidas activas
        if (sessionDurationMinutes >= 115 && !this.hasTriggeredFatigueToday) {
            this.hasTriggeredFatigueToday = true;
            this.emit({
                type: 'fatigue_alert',
                message: 'Oye... llevas casi 2 horas frente a la pantalla. Tómate 5 minutos, estira el cuerpo y toma un vaso de agua 🥤✨',
                timestamp: Date.now()
            });
            return;
        }

        // 2. Alerta de madrugada / trasnocho (entre 1:30 AM y 5:00 AM)
        if ((hour >= 2 && hour <= 4) && !this.hasTriggeredLateNight) {
            this.hasTriggeredLateNight = true;
            this.emit({
                type: 'late_night_care',
                message: 'Es bastante tarde ya... ¿aún despierto? Cuida tus horas de sueño, que mañana lo agradecerás 🌙💤',
                timestamp: Date.now()
            });
            return;
        }
    }

    public getSessionDurationMinutes(): number {
        return Math.floor((Date.now() - this.sessionStartTime) / (1000 * 60));
    }
}

export const proactiveAwareness = ProactiveAwarenessEngine.getInstance();
