/**
 * Pre-filtro visual 100% local (64x48 px, <0.3 ms) para evaluar fotogramas de cámara y pantalla
 * antes de subirlos a Gemini Cloud.
 *
 * - Escenas normales (rostro, ropa, objetos, videojuegos, escritorio, navegador) pasan a Gemini Live
 *   para que Nova vea, describa y responda con total normalidad incluso en modo íntimo.
 * - Fotogramas con alta exposición cutánea que provocarían un bloqueo 1008/truncated del servidor
 *   se retienen localmente, conservando telemetría no explícita (iluminación y movimiento).
 */

export interface LocalFrameCheckResult {
  shouldHoldLocally: boolean;
  skinRatio: number;
  lowerSkinRatio: number;
  lightingLabel: 'oscura' | 'tenue' | 'buena';
  motionLabel: 'estable' | 'movimiento suave' | 'movimiento activo';
}

const SAMPLE_W = 64;
const SAMPLE_H = 48;

let sharedCanvas: HTMLCanvasElement | null = null;
let sharedCtx: CanvasRenderingContext2D | null = null;
const prevLumaBySource: Record<string, Uint8Array> = {};

function getSampleContext(): CanvasRenderingContext2D | null {
  if (typeof document === 'undefined') return null;
  if (!sharedCanvas) {
    sharedCanvas = document.createElement('canvas');
    sharedCanvas.width = SAMPLE_W;
    sharedCanvas.height = SAMPLE_H;
    sharedCtx = sharedCanvas.getContext('2d', { willReadFrequently: true });
  }
  return sharedCtx;
}

function isLikelySkinPixel(r: number, g: number, b: number): boolean {
  // Regla combinada RGB + YCbCr + saturación para distinguir piel real de paredes cálidas/madera/UI naranja
  if (r <= 90 || g <= 40 || b <= 20) return false;
  if (r <= g || r <= b) return false;
  if (Math.abs(r - g) <= 15) return false;

  const maxC = Math.max(r, g, b);
  const minC = Math.min(r, g, b);
  if (maxC - minC <= 15) return false;
  const sat = maxC > 0 ? (maxC - minC) / maxC : 0;
  if (sat < 0.12 || sat > 0.68) return false;

  const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
  const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
  return cb >= 77 && cb <= 127 && cr >= 133 && cr <= 173;
}

function evaluatePixels(data: Uint8ClampedArray, sourceKey: string): LocalFrameCheckResult {
  const totalPixels = SAMPLE_W * SAMPLE_H;
  const lowerStartRow = Math.floor(SAMPLE_H * 0.38); // Parte media-inferior (evita falsos positivos por acercar la cara)
  let skinCount = 0;
  let lowerSkinCount = 0;
  let lowerTotal = 0;
  let lumaSum = 0;
  let motionDiffSum = 0;

  let prevLuma = prevLumaBySource[sourceKey];
  const hasPrev = Boolean(prevLuma && prevLuma.length === totalPixels);
  if (!prevLuma || prevLuma.length !== totalPixels) {
    prevLuma = new Uint8Array(totalPixels);
    prevLumaBySource[sourceKey] = prevLuma;
  }

  for (let y = 0; y < SAMPLE_H; y++) {
    const isLower = y >= lowerStartRow;
    for (let x = 0; x < SAMPLE_W; x++) {
      const pIdx = y * SAMPLE_W + x;
      const idx = pIdx * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];

      const luma = (r * 77 + g * 150 + b * 29) >> 8;
      lumaSum += luma;

      if (hasPrev) {
        motionDiffSum += Math.abs(luma - prevLuma[pIdx]);
      }
      prevLuma[pIdx] = luma;

      const skin = luma > 42 && luma < 245 && isLikelySkinPixel(r, g, b);
      if (skin) {
        skinCount++;
        if (isLower) lowerSkinCount++;
      }
      if (isLower) lowerTotal++;
    }
  }

  const skinRatio = skinCount / totalPixels;
  const lowerSkinRatio = lowerTotal > 0 ? lowerSkinCount / lowerTotal : 0;
  const avgLuma = lumaSum / totalPixels;
  const avgMotion = hasPrev ? motionDiffSum / totalPixels : 0;

  // Umbral calibrado: rostro + cuello + manos suele ocupar 8%–26% del cuadro.
  // Exposición corporal amplia supera ~42% global o ~34% global con >40% en tercio medio-inferior.
  const shouldHoldLocally =
    skinRatio >= 0.43 || (skinRatio >= 0.34 && lowerSkinRatio >= 0.40);

  const lightingLabel: LocalFrameCheckResult['lightingLabel'] =
    avgLuma < 50 ? 'oscura' : avgLuma < 105 ? 'tenue' : 'buena';

  const motionLabel: LocalFrameCheckResult['motionLabel'] =
    avgMotion < 4 ? 'estable' : avgMotion < 14 ? 'movimiento suave' : 'movimiento activo';

  return {
    shouldHoldLocally,
    skinRatio,
    lowerSkinRatio,
    lightingLabel,
    motionLabel,
  };
}

export function analyzeVideoElementSafety(
  video: HTMLVideoElement | null | undefined,
  sourceKey: string = 'camera'
): LocalFrameCheckResult {
  if (!video || video.videoWidth === 0 || video.videoHeight === 0 || video.readyState < 2) {
    return {
      shouldHoldLocally: false,
      skinRatio: 0,
      lowerSkinRatio: 0,
      lightingLabel: 'buena',
      motionLabel: 'estable',
    };
  }
  const ctx = getSampleContext();
  if (!ctx) {
    return {
      shouldHoldLocally: false,
      skinRatio: 0,
      lowerSkinRatio: 0,
      lightingLabel: 'buena',
      motionLabel: 'estable',
    };
  }
  try {
    ctx.drawImage(video, 0, 0, SAMPLE_W, SAMPLE_H);
    const imgData = ctx.getImageData(0, 0, SAMPLE_W, SAMPLE_H);
    return evaluatePixels(imgData.data, sourceKey);
  } catch {
    return {
      shouldHoldLocally: false,
      skinRatio: 0,
      lowerSkinRatio: 0,
      lightingLabel: 'buena',
      motionLabel: 'estable',
    };
  }
}

export function analyzeBase64FrameSafety(
  base64: string,
  sourceKey: string = 'screen'
): Promise<LocalFrameCheckResult> {
  return new Promise((resolve) => {
    const fallback: LocalFrameCheckResult = {
      shouldHoldLocally: false,
      skinRatio: 0,
      lowerSkinRatio: 0,
      lightingLabel: 'buena',
      motionLabel: 'estable',
    };
    if (!base64 || typeof Image === 'undefined') {
      resolve(fallback);
      return;
    }
    const ctx = getSampleContext();
    if (!ctx) {
      resolve(fallback);
      return;
    }
    const img = new Image();
    img.onload = () => {
      try {
        ctx.drawImage(img, 0, 0, SAMPLE_W, SAMPLE_H);
        const imgData = ctx.getImageData(0, 0, SAMPLE_W, SAMPLE_H);
        resolve(evaluatePixels(imgData.data, sourceKey));
      } catch {
        resolve(fallback);
      }
    };
    img.onerror = () => resolve(fallback);
    const clean = base64.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '');
    img.src = `data:image/jpeg;base64,${clean}`;
  });
}
