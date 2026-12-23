import React, { useEffect, useMemo, useRef, useState } from 'react';
import { animationStore } from '../utils/animationStore';
import {
  DEFAULT_MOCAP_EDIT,
  exportMocapToVmd,
  MocapEditOptions,
  MocapFrame,
  processMocapFrames,
  QUICK_POSE_PRESETS,
  ensureHolistic,
  solvePoseFromHolistic,
} from '../utils/videoPoseToVmd';

interface AnimationCreatorPanelProps {
  onSaved: (animName: string) => void;
}

const dispatchLivePose = (pose: any | null) => {
  window.dispatchEvent(new CustomEvent('nova-live-mocap', { detail: pose }));
};

export const AnimationCreatorPanel: React.FC<AnimationCreatorPanelProps> = ({ onSaved }) => {
  const [sourceTab, setSourceTab] = useState<'camera' | 'video' | 'presets'>('camera');
  const [animName, setAnimName] = useState('');

  // Cámara en vivo
  const camVideoRef = useRef<HTMLVideoElement>(null);
  const [camActive, setCamActive] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const isRecordingRef = useRef(false);
  const recStartRef = useRef(0);
  const recFramesRef = useRef<MocapFrame[]>([]);
  const [recCount, setRecCount] = useState(0);
  const camStopperRef = useRef<(() => void) | null>(null);

  // Video en vivo (local o URL)
  const vidPlayerRef = useRef<HTMLVideoElement>(null);
  const vidInputRef = useRef<HTMLInputElement>(null);
  const [videoUrlInput, setVideoUrlInput] = useState('');
  const [loadedVideoSrc, setLoadedVideoSrc] = useState<string | null>(null);
  const [videoBusy, setVideoBusy] = useState(false);
  const [videoTrackingLive, setVideoTrackingLive] = useState(false);
  const vidStopperRef = useRef<(() => void) | null>(null);

  // Editor de corrección post-captura
  const [rawFrames, setRawFrames] = useState<MocapFrame[]>([]);
  const [editOpts, setEditOpts] = useState<MocapEditOptions>(DEFAULT_MOCAP_EDIT);
  const [isPreviewPlaying, setIsPreviewPlaying] = useState(false);
  const [previewIdx, setPreviewIdx] = useState(0);

  const processedFrames = useMemo(
    () => processMocapFrames(rawFrames, editOpts),
    [rawFrames, editOpts]
  );

  // Activar modo quieto en el avatar al abrir el Creador y restaurar al salir
  useEffect(() => {
    window.dispatchEvent(new CustomEvent('nova-creator-mode', { detail: { active: true } }));
    return () => {
      camStopperRef.current?.();
      vidStopperRef.current?.();
      dispatchLivePose(null);
      window.dispatchEvent(new CustomEvent('nova-creator-mode', { detail: { active: false } }));
    };
  }, []);

  // Reproducción de previsualización en el editor de corrección
  useEffect(() => {
    if (!isPreviewPlaying || processedFrames.length === 0) return;
    let rafId = 0;
    const totalDur = processedFrames[processedFrames.length - 1].time || 1;
    const startTs = performance.now();

    const tick = () => {
      const elapsed = ((performance.now() - startTs) / 1000) % Math.max(0.1, totalDur);
      let idx = 0;
      for (let i = 0; i < processedFrames.length; i++) {
        if (processedFrames[i].time <= elapsed) idx = i;
        else break;
      }
      setPreviewIdx(idx);
      dispatchLivePose(processedFrames[idx].pose);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPreviewPlaying, processedFrames]);

  // Helper común: ejecutar Holistic sobre un elemento <video> en tiempo real
  const startLiveTrackingLoop = async (
    videoEl: HTMLVideoElement,
    onFramePose: (pose: any) => void
  ): Promise<() => void> => {
    const holistic = await ensureHolistic();
    let latestPose: any = null;
    holistic.onResults((res: any) => {
      const p = solvePoseFromHolistic(res);
      if (p) latestPose = p;
    });

    const canvas = document.createElement('canvas');
    canvas.width = 384;
    canvas.height = 216;
    const ctx = canvas.getContext('2d');
    let stopped = false;
    let sending = false;

    const loop = async () => {
      if (stopped) return;
      if (ctx && videoEl.readyState >= 2 && !videoEl.paused && !sending) {
        sending = true;
        try {
          ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);
          await holistic.send({ image: canvas });
          if (latestPose && !stopped) {
            onFramePose(latestPose);
          }
        } catch {
          // ignorar frame fallido
        } finally {
          sending = false;
        }
      }
      if (!stopped) requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);

    return () => {
      stopped = true;
      try { holistic.close(); } catch { }
    };
  };

  // 1. CÁMARA EN TIEMPO REAL
  const handleToggleCamera = async () => {
    if (camActive) {
      camStopperRef.current?.();
      camStopperRef.current = null;
      setCamActive(false);
      setIsRecording(false);
      isRecordingRef.current = false;
      dispatchLivePose(null);
      return;
    }

    try {
      setIsPreviewPlaying(false);
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 360 } });
      if (!camVideoRef.current) return;
      camVideoRef.current.srcObject = stream;
      await camVideoRef.current.play();
      setCamActive(true);

      const stopLoop = await startLiveTrackingLoop(camVideoRef.current, (pose) => {
        dispatchLivePose(pose);
        if (isRecordingRef.current) {
          const t = (performance.now() - recStartRef.current) / 1000;
          recFramesRef.current.push({ time: t, pose });
          setRecCount(recFramesRef.current.length);
        }
      });

      camStopperRef.current = () => {
        stopLoop();
        stream.getTracks().forEach((t) => t.stop());
      };
    } catch (err: any) {
      alert(`No se pudo activar la cámara: ${err?.message || err}`);
    }
  };

  const handleToggleCamRecord = () => {
    if (!camActive) return;
    if (!isRecording) {
      recFramesRef.current = [];
      recStartRef.current = performance.now();
      setRecCount(0);
      isRecordingRef.current = true;
      setIsRecording(true);
    } else {
      isRecordingRef.current = false;
      setIsRecording(false);
      if (recFramesRef.current.length > 2) {
        setRawFrames([...recFramesRef.current]);
        setEditOpts(DEFAULT_MOCAP_EDIT);
        // Apagar cámara para pasar directo a corregir/previsualizar
        camStopperRef.current?.();
        camStopperRef.current = null;
        setCamActive(false);
        setIsPreviewPlaying(true);
      } else {
        alert('Grabación muy corta. Intenta moverte frente a la cámara al menos 1-2 segundos.');
      }
    }
  };

  // 2. VIDEO EN TIEMPO REAL (LOCAL O URL)
  const handleLoadVideoUrl = async () => {
    const url = videoUrlInput.trim();
    if (!url) return;
    setVideoBusy(true);
    try {
      const api = (window as any).electronAPI;
      if (api?.downloadVideoFromUrl) {
        const res = await api.downloadVideoFromUrl(url);
        if (!res?.success || !res?.buffer) {
          throw new Error(res?.error || 'No se pudo descargar el video.');
        }
        const blob = new Blob([res.buffer], { type: res.mimeType || 'video/mp4' });
        if (loadedVideoSrc) URL.revokeObjectURL(loadedVideoSrc);
        setLoadedVideoSrc(URL.createObjectURL(blob));
      } else {
        setLoadedVideoSrc(url);
      }
    } catch (err: any) {
      alert(`Error cargando URL: ${err?.message || err}`);
    } finally {
      setVideoBusy(false);
    }
  };

  const handleToggleVideoLiveTrack = async () => {
    const vid = vidPlayerRef.current;
    if (!vid || !loadedVideoSrc) return;

    if (videoTrackingLive) {
      vidStopperRef.current?.();
      vidStopperRef.current = null;
      vid.pause();
      setVideoTrackingLive(false);
      if (recFramesRef.current.length > 2) {
        setRawFrames([...recFramesRef.current]);
        setEditOpts(DEFAULT_MOCAP_EDIT);
        setIsPreviewPlaying(true);
      } else {
        dispatchLivePose(null);
      }
      return;
    }

    setIsPreviewPlaying(false);
    recFramesRef.current = [];
    setRecCount(0);
    vid.currentTime = 0;
    await vid.play();
    setVideoTrackingLive(true);

    const stopLoop = await startLiveTrackingLoop(vid, (pose) => {
      dispatchLivePose(pose);
      recFramesRef.current.push({ time: vid.currentTime, pose });
      setRecCount(recFramesRef.current.length);
    });

    const onEnded = () => {
      stopLoop();
      vid.removeEventListener('ended', onEnded);
      setVideoTrackingLive(false);
      if (recFramesRef.current.length > 2) {
        setRawFrames([...recFramesRef.current]);
        setEditOpts(DEFAULT_MOCAP_EDIT);
        setIsPreviewPlaying(true);
      }
    };
    vid.addEventListener('ended', onEnded);

    vidStopperRef.current = () => {
      stopLoop();
      vid.removeEventListener('ended', onEnded);
    };
  };

  // 3. GUARDAR .VMD CORREGIDO
  const handleSaveAnimation = async () => {
    if (processedFrames.length === 0) return;
    setIsPreviewPlaying(false);
    dispatchLivePose(null);
    const { blob, duration } = exportMocapToVmd(processedFrames);
    const baseName =
      (animName || `Anim_${Date.now()}`).replace(/[^a-zA-Z0-9_\-\s]/g, '').trim() ||
      `Anim_${Date.now()}`;
    const vmdFile = new File([blob], `${baseName}.vmd`, { type: 'application/octet-stream' });
    const vmdUrl = URL.createObjectURL(blob);
    await animationStore.add(
      {
        name: baseName,
        url: vmdUrl,
        type: 'vmd',
        source: 'custom',
        hasCamera: false,
        useCamera: false,
        hasFacial: true,
        useFacial: true,
        displayName: baseName,
        category: 'dance',
        duration,
      },
      vmdFile
    );
    setAnimName('');
    // Salir del modo quieto para reproducir y probar la animación recién guardada
    window.dispatchEvent(new CustomEvent('nova-creator-mode', { detail: { active: false } }));
    onSaved(baseName);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-bold text-indigo-300 uppercase tracking-wider flex items-center gap-1.5">
          <span className="material-symbols-outlined text-sm">movie_filter</span>
          Estudio de Captura y Animación
        </h2>
        {rawFrames.length > 0 && (
          <button
            onClick={() => {
              setIsPreviewPlaying(false);
              dispatchLivePose(null);
              setRawFrames([]);
            }}
            className="text-[10px] text-slate-400 hover:text-red-300 cursor-pointer"
          >
            Descartar captura
          </button>
        )}
      </div>

      {/* Selector de Fuente */}
      <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-900/80 border border-white/5">
        <button
          onClick={() => setSourceTab('camera')}
          className={`py-1.5 rounded-lg text-[10px] font-bold cursor-pointer ${sourceTab === 'camera' ? 'bg-rose-600 text-white' : 'text-slate-400 hover:text-slate-200'}`}
        >
          📷 Cámara Vivo
        </button>
        <button
          onClick={() => setSourceTab('video')}
          className={`py-1.5 rounded-lg text-[10px] font-bold cursor-pointer ${sourceTab === 'video' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'}`}
        >
          🎬 Video Vivo
        </button>
        <button
          onClick={() => setSourceTab('presets')}
          className={`py-1.5 rounded-lg text-[10px] font-bold cursor-pointer ${sourceTab === 'presets' ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-slate-200'}`}
        >
          ⚡ Presets 1-Clic
        </button>
      </div>

      {/* FUENTE 1: CÁMARA EN TIEMPO REAL */}
      {sourceTab === 'camera' && (
        <div className="p-2.5 rounded-xl bg-slate-900/70 border border-white/5 space-y-2">
          <video
            ref={camVideoRef}
            muted
            playsInline
            className="w-full h-36 bg-black rounded-lg object-cover border border-white/10"
          />
          <p className="text-[10px] text-slate-400">
            {camActive
              ? isRecording
                ? `🔴 Grabando en vivo (${recCount} frames)... Muévete y luego pulsa Detener para corregir.`
                : '🟢 Tracking en tiempo real activo: el avatar te imita ahora mismo.'
              : 'Activa tu cámara para que el avatar imite tu cuerpo y rostro en vivo.'}
          </p>
          <div className="flex gap-1.5">
            <button
              onClick={handleToggleCamera}
              className={`flex-1 py-1.5 rounded-lg text-[10px] font-bold cursor-pointer ${camActive ? 'bg-slate-700 hover:bg-slate-600 text-slate-200' : 'bg-indigo-600 hover:bg-indigo-500 text-white'}`}
            >
              {camActive ? 'Apagar Cámara' : '1. Activar Tracking en Vivo'}
            </button>
            <button
              onClick={handleToggleCamRecord}
              disabled={!camActive}
              className={`flex-1 py-1.5 rounded-lg text-[10px] font-bold cursor-pointer disabled:opacity-40 ${isRecording ? 'bg-red-600 hover:bg-red-500 text-white animate-pulse' : 'bg-rose-600 hover:bg-rose-500 text-white'}`}
            >
              {isRecording ? '⏹️ Detener y Corregir' : '2. 🔴 Grabar'}
            </button>
          </div>
        </div>
      )}

      {/* FUENTE 2: VIDEO EN TIEMPO REAL */}
      {sourceTab === 'video' && (
        <div className="p-2.5 rounded-xl bg-slate-900/70 border border-white/5 space-y-2">
          <div className="flex gap-1.5">
            <input
              type="text"
              value={videoUrlInput}
              onChange={(e) => setVideoUrlInput(e.target.value)}
              placeholder="URL de video (MP4, YouTube, TikTok...)"
              disabled={videoBusy || videoTrackingLive}
              className="flex-1 px-2 py-1.5 rounded-lg bg-slate-950/80 border border-slate-700/70 text-[10px] text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
            />
            <button
              onClick={handleLoadVideoUrl}
              disabled={videoBusy || videoTrackingLive || !videoUrlInput.trim()}
              className="px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-[10px] font-bold cursor-pointer"
            >
              {videoBusy ? 'Bajando...' : 'Cargar'}
            </button>
          </div>
          <button
            onClick={() => vidInputRef.current?.click()}
            disabled={videoBusy || videoTrackingLive}
            className="w-full py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-[10px] font-bold cursor-pointer"
          >
            📁 O subir video local (.mp4 / .webm)
          </button>
          <input
            ref={vidInputRef}
            type="file"
            accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) {
                if (loadedVideoSrc) URL.revokeObjectURL(loadedVideoSrc);
                setLoadedVideoSrc(URL.createObjectURL(f));
                if (!animName) setAnimName(f.name.replace(/\.[^.]+$/, ''));
              }
              e.target.value = '';
            }}
          />
          {loadedVideoSrc && (
            <div className="space-y-1.5">
              <video
                ref={vidPlayerRef}
                src={loadedVideoSrc}
                controls={!videoTrackingLive}
                muted
                playsInline
                className="w-full h-36 bg-black rounded-lg object-contain border border-white/10"
              />
              <button
                onClick={handleToggleVideoLiveTrack}
                className={`w-full py-1.5 rounded-lg text-[10px] font-bold cursor-pointer text-white ${videoTrackingLive ? 'bg-red-600 hover:bg-red-500' : 'bg-emerald-600 hover:bg-emerald-500'}`}
              >
                {videoTrackingLive
                  ? `⏹️ Detener y pasar a Editor (${recCount} frames)`
                  : '▶ Reproducir y Trackear en Tiempo Real'}
              </button>
            </div>
          )}
        </div>
      )}

      {/* FUENTE 3: PRESETS 1-CLIC */}
      {sourceTab === 'presets' && (
        <div className="grid grid-cols-2 gap-1.5">
          {QUICK_POSE_PRESETS.map((preset) => (
            <button
              key={preset.id}
              onClick={() => {
                const frames = preset.generate();
                setRawFrames(frames);
                setEditOpts(DEFAULT_MOCAP_EDIT);
                setAnimName(preset.label);
                setIsPreviewPlaying(true);
              }}
              className="p-2.5 rounded-xl bg-slate-900/70 hover:bg-violet-600/20 border border-white/10 hover:border-violet-400/50 text-left transition-all cursor-pointer flex items-center gap-2"
            >
              <span className="material-symbols-outlined text-violet-400 text-base">{preset.icon}</span>
              <span className="text-[11px] font-bold text-slate-200">{preset.label}</span>
            </button>
          ))}
        </div>
      )}

      {/* EDITOR DE CORRECCIÓN POST-CAPTURA */}
      {processedFrames.length > 0 && (
        <div className="p-3 rounded-xl bg-slate-900/90 border border-indigo-500/40 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-indigo-300">
              🛠️ Editor de Corrección ({processedFrames.length} frames • {(processedFrames[processedFrames.length - 1]?.time || 0).toFixed(1)}s)
            </span>
            <button
              onClick={() => {
                if (isPreviewPlaying) {
                  setIsPreviewPlaying(false);
                  dispatchLivePose(null);
                } else {
                  setIsPreviewPlaying(true);
                }
              }}
              className="px-2 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-bold cursor-pointer"
            >
              {isPreviewPlaying ? '⏸ Pausar' : '▶ Previsualizar'}
            </button>
          </div>

          {/* Scrub manual en la línea de tiempo */}
          <input
            type="range"
            min={0}
            max={Math.max(0, processedFrames.length - 1)}
            value={Math.min(previewIdx, Math.max(0, processedFrames.length - 1))}
            onChange={(e) => {
              const i = +e.target.value;
              setIsPreviewPlaying(false);
              setPreviewIdx(i);
              if (processedFrames[i]) dispatchLivePose(processedFrames[i].pose);
            }}
            className="w-full accent-indigo-500"
          />

          <div className="grid grid-cols-2 gap-2 text-[10px] text-slate-300">
            <label>
              Suavizado: {Math.round(editOpts.smoothing * 100)}%
              <input
                type="range"
                min={0}
                max={0.88}
                step={0.04}
                value={editOpts.smoothing}
                onChange={(e) => setEditOpts((o) => ({ ...o, smoothing: +e.target.value }))}
                className="w-full accent-indigo-500"
              />
            </label>
            <label>
              Intensidad: {Math.round(editOpts.intensity * 100)}%
              <input
                type="range"
                min={0.3}
                max={1.6}
                step={0.05}
                value={editOpts.intensity}
                onChange={(e) => setEditOpts((o) => ({ ...o, intensity: +e.target.value }))}
                className="w-full accent-indigo-500"
              />
            </label>
            <label>
              Velocidad: {editOpts.speed.toFixed(2)}x
              <input
                type="range"
                min={0.5}
                max={2.0}
                step={0.05}
                value={editOpts.speed}
                onChange={(e) => setEditOpts((o) => ({ ...o, speed: +e.target.value }))}
                className="w-full accent-indigo-500"
              />
            </label>
            <label className="flex items-center gap-2 pt-3 cursor-pointer">
              <input
                type="checkbox"
                checked={editOpts.mirror}
                onChange={(e) => setEditOpts((o) => ({ ...o, mirror: e.target.checked }))}
                className="accent-indigo-500"
              />
              Espejo (Izq ↔ Der)
            </label>
            <label>
              Inicio: {editOpts.trimStartPct}%
              <input
                type="range"
                min={0}
                max={Math.max(0, editOpts.trimEndPct - 5)}
                value={editOpts.trimStartPct}
                onChange={(e) => setEditOpts((o) => ({ ...o, trimStartPct: +e.target.value }))}
                className="w-full accent-emerald-500"
              />
            </label>
            <label>
              Fin: {editOpts.trimEndPct}%
              <input
                type="range"
                min={Math.min(100, editOpts.trimStartPct + 5)}
                max={100}
                value={editOpts.trimEndPct}
                onChange={(e) => setEditOpts((o) => ({ ...o, trimEndPct: +e.target.value }))}
                className="w-full accent-emerald-500"
              />
            </label>
          </div>

          <input
            type="text"
            value={animName}
            onChange={(e) => setAnimName(e.target.value)}
            placeholder="Nombre para guardar la animación..."
            className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950/80 border border-slate-700 text-[11px] text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
          />

          <button
            onClick={handleSaveAnimation}
            className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
          >
            💾 Guardar Animación (.vmd) y Probar
          </button>
        </div>
      )}
    </div>
  );
};
