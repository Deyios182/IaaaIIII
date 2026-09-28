
/**
 * Utility functions for basic Voice Biometrics (Fingerprinting)
 * Uses fundamental frequency (F0) Analysis via Autocorrelation.
 */

interface VoiceSignature {
    avgPitch: number;      // Hz
    pitchVariance: number; // Hz deviation
    spectralCentroid?: number;
}

/**
 * Extracts voice signature from raw PCM audio float data (mono).
 * @param buffer Float32Array of audio samples
 * @param sampleRate Sample rate (e.g. 16000 or 44100)
 */
export function extractVoiceFeatures(buffer: Float32Array, sampleRate: number): VoiceSignature | null {
    // 1. RMS Threshold (Ignore silence)
    let sumSq = 0;
    for (let i = 0; i < buffer.length; i++) sumSq += buffer[i] * buffer[i];
    const rms = Math.sqrt(sumSq / buffer.length);
    if (rms < 0.05) return null; // Too quiet

    // 2. Autocorrelation for Pitch (F0)
    const pitch = autoCorrelate(buffer, sampleRate);
    if (pitch === -1) return null; // No clear pitch found (noise/unvoiced)

    // TODO: For variance we need multiple frames. This function returns instantaneous pitch.
    // Ideally we aggregate this over time in Dashboard.

    // 3. Simple Spectral Centroid (Approximate brightness)
    // We don't have FFT here easily without WebAudio AnalyzerNode, so we can use Zero Crossing Rate as a proxy for now
    const zcr = calculateZeroCrossingRate(buffer);

    return {
        avgPitch: pitch,
        pitchVariance: 0, // Needs aggregation context
        spectralCentroid: zcr * sampleRate / 2 // Rough approximation
    };
}

/**
 * Autocorrelation algorithm to detect pitch
 */
function autoCorrelate(buffer: Float32Array, sampleRate: number): number {
    // Perform a naive autocorrelation
    // Limit MAX_SAMPLES to prevent O(N^2) freezing the main thread.
    // 1024 samples at 16kHz allows detecting pitch down to ~15.6Hz, which is plenty for human voice.
    let SIZE = buffer.length;
    let MAX_SAMPLES = Math.min(Math.floor(SIZE / 2), 1024);
    let bestOffset = -1;
    let bestCorrelation = 0;
    let rms = 0;
    let foundGoodCorrelation = false;
    let correlations = new Float32Array(MAX_SAMPLES);

    for (let i = 0; i < SIZE; i++) {
        const val = buffer[i];
        rms += val * val;
    }
    rms = Math.sqrt(rms / SIZE);
    if (rms < 0.01) return -1;

    let lastCorrelation = 1;
    for (let offset = 0; offset < MAX_SAMPLES; offset++) {
        let correlation = 0;

        for (let i = 0; i < MAX_SAMPLES; i++) {
            correlation += Math.abs((buffer[i]) - (buffer[i + offset]));
        }
        correlation = 1 - (correlation / MAX_SAMPLES);
        correlations[offset] = correlation; // store it, for the tweaking we need to do below.

        if ((correlation > 0.9) && (correlation > lastCorrelation)) {
            foundGoodCorrelation = true;
            if (correlation > bestCorrelation) {
                bestCorrelation = correlation;
                bestOffset = offset;
            }
        } else if (foundGoodCorrelation) {
            // short-circuit - we found a good correlation, then it started getting bad
            // no need to continue.
            const shift = (correlations[bestOffset + 1] - correlations[bestOffset - 1]) / correlations[bestOffset];
            return sampleRate / (bestOffset + (8 * shift));
        }
        lastCorrelation = correlation;
    }

    if (bestCorrelation > 0.01) {
        // console.log("f = " + sampleRate/bestOffset + "Hz (rms: " + rms + " confidence: " + bestCorrelation + ")")
        return sampleRate / bestOffset;
    }
    return -1;
}

function calculateZeroCrossingRate(buffer: Float32Array): number {
    let zeros = 0;
    for (let i = 0; i < buffer.length - 1; i++) {
        if ((buffer[i] >= 0 && buffer[i + 1] < 0) || (buffer[i] < 0 && buffer[i + 1] >= 0)) {
            zeros++;
        }
    }
    return zeros / buffer.length;
}

/**
 * Returns similarity score (0.0 to 1.0)
 * 1.0 = identical
 */
export function compareVoiceSignatures(sig1: VoiceSignature, sig2: VoiceSignature): number {
    // Basic Pitch Diff
    const pitchDiff = Math.abs(sig1.avgPitch - sig2.avgPitch);

    // Normalize difference
    // Human voice range ~85Hz to ~255Hz. 
    // A difference of > 40Hz is usually a different person (or different gender/tone)
    const MAX_PITCH_DIFF = 50;

    if (pitchDiff > MAX_PITCH_DIFF) return 0; // Completely different

    // Linear interpolation
    const score = 1 - (pitchDiff / MAX_PITCH_DIFF);
    return Math.max(0, score);
}

/**
 * Detects if a PCM frame contains actual human voice/speech.
 * Differentiates human speech from transient loud noises (claps, taps, coughs, speaker bass thuds).
 */
export function isHumanSpeechFrame(buffer: Float32Array, sampleRate: number = 16000): { isSpeech: boolean; pitch: number; energy: number } {
    let sumSq = 0;
    for (let i = 0; i < buffer.length; i++) sumSq += buffer[i] * buffer[i];
    const rms = Math.sqrt(sumSq / buffer.length);
    
    // Silence floor — subido de 0.010 → 0.015 para ignorar ruidos de fondo muy bajos
    if (rms < 0.015) {
        return { isSpeech: false, pitch: -1, energy: rms };
    }

    const zcr = calculateZeroCrossingRate(buffer);
    // Transient clicks/hisses/sharp noise have very high ZCR (> 0.45)
    if (zcr > 0.45) {
        return { isSpeech: false, pitch: -1, energy: rms };
    }

    const pitch = autoCorrelate(buffer, sampleRate);
    // Human vocal range fundamental frequency is typically 75Hz - 360Hz
    const isVocalPitch = pitch >= 75 && pitch <= 360;

    return {
        // Subido de 0.012 → 0.022: requiere voz más fuerte para considerarla habla humana
        // Esto evita falsos positivos a volume <18% que causaban phantom turns
        isSpeech: isVocalPitch && rms >= 0.022,
        pitch,
        energy: rms
    };
}

/**
 * ⏱️ Biometría de Cadencia y Prosodia Vocal
 * Mide PPM (Palabras por minuto), duración de pausas y variabilidad tonal
 * para generar una radiografía emocional instantánea del usuario.
 */
export interface UserCadenceMetrics {
    wordsPerMinute: number;
    speechRatio: number; // 0-1 (tiempo hablando vs pausas)
    averagePauseDurationMs: number;
    pitchAvgHz: number;
    pitchVariance: number;
    emotionalState: 'STRESSED' | 'RELAXED' | 'EXCITED' | 'TIRED' | 'FOCUSED';
    confidence: number;
    summary: string;
}

export class VoiceCadenceAnalyzer {
    private wordCount = 0;
    private lastSpeechTime = 0;
    private totalSpeechTimeMs = 0;
    private totalPauseTimeMs = 0;
    private pauses: number[] = [];
    private pitches: number[] = [];

    public registerSpeechTurn(text: string, durationMs: number, pitchHz?: number): UserCadenceMetrics {
        const words = text.trim().split(/\s+/).filter(w => w.length > 0).length;
        this.wordCount += words;
        const now = Date.now();

        if (this.lastSpeechTime > 0) {
            const pause = now - this.lastSpeechTime;
            if (pause > 300 && pause < 15000) {
                this.pauses.push(pause);
                this.totalPauseTimeMs += pause;
            }
        }
        this.lastSpeechTime = now;
        this.totalSpeechTimeMs += durationMs;
        if (pitchHz && pitchHz >= 70 && pitchHz <= 380) {
            this.pitches.push(pitchHz);
        }

        // Calcular PPM (Palabras Por Minuto)
        const totalMinutes = Math.max(0.08, (this.totalSpeechTimeMs + this.totalPauseTimeMs) / 60000);
        const wpm = Math.round(this.wordCount / totalMinutes);

        // Ratio de habla vs silencio y pausa promedio
        const speechRatio = this.totalSpeechTimeMs / Math.max(1, this.totalSpeechTimeMs + this.totalPauseTimeMs);
        const avgPause = this.pauses.length > 0 ? this.pauses.reduce((a, b) => a + b, 0) / this.pauses.length : 1200;

        // Tono medio y desviación
        const avgPitch = this.pitches.length > 0 ? this.pitches.reduce((a, b) => a + b, 0) / this.pitches.length : 130;
        const pitchVariance = this.pitches.length > 1
            ? Math.sqrt(this.pitches.map(p => Math.pow(p - avgPitch, 2)).reduce((a, b) => a + b, 0) / this.pitches.length)
            : 15;

        // Radiografía Emocional Biométrica:
        let emotionalState: UserCadenceMetrics['emotionalState'] = 'FOCUSED';
        let summary = 'Cadencia equilibrada y enfocada';

        if (wpm > 145 && avgPause < 750) {
            emotionalState = 'STRESSED';
            summary = `Habla acelerada (${wpm} PPM) con micro-pausas. Tensión o sobrecarga mental.`;
        } else if (wpm > 135 && avgPitch > 145) {
            emotionalState = 'EXCITED';
            summary = `Tono elevado y ritmo activo (${wpm} PPM). Alto entusiasmo o excitación.`;
        } else if (wpm < 85 && avgPause > 1700) {
            emotionalState = 'TIRED';
            summary = `Cadencia lenta (${wpm} PPM) con pausas prolongadas. Cansancio o necesidad de pausa.`;
        } else if (avgPause > 1100 && speechRatio < 0.6) {
            emotionalState = 'RELAXED';
            summary = `Ritmo fluido y pausado (${wpm} PPM). Estado de tranquilidad.`;
        }

        return {
            wordsPerMinute: wpm,
            speechRatio,
            averagePauseDurationMs: Math.round(avgPause),
            pitchAvgHz: Math.round(avgPitch),
            pitchVariance: Math.round(pitchVariance),
            emotionalState,
            confidence: Math.min(0.95, 0.4 + this.wordCount * 0.05),
            summary
        };
    }

    public reset(): void {
        this.wordCount = 0;
        this.lastSpeechTime = 0;
        this.totalSpeechTimeMs = 0;
        this.totalPauseTimeMs = 0;
        this.pauses = [];
        this.pitches = [];
    }
}

