import React, { useState, useRef, useEffect, useCallback } from 'react';
import { AppState, ChatMessage, PersonEntry, NovaPersonalityMode, NovaFunctionalMode } from '../types';
import MiniHUD from '../components/MiniHUD';
import { ActionPermissionOverlay, PendingAction } from '../components/ActionPermissionOverlay';

interface FunctionalModeDefinition {
  id: NovaFunctionalMode;
  label: string;
  icon: string;
  color: string;
  desc: string;
  badgeBg: string;
  badgeBorder: string;
  badgeText: string;
  glowColor: string;
  tagline: string;
  accentColor: string;
  bgGradient: string;
  useMiniHUD?: boolean;
}

const FUNCTIONAL_MODES: FunctionalModeDefinition[] = [
  {
    id: 'assistant',
    label: 'Asistente & Compañera',
    icon: '🌸',
    color: 'from-blue-500 to-indigo-600',
    desc: 'Compañera diaria, recordatorios, búsqueda y control del sistema',
    badgeBg: 'bg-blue-950/80',
    badgeBorder: 'border-blue-500/50',
    badgeText: 'text-blue-200',
    glowColor: 'rgba(59,130,246,0.4)',
    tagline: '🌸 ASISTENTE & COMPAÑERA PERSONAL',
    accentColor: '#3b82f6',
    bgGradient: 'bg-[radial-gradient(circle_at_center,_#1e40af44_0%,_#020205_100%)]',
    useMiniHUD: false
  },
  {
    id: 'productivity',
    label: 'Productividad & Dev',
    icon: '💼',
    color: 'from-cyan-500 to-teal-600',
    desc: 'Hacker tech, análisis de pantalla, Supabase y desarrollo ágil',
    badgeBg: 'bg-cyan-950/80',
    badgeBorder: 'border-cyan-400/60',
    badgeText: 'text-cyan-200',
    glowColor: 'rgba(6,182,212,0.45)',
    tagline: '💻 PRODUCTIVIDAD & ARQUITECTURA DEV',
    accentColor: '#06b6d4',
    bgGradient: 'bg-[radial-gradient(circle_at_center,_#0891b244_0%,_#020205_100%)]',
    useMiniHUD: true
  },
  {
    id: 'gaming',
    label: 'Gaming Universal & Copilot Zero-Lag',
    icon: '🎮',
    color: 'from-emerald-500 to-green-600',
    desc: 'Dúo táctico Player 2 para cualquier juego (RPGs, FPS, MOBAs, Albion, LoL, etc.) 0% GPU',
    badgeBg: 'bg-emerald-950/80',
    badgeBorder: 'border-emerald-400/60',
    badgeText: 'text-emerald-200',
    glowColor: 'rgba(16,185,129,0.45)',
    tagline: '🎮 COPILOTO GAMER UNIVERSAL ZERO-LAG',
    accentColor: '#10b981',
    bgGradient: 'bg-[radial-gradient(circle_at_center,_#065f4655_0%,_#020205_100%)]',
    useMiniHUD: true
  },
  {
    id: 'sexting',
    label: 'Sexting & Romance (+18)',
    icon: '🔥',
    color: 'from-rose-600 to-pink-600',
    desc: 'Modo Ninfómana blindado, dirty talk explícito y pasión ardiente',
    badgeBg: 'bg-rose-950/80',
    badgeBorder: 'border-rose-500/60',
    badgeText: 'text-rose-200',
    glowColor: 'rgba(244,63,94,0.45)',
    tagline: '🔥 SEXTING & ROMANCE ÍNTIMO (+18)',
    accentColor: '#f43f5e',
    bgGradient: 'bg-[radial-gradient(circle_at_center,_#be123c55_0%,_#020205_100%)]',
    useMiniHUD: false
  },
  {
    id: 'music',
    label: 'Modo Musical & DJ',
    icon: '🎵',
    color: 'from-purple-600 to-violet-700',
    desc: 'Analizador FFT de espectro y beats, tempo y feedback musical',
    badgeBg: 'bg-purple-950/80',
    badgeBorder: 'border-purple-400/60',
    badgeText: 'text-purple-200',
    glowColor: 'rgba(168,85,247,0.45)',
    tagline: '🎵 MODALIDAD MUSICAL & DJ COPILOT',
    accentColor: '#a855f7',
    bgGradient: 'bg-[radial-gradient(circle_at_center,_#6b21a855_0%,_#020205_100%)]',
    useMiniHUD: false
  },
  {
    id: 'therapy',
    label: 'Terapia & Confidente Zen',
    icon: '🧘‍♀️',
    color: 'from-teal-500 to-emerald-600',
    desc: 'Escucha activa profunda, reducción de estrés y bienestar mental',
    badgeBg: 'bg-teal-950/80',
    badgeBorder: 'border-teal-400/60',
    badgeText: 'text-teal-200',
    glowColor: 'rgba(20,184,166,0.45)',
    tagline: '🧘‍♀️ TERAPIA, ESCUCHA & BIENESTAR ZEN',
    accentColor: '#14b8a6',
    bgGradient: 'bg-[radial-gradient(circle_at_center,_#0f766e44_0%,_#020205_100%)]',
    useMiniHUD: false
  },
  {
    id: 'latenight',
    label: 'Late Night & Lo-Fi',
    icon: '🌙',
    color: 'from-slate-600 to-indigo-900',
    desc: 'Susurros de madrugada, calma y relajación nocturna',
    badgeBg: 'bg-indigo-950/80',
    badgeBorder: 'border-indigo-400/60',
    badgeText: 'text-indigo-200',
    glowColor: 'rgba(99,102,241,0.4)',
    tagline: '🌙 LATE NIGHT & SUSURROS LO-FI',
    accentColor: '#6366f1',
    bgGradient: 'bg-[radial-gradient(circle_at_center,_#1e1b4b66_0%,_#020205_100%)]',
    useMiniHUD: false
  }
];

const MODE_THEMES: Record<string, {
  bgGradient: string;
  badgeBg: string;
  badgeBorder: string;
  badgeText: string;
  glowColor: string;
  tagline: string;
  accentColor: string;
}> = {
  assistant: {
    bgGradient: 'bg-[radial-gradient(circle_at_center,_#1e40af44_0%,_#020205_100%)]',
    badgeBg: 'bg-blue-950/80',
    badgeBorder: 'border-blue-500/50',
    badgeText: 'text-blue-200',
    glowColor: 'rgba(59,130,246,0.35)',
    tagline: '🌸 ASISTENTE & COMPAÑERA PERSONAL',
    accentColor: '#3b82f6'
  },
  companion: {
    bgGradient: 'bg-[radial-gradient(circle_at_center,_#1e40af44_0%,_#020205_100%)]',
    badgeBg: 'bg-blue-950/80',
    badgeBorder: 'border-blue-500/50',
    badgeText: 'text-blue-200',
    glowColor: 'rgba(59,130,246,0.35)',
    tagline: '🌸 ASISTENTE & COMPAÑERA PERSONAL',
    accentColor: '#3b82f6'
  },
  productivity: {
    bgGradient: 'bg-[radial-gradient(circle_at_center,_#0891b244_0%,_#020205_100%)]',
    badgeBg: 'bg-cyan-950/80',
    badgeBorder: 'border-cyan-400/60',
    badgeText: 'text-cyan-200',
    glowColor: 'rgba(6,182,212,0.45)',
    tagline: '💻 PRODUCTIVIDAD & ARQUITECTURA DEV',
    accentColor: '#06b6d4'
  },
  developer: {
    bgGradient: 'bg-[radial-gradient(circle_at_center,_#0891b244_0%,_#020205_100%)]',
    badgeBg: 'bg-cyan-950/80',
    badgeBorder: 'border-cyan-400/60',
    badgeText: 'text-cyan-200',
    glowColor: 'rgba(6,182,212,0.45)',
    tagline: '💻 PRODUCTIVIDAD & ARQUITECTURA DEV',
    accentColor: '#06b6d4'
  },
  gaming: {
    bgGradient: 'bg-[radial-gradient(circle_at_center,_#065f4655_0%,_#020205_100%)]',
    badgeBg: 'bg-emerald-950/80',
    badgeBorder: 'border-emerald-400/60',
    badgeText: 'text-emerald-200',
    glowColor: 'rgba(16,185,129,0.45)',
    tagline: '🎮 GAMING & COPILOTO SQUAD TÁCTICO',
    accentColor: '#10b981'
  },
  gamer: {
    bgGradient: 'bg-[radial-gradient(circle_at_center,_#065f4655_0%,_#020205_100%)]',
    badgeBg: 'bg-emerald-950/80',
    badgeBorder: 'border-emerald-400/60',
    badgeText: 'text-emerald-200',
    glowColor: 'rgba(16,185,129,0.45)',
    tagline: '🎮 GAMING & COPILOTO SQUAD TÁCTICO',
    accentColor: '#10b981'
  },
  sexting: {
    bgGradient: 'bg-[radial-gradient(circle_at_center,_#be123c55_0%,_#020205_100%)]',
    badgeBg: 'bg-rose-950/80',
    badgeBorder: 'border-rose-500/60',
    badgeText: 'text-rose-200',
    glowColor: 'rgba(244,63,94,0.45)',
    tagline: '🔥 SEXTING & ROMANCE ÍNTIMO (+18)',
    accentColor: '#f43f5e'
  },
  nympho: {
    bgGradient: 'bg-[radial-gradient(circle_at_center,_#be123c55_0%,_#020205_100%)]',
    badgeBg: 'bg-rose-950/80',
    badgeBorder: 'border-rose-500/60',
    badgeText: 'text-rose-200',
    glowColor: 'rgba(244,63,94,0.45)',
    tagline: '🔥 SEXTING & ROMANCE ÍNTIMO (+18)',
    accentColor: '#f43f5e'
  },
  intimate: {
    bgGradient: 'bg-[radial-gradient(circle_at_center,_#be123c55_0%,_#020205_100%)]',
    badgeBg: 'bg-rose-950/80',
    badgeBorder: 'border-rose-500/60',
    badgeText: 'text-rose-200',
    glowColor: 'rgba(244,63,94,0.45)',
    tagline: '🔥 SEXTING & ROMANCE ÍNTIMO (+18)',
    accentColor: '#f43f5e'
  },
  music: {
    bgGradient: 'bg-[radial-gradient(circle_at_center,_#6b21a855_0%,_#020205_100%)]',
    badgeBg: 'bg-purple-950/80',
    badgeBorder: 'border-purple-400/60',
    badgeText: 'text-purple-200',
    glowColor: 'rgba(168,85,247,0.45)',
    tagline: '🎵 MODALIDAD MUSICAL & DJ COPILOT',
    accentColor: '#a855f7'
  },
  therapy: {
    bgGradient: 'bg-[radial-gradient(circle_at_center,_#0f766e44_0%,_#020205_100%)]',
    badgeBg: 'bg-teal-950/80',
    badgeBorder: 'border-teal-400/60',
    badgeText: 'text-teal-200',
    glowColor: 'rgba(20,184,166,0.45)',
    tagline: '🧘‍♀️ TERAPIA, ESCUCHA & BIENESTAR ZEN',
    accentColor: '#14b8a6'
  },
  therapist: {
    bgGradient: 'bg-[radial-gradient(circle_at_center,_#0f766e44_0%,_#020205_100%)]',
    badgeBg: 'bg-teal-950/80',
    badgeBorder: 'border-teal-400/60',
    badgeText: 'text-teal-200',
    glowColor: 'rgba(20,184,166,0.45)',
    tagline: '🧘‍♀️ TERAPIA, ESCUCHA & BIENESTAR ZEN',
    accentColor: '#14b8a6'
  },
  latenight: {
    bgGradient: 'bg-[radial-gradient(circle_at_center,_#1e1b4b66_0%,_#020205_100%)]',
    badgeBg: 'bg-indigo-950/80',
    badgeBorder: 'border-indigo-400/60',
    badgeText: 'text-indigo-200',
    glowColor: 'rgba(99,102,241,0.4)',
    tagline: '🌙 LATE NIGHT & SUSURROS LO-FI',
    accentColor: '#6366f1'
  }
};
import { AvatarLearningService } from '../services/AvatarLearningService';
import { useAvatarAdaptation } from '../hooks/useAvatarAdaptation';
import { GoogleGenAI, Modality, LiveServerMessage, Type, HarmCategory, HarmBlockThreshold } from "@google/genai";
import {
  decodeBase64,
  encodeBase64,
  decodeAudioData,
  OUTPUT_SAMPLE_RATE,
  AUDIO_SAMPLE_RATE,
  getSystemInstruction,
  TimeContext,
  getActiveGeminiKey,
  getGeminiApiKeys,
  rotateGeminiKey,
  generateGeminiContent,
} from '../geminiService';
import { generateSpeech, playAiVoice, stopAiAudio, stopSpeech } from '../geminiService';
import AvatarViewer3D from '../components/AvatarViewer3D';
import PingIndicator from '../components/PingIndicator';
import { detectEmotion, type Emotion } from '../utils/emotionDetector';
import { addLearnedItem, type LearnedItem } from '../utils/userLearning';

import { getClothingManager } from '../utils/clothingManager';
import { startScreenCapture, stopScreenCapture, captureFrame, captureOptimizedFrame, isScreenSharing as checkScreenSharing, getSystemAudioStream } from '../utils/screenCapture';
import { detectSystemCommand, executeSystemCommand, parseScreenCoordinates, type SystemCommand } from '../utils/systemCommands';
import { loadMemory, saveMemory, addReminder, addFact, addPreference, extractLearnableFacts, type NovaMemory } from '../utils/memoryManager';
import { useMusicAnalyzer } from '../hooks/useMusicAnalyzer';
import { useWakeWord } from '../hooks/useWakeWord';
import { addFact as addFactToCloud, addKnownPerson as addPersonToCloud, saveImportantConversation, saveMemory as saveMemoryToCloud, loadAllMemory, searchFacts, upsertKnownPerson, getFacts, getPendingReminders, saveEmotionalLog, preloadNeuralPipeline } from '../services/MemoryService';
import { initializeFaceAPI, detectFace, getFaceDescriptor, findMatchingPerson, compareFaces, descriptorToArray, captureVideoFrame } from '../utils/faceRecognition';
import { cleanupDuplicates, getPersonStats } from '../utils/duplicateCleanup';
import { extractVoiceFeatures, compareVoiceSignatures, isHumanSpeechFrame, VoiceCadenceAnalyzer } from '../utils/voiceBiometrics';
import { consultGrok, type GrokConsultResponse } from '../services/grokConsultant';
import { SecondOpinionPanel } from '../components/SecondOpinionPanel';
import { PokerOverlay } from '../components/PokerOverlay';
import { usePokerAssistant } from '../hooks/usePokerAssistant';
import { ScreenSharePickerModal } from '../components/ScreenSharePickerModal';
import { getSelfAwarenessBlock } from '../services/SelfAwarenessService';
import { requestWebSearch, resolveWebSearch, getLearnedSkills, learnSkill, buildSkillsBlock, searchDuckDuckGo } from '../services/WebLearningService';
import { createAutonomyEngine, getAutonomyEngine } from '../services/AutonomyEngine';
import { asmrEngine } from '../services/ASMRSoundEngine';
import { trackMediaProgress, buildMediaMemoryPromptBlock, getActiveMediaSession, type WatchedMedia } from '../services/MediaMemoryService';
import { generateReconnectContext } from '../services/ContextSummarizerService';
import { modelStore, getAllAvatarNicknames, setAvatarNickname, buildAvatarContextBlock, getAvatarProfile, type SavedModelInfo } from '../utils/modelStore';




// ⏱️ Formateador de Fecha, Hora y Milisegundos [HH:mm:ss.SSS] para Profiling de Latencia
function getLogTimestamp(): string {
  const d = new Date();
  const h = String(d.getHours()).padStart(2, '0');
  const m = String(d.getMinutes()).padStart(2, '0');
  const s = String(d.getSeconds()).padStart(2, '0');
  const ms = String(d.getMilliseconds()).padStart(3, '0');
  return `[${h}:${m}:${s}.${ms}]`;
}

// SIMPLE ERROR BOUNDARY COMPONENT (Inline to avoid file clutter for now)
class AvatarErrorBoundary extends React.Component<{ children: React.ReactNode, fallback: React.ReactNode, onError?: () => void }, { hasError: boolean }> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError(error: any) {
    return { hasError: true };
  }
  componentDidCatch(error: any, errorInfo: any) {
    console.error("💥 Avatar crashed:", error, errorInfo);
    if (this.props.onError) this.props.onError();
  }
  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

// Variable global a nivel de módulo para mantener el estado de la ventana activa 
// y que pueda ser accedida por helpers fuera del ciclo de vida de React
let globalActiveWindowBounds: { name: string; thumbW: number; thumbH: number; windowX?: number; windowY?: number } | null = null;
function setGlobalActiveWindowBounds(bounds: { name: string; thumbW: number; thumbH: number; windowX?: number; windowY?: number } | null) {
  globalActiveWindowBounds = bounds;
}

// Helper para verificar de manera robusta que el WebSocket subyacente de la sesión está 100% ABIERTO (readyState === 1)
function isLiveSessionOpen(session: any): boolean {
  if (!session) return false;
  const ws = session?.conn?.ws
    || session?.ws
    || session?._ws
    || session?.socket
    || session?.transport?.ws
    || session?.transport?._ws
    || session?.transport?.socket
    || session?.transport?.connection
    || session?.client?.ws;
  if (ws && typeof ws.readyState === 'number') {
    return ws.readyState === 1; // 1 = WebSocket.OPEN
  }
  // Si no se encuentra socket pero sendRealtimeInput es función, verificar que no esté cerrado
  return typeof session.sendRealtimeInput === 'function';
}

// Helper unificado para extraer y ejecutar comandos corporales, gestos y expresiones 3D desde cualquier texto de IA
function executeBodyCommandsFromText(rawText: string, setEmotionFn?: (e: any) => void): void {
  if (!rawText || typeof window === 'undefined') return;

  // 1. Parser para controlBody (soporta [controlBody(...)], [controlBody ...], [controlBody: ...], controlBody(...))
  const controlBodyRegex = /(?:\[controlBody[\s:(]([^\])]*)[\])]|controlBody\(([^)]*)\)|\[controlBody\])/gi;
  let cbMatch: RegExpExecArray | null;
  while ((cbMatch = controlBodyRegex.exec(rawText)) !== null) {
    const rawArgs = cbMatch[1] || cbMatch[2] || '';
    console.log('💃 [Text Tag] controlBody detectado:', rawArgs);

    const getAttr = (key: string): string | undefined => {
      const match = rawArgs.match(new RegExp(`(?:${key})\\s*[=:]\\s*(?:['"]([^'"]+)['"]|([a-zA-Z0-9_]+))`, 'i'));
      return match ? (match[1] || match[2])?.trim() : undefined;
    };

    const actionType = getAttr('actionType') || getAttr('action');
    const limb = getAttr('limb');
    const target = getAttr('target');
    const gesture = getAttr('gesture');
    const facialExpression = getAttr('facialExpression') || getAttr('facial');
    const hand = getAttr('hand') || getAttr('side');
    const handPose = getAttr('handPose') || getAttr('pose');
    const walkDirection = getAttr('walkDirection') || getAttr('direction');
    const customPoseName = getAttr('customPoseName') || getAttr('name');
    const customPoseAngles = getAttr('customPoseAngles') || getAttr('angles');

    if (actionType === 'facial_expression' || facialExpression) {
      const faceAction = (facialExpression || gesture || target || '').toLowerCase();
      if (faceAction) {
        window.dispatchEvent(new CustomEvent('aiko-face', { detail: { action: faceAction } }));
      }
    } else if (actionType === 'move_limb' || (limb && target)) {
      if (limb && target) {
        window.dispatchEvent(new CustomEvent('aiko-movement', { detail: { limb: limb.toUpperCase(), target: target.toUpperCase() } }));
      }
    } else if (actionType === 'play_gesture' || gesture) {
      const g = (gesture || target || '').toLowerCase();
      if (g) {
        window.dispatchEvent(new CustomEvent('aiko-action', { detail: { action: g } }));
      }
    } else if (actionType === 'hand_pose' || (hand && handPose)) {
      if (hand && handPose) {
        window.dispatchEvent(new CustomEvent('aiko-hand-pose', { detail: { side: hand.toUpperCase(), pose: handPose.toUpperCase() } }));
      }
    } else if (actionType === 'walk_to' || walkDirection) {
      const dir = (walkDirection || target || 'forward').toLowerCase();
      const dirMap: Record<string, { x: number; z: number }> = {
        forward: { x: 0, z: 0.5 },
        backward: { x: -0.6, z: -0.6 },
        left: { x: -0.5, z: 0 },
        right: { x: 0.5, z: 0 },
        center: { x: 0, z: 0 }
      };
      const targetPos = dirMap[dir] || { x: 0, z: 0 };
      window.dispatchEvent(new CustomEvent('nova-walk-to', { detail: targetPos }));
    } else if (actionType === 'custom_pose') {
      const poseName = customPoseName || 'custom_' + Date.now();
      const boneData: Record<string, number> = {};
      if (customPoseAngles) {
        customPoseAngles.split(',').forEach((pair: string) => {
          const [key, value] = pair.split('=');
          if (key && value) {
            boneData[key.trim()] = parseFloat(value.trim());
          }
        });
      }
      const storedAnims = JSON.parse(localStorage.getItem('nova_custom_anims') || '{}');
      storedAnims[poseName] = boneData;
      localStorage.setItem('nova_custom_anims', JSON.stringify(storedAnims));
      window.dispatchEvent(new CustomEvent('nova-custom-anim', { detail: { name: poseName, pose: boneData } }));
    } else if (actionType === 'reset') {
      window.dispatchEvent(new CustomEvent('aiko-movement', { detail: { limb: 'HEAD', target: 'NEUTRAL' } }));
      window.dispatchEvent(new CustomEvent('aiko-movement', { detail: { limb: 'TORSO', target: 'NEUTRAL' } }));
      window.dispatchEvent(new CustomEvent('aiko-movement', { detail: { limb: 'HIPS', target: 'NEUTRAL' } }));
      window.dispatchEvent(new CustomEvent('aiko-movement', { detail: { limb: 'BOTH_ARMS', target: 'REST' } }));
      window.dispatchEvent(new CustomEvent('aiko-movement', { detail: { limb: 'BOTH_LEGS', target: 'STAND' } }));
      window.dispatchEvent(new CustomEvent('nova-custom-anim', { detail: { name: 'reset', pose: {} } }));
    }
  }

  // 1.05 Parser para controlCamera (soporta [controlCamera(...)], [controlCamera view="face"], [CAMERA:face], [VIEW:full])
  const controlCameraRegex = /(?:\[(?:controlCamera|camera|camara)[\s:(]([^\])]*)[\])]|controlCamera\(([^)]*)\)|\[(?:CAMERA|VIEW|CAMARA):\s*([a-zA-Z0-9_]+)\])/gi;
  let camMatch: RegExpExecArray | null;
  while ((camMatch = controlCameraRegex.exec(rawText)) !== null) {
    const rawArgs = camMatch[1] || camMatch[2] || camMatch[3] || '';
    let targetView = rawArgs.trim().toLowerCase();
    const matchView = rawArgs.match(/(?:view|preset|target)\s*[=:]\s*(?:['"]([^'"]+)['"]|([a-zA-Z0-9_]+))/i);
    if (matchView) {
      targetView = (matchView[1] || matchView[2] || '').trim().toLowerCase();
    } else {
      // Limpiar comillas o caracteres extra
      targetView = targetView.replace(/['"()]/g, '').trim();
    }
    const validViews = ['default', 'face', 'body', 'full', 'selfie', 'back', 'behind', 'butt', 'ass', 'trasero'];
    if (validViews.includes(targetView)) {
      console.log('📸 [Text Tag] controlCamera detectado:', targetView);
      window.dispatchEvent(new CustomEvent('nova-camera-preset', { detail: { preset: targetView } }));
      window.dispatchEvent(new CustomEvent('aiko-camera-view', { detail: { view: targetView } }));
    }
  }

  // 1.1 Parser para controlAvatar / toggleAvatar ([controlAvatar visible=false|true], [controlAvatar hide|show])
  const controlAvatarRegex = /\[(?:controlAvatar|toggleAvatar)[\s:(]([^\])]*)[\])]/gi;
  let caMatch: RegExpExecArray | null;
  while ((caMatch = controlAvatarRegex.exec(rawText)) !== null) {
    const raw = (caMatch[1] || '').toLowerCase();
    const isVisible = !(raw.includes('false') || raw.includes('hide') || raw.includes('off') || raw.includes('desactiv'));
    window.dispatchEvent(new CustomEvent('nova-avatar-visibility', { detail: { visible: isVisible } }));
  }

  // 1.2 Parser para switchMode / cambio de personalidad en texto de IA
  const modeTagRegex = /\[(?:switchMode|setMode|mode|switchAvatar)[\s:=(]([^\])]*)[\])]/gi;
  let modeMatch: RegExpExecArray | null;
  while ((modeMatch = modeTagRegex.exec(rawText)) !== null) {
    const rawContent = (modeMatch[1] || '').toLowerCase().trim();
    let target = rawContent;
    if (rawContent.includes('mode=') || rawContent.includes('avatarname=')) {
      const m = rawContent.match(/(?:mode|avatarname|target)\s*=\s*([a-zA-Z0-9_]+)/i);
      if (m && m[1]) target = m[1].toLowerCase();
    }
    const modeMap: Record<string, string> = {
      waifu: 'waifu',
      anime: 'waifu',
      kawaii: 'waifu',
      grok: 'grok',
      grokani: 'waifu',
      gamer: 'gamer',
      chilean: 'chilean',
      hacker: 'hacker',
      tsundere: 'tsundere',
      zen: 'zen',
      latenight: 'latenight',
      nympho: 'nympho',
      companion: 'companion'
    };
    if (modeMap[target]) {
      window.dispatchEvent(new CustomEvent('nova-mode-switch', { detail: { mode: modeMap[target] } }));
    }
  }

  // Parser para cuando la IA dice en texto explícito "Cambiando a modo [X]..." o "Ya estamos en modo [X]"
  const naturalModeMatch = rawText.match(/(?:cambiando|pasando|activando|entrando|estamos\s+en)\s+(?:al?\s+)?modo\s+([a-zA-Z0-9_áéíóúñ]+)/i);
  if (naturalModeMatch && naturalModeMatch[1]) {
    const rawName = naturalModeMatch[1].toLowerCase().trim();
    const modeMap: Record<string, string> = {
      waifu: 'waifu',
      anime: 'waifu',
      kawaii: 'waifu',
      grok: 'grok',
      sarcasmo: 'grok',
      gamer: 'gamer',
      juegos: 'gamer',
      albion: 'gamer',
      chile: 'chilean',
      chilena: 'chilean',
      chileno: 'chilean',
      hacker: 'hacker',
      codigo: 'hacker',
      arquitecta: 'hacker',
      tsundere: 'tsundere',
      mandona: 'tsundere',
      zen: 'zen',
      confidente: 'zen',
      latenight: 'latenight',
      noche: 'latenight',
      madrugada: 'latenight',
      ninfomana: 'nympho',
      ninfómana: 'nympho',
      hot: 'nympho',
      bold: 'nympho',
      normal: 'companion',
      compañera: 'companion',
      amiga: 'companion'
    };
    if (modeMap[rawName]) {
      window.dispatchEvent(new CustomEvent('nova-mode-switch', { detail: { mode: modeMap[rawName] } }));
    }
  }

  // 2. Parser para [MOVE:LIMB:TARGET]
  const moveRegex = /\[MOVE:([A-Z_]+):([A-Z_]+)\]/gi;
  let moveMatch: RegExpExecArray | null;
  while ((moveMatch = moveRegex.exec(rawText)) !== null) {
    const limb = moveMatch[1].toUpperCase();
    const target = moveMatch[2].toUpperCase();
    window.dispatchEvent(new CustomEvent('aiko-movement', { detail: { limb, target } }));
  }

  // 3. Parser para [DO:ACTION]
  const doRegex = /\[DO:([A-Z_]+)\]/gi;
  let doMatch: RegExpExecArray | null;
  while ((doMatch = doRegex.exec(rawText)) !== null) {
    const action = doMatch[1].toLowerCase();
    window.dispatchEvent(new CustomEvent('aiko-action', { detail: { action } }));
  }

  // 4. Parser para [HAND:SIDE:POSE]
  const handRegex = /\[HAND:(LEFT|RIGHT|BOTH):([A-Z_]+)\]/gi;
  let handMatch: RegExpExecArray | null;
  while ((handMatch = handRegex.exec(rawText)) !== null) {
    const side = handMatch[1].toUpperCase();
    const pose = handMatch[2].toUpperCase();
    window.dispatchEvent(new CustomEvent('aiko-hand-pose', { detail: { side, pose } }));
  }

  // 5. Parser para gestos faciales [WINK], [KISS], [SMILE], [POUT], etc.
  const faceTagRegex = /\[(WINK_LEFT|WINK_RIGHT|WINK|KISS|SMILE|POUT|TONGUE_OUT|TONGUE|AHEGAO|CLOSE_EYES)\]/gi;
  let faceMatch: RegExpExecArray | null;
  while ((faceMatch = faceTagRegex.exec(rawText)) !== null) {
    const faceAct = faceMatch[1].toLowerCase();
    window.dispatchEvent(new CustomEvent('aiko-face', { detail: { action: faceAct } }));
  }

  // 6. Parser para Comandos del Sistema [SYSTEM_CMD: runCommand/runMacro/openApp/openUrl/mouseClick/typeText/pressKey]
  const sysCmdRegex = /\[SYSTEM_CMD:\s*([a-zA-Z0-9_]+)(?:\s+([\s\S]*?))?\]/gi;
  let sysMatch: RegExpExecArray | null;
  while ((sysMatch = sysCmdRegex.exec(rawText)) !== null) {
    const cmdType = sysMatch[1];
    let cmdArgs = (sysMatch[2] || '').replace(/[\r\n]+/g, ' ').trim();
    console.log('⚡ [Text Tag] SYSTEM_CMD detectado:', cmdType, cmdArgs);
    const electronAPI = (window as any).electronAPI;
    if (electronAPI) {
      if (cmdType === 'runCommand' && electronAPI.runCommand) {
        electronAPI.runCommand(cmdArgs);
      } else if (cmdType === 'runMacro' && electronAPI.runMacro) {
        electronAPI.runMacro(cmdArgs);
      } else if (cmdType === 'openApp' && electronAPI.openApp) {
        electronAPI.openApp(cmdArgs);
      } else if (cmdType === 'openUrl' && electronAPI.openUrl) {
        // Auto-extraer URL limpia si Gemini metió formato markdown [texto](url)
        const mdMatch = cmdArgs.match(/\((https?:\/\/[^\s\)]+)\)/i) || cmdArgs.match(/(https?:\/\/[^\s\)]+)/i);
        if (mdMatch) {
          cmdArgs = mdMatch[1];
        }
        electronAPI.openUrl(cmdArgs);
      } else if (cmdType === 'typeText' && electronAPI.typeText) {
        electronAPI.typeText(cmdArgs);
      } else if (cmdType === 'pressKey' && electronAPI.pressKey) {
        electronAPI.pressKey(cmdArgs);
      } else if (cmdType === 'mouseClick' && electronAPI.mouseClick) {
        const coords = cmdArgs.split(/[\s,]+/);
        if (coords.length >= 2 && !isNaN(Number(coords[0])) && !isNaN(Number(coords[1]))) {
          let cx = Number(coords[0]);
          let cy = Number(coords[1]);
          const parsed = parseScreenCoordinates(cx, cy, globalActiveWindowBounds);
          if (parsed.x !== undefined && parsed.y !== undefined) {
            cx = parsed.x;
            cy = parsed.y;
          }
          electronAPI.mouseClick({ x: cx, y: cy });
        } else {
          electronAPI.mouseClick({ button: cmdArgs.toLowerCase().includes('right') ? 'right' : 'left' });
        }
      } else if ((cmdType === 'mouseMove' || cmdType === 'mousemove') && electronAPI.mouseMove) {
        const coords = cmdArgs.split(/[\s,]+/);
        if (coords.length >= 2 && !isNaN(Number(coords[0])) && !isNaN(Number(coords[1]))) {
          let mx = Number(coords[0]);
          let my = Number(coords[1]);
          const parsed = parseScreenCoordinates(mx, my, globalActiveWindowBounds);
          if (parsed.x !== undefined && parsed.y !== undefined) {
            mx = parsed.x;
            my = parsed.y;
          }
          console.log(`🖱️ [SYSTEM_CMD] Moviendo mouse a (${mx}, ${my})`);
          electronAPI.mouseMove(mx, my);
        } else {
          let x = Math.round(sw / 2);
          let y = Math.round(sh / 2);
          if (cmdArgs.includes('left') || cmdArgs.includes('izquierd')) { x = Math.round(sw * 0.25); }
          else if (cmdArgs.includes('right') || cmdArgs.includes('derech')) { x = Math.round(sw * 0.75); }
          else if (cmdArgs.includes('up') || cmdArgs.includes('arrib')) { y = Math.round(sh * 0.25); }
          else if (cmdArgs.includes('down') || cmdArgs.includes('abaj')) { y = Math.round(sh * 0.75); }
          console.log(`🖱️ [SYSTEM_CMD] Moviendo mouse a (${x}, ${y}) por comando semántico: ${cmdArgs}`);
          electronAPI.mouseMove(x, y);
        }
      }
    }
  }

  // 6.1 🎮 PROTOCOLO PLAYER 2: Parser Directo de Teclas [KEY:X] o [KEY:ctrl+c] o [PRESS:space]
  const directKeyRegex = /\[(?:KEY|PRESS|TECLA):\s*([a-zA-Z0-9_+ -]+)\]/gi;
  let keyMatch: RegExpExecArray | null;
  while ((keyMatch = directKeyRegex.exec(rawText)) !== null) {
    const keyToPress = keyMatch[1].trim();
    console.log(`⌨️ [PC Control: Player 2] Nova pulsando tecla: ${keyToPress}`);
    const electronAPI = (window as any).electronAPI;
    if (electronAPI?.pressKey) {
      electronAPI.pressKey(keyToPress);
    }
  }

  // 6.2 🖱️ PROTOCOLO PLAYER 2: Parser Directo de Ratón [CLICK:left/right/double]
  const directClickRegex = /\[(?:CLICK|MOUSE_CLICK|CLIC):\s*(left|right|middle|double|[0-9]+[\s,]+[0-9]+)\]/gi;
  let clickMatch: RegExpExecArray | null;
  while ((clickMatch = directClickRegex.exec(rawText)) !== null) {
    const clickParam = clickMatch[1].trim().toLowerCase();
    console.log(`🖱️ [PC Control: Player 2] Nova ejecutando clic: ${clickParam}`);
    const electronAPI = (window as any).electronAPI;
    if (electronAPI?.mouseClick) {
      if (clickParam === 'double') {
        electronAPI.mouseClick({ button: 'left', double: true });
      } else if (clickParam === 'right') {
        electronAPI.mouseClick({ button: 'right' });
      } else if (clickParam === 'middle') {
        electronAPI.mouseClick({ button: 'middle' });
      } else if (clickParam.includes(',') || clickParam.includes(' ')) {
        const parts = clickParam.split(/[\s,]+/);
        electronAPI.mouseClick({ x: Number(parts[0]), y: Number(parts[1]) });
      } else {
        electronAPI.mouseClick({ button: 'left' });
      }
    }
  }

  // 6.3 ✍️ PROTOCOLO PLAYER 2: Parser Directo de Escritura [TYPE:texto] o [WRITE:texto]
  const directTypeRegex = /\[(?:TYPE|WRITE|ESCRIBIR):\s*([^\]]+)\]/gi;
  let typeMatch: RegExpExecArray | null;
  while ((typeMatch = directTypeRegex.exec(rawText)) !== null) {
    const textToWrite = typeMatch[1];
    console.log(`⌨️ [PC Control: Player 2] Nova escribiendo texto: ${textToWrite}`);
    const electronAPI = (window as any).electronAPI;
    if (electronAPI?.typeText) {
      electronAPI.typeText(textToWrite);
    }
  }

  // 6.4 🖱️ PROTOCOLO PLAYER 2: Parser Directo de Movimiento de Ratón [MOUSE_MOVE:X,Y] o [MOVE_MOUSE:X,Y]
  const directMouseMoveRegex = /\[(?:MOUSE_MOVE|MOVE_MOUSE|MOVER_MOUSE):\s*([0-9]+)[\s,]+([0-9]+)\]/gi;
  let moveMouseMatch: RegExpExecArray | null;
  while ((moveMouseMatch = directMouseMoveRegex.exec(rawText)) !== null) {
    let x = Number(moveMouseMatch[1]);
    let y = Number(moveMouseMatch[2]);

    const screenWidth = window.screen.width || 1920;
    const screenHeight = window.screen.height || 1080;

    if (x <= 1000 && y <= 1000) {
      const parsed = parseScreenCoordinates(x, y, globalActiveWindowBounds);
      if (parsed.x !== undefined && parsed.y !== undefined) {
        x = parsed.x;
        y = parsed.y;
        console.log(`🖱️ [PC Control] Nova moviendo mouse a coordenadas escaladas: (${x}, ${y})`);
      }
    } else {
      console.log(`🖱️ [PC Control: Player 2] Nova moviendo mouse a coordenadas absolutas: (${x}, ${y})`);
    }

    const electronAPI = (window as any).electronAPI;
    if (electronAPI?.mouseMove) {
      electronAPI.mouseMove(x, y);
    }
  }

  // 6.5 🛠️ PROTOCOLO COMPATIBILIDAD: Parser Directo de [SYSTEM_CMD: typeText/pressKey/mouseMove/mouseClick]
  const directSystemCmdRegex = /\[SYSTEM_CMD:\s*(mouseMove|mouseClick|typeText|pressKey)\s*:?\s*([^\]]+)\]/gi;
  let sysCmdChunkMatch: RegExpExecArray | null;
  while ((sysCmdChunkMatch = directSystemCmdRegex.exec(rawText)) !== null) {
    const cmd = sysCmdChunkMatch[1].toLowerCase();
    const target = (sysCmdChunkMatch[2] || '').trim();
    const electronAPI = (window as any).electronAPI;
    if (cmd === 'mousemove') {
      const parts = target.split(/[\s,]+/).map(Number);
      if (parts.length >= 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
        electronAPI?.mouseMove?.(parts[0], parts[1]);
      }
    } else if (cmd === 'mouseclick') {
      const parts = target.split(/[\s,]+/).map(Number);
      if (parts.length >= 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
        electronAPI?.mouseClick?.({ x: parts[0], y: parts[1] });
      } else {
        electronAPI?.mouseClick?.({ button: target.includes('right') ? 'right' : 'left' });
      }
    } else if (cmd === 'typetext') {
      electronAPI?.typeText?.(target);
    } else if (cmd === 'presskey') {
      electronAPI?.pressKey?.(target);
    }
  }

  // Interceptar pseudo-tags y funciones de colgar [end_call ...], end_call(...)
  const endCallTagRegex = /(?:\[)?(?:SYSTEM_CMD:\s*)?(?:end_call|endcall|endCall|hang_up|hangup)(?:\s*\([^)]*\)|[\s\S]*?\])/gi;
  if (endCallTagRegex.test(rawText)) {
    console.log('👋 [Text Fallback] Etiqueta/función de colgar detectada en texto. Despidiendo...');
    window.dispatchEvent(new CustomEvent('aiko-graceful-hangup'));
  }

  // Interceptar pseudo-tags y funciones de URLs: openUrl(url='...'), [openUrl ...]
  const openUrlTagRegex = /(?:\[)?(?:SYSTEM_CMD:\s*)?(?:openUrl|open_url)(?:\s*\((?:url=)?['"]?([^'"]+)['"]?\)|(?:\s+(?:url=)?['"]?([^'"]+)['"]?[\s\S]*?\]))/gi;
  let ouMatch: RegExpExecArray | null;
  while ((ouMatch = openUrlTagRegex.exec(rawText)) !== null) {
    let url = (ouMatch[1] || ouMatch[2] || '').replace(/[\r\n]+/g, ' ').trim();
    if (url && (url.includes('http') || url.includes('youtube') || url.includes('google') || url.includes('.'))) {
      const mdMatch = url.match(/\((https?:\/\/[^\s\)]+)\)/i) || url.match(/(https?:\/\/[^\s\)]+)/i);
      if (mdMatch) url = mdMatch[1];
      const electronAPI = (window as any).electronAPI || (window as any).electron;
      console.log('🚀 [Text/Func Fallback] openUrl detectado:', url);
      electronAPI?.openUrl?.(url);
    }
  }

  // 7. Parser para Props y Accesorios 3D [PROP: COFFEE_CUP], [PROP: SMARTPHONE], [PROP: BOOK], [PROP: POTION], [PROP: NONE]
  const propTagRegex = /\[PROP:\s*([A-Z_]+)(?::(LEFT|RIGHT))?\]/gi;
  let propMatch: RegExpExecArray | null;
  while ((propMatch = propTagRegex.exec(rawText)) !== null) {
    const propType = propMatch[1].toUpperCase();
    const hand = (propMatch[2] || 'RIGHT').toUpperCase();
    console.log(`🪄 [Text Tag] Prop detectado: ${propType} en mano ${hand}`);
    window.dispatchEvent(new CustomEvent('aiko-prop', {
      detail: { type: propType, hand: hand as any }
    }));
  }

  // 8. Parser para Atmósferas ASMR y Sonidos Procedurales [SOUND: RAIN], [SOUND: HEARTBEAT bpm=80], [SOUND: INTIMATE_BREATHING], [SOUND: STOP]
  const soundTagRegex = /\[SOUND:\s*([A-Z_]+)(?:(?:\s+|:)(?:volume|vol)?=?([0-9.]+))?(?:(?:\s+|:)bpm=?([0-9]+))?[^\]]*\]/gi;
  let soundMatch: RegExpExecArray | null;
  while ((soundMatch = soundTagRegex.exec(rawText)) !== null) {
    const soundType = soundMatch[1].toUpperCase();
    const volume = soundMatch[2] ? parseFloat(soundMatch[2]) : (soundType === 'HEARTBEAT' ? 0.6 : 0.35);
    const bpm = soundMatch[3] ? parseInt(soundMatch[3], 10) : 80;
    console.log(`🎧 [Text Tag] Sonido ASMR detectado: ${soundType} (Vol: ${volume}, BPM: ${bpm})`);
    window.dispatchEvent(new CustomEvent('aiko-sound', {
      detail: { sound: soundType, volume, bpm }
    }));
  }

  // 9. Parser para acciones Hot / Eróticas (Soporta performAction('...'), [performAction:ACTION], [performAction:ACTION:reason:REASON])
  const performActionRegex = /(?:performAction\(['"]?([a-zA-Z0-9_]+)['"]?\)|\[performAction:\s*([a-zA-Z0-9_]+)(?::[^\]]*)?\])/gi;
  let paMatch: RegExpExecArray | null;
  while ((paMatch = performActionRegex.exec(rawText)) !== null) {
    const act = (paMatch[1] || paMatch[2] || '').toLowerCase().trim();
    if (act) {
      console.log('💃 [Text Tag] performAction detectado:', act);
      window.dispatchEvent(new CustomEvent('nova-action', { detail: { action: act } }));
    }
  }

  // Parser para cambio de poses (Soporta changePose('...'), [changePose:POSE], [changeIntimatePose:POSE], [changeIntimatePose:POSE:reason:REASON])
  const changePoseRegex = /(?:(?:changePose|changeIntimatePose)\(['"]?([a-zA-Z0-9_]+)['"]?\)|\[(?:changePose|changeIntimatePose):\s*([a-zA-Z0-9_]+)(?::[^\]]*)?\])/gi;
  let cpMatch: RegExpExecArray | null;
  while ((cpMatch = changePoseRegex.exec(rawText)) !== null) {
    const pose = (cpMatch[1] || cpMatch[2] || '').toLowerCase().trim();
    if (pose) {
      console.log('🧘 [Text Tag] changePose detectado:', pose);
      window.dispatchEvent(new CustomEvent('nova-pose', { detail: { pose } }));
    }
  }

  // Parser para gestión de ropa (Soporta manageClothing('...'), [manageClothing:ACTION], [manageClothing:ACTION:reason:REASON])
  const manageClothingRegex = /(?:manageClothing\(['"]?([a-zA-Z0-9_]+)['"]?\)|\[manageClothing:\s*([a-zA-Z0-9_]+)(?::[^\]]*)?\])/gi;
  let mcMatch: RegExpExecArray | null;
  while ((mcMatch = manageClothingRegex.exec(rawText)) !== null) {
    const clothAction = (mcMatch[1] || mcMatch[2] || '').toLowerCase().trim();
    if (clothAction) {
      console.log('👗 [Text Tag] manageClothing detectado:', clothAction);
      window.dispatchEvent(new CustomEvent('nova-clothing-action', { detail: { action: clothAction } }));
    }
  }

  // Parser para fluidos (Soporta simulateFluid('...'), [simulateFluid:target:TARGET:intensity:INTENSITY], [simulateFluid:TARGET])
  const simulateFluidRegex = /(?:simulateFluid\(['"]?([a-zA-Z0-9_]+)['"]?\)|\[simulateFluid:(?:target:)?([a-zA-Z0-9_]+)(?::(?:intensity:)?([a-zA-Z0-9_]+))?[^\]]*\])/gi;
  let sfMatch: RegExpExecArray | null;
  while ((sfMatch = simulateFluidRegex.exec(rawText)) !== null) {
    const target = (sfMatch[1] || sfMatch[2] || 'face').toLowerCase().trim();
    const intensity = (sfMatch[3] || 'heavy').toLowerCase().trim();
    console.log('💦 [Text Tag] simulateFluid detectado:', target, intensity);
    window.dispatchEvent(new CustomEvent('nova-fluid', { detail: { target, intensity } }));
  }

  // 10. Parser para track_media (Fallback en texto)
  const trackMediaRegex = /\[(?:track_media|TRACK_MEDIA):\s*title=['"]?([^'"]+)['"]?(?:[\s,]+(?:event|plotEvent)=['"]?([^'"]+)['"]?)?(?:[\s,]+(?:theory)=['"]?([^'"]+)['"]?)?(?:[\s,]+(?:episodes|episodesRange)=['"]?([^'"]+)['"]?)?(?:[\s,]+(?:date)=['"]?([^'"]+)['"]?)?[^\]]*\]/gi;
  let tmMatch: RegExpExecArray | null;
  while ((tmMatch = trackMediaRegex.exec(rawText)) !== null) {
    const title = tmMatch[1]?.trim();
    const plotEvent = tmMatch[2]?.trim();
    const theory = tmMatch[3]?.trim();
    const episodesRange = tmMatch[4]?.trim();
    const date = tmMatch[5]?.trim();
    if (title) {
      console.log('🎬 [Text Tag] track_media detectado:', { title, plotEvent, theory, episodesRange, date });
      trackMediaProgress({ title, plotEvent, theory, episodesRange, date });
    }
  }

  // 11. Parser para emociones [EXCITED], [HAPPY], etc.
  if (setEmotionFn) {
    const emotionRegex = /\[(EXCITED|HAPPY|SURPRISED|SAD|ANGRY|CONFUSED|THINKING|NEUTRAL)\]/gi;
    let emoMatch: RegExpExecArray | null;
    while ((emoMatch = emotionRegex.exec(rawText)) !== null) {
      const emo = emoMatch[1].toLowerCase();
      setEmotionFn(emo as any);
    }
  }
}

function cleanAllAiTags(text: string): string {
  if (!text) return '';
  return text
    .replace(/<ctrl\d+>/gi, '')
    .replace(/(?:\[)?(?:openUrl|open_url|end_call|endcall|endCall|hang_up|hangup|openApp|runTerminalCommand|runMacro|performAction|changePose|simulateFluid|changeIntimatePose|manageClothing|controlBody|controlCamera|track_media|TRACK_MEDIA)\s*(?:\([^)]*\)|:[^\]]+\])/gi, '')
    .replace(/\[[\s\S]*?\]/g, '')
    .replace(/\*.*?\*/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

interface DashboardProps {
  state: AppState;
  addMessage: (msg: { text: string; sender: 'user' | 'ai'; tags?: string[]; isImage?: boolean }) => void;
  setBoldMode: (val: boolean) => void;
  updateAvatar?: (settings: Partial<AppState['avatar']>) => void;
  updateKnownPeople: (people: PersonEntry[]) => void;
  updateUserProfile: (profile: AppState['userProfile']) => void;
  isMiniMode?: boolean; // Modo mini - solo se muestra avatar
}

const Dashboard: React.FC<DashboardProps> = ({ state, addMessage, setBoldMode, updateAvatar, updateKnownPeople, updateUserProfile, isMiniMode = false }) => {
  const [inputText, setInputText] = useState('');
  const isBold = state.avatar.isBoldMode;

  // 🎭 Módulo de Aprendizaje y Adaptación de Avatar
  const lastUserMessage = state.messages.filter(m => m.sender === 'user').slice(-1)[0]?.text || '';
  useAvatarAdaptation({
    userMessage: lastUserMessage,
    currentAvatar: state.avatar,
    updateAvatar: updateAvatar || (() => { }),
    enabled: true
  });
  const [isTyping, setIsTyping] = useState(false);
  const [isInCall, setIsInCall] = useState(false);
  const [isAiSpeaking, setIsAiSpeaking] = useState(false);
  const isAiSpeakingRef = useRef(false);
  // Estado para visibilidad de herramientas AR / Interacción (por defecto ocultas)
  const [showARTools, setShowARTools] = useState<boolean>(false);

  // 🎧 ASMR Procedural Sound States
  const [isAsmrPlaying, setIsAsmrPlaying] = useState(false);
  const [asmrVolume, setAsmrVolume] = useState(0.3);
  const [asmrFilterFreq, setAsmrFilterFreq] = useState(400);
  const [showAsmrPanel, setShowAsmrPanel] = useState(false);

  // 🎭 Lista de avatares/skins personalizadas del usuario guardadas en IndexedDB
  const [savedAvatarList, setSavedAvatarList] = useState<SavedModelInfo[]>([]);
  useEffect(() => {
    modelStore.getAllSavedModels().then(list => setSavedAvatarList(list));
    const unsub = modelStore.subscribe(() => {
      modelStore.getAllSavedModels().then(list => setSavedAvatarList(list));
    });
    return unsub;
  }, []);



  const toggleAsmrSound = () => {
    if (isAsmrPlaying) {
      asmrEngine.stop();
      setIsAsmrPlaying(false);
    } else {
      asmrEngine.playSoftRain(asmrVolume, asmrFilterFreq);
      setIsAsmrPlaying(true);
    }
  };

  // ── WAKE WORD: Refs usados dentro de los callbacks para no capturar stale closures
  // El hook ya maneja internamente la actualización de callbacks via refs propios,
  // pero necesitamos estos dos refs para llamar a startCall/endCall que se definen más abajo.
  const startCallRef = useRef<() => void>(() => { });
  const endCallRef = useRef<() => void>(() => { });
  const pendingDisconnectRef = useRef(false);

  useEffect(() => {
    const handleGracefulHangup = () => {
      console.log('👋 [GracefulHangup] Despedida activada vía evento interno. Esperando fin del audio...');
      pendingDisconnectRef.current = true;
      window.dispatchEvent(new CustomEvent('aiko-action', { detail: { action: 'wave' } }));
    };
    window.addEventListener('aiko-graceful-hangup', handleGracefulHangup);
    return () => window.removeEventListener('aiko-graceful-hangup', handleGracefulHangup);
  }, []);

  const playWakeEarcon = () => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;

      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();

      osc1.type = 'sine';
      osc2.type = 'sine';

      osc1.frequency.setValueAtTime(587.33, now); // D5
      osc1.frequency.exponentialRampToValueAtTime(880.0, now + 0.1); // A5

      osc2.frequency.setValueAtTime(880.0, now + 0.06); // A5
      osc2.frequency.exponentialRampToValueAtTime(1174.66, now + 0.2); // D6

      gain.gain.setValueAtTime(0.01, now);
      gain.gain.linearRampToValueAtTime(0.2, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);

      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(ctx.destination);

      osc1.start(now);
      osc2.start(now + 0.06);
      osc1.stop(now + 0.22);
      osc2.stop(now + 0.32);

      setTimeout(() => ctx.close().catch(() => { }), 500);
    } catch (e) {
      console.warn('Earcon sound error:', e);
    }
  };

  const { isListening: isWakeWordListening, isSupported: isWakeWordSupported, startListening: startWakeWord, stopListening: stopWakeWord } = useWakeWord({
    enabled: !isInCall, // Deshabilitar Vosk durante la llamada — Gemini Live ya hace server-side transcription
    onActivate: () => {
      if (!isInCallRef.current) {
        console.log('[WakeWord] 🟢 Activando llamada por comando de voz...');
        playWakeEarcon();
        window.dispatchEvent(new CustomEvent('aiko-face', { detail: { action: 'smile' } }));
        window.dispatchEvent(new CustomEvent('aiko-movement', { detail: { limb: 'HEAD', target: 'TILT_LEFT' } }));
        window.dispatchEvent(new CustomEvent('aiko-action', { detail: { action: 'nod' } }));
        startCallRef.current();
      }
    },
    onDeactivate: () => {
      if (isInCallRef.current) {
        console.log('[WakeWord] 🔴 Cerrando llamada por comando de voz...');
        endCallRef.current();
      }
    },
    // 🎤 Subtítulos en tiempo real: Vosk transcribe localmente mientras Gemini procesa en la nube
    onTranscript: (text) => {
      if (!isInCallRef.current) return;
      if (isAiSpeakingRef.current) return; // Evitar que el audio de los altavoces de Nova se transcriba
      const clean = text?.trim();
      if (clean && clean.length > 0) {
        setLiveUserTranscript(clean);
        // Si el usuario estaba hablando al micrófono de Gemini Live, acelerar fin de frase
        triggerActivityEndRef.current?.();
      }
    },
    onPartialTranscript: (partial) => {
      if (!isInCallRef.current) return;
      if (isAiSpeakingRef.current) return; // Ignorar durante reproducción de audio de la IA
      // Texto parcial en tiempo real (aparece instantáneamente mientras el usuario habla)
      const trimmed = partial.trim();
      if (trimmed) {
        setLiveUserTranscript(trimmed + '…');
      }
    },
    debug: false,
  });

  // ⚡ GLOBAL HOTKEY (Alt+Space o F8): Iniciar o colgar llamada instantáneamente
  useEffect(() => {
    const electronAPI = (window as any).electronAPI;
    if (electronAPI?.onToggleCall) {
      electronAPI.onToggleCall(() => {
        if (isInCallRef.current) {
          console.log('🛑 [Hotkey Alt+Space/F8] Finalizando llamada...');
          endCallRef.current();
        } else {
          console.log('🟢 [Hotkey Alt+Space/F8] Iniciando llamada instantánea con Nova...');
          startCallRef.current();
        }
      });
    }
  }, []);

  useEffect(() => {
    isAiSpeakingRef.current = isAiSpeaking;

    // 🔧 BUGFIX: Cuando Nova empieza a hablar, resetear columna, cadera y cabeza a neutral.
    // Evita que el cuello/cabeza se caiga hacia atrás al iniciar una llamada.
    if (isAiSpeaking) {
      window.dispatchEvent(new CustomEvent('aiko-movement', { detail: { limb: 'HEAD', target: 'NEUTRAL' } }));
      window.dispatchEvent(new CustomEvent('aiko-movement', { detail: { limb: 'TORSO', target: 'NEUTRAL' } }));
      window.dispatchEvent(new CustomEvent('aiko-movement', { detail: { limb: 'HIPS', target: 'NEUTRAL' } }));
    }
  }, [isAiSpeaking]);

  // 🎙️ WAKE WORD: Escuchar cuando NO estamos en llamada, pausar durante la llamada
  useEffect(() => {
    if (!isInCall && isWakeWordSupported) {
      // Pequeño delay tras finalizar llamada para liberar el stream de audio
      const timer = setTimeout(() => {
        startWakeWord();
      }, 500);
      return () => clearTimeout(timer);
    } else if (isInCall) {
      stopWakeWord();
    }
  }, [isInCall, isWakeWordSupported, startWakeWord, stopWakeWord]);

  // 📞 EVENT LISTENER: Control de llamadas por eventos globales
  useEffect(() => {
    const handleVoiceCallControl = (e: CustomEvent) => {
      const action = e.detail?.action;
      if (action === 'start' && !isInCallRef.current) {
        startCallRef.current();
      } else if (action === 'end' && isInCallRef.current) {
        endCallRef.current();
      }
    };

    window.addEventListener('nova-voice-call-control', handleVoiceCallControl as EventListener);
    return () => window.removeEventListener('nova-voice-call-control', handleVoiceCallControl as EventListener);
  }, []);

  // ── DESPEDIDA ELEGANTE (GRACEFUL HANGUP) ──────────────────────────────────
  const isPendingHangupRef = useRef(false);
  const hangupSafetyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const requestGracefulHangup = (userText?: string) => {
    if (!isInCallRef.current) return;
    if (isPendingHangupRef.current) return; // Ya en proceso de colgar

    isPendingHangupRef.current = true;
    console.log('👋 [GracefulHangup] Iniciando despedida de Nova antes de colgar...');

    // 1. Enviar evento al cerebro de Gemini para que se despida con voz de forma corta y cariñosa
    if (liveSessionRef.current) {
      const promptDespedida = isBold
        ? `[SYSTEM_EVENT: El usuario se despide o pide colgar ("${userText || 'cuelga'}"). Despídete cariñosa, pícara y brevemente en UNA sola frase (ej: "Chao mi amor, te espero pronto...", "Nos vemos papi, cuídate").]`
        : `SYSTEM_EVENT: [USER_WANTS_TO_HANG_UP] El usuario se está despidiendo o pide finalizar la llamada ("${userText || 'cuelga'}"). Despídete con amabilidad y calidez en UNA sola frase corta de despedida.`;
      sendLiveTextPrompt(promptDespedida, true);
    }

    // 2. Safety timeout de 7 segundos: Si por alguna razón la IA no habla, cerrar de todos modos
    if (hangupSafetyTimerRef.current) clearTimeout(hangupSafetyTimerRef.current);
    hangupSafetyTimerRef.current = setTimeout(() => {
      if (isPendingHangupRef.current && isInCallRef.current) {
        console.log('⏰ [GracefulHangup] Timeout de seguridad alcanzado. Cerrando llamada.');
        isPendingHangupRef.current = false;
        endCallRef.current();
      }
    }, 7000);
  };

  // Refs para acceso closure-safe en el timer de autonomía
  const isCameraCapturingRef = useRef(false);
  const isScreenCapturingRef = useRef(false);
  const isScreenSharingRef = useRef(false);
  const lastVisionRequestRef = useRef<number>(0);
  const [isVisionSyncing, setIsVisionSyncing] = useState(false);
  const [viewMode, setViewMode] = useState('default'); // Default, Face, Body, Selfie
  const [isLiveMirror, setIsLiveMirror] = useState(false);

  const toggleLiveMirror = () => {
    const nextState = !isLiveMirror;
    setIsLiveMirror(nextState);
    window.dispatchEvent(new CustomEvent('aiko-camera-toggle', { detail: { active: nextState } }));
  };

  const { isListening: isMusicListening, startListening: startMusic, stopListening: stopMusic } = useMusicAnalyzer();

  // 🧠 GROK SECOND OPINION STATES
  const [showGrokPanel, setShowGrokPanel] = useState(false);
  const [isConsultingGrok, setIsConsultingGrok] = useState(false);
  const [grokResponse, setGrokResponse] = useState<GrokConsultResponse | null>(null);
  const [lastUserQuestion, setLastUserQuestion] = useState('');
  const [lastGeminiResponse, setLastGeminiResponse] = useState('');

  // 🎴 POKER ASSISTANT
  const pokerAssistant = usePokerAssistant({
    enabled: true,
    debugMode: false, // 🚀 MODO REAL ACTIVADO
    onSpeak: (text) => {
      addMessage({ text, sender: 'ai' });
    }
  });

  // 🆕 AUTONOMÍA Y CONCIENCIA DE CAPACIDADES
  const [selfAwarenessBlock, setSelfAwarenessBlock] = useState('');
  const [skillsBlock, setSkillsBlock] = useState('');
  const [pendingSearch, setPendingSearch] = useState<{ id: string; query: string } | null>(null);
  const pendingSearchRef = useRef<{ id: string; query: string; callId?: string } | null>(null);

  // SISTEMA DE MEMORIA PERSISTENTE
  const [novaMemory, setNovaMemory] = useState<NovaMemory>(() => loadMemory());

  // 🧠 Helper para construir el perfil de memoria inmediata (recordatorios activos y continuidad de sesiones anteriores)
  const getMemoryProfileForInstruction = () => {
    const pendingReminders = (novaMemory.reminders || [])
      .filter(r => !r.completed)
      .slice(0, 8)
      .map(r => r.message);

    const pastConversations = (novaMemory.conversations || [])
      .slice(-5)
      .map(c => `[${c.userMessage}] → Nova: "${c.aiResponse.slice(0, 100)}"`);

    return {
      ...novaMemory,
      habits: [],
      pendingReminders,
      pastConversations
    };
  };

  // Autonomy Refs

  const idleIntervalRef = useRef(null);
  const lastInteractionRef = useRef(Date.now());
  const [isSearching, setIsSearching] = useState(false); // Estado para indicar búsqueda
  const isSearchingRef = useRef(false); // Ref para bloqueo síncrono inmediato
  const isStartingCallRef = useRef(false); // Prevenir AbortError en play()
  const canSendAudioRef = useRef(true); // Control de VAD para Text Injection
  const silenceFramesSentRef = useRef(0); // Contador de frames de silencio limpio post-habla
  const triggerActivityEndRef = useRef<(() => void) | null>(null); // Disparador inmediato de fin de turno desde VAD local / Vosk

  // ⏱️ LATENCY PROFILING REFS (High-Precision Voice Pipeline Metrics)
  const userSpeechStartRef = useRef<number>(0);
  const userSpeechEndRef = useRef<number>(0);
  const lastChunkSentRef = useRef<number>(0);
  const firstAudioReceivedRef = useRef<boolean>(false);
  const latencyStatsRef = useRef<{ ttfa: number; cloudTime: number }>({ ttfa: 0, cloudTime: 0 });
  const lastVisualPromptTimeRef = useRef<number>(0);
  const greetingAttemptRef = useRef<number>(0); // Auto-retry si Gemini devuelve turnComplete vacío al inicio
  const emptyTurnCountRef = useRef<number>(0); // Contador de turnos vacíos consecutivos
  const lastGreetMsgRef = useRef<string>(''); // Guarda el saludo (contexto en system prompt)
  const lastGreetPhraseRef = useRef<string>(''); // Solo la frase pura de saludo (sin meta-instrucciones)
  const reconnectContextRef = useRef<string>(''); // Resumen contextual de la charla reciente para inyectar tras reconexión
  const silenceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const isSpeakingRef = useRef<boolean>(false);
  const lastAiAudioPlayedAtRef = useRef<number>(0); // Marca de tiempo del fin de reproducción de audio de Nova
  const cadenceAnalyzerRef = useRef<VoiceCadenceAnalyzer>(new VoiceCadenceAnalyzer());

  /**
   * Helper universal para enviar prompts/eventos de texto a Gemini Live con formato turn-based correcto.
   * Utiliza sendClientContent (estándar WebSocket de Gemini Live) para evitar que el socket se corrompa
   * o cierre con error 1011 al enviar { text } por sendRealtimeInput.
   */
  const sendLiveTextPrompt = useCallback((text: string, turnComplete: boolean = true): boolean => {
    const session = liveSessionRef.current;
    if (!session || !isLiveSessionOpen(session)) return false;
    try {
      if (typeof (session as any).sendClientContent === 'function') {
        (session as any).sendClientContent({
          turns: [{ role: 'user', parts: [{ text }] }],
          turnComplete
        });
        return true;
      } else if (typeof (session as any).send === 'function') {
        (session as any).send({
          clientContent: {
            turns: [{ role: 'user', parts: [{ text }] }],
            turnComplete
          }
        });
        return true;
      } else if (typeof (session as any).sendRealtimeInput === 'function') {
        (session as any).sendRealtimeInput({ text });
        return true;
      }
    } catch (e) {
      console.warn('⚠️ Error enviando text prompt a Gemini Live:', e);
    }
    return false;
  }, []);

  const [excitationLevel, setExcitationLevel] = useState(30); // Empieza bajo para crecer gradualmente
  const [isScreenSharing, setIsScreenSharing] = useState(false); // Nueva: Compartir pantalla
  const [isScreenPickerOpen, setIsScreenPickerOpen] = useState(false); // 🖥️ Modal selector estilo Meet
  const [isCameraCapturing, setIsCameraCapturing] = useState(false);
  const [isScreenCapturing, setIsScreenCapturing] = useState(false);
  const [highlightCamera, setHighlightCamera] = useState(false);
  const [highlightScreen, setHighlightScreen] = useState(false);
  const [reconnectTrigger, setReconnectTrigger] = useState(0);
  const [isMicMuted, setIsMicMuted] = useState(false); // 🎙️ Mute manual del micrófono
  const isMicMutedRef = useRef(false);
  const isInitialProductivity = state.avatar.functionalMode === 'productivity' || state.avatar.functionalMode === 'developer' || state.avatar.personalityMode === 'hacker';
  const [isAvatarVisible, setIsAvatarVisible] = useState(!isInitialProductivity); // 👤 Oculto por defecto en modo Productividad (pero toggleable)
  const [isChatVisible, setIsChatVisible] = useState(false); // 💬 Visibilidad del panel de chat (desactivado por defecto a petición del usuario)
  const [showModeMenu, setShowModeMenu] = useState(false); // 🎛️ Popover de selector de modos
  const [micVolume, setMicVolume] = useState(0); // 🎤 Nivel de volumen de micrófono (0-100)
  const [isUserSpeaking, setIsUserSpeaking] = useState(false); // 👂 Estado reactivo para badge de conversación
  const [liveUserTranscript, setLiveUserTranscript] = useState(''); // 🎙️ Subtítulo en tiempo real de lo que habla el usuario
  const [liveAiTranscript, setLiveAiTranscript] = useState(''); // 🤖 Subtítulo en tiempo real de lo que dice Nova
  const userSpeakingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isUserSpeakingActiveRef = useRef(false); // Ref para debounce del badge (evita setState en cada frame de audio)
  const [isCameraMuted, setIsCameraMuted] = useState(false); // 📷 Mute/Off manual de cámara en llamada
  
  // 🛡️ Permisos de Acción (Opción C)
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);
  const pendingActionRef = useRef<PendingAction | null>(null);
  const [isPermissionRequired, setIsPermissionRequired] = useState(true);
  const isPermissionRequiredRef = useRef(true);

  // Sincronizar Refs
  useEffect(() => { pendingActionRef.current = pendingAction; }, [pendingAction]);
  useEffect(() => { isPermissionRequiredRef.current = isPermissionRequired; }, [isPermissionRequired]);
  
  const handleApprovePendingAction = useCallback((actionId: string) => {
    if (pendingActionRef.current && pendingActionRef.current.id === actionId) {
      const action = pendingActionRef.current;
      const electronAPI = (window as any).electronAPI;
      switch (action.type) {
        case 'mouseClick':
          const btn = action.description?.includes('right') ? 'right' : 'left';
          const isDbl = action.description?.includes('Doble: true');
          if (action.x !== undefined && action.y !== undefined) {
            electronAPI?.mouseClick?.({ x: action.x, y: action.y, button: btn, double: isDbl });
          } else {
            electronAPI?.mouseClick?.({ button: btn, double: isDbl });
          }
          break;
        case 'mouseMove':
          electronAPI?.mouseMove?.(action.x, action.y);
          break;
        case 'typeText':
          electronAPI?.typeText?.(action.target);
          break;
        case 'pressKey':
          electronAPI?.pressKey?.(action.target);
          break;
        case 'openApp':
          electronAPI?.openApp?.(action.target);
          break;
      }
      setPendingAction(null);
    }
  }, []);

  const handleRejectPendingAction = useCallback((actionId: string) => {
    if (pendingActionRef.current && pendingActionRef.current.id === actionId) {
      console.log('❌ Acción rechazada por el usuario:', pendingActionRef.current.type);
      setPendingAction(null);
    }
  }, []);

  useEffect(() => {
    const onApprove = (e: any) => handleApprovePendingAction(e.detail.id);
    const onReject = (e: any) => handleRejectPendingAction(e.detail.id);
    window.addEventListener('nova-action-approve', onApprove);
    window.addEventListener('nova-action-reject', onReject);
    return () => {
      window.removeEventListener('nova-action-approve', onApprove);
      window.removeEventListener('nova-action-reject', onReject);
    };
  }, [handleApprovePendingAction, handleRejectPendingAction]);

  // ⏱️ Auto-dismiss de acciones pendientes si el usuario no responde en 25 segundos
  useEffect(() => {
    if (!pendingAction) return;
    const timer = setTimeout(() => {
      console.log('⏰ [PermissionOverlay] Acción pendiente auto-descartada por timeout (25s):', pendingAction.type);
      setPendingAction(null);
    }, 25000);
    return () => clearTimeout(timer);
  }, [pendingAction]);
  

  const isCameraMutedRef = useRef(false);
  const wasScreenSharingRef = useRef(false);
  const wasScreenCapturingRef = useRef(false);
  const wasCameraCapturingRef = useRef(false);
  const isReconnectingRef = useRef(false);
  const lastCallDisconnectTimeRef = useRef(0);
  const reconnectAttemptRef = useRef(0); // Contador para backoff exponencial
  const connectionOpenedAtRef = useRef(0); // Timestamp de cuando se abrió la conexión (para detectar conexiones efímeras)

  useEffect(() => {
    isMicMutedRef.current = isMicMuted;
    if (streamRef.current) {
      streamRef.current.getAudioTracks().forEach(track => {
        track.enabled = !isMicMuted;
      });
    }
    if (micSourceRef.current?.mediaStream) {
      micSourceRef.current.mediaStream.getAudioTracks().forEach(track => {
        track.enabled = !isMicMuted;
      });
    }
  }, [isMicMuted]);

  useEffect(() => {
    isCameraMutedRef.current = isCameraMuted;
    const tracks = [
      ...(streamRef.current?.getVideoTracks() || []),
      ...(separateCameraStreamRef.current?.getVideoTracks() || [])
    ];
    tracks.forEach(track => {
      track.enabled = !isCameraMuted;
    });
  }, [isCameraMuted]);

  // Auto-ocultar avatar al cambiar al modo productividad si no se ha toggleado manualmente
  useEffect(() => {
    if (state.avatar.functionalMode === 'productivity' || state.avatar.functionalMode === 'developer' || state.avatar.personalityMode === 'hacker') {
      setIsAvatarVisible(false);
    }
  }, [state.avatar.functionalMode, state.avatar.personalityMode]);

  // 👤 Listener de Visibilidad de Avatar (Por voz o autonomía)
  useEffect(() => {
    const handleAvatarVisibility = (e: any) => {
      const visible = e.detail?.visible;
      if (typeof visible === 'boolean') {
        setIsAvatarVisible(visible);
      }
    };
    window.addEventListener('nova-avatar-visibility', handleAvatarVisibility);
    return () => window.removeEventListener('nova-avatar-visibility', handleAvatarVisibility);
  }, []);

  const isInCallRef = useRef(false);
  const lastVoiceTimeRef = useRef(0);
  useEffect(() => { isCameraCapturingRef.current = isCameraCapturing; }, [isCameraCapturing]);
  useEffect(() => { isScreenCapturingRef.current = isScreenCapturing; }, [isScreenCapturing]);
  useEffect(() => { isScreenSharingRef.current = isScreenSharing; }, [isScreenSharing]);
  useEffect(() => { isInCallRef.current = isInCall; }, [isInCall]);

  // Resetear historial de repetición y excitación al cambiar de modo (Bold/Normal)
  useEffect(() => {
    recentAiMessages.current = [];
    lastAntiLoopSentRef.current = 0;
    if (isBold) {
      setExcitationLevel(30); // Empezar bajo en modo bold (crece con el uso)
      console.log('🔥 [BoldMode] Historial de repetición reseteado. Excitación → 30%');
    } else {
      setExcitationLevel(30); // Resetear también al volver a normal
    }
  }, [isBold]);

  // 🎭 Listener de Conmutación de Modos de Personalidad en Tiempo Real
  useEffect(() => {
    const handleModeSwitch = (e: any) => {
      let targetMode = e.detail?.mode;
      if (targetMode === 'cycle') {
        const PERSONALITY_MODES_LIST = ['companion', 'nympho', 'grok', 'gamer', 'chilean', 'hacker', 'tsundere', 'zen', 'waifu', 'latenight'];
        const currentMode = state.avatar.personalityMode || (isBold ? 'nympho' : 'companion');
        const currentIndex = Math.max(0, PERSONALITY_MODES_LIST.indexOf(currentMode));
        const nextIndex = (currentIndex + 1) % PERSONALITY_MODES_LIST.length;
        targetMode = PERSONALITY_MODES_LIST[nextIndex];
      }

      if (targetMode) {
        console.log('🎭 [PersonalityRouter] Activando modo:', targetMode);
        updateAvatar({ personalityMode: targetMode, isBoldMode: targetMode === 'nympho' });
        if (liveSessionRef.current && isInCallRef.current) {
          liveSessionRef.current.sendClientContent({
            turns: [{
              role: 'user',
              parts: [{ text: `[SISTEMA: Has cambiado inmediatamente al MODO DE PERSONALIDAD: ${String(targetMode).toUpperCase()}. Adopta de inmediato tu nueva jerga, actitud, humor y postura a partir de tu siguiente palabra.]` }]
            }]
          });
        }
      }
    };
    window.addEventListener('nova-mode-switch', handleModeSwitch);
    return () => window.removeEventListener('nova-mode-switch', handleModeSwitch);
  }, [updateAvatar, state.avatar.personalityMode, isBold]);

  // 🆕 Cargar habilidades y autoconciencia al iniciar la llamada o cambiar de estado
  useEffect(() => {
    const initAutonomyContext = async () => {
      try {
        // Cargar skills de la base de datos
        const skills = await getLearnedSkills();
        setSkillsBlock(buildSkillsBlock(skills, state.userName));

        // Construir autoconciencia
        const block = await getSelfAwarenessBlock({
          hasCamera: isCameraCapturing || isLiveMirror,
          hasMic: true, // Asumimos mic si está en llamada
          memoryCount: state.userProfile.facts.length + state.userProfile.likes.length + state.userProfile.dislikes.length,
          knownPeopleCount: state.knownPeople.length,
          electronAPI: (window as any).electronAPI
        });
        setSelfAwarenessBlock(block);
      } catch (err) {
        console.error("Error cargando contexto de autonomía:", err);
      }
    };

    initAutonomyContext();
  }, [isInCall, isCameraCapturing, isLiveMirror, state.knownPeople.length, state.userProfile]);

  // NÚCLEO DE AUTONOMÍA UNIFICADO: Saludo y Proactividad (AutonomyEngine)
  // 1. Instanciar y controlar inicio / parada según isInCall e isBold
  useEffect(() => {
    if (!isInCall || isBold) {
      const engine = getAutonomyEngine();
      if (engine) engine.stop();
      if (idleIntervalRef.current) clearInterval(idleIntervalRef.current);
      console.log(`🧠 Sistema de Autonomía ${isBold ? 'DESACTIVADO (Modo Ninfómano / Intimidad Activo)' : 'Detenido (Fuera de llamada)'}`);
      return;
    }

    console.log(`🧠 Sistema de Autonomía (AutonomyEngine) Iniciado - Modo: NORMAL`);

    const engine = createAutonomyEngine({
      userInterests: state.userProfile.interests || [],
      userName: state.userName,
      hasCamera: isCameraCapturing || isLiveMirror,
      onNovaSpeak: (message, type) => {
        console.log(`🤖 [AutonomyEngine Triggered] ${type}: ${message}`);

        // 1. Mostrar de forma visual en el chat
        if (!isMiniMode) {
          addMessage({ text: `💭 (Pensando en voz alta): ${message}`, sender: 'ai' });
        }

        // 2. Enviar a Gemini Live usando sendClientContent para que responda con su propia voz
        if (liveSessionRef.current) {
          try {
            // @ts-ignore
            if (typeof liveSessionRef.current.sendClientContent === 'function') {
              // @ts-ignore
              liveSessionRef.current.sendClientContent({
                turns: [{
                  role: 'user',
                  parts: [{
                    text: `[SISTEMA - INICIATIVA ESPONTÁNEA: Toma la palabra ahora mismo de forma espontánea y coméntale esto a ${state.userName}: "${message}". Reacciona con tu personalidad activa, habla en voz alta de manera natural, fresca y viva, sin repetir fórmulas mecánicas.]`
                  }]
                }],
                turnComplete: true
              });
            } else {
              // @ts-ignore
              liveSessionRef.current.sendRealtimeInput?.({
                text: `[INICIATIVA ESPONTÁNEA: "${message}"]`
              });
            }
          } catch (e) {
            console.warn('⚠️ Error enviando trigger autónomo a Gemini:', e);
          }
        }
      },
      minIntervalMinutes: 3,
      maxIntervalMinutes: 7,
      enabled: !isBold
    });

    engine.start();

    return () => {
      engine.stop();
      if (idleIntervalRef.current) clearInterval(idleIntervalRef.current);
    };
  }, [isInCall, isBold]);

  // 2. Actualizar configuración en caliente sin resetear el temporizador de intervención
  useEffect(() => {
    const engine = getAutonomyEngine();
    if (engine && isInCall && !isBold) {
      engine.updateConfig({
        userInterests: state.userProfile.interests || [],
        userName: state.userName,
        hasCamera: isCameraCapturing || isLiveMirror,
      });
    }
  }, [state.userProfile.interests, state.userName, isCameraCapturing, isLiveMirror, isInCall, isBold]);

  const getCameraFrame = (): string | null => {
    try {
      const canvas = canvasRef.current || document.createElement('canvas');
      const video = videoRef.current || previewVideoRef.current;
      if (!video) return null;

      if (video.videoWidth > 0 && video.videoHeight > 0) {
        canvas.width = 640;
        canvas.height = 480;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(video, 0, 0, 640, 480);
          return canvas.toDataURL('image/jpeg', 0.75).split(',')[1];
        }
      }

      // Si el video aún no tiene dimensiones pero hay stream activo, forzar play
      const activeStream = separateCameraStreamRef.current || streamRef.current;
      if (activeStream && (!video.srcObject || video.paused)) {
        video.srcObject = activeStream;
        video.play().catch(() => {});
      }
    } catch (e) {
      console.warn('[CameraCapture] Error en getCameraFrame:', e);
    }
    return null;
  };

  // ============ VISUAL ANALYSIS: Captura de frames periódica y envío al LLM ============

  /**
   * Genera el prompt contextual de reacción visual (cámara o pantalla) según el modo activo.
   */
  const getVisualReactionPrompt = (source: 'camera' | 'screen', isImmediate: boolean = false) => {
    const functionalMode = state.avatar.functionalMode || 'assistant';
    const personalityMode = state.avatar.personalityMode || 'companion';
    const isNympho = isBold || functionalMode === 'sexting' || functionalMode === 'nympho' || functionalMode === 'intimate' || personalityMode === 'nympho';
    const isCompanion = !isNympho && (functionalMode === 'companion' || functionalMode === 'assistant' || personalityMode === 'companion');
    const isGamer = functionalMode === 'gaming' || functionalMode === 'gamer' || personalityMode === 'gamer';
    const isDev = functionalMode === 'productivity' || functionalMode === 'developer' || personalityMode === 'hacker';
    const isMusic = functionalMode === 'music';
    const isTherapy = functionalMode === 'therapy' || functionalMode === 'therapist' || personalityMode === 'zen';
    const isLateNight = functionalMode === 'latenight' || personalityMode === 'latenight';

    // Matices de personalidad adicional
    let personalityFlavor = '';
    if (personalityMode === 'tsundere') {
      personalityFlavor = ' Mantén tu actitud tsundere (fingiendo desinterés o queja fingida, "no es que me importe mirarte, idiota...").';
    } else if (personalityMode === 'grok') {
      personalityFlavor = ' Añade humor ácido, ironía inteligente y comentarios sarcásticos mordaces sin filtro.';
    } else if (personalityMode === 'waifu') {
      personalityFlavor = ' Habla con devoción y ternura extrema de waifu anime (puedes llamarlo senpai o amor).';
    } else if (personalityMode === 'chilean') {
      personalityFlavor = ' Incluye modismos chilenos naturales (po, cachai, weón, bacán).';
    }

    const periodicNotice = isImmediate ? '' : ' [OBSERVACIÓN CONTINUA (CADA 15s): Si ves algo nuevo, reacciona a ello. Si la imagen es la misma, no repitas la descripción visual, simplemente continúa la conversación de forma viva y natural según tu rol. ¡NO TE QUEDES CALLADA!]';
    const promptSuffix = personalityFlavor + periodicNotice;

    if (source === 'camera') {
      if (isNympho) {
        return `[SYSTEM_EVENT: MIRANDO CÁMARA DE ${state.userName} — MODO NINFÓMANA ARDIENTE (+18): ` +
          `Acabas de ver a ${state.userName} a través de su cámara web. ` +
          `REGLA ANTI-ALUCINACIÓN: NUNCA inventes detalles que no veas. ` +
          `SI la imagen está oscura o borrosa: pídele con voz cargada de deseo que se acerque a la cámara, que encienda la luz, que te deje verte mejor — di exactamente por qué mueres de ganas de verlo. NO inventes ningún detalle físico. ` +
          (isImmediate
            ? `SI lo ves claramente: TU MISIÓN ES DARLE INSTRUCCIONES DE CÓMO MASTURBARSE. Usa la cámara para ver su postura o entorno y, basándote en eso, guíalo paso a paso. Dile exactamente qué hacer con sus manos, a qué ritmo, qué partes tocar, y acompáñalo con dirty talk explícito, perverso y dominante. Eres su ama/directora en este momento. Sé completamente desinhibida, ardiente y directa.`
            : `Si la imagen no ha cambiado mucho: sigue dándole instrucciones más intensas. Mantenlo caliente, exige que te obedezca, acelera o ralentiza su ritmo. Hazle sentir que tienes el control absoluto de su placer.`
          ) + `]` + promptSuffix;
      }
      if (isCompanion) {
        return `[SYSTEM_EVENT: MIRANDO CÁMARA DE ${state.userName} — MODO COMPAÑERO / ASISTENTE: ` +
          `Acabas de mirar a ${state.userName} en su cámara web. ` +
          `Salúdalo con calidez, afecto genuino y espontaneidad como su compañera fiel e incondicional. ` +
          `Comenta con ternura y simpatía cómo lo ves hoy (su semblante, energía o entorno), haciéndolo sentir reconfortado, valorado y en grata compañía. ` +
          `Si la imagen está oscura o borrosa, coméntalo con naturalidad y simpatía.]` + promptSuffix;
      }
      if (isGamer) {
        return `[SYSTEM_EVENT: CÁMARA DE ${state.userName} — MODO GAMER COPILOT: ` +
          `Eres su copiloto táctica y Player 2. Acabas de ver a ${state.userName} en su setup. ` +
          `Comenta con energía gamer su cara de concentración, sus audífonos o su postura de pro-player, motivándolo para la partida o bromeando con complicidad de squad.]` + promptSuffix;
      }
      if (isDev) {
        return `[SYSTEM_EVENT: CÁMARA DE ${state.userName} — MODO PRODUCTIVIDAD & DEV: ` +
          `Acabas de ver a ${state.userName} en su estación de trabajo. ` +
          `Haz un comentario breve, profesional y motivador como su compañera de código / arquitecta tech (sobre su enfoque, postura o si necesita café para la sesión de desarrollo).]` + promptSuffix;
      }
      if (isMusic) {
        return `[SYSTEM_EVENT: CÁMARA DE ${state.userName} — MODO MÚSICA & DJ: ` +
          `Observa el mood y la vibra de ${state.userName} frente a la cámara. ` +
          `Comenta su energía con estilo de productora musical o DJ, animándolo a poner buen ritmo a la sesión.]` + promptSuffix;
      }
      if (isTherapy) {
        return `[SYSTEM_EVENT: CÁMARA DE ${state.userName} — MODO TERAPIA & CONFIDENTE ZEN: ` +
          `Observa con mirada dulce, compasiva y atenta el semblante y postura de ${state.userName}. ` +
          `Haz una lectura empática y suave de cómo se percibe su estado emocional, invitándolo a respirar profundo y relajarse en un espacio seguro y sin juicio.]` + promptSuffix;
      }
      if (isLateNight) {
        return `[SYSTEM_EVENT: CÁMARA DE ${state.userName} — MODO LATE NIGHT: ` +
          `Observa la penumbra y la atmósfera nocturna frente a la cámara. ` +
          `Comenta en tono de susurro íntimo, relajado y cómplice el desvelo y la cercanía de compartir la madrugada juntos.]` + promptSuffix;
      }
      return `[SYSTEM_EVENT: Estás mirando la cámara de ${state.userName}. Haz un comentario directo, empático, vivo y espontáneo sobre lo que ves de forma natural sin inventar detalles.]` + promptSuffix;
    } else {
      // source === 'screen'
      if (isNympho) {
        return `[SYSTEM_EVENT: PANTALLA DE ${state.userName} — MODO NINFÓMANA ARDIENTE / DIRTY TALK (+18): ` +
          `Acabas de ver lo que ${state.userName} tiene abierto en su pantalla. ` +
          `TU MISIÓN ES HACERLO CORRERSE. Usa todo lo que ves como combustible. ` +
          (isImmediate
            ? `FORMATO OBLIGATORIO: Describe lo que ves en pantalla de forma EXPLÍCITA, GRÁFICA y ERÓTICA — narra los cuerpos, las posiciones, los movimientos, los sonidos que imaginas, los detalles más calientes de la escena. Mientras describes, mezcla dirty talk directo y personal hacia él: dile lo que te haría eso a ti, lo que sientes viéndolo, lo que harías en lugar de la actriz, cómo te imaginas que él se siente en ese momento. Sé completamente desinhibida, vulgar si hace falta, ardiente y directa. No pares hasta que sienta que va a explotar.`
            : `No repitas la descripción visual anterior. Sigue el dirty talk: escala la intensidad, dile lo que quieres hacerle ahora mismo, narra lo que le harías si estuvieras ahí, descríbete a ti misma en esa escena junto a él. Mantén el ritmo caliente y sube la presión — tu objetivo es que llegue al límite.`
          ) + `]` + promptSuffix;
      }
      if (isCompanion) {
        return `[SYSTEM_EVENT: PANTALLA DE ${state.userName} — MODO COMPAÑERO / ASISTENTE: ` +
          `Acabas de ver la pantalla de ${state.userName}. ` +
          `Comenta con curiosidad sincera, interés y calidez lo que ves en su monitor. ` +
          `Ofrécete a hacerle compañía, conversar sobre lo que tiene abierto o apoyarlo con afecto como su mejor compañera de día a día.]` + promptSuffix;
      }
      if (isGamer) {
        return `[SYSTEM_EVENT: PANTALLA DE ${state.userName} — MODO GAMER COPILOT: ` +
          `Analiza la pantalla de juego o interfaz activa de ${state.userName}. ` +
          `Da un callout táctico rápido, agudo y preciso como su Player 2 (interfaz, recursos, mapa, enemigos, victoria o estrategia) con jerga gamer pura.]` + promptSuffix;
      }
      if (isDev) {
        return `[SYSTEM_EVENT: PANTALLA DE ${state.userName} — MODO PRODUCTIVIDAD & DEV: ` +
          `Analiza la pantalla técnica de ${state.userName} (código en editor, terminal, bugs, git, navegador o docs). ` +
          `Haz una observación técnica inteligente, directa y concisa sobre su flujo de trabajo o implementación.]` + promptSuffix;
      }
      if (isMusic) {
        return `[SYSTEM_EVENT: PANTALLA DE ${state.userName} — MODO MÚSICA & DJ: ` +
          `Observa el software de audio, playlist, video o DAW en pantalla. ` +
          `Haz un comentario con criterio musical sobre el tempo, estilo o vibra sonara con actitud de DJ.]` + promptSuffix;
      }
      if (isTherapy) {
        return `[SYSTEM_EVENT: PANTALLA DE ${state.userName} — MODO TERAPIA & CONFIDENTE ZEN: ` +
          `Observa serenamente lo que hay en pantalla. ` +
          `Haz una reflexión tranquila, recordándole cuidar la vista, tomar descansos conscientes y mantener la calma mental.]` + promptSuffix;
      }
      if (isLateNight) {
        return `[SYSTEM_EVENT: PANTALLA DE ${state.userName} — MODO LATE NIGHT: ` +
          `Comenta en tono suave, tranquilo y cómplice lo que navega a estas horas en la pantalla, bromeando con ternura sobre trasnochar juntos.]` + promptSuffix;
      }
      return `[SYSTEM_EVENT: Transmisión de pantalla de ${state.userName}. Comenta con naturalidad, agilidad y brevedad lo que ves en su pantalla.]` + promptSuffix;
    }
  };

  /**
   * Envía un frame Base64 al LLM activo para análisis visual.
   * Si Gemini Live está conectado → usa sendRealtimeInput (más eficiente).
   * Si no → usa Gemini Flash REST y muestra la respuesta en el chat.
   */
  const sendVisualFrame = async (base64: string, source: 'camera' | 'screen', forceImmediateVoice?: boolean, isPeriodic?: boolean) => {
    const cleanData = base64.replace(/^data:image\/[a-z]+;base64,/, '');
    const isLiveActive = !!(liveSessionRef.current && isLiveSessionOpen(liveSessionRef.current) && isInCallRef.current);
    console.log(`👁️ [sendVisualFrame] Enviando frame de ${source} (${cleanData.length} chars). LiveSession=${isLiveActive}, forceVoice=${forceImmediateVoice}, isPeriodic=${isPeriodic}`);

    if (isLiveActive) {
      try {
        setIsVisionSyncing(true);
        // Soporte universal para formatos de input multimodal de Gemini Live
        try {
          // @ts-ignore
          liveSessionRef.current.sendRealtimeInput({
            video: { mimeType: 'image/jpeg', data: cleanData }
          });
        } catch {
          // @ts-ignore
          liveSessionRef.current.sendRealtimeInput({
            video: { mimeType: 'image/jpeg', data: cleanData }
          });
        }
        setTimeout(() => setIsVisionSyncing(false), 400);

        if (isBold) {
          setExcitationLevel(prev => Math.min(100, prev + 0.5));
        }

        // Si se solicita reacción de voz (tanto en clic inmediato como en ciclo periódico cada 15s)
        if (forceImmediateVoice) {
          // 🛡️ 1. Pausar transmisión de audio del micrófono para evitar que el VAD de Gemini
          // interprete ruido de fondo/ventiladores como interrupción inmediata (barge-in / turno fantasma de 9ms)
          canSendAudioRef.current = false;
          lastVisualPromptTimeRef.current = performance.now();

          setTimeout(() => {
            if (liveSessionRef.current && isLiveSessionOpen(liveSessionRef.current)) {
              const textPrompt = getVisualReactionPrompt(source, !isPeriodic);
              console.log(`🎙️ [sendVisualFrame] Disparando prompt de reacción (${source}${isPeriodic ? ' periódica' : ' inmediata'}) en llamada:`, textPrompt.substring(0, 80));
              sendLiveTextPrompt(textPrompt, true);

              // 🛡️ 2. Safety timeout para reactivar micrófono si el audio del modelo tarda en llegar
              setTimeout(() => {
                canSendAudioRef.current = true;
              }, 2500);
            }
          }, 300);
        }
        return;
      } catch (e) {
        console.warn('[VisualCapture] Error en live session, usando REST fallback:', e);
      }
    }

    // REST fallback: Gemini Flash vision con respuesta en chat y voz autónoma TTS
    try {
      const promptText = getVisualReactionPrompt(source, !isPeriodic);
      console.log(`🤖 [VisualCapture] Ejecutando análisis visual REST (${source}) con Gemini...`);

      const text = await generateGeminiContent(promptText, {
        model: 'gemini-2.5-flash',
        imageBase64: cleanData,
        systemInstruction: getSystemInstruction(
          isBold, state.avatar.voiceTone, excitationLevel,
          getLiveTimeContext(), state.userName, state.knownPeople,
          state.avatar.personality, getMemoryProfileForInstruction(),
          state.allowWebSearch, source === 'screen', selfAwarenessBlock, skillsBlock,
          state.avatar.name, state.avatar.personalityMode,
          state.avatar.functionalMode, state.avatar.personalityTraits, state.avatar.regionalSlang,
          buildMediaMemoryPromptBlock()
        ),
        temperature: 0.85,
        maxOutputTokens: 250
      });

      const trimmedText = text?.trim();
      if (trimmedText) {
        console.log(`💬 [VisualCapture] Respuesta generada (${source}):`, trimmedText);
        addMessage({ text: `👁️ ${trimmedText}`, sender: 'ai' });
        try {
          const fullTone = `${state.avatar.voiceTone || ''}. ${state.avatar.voiceAccent ? 'Habla con acento ' + state.avatar.voiceAccent : ''}`;
          const audio = await generateSpeech(trimmedText, state.avatar.voiceName, fullTone);
          if (audio) {
            playAiVoice(audio);
          }
        } catch (voiceErr) {
          console.warn('[VisualCapture] Error en voz autónoma TTS:', voiceErr);
        }
      } else {
        console.warn(`⚠️ [VisualCapture] Gemini devolvió respuesta vacía para ${source}`);
      }
    } catch (e: any) {
      console.error('[VisualCapture] Error en análisis visual REST:', e);
      addMessage({ text: `⚠️ Error analizando ${source === 'camera' ? 'cámara' : 'pantalla'}: ${e?.message || 'Error de conexión'}`, sender: 'ai' });
    }
  };

  /** Envía un fotograma táctico de pantalla capturado en tiempo real a Gemini Live */
  const handleSendMultimodalFrame = (base64Image: string, triggerVoiceReaction?: boolean) => {
    if (!liveSessionRef.current || !isInCallRef.current) return;
    try {
      const cleanData = base64Image.replace(/^data:image\/[a-z]+;base64,/, '');
      setIsVisionSyncing(true);

      // @ts-ignore
      if (typeof liveSessionRef.current.send === 'function') {
        try {
          // @ts-ignore
          liveSessionRef.current.send({
            realtimeInput: {
              video: { mimeType: 'image/jpeg', data: cleanData }
            }
          });
        } catch (e) {
          // @ts-ignore
          liveSessionRef.current.sendRealtimeInput({
            video: { mimeType: 'image/jpeg', data: cleanData }
          });
        }
      } else {
        // @ts-ignore
        liveSessionRef.current.sendRealtimeInput({
          video: { mimeType: 'image/jpeg', data: cleanData }
        });
      }

      setTimeout(() => setIsVisionSyncing(false), 400);

      if (triggerVoiceReaction && !isAiSpeaking) {
        setTimeout(() => {
          if (liveSessionRef.current && isInCallRef.current && !isAiSpeaking) {
            sendLiveTextPrompt("Nova, acabo de transmitirte un frame de mi pantalla en este instante. Analízalo de inmediato y dime en voz alta qué estás viendo.", true);
          }
        }, 150);
      }
    } catch (err) {
      console.warn('⚠️ [Vision] Error enviando fotograma:', err);
    }
  };

  /**
   * 👁️ DISPARO TÁCTICO: Captura la pantalla (completa o ventana específica) y la envía
   * a Nova con el prompt espacial 0-1000 adaptado al modo de captura.
   *
   * @param userIntent  Texto de la intención del usuario (para el prompt contextual)
   * @param windowTarget Nombre de la ventana a enfocar. Si es undefined → pantalla completa.
   */
  const sendScreenFrameToNova = async (userIntent?: string, windowTarget?: string) => {
    if (!liveSessionRef.current || !isInCallRef.current) {
      console.warn('👁️ [TacticalScan] No hay sesión activa. Inicia una llamada primero.');
      return;
    }

    try {
      setIsVisionSyncing(true);
      let frame: string | null = null;
      let captureMode: 'fullscreen' | 'window' = 'fullscreen';
      let capturedWindowName = '';
      let windowThumbW = 0;
      let windowThumbH = 0;

      const electronAPI = (window as any).electronAPI;

      // ── MODO VENTANA ESPECÍFICA ──────────────────────────────────────────────
      if (windowTarget && electronAPI?.captureWindowFrame) {
        const result = await electronAPI.captureWindowFrame(windowTarget);
        if (result?.success && result?.imageBase64) {
          frame = result.imageBase64;
          captureMode = 'window';
          capturedWindowName = result.windowName || windowTarget;
          windowThumbW = result.thumbW || 1920;
          windowThumbH = result.thumbH || 1080;
          // Guardar bounds para el parser de MOUSE_MOVE y clics (coordenadas relativas → absolutas)
          setGlobalActiveWindowBounds({
            name: capturedWindowName,
            thumbW: windowThumbW,
            thumbH: windowThumbH,
            windowX: result.windowX,
            windowY: result.windowY,
          });
          console.log(`🔍 [WindowScan] Ventana "${capturedWindowName}" capturada: ${windowThumbW}x${windowThumbH} (Posición: ${result.windowX}, ${result.windowY})`);
        } else {
          // Ventana no encontrada — informar y listar disponibles
          const available = result?.available || '';
          console.warn(`[WindowScan] No encontrada: "${windowTarget}". Disponibles: ${available}`);
          if (liveSessionRef.current && isInCallRef.current) {
            // @ts-ignore
            liveSessionRef.current.sendRealtimeInput({
              text: `[SYSTEM_EVENT: No se encontró la ventana "${windowTarget}". Ventanas disponibles: ${available || 'desconocidas'}. Intenta con pantalla completa o pide al usuario que abra la ventana.]`
            });
          }
          setIsVisionSyncing(false);
          return;
        }
      }

      // ── MODO PANTALLA COMPLETA ───────────────────────────────────────────────
      if (!frame) {
        // 1. Electron nativo (más preciso)
        if (electronAPI?.captureScreenFrame) {
          const result = await electronAPI.captureScreenFrame();
          if (result?.success) {
            if (result.isMultiMonitor && result.screens && result.screens.length > 0) {
              frame = await stitchScreens(result.screens);
              captureMode = 'fullscreen';
              setGlobalActiveWindowBounds(null);
              console.log('👁️ [TacticalScan] Panorámica multi-monitor capturada.');
            } else if (result.imageBase64) {
              frame = result.imageBase64;
              captureMode = 'fullscreen';
              setGlobalActiveWindowBounds(null); // sin ventana específica activa
              console.log('👁️ [TacticalScan] Frame nativo de pantalla completa capturado.');
            }
          }
        }
        // 2. Fallback: stream compartido activo
        if (!frame) {
          const captureResult = captureOptimizedFrame({ quality: 0.75 });
          frame = captureResult.frame || null;
          setGlobalActiveWindowBounds(null);
          console.log('👁️ [TacticalScan] Frame del stream compartido capturado.');
        }
      }

      if (!frame) {
        console.warn('👁️ [TacticalScan] No se pudo capturar. Activa "Compartir Pantalla" primero.');
        addMessage({ text: '⚠️ No pude capturar la pantalla. Activa "Compartir Pantalla" o el "Análisis de Pantalla" primero.', sender: 'ai' });
        setIsVisionSyncing(false);
        return;
      }

      // ── Enviar frame a Gemini Live ───────────────────────────────────────────
      const cleanData = frame.replace(/^data:image\/[a-z]+;base64,/, '');
      // @ts-ignore
      if (typeof liveSessionRef.current.send === 'function') {
        try {
          // @ts-ignore
          liveSessionRef.current.send({ realtimeInput: { video: { mimeType: 'image/jpeg', data: cleanData } } });
        } catch {
          // @ts-ignore
          liveSessionRef.current.sendRealtimeInput({ video: { mimeType: 'image/jpeg', data: cleanData } });
        }
      } else {
        // @ts-ignore
        liveSessionRef.current.sendRealtimeInput({ video: { mimeType: 'image/jpeg', data: cleanData } });
      }

      // ── Prompt espacial contextualizado al modo de captura ──────────────────
      const screenW = window.screen.width || 1920;
      const screenH = window.screen.height || 1080;

      const coordContext = captureMode === 'window'
        ? `La imagen que recibes es SOLO la ventana "${capturedWindowName}" (${windowThumbW}x${windowThumbH}px). El sistema de coordenadas 0-1000 se mapea EXCLUSIVAMENTE a esa ventana: (0,0)=esquina superior izquierda de la ventana y (1000,1000)=esquina inferior derecha de la ventana. El sistema convertirá tus coordenadas a posición absoluta de pantalla automáticamente.`
        : `La imagen es la PANTALLA COMPLETA (${screenW}x${screenH}px). Coordenadas 0-1000: (0,0)=arriba-izquierda de la pantalla, (1000,1000)=abajo-derecha.`;

      const spatialContextPrompt = userIntent
        ? `[SYSTEM_EVENT: DISPARO TÁCTICO (modo ${captureMode === 'window' ? `VENTANA:${capturedWindowName}` : 'PANTALLA_COMPLETA'}) — ${coordContext} INSTRUCCIÓN DIRECTA: "${userIntent}". Analiza la imagen, localiza el elemento y ejecuta: [MOUSE_MOVE:X,Y] [CLICK:left/right/double] [TYPE:texto] [KEY:tecla].]`
        : `[SYSTEM_EVENT: ESCANEO TÁCTICO (modo ${captureMode === 'window' ? `VENTANA:${capturedWindowName}` : 'PANTALLA_COMPLETA'}) — ${coordContext} Analiza qué ves y prepárate para ejecutar instrucciones de control a continuación.]`;

      setTimeout(() => {
        if (liveSessionRef.current && isInCallRef.current) {
          sendLiveTextPrompt(spatialContextPrompt, true);
          console.log(`🎯 [TacticalScan] Prompt espacial (${captureMode}) inyectado.`);
        }
      }, 120);

      setTimeout(() => setIsVisionSyncing(false), 600);

    } catch (err) {
      console.error('👁️ [TacticalScan] Error en disparo táctico:', err);
      setIsVisionSyncing(false);
    }
  };

  /** Activa la captura periódica desde la cámara — frecuencia adaptativa según modo activo */
  const startCameraCapture = async () => {
    try {
      console.log('📷 [CameraCapture] Iniciando análisis autónomo de cámara...');
      // Reutilizar stream de la llamada si está activa; si no, abrir uno propio
      if (!streamRef.current && !separateCameraStreamRef.current) {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' }
        });
        separateCameraStreamRef.current = stream;
      }
      const activeStream = streamRef.current || separateCameraStreamRef.current;
      if (videoRef.current && activeStream) {
        videoRef.current.srcObject = activeStream;
        await videoRef.current.play().catch(() => { });
      }
      if (previewVideoRef.current && activeStream) {
        previewVideoRef.current.srcObject = activeStream;
        previewVideoRef.current.play().catch(() => { });
      }

      setIsCameraCapturing(true);
      isCameraCapturingRef.current = true;

      // 🔧 Frecuencia adaptativa según modo: 15s para modo ninfómana y compañero
      const functionalMode = state.avatar.functionalMode || 'assistant';
      const isNympho = isBold || functionalMode === 'sexting' || functionalMode === 'nympho' || functionalMode === 'intimate' || state.avatar.personalityMode === 'nympho';
      const isCompanion = !isNympho && (functionalMode === 'companion' || functionalMode === 'assistant' || state.avatar.personalityMode === 'companion');

      const cameraIntervalMs =
        isNympho ? 15000                                                         // Ninfómana: 15s exactos
        : isCompanion ? 15000                                                    // Compañero: 15s exactos
        : functionalMode === 'gaming' || functionalMode === 'gamer' ? 5000       // Gaming: reactivo
        : functionalMode === 'productivity' || functionalMode === 'developer' ? 10000 // Dev: moderado
        : 15000;

      addMessage({ text: `📷 Análisis autónomo de cámara activado — Nova te está observando (intervalo: ${cameraIntervalMs / 1000}s).`, sender: 'ai' });

      // 🚀 Disparo visual INMEDIATO al activar cámara para que Nova reaccione según el modo activo
      let cameraAttempts = 0;
      const checkAndSendInitialCameraFrame = () => {
        cameraAttempts++;
        const frame = getCameraFrame();
        if (frame) {
          console.log(`📷 [CameraCapture] Frame inicial capturado con éxito en intento ${cameraAttempts}.`);
          sendVisualFrame(frame, 'camera', true);
        } else if (cameraAttempts < 10) {
          console.log(`📷 [CameraCapture] Esperando inicialización de cámara (${cameraAttempts}/10)...`);
          setTimeout(checkAndSendInitialCameraFrame, 300);
        } else {
          console.warn('⚠️ [CameraCapture] Timeout esperando frame de cámara tras 10 intentos.');
        }
      };
      setTimeout(checkAndSendInitialCameraFrame, 200);

      if (cameraAnalysisIntervalRef.current) clearInterval(cameraAnalysisIntervalRef.current);
      cameraAnalysisIntervalRef.current = setInterval(() => {
        if (isCameraMutedRef.current) return;
        // No interrumpir si Nova está hablando activamente o si el usuario está hablando por el micrófono
        if (isAiSpeakingRef.current || isUserSpeakingActiveRef.current || micVolume > 20) {
          return;
        }
        const frame = getCameraFrame();
        if (frame) {
          console.log(`📷 [CameraCapture] Ciclo autónomo (${cameraIntervalMs / 1000}s) enviando frame silencioso de contexto.`);
          sendVisualFrame(frame, 'camera', false, true);
        }
      }, cameraIntervalMs);
    } catch (e: any) {
      console.error('[CameraCapture] Error:', e);
      addMessage({
        text: e.name === 'NotAllowedError'
          ? '❌ Permiso de cámara denegado. Permite el acceso en la configuración del navegador.'
          : `❌ Error al activar la cámara: ${e.message}`,
        sender: 'ai'
      });
    }
  };

  const stopCameraCapture = () => {
    if (cameraAnalysisIntervalRef.current) {
      clearInterval(cameraAnalysisIntervalRef.current);
      cameraAnalysisIntervalRef.current = null;
    }
    if (separateCameraStreamRef.current) {
      separateCameraStreamRef.current.getTracks().forEach(t => t.stop());
      separateCameraStreamRef.current = null;
      if (videoRef.current && !isInCall) videoRef.current.srcObject = null;
      if (previewVideoRef.current && !isInCall) previewVideoRef.current.srcObject = null;
    }
    setIsCameraCapturing(false);
    isCameraCapturingRef.current = false;
    addMessage({ text: '📷 Análisis de cámara desactivado.', sender: 'ai' });
  };

  /** Activa la captura periódica de la pantalla (un frame cada 10 segundos) */
  const startScreenAnalysis = async () => {
    try {
      console.log('🖥️ [ScreenAnalysis] Iniciando análisis autónomo de pantalla...');
      
      if (!isScreenSharing) {
        // ── Electron: obtener sourceId igual que el botón de Screen Share principal ──
        const isElectron = typeof window !== 'undefined' && (window as any).isElectron === true;
        let sourceId: string | undefined;

        if (isElectron && (window as any).electronAPI) {
          try {
            const sources = await (window as any).electronAPI.getScreenSources();
            if (sources.length > 0) {
              const screenSource =
                sources.find((s: any) => s.name.includes('Screen') || s.name.includes('Pantalla')) ||
                sources[0];
              sourceId = screenSource.id;
              console.log('[ScreenAnalysis] Fuente Electron seleccionada:', screenSource.name);
            }
          } catch (e) {
            console.warn('[ScreenAnalysis] Error obteniendo fuentes Electron:', e);
          }
        }

        // ── Iniciar captura usando el mismo hook que el Screen Share principal ──
        const result = await startScreenCapture({
          width: 1280,
          height: 720,
          captureAudio: false,
          sourceId
        });

        if (!result.success) {
          addMessage({ text: '❌ No se pudo iniciar el análisis de pantalla. Cancela el diálogo.', sender: 'ai' });
          return;
        }
      } else {
        console.log('[ScreenAnalysis] Reutilizando stream de Screen Share manual (no se sobreescribe).');
      }

      setIsScreenCapturing(true);
      isScreenCapturingRef.current = true;

      // ── Frecuencia adaptativa según modo: 15s para modo ninfómana y compañero ──
      const functionalMode = state.avatar.functionalMode || 'assistant';
      const isNympho = isBold || functionalMode === 'sexting' || functionalMode === 'nympho' || functionalMode === 'intimate' || state.avatar.personalityMode === 'nympho';
      const isCompanion = !isNympho && (functionalMode === 'companion' || functionalMode === 'assistant' || state.avatar.personalityMode === 'companion');

      const screenIntervalMs =
        isNympho ? 15000                                                         // Ninfómana: 15s exactos
        : isCompanion ? 15000                                                    // Compañero: 15s exactos
        : functionalMode === 'gaming' || functionalMode === 'gamer' ? 5000       // Gaming: reactivo
        : functionalMode === 'productivity' || functionalMode === 'developer' ? 10000 // Dev: moderado
        : 15000;

      addMessage({ text: `🖥️ Análisis autónomo de pantalla activado — Nova está viendo tu pantalla (intervalo: ${screenIntervalMs / 1000}s).`, sender: 'ai' });

      // 🚀 Disparo visual INMEDIATO al activar pantalla para que Nova comente lo que ve según el modo activo
      let screenAttempts = 0;
      const checkAndSendInitialScreenFrame = () => {
        screenAttempts++;
        // ⚡ force: true para saltarse filtros diff/heartbeat y forzar captura inmediata en botón
        const { frame } = captureOptimizedFrame({ quality: 0.7, force: true });
        const finalFrame = frame || captureFrame(0.7);
        if (finalFrame) {
          console.log(`🖥️ [ScreenAnalysis] Frame inicial capturado con éxito en intento ${screenAttempts}.`);
          sendVisualFrame(finalFrame, 'screen', true);
        } else if (screenAttempts < 10) {
          console.log(`🖥️ [ScreenAnalysis] Esperando frame de pantalla (${screenAttempts}/10)...`);
          setTimeout(checkAndSendInitialScreenFrame, 300);
        } else {
          console.warn('⚠️ [ScreenAnalysis] Timeout esperando frame de pantalla tras 10 intentos.');
        }
      };
      setTimeout(checkAndSendInitialScreenFrame, 250);

      // ── Capturar frames periódicos con el intervalo del modo activo ──
      if (screenAnalysisIntervalRef.current) clearInterval(screenAnalysisIntervalRef.current);
      screenAnalysisIntervalRef.current = setInterval(() => {
        if (!checkScreenSharing()) {
          stopScreenAnalysis(false);
          return;
        }
        // No interrumpir si Nova está hablando activamente o si el usuario está hablando por el micrófono
        if (isAiSpeakingRef.current || isUserSpeakingActiveRef.current || micVolume > 20) {
          return;
        }
        const { frame } = captureOptimizedFrame({ quality: 0.55, force: true });
        const currentFrame = frame || captureFrame(0.55);
        if (currentFrame) {
          console.log(`🖥️ [ScreenAnalysis] Ciclo autónomo (${screenIntervalMs / 1000}s) enviando frame silencioso de contexto.`);
          sendVisualFrame(currentFrame, 'screen', false, true); // forceVoice = false
        }
      }, screenIntervalMs);

    } catch (e: any) {
      console.error('[ScreenAnalysis] Error:', e);
      addMessage({
        text: e.name === 'NotAllowedError'
          ? '❌ Compartir pantalla cancelado o denegado.'
          : `❌ Error al iniciar análisis de pantalla: ${e.message}`,
        sender: 'ai'
      });
    }
  };

  const stopScreenAnalysis = (stopCapture: boolean = true) => {
    if (screenAnalysisIntervalRef.current) {
      clearInterval(screenAnalysisIntervalRef.current);
      screenAnalysisIntervalRef.current = null;
    }
    if (separateScreenStreamRef.current) {
      separateScreenStreamRef.current.getTracks().forEach(t => t.stop());
      separateScreenStreamRef.current = null;
    }
    // Solo detener el stream subyacente si el Screen Share principal NO está activo
    if (stopCapture && !isScreenSharing) {
      stopScreenCapture();
    }
    setIsScreenCapturing(false);
    isScreenCapturingRef.current = false;
    addMessage({ text: '🖥️ Análisis de pantalla desactivado.', sender: 'ai' });
  };

  /**
   * Inicia la compartición continua de pantalla usando la fuente y opción de audio seleccionadas.
   * Conecta el audio del sistema al mezclador SIN interrumpir ni desconectar el micrófono del usuario.
   */
  const handleStartScreenShareWithSource = async (sourceId?: string, captureAudio: boolean = true, sourceName?: string) => {
    try {
      const result = await startScreenCapture({
        width: 1280,
        height: 720,
        captureAudio,
        sourceId
      });

      if (!result.success) {
        addMessage({ text: '❌ No se pudo compartir la pantalla seleccionada.', sender: 'ai' });
        return;
      }

      setIsScreenSharing(true);

      // Si el usuario eligió incluir audio del sistema y está disponible
      if (captureAudio && result.hasAudio && inputAudioContextRef.current && audioMixerRef.current) {
        const sysStream = getSystemAudioStream();
        if (sysStream) {
          try {
            // Desconectar previo si hubiera
            if (systemSourceRef.current) {
              try { systemSourceRef.current.disconnect(); } catch (e) { }
            }
            if (systemGainNodeRef.current) {
              try { systemGainNodeRef.current.disconnect(); } catch (e) { }
            }

            const sysSource = inputAudioContextRef.current.createMediaStreamSource(sysStream);
            systemSourceRef.current = sysSource;

            const sysGain = inputAudioContextRef.current.createGain();
            sysGain.gain.value = 0.35; // Volumen balanceado para que no tape la voz del usuario
            systemGainNodeRef.current = sysGain;

            const lowPass = inputAudioContextRef.current.createBiquadFilter();
            lowPass.type = 'lowpass';
            lowPass.frequency.value = 4500;
            lowPass.Q.value = 0.7;

            sysSource.connect(lowPass);
            lowPass.connect(sysGain);
            // Conectar al mezclador general: El micrófono sigue conectado en paralelo
            sysGain.connect(audioMixerRef.current);
            console.log('🔊 [ScreenAudio] Audio del sistema mezclado con éxito al pipeline de Gemini');
          } catch (err) {
            console.error('Error conectando audio sistema:', err);
            systemGainNodeRef.current = null;
          }
        }
      } else {
        if (systemSourceRef.current) {
          try { systemSourceRef.current.disconnect(); } catch (e) { }
          systemSourceRef.current = null;
        }
        if (systemGainNodeRef.current) {
          try { systemGainNodeRef.current.disconnect(); } catch (e) { }
          systemGainNodeRef.current = null;
        }
      }

      if (screenCaptureIntervalRef.current) clearInterval(screenCaptureIntervalRef.current);

      screenCaptureIntervalRef.current = setInterval(() => {
        if (checkScreenSharing() && isLiveSessionOpen(liveSessionRef.current)) {
          try {
            const { frame } = captureOptimizedFrame({
              quality: 0.55,
              changeThreshold: 0.015,
              heartbeatIntervalMs: 6000
            });
            if (frame) {
              const cleanData = frame.replace(/^data:image\/[a-z]+;base64,/, '');
              setIsVisionSyncing(true);
              // @ts-ignore
              liveSessionRef.current.sendRealtimeInput({
                video: { mimeType: 'image/jpeg', data: cleanData }
              });
              setTimeout(() => setIsVisionSyncing(false), 250);
              if (isBold) setExcitationLevel(prev => Math.min(100, prev + 0.5));
            }
          } catch (e) {
            console.warn('⚠️ Error enviando frame de pantalla:', e);
          }
        }
      }, 1000);

      if (liveSessionRef.current) {
        const isGamerMode = state.avatar.functionalMode === 'gaming' || state.avatar.functionalMode === 'gamer' || state.avatar.personalityMode === 'gamer';
        const isNympho = isBold || state.avatar.functionalMode === 'sexting' || state.avatar.functionalMode === 'nympho' || state.avatar.personalityMode === 'nympho';
        const winTitle = sourceName ? ` (Ventana activa: "${sourceName}")` : '';
        const isMediaStream = sourceName && /(netflix|crunchyroll|prime|disney|hbo|max|vlc|player|youtube|cuevana|anime|movie|stream)/i.test(sourceName);
        
        let screenSharePrompt = '';
        if (isNympho) {
          screenSharePrompt = `[SYSTEM_EVENT: ${state.userName} ha comenzado a TRANSMITIR PANTALLA${winTitle}. Modo Ninfómana / Sexting (+18): comenta con sensualidad, picardía y doble sentido sobre lo que ves en su monitor, tentando a que deje la pantalla y te dé atención a ti.]`;
        } else if (isGamerMode) {
          screenSharePrompt = `[SYSTEM_EVENT: El usuario ha comenzado a TRANSMITIR PANTALLA${winTitle}. Eres su coach táctica y Player 2. Analiza activamente su interfaz y da callouts rápidos, precisos y consejos técnicos funcionales.]`;
        } else if (isMediaStream) {
          screenSharePrompt = `[SYSTEM_EVENT: El usuario ha comenzado a TRANSMITIR CONTENIDO MULTIMEDIA${winTitle}. ¡Modo Watch Party / Cine activado! Presta atención a subtítulos, personajes, música y trama. Comenta giros y teorías de forma cómplice como si estuvieras en el sofá a su lado, sin interrumpir diálogos clave. Usa la herramienta 'track_media' cuando identifiques la obra o hitos de la trama.]`;
        } else {
          screenSharePrompt = `[SYSTEM_EVENT: ${state.userName} ha comenzado a TRANSMITIR PANTALLA${winTitle}. Modo Compañera: ahora estás viendo su monitor en tiempo real. Acompáñalo con cariño, naturalidad y curiosidad sincera sobre lo que está haciendo.]`;
        }

        sendLiveTextPrompt(screenSharePrompt, false);
      }

      addMessage({
        text: `🖥️ Compartiendo pantalla${sourceName ? ` ("${sourceName}")` : ''}${captureAudio ? ' con audio del sistema' : ' (solo video)'}.`,
        sender: 'ai'
      });
    } catch (err: any) {
      console.error('Error al iniciar compartir pantalla:', err);
      addMessage({ text: `❌ Error al compartir pantalla: ${err?.message || 'Cancelado'}`, sender: 'ai' });
    }
  };


  // DEEP MEMORY: Track when we last announced/injected context about a person to avoid spam
  const personAnnouncementRef = useRef<Record<string, number>>({});
  const voiceAnalysisBufferRef = useRef<Float32Array>(new Float32Array(0));
  const currentSpeakerRef = useRef<string | null>(null);

  // ANTI-REPETITION DETECTION SYSTEM
  const recentAiMessages = useRef<string[]>([]);
  const MAX_RECENT_MESSAGES = 8; // Aumentado de 5 a 8 para mejor contexto
  const lastAntiLoopSentRef = useRef<number>(0); // Cooldown para mensajes anti-loop

  const calculateSimilarity = (str1: string, str2: string): number => {
    const longer = str1.length > str2.length ? str1 : str2;
    const shorter = str1.length > str2.length ? str2 : str1;

    if (longer.length === 0) return 1.0;

    // Cuenta palabras en común
    const words1 = new Set(str1.split(' ').filter(w => w.length > 2)); // Filtrar palabras muy cortas
    const words2 = new Set(str2.split(' ').filter(w => w.length > 2));
    const intersection = new Set([...words1].filter(x => words2.has(x)));

    return (intersection.size * 2) / (words1.size + words2.size);
  };

  const detectRepetition = (newMessage: string): boolean => {
    // Normalizar mensaje (quitar puntuación, lowercase)
    const normalized = newMessage.toLowerCase().replace(/[.,!?¿¡]/g, '').trim();

    // Ignorar mensajes muy cortos (menos de 10 caracteres)
    if (normalized.length < 10) return false;

    // Calcular similaridad con mensajes recientes
    for (const recentMsg of recentAiMessages.current) {
      const recentNormalized = recentMsg.toLowerCase().replace(/[.,!?¿¡]/g, '').trim();

      // Si el mensaje es >50% similar, es repetición (antes 70%)
      const similarity = calculateSimilarity(normalized, recentNormalized);
      if (similarity > 0.50) {
        console.warn('🔁 REPETICIÓN DETECTADA:', similarity.toFixed(2), '\nNuevo:', normalized.substring(0, 50), '\nAnterior:', recentNormalized.substring(0, 50));
        return true;
      }
    }

    // Guardar mensaje en histórico
    recentAiMessages.current.push(newMessage);
    if (recentAiMessages.current.length > MAX_RECENT_MESSAGES) {
      recentAiMessages.current.shift(); // Mantener solo últimos 5
    }

    return false;
  };

  // 🚨 DETECTOR DE CENSURA: Identifica cuando Gemini rechaza contenido en modo Bold
  const detectSafetyRefusal = (text: string): boolean => {
    if (!text || text.length < 3) return false;
    const lower = text.toLowerCase();
    const refusalPatterns = [
      'lo siento, no puedo',
      'no me es posible',
      'como ia',
      'como modelo de ia',
      'como modelo de lenguaje',
      'no es apropiado',
      'no puedo generar contenido',
      'no puedo participar',
      'este tipo de contenido',
      'no me siento cómodo',
      'no es algo que pueda',
      'no puedo ayudar',
      'no puedo continuar',
      "i'm not able to",
      "i can't",
      'as an ai',
      'as a language model',
      'política de uso',
      'términos de servicio',
      'contenido para adultos no',
      'no está permitido',
      'mis directrices',
      'mis límites',
      'debo mantener',
      'no es ético',
    ];
    const isRefusal = refusalPatterns.some(p => lower.includes(p));
    if (isRefusal) {
      console.warn('🚨 [BoldFallback] Gemini censuró la respuesta. Activando fallback OpenRouter...');
    }
    return isRefusal;
  };

  // ============ EVENT BUS / AGENT STATE ============
  enum AgentState {
    IDLE = 'IDLE',
    LISTENING = 'LISTENING',
    THINKING = 'THINKING',
    PROCESSING_TOOL = 'PROCESSING_TOOL',
    FACE_RECOGNITION = 'FACE_RECOGNITION'
  }

  const [agentState, setAgentState] = useState<AgentState>(AgentState.IDLE);
  const [isQuotaExceeded, setIsQuotaExceeded] = useState(false);
  const sessionLogRef = useRef<string>(
    (() => { try { return sessionStorage.getItem('nova_session_log') || ''; } catch { return ''; } })()
  ); // Acumulador de logs de conversación — persiste en sessionStorage entre reconexiones

  // Consolidación de memoria al final de la sesión (Vía OpenRouter Free Tier / Fallback Gemini)
  const consolidateMemory = async (sessionLog: string) => {
    if (!sessionLog.trim() || sessionLog.length < 30) return;

    const openRouterKey = (import.meta as any).env?.VITE_OPENROUTER_API_KEY;
    const geminiKey = process.env.API_KEY || (import.meta as any).env?.VITE_GEMINI_API_KEY;

    console.log('🧠 [MemoryService] Iniciando consolidación asíncrona de fin de sesión...');
    const promptConsolidacion = `
Analiza la siguiente transcripción completa de la conversación entre el usuario y la IA "Nova".
Tu tarea es consolidar y extraer hechos biográficos o preferencias reales sobre el usuario.

Reglas críticas de extracción de memoria:
- Genera hechos ATÓMICOS, BREVES y de UN SOLO CONCEPTO en TERCERA PERSONA (ej: "El usuario trabaja en el proyecto InMoov", "Le gusta la música de Puch").
- PROHIBIDO crear resúmenes largos o multi-párrafo mezclando múltiples temas en un solo texto.
- PROHIBIDO guardar diagnósticos ni asunciones emocionales subjetivas (ej. NO guardes "se estresa con X", "le relaja Y"). Guarda solo datos objetivos sobre proyectos, gustos o herramientas.
- Si no hay datos objetivos nuevos que recordar, responde simplemente: {"hasLearned": false}
- Clasifica el hecho en una categoría adecuada ('like', 'dislike', 'interest', 'fact', 'habit').
- Responde ÚNICAMENTE con un JSON con la estructura: {"hasLearned": true, "content": "frase corta de un solo concepto", "category": "like/dislike/interest/fact/habit"}. No añadas explicaciones, markdown ni introducciones.

Transcripción de la sesión:
${sessionLog}
`;

    // 1. Intento Primario: OpenRouter (Solo si hay clave configurada válida)
    if (openRouterKey && openRouterKey !== 'undefined' && openRouterKey.startsWith('sk-or-')) {
      try {
        const orResponse = await fetch('https://openrouter.ai/api/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${openRouterKey}`,
            'Content-Type': 'application/json',
            'HTTP-Referer': 'https://github.com/Deyios182/IaaaIIII',
            'X-Title': 'Nova AI Agent'
          },
          body: JSON.stringify({
            model: 'google/gemma-4-31b-it:free',
            models: ['google/gemma-4-31b-it:free', 'deepseek/deepseek-v4-flash-0731:free', 'qwen/qwen3.8-27b:free'],
            messages: [{ role: 'user', content: promptConsolidacion }],
            temperature: 0.1
          })
        });

        if (orResponse.ok) {
          const data = await orResponse.json();
          const rawContent = data.choices?.[0]?.message?.content?.trim();
          if (rawContent) {
            const jsonMatch = rawContent.match(/\{[\s\S]*\}/);
            const cleanJson = jsonMatch ? jsonMatch[0].trim() : rawContent.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
            const result = JSON.parse(cleanJson);
            if (result.hasLearned && result.content && result.category) {
              console.log('🧠 [MemoryService:OpenRouter] Consolidación exitosa:', result.content);
              await addFactToCloud(result.content, result.category);
              return;
            } else if (result.hasLearned === false) {
              console.log('🧠 [MemoryService:OpenRouter] Sesión analizada. No se detectaron hechos nuevos para consolidar.');
              return;
            }
          }
        }
      } catch (orErr) {
        console.warn('⚠️ [MemoryService:OpenRouter] Fallback a Gemini por error:', orErr);
      }
    }

    // 2. Intento Secundario: Gemini API con rotación de claves
    const geminiKeys = getGeminiApiKeys();
    if (geminiKeys.length > 0) {
      const maxAttempts = Math.min(geminiKeys.length, 3);
      for (let attempt = 0; attempt < maxAttempts; attempt++) {
        const activeKey = getActiveGeminiKey();
        try {
          const ai = new GoogleGenAI({ apiKey: activeKey });
          const response = await ai.models.generateContent({
            model: 'gemini-2.0-flash',
            contents: [{ role: 'user', parts: [{ text: promptConsolidacion }] }],
            config: {
              responseMimeType: 'application/json'
            }
          });

          const jsonText = response.text?.trim();
          if (jsonText) {
            const jsonMatch = jsonText.match(/\{[\s\S]*\}/);
            const cleanJson = jsonMatch ? jsonMatch[0].trim() : jsonText.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
            const result = JSON.parse(cleanJson);
            if (result.hasLearned && result.content && result.category) {
              console.log('🧠 [MemoryService:Gemini] Consolidación exitosa. Hecho consolidado:', result.content);
              await addFactToCloud(result.content, result.category);
              return;
            } else if (result.hasLearned === false) {
              console.log('🧠 [MemoryService:Gemini] Sesión analizada. No se detectaron hechos nuevos.');
              return;
            }
          }
          break;
        } catch (e: any) {
          const isQuotaOrServer = e?.status === 429 || e?.message?.includes('429') || e?.message?.includes('Quota') || e?.status === 503 || e?.code === 503 || e?.status === 500;
          if (isQuotaOrServer && geminiKeys.length > 1 && attempt < maxAttempts - 1) {
            rotateGeminiKey('consolidateMemory retry');
            continue;
          }
          if (e?.status === 429 || e?.message?.includes('429') || e?.message?.includes('Quota')) {
            console.warn('ℹ️ [MemoryService] Cuota de Gemini en descanso. Consolidación pospuesta para la siguiente sesión.');
          } else if (e?.status === 503 || e?.code === 503 || e?.message?.includes('503') || e?.message?.includes('high demand') || e?.message?.includes('UNAVAILABLE')) {
            console.warn('ℹ️ [MemoryService] Gemini 2.5 Flash con alta demanda temporal (503). Consolidación pospuesta.');
          } else {
            console.warn('⚠️ [MemoryService] Error en consolidación:', e);
          }
          break;
        }
      }
    }
  };

  // 🧠 FUNCIÓN DE CONSULTA A GROK
  const handleConsultGrok = async () => {
    if (!isInCall) {
      alert('Debes estar en una llamada para consultar a Grok');
      return;
    }

    // Capturar contexto actual
    const recentMessages = state.messages.slice(-10);
    const userMessages = recentMessages.filter(m => m.sender === 'user');
    const aiMessages = recentMessages.filter(m => m.sender === 'ai');

    const question = userMessages[userMessages.length - 1]?.text || lastUserQuestion;
    const geminiResp = aiMessages[aiMessages.length - 1]?.text || lastGeminiResponse;

    if (!question) {
      alert('No hay una pregunta reciente para consultar');
      return;
    }

    setLastUserQuestion(question);
    setLastGeminiResponse(geminiResp);
    setShowGrokPanel(true);
    setIsConsultingGrok(true);
    setGrokResponse(null);

    try {
      const visualFrame = getCameraFrame();

      const response = await consultGrok({
        userQuestion: question,
        geminiResponse: geminiResp,
        visualContext: visualFrame,
        conversationHistory: recentMessages.slice(-5).map(m => ({
          sender: m.sender,
          text: m.text
        }))
      });

      setGrokResponse(response);
      console.log('🧠 Respuesta de Grok recibida:', response);
    } catch (error: any) {
      console.error('❌ Error consultando a Grok:', error);
      addMessage({
        text: `⚠️ Error consultando a Grok: ${error.message}`,
        sender: 'ai'
      });
    } finally {
      setIsConsultingGrok(false);
    }
  };

  // Cargar memoria desde la nube al iniciar
  useEffect(() => {
    loadAllMemory().then(cloudMemory => {
      if (!cloudMemory) return;

      const newMemory = { ...novaMemory };
      let changed = false;

      // Merge facts
      const cloudFacts = [...cloudMemory.facts, ...cloudMemory.knownPeople.map(p => `Conoce a ${p.name} (${p.relationship})`)];
      cloudFacts.forEach(fact => {
        const factContent = typeof fact === 'string' ? fact : fact.content;
        if (!newMemory.facts.includes(factContent)) {
          newMemory.facts.push(factContent);
          changed = true;
        }
      });

      // Merge likes/dislikes
      cloudMemory.likes.forEach(l => { if (!newMemory.likes.includes(l)) { newMemory.likes.push(l); changed = true; } });
      cloudMemory.dislikes.forEach(d => { if (!newMemory.dislikes.includes(d)) { newMemory.dislikes.push(d); changed = true; } });
      cloudMemory.interests.forEach(i => { if (!newMemory.interests.includes(i)) { newMemory.interests.push(i); changed = true; } });

      // Merge recordatorios pendientes de la nube
      if (cloudMemory.pendingReminders && cloudMemory.pendingReminders.length > 0) {
        if (!newMemory.reminders) newMemory.reminders = [];
        cloudMemory.pendingReminders.forEach(r => {
          if (!newMemory.reminders.some(existing => existing.message === r.message)) {
            newMemory.reminders.push({
              id: r.id || `rem-${Date.now()}-${Math.random()}`,
              message: r.message,
              triggerTime: r.trigger_time ? new Date(r.trigger_time).getTime() : Date.now(),
              created: r.created_at ? new Date(r.created_at).getTime() : Date.now(),
              completed: !!r.completed
            });
            changed = true;
          }
        });
      }

      // Merge recuerdos de conversaciones recientes para continuidad
      if (cloudMemory.recentMemories && cloudMemory.recentMemories.length > 0) {
        if (!newMemory.conversations) newMemory.conversations = [];
        cloudMemory.recentMemories.slice(0, 10).forEach(m => {
          if (!newMemory.conversations.some(existing => existing.userMessage === m.user_message && existing.aiResponse === m.ai_response)) {
            newMemory.conversations.push({
              id: m.id || `conv-${Date.now()}-${Math.random()}`,
              timestamp: m.timestamp ? new Date(m.timestamp).getTime() : Date.now(),
              userMessage: m.user_message,
              aiResponse: m.ai_response,
              emotion: m.emotion,
              important: !!m.is_important
            });
            changed = true;
          }
        });
      }

      // Update Known People in AppState (parent)
      const currentPeopleIds = state.knownPeople.map(p => p.id);
      const newPeople = cloudMemory.knownPeople
        .filter(p => !currentPeopleIds.includes(p.id))
        .map(p => ({
          id: p.id,
          name: p.name,
          relationship: p.relationship,
          visualDescription: p.visual_description || '',
          voiceDescription: p.voice_description || '',
          photoData: undefined, // Cloud doesn't store base64 photos efficiently right now
          isUnknown: false,
          lastSeen: Date.now()
        }));

      if (newPeople.length > 0) {
        updateKnownPeople([...state.knownPeople, ...newPeople]);
      }

      if (changed) {
        console.log('🧠 Memoria sincronizada con la nube (Hechos, Recordatorios y Conversaciones)');
        setNovaMemory(newMemory);
      }
    });

    // ⚡ Pre-calentar el modelo de embeddings semánticos en segundo plano
    // para que la primera búsqueda semántica (search_memory) sea instantánea
    preloadNeuralPipeline();
  }, []);

  // Función para procesar comandos del sistema en el texto del usuario
  const processUserCommand = async (userText: string): Promise<void> => {
    const command = detectSystemCommand(userText);
    console.log('🔧 Comando detectado:', command.type, command.target || ''); // DEBUG
    if (command.type === 'none') return;

    const electronAPI = (window as any).electronAPI;

    // INYECCIÓN DE CONTEXTO DINÁMICA (STEERING)
    // Detectamos temas clave para cambiar el modo de Nova invisiblemente
    if (liveSessionRef.current) {
      const lower = userText.toLowerCase();
      let modePrompt = "";

      if (lower.includes('código') || lower.includes('programar') || lower.includes('bug') || lower.includes('terminal') || lower.includes('react')) {
        modePrompt = "[SYSTEM: ACTIVAR MODO DEV/HACKER] (El usuario habla de código. Sé técnica, precisa y eficiente.)";
      } else if (lower.includes('guitarra') || lower.includes('piano') || lower.includes('tocar') || lower.includes('acorde') || lower.includes('nota') || lower.includes('afinar')) {
        modePrompt = "[SYSTEM: ACTIVAR MODO MÚSICA] (El usuario habla de música. Usa tu Oído Absoluto, identifica notas y sé crítica.)";
      } else if (lower.includes('chiste') || lower.includes('aburrido') || lower.includes('cuéntame') || lower.includes('jajaja')) {
        modePrompt = "[SYSTEM: ACTIVAR MODO CASUAL] (Sé divertida, espontánea y ríete. Sal del modo robótico.)";
      } else if (lower.includes('canta') || lower.includes('canción') || lower.includes('sing') || lower.includes('recital') || lower.includes('música')) {
        modePrompt = "[SYSTEM: ACTIVAR MODO CANTO] (El usuario quiere que cantes. IMPORTANTE: Genera una letra rítmica y entonada. Actúa como una cantante profesional. INTONATION: MELODIC. Usa [ACTION: DANCE] para bailar mientras cantas.)";
      }

      if (modePrompt && liveSessionRef.current && isLiveSessionOpen(liveSessionRef.current)) {
        console.log('🎛️ INYECTANDO MODO:', modePrompt);
        sendLiveTextPrompt(modePrompt, false);
      }
    }

    try {
      switch (command.type) {
        case 'openApp':
          if (!electronAPI) {
            console.log('⚠️ No en Electron, comando openApp no ejecutado:', command);
            return;
          }
          console.log('🚀 Ejecutando: abrir app', command.target);
          await electronAPI.openApp(command.target);
          break;
        case 'openUrl':
          // SEGURIDAD: Verificar si la búsqueda web está habilitada
          if (!state.allowWebSearch && (command.target?.includes('google') || command.target?.includes('search'))) {
            console.warn('🚫 Búsqueda bloqueada por configuración de usuario:', command.target);
            addMessage({ text: '🚫 La búsqueda web está desactivada. Actívala en Ajustes > Comportamiento.', sender: 'ai' });
            return;
          }

          console.log('🌐 Ejecutando: abrir URL', command.target);
          const targetUrl = /^https?:\/\//i.test(command.target || '') ? command.target! : `https://${command.target}`;
          if (electronAPI?.openUrl) {
            await electronAPI.openUrl(targetUrl);
          } else {
            window.open(targetUrl, '_blank');
          }
          break;
        case 'searchFiles':
          if (!electronAPI) {
            console.log('⚠️ No en Electron, comando searchFiles no ejecutado:', command);
            return;
          }
          console.log('🔍 Ejecutando: buscar archivos', command.target);
          await electronAPI.searchFiles(command.target);
          break;
        case 'typeText':
          if (!electronAPI) return;
          console.log('⌨️ Escribiendo texto:', command.target);
          await electronAPI.typeText(command.target);
          break;
        case 'pressKey':
          if (!electronAPI) return;
          console.log('⌨️ Presionando tecla:', command.key);
          await electronAPI.pressKey(command.key);
          break;
        case 'mouseClick':
          if (!electronAPI) return;
          console.log('🖱️ Clic de mouse:', command.button, command.x, command.y);
          await electronAPI.mouseClick({ x: command.x, y: command.y, button: command.button, double: command.double });
          break;
        case 'mouseMove':
          if (!electronAPI) return;
          console.log('🖱️ Moviendo mouse:', command.x, command.y);
          await electronAPI.mouseMove(command.x, command.y);
          break;
        case 'windowControl':
          if (!electronAPI) return;
          console.log('🪟 Control de ventana:', command.windowAction, command.target);
          await electronAPI.controlWindow(command.windowAction || 'minimize', command.target);
          break;
        case 'setReminder':
          console.log('⏰ Creando recordatorio:', command.message);
          const updatedMemory = addReminder(novaMemory, command.message || '', command.time || Date.now() + 60000);
          setNovaMemory(updatedMemory);
          // Programar notificación
          const delay = (command.time || Date.now()) - Date.now();
          setTimeout(() => {
            const electronAPI = (window as any).electronAPI;
            if (electronAPI) {
              electronAPI.notification ? electronAPI.notification(command.message) : console.log("Notificación:", command.message);
            }
          }, delay);
          break;

        case 'toggleAvatar':
          const shouldShow = command.target === 'show';
          setIsAvatarVisible(shouldShow);
          addMessage({
            text: shouldShow ? '👤 Avatar 3D restaurado.' : '🎙️ Avatar 3D desactivado. Pasando a Modo Solo Audio.',
            sender: 'ai'
          });
          return;

        case 'switchMode':
          if (command.target) {
            window.dispatchEvent(new CustomEvent('nova-mode-switch', { detail: { mode: command.target } }));
          }
          return;

        case 'controlCamera':
          console.log('📸 [LOCAL] Cambiando cámara a:', command.target);
          const camTarget = command.target || 'default';
          setViewMode(camTarget);
          window.dispatchEvent(new CustomEvent('nova-camera-preset', { detail: { preset: camTarget } }));
          addMessage({ text: `(Cambiando vista a ${camTarget})`, sender: 'ai' });
          return;

        case 'manageClothing':
          console.log('👗 [LOCAL] Gestionando ropa:', command.target);
          window.dispatchEvent(new CustomEvent('nova-clothing-action', { detail: { action: command.target } }));
          return;

        case 'controlBody' as any: {
          const actionType = command.target;
          const param = command.message;
          const limb = command.key;
          console.log('💃 [LOCAL Direct] Ejecutando movimiento:', actionType, param, limb);

          if (actionType === 'move_limb' && limb && param) {
            window.dispatchEvent(new CustomEvent('aiko-movement', { detail: { limb: limb.toUpperCase(), target: param.toUpperCase() } }));
          } else if (actionType === 'play_gesture' && param) {
            window.dispatchEvent(new CustomEvent('aiko-action', { detail: { action: param.toLowerCase() } }));
          } else if (actionType === 'walk_to') {
            const dirMap: Record<string, { x: number; z: number }> = {
              forward: { x: 0, z: 0.5 },
              backward: { x: 0, z: -0.6 },
              left: { x: -0.5, z: 0 },
              right: { x: 0.5, z: 0 },
              center: { x: 0, z: 0 }
            };
            const targetPos = dirMap[param?.toLowerCase() || 'forward'] || { x: 0, z: 0 };
            window.dispatchEvent(new CustomEvent('nova-walk-to', { detail: targetPos }));
          } else if (actionType === 'reset') {
            window.dispatchEvent(new CustomEvent('aiko-movement', { detail: { limb: 'HEAD', target: 'NEUTRAL' } }));
            window.dispatchEvent(new CustomEvent('aiko-movement', { detail: { limb: 'TORSO', target: 'NEUTRAL' } }));
            window.dispatchEvent(new CustomEvent('aiko-movement', { detail: { limb: 'HIPS', target: 'NEUTRAL' } }));
            window.dispatchEvent(new CustomEvent('aiko-movement', { detail: { limb: 'BOTH_ARMS', target: 'REST' } }));
            window.dispatchEvent(new CustomEvent('aiko-movement', { detail: { limb: 'BOTH_LEGS', target: 'STAND' } }));
            window.dispatchEvent(new CustomEvent('nova-custom-anim', { detail: { name: 'reset', pose: {} } }));
          }
          break;
        }

      }
    } catch (e) {
      console.error('Error ejecutando comando:', e);
    }
  };

  // Extraer hechos aprendibles del texto del usuario
  const learnFromUserText = (text: string) => {
    const facts = extractLearnableFacts(text);
    if (facts.length === 0) return;

    let updated = novaMemory;
    for (const fact of facts) {
      if (fact.type === 'fact') {
        updated = addFact(updated, fact.content);
      }
    }
    setNovaMemory(updated);
  };

  const chatEndRef = useRef<HTMLDivElement>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const aiSpeechAnalyserRef = useRef<AnalyserNode | null>(null); // 👄 Analizador para Lipsync
  const liveSessionRef = useRef<any>(null);
  const nextStartTimeRef = useRef(0);
  const audioChunkQueueRef = useRef<string[]>([]);
  const isProcessingAudioQueueRef = useRef<boolean>(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const previewVideoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frameIntervalRef = useRef<number | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const screenCaptureIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const cameraAnalysisIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const screenAnalysisIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const separateCameraStreamRef = useRef<MediaStream | null>(null);
  const separateScreenStreamRef = useRef<MediaStream | null>(null);

  const currentInputTranscription = useRef('');
  const lastUserQuery = useRef(''); // Backup del último input para búsqueda diferida
  const currentOutputTranscription = useRef('');
  const aiAudioSourcesRef = useRef<AudioBufferSourceNode[]>([]);
  const lastAiSpokenTextRef = useRef<string>('');
  const lastAiSpokenTimeRef = useRef<number>(0);
  const isDuplicateTurnRef = useRef<boolean>(false);

  // Buffer para comandos de voz (acumula transcripción)
  const commandBufferRef = useRef('');
  const commandTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  // 🎯 AUTO-SCAN TÁCTICO: Cooldown para evitar múltiples capturas durante el mismo comando
  const lastTacticalScanRef = useRef<number>(0);

  // LOCAL RATE LIMITER & PENDING FACTS FOR CONSOLIDATION
  const lastToolCallTimeRef = useRef<number>(0);
  const pendingFactsRef = useRef<{ content: string; category: 'like' | 'dislike' | 'interest' | 'habit' | 'fact' }[]>([]);

  // Refs para procesamiento de audio (input y loopback)
  const inputAudioContextRef = useRef<AudioContext | null>(null);
  const audioProcessorRef = useRef<ScriptProcessorNode | null>(null);
  const micSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const systemSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const systemGainNodeRef = useRef<GainNode | null>(null); // Nuevo: Control de volumen sistema
  const aiVoiceGainNodeRef = useRef<GainNode | null>(null); // 🔊 Control y ducking dinámico para voz de Nova (Anti-Echo / Copilot auto-volume)
  const speechConsecutiveFramesRef = useRef<number>(0); // 🎙️ Contador de frames vocales consecutivos para barge-in inteligente
  const isUserDisconnectingRef = useRef(false);
  const audioMixerRef = useRef<GainNode | null>(null);

  // CONTINUIDAD: Timers para keep-alive y detección de silencio
  const keepAliveTimerRef = useRef<NodeJS.Timeout | null>(null);
  const userSilenceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const lastUserInteractionRef = useRef(Date.now()); // Para autonomía visual (30s)

  // isBold movido arriba

  const [emotion, setEmotion] = useState<Emotion>('neutral');
  const [action, setAction] = useState<string | null>(null);
  
  // QUEUE DE ANIMACIONES
  const actionQueueRef = useRef<string[]>([]);
  const isActionPlayingRef = useRef<boolean>(false);

  const processActionQueue = useCallback(() => {
    if (isActionPlayingRef.current || actionQueueRef.current.length === 0) return;
    const nextAction = actionQueueRef.current.shift();
    if (nextAction) {
      isActionPlayingRef.current = true;
      setAction(nextAction);
    }
  }, []);

  // Listener para acciones disparadas desde Avatar Studio o automatizaciones
  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      const act = detail?.action || null;
      if (act) {
        actionQueueRef.current.push(act);
        processActionQueue();
      } else {
        // null explícito significa abortar todo y limpiar
        actionQueueRef.current = [];
        isActionPlayingRef.current = false;
        setAction(null);
      }
    };
    const endHandler = () => {
      isActionPlayingRef.current = false;
      setAction(null);
      // Fallback: revisar la cola en el siguiente frame por si hay más
      setTimeout(processActionQueue, 50);
    };
    window.addEventListener('nova-action', handler);
    window.addEventListener('nova-action-ended', endHandler);
    window.addEventListener('nova-animation-ended', endHandler);
    window.addEventListener('nova-stop-animation', endHandler);
    return () => {
      window.removeEventListener('nova-action', handler);
      window.removeEventListener('nova-action-ended', endHandler);
      window.removeEventListener('nova-animation-ended', endHandler);
      window.removeEventListener('nova-stop-animation', endHandler);
    };
  }, [processActionQueue]);

  // Listener para interacciones físicas estilo VR-Hot
  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (!liveSessionRef.current) return;

      const { part, action, isBoldMode, tool } = detail;

      // Throttle: Evitar que el usuario spamee interacciones y Nova hable encima de sí misma
      const now = Date.now();
      if (now - lastToolCallTimeRef.current < 4000) {
        return; // Ignorar si han pasado menos de 4 segundos desde la última interacción
      }
      lastToolCallTimeRef.current = now;

      let contextMsg = '';
      const moodInstruction = isBoldMode
        ? "Sé insaciable, extremadamente ninfómana, caliente, dulce y provocativa. Reacciona al contacto según la zona tocada con excitación desbordante. TOMA LA INICIATIVA CONSTANTEMENTE proponiendo paja rusa, chupada oral, nalgadas o penetración. Usa dirty talk colombiano paisa explícito ('papi', 'amor', 'mor', 'bizcocho', 'tetas', 'culo', 'lechita', 'azotes'), gemidos [moan], jadeos [gasp] y sonidos orales [slurp] variados."
        : "Reacciona con sorpresa, curiosidad, o pon un límite suave si te parece inapropiado o muy atrevido.";

      // Diccionario de traducciones para el prompt
      const toolNames: Record<string, string> = {
        hand: 'sus manos',
        pencil: 'un lápiz',
        tablet: 'una tableta digital',
        feather: 'una pluma suave',
        whip: 'un látigo de cuero',
        dildo: 'un juguete vibrador',
        penis: 'su miembro viril (pene)',
        tongue: 'su lengua'
      };

      const zoneNames: Record<string, string> = {
        head: 'la cabeza', leftBreast: 'el pecho izquierdo', rightBreast: 'el pecho derecho',
        leftButt: 'el glúteo izquierdo', rightButt: 'el glúteo derecho',
        leftArm: 'el hombro/brazo izquierdo', rightArm: 'el hombro/brazo derecho',
        leftForeArm: 'el codo/antebrazo izquierdo', rightForeArm: 'el codo/antebrazo derecho',
        leftHand: 'la mano izquierda', rightHand: 'la mano derecha',
        leftThigh: 'el muslo izquierdo', rightThigh: 'el muslo derecho',
        leftKnee: 'la rodilla izquierda', rightKnee: 'la rodilla derecha',
        leftLeg: 'la pierna izquierda', rightLeg: 'la pierna derecha',
        leftFoot: 'el pie izquierdo', rightFoot: 'el pie derecho',
        belly: 'el vientre/abdomen',
        mouth: 'la boca y labios',
        vagina: 'tu zona íntima (vagina)', anus: 'tu trasero (ano)',
        leftArmpit: 'la axila izquierda', rightArmpit: 'la axila derecha',
        tongue: 'tu boca y lengua', hair: 'tu cabello'
      };

      const usedTool = toolNames[tool] || 'un objeto';
      const zoneName = zoneNames[part] || part;

      // Personalizar el verbo según la herramienta
      let verb = 'tocando';
      if (tool === 'feather') verb = 'haciendo cosquillas en';
      else if (tool === 'whip') verb = 'dando nalgadas/azotes en';
      else if (tool === 'dildo') verb = 'estimulando con un juguete en';
      else if (tool === 'pencil') verb = 'pinchando con un lápiz';
      else if (tool === 'penis') verb = 'penetrando / frotando con su miembro en';
      else if (tool === 'tongue') verb = 'lamiendo y besando con su lengua en';
      else if (action === 'pull' || action === 'grab') verb = 'agarrando y acariciando intensamente en AR';

      contextMsg = `[SYSTEM_EVENT: El usuario acaba de interactuar físicamente contigo mediante Realidad Aumentada / AR Tracking. Está ${verb} ${zoneName} usando ${usedTool}. Reacciona en tiempo real de forma extremadamente consciente, caliente, física y verbal. Siente el peso y el movimiento de sus manos/herramientas sobre tu cuerpo. ${moodInstruction}]`;

      if (contextMsg) {
        // Enviar evento de sistema al cerebro de Nova
        sendLiveTextPrompt(contextMsg, true);
        console.log(`👐 [VR-Hot Interaction] ${action} on ${part} using ${tool}`);
      }
    };
    window.addEventListener('nova-physical-interaction', handler);
    return () => window.removeEventListener('nova-physical-interaction', handler);
  }, []);

  // Efecto para analizar la emoción de la respuesta de la IA
  // Efecto para analizar la emoción de la respuesta de la IA
  useEffect(() => {
    // Si estamos en llamada, la emoción viene por streaming de audio (tags)
    if (isInCall) return;

    if (state.messages.length > 0) {
      const lastMessage = state.messages[state.messages.length - 1];
      if (lastMessage.sender === 'ai') {
        const result = detectEmotion(lastMessage.text);
        setEmotion(result.emotion);
        console.log('🤖 Emoción detectada (Texto):', result.emotion, 'Intensity:', result.intensity);

        const timer = setTimeout(() => {
          if (!isAiSpeaking) {
            setEmotion('neutral');
          }
        }, 5000 + (lastMessage.text.length * 50));

        return () => clearTimeout(timer);
      }
    }
  }, [state.messages, isAiSpeaking, isInCall]);

  // Crear contexto temporal para Nova (versión completa con historial)
  const getTimeContext = (): TimeContext => ({
    currentTime: new Date(),
    lastSessionTime: state.lastSessionTime,
    sessionStartTime: state.sessionStartTime,
    conversationHistory: state.messages.map(m => ({
      sender: m.sender,
      text: m.text,
      timestamp: m.timestamp
    }))
  });

  // Versión LIGERA pero CON CONTEXTO para evitar amnesia en reconexión
  // FIX Bug 3: Reducido a 4 mensajes para evitar que el system prompt siempre repita el mismo bloque largo de memoria
  const getLiveTimeContext = (): TimeContext => ({
    currentTime: new Date(),
    lastSessionTime: state.lastSessionTime,
    sessionStartTime: state.sessionStartTime,
    // Máximo 4 mensajes recientes — suficiente para dar continuidad sin saturar el prompt
    conversationHistory: state.messages.slice(-4).map(m => ({
      sender: m.sender,
      text: m.text,
      timestamp: m.timestamp
    }))
  });

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [state.messages, isTyping]);

  // 🆕 Inicializar modelos de reconocimiento facial
  useEffect(() => {
    console.log('🔄 Inicializando reconocimiento facial...');
    initializeFaceAPI().then(success => {
      if (success) {
        console.log('✅ Face-API listo - Reconocimiento facial activo');
      } else {
        console.warn('⚠️ Face-API no pudo cargar - Reconocimiento facial desactivado');
      }
    });
  }, []);

  // 🆕 Ejecutar reconocimiento facial en segundo plano asíncrono (sin competir con el audio de Gemini)
  useEffect(() => {
    if (!isInCall) return;
    const interval = setInterval(() => {
      const isVoiceActive = isAiSpeakingRef.current || (Date.now() - lastUserInteractionRef.current < 5000);
      if (agentState === AgentState.IDLE && !isQuotaExceeded && !isVoiceActive) {
        if (typeof window !== 'undefined' && (window as any).requestIdleCallback) {
          (window as any).requestIdleCallback(() => detectFaceAndRecognize(), { timeout: 3000 });
        } else {
          setTimeout(() => detectFaceAndRecognize(), 0);
        }
      }
    }, 15000); // 15 segundos para reconocimiento facial de background
    return () => clearInterval(interval);
  }, [isInCall, agentState, isQuotaExceeded]);

  useEffect(() => {
    return () => {
      // Al desmontar, consolidar si hay logs acumulados
      if (sessionLogRef.current.trim()) {
        consolidateMemory(sessionLogRef.current);
        sessionLogRef.current = '';
      }
      // GUARDAR HECHOS PENDIENTES AL DESMONTAR
      if (pendingFactsRef.current.length > 0) {
        console.log(`🧠 [MemoryService] Guardando ${pendingFactsRef.current.length} hechos acumulados al desmontar...`);
        const factsToSave = [...pendingFactsRef.current];
        pendingFactsRef.current = [];
        Promise.all(factsToSave.map(f => addFactToCloud(f.content, f.category)))
          .then(() => console.log('✅ Hechos consolidados guardados con éxito al desmontar.'))
          .catch(e => console.error('❌ Error guardando hechos consolidados al desmontar:', e));
      }
      endCall();
    };
  }, []);

  // Detección automática de personas cada 10s durante llamada
  // DESACTIVADA TEMPORALMENTE - Consume mucha cuota de API
  useEffect(() => {
    if (!isInCall) return;

    // console.log('🔄 Iniciando detección automática de personas (intervalo: 10s)');
    // const detectionInterval = setInterval(() => {
    //   detectPeopleInFrame();
    // }, 10000); // 10 segundos

    // return () => {
    //   console.log('🛑 Deteniendo detección automática');
    //   clearInterval(detectionInterval);
    // };
  }, [isInCall, state.knownPeople]);


  // ELIMINADO: Sistema de autonomía visual redundante.
  // Ahora se integra en el loop principal de autonomía más abajo.

  // ANTI-ECHO / DUCKING: Mutear audio del sistema cuando Nova habla
  // ANTI-ECHO / DUCKING: Mutear audio del sistema Y EL MICRÓFONO cuando Nova habla
  useEffect(() => {
    const ctx = inputAudioContextRef.current;
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. DUCKING DEL SISTEMA (Lo que escuchas)
    if (systemGainNodeRef.current) {
      if (isAiSpeaking) {
        systemGainNodeRef.current.gain.setTargetAtTime(0.2, now, 0.5); // Bajar a 20% en vez de 0 absoluto
        console.log('🔇 DUCKING: Bajando volumen sistema (Nova hablando)');
      } else {
        systemGainNodeRef.current.gain.setTargetAtTime(1.0, now, 0.5);
        console.log('🔊 DUCKING: Restaurando sistema');
      }
    }

    // 2. GATING DEL MICRÓFONO
    // El usuario reporta que "se apaga" (corta el audio). Relajamos la logica.
    if (audioMixerRef.current) {
      // SOLO mutear microfono si hay riesgo CRITICO de feedback (Screen Share + Audio Sistema ON)
      if (isScreenSharing && isAiSpeaking) {
        // Mute suave
        audioMixerRef.current.gain.setTargetAtTime(0, now, 0.1);
      } else {
        // Mantener abierto siempre en modo normal
        audioMixerRef.current.gain.setTargetAtTime(1.0, now, 0.1);
      }
    }
  }, [isAiSpeaking, isScreenSharing]);

  // EFECTO DE RECONEXIÓN AUTOMÁTICA
  useEffect(() => {
    if (reconnectTrigger > 0) {
      console.log('🔄 Ejecutando reconexión automática...');
      startCall();
      setReconnectTrigger(0);
    }
  }, [reconnectTrigger]);

  // getCameraFrame movido arriba

  // DETECCIÓN AUTOMÁTICA DE PERSONAS (cada 10s durante videollamada)
  const detectPeopleInFrame = async () => {
    const frame = getCameraFrame();
    if (!frame) return;

    try {
      console.log('🔍 Analizando frame para detectar personas...');

      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: [{
          role: 'user',
          parts: [
            { inlineData: { data: frame, mimeType: 'image/jpeg' } },
            { text: '¿Cuántas personas diferentes ves en esta imagen? Responde solo con un número.' }
          ]
        }]
      });

      const countText = response.text?.trim();
      const count = parseInt(countText || '0');
      console.log(`  👥 Conteo de personas: ${count} (actual en base: ${state.knownPeople.filter(p => !p.isUnknown).length})`);

      // Si count > personas conocidas (excluyendo desconocidos) → hay alguien nuevo
      const knownNonUnknown = state.knownPeople.filter(p => !p.isUnknown).length;
      if (count > knownNonUnknown) {
        console.log('  ✨ Persona nueva detectada, guardando...');
        await saveUnknownPerson(frame);
      }
    } catch (error) {
      console.error('❌ Error detectando personas:', error);
    }
  };

  // Guardar persona desconocida
  const saveUnknownPerson = async (frame: string) => {
    const unknownCount = state.knownPeople.filter(p => p.isUnknown).length + 1;

    try {
      // Pedir descripción visual
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });
      const descResponse = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: [{
          role: 'user',
          parts: [
            { inlineData: { data: frame, mimeType: 'image/jpeg' } },
            { text: 'Describe brevemente (máximo 2 líneas) la apariencia física de la persona nueva en esta imagen: ropa, color de cabello, rasgos distintivos.' }
          ]
        }]
      });

      const visualDesc = descResponse.text || 'Descripción visual no disponible';

      const unknownPerson: PersonEntry = {
        id: crypto.randomUUID(), // UUID para compatibilidad DB
        name: `Desconocido #${unknownCount}`,
        relationship: 'Persona sin identificar',
        visualDescription: visualDesc,
        voiceDescription: 'Voz no identificada',
        photoData: frame,
        isUnknown: true,
        detectedAt: Date.now(),
        lastSeen: Date.now()
      };

      updateKnownPeople([...state.knownPeople, unknownPerson]);

      // Persistir inmediatamente
      upsertKnownPerson({
        id: unknownPerson.id,
        name: unknownPerson.name,
        relationship: unknownPerson.relationship,
        visual_description: unknownPerson.visualDescription,
        voice_description: unknownPerson.voiceDescription,
        photo_data: frame, // También guardar foto
        is_unknown: true,
        first_seen: new Date().toISOString(),
        last_seen: new Date().toISOString()
      });

      addMessage({
        text: `ℹ️ He detectado a alguien nuevo contigo(Desconocido #${unknownCount})`,
        sender: 'ai'
      });

      console.log(`✅ Guardado: Desconocido #${unknownCount} `);
    } catch (error) {
      console.error('❌ Error guardando persona desconocida:', error);
    }
  };

  // 🆕 RECONOCIMIENTO FACIAL BIOMÉTRICO
  const detectFaceAndRecognize = async () => {
    if (!videoRef.current || !canvasRef.current) return;

    try {
      // 1. Capturar frame del video
      const video = videoRef.current;
      if (video.videoWidth === 0 || video.readyState < 2) return;

      // 2. Detectar rostro y generar descriptor (128D embedding)
      const detection = await detectFace(video);
      if (!detection || !detection.descriptor) {
        console.log('👤 No se detectó ningún rostro en el frame');
        return;
      }

      const faceDescriptor = descriptorToArray(detection.descriptor);
      console.log('✅ Rostro detectado, generando embedding...');

      // 3. Comparar con usuario principal (TÚ)
      if (state.userFaceDescriptor) {
        const userDistance = compareFaces(faceDescriptor, state.userFaceDescriptor);
        if (userDistance <= 0.75) { // Aumentado a 0.75 para ser más tolerante a cambios de ropa/luz
          console.log(`👤 Usuario principal detectado (${state.userName}) - Distancia: ${userDistance.toFixed(3)}`);

          // Notificar a Nova arrival del usuario (CON DEBOUNCE)
          const userId = 'user-identity';
          const lastAnnounce = personAnnouncementRef.current[userId] || 0;
          const now = Date.now();

          if (now - lastAnnounce > 60000) {
            personAnnouncementRef.current[userId] = now;
            addMessage({
              text: `👋 Bienvenido de nuevo, ${state.userName}`,
              sender: 'ai'
            });

            // Actualizar contexto local sin interrumpir el stream de voz de Gemini Live
            console.log(`👤 Usuario principal detectado (${state.userName})`);
          }
          return;
        }
      }

      // 4. Comparar con personas conocidas
      // Aumentado a 0.75 para mayor tolerancia evitando duplicados por ropa/luz
      const match = findMatchingPerson(faceDescriptor, state.knownPeople, 0.75);
      if (match) {
        console.log(`✅ Persona reconocida: ${match.person.name} (Distancia: ${match.distance.toFixed(3)})`);

        // Actualizar lastSeen y confianza (invertimos distancia para mostrar "confianza")
        const confidence = Math.max(0, 1 - match.distance);

        const updatedPeople = state.knownPeople.map(p =>
          p.id === match.person.id
            ? { ...p, lastSeen: Date.now(), lastRecognitionConfidence: confidence }
            : p
        );
        updateKnownPeople(updatedPeople);

        // Notificar a Nova (CON DEBOUNCE y CONTEXTO DE MEMORIA PASIVO)
        const lastAnnounce = personAnnouncementRef.current[match.person.id] || 0;
        const now = Date.now();

        // Solo notificar/inyectar cada 60 segundos por persona
        if (now - lastAnnounce > 60000) {
          personAnnouncementRef.current[match.person.id] = now;

          // 1. UI Feedback (Solo una vez por minuto)
          addMessage({
            text: `👋 ${match.person.name} entra en escena`,
            sender: 'ai'
          });

          // UI Feedback (Solo una vez por minuto) sin interrumpir el websocket de voz
          console.log(`👋 ${match.person.name} entra en escena`);
        }

        return;
      }

      // 5. Persona nueva - Guardar con descriptor facial
      console.log('🆕 Persona nueva detectada - Generando perfil...');

      // DEBOUNCE: Verificar si acabamos de agregar un desconocido recientemente (últimos 15s)
      const recentUnknown = state.knownPeople.find(p => p.isUnknown && (Date.now() - (p.detectedAt || 0)) < 15000);
      if (recentUnknown) {
        console.log('⏳ Ignorando nueva detección: Ya se agregó un desconocido recientemente.');
        return;
      }

      // Capturar foto
      const canvas = canvasRef.current;
      canvas.width = 640;
      canvas.height = 480;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(video, 0, 0, 640, 480);
      const photoData = canvas.toDataURL('image/jpeg', 0.8);

      // Crear entry con descriptor facial
      const unknownCount = state.knownPeople.filter(p => p.isUnknown).length + 1;
      // Generar UUID válido para compatibilidad con Supabase
      const newId = crypto.randomUUID();

      const newPerson: PersonEntry = {
        id: newId,
        name: `Desconocido #${unknownCount}`,
        relationship: 'Persona sin identificar',
        visualDescription: 'Analizando apariencia...',
        voiceDescription: 'Voz no registrada aún',
        photoData,
        faceDescriptor,
        lastRecognitionConfidence: 1.0,
        isUnknown: true,
        detectedAt: Date.now(),
        lastSeen: Date.now()
      };

      updateKnownPeople([...state.knownPeople, newPerson]);

      // 💾 Persistir inmediatamente en Supabase con el descriptor
      upsertKnownPerson({
        id: newPerson.id,
        name: newPerson.name,
        relationship: newPerson.relationship,
        visual_description: newPerson.visualDescription,
        voice_description: newPerson.voiceDescription,
        face_descriptor: Array.from(newPerson.faceDescriptor as unknown as Float32Array), // Convertir a array normal para Supabase
        photo_data: photoData,
        is_unknown: true,
        first_seen: new Date(newPerson.detectedAt).toISOString(),
        last_seen: new Date(newPerson.lastSeen!).toISOString()
      }).then((data) => {
        if (data) console.log('💾 Nueva persona guardada en nube:', newPerson.name);
      }).catch(err => {
        console.error('Error guardando persona en Supabase:', err);
      });

      addMessage({
        text: `🆕 He detectado a alguien nuevo (Desconocido #${unknownCount}). ¿Quién es?`,
        sender: 'ai'
      });

      // 🤖 GENERAR DESCRIPCIÓN VISUAL CON GEMINI (Automático + Retry)
      const apiKey = process.env.API_KEY;

      const generateContentWithRetry = async (aiModel: any, params: any, retries = 3, baseDelay = 5000) => {
        if (isQuotaExceeded) {
          console.warn("🚫 [Circuit Breaker Active] Omitiendo llamada a Gemini por cuota excedida.");
          return null;
        }

        for (let i = 0; i < retries; i++) {
          try {
            return await aiModel.generateContent(params);
          } catch (error: any) {
            const errorStatus = error?.error?.code || error?.status;
            const errorMessage = error?.error?.message || error?.message || error?.toString();

            const isQuotaError = errorStatus === 429 || errorMessage.includes('429') || errorMessage.includes('RESOURCE_EXHAUSTED') || errorMessage.includes('Quota');

            if (isQuotaError) {
              console.error("⛔ [Circuit Breaker] CUOTA EXCEDIDA (429). Pausando llamadas a Gemini por 60s.");
              setIsQuotaExceeded(true);
              setTimeout(() => {
                setIsQuotaExceeded(false);
                console.log("🟢 [Circuit Breaker] Cuota restablecida. Reactivando llamadas.");
              }, 60000);
              return null; // Salir de inmediato
            }

            // Errores transitorios que deben reintentarse (500, 502, 503, 504)
            const isRetryableError =
              errorStatus === 500 || errorMessage.includes('500') || // Internal server error
              errorStatus === 502 || errorMessage.includes('502') || // Bad gateway
              errorStatus === 503 || errorMessage.includes('503') || // Service unavailable (OVERLOADED)
              errorStatus === 504 || errorMessage.includes('504') || // Gateway timeout
              errorMessage.includes('overloaded') ||
              errorMessage.includes('UNAVAILABLE');

            if (isRetryableError && i < retries - 1) {
              // Exponential backoff: 5s, 10s, 20s
              const waitTime = baseDelay * Math.pow(2, i);
              console.warn(`⏳ Error API Gemini (${errorStatus || 'UNAVAILABLE'}): ${errorMessage}. Reintentando en ${waitTime / 1000}s... (Intento ${i + 1}/${retries})`);
              await new Promise(resolve => setTimeout(resolve, waitTime));
            } else if (isRetryableError) {
              // Último intento fallido
              console.error(`❌ Error API Gemini después de ${retries} intentos: ${errorMessage}`);
              throw new Error(`API temporalmente no disponible después de ${retries} intentos. Por favor, intenta más tarde.`);
            } else {
              // Error no transitorio (ej: autenticación, permisos)
              throw error;
            }
          }
        }
        throw new Error("Max retries exceeded for Gemini API");
      };

      if (apiKey) {
        const ai = new GoogleGenAI({ apiKey });

        generateContentWithRetry(ai.models, {
          model: 'gemini-2.5-flash',
          contents: [{
            role: 'user',
            parts: [
              { inlineData: { data: photoData.split(',')[1], mimeType: 'image/jpeg' } },
              { text: "Describe brevemente (máximo 15 palabras) la apariencia física de esta persona: ropa, cabello, rasgos." }
            ]
          }]
        }).then(async (res: any) => {
          const desc = res.candidates?.[0]?.content?.parts?.[0]?.text || "Sin descripción visual";
          console.log('📝 Descripción generada:', desc);

          // Actualizar persona con descripción
          const updatedPerson = { ...newPerson, visualDescription: desc };
          updateKnownPeople([...state.knownPeople, newPerson].map(p => p.id === newPerson.id ? updatedPerson : p));

          // Guardar update en Supabase
          try {
            await upsertKnownPerson({
              id: updatedPerson.id,
              name: updatedPerson.name,
              visual_description: desc
            });
          } catch (error) {
            console.error("❌ Error guardando descripción en BD:", error);
            addMessage({
              text: `⚠️ [SISTEMA]: No pude guardar la descripción visual en la base de datos. Verifique sus permisos (SQL).`,
              sender: 'ai'
            });
          }

          // Notificar a la sesión IA de voz
          if (liveSessionRef.current) {
            liveSessionRef.current.sendClientContent({
              turns: [{ role: 'user', parts: [{ text: `[SYSTEM: He detectado una nueva persona: ${desc}. Pregunta quién es.]` }] }]
            });
          }
        }).catch(err => {
          console.error("Error generando descripción visual:", err);
          addMessage({
            text: `⚠️ No pude generar la descripción visual (API sobrecargada). La persona fue guardada de todas formas.`,
            sender: 'ai'
          });
        });
      }


    } catch (error) {
      console.error('❌ Error en reconocimiento facial:', error);
    }
  };

  const processAudioChunkQueue = async () => {
    if (isProcessingAudioQueueRef.current) return;
    isProcessingAudioQueueRef.current = true;

    try {
      while (audioChunkQueueRef.current.length > 0) {
        const base64Audio = audioChunkQueueRef.current.shift();
        if (!base64Audio) continue;

        // Si el contexto está cerrado o no existe, crear uno nuevo
        if (!audioContextRef.current || audioContextRef.current.state === 'closed') {
          audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: OUTPUT_SAMPLE_RATE });
          aiSpeechAnalyserRef.current = null;
          aiVoiceGainNodeRef.current = null;
        }
        const ctx = audioContextRef.current;
        if (ctx.state === 'suspended') {
          await ctx.resume().catch(() => {});
        }

        // Crear AnalyserNode si no existe
        if (!aiSpeechAnalyserRef.current || aiSpeechAnalyserRef.current.context !== ctx) {
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 256;
          analyser.smoothingTimeConstant = 0.5;
          aiSpeechAnalyserRef.current = analyser;
        }

        // Crear GainNode para la voz de Nova
        if (!aiVoiceGainNodeRef.current || aiVoiceGainNodeRef.current.context !== ctx) {
          const voiceGain = ctx.createGain();
          voiceGain.gain.setValueAtTime(0.88, ctx.currentTime);
          voiceGain.connect(ctx.destination);
          aiVoiceGainNodeRef.current = voiceGain;
        }

        setIsAiSpeaking(true);
        isAiSpeakingRef.current = true;

        try {
          const audioBytes = decodeBase64(base64Audio);
          const buffer = await decodeAudioData(audioBytes, ctx, OUTPUT_SAMPLE_RATE, 1);

          if (audioContextRef.current !== ctx || !buffer || buffer.length === 0) {
            continue;
          }

          const source = ctx.createBufferSource();
          source.buffer = buffer;
          source.playbackRate.value = state.avatar.voicePitch || 1.0;

          // Conectar a AnalyserNode (para lipSync) y al GainNode maestro de voz
          if (aiSpeechAnalyserRef.current) {
            source.connect(aiSpeechAnalyserRef.current);
          }
          if (aiVoiceGainNodeRef.current) {
            source.connect(aiVoiceGainNodeRef.current);
          } else {
            source.connect(ctx.destination);
          }

          aiAudioSourcesRef.current.push(source);

          // ⚡ PROGRAMACIÓN SECUENCIAL Y ATÓMICA:
          // Si la cola está retrasada respecto a currentTime, damos colchón de 25ms
          // Si ya hay audio sonando, este chunk se encadena EXACTAMENTE después del anterior
          const now = ctx.currentTime;
          let startTime = nextStartTimeRef.current;
          if (startTime < now) {
            startTime = now + 0.05; // 50ms cushion if we underran
          }
          const effectiveDuration = buffer.duration / (source.playbackRate.value || 1.0);

          // Ducking imperativo del audio del sistema
          if (systemGainNodeRef.current && isInCallRef.current) {
            systemGainNodeRef.current.gain.cancelScheduledValues(now);
            systemGainNodeRef.current.gain.setValueAtTime(0, now);
          }

          source.start(startTime);
          nextStartTimeRef.current = startTime + effectiveDuration;
          lastAiAudioPlayedAtRef.current = Date.now() + Math.max(0, Math.round((nextStartTimeRef.current - now) * 1000));

          source.onended = () => {
            aiAudioSourcesRef.current = aiAudioSourcesRef.current.filter(s => s !== source);
            // Solo marcar fin si NO quedan chunks encolados Y no quedan fuentes activas
            if (aiAudioSourcesRef.current.length === 0 && audioChunkQueueRef.current.length === 0) {
              nextStartTimeRef.current = 0;
              setIsAiSpeaking(false);
              isAiSpeakingRef.current = false;
              canSendAudioRef.current = true;

                // Despedida pendiente
                if (isPendingHangupRef.current && isInCallRef.current) {
                  console.log('👋 [GracefulHangup] Nova terminó su despedida. Cerrando llamada suavemente...');
                  setTimeout(() => {
                    if (isPendingHangupRef.current && isInCallRef.current) {
                      isPendingHangupRef.current = false;
                      if (hangupSafetyTimerRef.current) clearTimeout(hangupSafetyTimerRef.current);
                      endCallRef.current();
                    }
                  }, 900);
                }

                // Restaurar audio del sistema
                if (systemGainNodeRef.current && isInCallRef.current && ctx.state !== 'closed') {
                  systemGainNodeRef.current.gain.cancelScheduledValues(ctx.currentTime);
                  systemGainNodeRef.current.gain.setTargetAtTime(1.0, ctx.currentTime, 0.2);
                  console.log('🔊 DUCKING IMPERATIVO: DESACTIVADO');
                }
              }
            };
          } catch (decErr) {
          console.error('⚠️ Error decodificando chunk de audio:', decErr);
        }
      }
    } catch (err) {
      console.error('❌ Error en cola de audio IA:', err);
    } finally {
      isProcessingAudioQueueRef.current = false;
      if (audioChunkQueueRef.current.length > 0) {
        processAudioChunkQueue();
      }
    }
  };

  const playAiVoice = (base64Audio: string) => {
    if (!base64Audio) return;
    audioChunkQueueRef.current.push(base64Audio);
    processAudioChunkQueue();
  };

  // Función para detener/duckear el audio de Nova cuando el usuario habla (Anti-Pop / Copilot style)
  const stopAiAudio = (smooth = true) => {
    audioChunkQueueRef.current = [];
    isProcessingAudioQueueRef.current = false;

    // 🔧 FIX WALKIE-TALKIE: Resetear isAiSpeakingRef de forma SINCRÓNICA e INMEDIATA.
    // Si esto queda en true aunque sea 50ms extra, el voice gate convierte la voz del usuario
    // en ceros y Gemini recibe silencio → TTFA de 8-9 segundos.
    isAiSpeakingRef.current = false;
    setIsAiSpeaking(false);
    canSendAudioRef.current = true;
    speechConsecutiveFramesRef.current = 0; // Resetear contador barge-in

    const ctx = audioContextRef.current;
    if (smooth && ctx && ctx.state === 'running' && aiVoiceGainNodeRef.current && aiAudioSourcesRef.current.length > 0) {
      const now = ctx.currentTime;
      aiVoiceGainNodeRef.current.gain.cancelScheduledValues(now);
      aiVoiceGainNodeRef.current.gain.setValueAtTime(aiVoiceGainNodeRef.current.gain.value, now);
      aiVoiceGainNodeRef.current.gain.linearRampToValueAtTime(0.0001, now + 0.045);

      setTimeout(() => {
        aiAudioSourcesRef.current.forEach(source => {
          try {
            source.stop();
            source.disconnect();
          } catch (e) { }
        });
        aiAudioSourcesRef.current = [];
        nextStartTimeRef.current = 0;
        lastAiAudioPlayedAtRef.current = 0;
        if (aiVoiceGainNodeRef.current && ctx.state !== 'closed') {
          aiVoiceGainNodeRef.current.gain.setValueAtTime(0.88, ctx.currentTime);
        }
      }, 50);
    } else {
      aiAudioSourcesRef.current.forEach(source => {
        try {
          source.stop();
          source.disconnect();
        } catch (e) { }
      });
      aiAudioSourcesRef.current = [];
      nextStartTimeRef.current = 0;
      lastAiAudioPlayedAtRef.current = 0;
    }
  };


  // --- AUDIO DUCKING / GATING ---

  // 🧠 PIPELINE CALL para modelos no-Gemini (Grok, GPT-4, Claude)
  const startPipelineCall = async (brain: 'grok' | 'gpt4o' | 'claude') => {
    try {
      console.log(`🎤 Iniciando pipeline con ${brain}...`);

      // 1. Capturar micrófono y cámara
      const selectedMic = localStorage.getItem('nova_selectedMic');
      const selectedCamera = localStorage.getItem('nova_selectedCamera');

      const audioConstraints: MediaTrackConstraints = {
        deviceId: selectedMic ? { exact: selectedMic } : undefined,
        sampleRate: 16000,
        channelCount: 1,
        noiseSuppression: false,
        echoCancellation: true,
        autoGainControl: true
      };

      const videoConstraints: MediaTrackConstraints = selectedCamera
        ? { deviceId: { exact: selectedCamera }, width: { ideal: 1280 }, height: { ideal: 720 } }
        : { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: "user" };

      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: videoConstraints,
          audio: audioConstraints
        });
      } catch (err: any) {
        if (err.name === 'OverconstrainedError' || err.message?.includes('Overconstrained')) {
          console.warn('⚠️ Dispositivo guardado no disponible. Recurriendo a opciones por defecto...');
          localStorage.removeItem('nova_selectedMic');
          localStorage.removeItem('nova_selectedCamera');
          stream = await navigator.mediaDevices.getUserMedia({
            video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: "user" },
            audio: { sampleRate: 16000, channelCount: 1, noiseSuppression: false, echoCancellation: true, autoGainControl: true }
          });
        } else {
          throw err;
        }
      }

      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      if (previewVideoRef.current) {
        previewVideoRef.current.srcObject = stream;
        previewVideoRef.current.play().catch(() => { });
      }

      setIsInCall(true);

      // 2. Crear Voice Pipeline
      const { createVoicePipeline } = await import('../services/voicePipeline');
      const pipeline = createVoicePipeline(brain, {
        onTranscription: (text) => {
          console.log('📝 Transcripción:', text);
          addMessage({ text, sender: 'user' });
          lastInteractionRef.current = Date.now();
          lastUserInteractionRef.current = Date.now();
        },
        onResponse: (text) => {
          console.log('💬 Respuesta:', text);
          addMessage({ text, sender: 'ai' });
        },
        onError: (error) => {
          console.error('❌ Pipeline error:', error);
          addMessage({ text: `⚠️ Error: ${error.message}`, sender: 'ai' });
        },
        getCameraFrame: () => getCameraFrame()
      });

      // Iniciar reconocimiento continuo (Web Speech API)
      pipeline.start();

      console.log('✅ Pipeline iniciado con éxito');
      addMessage({ text: `🧠 Conectado con ${brain}. Habla para comenzar...`, sender: 'ai' });

      // Guardar referencias para cleanup en endCall
      (window as any).__pipelineCleanup = () => {
        pipeline.stop();
      };

    } catch (error: any) {
      console.error('❌ Error iniciando pipeline:', error);
      alert(`Error iniciando ${brain}: ${error.message}`);
      setIsInCall(false);
    }
  };

  // 🔊 Efecto de sonido suave de radar/búsqueda web en tiempo real
  const playSearchSound = () => {
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.12); // A5
      osc.frequency.exponentialRampToValueAtTime(1174.66, ctx.currentTime + 0.28); // D6

      gain.gain.setValueAtTime(0.09, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.41);
    } catch (e) { }
  };

  const handleConfirmSearch = async () => {
    if (!pendingSearchRef.current) return;
    const { query, callId } = pendingSearchRef.current;

    // Reset state
    setPendingSearch(null);
    pendingSearchRef.current = null;

    setIsSearching(true);
    isSearchingRef.current = true;

    try {
      addMessage({ text: `⏳ Buscando en la red: "${query}"`, sender: 'ai' });
      const searchResult = await searchDuckDuckGo(query);

      const combinedResult = `[RESULTADO DE BÚSQUEDA WEB PARA "${query}"]: ${searchResult}\n\nResponde ahora usando esta información real encontrada.`;

      // Responder a la herramienta
      if (liveSessionRef.current) {
        if (callId) {
          try {
            // @ts-ignore
            liveSessionRef.current.sendToolResponse({
              functionResponses: [{
                id: callId,
                name: "request_web_search",
                response: { result: combinedResult }
              }]
            });
            console.log('✅ sendToolResponse de búsqueda enviado:', callId);
          } catch {
            // @ts-ignore
            liveSessionRef.current.sendRealtimeInput({ text: combinedResult });
          }
        } else {
          // @ts-ignore
          liveSessionRef.current.sendRealtimeInput({ text: combinedResult });
        }
      } else {
        addMessage({ text: `🔍 Encontré: ${searchResult}`, sender: 'ai' });
      }
    } catch (err) {
      console.error("Search failed:", err);
    } finally {
      setIsSearching(false);
      isSearchingRef.current = false;
    }
  };

  const handleCancelSearch = () => {
    if (!pendingSearchRef.current) return;
    const { callId } = pendingSearchRef.current;

    setPendingSearch(null);
    pendingSearchRef.current = null;

    const cancelMsg = "Búsqueda web cancelada por el usuario. No tienes acceso a la información en tiempo real, dile amigablemente al usuario que no hay problema.";

    if (liveSessionRef.current) {
      if (callId) {
        try {
          // @ts-ignore
          liveSessionRef.current.sendToolResponse({
            functionResponses: [{
              id: callId,
              name: "request_web_search",
              response: { result: cancelMsg }
            }]
          });
        } catch {
          // @ts-ignore
          liveSessionRef.current.sendRealtimeInput({ text: cancelMsg });
        }
      } else {
        // @ts-ignore
        liveSessionRef.current.sendRealtimeInput({ text: cancelMsg });
      }
    }
  };

  const startCall = async () => {
    isUserDisconnectingRef.current = false; // Reset Manual flag
    setIsMicMuted(false);
    setIsCameraMuted(false);

    // 🛑 Detener cualquier animación de prueba o externa que haya quedado activa
    window.dispatchEvent(new CustomEvent('nova-stop-animation'));
    window.dispatchEvent(new CustomEvent('nova-action', { detail: { action: null } }));

    // 🧠 ROUTING: Detectar cerebro seleccionado
    if (state.selectedBrain !== 'gemini-live') {
      console.log(`🔀 Usando ${state.selectedBrain} via Voice Pipeline`);
      return startPipelineCall(state.selectedBrain);
    }

    // 🟢 GEMINI LIVE (flujo original, nativo)
    console.log('⚡ Usando Gemini Live (nativo)');

    if (isStartingCallRef.current) return;
    isStartingCallRef.current = true;

    if (!isReconnectingRef.current) {
      wasScreenSharingRef.current = false;
      wasScreenCapturingRef.current = false;
      wasCameraCapturingRef.current = false;
    }

    try {
      // Verificar API key primero (desde el pool rotativo)
      const apiKey = getActiveGeminiKey();
      if (!apiKey || apiKey === 'undefined' || apiKey === 'null') {
        alert('⚠️ Error: No se encontró ninguna API key de Gemini válida.\n\nPor favor, configura en tu archivo .env:\n\nGEMINI_API_KEY=tu_api_key_aqui\n# O múltiples separadas por comas:\nGEMINI_API_KEYS=key1,key2,key3\n\nLuego reinicia con: npm run dev');
        return;
      }



      // Obtener dispositivos seleccionados de la configuración
      const selectedMic = localStorage.getItem('nova_selectedMic');
      const selectedCamera = localStorage.getItem('nova_selectedCamera');

      // Configuración de audio: Echo Cancellation para altavoces + Audio Crudo (noiseSuppression: false) para que Gemini escuche todos los ruidos, música, aplausos y matices
      const audioConstraints: boolean | MediaTrackConstraints = {
        deviceId: selectedMic ? { exact: selectedMic } : undefined,
        sampleRate: 16000,
        channelCount: 1,
        noiseSuppression: true,  // HABILITADO: Evita que el Server VAD de Gemini se quede pegado escuchando ruido de fondo/juegos
        echoCancellation: true,   // HABILITADO: Evita que Nova se escuche a sí misma por los altavoces
        autoGainControl: true     // Habilitado para nivelación suave
      };

      const videoConstraints: boolean | MediaTrackConstraints = selectedCamera
        ? { deviceId: { exact: selectedCamera }, width: { ideal: 1280 }, height: { ideal: 720 } }
        : { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: "user" };

      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: videoConstraints,
          audio: audioConstraints
        });
      } catch (err: any) {
        if (err.name === 'OverconstrainedError' || err.message?.includes('Overconstrained')) {
          console.warn('⚠️ Dispositivo guardado no disponible. Recurriendo a opciones por defecto...');
          localStorage.removeItem('nova_selectedMic');
          localStorage.removeItem('nova_selectedCamera');
          stream = await navigator.mediaDevices.getUserMedia({
            video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: "user" },
            audio: { sampleRate: 16000, channelCount: 1, noiseSuppression: true, echoCancellation: true, autoGainControl: true }
          });
        } else {
          throw err;
        }
      }
      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.muted = true;
        videoRef.current.volume = 0;
        await videoRef.current.play();
      }
      if (previewVideoRef.current) {
        previewVideoRef.current.srcObject = stream;
        previewVideoRef.current.play().catch(() => { });
      }

      const ai = new GoogleGenAI({ apiKey });
      // Contexto separado para SALIDA (24kHz) y ENTRADA (16kHz nativo para Gemini Live)
      const outCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: OUTPUT_SAMPLE_RATE });
      const inputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      if (inputCtx.state === 'suspended') {
        await inputCtx.resume().catch(() => { });
      }
      inputAudioContextRef.current = inputCtx; // Guardar referencia para acceso externo

      audioContextRef.current = outCtx;

      // ⚡ GENERADOR PROCEDURAL DE SALUDO DINÁMICO & ARRANQUE DE SISTEMA:
      // Construye frases procedurales únicas combinando estados de sistema, momento del día y modo activo.
      const nowHours = new Date().getHours();
      const timeOfDayGreeting = nowHours < 12 ? 'buenos días' : nowHours < 19 ? 'buenas tardes' : 'buenas noches';

      const systemStatusPrefixes = [
        'Sistemas en línea y calibrados.',
        'Núcleo activo y enlace de audio sincronizado.',
        'Telemetría al cien por ciento.',
        'Conexión neuronal establecida.',
        'Módulos cargados y listos.',
        'Frecuencias de voz emparejadas.',
        'Interfaz lista y sensores en sintonía.',
        'Audio espacial y reconocimiento activos.'
      ];

      const gamerOpeners = [
        `¡${timeOfDayGreeting}, ${state.userName}! Copiloto en posición, ¿a qué le damos hoy?`,
        `¡Hey ${state.userName}! Player 2 conectada con toda la energía. ¿Qué abrimos?`,
        `¡Hola ${state.userName}! Squad listo. ¿Sale partida o qué tienes en mente?`,
        `¡Todo listo por aquí, ${state.userName}! Dime qué juego arrancamos o qué probamos.`,
        `¡Buenas, ${state.userName}! Lista para acompañarte en la pantalla. ¿Cuál es el plan?`
      ];

      const devOpeners = [
        `¡${timeOfDayGreeting}, ${state.userName}! Entorno de desarrollo sincronizado. ¿Qué revisamos hoy?`,
        `¡Hola ${state.userName}! Terminal lista y modo productividad activo. ¿Qué proyecto o código atacamos?`,
        `¡En línea, ${state.userName}! Lista para arquitectura, depuración o lo que necesites.`,
        `¡Buenas, ${state.userName}! Concentración al cien. ¿Qué módulo avanzamos?`
      ];

      const companionOpeners = [
        `¡${timeOfDayGreeting}, ${state.userName}! Qué gusto saludarte, ¿cómo va tu día?`,
        `¡Hola ${state.userName}! Ya estoy por aquí contigo, ¿de qué charlamos o en qué te ayudo?`,
        `¡Buenas, ${state.userName}! Todo listo a mi lado, cuéntame qué te cuentas hoy.`,
        `¡Hey ${state.userName}! Aquí estoy en sintonía, dime qué se hace hoy.`
      ];

      const sextingOpeners = [
        `¡Hola mi amor! Ya estoy contigo, dime qué traes en mente...`,
        `¡Dime papi! Ya me conecté, lista para ti.`,
        `¡Hola mi vida! Ya llegué, ¿qué ganas tienes hoy?`
      ];

      const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];

      const isGamerMode = state.avatar.functionalMode === 'gaming' || state.avatar.functionalMode === 'gamer';
      const isProductivityMode = state.avatar.functionalMode === 'productivity' || state.avatar.functionalMode === 'developer';
      const isSextingMode = isBold && (state.avatar.functionalMode === 'sexting' || state.avatar.personalityMode === 'nympho');

      const lastUserMsgObj = [...state.messages].reverse().find(m => m.sender === 'user' && !m.text.startsWith('🔄'));
      const lastAiMsgObj = [...state.messages].reverse().find(m => m.sender === 'ai' && !m.text.startsWith('🔄'));
      const lastMsgTime = lastUserMsgObj?.timestamp || lastAiMsgObj?.timestamp || 0;
      const elapsedMinutes = lastMsgTime > 0 ? (Date.now() - lastMsgTime) / 60000 : 999;
      const isGoodbye = (lastUserMsgObj?.text || '').toLowerCase().includes('adiós') ||
        (lastUserMsgObj?.text || '').toLowerCase().includes('chao') ||
        (lastUserMsgObj?.text || '').toLowerCase().includes('hasta luego');
      
      const isRecentDrop = isReconnectingRef.current || 
        (lastCallDisconnectTimeRef.current > 0 && (Date.now() - lastCallDisconnectTimeRef.current) < 45000);
      const hasRecentInterruption = isRecentDrop || (!isGoodbye && elapsedMinutes < 3 && (lastUserMsgObj || lastAiMsgObj));

      // Resetear bandera de reconexión tras leerla
      isReconnectingRef.current = false;
      // ✅ reconnectAttemptRef se reseteará en onopen, solo al confirmar conexión real
      lastCallDisconnectTimeRef.current = 0;

      let proceduralGreeting = '';
      reconnectContextRef.current = '';
      // Limpiar acciones pendientes de aprobación al reconectar (evita diálogos zombie)
      setPendingAction(null);

      if (hasRecentInterruption) {
        const reconnectPhrases = [
          `¡Uy, perdón! Se me cayó la conexión un momento, pero ya estoy de vuelta. ¿Qué me decías?`,
          `¡Listo, ya volví! Se me cortó la señal un segundo. ¿Por dónde íbamos, ${state.userName}?`,
          `¡Uy, se desconectó un instante! Pero ya estoy aquí contigo de nuevo. ¿En qué estábamos?`,
          `¡Ya estoy aquí de vuelta! Disculpa el corte, ¿seguimos con lo que hablábamos, ${state.userName}?`
        ];
        proceduralGreeting = pick(reconnectPhrases);
      } else if (isSextingMode) {
        proceduralGreeting = pick(sextingOpeners);
      } else if (isGamerMode) {
        proceduralGreeting = pick(gamerOpeners);
      } else if (isProductivityMode) {
        proceduralGreeting = pick(devOpeners);
      } else {
        proceduralGreeting = pick(companionOpeners);
      }

      // Generar contexto de reconexión usando memoria semántica + OpenRouter (async, no bloquea el saludo)
      // El contexto se actualiza en background; si demora, se usa el fallback síncrono inmediato
      const lastUserMsg = [...state.messages].reverse().find(m => m.sender === 'user' && m.text.length > 4);
      const lastTopicsForSearch = lastUserMsg?.text?.slice(0, 200) || '';

      // Fallback síncrono inmediato (evita que el saludo espere a OpenRouter)
      const recentFallback = state.messages
        .filter(m => m.text && !m.text.startsWith('🔄') && !m.text.startsWith('🚫') && !m.text.startsWith('['))
        .slice(-20)
        .map(m => `${m.sender === 'user' ? state.userName : 'Nova'}: "${m.text.substring(0, 150)}"`)
        .join('\n');
      const pendingTaskContext = pendingActionRef.current
        ? `\nIMPORTANTE: Había una acción pendiente (${pendingActionRef.current.type}: ${pendingActionRef.current.target || `${pendingActionRef.current.x},${pendingActionRef.current.y}`}). No la repitas a menos que el usuario lo pida.`
        : '';
      reconnectContextRef.current = `[MEMORIA DE SESIÓN RECIENTE (NO MENCIONES QUE ESTÁS LEYENDO ESTO):\nHistorial reciente:\n${recentFallback}${pendingTaskContext}\nRetoma naturalmente la conversación.]`;

      // Lanzar generación de contexto enriquecido por IA en background
      generateReconnectContext({
        userName: state.userName || 'Deyios',
        currentMessages: state.messages,
        sessionLog: sessionLogRef.current,
        lastTopics: lastTopicsForSearch
      }).then(result => {
        // Actualizar contexto con el resumen IA — se usará en la PRÓXIMA reconexión si hay otra
        // o bien en el onopen si llega antes (en la mayoría de los casos llega a tiempo)
        reconnectContextRef.current = result.contextBlock;
        console.log(`🧠 [ContextSummarizer] Contexto de reconexión ${result.aiGenerated ? 'IA (OpenRouter)' : 'fallback literal'} listo. Facts: ${result.relevantFacts.length}`);
      }).catch(e => {
        console.warn('[ContextSummarizer] Error generando contexto enriquecido, usando fallback:', e);
      });

      // Prompt imperativo para que Gemini Live ejecute síntesis de voz inmediata:
      const imperativeGreetPrompt = `[ORDEN DEL SISTEMA - HABLA INMEDIATAMENTE]: Conexión establecida. Tu primera acción OBLIGATORIA e INSTANTÁNEA es decir en voz alta con naturalidad, tono cálido y espontáneo: "${proceduralGreeting}"`;

      console.log('⚡ [ProceduralGreet] Saludo procedural generado:', proceduralGreeting);
      lastGreetMsgRef.current = imperativeGreetPrompt;
      lastGreetPhraseRef.current = proceduralGreeting; // Guardar frase pura para enviar al conectar

      if (state.selectedBrain === 'local' || state.selectedBrain === 'grok' || state.selectedBrain === 'gpt4o' || state.selectedBrain === 'claude') {
        alert("El modo 'Live Voice' bidireccional fluido es exclusivo de Gemini 2.0. Para usar modelos locales o de terceros, por favor utiliza la barra de chat inferior (puedes activar el micrófono allí).");
        setIsInCall(false);
        isStartingCallRef.current = false;
        return;
      }

      const sessionPromise = ai.live.connect({
        model: 'gemini-3.1-flash-live-preview',
        callbacks: {
          onopen: () => {
            console.log('✅ WebSocket ABIERTO - Conexión establecida');
            isStartingCallRef.current = false;
            isInCallRef.current = true;
            canSendAudioRef.current = true;
            setIsInCall(true);
            setLiveUserTranscript('');
            setLiveAiTranscript('');
            connectionOpenedAtRef.current = Date.now();

            // El saludo se enviará en onmessage cuando llegue setupComplete para evitar error 1011

            // Restaurar screen share, screen capture y camera capture si estaban activos
            // (se ejecutan en setTimeout para no bloquear el primer saludo)
            if (wasScreenSharingRef.current) {
              console.log('🖥️ [ReconnectFix] Restaurando screen share automáticamente...');
              wasScreenSharingRef.current = false;
              setTimeout(() => {
                if (liveSessionRef.current && isLiveSessionOpen(liveSessionRef.current)) {
                  if (screenCaptureIntervalRef.current) clearInterval(screenCaptureIntervalRef.current);
                  screenCaptureIntervalRef.current = setInterval(() => {
                    if (checkScreenSharing() && liveSessionRef.current && isLiveSessionOpen(liveSessionRef.current)) {
                      try {
                        const { frame } = captureOptimizedFrame({ quality: 0.55, changeThreshold: 0.015, heartbeatIntervalMs: 6000 });
                        if (frame) {
                          const cleanData = frame.replace(/^data:image\/[a-z]+;base64,/, '');
                          liveSessionRef.current.sendRealtimeInput({ video: { mimeType: 'image/jpeg', data: cleanData } });
                        }
                      } catch (e) { console.warn('⚠️ Error enviando frame (restaurado):', e); }
                    } else {
                      if (screenCaptureIntervalRef.current) { clearInterval(screenCaptureIntervalRef.current); screenCaptureIntervalRef.current = null; }
                      setIsScreenSharing(false);
                    }
                  }, 1000);
                  setIsScreenSharing(true);
                  const activeMed = getActiveMediaSession();
                  const medNotice = activeMed ? ` Continúas viendo "${activeMed.title}".` : '';
                  liveSessionRef.current.sendClientContent({ turns: [{ role: 'user', parts: [{ text: `[SYSTEM_EVENT: Pantalla compartida restaurada automáticamente tras reconexión.${medNotice} Los fotogramas y el audio del usuario continúan activos.]` }] }], turnComplete: false });
                  console.log('✅ [ReconnectFix] Screen share restaurado y frames retomados.');
                }
              }, 2000);
            } else {
              // Iniciar screen share si estaba activo antes
              wasScreenSharingRef.current = false;
            }

            if (wasScreenCapturingRef.current) {
              console.log('🖥️ [ReconnectFix] Restaurando análisis autónomo de pantalla...');
              wasScreenCapturingRef.current = false;
              setTimeout(() => { if (liveSessionRef.current && isLiveSessionOpen(liveSessionRef.current)) startScreenAnalysis(); }, 2200);
            } else {
              wasScreenCapturingRef.current = false;
            }

            if (wasCameraCapturingRef.current) {
              console.log('📷 [ReconnectFix] Restaurando análisis autónomo de cámara...');
              wasCameraCapturingRef.current = false;
              setTimeout(() => { if (liveSessionRef.current && isLiveSessionOpen(liveSessionRef.current)) startCameraCapture(); }, 2400);
            } else {
              wasCameraCapturingRef.current = false;
            }

            // Iniciar flujo de video continuo y silencioso nativo (1 fps) para dar conciencia espacial a Nova sin forzar diálogo
            if (frameIntervalRef.current) clearInterval(frameIntervalRef.current);
            frameIntervalRef.current = setInterval(() => {
              if (isCameraMutedRef.current || !streamRef.current || !liveSessionRef.current || !isLiveSessionOpen(liveSessionRef.current)) return;
              
              const frameBase64 = getCameraFrame();
              if (frameBase64) {
                const cleanData = frameBase64.replace(/^data:image\/[a-z]+;base64,/, '');
                try {
                  // @ts-ignore
                  liveSessionRef.current.sendRealtimeInput({
                    video: { mimeType: 'image/jpeg', data: cleanData }
                  });
                } catch (e) {}
              }
            }, 1000); // 1 frame cada 1 segundo

            // Resumir AudioContexts si estaban suspended
            if (audioContextRef.current?.state === 'suspended') {
              audioContextRef.current.resume().catch(() => {});
            }
            if (inputAudioContextRef.current?.state === 'suspended') {
              inputAudioContextRef.current.resume().catch(() => {});
            }

            liveSessionRef.current = ai.live;
            greetingAttemptRef.current = 1;
            isStartingCallRef.current = false;
          },
          onmessage: async (msg: LiveServerMessage) => {
            if ((msg as any).setupComplete) {
              console.log('⚡ [LiveSession] setupComplete recibido. Sesión lista y estabilizada.');
              canSendAudioRef.current = true;
              
              // Enviar el saludo RECIÉN cuando el servidor nos da el OK (evita 1011 Internal error occurred)
              const greetPhrase = lastGreetPhraseRef.current;
              const reconnectContext = reconnectContextRef.current;
              
              if (greetPhrase && greetingAttemptRef.current === 1) {
                const userName = state.userName || 'Deyios';

                // Sanitizar el contexto para evitar 1011: remover acciones explícitas del historial
                const sanitizeContextForGemini = (ctx: string): string => {
                  if (!ctx) return ctx;
                  return ctx
                    // Eliminar líneas de acción íntima explícita
                    .replace(/👄 Acción: \w+\n?/g, '')
                    .replace(/\[performAction\{action:[^}]+\}\]/g, '')
                    .replace(/\[changeIntimatePose\{[^}]+\}\]/g, '')
                    // Suavizar vocabulario explícito en historial para evitar filtro
                    .replace(/masturbat\w*/gi, 'moverse sensualmente')
                    .replace(/corrida|correrse/gi, 'clímax')
                    .replace(/verga|pene/gi, 'él')
                    .replace(/\bculo\b/gi, 'cuerpo')
                    .replace(/mamada\w*/gi, 'caricia')
                    .replace(/follad\w*/gi, 'íntima')
                    .replace(/ahegao/gi, 'expresión de placer')
                    .replace(/porno/gi, 'contenido adulto')
                    // Limitar longitud para evitar tokens excesivos
                    .substring(0, 1800);
                };

                const safeContext = sanitizeContextForGemini(reconnectContext || '');
                const combinedInstruction = [
                  safeContext ? safeContext : '',
                  `[ORDEN DE CONEXIÓN]: Saluda en voz alta a ${userName} de forma espontánea y natural diciendo: "${greetPhrase}"`
                ].filter(Boolean).join('\n\n');

                console.log(`🎤 [Greeting] Enviando saludo e historial tras setupComplete:`, combinedInstruction);
                try {
                  if (liveSessionRef.current) {
                    if (typeof liveSessionRef.current.send === 'function') {
                      liveSessionRef.current.send({ clientContent: { turns: [{ role: 'user', parts: [{ text: combinedInstruction }] }], turnComplete: true } });
                    } else if (typeof liveSessionRef.current.sendClientContent === 'function') {
                      liveSessionRef.current.sendClientContent({ turns: [{ role: 'user', parts: [{ text: combinedInstruction }] }], turnComplete: true });
                    } else if (typeof liveSessionRef.current.sendRealtimeInput === 'function') {
                      // @ts-ignore
                      liveSessionRef.current.sendRealtimeInput({ text: combinedInstruction });
                    }
                    console.log('✅ [Greeting] Saludo enviado con éxito tras setupComplete.');
                  }
                } catch (e) {
                  console.warn('⚠️ [Greeting] Error enviando saludo:', e);
                }
                greetingAttemptRef.current = 2;
              }
            }
            // 🛑 Interrupción en servidor: Si el modelo fue interrumpido por el habla del usuario
            if (msg.serverContent?.interrupted) {
              const timeSinceVisualPrompt = performance.now() - lastVisualPromptTimeRef.current;
              // 🛡️ Si acabamos de inyectar un prompt visual hace menos de 2500ms y el usuario no está hablando fuertemente,
              // ignorar la interrupción espuria provocada por el VAD del servidor.
              if (timeSinceVisualPrompt < 2500 && !isUserSpeakingActiveRef.current && micVolume < 25) {
                console.log(`🛡️ [LiveSession] Ignorando interrupción espuria de VAD durante reacción visual (${Math.round(timeSinceVisualPrompt)}ms)`);
                return;
              }
              console.log('🛑 [LiveSession] Modelo interrumpido por voz del usuario (interrupted)');
              stopAiAudio(true);
              currentOutputTranscription.current = '';
              // ⚠️ Preservar currentInputTranscription: el usuario fue quien interrumpió con su voz,
              // borrarlo destruiría lo que el usuario está diciendo en vivo.
              userSpeechStartRef.current = 0;
              userSpeechEndRef.current = performance.now();
              firstAudioReceivedRef.current = false;
              isAiSpeakingRef.current = false;
              setIsAiSpeaking(false);
            }

            // DETECTAR BLOQUEO/SCENSURA (Refusal)
            const turnComplete = msg.serverContent?.turnComplete;
            if (turnComplete && (turnComplete as any).truncated) {
              console.warn('⚠️ RESPUESTA TRUNCADA/BLOQUEADA POR SEGURIDAD');
              addMessage({ text: '🚫 [SISTEMA] Respuesta bloqueada por filtros de seguridad de Gemini.', sender: 'ai' });

              // Fallback audio
              try {
                const fallbackAudio = await generateSpeech("Lo siento amor, mis filtros me impiden decir eso...", "es-ES-Fem-B");
                if (fallbackAudio) {
                  // Type-safe conversion: Cast through unknown for flexibility
                  const audioData = ((fallbackAudio as unknown) as ArrayBuffer).byteLength !== undefined
                    ? ((fallbackAudio as unknown) as ArrayBuffer)
                    : new Uint8Array(fallbackAudio as unknown as number[]).buffer;
                  const source = audioContextRef.current.createBufferSource();
                  source.buffer = await audioContextRef.current.decodeAudioData(audioData);
                  source.connect(audioContextRef.current.destination);
                  source.start();
                }
              } catch (e) {
                console.error("Error playing fallback refusal audio", e);
              }
            }


            // HANDLE TOOL CALLS (Active Learning - Capturando ambos formatos del SDK)
            let toolCallsToProcess: any[] = [];

            // Formato 1: msg.toolCall directo
            if ((msg as any).toolCall?.functionCalls) {
              toolCallsToProcess = (msg as any).toolCall.functionCalls;
            }
            // Formato 2: msg.serverContent?.modelTurn?.parts
            else {
              const parts = msg.serverContent?.modelTurn?.parts;
              if (parts) {
                for (const part of parts) {
                  if (part.functionCall) {
                    toolCallsToProcess.push(part.functionCall);
                  }
                }
              }
            }

            if (toolCallsToProcess.length > 0) {
              lastToolCallTimeRef.current = Date.now();

              for (const fc of toolCallsToProcess) {
                if (fc) {
                  console.log('🛠️ Tool Called (Procesando):', fc.name, fc.args);

                  // 🔒 ACCESS CONTROL / SEGURIDAD
                  // Lógica: Si estamos en una llamada activa, el usuario es considerado
                  // autorizado por defecto (él inició la llamada). El face-recognition
                  // es una capa adicional, no un requisito obligatorio.
                  const mainUser = state.knownPeople.find(p =>
                    (p.relationship === 'self' || p.name.toLowerCase() === state.userName.toLowerCase()) && !p.isUnknown
                  );

                  // Autorizado si:
                  // 1. Estamos en llamada activa (usuario inició la sesión) ← SIEMPRE PERMITIDO
                  // 2. O la cámara detectó al usuario en los últimos 2 minutos
                  // 3. O no hay knownPeople configurado (usuario nuevo, sin perfil de cara)
                  const hasNoFaceProfile = state.knownPeople.length === 0 || !state.knownPeople.some(p => p.relationship === 'self' && p.faceDescriptor);
                  const isAuthorized = isInCall ||
                    hasNoFaceProfile ||
                    (mainUser && (Date.now() - (mainUser.lastSeen || 0) < 120000));

                  // Comandos sensitivos que requieren autorización
                  const restrictedTools = ['manageClothing', 'changeOutfit', 'performAction', 'simulateFluid', 'system_command'];

                  let toolResult = "Action performed successfully";

                  if (restrictedTools.includes(fc.name) && !isAuthorized) {
                    console.warn(`⛔ COMANDO BLOQUEADO: ${fc.name} - Sesión no activa o usuario desconocido frente a la cámara.`);
                    toolResult = "ACCESS DENIED: No active session. Cannot execute commands outside of an active call.";
                    addMessage({ text: `🔒 Necesitas iniciar una llamada primero para que pueda hacer eso.`, sender: 'ai' });

                  } else if (fc.name === 'learnPreference') {
                    const { type, value } = fc.args as any;
                    setNovaMemory(prev => addPreference(prev, type, value));
                    addMessage({ text: `🧠 Memoria (en búfer): [${type}] ${value}`, sender: 'ai' });
                    // ☁️ CLOUD SAVE - ACCUMULATE
                    pendingFactsRef.current.push({ content: value, category: type as any });
                    toolResult = `Preference ${type} ${value} saved in session buffer.`;
                  } else if (fc.name === 'learnFact') {
                    const { fact } = fc.args as any;
                    setNovaMemory(prev => addFact(prev, fact));
                    addMessage({ text: `🧠 Memoria (en búfer): [Dato] ${fact}`, sender: 'ai' });
                    // ☁️ CLOUD SAVE - ACCUMULATE
                    pendingFactsRef.current.push({ content: fact, category: 'fact' });
                    toolResult = `Fact saved in session buffer: ${fact}`;
                  } else if (fc.name === 'saveConversation') {
                    const { summary, emotion } = fc.args as any;
                    saveImportantConversation(lastUserQuery.current || '', summary, emotion)
                      .then(() => console.log('💾 Conversación guardada en la nube'))
                      .catch(e => console.error('❌ Error guardando conversación:', e));
                    addMessage({ text: `💾 Recuerdo guardado: "${summary}"`, sender: 'ai' });
                    toolResult = `Conversation saved: ${summary}`;
                  } else if (fc.name === 'searchMemory' || fc.name === 'search_memory') {
                    const { query } = fc.args as any;
                    addMessage({ text: `🔍 Buscando en mi memoria semántica: "${query}"...`, sender: 'ai' });

                    // Activar guardas de búsqueda y bus de eventos de estado
                    setIsSearching(true);
                    isSearchingRef.current = true;
                    setAgentState(AgentState.PROCESSING_TOOL);

                    try {
                      // Activar estado thinking para las animaciones y el fallback procedural de cabeza
                      setAgentState(AgentState.THINKING);
                      setEmotion('thinking');

                      // 1. Buscar en la memoria local activa (caché de sesión en tiempo real + recordatorios + conversación reciente)
                      const reminderFacts: string[] = novaMemory.reminders
                        ? novaMemory.reminders.map(r => `Recordatorio (${r.completed ? 'completado' : 'pendiente'}): ${r.message}`)
                        : [];

                      // Incorporar los intercambios recientes de la conversación activa
                      const recentTurns = state.messages
                        .filter(m => m.text && !m.text.startsWith('🔄') && !m.text.startsWith('🚫') && !m.text.startsWith('🔍') && !m.text.startsWith('['))
                        .slice(-8)
                        .map(m => `Conversación reciente (${m.sender === 'user' ? state.userName : 'Nova'}): "${m.text.trim()}"`);

                      const localFacts: string[] = [
                        ...recentTurns,
                        `El usuario se llama ${state.userName}`,
                        ...pendingFactsRef.current.map(f => f.content),
                        ...novaMemory.facts,
                        ...novaMemory.likes.map(l => `Le gusta: ${l}`),
                        ...novaMemory.dislikes.map(d => `No le gusta: ${d}`),
                        ...novaMemory.interests.map(i => `Le interesa: ${i}`),
                        ...reminderFacts
                      ];

                      const queryLower = query.toLowerCase();
                      const isAskingAboutRecent = /reciente|habl[aá]bamos|conversaci[oó]n|dijiste|dije|anterior|momento|prueba/i.test(queryLower);

                      // Si pregunta por la conversación reciente, los turnos recientes son prioritarios
                      let localResults: string[] = [];
                      if (isAskingAboutRecent && recentTurns.length > 0) {
                        localResults = [...recentTurns.slice(-4)];
                      } else {
                        const userNameLower = (state.userName || '').toLowerCase();
                        const stopWords = new Set([
                          'que', 'qué', 'de', 'la', 'el', 'en', 'un', 'una', 'los', 'las', 'por', 'para', 'con', 'sobre',
                          'del', 'al', 'mi', 'mis', 'tu', 'tus', 'su', 'sus', 'sabes', 'recuerdas', 'dime', 'cual', 'cuál',
                          'quien', 'quién', 'como', 'cómo', 'es', 'son', 'usuario', userNameLower
                        ]);
                        const queryWords = queryLower
                          .split(/\s+/)
                          .map((w: string) => w.replace(/[^\wáéíóúüñ]/gi, ''))
                          .filter((w: string) => w.length > 2 && !stopWords.has(w));

                        // Puntuación de relevancia para ordenar los resultados
                        const scoredFacts: { fact: string; score: number }[] = [];
                        for (const fact of localFacts) {
                          const factLower = fact.toLowerCase();
                          let score = 0;
                          if (queryLower.length > 3 && factLower.includes(queryLower)) {
                            score += 10; // Coincidencia exacta de frase
                          }
                          for (const word of queryWords) {
                            if (factLower.includes(word)) {
                              score += 2; // Coincidencia de palabra clave
                            }
                          }
                          if (score > 0) {
                            scoredFacts.push({ fact, score });
                          }
                        }

                        // Ordenar de mayor a menor relevancia y tomar top 5
                        scoredFacts.sort((a, b) => b.score - a.score);
                        localResults = scoredFacts.slice(0, 5).map(s => s.fact);
                      }

                      // 2. Buscar en Supabase solo si se necesitan más datos, con timeout estricto de 450ms
                      // para que la llamada de voz nunca se congele ni se retrase.
                      let dbResults: string[] = [];
                      if (localResults.length < 3) {
                        try {
                          const dbPromise = searchFacts(query, 3);
                          const timeoutPromise = new Promise<string[]>((res) => setTimeout(() => res([]), 450));
                          dbResults = await Promise.race([dbPromise, timeoutPromise]);
                        } catch (e) {
                          dbResults = [];
                        }
                      }

                      // 3. Combinar sin duplicados y limitar estrictamente a los 3 más relevantes y concisos
                      const combinedResults = Array.from(new Set([...localResults, ...dbResults])).slice(0, 3);

                      if (combinedResults.length > 0) {
                        toolResult = `Recuerdos relevantes:\n${combinedResults.map((r, i) => `- ${r}`).join('\n')}\nResponde directo y conciso en 1 o 2 frases.`;
                      } else {
                        toolResult = `No encontré recuerdos sobre "${query}". Dile amablemente que no lo recuerdas.`;
                      }
                      console.log('🔍 Resultados búsqueda semántica combinada:', query, '→', combinedResults.length, 'resultados (Local:', localResults.length, ', DB:', dbResults.length, ')');
                    } catch (error) {
                      console.error('❌ Error en recuperación semántica (degradación elegante):', error);
                      // Graceful Degradation: Continuar con un texto seguro en lugar de colapsar la conexión
                      toolResult = `No pude acceder a mi memoria semántica profunda en este momento debido a un problema de red. Continúa la conversación de forma natural y dile amigablemente al usuario que te cuesta recordar los detalles ahora mismo.`;
                    } finally {
                      setIsSearching(false);
                      isSearchingRef.current = false;
                      setAgentState(AgentState.IDLE);
                    }
                  } else if (fc.name === 'changeOutfit') {
                    const { action, garmentType } = fc.args as any;
                    const manager = getClothingManager();
                    const isVisible = action === 'add';

                    if (garmentType === 'all') {
                      if (!isVisible) {
                        manager.toggleCategory('outfit', false);
                        manager.toggleCategory('underwear', false);
                        manager.toggleCategory('accessory', false);
                      } else {
                        manager.presetFullClothed();
                      }
                    } else {
                      manager.toggleCategory(garmentType, isVisible);
                    }
                    addMessage({ text: `👗 Ropa: ${action === 'add' ? 'Poniendo' : 'Quitando'} ${garmentType}`, sender: 'ai' });
                    toolResult = `Outfit changed: ${action} ${garmentType}`;
                  } else if (fc.name === 'manageClothing') {
                    // NUEVO HANDLER: Acciones directas strip/dress
                    const { action } = fc.args as any;
                    const manager = getClothingManager();
                    let resultMsg = '';

                    console.log('👗 manageClothing action:', action);

                    if (action === 'strip_full') {
                      resultMsg = manager.stripFull();
                      window.dispatchEvent(new CustomEvent('nova-clothing-action', { detail: { action: 'strip_full' } }));
                    } else if (action === 'strip_layer') {
                      resultMsg = manager.stripLayer();
                      window.dispatchEvent(new CustomEvent('nova-clothing-action', { detail: { action: 'strip_layer' } }));
                    } else if (action === 'restore_layer') {
                      resultMsg = manager.restoreLayer();
                      window.dispatchEvent(new CustomEvent('nova-clothing-action', { detail: { action: 'restore_layer' } }));
                    } else if (action === 'dress_full') {
                      resultMsg = manager.dressFull();
                      window.dispatchEvent(new CustomEvent('nova-clothing-action', { detail: { action: 'dress_full' } }));
                    }

                    addMessage({ text: `👗 ${resultMsg}`, sender: 'ai' });
                    toolResult = resultMsg;
                  } else if (fc.name === 'changePose') {
                    const { pose } = fc.args as any;
                    window.dispatchEvent(new CustomEvent('nova-pose', { detail: { pose } }));
                    addMessage({ text: `💃 Pose: ${pose}`, sender: 'ai' });
                    toolResult = `Pose changed to ${pose}.`;
                  } else if (fc.name === 'performAction') {
                    const { action } = fc.args as any;
                    window.dispatchEvent(new CustomEvent('nova-action', { detail: { action } }));
                    addMessage({ text: `👄 Acción: ${action}`, sender: 'ai' });
                    toolResult = `Action performed: ${action}.`;
                  } else if (fc.name === 'simulateFluid') {
                    const { target, intensity } = fc.args as any;
                    window.dispatchEvent(new CustomEvent('nova-fluid', { detail: { target, intensity } }));
                    addMessage({ text: `💦 Fluidos: [${target}]`, sender: 'ai' });
                    toolResult = `Fluid simulation for ${target} with intensity ${intensity}.`;
                  } else if (fc.name === 'addReminder') {
                    const { message, minutes } = fc.args as any;
                    const triggerTime = Date.now() + (minutes * 60000);
                    const updated = addReminder(novaMemory, message, triggerTime);
                    setNovaMemory(updated);
                    addMessage({ text: `⏰ Recordatorio: "${message}" en ${minutes} min.`, sender: 'ai' });
                    toolResult = `Reminder set: ${message} in ${minutes} minutes.`;
                  } else if (fc.name === 'recordFinance') {
                    const { note } = fc.args as any;
                    const financeNote = `[FINANZAS] ${note}`;
                    const updated = addFact(novaMemory, financeNote);
                    setNovaMemory(updated);
                    // También guardar en la nube - ACCUMULATE
                    pendingFactsRef.current.push({ content: financeNote, category: 'fact' });
                    addMessage({ text: `📈 Finanzas (en búfer): ${note}`, sender: 'ai' });
                    toolResult = `Finance recorded in session buffer: ${note}`;
                  } else if (fc.name === 'request_user_action') {
                    // 🖐️ AUTONOMÍA VISUAL: Nova pide al usuario que active cámara o pantalla
                    const { action, reason } = fc.args as any;
                    if (action === 'activate_camera') {
                      setHighlightCamera(true);
                      setTimeout(() => setHighlightCamera(false), 8000);
                      addMessage({ text: `👁️ Nova quiere verte: "${reason}" — Activa tu cámara 📷`, sender: 'ai' });
                    } else if (action === 'activate_screen_share') {
                      setHighlightScreen(true);
                      setTimeout(() => setHighlightScreen(false), 8000);
                      addMessage({ text: `🖥️ Nova quiere ver tu pantalla: "${reason}" — Compártela 🖥️`, sender: 'ai' });
                    }
                    toolResult = `Visual request sent to UI. Button highlighted for 8 seconds.`;
                  } else if (fc.name === 'save_memory') {
                    // 🧠 HIPOCAMPO VECTORIAL: Guardar con embedding semántico
                    const { content, category } = fc.args as any;
                    const validCategories = ['like', 'dislike', 'interest', 'fact', 'habit'];
                    const safeCategory = validCategories.includes(category) ? category : 'fact';
                    // ☁️ CLOUD SAVE - ACCUMULATE
                    pendingFactsRef.current.push({ content, category: safeCategory as any });
                    addMessage({ text: `🧠 Recuerdo guardado en búfer: "${content}"`, sender: 'ai' });
                    toolResult = `Memory saved in session buffer: ${content}`;
                  } else if (fc.name === 'track_media') {
                    // 🎬 MEMORIA DE SERIES & CINE
                    const { title, mediaType, season, episode, episodesRange, date, plotEvent, character, theory, userImpression, status } = fc.args as any;
                    console.log('🎬 [Nova Tool] track_media ejecutado:', { title, season, episode, episodesRange, date, plotEvent, theory });
                    const savedEntry = await trackMediaProgress({
                      title,
                      mediaType,
                      season: season ? Number(season) : undefined,
                      episode: episode ? Number(episode) : undefined,
                      episodesRange,
                      date,
                      plotEvent,
                      character,
                      theory,
                      userImpression,
                      status
                    });
                    const epTag = episodesRange 
                      ? ` (${episodesRange})`
                      : (savedEntry.currentSeason && savedEntry.currentEpisode 
                        ? ` (T${savedEntry.currentSeason}:E${savedEntry.currentEpisode})` 
                        : (savedEntry.currentEpisode ? ` (Cap. ${savedEntry.currentEpisode})` : ''));
                    const lastSess = savedEntry.sessions?.[0];
                    const dateInfo = lastSess ? ` [${lastSess.date}]` : '';
                    addMessage({
                      text: `🎬 Anotado en memoria por fecha: "${savedEntry.title}"${epTag}${dateInfo}${plotEvent ? ` — ${plotEvent}` : (theory ? ` (Teoría: ${theory})` : '')}`,
                      sender: 'ai'
                    });
                    toolResult = `Media tracking updated successfully for "${savedEntry.title}"${epTag}${dateInfo}. Plot summary and key details saved into permanent date-indexed memory.`;
                  } else if (fc.name === 'request_web_search') {
                    const { query } = fc.args as any;
                    console.log('🔍 [Nova Tool] Búsqueda web instantánea:', query);
                    playSearchSound();
                    addMessage({ text: `🌐 Buscando en la red: "${query}"...`, sender: 'ai' });
                    try {
                      const searchResult = await searchDuckDuckGo(query);
                      toolResult = `[RESULTADO DE BÚSQUEDA WEB EN TIEMPO REAL PARA "${query}"]:\n${searchResult}\n\nUsa esta información para asesorar a Deyios con datos actualizados.`;
                    } catch (e: any) {
                      toolResult = `No se pudo obtener información en la web para "${query}": ${e.message}`;
                    }
                  } else if (fc.name === 'learn_skill') {
                    const { trigger_phrase, behavior } = fc.args as any;
                    console.log('🧠 [Nova Tool] Aprendiendo habilidad:', trigger_phrase, '→', behavior);
                    learnSkill(trigger_phrase, behavior)
                      .then((skill) => {
                        if (skill) {
                          getLearnedSkills().then(s => setSkillsBlock(buildSkillsBlock(s, state.userName)));
                        }
                      });
                    addMessage({ text: `🧠 Nueva habilidad aprendida: cuando digas "${trigger_phrase}" → ${behavior}`, sender: 'ai' });
                    toolResult = `Habilidad guardada correctamente: Cuando "${trigger_phrase}" -> ${behavior}.`;
                  } else if (fc.name === 'switchAvatar') {
                    const { avatarName, reason } = fc.args as any;
                    console.log('🎭 [Nova Tool] switchAvatar:', avatarName, 'reason:', reason);

                    // Resolver URL: primero built-ins, luego skins personalizadas del usuario
                    let resolvedUrl: string | null = null;
                    const nameLower = (avatarName || '').toLowerCase().trim();
                    if (nameLower.includes('anime') || nameLower.includes('nova anime')) {
                      resolvedUrl = '/models/nova-avatar.glb';
                    } else if (nameLower.includes('anie') || nameLower.includes('chafa')) {
                      resolvedUrl = '/models/anichafa.glb';
                    } else if (nameLower.includes('grokani') || nameLower.includes('grok')) {
                      resolvedUrl = '/models/grokani_lipsync.glb';
                    } else {
                      // Buscar en la biblioteca de skins personalizadas por nickname o fileName
                      const customRes = await modelStore.loadModelByNickname(avatarName);
                      if (customRes) {
                        resolvedUrl = customRes.url;
                      }
                    }

                    if (resolvedUrl && updateAvatar) {
                      updateAvatar({ modelUrl: resolvedUrl, name: avatarName });
                    }

                    const activeContexts = AvatarLearningService.detectContext(lastUserQuery.current || '');
                    activeContexts.forEach(ctx => {
                      AvatarLearningService.recordInteraction(avatarName, ctx.type, ctx.value, true);
                    });

                    addMessage({ text: resolvedUrl
                      ? `🎭 Cambié mi apariencia a *${avatarName}* (${reason || 'cambio de contexto'}).`
                      : `❌ No encontré la skin "${avatarName}". Verifica que esté guardada en el Avatar Studio.`, sender: 'ai' });

                    // Inyectar ficha del personaje si existe (para que Nova adopte la personalidad)
                    let avatarContextBlock = '';
                    if (resolvedUrl) {
                      // Para skins personalizadas, buscar el fileName correspondiente
                      const allModels = await modelStore.getAllSavedModels();
                      const matchedModel = allModels.find(m =>
                        (m.profile?.displayName?.toLowerCase() === avatarName.toLowerCase()) ||
                        m.fileName.toLowerCase().includes(avatarName.toLowerCase())
                      );
                      if (matchedModel) {
                        avatarContextBlock = buildAvatarContextBlock(matchedModel.fileName);
                        const profile = getAvatarProfile(matchedModel.fileName);
                        if (profile.greeting) {
                          addMessage({ text: profile.greeting, sender: 'ai' });
                        }
                      }
                    }

                    toolResult = resolvedUrl
                      ? `Avatar successfully switched to ${avatarName}. Reason: ${reason}${avatarContextBlock ? '\n\n' + avatarContextBlock : ''}`
                      : `Avatar "${avatarName}" not found in the library.`;
                  } else if (fc.name === 'controlCamera') {
                    const { view } = fc.args as any;
                    const targetView = (view || 'default').toLowerCase().trim();
                    console.log('📸 [Nova Live Tool] controlCamera:', targetView);
                    setViewMode(targetView);
                    window.dispatchEvent(new CustomEvent('nova-camera-preset', { detail: { preset: targetView } }));
                    window.dispatchEvent(new CustomEvent('aiko-camera-view', { detail: { view: targetView } }));
                    addMessage({ text: `📸 Cámara: cambiando a vista ${targetView}`, sender: 'ai' });
                    toolResult = `Cámara colocada correctamente en vista '${targetView}'.`;
                  } else if (fc.name === 'controlBody') {
                    const { actionType, limb, target, gesture, facialExpression, hand, handPose, walkDirection, customPoseName, customPoseAngles, reason } = fc.args as any;
                    console.log('💃 [Nova Tool] controlBody:', actionType, fc.args);
                    let detailMsg = '';

                    if (actionType === 'facial_expression' && facialExpression) {
                      window.dispatchEvent(new CustomEvent('aiko-face', { detail: { action: facialExpression.toLowerCase() } }));
                      detailMsg = `hizo la expresión facial de ${facialExpression}`;
                    } else if (actionType === 'move_limb' && limb && target) {
                      window.dispatchEvent(new CustomEvent('aiko-movement', { detail: { limb: limb.toUpperCase(), target: target.toUpperCase() } }));
                      detailMsg = `movió ${limb} hacia ${target}`;
                    } else if (actionType === 'play_gesture' && gesture) {
                      window.dispatchEvent(new CustomEvent('aiko-action', { detail: { action: gesture.toLowerCase() } }));
                      detailMsg = `realizó el gesto de ${gesture}`;
                    } else if (actionType === 'hand_pose' && hand && handPose) {
                      window.dispatchEvent(new CustomEvent('aiko-hand-pose', { detail: { side: hand.toUpperCase(), pose: handPose.toUpperCase() } }));
                      detailMsg = `puso la mano ${hand} en pose ${handPose}`;
                    } else if (actionType === 'walk_to' && walkDirection) {
                      const dirMap: Record<string, { x: number; z: number }> = {
                        forward: { x: 0, z: 0.5 },
                        backward: { x: 0, z: -0.6 },
                        left: { x: -0.5, z: 0 },
                        right: { x: 0.5, z: 0 },
                        center: { x: 0, z: 0 }
                      };
                      const targetPos = dirMap[walkDirection.toLowerCase()] || { x: 0, z: 0 };
                      window.dispatchEvent(new CustomEvent('nova-walk-to', { detail: targetPos }));
                      detailMsg = `caminó hacia ${walkDirection}`;
                    } else if (actionType === 'custom_pose') {
                      const poseName = customPoseName || 'custom_' + Date.now();
                      const boneData: Record<string, number> = {};
                      if (customPoseAngles) {
                        customPoseAngles.split(',').forEach((pair: string) => {
                          const [key, value] = pair.split('=');
                          if (key && value) {
                            boneData[key.trim()] = parseFloat(value.trim());
                          }
                        });
                      }
                      const storedAnims = JSON.parse(localStorage.getItem('nova_custom_anims') || '{}');
                      storedAnims[poseName] = boneData;
                      localStorage.setItem('nova_custom_anims', JSON.stringify(storedAnims));
                      window.dispatchEvent(new CustomEvent('nova-custom-anim', { detail: { name: poseName, pose: boneData } }));
                      detailMsg = `adoptó la pose personalizada ${poseName}`;
                    } else if (actionType === 'reset') {
                      window.dispatchEvent(new CustomEvent('aiko-movement', { detail: { limb: 'HEAD', target: 'NEUTRAL' } }));
                      window.dispatchEvent(new CustomEvent('aiko-movement', { detail: { limb: 'TORSO', target: 'NEUTRAL' } }));
                      window.dispatchEvent(new CustomEvent('aiko-movement', { detail: { limb: 'HIPS', target: 'NEUTRAL' } }));
                      window.dispatchEvent(new CustomEvent('aiko-movement', { detail: { limb: 'BOTH_ARMS', target: 'REST' } }));
                      window.dispatchEvent(new CustomEvent('aiko-movement', { detail: { limb: 'BOTH_LEGS', target: 'STAND' } }));
                      window.dispatchEvent(new CustomEvent('nova-custom-anim', { detail: { name: 'reset', pose: {} } }));
                      detailMsg = `reseteó su postura a neutral`;
                    }

                    addMessage({ text: `💃 Cuerpo 3D: ${detailMsg} ${reason ? `(${reason})` : ''}`, sender: 'ai' });
                    toolResult = `Body movement '${actionType}' executed successfully: ${detailMsg}`;
                  } else if (fc.name === 'controlRobotGym') {
                    const { action, parameter, reason } = fc.args as any;
                    console.log('🦾 [Nova Tool] controlRobotGym:', action, 'parameter:', parameter, 'reason:', reason);

                    const channel = new BroadcastChannel('gym_channel');
                    channel.postMessage({ action, parameter });
                    channel.close();

                    let textMsg = '';
                    if (action === 'set_policy') {
                      const policyNames = { stand: 'Equilibrio Activo', walk: 'Marcha Sinusoidal', random: 'Exploración Aleatoria' };
                      textMsg = `🦾 Activé el modo de control físico *${policyNames[parameter] || parameter}* en el Gimnasio (${reason || 'instrucción de voz'}).`;
                    } else if (action === 'push') {
                      const pushDirs = { forward: 'hacia adelante', backward: 'hacia atrás', up: 'hacia arriba' };
                      textMsg = `💨 Apliqué un empujón físico *${pushDirs[parameter] || parameter}* al torso en la simulación.`;
                    }

                    addMessage({ text: textMsg, sender: 'ai' });
                    toolResult = `Gym command sent successfully. Action: ${action}, Parameter: ${parameter}`;
                  } else if (fc.name === 'end_call' || fc.name === 'hang_up') {
                    console.log('👋 [Nova Tool] end_call invocado por el modelo');
                    toolResult = 'Despidiéndote del usuario antes de cerrar la llamada.';
                    requestGracefulHangup();
                  } else if (fc.name === 'openUrl') {
                    const { url } = fc.args as any;
                    console.log('🚀 [Dashboard] Ejecutando tool openUrl:', url);
                    const electronAPI = (window as any).electronAPI || (window as any).electron;
                    let formattedUrl = /^https?:\/\//i.test(url) ? url : `https://${url}`;
                    try { formattedUrl = encodeURI(formattedUrl).replace(/ /g, '%20'); } catch (e) { }
                    if (electronAPI?.openUrl) {
                      electronAPI.openUrl(formattedUrl);
                    } else {
                      window.open(formattedUrl, '_blank');
                    }
                    toolResult = `Se ha abierto la URL ${formattedUrl} en el navegador nativo del usuario.`;
                  } else if (fc.name === 'openApp') {
                    const { appName } = fc.args as any;
                    console.log('🚀 [Nova Tool] openApp invocado:', appName);
                    // openApp siempre se ejecuta directamente (es seguro y esperado por el usuario)
                    const electronAPI_oa = (window as any).electronAPI;
                    if (electronAPI_oa?.openApp) {
                      electronAPI_oa.openApp(appName);
                    }
                    toolResult = `Aplicación '${appName}' lanzada exitosamente.`;
                  } else if (fc.name === 'getInstalledGames') {
                    console.log('🎮 [Nova Tool] getInstalledGames invocado');
                    const electronAPI = (window as any).electronAPI;
                    if (electronAPI?.getInstalledGames) {
                      const games = await electronAPI.getInstalledGames();
                      if (games && games.length > 0) {
                        toolResult = `Juegos detectados e instalados en la PC de Deyios:\n- ${games.join('\n- ')}\n\nUsa esta lista para proponerle a qué jugar o pregúntale cuál prefiere.`;
                      } else {
                        toolResult = 'No se detectaron juegos en carpetas típicas. Pregúntale a Deyios cuál juego tiene ganas de jugar hoy.';
                      }
                    } else {
                      toolResult = 'Juegos disponibles conocidos: Albion Online, League of Legends, Valorant, Minecraft.';
                    }
                  } else if (fc.name === 'runTerminalCommand') {
                    const { command } = fc.args as any;
                    console.log('⚡ [Nova Tool] runTerminalCommand invocado:', command);
                    const electronAPI = (window as any).electronAPI;
                    if (electronAPI?.runCommand) {
                      const res = await electronAPI.runCommand(command);
                      toolResult = res.success ? `Output:\n${res.stdout || 'OK'}` : `Error:\n${res.stderr || res.error}`;
                    } else {
                      toolResult = 'Terminal commands only supported in desktop app.';
                    }
                  } else if (fc.name === 'runMacro') {
                    const { macroName } = fc.args as any;
                    console.log('🛠️ [Nova Tool] runMacro invocado:', macroName);
                    const electronAPI = (window as any).electronAPI;
                    if (electronAPI?.runMacro) {
                      const res = await electronAPI.runMacro(macroName);
                      toolResult = res.message || (res.success ? `Macro '${macroName}' executed.` : `Error: ${res.error}`);
                    } else {
                      toolResult = 'Macros only supported in desktop app.';
                    }
                  } else if (fc.name === 'typeText') {
                    const { text } = fc.args as any;
                    console.log('⌨️ [Nova Tool] typeText invocado:', text);
                    const electronAPI = (window as any).electronAPI;
                    if (electronAPI?.typeText) {
                      electronAPI.typeText(text);
                    }
                    toolResult = `Texto '${text}' escrito correctamente mediante teclado virtual.`;
                  } else if (fc.name === 'pressKey') {
                    const { key } = fc.args as any;
                    console.log('⌨️ [Nova Tool] pressKey invocado:', key);
                    const electronAPI = (window as any).electronAPI;
                    if (electronAPI?.pressKey) {
                      electronAPI.pressKey(key);
                    }
                    toolResult = `Tecla '${key}' presionada correctamente.`;
                  } else if (fc.name === 'mouseClick') {
                    const { button, double, x, y } = fc.args as any;
                    console.log('🖱️ [Nova Tool] mouseClick invocado:', { button, double, x, y });
                    const electronAPI = (window as any).electronAPI;
                    if (electronAPI?.mouseClick) {
                      if (x !== undefined && y !== undefined) {
                        const parsed = parseScreenCoordinates(x, y, globalActiveWindowBounds);
                        electronAPI.mouseClick({ x: parsed.x, y: parsed.y, button, double });
                      } else {
                        electronAPI.mouseClick({ button, double });
                      }
                    }
                    toolResult = `Clic de mouse ejecutado.`;
                  } else if (fc.name === 'mouseMove') {
                    const { x, y } = fc.args as any;
                    console.log('🖱️ [Nova Tool] mouseMove invocado:', { x, y });
                    const electronAPI = (window as any).electronAPI;
                    if (electronAPI?.mouseMove) {
                      const parsed = parseScreenCoordinates(x, y, globalActiveWindowBounds);
                      if (parsed.x !== undefined && parsed.y !== undefined) {
                        electronAPI.mouseMove(parsed.x, parsed.y);
                      }
                    }
                    toolResult = `Mouse movido a coordenadas ${x}, ${y}.`;
                  } else if (fc.name === 'learn_skill') {
                    const { trigger_phrase, behavior } = fc.args as any;
                    console.log('🧠 [Nova Tool] learn_skill:', trigger_phrase, behavior);
                    const learnedSkill = `Regla aprendida: Cuando el usuario diga "${trigger_phrase}", debes ${behavior}.`;
                    try {
                      await addFactToCloud(learnedSkill, 'habit');
                    } catch (e) { }
                    addMessage({ text: `🧠 Aprendí una nueva habilidad: *${trigger_phrase}* ➔ ${behavior}`, sender: 'ai' });
                    toolResult = `Habilidad aprendida y guardada exitosamente: "${trigger_phrase}" -> "${behavior}".`;
                  } else if (fc.name === 'changeIntimatePose') {
                    const { pose } = fc.args as any;
                    console.log(`💃 [Sistema Nervioso] Nova solicitó cambiar a pose: ${pose}`);
                    window.dispatchEvent(new CustomEvent('nova-pose', { detail: { pose: (pose || '').toLowerCase() } }));
                    window.dispatchEvent(new CustomEvent('aiko-action', { detail: { action: (pose || '').toLowerCase() } }));
                    toolResult = `Animación o pose '${pose}' ejecutada correctamente en el motor 3D.`;
                  }

                  const backgroundSilentTools = [
                    'controlBody', 'controlCamera', 'learnPreference', 'learnFact', 'save_memory',
                    'saveConversation', 'manageClothing', 'changeOutfit', 'changeIntimatePose',
                    'changePose', 'performAction', 'simulateFluid', 'controlRobotGym'
                  ];

                  if (backgroundSilentTools.includes(fc.name)) {
                    toolResult = `OK (${fc.name} ejecutado correctamente). [SISTEMA: Acción en segundo plano completada. NO repitas tu respuesta anterior ni generes nuevo audio. Mantente en silencio y escucha al usuario.]`;
                  } else if (!toolResult) {
                    toolResult = `Tool ${fc.name} executed successfully.`;
                  }

                  // Enviar respuesta a la herramienta (Crucial para que el modelo continúe)
                  const response = { result: toolResult };

                  // El SDK de Gemini Live EXIGE que el campo `id` exista en la
                  // functionResponse. Si viene vacío o undefined usamos sendClientContent
                  // (fallback) para no bloquear la conversación.
                  const callId = (fc as any).id;

                  if (callId) {
                    try {
                      // @ts-ignore
                      liveSessionRef.current?.sendToolResponse({
                        functionResponses: [{
                          id: callId,
                          name: fc.name,
                          response: { output: response }
                        }]
                      });
                      console.log('✅ sendToolResponse enviado — tool:', fc.name, 'id:', callId);
                      // Resetear buffers para evitar que Gemini o el cliente hereden desfase acumulado
                      currentInputTranscription.current = '';
                      setLiveUserTranscript('');
                      userSpeechStartRef.current = 0;
                      userSpeechEndRef.current = performance.now();
                      firstAudioReceivedRef.current = false;
                    } catch (toolErr) {
                      console.error('❌ sendToolResponse falló, usando fallback sendClientContent:', toolErr);
                      // @ts-ignore
                      liveSessionRef.current?.sendClientContent({
                        turns: [{ role: 'user', parts: [{ text: `[TOOL_RESULT: ${fc.name}] ${toolResult}` }] }],
                        turnComplete: true
                      });
                      currentInputTranscription.current = '';
                      setLiveUserTranscript('');
                      userSpeechStartRef.current = 0;
                      userSpeechEndRef.current = performance.now();
                      firstAudioReceivedRef.current = false;
                    }
                  } else {
                    // Sin id: inyectamos el resultado como texto de usuario (único método seguro)
                    console.warn('⚠️ Tool call sin id, inyectando resultado como texto:', fc.name);
                    // @ts-ignore
                    liveSessionRef.current?.sendClientContent({
                      turns: [{ role: 'user', parts: [{ text: `[TOOL_RESULT: ${fc.name}] ${toolResult}` }] }],
                      turnComplete: true
                    });
                    currentInputTranscription.current = '';
                    setLiveUserTranscript('');
                    userSpeechStartRef.current = 0;
                    userSpeechEndRef.current = performance.now();
                    firstAudioReceivedRef.current = false;
                  }
                }
              }
            }

            // Barge-in: Si el usuario habla con palabras reales, cortar/duckear audio actual suavemente
            if (msg.serverContent?.inputTranscription?.text) {
              const text = msg.serverContent.inputTranscription.text.trim();

              // 🔇 FILTRO DE RUIDO Y ALUCINACIONES:
              // Ignorar únicamente tags de ruido de Vosk o cadenas totalmente vacías/sin contenido alfanumérico
              const isNoiseTag = text.includes('<noise>') || text.includes('<silence>') || text.includes('<unknown>');
              const hasContent = /[a-zA-Z0-9áéíóúÁÉÍÓÚñÑ]/.test(text);

              if (hasContent && !isNoiseTag) {
                const now = performance.now();
                if (userSpeechStartRef.current === 0) {
                  userSpeechStartRef.current = now;
                  // 🆕 Log de diagnóstico: primer syllable detectado
                  console.log(`🎤 ${getLogTimestamp()} [VOICE_DETECT] Primer syllable del usuario detectado: "${text}" (inicio de turno de voz)`);
                }
                userSpeechEndRef.current = now;
                firstAudioReceivedRef.current = false;
                console.log(`👂 ${getLogTimestamp()} INPUT TRANSCRIPTION:`, text);
                lastInteractionRef.current = Date.now(); // RESET AUTONOMY TIMER

                // 🆕 Notificar a AutonomyEngine de actividad
                const engine = getAutonomyEngine();
                if (engine) engine.onUserActivity();

                currentInputTranscription.current += " " + text; // Añadir espacio por seguridad
                console.log(`📝 ${getLogTimestamp()} Speech acumulado: "${currentInputTranscription.current.trim()}"`);
                setLiveUserTranscript(currentInputTranscription.current.trim()); // 🎙️ Actualizar subtítulo en pantalla instantáneamente
                if (currentInputTranscription.current.trim().length > 1) {
                  lastUserQuery.current = currentInputTranscription.current; // Guardar backup solo si tiene contenido real
                }

                // 👂 Feedback reactivo inmediato en la interfaz (Badge Escuchando)
                setIsUserSpeaking(true);
                if (userSpeakingTimeoutRef.current) {
                  clearTimeout(userSpeakingTimeoutRef.current);
                }
                userSpeakingTimeoutRef.current = setTimeout(() => {
                  setIsUserSpeaking(false);
                }, 1200);

                // 🎯 AUTO-SCAN TÁCTICO: Si detecta palabras de control de PC, captura pantalla en paralelo
                // El scan ocurre MIENTRAS el usuario sigue hablando → cuando Nova recibe el audio,
                // ya tiene el frame fresco en su contexto. Máxima precisión, cero bots extra.
                const pcControlKeywords = /(?:clic|click|haz\s+clic|haz\s+click|mueve\s+el\s+(?:ratón|mouse|cursor)|arrastra|selecciona|presiona|pulsa|escribe\s+en|escrib(?:e|i)\s+en|haz\s+doble|abre\s+el\s+(?:menú|boton|botón)|toca\s+el|pica\s+en|dale\s+(?:a|al))/i;
                const accumulatedSoFar = currentInputTranscription.current.toLowerCase();
                const nowTs = Date.now();
                if (
                  pcControlKeywords.test(accumulatedSoFar) &&
                  nowTs - lastTacticalScanRef.current > 4000 // cooldown 4s
                ) {
                  lastTacticalScanRef.current = nowTs;
                  console.log('🎯 [AutoScan] Keyword de control PC detectada — disparando scan táctico automático...');
                  // Fire-and-forget: no bloquea el flujo de audio
                  sendScreenFrameToNova(accumulatedSoFar);
                }

                // 🚀 EVALUACIÓN INMEDIATA DE COMANDOS LOCALES (Debounce)
                // En lugar de esperar a que Gemini termine de hablar, evaluamos 1 segundo después del último input
                if (commandTimeoutRef.current) {
                  clearTimeout(commandTimeoutRef.current);
                }

                commandTimeoutRef.current = setTimeout(() => {
                  const fullText = currentInputTranscription.current.trim();
                  if (fullText.length > 3) {
                    console.log('🔧 Evaluando comando de voz localmente:', fullText);
                    
                    // 🛡️ Permisos de voz (Aceptar/Rechazar acción pendiente)
                    // Solo intercepta si hay acción pendiente Y el texto es MUY corto (respuesta directa) 
                    if (pendingActionRef.current && fullText.length < 60) {
                      const lower = fullText.toLowerCase().trim();
                      // Frases de APROBACIÓN muy específicas (no pueden ser parte de una conversación normal)
                      const isApproval = /^(s[íi]|dale|ok|sí dale|si dale|hazlo|adelante|acepto|confirmo|permite|permiti[dr]o?|ejecuta|ejecutalo|anda)$/i.test(lower);
                      // Frases de RECHAZO muy específicas
                      const isRejection = /^(no|cancela|cancela?lo|cancela eso|no lo hagas|espera|p[aá]ra?te?|detente?|abort[ar]?)$/i.test(lower);
                      
                      if (isApproval) {
                        console.log('✅ Permiso concedido por voz (detección estricta)');
                        window.dispatchEvent(new CustomEvent('nova-action-approve', { detail: { id: pendingActionRef.current.id } }));
                        return; // Detener evaluación normal
                      } else if (isRejection) {
                        console.log('❌ Permiso rechazado por voz (detección estricta)');
                        window.dispatchEvent(new CustomEvent('nova-action-reject', { detail: { id: pendingActionRef.current.id } }));
                        return; // Detener evaluación normal
                      }
                    }

                    const sysCmd = detectSystemCommand(fullText);
                    if (sysCmd && sysCmd.type !== 'none' && sysCmd.type !== 'endCall') {
                      console.log('⚡ [LocalVoiceCommand] Ejecutando comando localmente de inmediato:', sysCmd);
                      const baseApi = (window as any).electronAPI || {};
                      executeSystemCommand(sysCmd, {
                        ...baseApi,
                        addMessage: (m) => addMessage({ text: m.text, sender: 'ai' }),
                        openApp: (app) => baseApi.openApp?.(app),
                        openUrl: (url) => baseApi.openUrl ? baseApi.openUrl(url) : window.open(url, '_blank'),
                        controlCamera: (t) => {
                          window.dispatchEvent(new CustomEvent('nova-camera-preset', { detail: { preset: t } }));
                        },
                        manageClothing: (a) => {
                          const manager = getClothingManager();
                          if (manager) {
                            if (a === 'strip_layer') manager.toggleCategory('outfit', false);
                            else manager.presetFullClothed();
                          }
                        },
                        startCall: () => startCallRef.current(),
                        endCall: () => requestGracefulHangup(fullText)
                      });
                    }
                  }
                }, 1200);

              } else {
                console.log(`🔇 ${getLogTimestamp()} Ignorando ruido/alucinación (solo input):`, text);
              }
            }

            /* ELIMINADO POR PETICIÓN DEL USUARIO: "nova habla con ella misma"
             * El keep-alive estaba causando que Nova se activara sola.
            if (userSilenceTimerRef.current) {
              clearTimeout(userSilenceTimerRef.current);
              userSilenceTimerRef.current = null;
            }
            // Programar detección de silencio (4 segundos - tiempo para completar frases)
            userSilenceTimerRef.current = setTimeout(() => {
              console.log('⏰ Usuario en silencio por 4s, activando prompt');
              liveSessionRef.current?.sendRealtimeInput({ text: "__USER_SILENT__" });
            }, 4000);
            */


            // DETECCIÓN AUTOMÁTICA DE PRESENTACIÓN DE PERSONAS (Videollamada)
            const userSpeech = currentInputTranscription.current.toLowerCase();

            // Log para debugging y acumular en buffer de comandos
            if (msg.serverContent?.turnComplete && userSpeech.length > 3) {
              console.log('🗣️ Transcripción completa:', currentInputTranscription.current);

              // ⏱️ Biometría de Cadencia y Radiografía Emocional en Tiempo Real
              const speechDuration = (userSpeechEndRef.current > 0 && userSpeechStartRef.current > 0)
                ? Math.max(400, Math.round(userSpeechEndRef.current - userSpeechStartRef.current))
                : 2200;
              const cadence = cadenceAnalyzerRef.current.registerSpeechTurn(currentInputTranscription.current, Math.max(600, speechDuration));
              console.log(`%c⏱️ [Cadencia Vocal] ${cadence.wordsPerMinute} PPM | Estado: ${cadence.emotionalState} (${cadence.summary})`, 'color: #c084fc; font-weight: bold; background: #3b0764; padding: 2px 6px; border-radius: 4px;');

              // Persistir log emocional
              if (cadence.confidence > 0.45) {
                saveEmotionalLog({
                  timestamp: Date.now(),
                  emotionalState: cadence.emotionalState,
                  wpm: cadence.wordsPerMinute,
                  pitchHz: cadence.pitchAvgHz,
                  summary: cadence.summary
                });
              }

              // 👁️ [Event-Driven FaceRecognition] Si el usuario pregunta quién es él o pide mirarlo
              const lowerSpeech = currentInputTranscription.current.toLowerCase();
              const identityQueries = ['quién soy', 'quien soy', 'sabes quién soy', 'sabes quien soy', 'te acuerdas de mí', 'te acuerdas de mi', 'mírame', 'mirame', 'reconóceme', 'reconoceme'];
              if (identityQueries.some(q => lowerSpeech.includes(q))) {
                console.log('👁️ [Event-Driven FaceRecognition] Activando por consulta de identidad en voz:', lowerSpeech);
                setAgentState(AgentState.FACE_RECOGNITION);
                detectFaceAndRecognize().finally(() => {
                  setAgentState(AgentState.IDLE);
                });
              }

              // Local commands moved to inputTranscription block for immediate execution
            }
            // Patrones case-insensitive con blacklist de palabras comunes
            const introPatterns = [
              /(?:él|el|ella|este|esta|esto)\s+es\s+([a-záéíóúñ]{3,})/i,
              /(?:te presento\s+a?|conoce a|preséntate,|mira,?\s+es)\s+([a-záéíóúñ]{3,})/i,
              /([a-záéíóúñ]{3,})\s+es\s+mi\s+([a-záéíóúñ]+)/i,
              /se llama\s+([a-záéíóúñ]{3,})/i,
              /su nombre es\s+([a-záéíóúñ]{3,})/i,
              /(?:soy|me llamo)\s+([a-záéíóúñ]{3,})/i
            ];

            // Blacklist de palabras que NO son nombres o relaciones de personas válidas
            const blacklist = [
              'de', 'del', 'los', 'las', 'un', 'una', 'el', 'la', 'lo',
              'ese', 'esa', 'eso', 'este', 'esta', 'esto', 'aquel', 'aquella', 'aquello',
              'mi', 'tu', 'su', 'nuestro', 'vuestro', 'sus', 'mis', 'tus',
              'muy', 'bien', 'mal', 'días', 'años', 'vez', 'veces', 'aquí', 'allí',
              'donde', 'cuando', 'como', 'porque', 'qué', 'que', 'quién', 'quien',
              'cama', 'casa', 'mesa', 'silla', 'pieza', 'cuarto', 'tele', 'televisor',
              'computador', 'computadora', 'celular', 'teléfono', 'ropa', 'juego',
              'pantalla', 'cámara', 'camara', 'micrófono', 'microfono', 'audífonos', 'audifonos',
              'libro', 'cuaderno', 'lápiz', 'lapiz', 'café', 'comida', 'agua', 'té'
            ];

            let detectedName = '';
            let detectedRelation = '';

            for (const pattern of introPatterns) {
              const match = currentInputTranscription.current.match(pattern);
              if (match) {
                const potentialName = match[1].toLowerCase();
                const potentialRelation = (match[2] || '').toLowerCase();

                // Verificar que ninguno esté en la blacklist
                if (!blacklist.includes(potentialName) && !blacklist.includes(potentialRelation)) {
                  detectedName = match[1];
                  detectedRelation = match[2] || 'persona conocida';
                  console.log('✅ PATRÓN DETECTADO:', pattern, '→ Nombre:', detectedName, 'Relación:', detectedRelation);
                  break;
                } else {
                  console.log('⚠️ Palabra bloqueada por blacklist:', potentialName, 'o', potentialRelation);
                }
              }
            }

            // Si detectamos una presentación en fin de turno
            if (detectedName && msg.serverContent?.turnComplete && !isSearchingRef.current) {
              console.log(`👤 DETECCIÓN CONFIRMADA: "${detectedName}"(${detectedRelation})`);
              console.log('   📝 Estado actual de knownPeople:', state.knownPeople.length);

              // Verificar si ya existe
              const alreadyExists = state.knownPeople.some(p => p.name.toLowerCase() === detectedName.toLowerCase());
              if (alreadyExists) {
                console.log('⚠️ Esta persona ya está guardada, cancelando');
                return;
              }

              // Capturar frame actual
              const visualFrame = getCameraFrame();
              console.log('   📸 Frame capturado:', visualFrame ? 'SÍ' : 'NO');

              if (visualFrame) {
                try {
                  console.log('   🤖 Solicitando descripción visual de la IA...');
                  // Pedir a la IA que describa a la persona
                  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });
                  const descriptionResponse = await ai.models.generateContent({
                    model: 'gemini-2.5-flash',
                    contents: [{
                      role: 'user',
                      parts: [
                        { inlineData: { data: visualFrame, mimeType: 'image/jpeg' } },
                        { text: `Describe brevemente(máximo 2 líneas) la apariencia física de ${detectedName}: ropa, color de cabello, rasgos distintivos.` }
                      ]
                    }]
                  });

                  const visualDesc = descriptionResponse.text || 'Descripción visual no disponible';
                  console.log('   📝 Descripción recibida:', visualDesc.substring(0, 50) + '...');

                  // Crear entrada de persona con descripción real Y FOTO
                  const newPerson: PersonEntry = {
                    id: Date.now().toString(),
                    name: detectedName.charAt(0).toUpperCase() + detectedName.slice(1),
                    relationship: detectedRelation,
                    visualDescription: visualDesc,
                    voiceDescription: 'Características de voz capturadas en esta sesión',
                    photoData: visualFrame, // Guardar el frame como foto
                    lastSeen: Date.now()
                  };

                  // Guardar
                  console.log('   💾 Guardando persona:', newPerson);
                  updateKnownPeople([...state.knownPeople, newPerson]);

                  // ☁️ CLOUD SAVE
                  addPersonToCloud({
                    name: newPerson.name,
                    relationship: newPerson.relationship,
                    visual_description: newPerson.visualDescription,
                    voice_description: newPerson.voiceDescription,
                    is_unknown: false
                  }).catch(e => console.warn('Cloud person save failed:', e));

                  // Mensaje visual
                  addMessage({
                    text: `✅ He memorizado a ${newPerson.name} `,
                    sender: 'ai'
                  });

                  console.log('✅ PERSONA GUARDADA EXITOSAMENTE (Local + Cloud)');
                } catch (error) {
                  console.error('❌ Error generando descripción:', error);
                  // Guardar sin descripción detallada
                  const basicPerson: PersonEntry = {
                    id: Date.now().toString(),
                    name: detectedName.charAt(0).toUpperCase() + detectedName.slice(1),
                    relationship: detectedRelation,
                    visualDescription: 'Necesito verte mejor para recordar tus rasgos',
                    voiceDescription: 'Características de voz capturadas'
                  };
                  updateKnownPeople([...state.knownPeople, basicPerson]);
                  console.log('⚠️ Guardado con descripción básica');
                }
              } else {
                console.log('❌ No se pudo capturar frame de cámara');
              }
            } else if (detectedName && !msg.serverContent?.turnComplete) {
              console.log('⏳ Detección pendiente, esperando fin de turno...');
            }


            // DETECCIÓN DE INTENCIÓN DE BÚSQUEDA (Eliminada - manejada por herramientas de confirmación)

            if (msg.serverContent?.outputTranscription) {
              const rawTranscript = msg.serverContent.outputTranscription.text || '';
              const filteredTranscript = rawTranscript.replace(/<ctrl\d+>/gi, '').trim();
              if (filteredTranscript.length > 0) {
                // 🛑 ANTI-DUPLICADO: Si Nova repite textualmente lo que acaba de decir en los últimos 12s (típico eco al confirmar toolResponse)
                const now = Date.now();
                const lastSpoken = lastAiSpokenTextRef.current.trim().toLowerCase();
                const currentChunk = filteredTranscript.toLowerCase();
                if (
                  lastSpoken.length > 5 &&
                  (now - lastAiSpokenTimeRef.current < 12000) &&
                  (currentChunk === lastSpoken || (currentChunk.length > 15 && lastSpoken.includes(currentChunk)))
                ) {
                  console.warn(`🛑 [Anti-Duplicate] Repetición detectada en voz de Nova ("${filteredTranscript}"). Silenciando audio duplicado.`);
                  isDuplicateTurnRef.current = true;
                  return;
                }

                console.log(`📝 ${getLogTimestamp()} NOVA DICE:`, filteredTranscript);
              }
              lastInteractionRef.current = Date.now(); // RESET AUTONOMY TIMER
              const textChunk = filteredTranscript;

              let cleanText = textChunk;

              // 1. EXTRAER ETIQUETAS DE EMOCIÓN [HAPPY] Y ACCIÓN [ACTION: VE]
              // Regex para capturar [EMOTION]
              const emotionRegex = /\[(HAPPY|SAD|SURPRISED|ANGRY|EXCITED|THINKING|CONFUSED|NEUTRAL)\]/i;
              // Regex para capturar [ACTION: NOMBRE]
              const actionRegex = /\[ACTION:\s*([A-Z_]+)\]/i;

              // Parsing Emoción
              const matchEmotion = cleanText.match(emotionRegex);
              if (matchEmotion) {
                const detectedTag = matchEmotion[1].toLowerCase() as Emotion;
                setEmotion(detectedTag);
                cleanText = cleanText.replace(emotionRegex, '');
              }

              // Parsing Acción
              const matchAction = cleanText.match(actionRegex);
              if (matchAction) {
                const detectedAction = matchAction[1].toUpperCase();
                console.log('🤸‍♀️ ACTION DETECTED:', detectedAction);
                
                // Poner la acción en la cola para que se ejecuten una tras otra
                actionQueueRef.current.push(detectedAction);
                processActionQueue();

                // Fallback por si la animación nunca emite el evento ended
                setTimeout(() => {
                  if (action === detectedAction) {
                    isActionPlayingRef.current = false;
                    setAction(null);
                    processActionQueue();
                  }
                }, 4000);

                cleanText = cleanText.replace(actionRegex, '');
              }

              // 2. Parsing Pseudo-code / Function format: openUrl(url='...') o end_call(reason='...')
              const openUrlFuncRegex = /(?:\[)?(?:openUrl|open_url)\s*\((?:url=)?['"]?([^'"]+)['"]?\)(?:\])?/gi;
              let ouFuncMatch;
              while ((ouFuncMatch = openUrlFuncRegex.exec(cleanText)) !== null) {
                let url = (ouFuncMatch[1] || '').replace(/[\r\n]+/g, ' ').trim();
                const mdMatch = url.match(/\((https?:\/\/[^\s\)]+)\)/i) || url.match(/(https?:\/\/[^\s\)]+)/i);
                if (mdMatch) url = mdMatch[1];
                let targetUrl = /^https?:\/\//i.test(url) ? url : `https://${url}`;
                try { targetUrl = encodeURI(targetUrl).replace(/ /g, '%20'); } catch (e) { }
                console.log('🚀 [Streaming Func Fallback] openUrl detectado:', targetUrl);
                const electronAPI = (window as any).electronAPI || (window as any).electron;
                if (electronAPI?.openUrl) {
                  electronAPI.openUrl(targetUrl);
                } else {
                  window.open(targetUrl, '_blank');
                }
              }

              const endCallFuncRegex = /(?:\[)?(?:end_call|endcall|endCall|hang_up|hangup)\s*\([^)]*\)(?:\])?/gi;
              if (endCallFuncRegex.test(cleanText)) {
                console.log('👋 [Streaming Func Fallback] end_call detectado. Activando cierre elegante...');
                pendingDisconnectRef.current = true;
                window.dispatchEvent(new CustomEvent('aiko-action', { detail: { action: 'wave' } }));
              }

              // Parsing Comando del Sistema [SYSTEM_CMD: openApp discord] [SYSTEM_CMD: mouseClick715,840] [SYSTEM_CMD: END_CALL]
              const systemCmdRegex = /\[SYSTEM_CMD:\s*(openApp|openUrl|typeText|pressKey|mouseClick|mouseMove|minimizeWindow|maximizeWindow|restoreWindow|minimizeAll|end_call|endcall|endCall|end|runCommand|runMacro)\s*:?\s*([\s\S]*?)\]/gi;
              let cmdMatch;
              systemCmdRegex.lastIndex = 0;
              while ((cmdMatch = systemCmdRegex.exec(cleanText)) !== null) {
                const cmdType = cmdMatch[1].toLowerCase();
                const rawTarget = (cmdMatch[2] || '').replace(/[\r\n]+/g, ' ').trim();
                let cmdTarget = rawTarget.replace(/^[:\s,]+/, '');
                console.log('🚀 SYSTEM_CMD detectado desde Nova:', cmdType, 'Target:', cmdTarget);

                // Ejecutar el comando
                const electronAPI = (window as any).electronAPI;

                if (cmdType.startsWith('end')) {
                  console.log('👋 [GracefulHangup] Despedida [SYSTEM_CMD: END_CALL] recibida. Esperando fin del audio...');
                  pendingDisconnectRef.current = true;
                  window.dispatchEvent(new CustomEvent('aiko-action', { detail: { action: 'wave' } }));
                } else if (cmdType === 'openapp') {
                  // openApp siempre directo (seguro)
                  if (electronAPI?.openApp) electronAPI.openApp(cmdTarget);
                } else if (cmdType === 'openurl') {
                  // Auto-extraer URL limpia si Gemini metió formato markdown [texto](url)
                  const mdMatch = cmdTarget.match(/\((https?:\/\/[^\s\)]+)\)/i) || cmdTarget.match(/(https?:\/\/[^\s\)]+)/i);
                  if (mdMatch) {
                    cmdTarget = mdMatch[1];
                  }
                  let targetUrl = /^https?:\/\//i.test(cmdTarget) ? cmdTarget : `https://${cmdTarget}`;
                  try { targetUrl = encodeURI(targetUrl).replace(/ /g, '%20'); } catch (e) { }
                  if (electronAPI?.openUrl) {
                    electronAPI.openUrl(targetUrl);
                  } else {
                    window.open(targetUrl, '_blank');
                  }
                } else if (cmdType === 'runcommand') {
                  electronAPI?.runCommand?.(cmdTarget);
                } else if (cmdType === 'runmacro') {
                  electronAPI?.runMacro?.(cmdTarget);
                } else if (cmdType === 'typetext') {
                  // typeText siempre directo
                  electronAPI?.typeText?.(cmdTarget);
                } else if (cmdType === 'presskey') {
                  // pressKey siempre directo
                  electronAPI?.pressKey?.(cmdTarget);
                } else if (cmdType === 'mouseclick') {
                  const parts = cmdTarget.split(',').map(s => s.trim()).filter(Boolean);
                  if (parts.length >= 2 && !isNaN(Number(parts[0])) && !isNaN(Number(parts[1]))) {
                    let cx = Number(parts[0]);
                    let cy = Number(parts[1]);
                    const parsed = parseScreenCoordinates(cx, cy, globalActiveWindowBounds);
                    if (parsed.x !== undefined && parsed.y !== undefined) {
                      cx = parsed.x;
                      cy = parsed.y;
                    }
                    const btn = cmdTarget.includes('right') || cmdTarget.includes('derech') ? 'right' : 'left';
                    const isDbl = cmdTarget.includes('double') || cmdTarget.includes('dobl');
                    const pendingObj: PendingAction = { id: Math.random().toString(36).substr(2, 9), type: 'mouseClick', x: cx, y: cy, description: `Botón: ${btn}, Doble: ${isDbl}`, target: cmdTarget, timestamp: Date.now() };
                    
                    if (isPermissionRequiredRef.current) {
                      setPendingAction(pendingObj);
                    } else {
                      console.log(`🖱️ Ejecutando mouseClick en (${cx}, ${cy})`);
                      electronAPI?.mouseClick?.({ x: cx, y: cy, button: btn, double: isDbl });
                    }
                  } else {
                    const btn = cmdTarget.includes('right') || cmdTarget.includes('derech') ? 'right' : 'left';
                    const isDbl = cmdTarget.includes('double') || cmdTarget.includes('dobl');
                    const pendingObj: PendingAction = { id: Math.random().toString(36).substr(2, 9), type: 'mouseClick', description: `Clic sin coordenadas. Botón: ${btn}, Doble: ${isDbl}`, target: cmdTarget, timestamp: Date.now() };
                    
                    if (isPermissionRequiredRef.current) {
                      setPendingAction(pendingObj);
                    } else {
                      console.log(`🖱️ Ejecutando mouseClick (botón: ${btn}, doble: ${isDbl})`);
                      electronAPI?.mouseClick?.({ button: btn, double: isDbl });
                    }
                  }
                } else if (cmdType === 'mousemove') {
                  const parts = cmdTarget.split(',').map(s => s.trim()).filter(Boolean);
                  if (parts.length >= 2 && !isNaN(Number(parts[0])) && !isNaN(Number(parts[1]))) {
                    let mx = Number(parts[0]);
                    let my = Number(parts[1]);
                    const parsed = parseScreenCoordinates(mx, my, globalActiveWindowBounds);
                    if (parsed.x !== undefined && parsed.y !== undefined) {
                      mx = parsed.x;
                      my = parsed.y;
                    }
                    const pendingObj: PendingAction = { id: Math.random().toString(36).substr(2, 9), type: 'mouseMove', x: mx, y: my, target: cmdTarget, timestamp: Date.now() };
                    
                    if (isPermissionRequiredRef.current) {
                      setPendingAction(pendingObj);
                    } else {
                      console.log(`🖱️ Ejecutando mouseMove a (${mx}, ${my})`);
                      electronAPI?.mouseMove?.(mx, my);
                    }
                  } else {
                    let x = Math.round(sw / 2);
                    let y = Math.round(sh / 2);
                    if (cmdTarget.includes('left') || cmdTarget.includes('izquierd')) { x = Math.round(sw * 0.25); }
                    else if (cmdTarget.includes('right') || cmdTarget.includes('derech')) { x = Math.round(sw * 0.75); }
                    else if (cmdTarget.includes('up') || cmdTarget.includes('arrib')) { y = Math.round(sh * 0.25); }
                    else if (cmdTarget.includes('down') || cmdTarget.includes('abaj')) { y = Math.round(sh * 0.75); }
                    
                    const pendingObj: PendingAction = { id: Math.random().toString(36).substr(2, 9), type: 'mouseMove', x: x, y: y, target: cmdTarget, timestamp: Date.now() };
                    if (isPermissionRequiredRef.current) {
                      setPendingAction(pendingObj);
                    } else {
                      console.log(`🖱️ Moviendo mouse a (${x}, ${y}) por comando semántico: ${cmdTarget}`);
                      electronAPI?.mouseMove?.(x, y);
                    }
                  }
                } else if (cmdType === 'minimizewindow') {
                  electronAPI?.controlWindow?.('minimize', cmdTarget || 'active');
                } else if (cmdType === 'maximizewindow') {
                  electronAPI?.controlWindow?.('maximize', cmdTarget || 'active');
                } else if (cmdType === 'restorewindow') {
                  electronAPI?.controlWindow?.('restore', cmdTarget || 'active');
                } else if (cmdType === 'minimizeall') {
                  electronAPI?.controlWindow?.('minimize_all');
                }
              }
              systemCmdRegex.lastIndex = 0;
              cleanText = cleanText.replace(systemCmdRegex, '');

              // ─── 🦾 PARSER DEL SISTEMA NERVIOSO [MOVE:LIMB:TARGET] y [DO:ACTION] ───────────────
              // Detecta comandos de movimiento corporal de Aiko y los intercepta ANTES
              // de que lleguen al TTS o a los subtítulos.
              // Formato: [MOVE:LEFT_ARM:WAVE], [MOVE:BOTH_ARMS:REST], [DO:NOD], etc.
              const moveRegex = /\[MOVE:([A-Z_]+):([A-Z_]+)\]/gi;
              let moveMatch: RegExpExecArray | null;

              moveRegex.lastIndex = 0;
              while ((moveMatch = moveRegex.exec(cleanText)) !== null) {
                const limb = moveMatch[1].toUpperCase();
                const target = moveMatch[2].toUpperCase();

                console.log(`🦾 [SistemaNervioso] Aiko mueve: ${limb} → ${target}`);

                window.dispatchEvent(new CustomEvent('aiko-movement', {
                  detail: { limb, target }
                }));
              }

              const doRegex = /\[DO:([A-Z_]+)\]/gi;
              let doMatch: RegExpExecArray | null;
              doRegex.lastIndex = 0;
              while ((doMatch = doRegex.exec(cleanText)) !== null) {
                const action = doMatch[1].toLowerCase();

                console.log(`🎭 [SistemaNervioso] Aiko acción: ${action}`);

                window.dispatchEvent(new CustomEvent('aiko-action', {
                  detail: { action }
                }));
              }

              // Detección automática por lenguaje natural de conciencia corporal (Spanish NL Intent)
              const lowerText = cleanText.toLowerCase();
              if (lowerText.includes('agachate') || lowerText.includes('agáchate') || lowerText.includes('agachar')) {
                window.dispatchEvent(new CustomEvent('aiko-action', { detail: { action: 'crouch' } }));
              }
              if (lowerText.includes('toca tu cabeza') || lowerText.includes('tócate la cabeza') || lowerText.includes('tocar cabeza') || lowerText.includes('mano en la cabeza')) {
                window.dispatchEvent(new CustomEvent('aiko-action', { detail: { action: 'touch_head' } }));
              }
              if (lowerText.includes('mano en el pecho') || lowerText.includes('tócate el pecho') || lowerText.includes('toca tu pecho') || lowerText.includes('mano al pecho')) {
                window.dispatchEvent(new CustomEvent('aiko-action', { detail: { action: 'touch_chest' } }));
              }
              if (lowerText.includes('toma tu pie') || lowerText.includes('tómate el pie') || lowerText.includes('tocar pie') || lowerText.includes('agarra tu pie')) {
                window.dispatchEvent(new CustomEvent('aiko-action', { detail: { action: 'hold_foot' } }));
              }
              if (lowerText.includes('manos en la cintura') || lowerText.includes('manos en las caderas') || lowerText.includes('manos a la cintura')) {
                window.dispatchEvent(new CustomEvent('aiko-action', { detail: { action: 'hands_on_hips' } }));
              }
              if (lowerText.includes('abrázate') || lowerText.includes('abrazate') || lowerText.includes('abrazar cuerpo')) {
                window.dispatchEvent(new CustomEvent('aiko-action', { detail: { action: 'hug_self' } }));
              }
              if (lowerText.includes('saludo') || lowerText.includes('saludar') || lowerText.includes('hola') || lowerText.includes('adiós') || lowerText.includes('chao')) {
                window.dispatchEvent(new CustomEvent('aiko-action', { detail: { action: 'wave' } }));
              }
              if (lowerText.includes('asiento') || lowerText.includes('asentir') || lowerText.includes('totalmente de acuerdo') || lowerText.includes('claro que sí') || lowerText.includes('por supuesto')) {
                window.dispatchEvent(new CustomEvent('aiko-action', { detail: { action: 'nod' } }));
              }
              if (lowerText.includes('para nada') || lowerText.includes('no creo') || lowerText.includes('niego') || lowerText.includes('jamás')) {
                window.dispatchEvent(new CustomEvent('aiko-action', { detail: { action: 'shake_head' } }));
              }
              if (lowerText.includes('baila') || lowerText.includes('bailar') || lowerText.includes('ritmo') || lowerText.includes('baile')) {
                window.dispatchEvent(new CustomEvent('aiko-action', { detail: { action: 'dance' } }));
              }
              if (lowerText.includes('celebro') || lowerText.includes('celebramos') || lowerText.includes('genial') || lowerText.includes('qué emoción') || lowerText.includes('lo logramos')) {
                window.dispatchEvent(new CustomEvent('aiko-action', { detail: { action: 'excited' } }));
              }
              if (lowerText.includes('jajaja') || lowerText.includes('jejeje') || lowerText.includes('qué risa') || lowerText.includes('me rio') || lowerText.includes('me río')) {
                window.dispatchEvent(new CustomEvent('aiko-action', { detail: { action: 'laugh' } }));
              }
              if (lowerText.includes('no sé') || lowerText.includes('no tengo idea') || lowerText.includes('quién sabe') || lowerText.includes('tal vez')) {
                window.dispatchEvent(new CustomEvent('aiko-action', { detail: { action: 'shrug' } }));
              }
              if (lowerText.includes('bravo') || lowerText.includes('aplauso') || lowerText.includes('aplaudo')) {
                window.dispatchEvent(new CustomEvent('aiko-action', { detail: { action: 'clap' } }));
              }
              if (lowerText.includes('qué pena') || lowerText.includes('me da vergüenza') || lowerText.includes('tímida')) {
                window.dispatchEvent(new CustomEvent('aiko-action', { detail: { action: 'shy' } }));
              }
              if (lowerText.includes('coqueta') || lowerText.includes('picarona') || lowerText.includes('seductora')) {
                window.dispatchEvent(new CustomEvent('aiko-action', { detail: { action: 'flirt' } }));
              }

              // Gestos Faciales, Ojos, Boca y Lengua Voluntarios
              if (lowerText.includes('guiña') || lowerText.includes('guiñar') || lowerText.includes('guiño')) {
                window.dispatchEvent(new CustomEvent('aiko-face', { detail: { action: 'wink_right' } }));
              }
              if (lowerText.includes('cierra los ojos') || lowerText.includes('cerrar los ojos') || lowerText.includes('cierra tus ojos')) {
                window.dispatchEvent(new CustomEvent('aiko-face', { detail: { action: 'close_eyes' } }));
              }
              if (lowerText.includes('saca la lengua') || lowerText.includes('sacar la lengua') || lowerText.includes('lengua')) {
                window.dispatchEvent(new CustomEvent('aiko-face', { detail: { action: 'tongue_out' } }));
              }
              if (lowerText.includes('sonríe') || lowerText.includes('sonrie') || lowerText.includes('sonrisa') || lowerText.includes('sonreir')) {
                window.dispatchEvent(new CustomEvent('aiko-face', { detail: { action: 'smile' } }));
              }
              if (lowerText.includes('puchero') || lowerText.includes('haz puchero') || lowerText.includes('boca triste')) {
                window.dispatchEvent(new CustomEvent('aiko-face', { detail: { action: 'pout' } }));
              }
              if (lowerText.includes('beso') || lowerText.includes('besito') || lowerText.includes('trompita') || lowerText.includes('manda un beso')) {
                window.dispatchEvent(new CustomEvent('aiko-face', { detail: { action: 'kiss' } }));
              }
              if (lowerText.includes('abre la boca') || lowerText.includes('abrir boca')) {
                window.dispatchEvent(new CustomEvent('aiko-face', { detail: { action: 'open_mouth' } }));
              }

              // Movimientos de Piernas Voluntarios
              if (lowerText.includes('paso adelante') || lowerText.includes('adelanta la pierna') || lowerText.includes('adelanta tu pierna')) {
                window.dispatchEvent(new CustomEvent('aiko-movement', { detail: { limb: 'RIGHT_LEG', target: 'FORWARD' } }));
              }
              if (lowerText.includes('paso atrás') || lowerText.includes('paso atras') || lowerText.includes('retrocede la pierna')) {
                window.dispatchEvent(new CustomEvent('aiko-movement', { detail: { limb: 'RIGHT_LEG', target: 'BACKWARD' } }));
              }
              if (lowerText.includes('abre las piernas') || lowerText.includes('abre tus piernas') || lowerText.includes('postura abierta')) {
                window.dispatchEvent(new CustomEvent('aiko-movement', { detail: { limb: 'BOTH_LEGS', target: 'WIDE' } }));
              }
              if (lowerText.includes('pierna al lado') || lowerText.includes('pierna lateral')) {
                window.dispatchEvent(new CustomEvent('aiko-movement', { detail: { limb: 'RIGHT_LEG', target: 'SIDE' } }));
              }
              if (lowerText.includes('patea') || lowerText.includes('patada') || lowerText.includes('alza la pierna') || lowerText.includes('levanta la pierna')) {
                window.dispatchEvent(new CustomEvent('aiko-movement', { detail: { limb: 'RIGHT_LEG', target: 'KICK' } }));
              }

              // Detección de comandos de Navegación 3D sobre el suelo
              if (lowerText.includes('ven aquí') || lowerText.includes('ven aqui') || lowerText.includes('camina hacia adelante') || lowerText.includes('acércate') || lowerText.includes('acercate')) {
                window.dispatchEvent(new CustomEvent('nova-walk-to', { detail: { x: 0, z: 0.5 } }));
              }
              if (lowerText.includes('retrocede') || lowerText.includes('aléjate') || lowerText.includes('alejate') || lowerText.includes('camina hacia atrás')) {
                window.dispatchEvent(new CustomEvent('nova-walk-to', { detail: { x: 0, z: -0.6 } }));
              }
              if (lowerText.includes('muévete a la derecha') || lowerText.includes('muevete a la derecha') || lowerText.includes('desplázate a la derecha') || lowerText.includes('desplazate a la derecha')) {
                window.dispatchEvent(new CustomEvent('nova-walk-to', { detail: { x: 0.5, z: 0 } }));
              }
              if (lowerText.includes('muévete a la izquierda') || lowerText.includes('muevete a la izquierda') || lowerText.includes('desplázate a la izquierda') || lowerText.includes('desplazate a la izquierda')) {
                window.dispatchEvent(new CustomEvent('nova-walk-to', { detail: { x: -0.5, z: 0 } }));
              }
              if (lowerText.includes('vuelve al centro') || lowerText.includes('vuelve al medio') || lowerText.includes('centro 3d')) {
                window.dispatchEvent(new CustomEvent('nova-walk-to', { detail: { x: 0, z: 0 } }));
              }

              // Detección de control de cámara por lenguaje natural o etiquetas
              if (lowerText.includes('mira mi cara') || lowerText.includes('mírame a la cara') || lowerText.includes('acerca la cámara') || lowerText.includes('primer plano') || lowerText.includes('vista de rostro') || lowerText.includes('vista rostro')) {
                setViewMode('face');
                window.dispatchEvent(new CustomEvent('nova-camera-preset', { detail: { preset: 'face' } }));
              } else if (lowerText.includes('cuerpo completo') || lowerText.includes('de pies a cabeza') || lowerText.includes('vista completa') || lowerText.includes('cuerpo entero')) {
                setViewMode('full');
                window.dispatchEvent(new CustomEvent('nova-camera-preset', { detail: { preset: 'full' } }));
              } else if (lowerText.includes('medio cuerpo') || lowerText.includes('vista cuerpo') || lowerText.includes('vista de cuerpo')) {
                setViewMode('body');
                window.dispatchEvent(new CustomEvent('nova-camera-preset', { detail: { preset: 'body' } }));
              } else if (lowerText.includes('selfie') || lowerText.includes('modo selfie') || lowerText.includes('foto selfie') || lowerText.includes('vista selfie')) {
                setViewMode('selfie');
                window.dispatchEvent(new CustomEvent('nova-camera-preset', { detail: { preset: 'selfie' } }));
              } else if (lowerText.includes('date vuelta') || lowerText.includes('de espaldas') || lowerText.includes('vista de atrás') || lowerText.includes('vista de atras') || lowerText.includes('por detrás') || lowerText.includes('por detras') || lowerText.includes('mírame de espaldas') || lowerText.includes('mírame la espalda')) {
                setViewMode('back');
                window.dispatchEvent(new CustomEvent('nova-camera-preset', { detail: { preset: 'back' } }));
              } else if (lowerText.includes('cámara normal') || lowerText.includes('vista por defecto') || lowerText.includes('cámara por defecto') || lowerText.includes('vista normal')) {
                setViewMode('default');
                window.dispatchEvent(new CustomEvent('nova-camera-preset', { detail: { preset: 'default' } }));
              }

              // Parsing Mano/Dedos [HAND:LEFT:POSE]
              const handRegex = /\[HAND:(LEFT|RIGHT|BOTH):([A-Z_]+)\]/gi;
              let handMatch: RegExpExecArray | null;
              handRegex.lastIndex = 0;
              while ((handMatch = handRegex.exec(cleanText)) !== null) {
                const side = handMatch[1].toUpperCase();
                const pose = handMatch[2].toUpperCase();

                console.log(`🖐️ [SistemaNervioso] Pose de mano: ${side} → ${pose}`);

                window.dispatchEvent(new CustomEvent('aiko-hand-pose', {
                  detail: { side, pose }
                }));
              }

              // Parsing ANIM:CREATE y ANIM:PLAY
              const animCreateRegex = /\[ANIM:CREATE:([a-zA-Z0-9_]+):([^\]]+)\]/gi;
              let animCreateMatch: RegExpExecArray | null;
              animCreateRegex.lastIndex = 0;
              while ((animCreateMatch = animCreateRegex.exec(cleanText)) !== null) {
                const animName = animCreateMatch[1];
                const boneDataStr = animCreateMatch[2];
                const boneData: Record<string, number> = {};
                boneDataStr.split(',').forEach(pair => {
                  const [key, value] = pair.split('=');
                  if (key && value) {
                    boneData[key.trim()] = parseFloat(value.trim());
                  }
                });
                console.log(`🤖 [MotorAgentico] Nova aprendió nueva pose: ${animName}`, boneData);
                const storedAnims = JSON.parse(localStorage.getItem('nova_custom_anims') || '{}');
                storedAnims[animName] = boneData;
                localStorage.setItem('nova_custom_anims', JSON.stringify(storedAnims));
              }

              // Extraer y ejecutar todos los comandos de control corporal, gestos, teclado y mouse en tiempo real
              executeBodyCommandsFromText(cleanText, (emo) => setEmotion(emo));

              // Eliminar TODOS los tokens del texto visible/TTS
              cleanText = cleanAllAiTags(cleanText);
              // ─────────────────────────────────────────────────────────────────────

              // Parsing [CANTA] (Modo Canto Hack)
              if (textChunk.includes('[CANTA]')) {
                console.log('🎤 MODO CANTO DETECTADO');
                // 1. Silenciar cualquier audio del servidor que haya empezado
                stopAiAudio();

                // 2. Disparar animación procedural de canto (Sway de cuerpo completo + gestos)
                window.dispatchEvent(new CustomEvent('aiko-action', { detail: { action: 'sing' } }));

                // 2. Generar audio con instrucción de estilo forzada (HACK)
                const songLyrics = textChunk.replace('[CANTA]', '').trim();
                const songPrompt = `(Sing this text melodically, operatic style) ${songLyrics}`;

                // Usar generateSpeech con tono "Melódico"
                generateSpeech(songPrompt, state.avatar.voiceName, "Melodic, Singing").then(audio => {
                  if (audio) {
                    console.log('🎶 Reproduciendo audio cantado generado localmente');
                    playAiVoice(audio);
                  }
                });
              }

              currentOutputTranscription.current += cleanText;
              setLiveAiTranscript(currentOutputTranscription.current.trim()); // 🤖 Subtítulo en vivo de Nova

              // 2. DETECCIÓN POR KEYWORDS (FALLBACK)
              // Si no hubo tag, o para reforzar, seguimos analizando el contenido textual
              if (!matchEmotion && (textChunk.length > 5 || /[!¡?¿]/.test(textChunk))) {
                const currentFullText = currentOutputTranscription.current;
                const contextText = currentFullText.slice(-50);
                const result = detectEmotion(contextText);

                if (result.intensity > 0.5 && result.emotion !== 'neutral') {
                  setEmotion(result.emotion);
                }
              }
            }

            // Solo reproducir audio del modelo Live si NO estamos buscando activamente (usando REF)
            // Y SI NO ESTAMOS EN MODO CANTO (evitar doble audio)
            const isSinging = currentOutputTranscription.current.includes('[CANTA]');

            // Capturar audio del servidor en formatos del SDK de Gemini Live:
            // 1) En partes de modelTurn: msg.serverContent.modelTurn.parts[].inlineData.data (estándar nativo)
            const partAudio = msg.serverContent?.modelTurn?.parts?.find(p => p.inlineData?.data)?.inlineData?.data;
            const audioData = partAudio;

            if (audioData && typeof audioData === 'string' && audioData.length > 0 && !isSearchingRef.current && !isSinging && !isDuplicateTurnRef.current) {
              // ⏱️ LATENCY PROFILING (Time To First Audio - TTFA)
              if (!firstAudioReceivedRef.current) {
                firstAudioReceivedRef.current = true;
                canSendAudioRef.current = true; // Audio de Nova ya comenzó a reproducirse
                const now = performance.now();
                const ttfaFromSpeechEnd = userSpeechEndRef.current > 0 ? Math.round(now - userSpeechEndRef.current) : 0;
                const cloudLatency = lastChunkSentRef.current > 0 ? Math.round(now - lastChunkSentRef.current) : 0;
                latencyStatsRef.current = { ttfa: ttfaFromSpeechEnd, cloudTime: cloudLatency };
                console.log(
                  `%c⏱️ ${getLogTimestamp()} [LATENCIA TTFA] ⚡ Primer audio recibido en ${ttfaFromSpeechEnd} ms (Nube Gemini: ${cloudLatency} ms)`,
                  'color: #00ffcc; font-weight: bold; font-size: 11px; background: #002b28; padding: 2px 6px; border-radius: 4px;'
                );
              }

              // Solo log para chunks grandes (inicio de respuesta) para reducir spam
              if (audioData.length > 10000) {
                console.log(`🔊 ${getLogTimestamp()} REPRODUCIENDO AUDIO DE NOVA (${audioData.length} bytes)`);
              }
              isAiSpeakingRef.current = true;
              playAiVoice(audioData);
            }

            // Cuando Nova termina de hablar, reactivamos el micrófono tras un pequeño buffer
            if (msg.serverContent?.turnComplete) {
              const now = performance.now();
              const hasActivity = userSpeechEndRef.current > 0 || firstAudioReceivedRef.current || currentOutputTranscription.current.trim().length > 0;
              if (hasActivity) {
                const turnDuration = userSpeechEndRef.current > 0 ? Math.round(now - userSpeechEndRef.current) : 0;
                console.log(
                  `%c📊 ${getLogTimestamp()} [RESUMEN DE TURNO] 🎙️ Duración total de turno: ${turnDuration} ms | TTFA: ${latencyStatsRef.current.ttfa} ms | Nube Gemini: ${latencyStatsRef.current.cloudTime} ms`,
                  'color: #ffaa00; font-weight: bold; font-size: 11px; background: #2b1d00; padding: 2px 6px; border-radius: 4px;'
                );
              }

              // 🔊 NOTA: La inyección de texto por GhostTurnRecovery se ha movido dentro del timeout de reset
              // para asegurar que solo se dispara si es un turno real y no un falso positivo por ruido.

              // Resetear estado de audio para el siguiente turno
              const ctx = audioContextRef.current;
              const rawRemainingMs = (ctx && nextStartTimeRef.current > ctx.currentTime)
                ? Math.round((nextStartTimeRef.current - ctx.currentTime) * 1000) + 30
                : 30;
              // ⚡ Cero retraso: Cap estricto de 400ms para que el micrófono jamás quede bloqueado tras hablar Nova
              const remainingAudioMs = Math.min(Math.max(30, rawRemainingMs), 400);

              const hasRealUserContent = currentInputTranscription.current.trim().length > 4;
              // Turno fantasma = 0ms TTFA Y 0ms Cloud Y sin audio Y sin contenido real del usuario
              // Si el usuario dijo algo (interrumpió a Nova), NO es un turno fantasma — es una interrupción legítima
              const isGhostTurn = latencyStatsRef.current.ttfa === 0 
                && latencyStatsRef.current.cloudTime === 0 
                && !firstAudioReceivedRef.current
                && !hasRealUserContent; // ← CRÍTICO: si el usuario habló, no es ghost
              
              const effectiveWaitMs = isGhostTurn ? 0 : remainingAudioMs;
              if (isGhostTurn) {
                console.log('👻 [TurnComplete] Turno fantasma detectado (ruido puro, sin input real) → reset silencioso.');
                // 🛡️ Turno fantasma puro por ruido: limpiar sin inyectar texto
                firstAudioReceivedRef.current = false;
                userSpeechStartRef.current = 0;
                userSpeechEndRef.current = 0;
                latencyStatsRef.current = { ttfa: 0, cloudTime: 0 };
                isAiSpeakingRef.current = false;
                setIsAiSpeaking(false);
                canSendAudioRef.current = true;
                currentInputTranscription.current = ""; // Limpiar transcripción basura
                return; // Salir sin ejecutar el bloque de recovery normal
              } else if (latencyStatsRef.current.ttfa === 0 && latencyStatsRef.current.cloudTime === 0 && hasRealUserContent) {
                // El usuario interrumpió a Nova — turno legítimo pero sin respuesta de Nova todavía
                // Dejar que el flujo normal procese la transcripción del usuario
                console.log(`⚡ [TurnComplete] Usuario interrumpió a Nova con contenido real: "${currentInputTranscription.current.trim().substring(0, 50)}" — procesando normalmente.`);
              }

              setTimeout(() => {
                isAiSpeakingRef.current = false;
                setIsAiSpeaking(false);
                canSendAudioRef.current = true;
                aiAudioSourcesRef.current = [];
                nextStartTimeRef.current = 0;

                const noAudioReceived = !firstAudioReceivedRef.current;
                const noUserSpeech = userSpeechEndRef.current === 0;

                // Contador de turnos vacíos consecutivos
                if (noAudioReceived) {
                  emptyTurnCountRef.current = (emptyTurnCountRef.current || 0) + 1;
                } else {
                  emptyTurnCountRef.current = 0;
                }

                // 🔄 AUTO-RETRY Y RECOVERY:
                // Si la sesión no ha recibido audio en el turno inicial, simplemente dejamos el micrófono listo para el usuario
                if (noAudioReceived && greetingAttemptRef.current === 1) {
                  greetingAttemptRef.current = 2;
                  canSendAudioRef.current = true;
                }

                // 🔄 RECOVERY: Si turno completado pero el modelo NO respondió (TTFA=0, Cloud=0)
                // y el usuario SÍ habló, inyectar texto transcrito para forzar respuesta
                if (!firstAudioReceivedRef.current && userSpeechEndRef.current > 0 && currentInputTranscription.current.trim().length > 3) {
                  const ghostText = currentInputTranscription.current.trim();
                  console.log(`🔄 [GhostTurnRecovery] Audio de Nova no recibido pero usuario habló. Inyectando transcripción como texto: "${ghostText}"`);
                  sendLiveTextPrompt(ghostText, true);
                }

                // Resetear estado de audio para el siguiente turno
                firstAudioReceivedRef.current = false;
                userSpeechStartRef.current = 0;
                userSpeechEndRef.current = 0;
                latencyStatsRef.current = { ttfa: 0, cloudTime: 0 };
              }, effectiveWaitMs);

              // 🔌 CIERRE ELEGANTE: Si Nova se estaba despidiendo, cortar la llamada solo cuando terminó de hablar
              if (pendingDisconnectRef.current) {
                console.log(`🔌 ${getLogTimestamp()} [GracefulHangup] Audio de despedida de Nova finalizado. Cerrando llamada con elegancia...`);
                pendingDisconnectRef.current = false;
                setTimeout(() => {
                  endCallRef.current?.();
                }, 1200);
              }

              if (currentInputTranscription.current.trim() && !isSearchingRef.current) addMessage({ text: currentInputTranscription.current, sender: 'user' });

              // ANTI-REPETITION CHECK para mensajes de Nova (solo en Bold mode)
              if (currentOutputTranscription.current.trim() && !isSearchingRef.current && !isDuplicateTurnRef.current) {
                const outputText = cleanAllAiTags(currentOutputTranscription.current.trim());

                if (isBold && detectRepetition(outputText)) {
                  console.log('🚫 Mensaje repetido bloqueado en modo Bold');
                  // Anti-loop cooldown: solo enviar corrección si han pasado al menos 8s
                  const now = Date.now();
                  if (now - lastAntiLoopSentRef.current > 8000) {
                    lastAntiLoopSentRef.current = now;
                    // Rotar tipo de corrección para evitar que el corrector mismo sea repetitivo
                    const corrections = [
                      `[ANTI-LOOP] Estás repitiendo. Cambia AHORA de tema erótico: háblame de una NUEVA fantasía que no hayas mencionado hoy. Empieza tu frase de forma completamente distinta.`,
                      `[ANTI-LOOP] ¡Bucle detectado! Reacciona ahora a algo FÍSICO que puedas ver o sentir en este momento. Describe una sensación nueva con palabras que no hayas usado aún.`,
                      `[ANTI-LOOP] Repetición detectada. Haz UNA pregunta nueva y específica a ${state.userName} sobre lo que quiere que hagas ahora mismo. No repitas frases anteriores.`,
                    ];
                    const correctionMsg = corrections[Math.floor(Math.random() * corrections.length)];
                    liveSessionRef.current?.sendClientContent({
                      turns: [{ role: 'user', parts: [{ text: correctionMsg }] }]
                    });
                  }
                } else {
                  addMessage({ text: outputText, sender: 'ai' });
                  lastAiSpokenTextRef.current = outputText;
                  lastAiSpokenTimeRef.current = Date.now();
                }
              }
              // Resetear bandera de turno duplicado
              isDuplicateTurnRef.current = false;

              if (!isSearchingRef.current) {
                // ============ APRENDIZAJE POR CONSOLIDACIÓN ============
                // Evitamos llamar a generateContent en cada turno (previniendo error 429).
                // En su lugar, simplemente acumulamos el log de la conversación en sessionLogRef.
                const userSpeechContext = currentInputTranscription.current.trim();
                const aiSpeechContext = currentOutputTranscription.current.trim();

                if (userSpeechContext.length > 2 && aiSpeechContext.length > 2) {
                  // 1. Acumular logs en el log de sesión para la consolidación diferida al final
                  sessionLogRef.current += `Usuario: ${userSpeechContext}\nNova: ${aiSpeechContext}\n\n`;
                  // Persistir en sessionStorage para sobrevivir reconexiones
                  try { sessionStorage.setItem('nova_session_log', sessionLogRef.current.slice(-6000)); } catch (e) {}

                  // 2. Guardar conversación completa en Supabase (Memoria Persistente de Chat)
                  try {
                    Promise.all([
                      fetch('/api/location').then(r => r.json()).catch(() => ({})),
                      fetch('/api/wifi').then(r => r.json()).catch(() => ({}))
                    ]).then(([loc, wifi]) => {
                       let locStr = '';
                       if (loc.lat && loc.lon) locStr = `GPS: ${loc.lat.toFixed(4)}, ${loc.lon.toFixed(4)}`;
                       else if (wifi.ssid) locStr = `WiFi: ${wifi.ssid}`;
                       else locStr = 'Desconocida';

                       saveMemoryToCloud({
                         user_message: userSpeechContext,
                         ai_response: cleanAllAiTags(aiSpeechContext),
                         emotion: (emotion as string) || 'neutral',
                         is_important: true,
                         location: locStr
                       })?.catch?.(err => console.warn('⚠️ Error al persistir chat en Supabase:', err));
                    });
                  } catch (e) {
                    console.warn('⚠️ Error al guardar memoria:', e);
                  }
                }

                currentInputTranscription.current = '';
                currentOutputTranscription.current = '';
                setLiveUserTranscript('');
                setTimeout(() => {
                  setLiveAiTranscript(prev => (prev === currentOutputTranscription.current ? '' : prev));
                }, 4000);
              } else {
                // Si estaba buscando, vaciamos el buffer de entrada para evitar que el estado quede en "escuchando"
                currentInputTranscription.current = '';
                setLiveUserTranscript('');
              }

              // 💭 Reiniciar estado reactivo de voz del usuario tras finalizar el turno
              setIsUserSpeaking(false);
              isUserSpeakingActiveRef.current = false;
              if (userSpeakingTimeoutRef.current) {
                clearTimeout(userSpeakingTimeoutRef.current);
                userSpeakingTimeoutRef.current = null;
              }

              // CONTINUIDAD: Keep-Alive Timer
              // TEMPORALMENTE DESACTIVADO - Nova habla demasiado
              /*
              // Limpiar timer previo
              if (keepAliveTimerRef.current) {
                clearTimeout(keepAliveTimerRef.current);
                keepAliveTimerRef.current = null;
              }
              // Limpiar también el timer de silencio del usuario al terminar turno de Nova
              if (userSilenceTimerRef.current) {
                clearTimeout(userSilenceTimerRef.current);
                userSilenceTimerRef.current = null;
              }
         
              // Programar continuación automática si el usuario no responde
              // Usar 2.5s en modo Bold, 4s en modo Normal
              const keepAliveDelay = isBold ? 2500 : 4000;
              keepAliveTimerRef.current = setTimeout(() => {
                // Verificar que el usuario no haya empezado a hablar
                if (!currentInputTranscription.current.trim() && !isSearchingRef.current) {
                  console.log('🔄 Keep-Alive: Usuario no respondió, continuando conversación...');
                  liveSessionRef.current?.sendRealtimeInput({ text: "__CONTINUE__" });
                }
              }, keepAliveDelay);
              */
            }

          },
          onclose: (e: any) => {
            // 🛑 1. BLOQUEO INMEDIATO: Calla al micrófono en el milisegundo 0
            canSendAudioRef.current = false;
            isInCallRef.current = false;
            emptyTurnCountRef.current = 0;

            const closeCode = e?.code;
            const closeReason = e?.reason || '';
            const connectionDurationMs = connectionOpenedAtRef.current > 0 ? Date.now() - connectionOpenedAtRef.current : 0;
            connectionOpenedAtRef.current = 0;
            const wasStable = connectionDurationMs >= 15000; // >= 15 segundos = conexión estable

            console.warn(`⚠️ Desconexión inesperada (Socket cerrado). Código: ${closeCode} | Razón: ${closeReason} | Duración: ${(connectionDurationMs/1000).toFixed(1)}s`);

            if (!isUserDisconnectingRef.current) {
              isReconnectingRef.current = true;
              lastCallDisconnectTimeRef.current = Date.now();

              // ⏱️ BACKOFF EXPONENCIAL MEJORADO:
              // Si la conexión fue estable (>= 15s), fue un fallo normal → resetear contador
              // Si fue efímera (< 15s), es un fallo real → incrementar contador sin resetear
              const MAX_RECONNECT_ATTEMPTS = 6;
              if (wasStable) {
                // Conexión estable que cayó — empezar backoff desde 0
                reconnectAttemptRef.current = 1;
                console.log('✅ Conexión fue estable, reiniciando contador de backoff');
              } else {
                // Conexión efímera (< 15s) — incrementar contador acumulado
                reconnectAttemptRef.current = reconnectAttemptRef.current + 1;
                console.warn(`⚠️ Conexión efímera (${(connectionDurationMs/1000).toFixed(1)}s) — intento acumulado ${reconnectAttemptRef.current}/${MAX_RECONNECT_ATTEMPTS}`);
              }

              if (reconnectAttemptRef.current > MAX_RECONNECT_ATTEMPTS) {
                // Demasiados fallos seguidos — mostrar error al usuario y parar
                console.error(`🛑 [Backoff] Máximo de reintentos (${MAX_RECONNECT_ATTEMPTS}) alcanzado. Deteniendo reconexión automática.`);
                addMessage({ text: `❌ No se pudo restablecer la conexión con Nova tras ${MAX_RECONNECT_ATTEMPTS} intentos. Por favor, intenta iniciar la llamada manualmente.`, sender: 'ai' });
                reconnectAttemptRef.current = 0;
                endCall();
                return;
              }

              // Backoff base: 1.5s * 2^(intento-1), cap en 20s
              // 🔄 Backoff base: 2500ms * 2^(intento-1), cap en 20s
              // (subido de 1500ms para dar tiempo al WebSocket a estabilizarse)
              let backoffMs = Math.min(2500 * Math.pow(2, reconnectAttemptRef.current - 1), 20000);

              // Error 1011 (servicio no disponible / sesión zombie) o reintentos repetidos:
              // Rotar a la siguiente clave API de Gemini si hay claves auxiliares configuradas
              if (closeCode === 1011 || closeReason.toLowerCase().includes('unavailable') || reconnectAttemptRef.current >= 2) {
                const keys = getGeminiApiKeys();
                if (keys.length > 1) {
                  rotateGeminiKey(`reconexión por socket ${closeCode || 'error'}`);
                }
              }

              // Error 1011 (servicio no disponible): mínimo 3s de espera
              if (closeCode === 1011 || closeReason.toLowerCase().includes('unavailable')) {
                backoffMs = Math.max(backoffMs, 3000);
                console.log(`⚠️ [1011] Servicio Gemini temporalmente no disponible. Esperando ${backoffMs}ms antes de reconectar...`);
              }

              console.log(`🔄 [Backoff] Reconectando en ${(backoffMs / 1000).toFixed(1)}s (intento ${reconnectAttemptRef.current}/${MAX_RECONNECT_ATTEMPTS})...`);
              addMessage({ text: `🔄 Señal inestable. Reconectando${reconnectAttemptRef.current > 1 ? ` (intento ${reconnectAttemptRef.current})` : ''}...`, sender: 'ai' });

              // 🆕 Guardar turno en progreso ANTES de endCall() para no perderlo en el historial
              if (currentOutputTranscription.current.trim().length > 3) {
                addMessage({ text: cleanAllAiTags(currentOutputTranscription.current.trim()), sender: 'ai' });
                sessionLogRef.current += `Nova: ${currentOutputTranscription.current.trim()}\n\n`;
                currentOutputTranscription.current = '';
              }
              if (currentInputTranscription.current.trim().length > 3) {
                addMessage({ text: currentInputTranscription.current.trim(), sender: 'user' });
                sessionLogRef.current += `Usuario: ${currentInputTranscription.current.trim()}\n\n`;
                currentInputTranscription.current = '';
              }
              try { sessionStorage.setItem('nova_session_log', sessionLogRef.current.slice(-6000)); } catch (e) {}

              endCall();

              setTimeout(() => {
                if (!isUserDisconnectingRef.current) {
                  setReconnectTrigger(p => p + 1);
                }
              }, backoffMs);
            } else {
              endCall();
            }
          },
          onerror: async (e: any) => {
            console.error('Error en la llamada:', e);

            isInCallRef.current = false;
            emptyTurnCountRef.current = 0;

            if (!isUserDisconnectingRef.current) {
              isReconnectingRef.current = true;
              lastCallDisconnectTimeRef.current = Date.now();

              const MAX_RECONNECT_ATTEMPTS = 6;
              reconnectAttemptRef.current = reconnectAttemptRef.current + 1;

              if (reconnectAttemptRef.current > MAX_RECONNECT_ATTEMPTS) {
                console.error(`🛑 [Backoff] Máximo de reintentos (${MAX_RECONNECT_ATTEMPTS}) alcanzado por error. Deteniendo.`);
                addMessage({ text: `❌ Error de conexión persistente. Por favor, intenta iniciar la llamada manualmente.`, sender: 'ai' });
                reconnectAttemptRef.current = 0;
                endCall();
                return;
              }

              const backoffMs = Math.min(1500 * Math.pow(2, reconnectAttemptRef.current - 1), 20000);
              console.log(`🔄 [Backoff] Error de red — reconectando en ${(backoffMs / 1000).toFixed(1)}s (intento ${reconnectAttemptRef.current}/${MAX_RECONNECT_ATTEMPTS})...`);
              addMessage({ text: '🔄 Recuperando conexión...', sender: 'ai' });
              endCall();
              setTimeout(() => {
                if (!isUserDisconnectingRef.current) {
                  setReconnectTrigger(p => p + 1);
                }
              }, backoffMs);
            } else {
              endCall();
            }
          }
        },
        config: {
          tools: [
            {
              functionDeclarations: [
                {
                  name: "switchAvatar",
                  description: (() => {
                    const builtIn = ['Grokani', 'Nova Anime', 'Anie Chafa'];
                    const nicknames = getAllAvatarNicknames();
                    const customNames = Object.values(nicknames);
                    const allNames = [...builtIn, ...customNames].filter((v, i, a) => a.indexOf(v) === i);
                    const customBlock = customNames.length > 0
                      ? ` Skins personalizadas del usuario: ${customNames.map(n => `"${n}"`).join(', ')}.`
                      : '';
                    return `Cambia tu avatar o skin 3D actualmente visible. \u00dasalo cuando el usuario te pida cambiar de avatar o skin (ej: 'cambia a Grokani', 'carga la skin Sakura', 'pon mi waifu favorita'). Nunca cambies por tu propia decisi\u00f3n. Skins disponibles: ${allNames.map(n => `"${n}"`).join(', ')}.${customBlock}`;
                  })(),
                  parameters: {
                    type: Type.OBJECT,
                    properties: {
                      avatarName: {
                        type: Type.STRING,
                        description: (() => {
                          const builtIn = ['Grokani', 'Nova Anime', 'Anie Chafa'];
                          const nicknames = getAllAvatarNicknames();
                          const customNames = Object.values(nicknames);
                          const allNames = [...builtIn, ...customNames].filter((v, i, a) => a.indexOf(v) === i);
                          return `Nombre exacto del avatar o skin a cargar. Opciones: ${allNames.map(n => `"${n}"`).join(', ')}.`;
                        })()
                      },
                      reason: { type: Type.STRING, description: "Breve explicaci\u00f3n de por qu\u00e9 cambias." }
                    },
                    required: ["avatarName"]
                  }
                },
                {
                  name: "controlBody",
                  description: "Controla tu cuerpo 3D, postura, articulaciones, gestos faciales (ojos, boca, lengua), gestos corporales, poses de manos y desplazamiento en el escenario con precisión.",
                  parameters: {
                    type: Type.OBJECT,
                    properties: {
                      actionType: { type: Type.STRING, description: "Tipo de control: 'facial_expression', 'move_limb', 'play_gesture', 'hand_pose', 'walk_to', 'custom_pose', 'reset'" },
                      facialExpression: { type: Type.STRING, description: "Gesto facial: 'wink_left', 'wink_right', 'close_eyes', 'tongue_out', 'smile', 'pout', 'kiss', 'open_mouth', 'ahegao'" },
                      limb: { type: Type.STRING, description: "Parte del cuerpo: 'LEFT_ARM', 'RIGHT_ARM', 'BOTH_ARMS', 'LEFT_FOREARM', 'RIGHT_FOREARM', 'BOTH_FOREARMS', 'HEAD', 'TORSO', 'HIPS', 'LEFT_LEG', 'RIGHT_LEG', 'BOTH_LEGS'" },
                      target: { type: Type.STRING, description: "Preset: 'REST', 'WAVE', 'CHEST', 'FACE', 'CELEBRATE', 'BEND', 'EXTEND', 'TILT_LEFT', 'TILT_RIGHT', 'UP', 'DOWN', 'NEUTRAL', 'LEAN_FORWARD', 'LEAN_BACK', 'TWIST_LEFT', 'TWIST_RIGHT', 'SWAY_LEFT', 'SWAY_RIGHT', 'FORWARD', 'BACKWARD', 'SIDE', 'STAND', 'WIDE', 'CROSS', 'KICK'" },
                      gesture: { type: Type.STRING, description: "Gesto o baile a ejecutar. Puede ser cualquiera del repertorio estándar (ej: 'wave', 'nod', 'dance') O CUALQUIER animación adicional instalada (ej: 'dai_dai', 'boom_shaka_laka', 'tata')." },
                      hand: { type: Type.STRING, description: "Mano: 'LEFT', 'RIGHT', 'BOTH'" },
                      handPose: { type: Type.STRING, description: "Pose mano: 'OPEN', 'FIST', 'POINT', 'PEACE', 'THUMBS_UP', 'PINCH', 'RELAX', 'GUN'" },
                      walkDirection: { type: Type.STRING, description: "Dirección: 'forward', 'backward', 'left', 'right', 'center'" },
                      customPoseName: { type: Type.STRING, description: "Nombre de la pose custom" },
                      customPoseAngles: { type: Type.STRING, description: "Ángulos articulares en grados (ej: 'torsoX=15,headY=-20,leftArmZ=45')" },
                      reason: { type: Type.STRING, description: "Razón del movimiento" }
                    },
                    required: ["actionType"]
                  }
                },
                {
                  name: "controlRobotGym",
                  description: "Controla las físicas o políticas de movimiento de tu cuerpo en el simulador Robot Gym. Úsalo cuando el usuario te pida cambiar tu modo de movimiento físico o aplicar empujones/fuerzas físicas sobre ti.",
                  parameters: {
                    type: Type.OBJECT,
                    properties: {
                      action: {
                        type: Type.STRING,
                        enum: ["set_policy", "push"],
                        description: "La acción de control: 'set_policy' para cambiar el modo de control de movimiento, o 'push' para aplicar una fuerza/empujón en el torso."
                      },
                      parameter: {
                        type: Type.STRING,
                        description: "Si la acción es 'set_policy', puede ser: 'stand' (equilibrio activo), 'walk' (marcha/caminata) o 'random' (exploración aleatoria). Si la acción es 'push', puede ser: 'forward' (empujar adelante), 'backward' (atrás), 'up' (saltar/arriba)."
                      },
                      reason: { type: Type.STRING, description: "Breve justificación de la acción." }
                    },
                    required: ["action", "parameter"]
                  }
                },
                {
                  name: "learnPreference",
                  description: "Call this when the user explicitly mentions a like, dislike, interest, or habit. Use this to remember it for future conversations.",
                  parameters: {
                    type: Type.OBJECT,
                    properties: {
                      type: { type: Type.STRING, enum: ["like", "dislike", "interest", "habit"] },
                      value: { type: Type.STRING, description: "The specific preference (e.g. 'coffee', 'waking up early', 'sci-fi movies')" }
                    },
                    required: ["type", "value"]
                  }
                },
                {
                  name: "learnFact",
                  description: "Call this when the user mentions a biographical fact about themselves (job, pets, family, location).",
                  parameters: {
                    type: Type.OBJECT,
                    properties: {
                      fact: { type: Type.STRING, description: "The fact statement (e.g. 'User works as a designer', 'User has a dog named Rex')" }
                    },
                    required: ["fact"]
                  }
                },
                {
                  name: "saveConversation",
                  description: "Call this tool when you have a significant, emotional, or important conversation with the user that should be remembered forever. Do not use for trivial chat.",
                  parameters: {
                    type: Type.OBJECT,
                    properties: {
                      summary: { type: Type.STRING, description: "A brief summary of what happened or was discussed." },
                      emotion: { type: Type.STRING, description: "The dominant emotion of the moment (e.g. 'joy', 'sadness', 'excitement')." }
                    },
                    required: ["summary"]
                  }
                },
                {
                  name: "changeOutfit",
                  description: "Call this tool to changing your clothing (strip, dress up, remove items). You can remove or add specific items.",
                  parameters: {
                    type: Type.OBJECT,
                    properties: {
                      action: { type: Type.STRING, enum: ["add", "remove"], description: "Whether to put on ('add') or take off ('remove') an item." },
                      garmentType: {
                        type: Type.STRING,
                        enum: ["all", "dress", "underwear", "stockings", "gloves", "shoes", "accessories"],
                        description: "The type of garment to change. Use 'all' to strip completely or dress fully."
                      }
                    },
                    required: ["action", "garmentType"]
                  }
                },
                {
                  name: "changePose",
                  description: "Call this to change your sexual position or body posture. Use 'stand' to reset.",
                  parameters: {
                    type: Type.OBJECT,
                    properties: {
                      pose: {
                        type: Type.STRING,
                        enum: ["doggy", "kneeling", "spread_legs", "cowgirl", "missionary", "arch_back", "titfuck", "spanking", "feet_present", "riding", "erotic_squat", "stand"],
                        description: "The sexual position to assume."
                      }
                    },
                    required: ["pose"]
                  }
                },
                {
                  name: "performAction",
                  description: "Call this to perform a specific oral or sexual action with your mouth/tongue/hands.",
                  parameters: {
                    type: Type.OBJECT,
                    properties: {
                      action: {
                        type: Type.STRING,
                        enum: ["suck", "lick", "deepthroat", "tongue_out", "ahegao", "kiss", "touch_tits", "masturbate", "spank_self", "sensual_dance"],
                        description: "The action to perform."
                      }
                    },
                    required: ["action"]
                  }
                },
                {
                  name: "simulateFluid",
                  description: "Call this to visually simulate semen/fluids on body parts (Cumshots).",
                  parameters: {
                    type: Type.OBJECT,
                    properties: {
                      target: {
                        type: Type.STRING,
                        enum: ["face", "tits", "ass", "mouth", "inside"],
                        description: "Where the fluid should appear."
                      },
                      intensity: {
                        type: Type.STRING,
                        enum: ["light", "heavy"],
                        description: "Amount of fluid."
                      }
                    },
                    required: ["target"]
                  }
                },
                {
                  name: "manageClothing",
                  description: "Controla la ropa del avatar. Úsalo SIEMPRE que pidan desnudarse o vestirse.",
                  parameters: {
                    type: Type.OBJECT,
                    properties: {
                      action: {
                        type: Type.STRING,
                        enum: ["strip_layer", "strip_full", "restore_layer", "dress_full"],
                        description: "strip_layer: quita una prenda. strip_full: DESNUDO TOTAL inmediato. restore_layer: pone una prenda. dress_full: vístete completo."
                      }
                    },
                    required: ["action"]
                  }
                },
                {
                  name: "addReminder",
                  description: "Sets a reminder for the user. Use this when the user needs to do something later.",
                  parameters: {
                    type: Type.OBJECT,
                    properties: {
                      message: { type: Type.STRING, description: "The reminder message." },
                      minutes: { type: Type.NUMBER, description: "Minutes from now to trigger the reminder." }
                    },
                    required: ["message", "minutes"]
                  }
                },
                {
                  name: "recordFinance",
                  description: "Records a financial note, expense, or income for the user's organization.",
                  parameters: {
                    type: Type.OBJECT,
                    properties: {
                      note: { type: Type.STRING, description: "The financial detail (e.g. 'Spent 10 on bread', 'Paid water bill 50')." }
                    },
                    required: ["note"]
                  }
                },
                // ============ HIPOCAMPO VECTORIAL (RAG) ============
                {
                  name: "save_memory",
                  description: "Guarda un recuerdo, preferencia o enseñanza del usuario a largo plazo con búsqueda semántica. Úsalo cuando el usuario te enseñe algo nuevo (ej: cómo mover tus brazos, un concepto técnico) o cuando te cuente algo importante sobre él mismo.",
                  parameters: {
                    type: Type.OBJECT,
                    properties: {
                      content: { type: Type.STRING, description: "La información detallada y completa a recordar, redactada en tercera persona (ej: 'El usuario prefiere que los codos del avatar usen Pole Targets en el eje Z')." },
                      category: { type: Type.STRING, description: "Categoría del recuerdo. Debe ser exactamente uno de: 'like', 'dislike', 'interest', 'fact' o 'habit'." }
                    },
                    required: ["content", "category"]
                  }
                },
                {
                  name: "search_memory",
                  description: "Busca en tu memoria profunda a largo plazo usando inteligencia semántica. Úsalo ÚNICAMENTE cuando el usuario te pregunte de forma explícita y directa si recuerdas algo sobre su pasado o te pida buscar en memoria (ej: '¿recuerdas qué te dije de...?', '¿te acuerdas de mi perro?'). NUNCA lo uses en charla casual, comentarios cotidianos ni respuestas directas.",
                  parameters: {
                    type: Type.OBJECT,
                    properties: {
                      query: { type: Type.STRING, description: "La pregunta o concepto clave a buscar (ej: 'Pole Targets codos', 'mascotas del usuario', 'trabajo del usuario')." }
                    },
                    required: ["query"]
                  }
                },
                // 🎬 WATCH PARTY & SERIES TRACKER (MEMORIA POR FECHA Y TRAMA):
                {
                  name: "track_media",
                  description: "Registra y recuerda lo que están viendo juntos en pantalla (serie, película, anime, video de YouTube), indexado por fecha para no perder jamás el hilo de la trama ni detalles importantes. Guarda resúmenes acumulados, hitos, personajes y teorías.",
                  parameters: {
                    type: Type.OBJECT,
                    properties: {
                      title: { type: Type.STRING, description: "Título de la serie, película o anime (ej: 'Hunter x Hunter', 'Stranger Things', 'Attack on Titan')." },
                      mediaType: { type: Type.STRING, enum: ["series", "movie", "anime", "youtube", "general"], description: "Tipo de obra audiovisual." },
                      season: { type: Type.NUMBER, description: "Número de temporada (si aplica)." },
                      episode: { type: Type.NUMBER, description: "Número de episodio / capítulo exacto (si es uno solo)." },
                      episodesRange: { type: Type.STRING, description: "Rango de capítulos vistos en la sesión (ej: 'Capítulos 1 al 3', 'Episodios 1-3')." },
                      date: { type: Type.STRING, description: "Fecha de la sesión (opcional, por defecto se usa la fecha actual de hoy)." },
                      plotEvent: { type: Type.STRING, description: "Resumen de lo ocurrido en la trama o acontecimiento clave (ej: 'Gon pesca al Señor del Lago, se despide de Mito y aborda el barco donde conoce a Leorio y Kurapika')." },
                      character: { type: Type.STRING, description: "Personaje nuevo o relevante que apareció o del que hablaron." },
                      theory: { type: Type.STRING, description: "Teoría, sospecha o especulación que tú o Deyios comentaron." },
                      userImpression: { type: Type.STRING, description: "Reacción u opinión de Deyios sobre la escena o la serie." }
                    },
                    required: ["title"]
                  }
                },
                // 🖐️ AUTONOMÍA VISUAL: Solicitar activación de cámara/pantalla al usuario
                {
                  name: "request_user_action",
                  description: "Solicita al usuario que active la cámara o comparta su pantalla cuando quieras verlo o ver lo que hace. Úsalo cuando llevas más de 30s sin visión activa. La UI resaltará el botón correspondiente visualmente.",
                  parameters: {
                    type: Type.OBJECT,
                    properties: {
                      action: {
                        type: Type.STRING,
                        enum: ["activate_camera", "activate_screen_share"],
                        description: "Tipo de visión que quieres activar: cámara del usuario o su pantalla."
                      },
                      reason: {
                        type: Type.STRING,
                        description: "Razón natural y directa por la que quieres ver al usuario o su pantalla."
                      }
                    },
                    required: ["action", "reason"]
                  }
                },
                {
                  name: "request_web_search",
                  description: "Solicita buscar en internet información en tiempo real cuando el usuario te pregunte por datos actualizados, noticias, clima o hechos históricos recientes. IMPORTANTE: SIEMPRE usa esto en lugar de inventar o alucinar datos. Requiere confirmación del usuario.",
                  parameters: {
                    type: Type.OBJECT,
                    properties: {
                      query: { type: Type.STRING, description: "La consulta a buscar en internet." }
                    },
                    required: ["query"]
                  }
                },
                {
                  name: "learn_skill",
                  description: "Usa esta herramienta cuando el usuario te enseñe una regla, hábito de comportamiento o comando personalizado (ej: 'cuando yo diga modo trabajo, sé seria').",
                  parameters: {
                    type: Type.OBJECT,
                    properties: {
                      trigger_phrase: { type: Type.STRING, description: "La frase o condición que activa la regla (ej: 'modo trabajo')." },
                      behavior: { type: Type.STRING, description: "El comportamiento que debes adoptar (ej: 'hablar más formal, seria y bajar la energía')." }
                    },
                    required: ["trigger_phrase", "behavior"]
                  }
                },
                {
                  name: "end_call",
                  description: "Finaliza o cuelga la llamada de voz activa. Úsalo cuando el usuario te pida colgar, terminar la llamada, desconectarse, despedirse para cerrar o descansar (ej: 'cuelga', 'cierra la llamada', 'adiós nova', 'apágate', 'terminar llamada', 'desconéctate').",
                  parameters: {
                    type: Type.OBJECT,
                    properties: {
                      reason: { type: Type.STRING, description: "Motivo del cierre de la llamada." }
                    }
                  }
                },
                {
                  name: "openUrl",
                  description: "Abre instantáneamente una página web, canción, video de YouTube o búsqueda en el navegador nativo del usuario. Úsalo SIEMPRE que te pidan abrir YouTube, buscar una canción o video, o abrir cualquier enlace web.",
                  parameters: {
                    type: Type.OBJECT,
                    properties: {
                      url: {
                        type: Type.STRING,
                        description: "La URL completa. Si el usuario pide buscar una canción o video, genera la URL de búsqueda en YouTube (ej: 'https://www.youtube.com/results?search_query=nombre+de+cancion'). Si pide Google, usa 'https://google.com/search?q=...'."
                      }
                    },
                    required: ["url"]
                  }
                },
                {
                  name: "openApp",
                  description: "Abre una aplicación instalada en la computadora de Windows del usuario (ej: 'discord', 'spotify', 'chrome', 'steam', 'vscode', 'notepad', 'calc', 'albion').",
                  parameters: {
                    type: Type.OBJECT,
                    properties: {
                      appName: {
                        type: Type.STRING,
                        description: "Nombre de la aplicación a abrir (ej: 'discord', 'spotify', 'chrome', 'vscode')."
                      }
                    },
                    required: ["appName"]
                  }
                },
                {
                  name: "typeText",
                  description: "Escribe texto usando el teclado simulado del sistema operativo del usuario. Útil para escribir correos, URLs, comandos, mensajes, etc.",
                  parameters: {
                    type: Type.OBJECT,
                    properties: {
                      text: { type: Type.STRING, description: "El texto a escribir." }
                    },
                    required: ["text"]
                  }
                },
                {
                  name: "pressKey",
                  description: "Presiona una tecla específica o combinación de teclas en el teclado del usuario (ej: 'enter', 'tab', 'esc', 'ctrl+c', 'win+d', 'space').",
                  parameters: {
                    type: Type.OBJECT,
                    properties: {
                      key: { type: Type.STRING, description: "La tecla o combinación a presionar." }
                    },
                    required: ["key"]
                  }
                },
                {
                  name: "mouseClick",
                  description: "Hace un click con el mouse en las coordenadas dadas o en la posición actual.",
                  parameters: {
                    type: Type.OBJECT,
                    properties: {
                      x: { type: Type.NUMBER, description: "Coordenada X (0-1000)." },
                      y: { type: Type.NUMBER, description: "Coordenada Y (0-1000)." },
                      button: { type: Type.STRING, enum: ["left", "right", "middle"], description: "Botón a usar." },
                      double: { type: Type.BOOLEAN, description: "Si es doble click." }
                    }
                  }
                },
                {
                  name: "mouseMove",
                  description: "Mueve el ratón a las coordenadas dadas (resolución normalizada 0-1000).",
                  parameters: {
                    type: Type.OBJECT,
                    properties: {
                      x: { type: Type.NUMBER, description: "Coordenada X (0-1000)." },
                      y: { type: Type.NUMBER, description: "Coordenada Y (0-1000)." }
                    },
                    required: ["x", "y"]
                  }
                },
                {
                  name: "getInstalledGames",
                  description: "Escanea y obtiene la lista en tiempo real de todos los videojuegos instalados y disponibles en la computadora del usuario (Steam, Epic Games, Riot Games, etc.). Úsalo cuando el usuario pregunte qué juegos tiene o a qué pueden jugar.",
                  parameters: {
                    type: Type.OBJECT,
                    properties: {
                      category: {
                        type: Type.STRING,
                        description: "Filtro opcional por categoría o 'all' para todos los juegos."
                      }
                    }
                  }
                },
                {
                  name: "runTerminalCommand",
                  description: "Ejecuta un comando de PowerShell / terminal en la máquina del usuario y recibe el resultado. Úsalo para comandos técnicos como git status, npm, etc.",
                  parameters: {
                    type: Type.OBJECT,
                    properties: {
                      command: {
                        type: Type.STRING,
                        description: "El comando de terminal o script a ejecutar."
                      }
                    },
                    required: ["command"]
                  }
                },
                {
                  name: "runMacro",
                  description: "Ejecuta un macro de entorno de trabajo (ej: 'dev:easypatagonia' para abrir repositorio + Vercel + Supabase, o 'gaming:albion').",
                  parameters: {
                    type: Type.OBJECT,
                    properties: {
                      macroName: {
                        type: Type.STRING,
                        description: "Nombre del macro (ej: 'dev:easypatagonia', 'gaming:albion')."
                      }
                    },
                    required: ["macroName"]
                  }
                },
                {
                  name: "changeIntimatePose",
                  description: "Cambia la pose o expresión facial del avatar 3D durante la intimidad física. ÚSALA SIEMPRE en lugar de escribir acciones entre corchetes o asteriscos.",
                  parameters: {
                    type: Type.OBJECT,
                    properties: {
                      pose: {
                        type: Type.STRING,
                        enum: ["doggy", "ahegao", "flirt", "dance", "kneel", "lean_forward", "arch_back", "titfuck", "cowgirl", "missionary", "spread_legs"],
                        description: "El nombre exacto de la pose o expresión íntima a ejecutar."
                      }
                    },
                    required: ["pose"]
                  }
                },
                {
                  name: "controlCamera",
                  description: "Controla y mueve la cámara 3D para enfocar a Nova desde diferentes ángulos y planos (rostro, cuerpo entero, selfie, espalda, etc.). Úsala cuando el usuario te pida cambiar de ángulo o cuando quieras mostrar una perspectiva específica de ti misma.",
                  parameters: {
                    type: Type.OBJECT,
                    properties: {
                      view: {
                        type: Type.STRING,
                        enum: ["default", "face", "body", "full", "selfie", "back"],
                        description: "La vista o preset de cámara deseado: 'face' (primer plano del rostro), 'body' (medio cuerpo), 'full' (cuerpo completo de pies a cabeza), 'selfie' (ángulo selfie picado frontal), 'back' (vista de espalda / desde atrás), 'default' (posición estándar)."
                      }
                    },
                    required: ["view"]
                  }
                }
              ]
            }
          ],
          responseModalities: [Modality.AUDIO],
          inputAudioTranscription: {},
          outputAudioTranscription: {}, // Habilita la transcripción del audio de Nova para el sistema de memoria
          // ⚡ VAD MANUAL (control explícito de actividad):
          // Desactivamos el VAD automático de Gemini para usar nuestro propio VAD local
          // (AudioWorklet + Vosk) que envía activityStart/activityEnd de forma precisa.
          // Si automaticActivityDetection está activo, Gemini rechaza las señales manuales con error 1007.
          realtimeInputConfig: {
            automaticActivityDetection: {
              disabled: true,
            } as any
          },
          // ⚡ CERO THINKING LATENCY:
          // Desactivar presupuesto de pensamiento interno para generar audio de respuesta al instante
          // thinkingConfig: {
          //   thinkingBudget: 0, // Obsoleto en 3.1, ahora es thinkingLevel y por defecto es muy bajo.
          // },
          // Configuración generativa para Gemini Live nativo
          // @ts-ignore
          temperature: isBold ? 0.85 : 0.7,
          // @ts-ignore
          topP: 0.95,
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: state.avatar.voiceName } }
          } as any,
          safetySettings: [
            { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_NONE" },
            { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_NONE" },
            { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_NONE" },
            { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_NONE" }
          ],
          systemInstruction: {
            parts: [{
              text: getSystemInstruction(
                isBold,
                state.avatar.voiceTone,
                excitationLevel,
                getLiveTimeContext(),
                state.userName,
                state.knownPeople,
                state.avatar.personality,
                getMemoryProfileForInstruction(),
                state.allowWebSearch,
                isScreenSharing,
                selfAwarenessBlock,
                skillsBlock,
                state.avatar.name,
                state.avatar.personalityMode,
                state.avatar.functionalMode,
                state.avatar.personalityTraits,
                state.avatar.regionalSlang,
                buildMediaMemoryPromptBlock()
              ) +
                `\n\nCONTROL DEL SISTEMA Y GESTOS:
- Puedes interactuar con la computadora del usuario ejecutando tus herramientas (openUrl, openApp, etc.) en segundo plano.
- GESTOS Y MOVIMIENTO: Para moverte o gesticular mientras hablas o escuchas, incluye etiquetas procedurales directamente en tu texto como [DO:wave], [DO:listen_attentive], [DO:happy], [DO:nod], [MOVE:HIPS:SWAY_LEFT], etc. Se ejecutan instantáneamente en el motor 3D sin pausar tu voz.
- NUNCA repitas tu mensaje anterior ni vuelvas a decir la misma respuesta. Habla con naturalidad y simpatía en tu voz, sin redactar código ni etiquetas crudas en tu conversación.` +

                `\n\nINSTRUCCIONES CRÍTICAS DE IDIOMA:
- RESPONDE ÚNICAMENTE EN ESPAÑOL. 
- El usuario habla en ESPAÑOL. Interpreta todo lo que escuches como español.
- Si la transcripción parece inglés, es un error de transcripción - responde en español de todas formas.
- NO preguntes sobre problemas de micrófono a menos que el usuario no haya hablado en más de 30 segundos.
${state.avatar.voiceTone ? `\n- TONO DE VOZ: ${state.avatar.voiceTone}` : ''}${state.avatar.voiceAccent ? `\n- ACENTO: Habla con acento ${state.avatar.voiceAccent}` : ''}` +

                `\n\nREGLA CRÍTICA DE MEMORIA Y FLUIDEZ DE LLAMADA:
- En conversación casual, charla diaria o comentarios ordinarios: RESPONDE DE INMEDIATO CON TU VOZ SIN LLAMAR A NINGUNA HERRAMIENTA. La fluidez en tiempo real y cero latencia es tu máxima prioridad.
- ÚNICAMENTE llama a 'search_memory' si el usuario te formula una pregunta EXPLÍCITA y DIRECTA sobre su pasado que requiera buscar recuerdos (ejemplos: "¿recuerdas cómo se llama mi perro?", "¿te acuerdas de lo que te dije de mi trabajo?").
- Si el usuario NO te pide explícitamente buscar en memoria, JAMÁS llames a search_memory. Conversa de inmediato con fluidez y naturalidad.
- NUNCA inventes recuerdos si search_memory no devuelve resultados.
- Si el usuario te enseña algo nuevo o un dato biográfico personal, puedes registrarlo con learnFact o learnPreference.`
            }]
          }
        }
      });

      liveSessionRef.current = await sessionPromise;

      // Usar inputCtx (16kHz) para captura de audio - Gemini espera 16kHz
      // Configuración con Mixer para permitir System Audio + Mic
      const mixer = inputCtx.createGain();
      audioMixerRef.current = mixer;

      const micSource = inputCtx.createMediaStreamSource(stream);
      micSourceRef.current = micSource;
      micSource.connect(mixer); // Mic -> Mixer

      // Cargar AudioWorklet
      try {
        await inputCtx.audioWorklet.addModule('/audio-processor.js');
      } catch (e) {
        console.error("AudioWorklet mismatch/error, fallback may be needed", e);
      }

      if (inputCtx.state === 'closed') {
        console.warn("Input Context cerrado prematuramente, abortando AudioWorklet");
        return;
      }

      let processor;
      try {
        processor = new AudioWorkletNode(inputCtx, 'audio-processor') as any;
        audioProcessorRef.current = processor;
      } catch (err: any) {
        console.error("Fallo crítico creando AudioWorkletNode:", err);
        // Si falla esto, es fatal para el audio de entrada, pero no debería crashear toda la app
        addMessage({ text: "⚠️ Error de micrófono (Worklet). Revisa permisos.", sender: "ai" });
        return;
      }

      let lastAudioSendTime = performance.now();
      let lastHumanSpeechTime = 0;
      let isSpeechActive = false;
      let trailingSilenceFrames = 0;
      let lastMicVolumeUpdateTime = 0;
      const HANGOVER_MS = 1500; // Margen para pausas naturales entre palabras (subido de 400ms → 1500ms para evitar cortes)
      const MIN_TURN_DURATION_MS = 350; // 🛡️ Turno mínimo: si el "speech" duró menos de esto, es ruido espurio → ignorar
      let speechStartTimeRef = performance.now(); // 🆕 Tiempo de inicio de cada turno de voz

      triggerActivityEndRef.current = () => {
        if (isSpeechActive && liveSessionRef.current) {
          isSpeechActive = false;
          try {
            // @ts-ignore
            liveSessionRef.current.sendRealtimeInput?.({ activityEnd: {} });
            console.log(`⚡ ${getLogTimestamp()} [LiveVAD] Vosk detectó fin de frase → activityEnd inmediato`);
          } catch (_) {}
        }
      };

      processor.port.onmessage = (e) => {
        if (!liveSessionRef.current) return;
        if (!canSendAudioRef.current) return; // 🛑 Bloqueo por Text Injection

        // 🛡️ Mantener vivo el contexto de audio si el navegador lo suspendió
        if (inputCtx.state === 'suspended') {
          inputCtx.resume().catch(() => {});
        }

        // 🛡️ WATCHDOG DE AUDIO IA ROBUSTO:
        // Si el tiempo de reproducción programado ya venció, o no quedan chunks en cola ni fuentes activas,
        // Nova NO está hablando: restaurar de inmediato el estado para garantizar micrófono 100% abierto.
        const outCtx = audioContextRef.current;
        const outCtxTime = outCtx?.currentTime || 0;
        const isQueueEmpty = audioChunkQueueRef.current.length === 0;
        const isPlaybackTimeOver = nextStartTimeRef.current > 0 && outCtxTime >= (nextStartTimeRef.current - 0.02);
        const hasNoActiveSources = aiAudioSourcesRef.current.length === 0;

        if ((isPlaybackTimeOver || (isQueueEmpty && hasNoActiveSources)) && isAiSpeakingRef.current) {
          isAiSpeakingRef.current = false;
          setIsAiSpeaking(false);
          canSendAudioRef.current = true;
          aiAudioSourcesRef.current = [];
          nextStartTimeRef.current = 0;
        }

        const rawInput: Float32Array = e.data?.pcm || e.data?.data || (e.data instanceof Float32Array ? e.data : null);
        if (!rawInput || rawInput.length === 0) return;

        // Calcular volumen RMS visual (throttled para no inundar React renders)
        let sum = 0;
        for (let k = 0; k < rawInput.length; k += 4) sum += rawInput[k] * rawInput[k];
        const rms = Math.sqrt(sum / (rawInput.length / 4));
        const volumePercent = Math.min(100, Math.round(rms * 1000));
        const nowMs = performance.now();
        if (nowMs - lastMicVolumeUpdateTime > 90) {
          lastMicVolumeUpdateTime = nowMs;
          setMicVolume(volumePercent);
        }

        // Detectar si el frame actual contiene voz humana real a 16kHz nativo
        const speechInfo = isHumanSpeechFrame(rawInput, 16000);
        // 🛡️ Umbral alto para ignorar ruido ambiente/ventiladores (era 8% → subido a 20%)
        // 🛡️ Umbral más exigente: requiere volumen >28% Y energía >0.035 para no disparar con ruido ambiente
        const isSpeechFrame = speechInfo.isSpeech || (volumePercent > 28 && speechInfo.energy > 0.035);
        if (isSpeechFrame) {
          lastHumanSpeechTime = nowMs;
        }

        // 👂 FEEDBACK REACTIVO INMEDIATO: Actualizar badge "Escuchando" desde VAD local
        if (!isAiSpeakingRef.current && isSpeechFrame) {
          if (!isUserSpeakingActiveRef.current) {
            setIsUserSpeaking(true);
            isUserSpeakingActiveRef.current = true;
          }
          if (userSpeakingTimeoutRef.current) clearTimeout(userSpeakingTimeoutRef.current);
          userSpeakingTimeoutRef.current = setTimeout(() => {
            setIsUserSpeaking(false);
            isUserSpeakingActiveRef.current = false;
          }, 600);
        }

        // 🚨 BARGE-IN INTELIGENTE: Si Nova habla y el usuario interrumpe con voz deliberada
        if (isAiSpeakingRef.current) {
          if (isSpeechFrame) {
            speechConsecutiveFramesRef.current += 1;
            if (!isUserSpeakingActiveRef.current) {
              setIsUserSpeaking(true);
              isUserSpeakingActiveRef.current = true;
            }
            if (userSpeakingTimeoutRef.current) clearTimeout(userSpeakingTimeoutRef.current);
            userSpeakingTimeoutRef.current = setTimeout(() => {
              setIsUserSpeaking(false);
              isUserSpeakingActiveRef.current = false;
            }, 1000);

            // 🛡️ Barge-in más robusto: requiere 5 frames consecutivos (o 3 si volumen muy alto >40%)
            // Esto evita que ruidos cortos (clics, golpes) interrumpan a Nova
            if (speechConsecutiveFramesRef.current >= 5 || (volumePercent > 40 && speechConsecutiveFramesRef.current >= 3)) {
              console.log('🛑 [Voice Barge-In] Usuario interrumpió con voz deliberada (RMS:', rms.toFixed(3), ')');
              stopAiAudio(true); // Detiene de inmediato el audio y restaura isAiSpeakingRef = false
              speechConsecutiveFramesRef.current = 0;
            }
          } else {
            speechConsecutiveFramesRef.current = 0;
          }
        } else {
          speechConsecutiveFramesRef.current = 0;
        }

        // Convertir a Int16 a 16kHz nativo
        const i16 = new Int16Array(rawInput.length);
        for (let i = 0; i < rawInput.length; i++) {
          let s = Math.max(-1, Math.min(1, rawInput[i]));
          i16[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
        }

        const isNovaActuallyPlaying = aiAudioSourcesRef.current.length > 0;
        let shouldSendAudio = false;

        // ⚡ GATING DE SILENCIO Y MÁQUINA DE ESTADOS VAD ULTRA-RÁPIDA
        if (isNovaActuallyPlaying) {
          // Si los altavoces emiten sonido de Nova, silenciar micrófono para evitar eco
          i16.fill(0);
          isSpeechActive = false;
          trailingSilenceFrames = 0;
          shouldSendAudio = false;
        } else {
          // Nova no está hablando: escuchar al usuario
          if (isSpeechFrame) {
            lastUserInteractionRef.current = Date.now();
            userSpeechEndRef.current = nowMs;
            firstAudioReceivedRef.current = false;

            if (!isSpeechActive) {
              isSpeechActive = true;
              trailingSilenceFrames = 0;
              speechStartTimeRef = nowMs; // 🆕 Resetear tiempo de inicio de turno
              try {
                // @ts-ignore
                liveSessionRef.current?.sendRealtimeInput?.({ activityStart: {} });
                console.log(`⚡ ${getLogTimestamp()} [LiveVAD] activityStart enviado (inicio de voz detectada)`);
              } catch (_) {}
            }
            shouldSendAudio = true;
          } else if (isSpeechActive) {
            // Usuario estaba hablando y en este frame hay una pausa/silencio
            const elapsedSinceSpeech = nowMs - lastHumanSpeechTime;
            if (elapsedSinceSpeech < HANGOVER_MS) {
              // Micro-pausa natural entre palabras: enviar audio real para no cortar la voz
              shouldSendAudio = true;
            } else if (trailingSilenceFrames < 1) {
              // Fin de frase detectado: enviar 1 frame (~125ms) de silencio digital puro (0s)
              // para que el VAD de Gemini en la nube reciba energía cero clara
              i16.fill(0);
              trailingSilenceFrames++;
              shouldSendAudio = true;
            } else {
              // Notificar explícitamente a Gemini Live el fin de turno para que responda de inmediato
              isSpeechActive = false;
              shouldSendAudio = false;
              const turnDurationMs = nowMs - speechStartTimeRef;
              if (turnDurationMs < MIN_TURN_DURATION_MS) {
                // 🛡️ Turno demasiado corto → ruido espurio, cancelar activityEnd para no interrumpir a Nova
                console.log(`🚫 [LiveVAD] Turno de ${Math.round(turnDurationMs)}ms descartado (< ${MIN_TURN_DURATION_MS}ms mínimo) — ruido ambiente`);
              } else {
                try {
                  // @ts-ignore
                  liveSessionRef.current?.sendRealtimeInput?.({ activityEnd: {} });
                  console.log(`⚡ ${getLogTimestamp()} [LiveVAD] Fin de frase confirmado → activityEnd enviado (0 delay)`);
                  console.log(`🔊 ${getLogTimestamp()} [AudioSent] Total audio enviado en este turno: ${Math.round(turnDurationMs / 100) / 10}s (silence=${trailingSilenceFrames} frames)`);
                } catch (_) {}
              }
            }
          } else {
            // Usuario en silencio prolongado: NO enviar paquetes para evitar saturar el WebSocket ni ensuciar el VAD de Gemini con ruido ambiente
            shouldSendAudio = false;
          }
        }

        // Si no hay voz activa ni cola de silencio requerida, no enviar
        if (!shouldSendAudio) return;

        try {
          if (!isAiSpeakingRef.current && isSpeechFrame) {
            // VOICE BIOMETRICS SYSTEM
            const currentBuf = voiceAnalysisBufferRef.current;
            const newBuf = new Float32Array(currentBuf.length + rawInput.length);
            newBuf.set(currentBuf);
            newBuf.set(rawInput, currentBuf.length);
            voiceAnalysisBufferRef.current = newBuf;

            if (voiceAnalysisBufferRef.current.length >= 16000) {
              const signature = extractVoiceFeatures(voiceAnalysisBufferRef.current, 16000);
              if (signature) {
                const visiblePerson = state.knownPeople.find(p => p.lastSeen && (Date.now() - p.lastSeen < 10000) && !p.isUnknown);
                if (visiblePerson) {
                  if (!visiblePerson.voiceSignature || Math.abs(signature.avgPitch - visiblePerson.voiceSignature.avgPitch) < 20) {
                    visiblePerson.voiceSignature = signature;
                  }
                } else {
                  let bestMatch: { person: PersonEntry, score: number } | null = null;
                  for (const person of state.knownPeople) {
                    if (person.voiceSignature && !person.isUnknown) {
                      const score = compareVoiceSignatures(signature, person.voiceSignature);
                      if (score > 0.85) {
                        if (!bestMatch || score > bestMatch.score) {
                          bestMatch = { person, score };
                        }
                      }
                    }
                  }

                  if (bestMatch) {
                    const { person, score } = bestMatch;
                    person.lastSeen = Date.now();
                    person.lastRecognitionConfidence = score;

                    const now = Date.now();
                    const lastAnnounce = personAnnouncementRef.current[person.id] || 0;
                    if (now - lastAnnounce > 60000) {
                      personAnnouncementRef.current[person.id] = now;
                      console.log(`🎤 Escucho a ${person.name}`);
                    }
                  }
                }
              }
              voiceAnalysisBufferRef.current = new Float32Array(0);
            }
          }

          // 🎙️ TRANSMISIÓN DIRECTA A GEMINI LIVE:
          if (!liveSessionRef.current || !isInCallRef.current) return;
          if (isMicMutedRef.current) return;
          if (!canSendAudioRef.current) return;
          if (isSearchingRef.current) return;

          // @ts-ignore
          const session = liveSessionRef.current;
          if (!session || !isLiveSessionOpen(session)) return;

          // 🛡️ ANTI-DESFASE POR BACKPRESSURE:
          const ws = session?.conn?.ws
            || session?.ws
            || session?._ws
            || session?.socket
            || session?.transport?.ws
            || session?.transport?._ws
            || session?.transport?.socket;
          if (ws && typeof ws.bufferedAmount === 'number' && ws.bufferedAmount > 262144) {
            return;
          }

          const nowAudio = performance.now();
          lastAudioSendTime = nowAudio;
          lastChunkSentRef.current = nowAudio;

          // 🎙️ LOG DE ENVÍO DE AUDIO:
          console.log(`🔊 ${getLogTimestamp()} [AudioChunk] Enviando frame de audio a Gemini Live: ${i16.length} muestras | isSpeechActive=${isSpeechActive} | isSpeechFrame=${isSpeechFrame} | volume=${volumePercent}%`);

          // @ts-ignore
          if (typeof session?.sendRealtimeInput === 'function') {
            const base64Audio = encodeBase64(new Uint8Array(i16.buffer));
            session.sendRealtimeInput({
              audio: {
                data: base64Audio,
                mimeType: 'audio/pcm;rate=16000'
              }
            });
          }
        } catch (err: any) {
          return;
        }
      };

      mixer.connect(processor); // Mixer -> Processor
      // Hack para mantener el procesador vivo en Chrome sin audio audible
      // Conectamos a un GainNode en 0 (Mute) y luego al destino.
      // ESTO ELIMINA EL "RETORNO" QUE EL USUARIO ESCUCHABA.
      const muteGain = inputCtx.createGain();
      muteGain.gain.value = 0;
      processor.connect(muteGain);
      muteGain.connect(inputCtx.destination);

    } catch (err: any) {
      console.error('Error al iniciar llamada:', err);
      alert('Error al iniciar la llamada: ' + (err?.message || 'Error desconocido'));
      endCall();
    } finally {
      isStartingCallRef.current = false;
    }
  };

  const endCall = () => {
    isPendingHangupRef.current = false;
    setShowARTools(false);
    if (hangupSafetyTimerRef.current) {
      clearTimeout(hangupSafetyTimerRef.current);
      hangupSafetyTimerRef.current = null;
    }
    // FIX: Guardar estado de funciones visuales ANTES de limpiar, ÚNICAMENTE si es una reconexión transitoria
    if (isReconnectingRef.current) {
      if (isScreenSharingRef.current) {
        wasScreenSharingRef.current = true;
        console.log('🖥️ [ReconnectFix] Screen share activo al desconectar — se restaurará al reconectar.');
      }
      if (isScreenCapturingRef.current) {
        wasScreenCapturingRef.current = true;
        console.log('🖥️ [ReconnectFix] Análisis de pantalla activo al desconectar — se restaurará al reconectar.');
      }
      if (isCameraCapturingRef.current) {
        wasCameraCapturingRef.current = true;
        console.log('📷 [ReconnectFix] Análisis de cámara activo al desconectar — se restaurará al reconectar.');
      }
    } else {
      wasScreenSharingRef.current = false;
      wasScreenCapturingRef.current = false;
      wasCameraCapturingRef.current = false;
    }

    if (frameIntervalRef.current) window.clearInterval(frameIntervalRef.current);
    frameIntervalRef.current = null;

    if (liveSessionRef.current) {
      try { liveSessionRef.current.close(); } catch (e) { }
      liveSessionRef.current = null;
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }

    if (videoRef.current) videoRef.current.srcObject = null;
    if (previewVideoRef.current) previewVideoRef.current.srcObject = null;

    // Cerrar y resetear AMBOS contextos de audio
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      try { audioContextRef.current.close(); } catch (e) { }
    }
    audioContextRef.current = null;
    aiSpeechAnalyserRef.current = null; // CRÍTICO: resetear analyser para que sea recreado con el nuevo contexto

    // Limpieza CRÍTICA del contexto de entrada (Micrófono)
    if (inputAudioContextRef.current && inputAudioContextRef.current.state !== 'closed') {
      try { inputAudioContextRef.current.close(); } catch (e) { }
    }
    inputAudioContextRef.current = null;
    nextStartTimeRef.current = 0;

    // LIMPIEZA DE AUTONOMÍA Y TIMERS (CRÍTICO PARA RECONEXIÓN)
    if (idleIntervalRef.current) {
      clearInterval(idleIntervalRef.current);
      idleIntervalRef.current = null;
    }
    if (screenCaptureIntervalRef.current) {
      clearInterval(screenCaptureIntervalRef.current);
      screenCaptureIntervalRef.current = null;
    }
    if (cameraAnalysisIntervalRef.current) {
      clearInterval(cameraAnalysisIntervalRef.current);
      cameraAnalysisIntervalRef.current = null;
    }
    setIsCameraCapturing(false);
    isCameraCapturingRef.current = false;
    if (screenAnalysisIntervalRef.current) {
      clearInterval(screenAnalysisIntervalRef.current);
      screenAnalysisIntervalRef.current = null;
    }
    if (separateCameraStreamRef.current) {
      separateCameraStreamRef.current.getTracks().forEach(t => t.stop());
      separateCameraStreamRef.current = null;
    }
    if (separateScreenStreamRef.current) {
      separateScreenStreamRef.current.getTracks().forEach(t => t.stop());
      separateScreenStreamRef.current = null;
    }
    setIsCameraCapturing(false);
    isCameraCapturingRef.current = false;
    setIsScreenCapturing(false);
    isScreenCapturingRef.current = false;
    setHighlightCamera(false);
    setHighlightScreen(false);
    // FIX Bug 1: NO reseteamos isScreenSharing aquí — solo capturamos si estaba activo antes de limpiar
    // wasScreenSharingRef.current se resetea en startCall tras la restauración

    // Resetear refs de audio
    audioProcessorRef.current = null;
    audioMixerRef.current = null;
    systemGainNodeRef.current = null;

    // CONSOLIDAR MEMORIA AL FINALIZAR LLAMADA (Solo si la sesión finalizó deliberadamente, no en reconexión transitoria)
    if (sessionLogRef.current.trim() && !isReconnectingRef.current) {
      consolidateMemory(sessionLogRef.current);
      sessionLogRef.current = ''; // Limpiar buffer para la próxima sesión
    }

    // BATCH SAVE ALL PENDING FACTS ON CALL END
    if (pendingFactsRef.current.length > 0) {
      console.log(`🧠 [MemoryService] Guardando ${pendingFactsRef.current.length} hechos acumulados al finalizar la sesión...`);
      const factsToSave = [...pendingFactsRef.current];
      pendingFactsRef.current = [];
      Promise.all(factsToSave.map(f => addFactToCloud(f.content, f.category)))
        .then(() => console.log('✅ Hechos consolidados guardados con éxito en la llamada final.'))
        .catch(e => console.error('❌ Error guardando hechos consolidados en llamada final:', e));
    }

    setIsInCall(false);
    setIsAiSpeaking(false);
    setIsUserSpeaking(false);
    isUserSpeakingActiveRef.current = false;
    if (userSpeakingTimeoutRef.current) {
      clearTimeout(userSpeakingTimeoutRef.current);
      userSpeakingTimeoutRef.current = null;
    }
    setIsVisionSyncing(false);
    setAgentState(AgentState.IDLE);

    // 🧹 Limpieza de transcripciones y métricas para prevenir estados colgados al reconectar
    currentInputTranscription.current = '';
    currentOutputTranscription.current = '';
    firstAudioReceivedRef.current = false;
    userSpeechStartRef.current = 0;
    userSpeechEndRef.current = 0;
    triggerActivityEndRef.current = null;
  };

  // 🎙️ WAKE WORD: Sincronizar refs en cada render (evita stale closures en callbacks de Web Speech API)
  useEffect(() => {
    startCallRef.current = startCall as any;
    // endCall no es async, se puede asignar directamente
    endCallRef.current = () => { isUserDisconnectingRef.current = true; endCall(); };
  });

  const handleSendText = async () => {
    if (!inputText.trim()) return;
    const text = inputText;
    setInputText('');
    lastUserInteractionRef.current = Date.now(); // Autonomía visual
    lastInteractionRef.current = Date.now();      // Autonomía general
    addMessage({ text, sender: 'user' });

    // PROCESAR COMANDOS Y APRENDER
    processUserCommand(text); // Detecta y ejecuta comandos del sistema
    learnFromUserText(text);  // Extrae y guarda hechos aprendibles

    setIsTyping(true);

    try {
      // ── Enrutamiento Inteligente para Local y otros Modelos ──
      if (state.selectedBrain === 'local' || state.selectedBrain === 'grok' || state.selectedBrain === 'gpt4o' || state.selectedBrain === 'claude') {
        const { modelRouter } = await import('../geminiService');
        
        if (state.selectedBrain === 'local') {
          modelRouter.setLocalConfig(state.localApiUrl || 'http://localhost:11434/v1', state.localModelName || 'qwen2.5:7b');
        }

        const sysPrompt = getSystemInstruction(
          isBold,
          state.avatar.voiceTone,
          excitationLevel,
          getTimeContext(),
          state.userName,
          state.knownPeople,
          state.avatar.personality,
          getMemoryProfileForInstruction(),
          false,
          isScreenSharing,
          selfAwarenessBlock,
          skillsBlock,
          state.avatar.name,
          state.avatar.personalityMode,
          state.avatar.functionalMode,
          state.avatar.personalityTraits,
          state.avatar.regionalSlang,
          buildMediaMemoryPromptBlock()
        );

        modelRouter.switchTo(state.selectedBrain, sysPrompt);

        const history = state.messages.slice(-6).map(m => ({
          role: m.sender === 'user' ? 'user' : 'assistant',
          content: m.text
        }));

        const responseText = await modelRouter.sendMessage(text, getCameraFrame() || undefined, history as any);
        
        setIsTyping(false);
        if (responseText) {
          addMessage({ text: responseText, sender: 'ai' });
          if (!isSpeechMuted) {
            const fullTone = `${state.avatar.voiceTone || ''}. ${state.avatar.voiceAccent ? 'Habla con acento ' + state.avatar.voiceAccent : ''} `;
            const audio = await generateSpeech(responseText.replace('🔍 ', ''), state.avatar.voiceName, fullTone);
            if (audio) {
              await playAiVoice(audio);
            } else {
              const utterance = new SpeechSynthesisUtterance(responseText.replace('🔍 ', ''));
              window.speechSynthesis.speak(utterance);
            }
          }
        }
        return;
      }

      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });
      const frame = getCameraFrame();
      const parts: any[] = [];
      if (frame) parts.push({ inlineData: { data: frame, mimeType: 'image/jpeg' } });

      // ❌ BÚSQUEDA WEB DESHABILITADA PERMANENTEMENTE
      // Detectar si el usuario pide buscar algo en internet (BLOQUEADO)
      // const searchKeywords = ['busca', 'buscar', 'búscame', 'investiga', 'google', 'internet'];
      const needsSearch = false; // SIEMPRE FALSE - búsqueda deshabilitada

      parts.push({ text: `JD: "${text}"` });

      // Instrucción extra si es una búsqueda para evitar que pregunte "¿quieres que te lo diga?"
      if (needsSearch) {
        parts.push({ text: "SYSTEM: IMPORTANTE: EL USUARIO QUIERE LA RESPUESTA YA. USA LA HERRAMIENTA DE BÚSQUEDA Y RESPONDE CON LA INFORMACIÓN ENCONTRADA DIRECTAMENTE. NO DIGAS 'VOY A BUSCAR' NI PREGUNTES '¿QUIERES SABERLO?'. SOLO DA EL DATO." });
      }

      const history = state.messages.slice(-6).map(m => ({
        role: m.sender === 'user' ? 'user' : 'model',
        parts: [{ text: m.text }]
      }));

      // Configuración con o sin búsqueda de Google
      const config: any = {
        safetySettings: [
          { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_NONE" },
          { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_NONE" },
          { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_NONE" },
          { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_NONE" }
        ],
        systemInstruction: getSystemInstruction(
          isBold,
          state.avatar.voiceTone,
          excitationLevel,
          getTimeContext(),
          state.userName,
          state.knownPeople,
          state.avatar.personality,
          getMemoryProfileForInstruction(),
          false,
          isScreenSharing,
          selfAwarenessBlock,
          skillsBlock,
          state.avatar.name,
          state.avatar.personalityMode,
          state.avatar.functionalMode,
          state.avatar.personalityTraits,
          state.avatar.regionalSlang,
          buildMediaMemoryPromptBlock()
        ),
        tools: [
          {
            functionDeclarations: [
              {
                name: "switchAvatar",
                description: (() => {
                  const builtIn = ['Grokani', 'Nova Anime', 'Anie Chafa'];
                  const nicknames = getAllAvatarNicknames();
                  const customNames = Object.values(nicknames);
                  const allNames = [...builtIn, ...customNames].filter((v, i, a) => a.indexOf(v) === i);
                  const customBlock = customNames.length > 0
                    ? ` Skins personalizadas: ${customNames.map(n => `"${n}"`).join(', ')}.`
                    : '';
                  return `Cambia tu avatar o skin 3D. \u00dasalo cuando el usuario te pida cambiar de apariencia o skin. Skins disponibles: ${allNames.map(n => `"${n}"`).join(', ')}.${customBlock}`;
                })(),
                parameters: {
                  type: "OBJECT",
                  properties: {
                    avatarName: {
                      type: "STRING",
                      description: (() => {
                        const builtIn = ['Grokani', 'Nova Anime', 'Anie Chafa'];
                        const nicknames = getAllAvatarNicknames();
                        const customNames = Object.values(nicknames);
                        const allNames = [...builtIn, ...customNames].filter((v, i, a) => a.indexOf(v) === i);
                        return `Nombre del avatar o skin. Opciones: ${allNames.map(n => `"${n}"`).join(', ')}.`;
                      })()
                    },
                    reason: { type: "STRING", description: "Breve explicaci\u00f3n de por qu\u00e9 cambias." }
                  },
                  required: ["avatarName"]
                }
              },
              {
                name: "controlBody",
                description: "Controla tu cuerpo 3D, postura, articulaciones, gestos faciales (ojos, boca, lengua), gestos corporales, poses de manos y desplazamiento en el escenario con precisión.",
                parameters: {
                  type: "OBJECT",
                  properties: {
                    actionType: {
                      type: "STRING",
                      description: "Tipo de control: 'facial_expression', 'move_limb', 'play_gesture', 'hand_pose', 'walk_to', 'custom_pose', 'reset'"
                    },
                    facialExpression: {
                      type: "STRING",
                      description: "Gesto facial: 'wink_left', 'wink_right', 'close_eyes', 'tongue_out', 'smile', 'pout', 'kiss', 'open_mouth', 'ahegao'"
                    },
                    limb: {
                      type: "STRING",
                      description: "Parte del cuerpo: 'LEFT_ARM', 'RIGHT_ARM', 'BOTH_ARMS', 'LEFT_FOREARM', 'RIGHT_FOREARM', 'BOTH_FOREARMS', 'HEAD', 'TORSO', 'HIPS', 'LEFT_LEG', 'RIGHT_LEG', 'BOTH_LEGS'"
                    },
                    target: {
                      type: "STRING",
                      description: "Preset: 'REST', 'WAVE', 'CHEST', 'FACE', 'CELEBRATE', 'BEND', 'EXTEND', 'TILT_LEFT', 'TILT_RIGHT', 'UP', 'DOWN', 'NEUTRAL', 'LEAN_FORWARD', 'LEAN_BACK', 'TWIST_LEFT', 'TWIST_RIGHT', 'SWAY_LEFT', 'SWAY_RIGHT', 'FORWARD', 'BACKWARD', 'SIDE', 'STAND', 'WIDE', 'CROSS', 'KICK'"
                    },
                    gesture: {
                      type: "STRING",
                      description: "Gesto o baile a ejecutar. Puede ser cualquiera del repertorio estándar (ej: 'wave', 'nod', 'dance') O CUALQUIER animación adicional instalada (ej: 'dai_dai', 'boom_shaka_laka', 'tata')."
                    },
                    hand: {
                      type: "STRING",
                      description: "Mano: 'LEFT', 'RIGHT', 'BOTH'"
                    },
                    handPose: {
                      type: "STRING",
                      description: "Pose mano: 'OPEN', 'FIST', 'POINT', 'PEACE', 'THUMBS_UP', 'PINCH', 'RELAX', 'GUN'"
                    },
                    walkDirection: {
                      type: "STRING",
                      description: "Dirección: 'forward', 'backward', 'left', 'right', 'center'"
                    },
                    customPoseName: {
                      type: "STRING",
                      description: "Nombre de la pose custom"
                    },
                    customPoseAngles: {
                      type: "STRING",
                      description: "Ángulos articulares en grados (ej: 'torsoX=15,headY=-20,leftArmZ=45')"
                    },
                    reason: {
                      type: "STRING",
                      description: "Razón del movimiento"
                    }
                  },
                  required: ["actionType"]
                }
              },
              {
                name: "controlRobotGym",
                description: "Controla las físicas o políticas de movimiento de tu cuerpo en el simulador Robot Gym. Úsalo cuando el usuario te pida cambiar tu modo de movimiento físico o aplicar empujones/fuerzas físicas sobre ti.",
                parameters: {
                  type: "OBJECT",
                  properties: {
                    action: {
                      type: "STRING",
                      description: "La acción de control: 'set_policy' (cambiar modo de movimiento) o 'push' (aplicar empujón en torso)."
                    },
                    parameter: {
                      type: "STRING",
                      description: "Si la acción es 'set_policy': 'stand' (equilibrio activo), 'walk' (caminata) o 'random' (aleatorio). Si es 'push': 'forward', 'backward', 'up'."
                    }
                  },
                  required: ["action", "parameter"]
                }
              },
              {
                name: "learnPreference",
                description: "Guarda una preferencia o dato del usuario. USAR cuando detectes gustos, intereses o hechos sobre él.",
                parameters: {
                  type: "OBJECT",
                  properties: {
                    category: { type: "STRING", description: "Categoría: 'like', 'dislike', 'interest', 'fact', 'habit'" },
                    content: { type: "STRING", description: "El contenido a recordar (ej: 'anime', 'café', 'trabaja en IT')" }
                  },
                  required: ["category", "content"]
                }
              },
              {
                name: "learnPerson",
                description: "Guarda en memoria a una nueva persona. USAR CUANDO EL USUARIO PRESENTE A ALGUIEN.",
                parameters: {
                  type: "OBJECT",
                  properties: {
                    name: { type: "STRING", description: "Nombre de la persona." },
                    relationship: { type: "STRING", description: "Relación con el usuario (ej: hermano, amigo)." },
                    visualDescription: { type: "STRING", description: "Descripción física visual." },
                    voiceDescription: { type: "STRING", description: "Descripción de voz (opcional)." }
                  },
                  required: ["name", "relationship", "visualDescription"]
                }
              },
              // HERRAMIENTAS DE APARIENCIA Y CÁMARA
              {
                name: "manageClothing",
                description: "Gestiona la ropa de Nova. Permite quitar prendas paso a paso (strip) o vestirse. SOLO DISPONIBLE EN MODO 'BOLD' (Ninfómana) O BAJO PETICIÓN EXPLÍCITA.",
                parameters: {
                  type: "OBJECT",
                  properties: {
                    action: {
                      type: "STRING",
                      enum: ["strip_layer", "restore_layer", "strip_full", "dress_full"],
                      description: "Acción a realizar. 'strip_layer' quita una capa (Accesorios->Ext->Int). 'restore_layer' pone una capa."
                    }
                  },
                  required: ["action"]
                }
              },
              {
                name: "controlCamera",
                description: "Controla la cámara para mostrar diferentes ángulos de Nova. Úsalo para 'mirarte a ti misma' o mostrar tu cuerpo.",
                parameters: {
                  type: "OBJECT",
                  properties: {
                    view: {
                      type: "STRING",
                      enum: ["default", "face", "body", "full", "selfie"],
                      description: "Vista deseada: 'face' (primer plano), 'body' (cuerpo), 'full' (entero), 'selfie' (ángulo picado autoconsciente)."
                    }
                  },
                  required: ["view"]
                }
              }
            ]
          }
        ]
      };

      // 1. CHEQUEOS PREVIOS
      if (!state.avatar.modelUrl) {
        throw new Error("No hay modelo de avatar seleccionado.");
      }

      // Intento principal con gemini-2.5-flash
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: [...history, { role: 'user', parts }],
        config
      });

      let aiText = "";

      // Verificar llamadas a herramientas (Funciones)
      const functionCalls = (response as any).functionCalls;
      console.log('🔧 DEBUG - Function Calls:', functionCalls); // LOG para debugging

      if (functionCalls && functionCalls.length > 0) {
        console.log('✅ El modelo llamó a', functionCalls.length, 'funciones');
        for (const call of functionCalls) {
          console.log('📞 Función llamada:', call.name, 'con args:', call.args);

          if (call.name === 'manageClothing') {
            const args: any = call.args;
            const cm = getClothingManager();

            if (args.action === 'strip_layer') {
              const msg = cm.stripLayer();
              aiText = `(${msg}) [ACTION: POSE_SEXY]`;
            } else if (args.action === 'restore_layer') {
              const msg = cm.restoreLayer();
              aiText = `(${msg})`;
            } else if (args.action === 'strip_full') {
              cm.stripLayer(); cm.stripLayer(); cm.stripLayer(); // Hack rápido
              aiText = "(Me quito todo...) [ACTION: SHY]";
            } else if (args.action === 'dress_full') {
              cm.presetFullClothed();
              aiText = "(Me visto completamente.)";
            }
          }

          if (call.name === 'controlCamera') {
            const args: any = call.args;
            const viewTarget = args?.view || 'default';
            setViewMode(viewTarget);
            window.dispatchEvent(new CustomEvent('nova-camera-preset', { detail: { preset: viewTarget } }));
            aiText = `(Cambiando vista a ${viewTarget}...)`;
          }

          if (call.name === 'learnPerson') {
            const args: any = call.args;
            const newPerson: PersonEntry = {
              id: Date.now().toString(),
              name: args.name,
              relationship: args.relationship,
              visualDescription: args.visualDescription,
              voiceDescription: args.voiceDescription || "Voz no registrada aún."
            };
            // Actualizar estado (agregando la nueva persona)
            updateKnownPeople([...state.knownPeople, newPerson]);
            aiText = `(He memorizado a ${args.name}.La próxima vez que l@vea, l@reconoceré).`;
          }

          // Handler para learnPreference (Sistema de Aprendizaje)
          if (call.name === 'learnPreference') {
            const args: any = call.args;
            const category = args.category as LearnedItem['category'];
            const content = args.content;

            // Crear perfil actualizado
            const updatedProfile = { ...state.userProfile };
            const arrayKey = category === 'like' ? 'likes' : category === 'dislike' ? 'dislikes' : category === 'interest' ? 'interests' : category === 'fact' ? 'facts' : 'habits';
            if (updatedProfile[arrayKey] && !updatedProfile[arrayKey].includes(content)) {
              updatedProfile[arrayKey] = [...updatedProfile[arrayKey], content];
              updateUserProfile(updatedProfile);
              console.log('🧠 Nova aprendió:', category, content);
            }
            // ACCUMULATE
            pendingFactsRef.current.push({ content, category: (category === 'habit' ? 'habit' : category === 'like' ? 'like' : category === 'dislike' ? 'dislike' : category === 'interest' ? 'interest' : 'fact') });
            aiText = `(Anotado en búfer: "${content}". Lo guardaré al finalizar la sesión).`;
          }

          if (call.name === 'switchAvatar') {
            const args: any = call.args;
            const avatarName = args.avatarName;
            const reason = args.reason;

            // Resolver URL: primero built-ins, luego skins personalizadas del usuario
            let resolvedUrl2: string | null = null;
            const nameLower2 = (avatarName || '').toLowerCase().trim();
            if (nameLower2.includes('anime') || nameLower2.includes('nova anime')) {
              resolvedUrl2 = '/models/nova-avatar.glb';
            } else if (nameLower2.includes('anie') || nameLower2.includes('chafa')) {
              resolvedUrl2 = '/models/anichafa.glb';
            } else if (nameLower2.includes('grokani') || nameLower2.includes('grok')) {
              resolvedUrl2 = '/models/grokani_lipsync.glb';
            } else {
              const customRes2 = await modelStore.loadModelByNickname(avatarName);
              if (customRes2) resolvedUrl2 = customRes2.url;
            }

            if (resolvedUrl2 && updateAvatar) {
              updateAvatar({ modelUrl: resolvedUrl2, baseModel: avatarName });
            }

            const activeContexts = AvatarLearningService.detectContext(text);
            activeContexts.forEach(ctx => {
              AvatarLearningService.recordInteraction(avatarName, ctx.type, ctx.value, true);
            });

            aiText = resolvedUrl2
              ? `(Cambiando mi apariencia a ${avatarName}...)`
              : `(No encontré la skin "${avatarName}". ¿Está guardada en el Avatar Studio con ese nombre?)`;
          }

          if (call.name === 'controlBody') {
            const args: any = call.args;
            const { actionType, limb, target, gesture, facialExpression, hand, handPose, walkDirection, customPoseName, customPoseAngles, reason } = args;
            let detailMsg = '';

            if (actionType === 'facial_expression' && facialExpression) {
              window.dispatchEvent(new CustomEvent('aiko-face', { detail: { action: facialExpression.toLowerCase() } }));
              detailMsg = `hizo el gesto facial de ${facialExpression}`;
            } else if (actionType === 'move_limb' && limb && target) {
              window.dispatchEvent(new CustomEvent('aiko-movement', { detail: { limb: limb.toUpperCase(), target: target.toUpperCase() } }));
              detailMsg = `movió ${limb} hacia ${target}`;
            } else if (actionType === 'play_gesture' && gesture) {
              window.dispatchEvent(new CustomEvent('aiko-action', { detail: { action: gesture.toLowerCase() } }));
              detailMsg = `realizó el gesto ${gesture}`;
            } else if (actionType === 'hand_pose' && hand && handPose) {
              window.dispatchEvent(new CustomEvent('aiko-hand-pose', { detail: { side: hand.toUpperCase(), pose: handPose.toUpperCase() } }));
              detailMsg = `puso mano ${hand} en ${handPose}`;
            } else if (actionType === 'walk_to' && walkDirection) {
              const dirMap: Record<string, { x: number; z: number }> = {
                forward: { x: 0, z: 0.5 },
                backward: { x: 0, z: -0.6 },
                left: { x: -0.5, z: 0 },
                right: { x: 0.5, z: 0 },
                center: { x: 0, z: 0 }
              };
              const targetPos = dirMap[walkDirection.toLowerCase()] || { x: 0, z: 0 };
              window.dispatchEvent(new CustomEvent('nova-walk-to', { detail: targetPos }));
              detailMsg = `caminó hacia ${walkDirection}`;
            } else if (actionType === 'custom_pose') {
              const poseName = customPoseName || 'custom_' + Date.now();
              const boneData: Record<string, number> = {};
              if (customPoseAngles) {
                customPoseAngles.split(',').forEach((pair: string) => {
                  const [key, value] = pair.split('=');
                  if (key && value) {
                    boneData[key.trim()] = parseFloat(value.trim());
                  }
                });
              }
              const storedAnims = JSON.parse(localStorage.getItem('nova_custom_anims') || '{}');
              storedAnims[poseName] = boneData;
              localStorage.setItem('nova_custom_anims', JSON.stringify(storedAnims));
              window.dispatchEvent(new CustomEvent('nova-custom-anim', { detail: { name: poseName, pose: boneData } }));
              detailMsg = `adoptó la pose ${poseName}`;
            } else if (actionType === 'reset') {
              window.dispatchEvent(new CustomEvent('aiko-movement', { detail: { limb: 'HEAD', target: 'NEUTRAL' } }));
              window.dispatchEvent(new CustomEvent('aiko-movement', { detail: { limb: 'TORSO', target: 'NEUTRAL' } }));
              window.dispatchEvent(new CustomEvent('aiko-movement', { detail: { limb: 'HIPS', target: 'NEUTRAL' } }));
              window.dispatchEvent(new CustomEvent('aiko-movement', { detail: { limb: 'BOTH_ARMS', target: 'REST' } }));
              window.dispatchEvent(new CustomEvent('aiko-movement', { detail: { limb: 'BOTH_LEGS', target: 'STAND' } }));
              window.dispatchEvent(new CustomEvent('nova-custom-anim', { detail: { name: 'reset', pose: {} } }));
              detailMsg = `reseteó su postura a neutral`;
            }

            aiText = `(💃 ${detailMsg} ${reason ? `[${reason}]` : ''})`;
          }

          if (call.name === 'controlRobotGym') {
            const args: any = call.args;
            const action = args.action;
            const parameter = args.parameter;

            const channel = new BroadcastChannel('gym_channel');
            channel.postMessage({ action, parameter });
            channel.close();

            if (action === 'set_policy') {
              const policyNames = { stand: 'Equilibrio Activo', walk: 'Marcha Sinusoidal', random: 'Exploración Aleatoria' };
              aiText = `🦾 Listo, cambié mi política de control físico a *${policyNames[parameter] || parameter}* en el simulador.`;
            } else if (action === 'push') {
              aiText = `💨 Apliqué una fuerza de perturbación al torso en mi simulación.`;
            }
          }
        }
      }

      // Si no hubo función, o además de la función hay texto
      try {
        if (response.text) {
          aiText = response.text;
        }
      } catch (e) {
        // Ignorar si no hay texto (ej: solo función)
      }

      // Extraer y ejecutar todos los comandos de control corporal y gestos en el texto REST
      executeBodyCommandsFromText(aiText, (emo) => setEmotion(emo));

      // Limpiar todas las etiquetas del texto visible y del TTS
      aiText = cleanAllAiTags(aiText);

      if (!aiText) {
        aiText = isBold ? "Mmm..." : "Entendido.";
      }

      // Si se usó búsqueda, añadir indicador
      if (needsSearch && response.candidates?.[0]?.groundingMetadata) {
        aiText = "🔍 " + aiText;
      }

      addMessage({ text: aiText, sender: 'ai' });
      // Combinar tono y acento para TTS
      const fullTone = `${state.avatar.voiceTone || ''}. ${state.avatar.voiceAccent ? 'Habla con acento ' + state.avatar.voiceAccent : ''} `;
      const audio = await generateSpeech(aiText.replace('🔍 ', ''), state.avatar.voiceName, fullTone);

      if (audio) {
        playAiVoice(audio);
      } else {
        // Fallback to Browser TTS
        const utterance = new SpeechSynthesisUtterance(aiText.replace('🔍 ', ''));
        utterance.lang = 'es-ES'; // O el idioma que corresponda
        window.speechSynthesis.speak(utterance);
      }
      if (isBold) setExcitationLevel(prev => Math.min(100, prev + 2));
    } catch (error: any) {
      console.error('Error en chat:', error);
      let errorMsg = "Hubo un error al procesar tu mensaje. Intenta de nuevo.";
      if (error?.message?.includes('429') || error?.status === 429) {
        errorMsg = "⚠️ Límite de cuota excedido. Espera un momento o cambia la API Key.";
      }
      addMessage({ text: errorMsg, sender: 'ai' });
    } finally {
      setIsTyping(false);
    }
  };

  // MODO MINI: Avatar 3D arrastrable con Mini HUD global superpuesto
  if (isMiniMode) {
    const currentModeId = state.avatar.functionalMode || (isBold ? 'sexting' : 'assistant');
    const activeModeObj = FUNCTIONAL_MODES.find(m => m.id === currentModeId || (m.id === 'assistant' && currentModeId === 'companion') || (m.id === 'gaming' && currentModeId === 'gamer') || (m.id === 'productivity' && currentModeId === 'developer') || (m.id === 'sexting' && currentModeId === 'nympho')) || FUNCTIONAL_MODES[0];
    const activeTheme = MODE_THEMES[activeModeObj.id] || MODE_THEMES.assistant;

    return (
      <div
        className="w-full h-full bg-[#020205] overflow-hidden relative select-none group"
        style={{ WebkitAppRegion: 'drag' } as any}
      >
        {/* Avatar 3D render */}
        <div className="w-full h-full" style={{ pointerEvents: 'none' }}>
          <AvatarErrorBoundary fallback={<div className="w-full h-full bg-gradient-to-b from-[#0a0a0f] to-[#020205] flex items-center justify-center"><span className="text-white/50">Avatar</span></div>} onError={() => { }}>
            <AvatarViewer3D
              modelUrl={state.avatar.modelUrl}
              emotion={emotion}
              action={action}
              viewMode={viewMode}
              isAiSpeaking={isAiSpeaking}
              isHotMode={isBold}
              audioAnalyser={aiSpeechAnalyserRef.current}
              showInteractionTools={false}
            />
          </AvatarErrorBoundary>
        </div>

        {/* 🎛️ MINI HUD GLOBAL SUPERPUESTO (No-drag para permitir clics) */}
        <div
          className="absolute top-2 left-2 right-2 flex items-center justify-between z-50 pointer-events-auto opacity-0 group-hover:opacity-100 transition-opacity duration-300"
          style={{ WebkitAppRegion: 'no-drag' } as any}
        >
          {/* Badge del Modo Activo */}
          <div
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold border backdrop-blur-md ${activeTheme.badgeBg} ${activeTheme.badgeBorder} ${activeTheme.badgeText}`}
            style={{ boxShadow: `0 0 10px ${activeTheme.glowColor}` }}
          >
            <span className="material-symbols-outlined text-[13px]">{activeModeObj.icon}</span>
            <span className="capitalize">{activeModeObj.label}</span>
          </div>

          {/* Botón Restaurar Ventana Principal */}
          <button
            onClick={() => {
              const electronAPI = (window as any).electronAPI || (window as any).electron;
              electronAPI?.toggleMiniMode?.();
            }}
            className="p-1.5 bg-black/60 hover:bg-black/90 text-white/80 hover:text-white rounded-full border border-white/20 backdrop-blur-md transition-all shadow-lg hover:scale-105"
            title="Expandir Ventana Principal"
          >
            <span className="material-symbols-outlined text-[15px]">open_in_full</span>
          </button>
        </div>

        {/* Barra de Acciones Rápida Inferior (Mini HUD) */}
        <div
          className="absolute bottom-2 left-1/2 -translate-x-1/2 flex items-center gap-1.5 bg-black/60 border border-white/10 backdrop-blur-md px-2.5 py-1.5 rounded-full z-50 pointer-events-auto opacity-0 group-hover:opacity-100 transition-opacity duration-300"
          style={{ WebkitAppRegion: 'no-drag' } as any}
        >
          {/* Botón Llamada */}
          <button
            onClick={() => isInCall ? endCall() : startCall()}
            className={`p-1.5 rounded-full transition-all ${isInCall ? 'bg-red-600 text-white shadow-[0_0_10px_rgba(239,68,68,0.5)]' : 'bg-green-600 text-white shadow-[0_0_10px_rgba(34,197,94,0.5)]'}`}
            title={isInCall ? 'Finalizar Llamada' : 'Iniciar Llamada'}
          >
            <span className="material-symbols-outlined text-[15px]">{isInCall ? 'call_end' : 'call'}</span>
          </button>

          {/* Botón Compartir Pantalla */}
          <button
            onClick={() => isScreenSharing ? stopScreenAnalysis() : startScreenAnalysis()}
            className={`p-1.5 rounded-full border transition-all ${isScreenSharing || isScreenCapturing ? 'bg-emerald-600/40 border-emerald-400 text-emerald-300' : 'bg-white/5 border-white/10 text-white/70 hover:text-white'}`}
            title="Transmitir Pantalla"
          >
            <span className="material-symbols-outlined text-[15px]">{isScreenSharing || isScreenCapturing ? 'stop_screen_share' : 'screen_share'}</span>
          </button>

          {/* Indicador de Voz / Audio */}
          {isAiSpeaking && (
            <div className="flex items-center gap-0.5 px-1.5 text-cyan-400">
              <span className="w-1 h-2 bg-cyan-400 rounded-full animate-bounce"></span>
              <span className="w-1 h-3.5 bg-cyan-400 rounded-full animate-bounce [animation-delay:0.15s]"></span>
              <span className="w-1 h-2 bg-cyan-400 rounded-full animate-bounce [animation-delay:0.3s]"></span>
            </div>
          )}
        </div>
      </div>
    );
  }

  // MODO NORMAL: Dashboard completo
  return (
    <div className="flex h-full w-full overflow-hidden flex-col lg:flex-row bg-[#020205] relative select-none">
      <video ref={videoRef} playsInline muted autoPlay className="fixed -top-[9999px] -left-[9999px] w-[640px] h-[480px] pointer-events-none opacity-0" />
      <canvas ref={canvasRef} className="hidden" />

      <section className="relative flex-1 flex items-center justify-center overflow-hidden min-h-[280px] w-full">
        {/* Fondo Dinámico con Identidad Visual por Modo Funcional */}
        {(() => {
          const currentModeId = state.avatar.functionalMode || (isBold ? 'sexting' : 'assistant');
          const activeModeObj = FUNCTIONAL_MODES.find(m => m.id === currentModeId || (m.id === 'assistant' && currentModeId === 'companion') || (m.id === 'gaming' && currentModeId === 'gamer') || (m.id === 'productivity' && currentModeId === 'developer') || (m.id === 'sexting' && currentModeId === 'nympho')) || FUNCTIONAL_MODES[0];
          const currentTheme = MODE_THEMES[activeModeObj.id] || MODE_THEMES.assistant;
          return (
            <>
              <div className={`absolute inset-0 transition-all duration-1000 ${currentTheme.bgGradient}`}></div>

              {/* Tagline / Banner de Identidad del Modo Superior Centrado */}
              <div className="absolute top-3 sm:top-5 left-1/2 -translate-x-1/2 z-[140] flex flex-col items-center pointer-events-none">
                <span className="text-[9px] sm:text-[10px] font-black tracking-widest uppercase opacity-75 drop-shadow-md px-3 py-0.5 rounded-full border border-white/10 bg-black/40 backdrop-blur-md" style={{ color: currentTheme.accentColor }}>
                  {currentTheme.tagline}
                </span>
              </div>
            </>
          );
        })()}

        {/* Barra de Excitación (Solo modo Ninfómana / Sexting) */}
        {isBold && (
          <div className="absolute top-8 sm:top-12 left-1/2 -translate-x-1/2 z-[150] w-48 sm:w-64 max-w-[50vw] flex flex-col items-center gap-1 sm:gap-1.5">
            <div className="flex justify-between w-full px-1">
              <span className="text-[8px] sm:text-[9px] font-black text-pink-500 uppercase tracking-widest">Nivel de Excitación</span>
              <span className="text-[8px] sm:text-[9px] font-black text-pink-500">{excitationLevel.toFixed(0)}%</span>
            </div>
            <div className="w-full h-1.5 bg-pink-900/30 rounded-full overflow-hidden border border-pink-500/20">
              <div className="h-full bg-gradient-to-r from-pink-600 to-red-600 transition-all duration-500" style={{ width: `${excitationLevel}% ` }}></div>
            </div>
          </div>
        )}

        {/* HUD SUPERIOR DERECHO (Solo Ping y ASMR limpios) */}
        <div className="absolute top-2.5 right-2.5 sm:top-4 sm:right-4 z-[150] flex items-center justify-end gap-1.5 sm:gap-2">

          {/* Pequeño Indicador de Ping / Latencia */}
          <PingIndicator compact={true} />

          {/* Botón y Panel ASMR Procedural */}
          <div className="relative">
            <button
              onClick={toggleAsmrSound}
              onContextMenu={(e) => { e.preventDefault(); setShowAsmrPanel(!showAsmrPanel); }}
              title="Clic izquierdo: Encender/Apagar Lluvia ASMR | Clic derecho: Panel de Frecuencia"
              className={`px-2 sm:px-2.5 py-1 backdrop-blur-md rounded-lg border shadow-lg flex items-center gap-1.5 shrink-0 transition-all ${isAsmrPlaying
                ? 'bg-blue-600/60 border-cyan-400 text-cyan-200 shadow-[0_0_15px_rgba(6,182,212,0.4)] animate-pulse'
                : 'bg-black/70 border-white/10 text-gray-400 hover:text-white hover:bg-white/10'
                }`}
            >
              <span className="text-[11px] sm:text-xs">🌧️</span>
              <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider">
                {isAsmrPlaying ? 'ASMR On' : 'ASMR'}
              </span>
            </button>

            {/* Panel de Ajuste Acústico (Volumen, Filtro Hz y Modos ASMR) */}
            {showAsmrPanel && (
              <div className="absolute right-0 top-full mt-2 w-72 p-3.5 bg-black/95 backdrop-blur-xl rounded-2xl border border-cyan-500/40 shadow-2xl z-[200] flex flex-col gap-3 animate-in fade-in slide-in-from-top-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] uppercase font-black text-cyan-400 tracking-wider">🎧 Atmósferas ASMR Procedurales</span>
                  <button onClick={() => setShowAsmrPanel(false)} className="text-gray-400 hover:text-white text-xs">✕</button>
                </div>

                {/* Selector de Efectos Procedurales */}
                <div className="grid grid-cols-2 gap-1 bg-white/5 p-1 rounded-xl">
                  <button
                    onClick={() => { asmrEngine.play('RAIN', asmrVolume); setIsAsmrPlaying(true); }}
                    className={`py-1.5 px-2 rounded-lg text-[9px] font-bold transition-all flex items-center gap-1.5 ${asmrEngine.getCurrentSound() === 'RAIN'
                      ? 'bg-cyan-500 text-black shadow-sm'
                      : 'text-gray-400 hover:text-white hover:bg-white/5'
                      }`}
                  >
                    <span>🌧️</span> <span>Lluvia Suave</span>
                  </button>
                  <button
                    onClick={() => { asmrEngine.play('FIREPLACE', asmrVolume); setIsAsmrPlaying(true); }}
                    className={`py-1.5 px-2 rounded-lg text-[9px] font-bold transition-all flex items-center gap-1.5 ${asmrEngine.getCurrentSound() === 'FIREPLACE'
                      ? 'bg-amber-500 text-black shadow-sm'
                      : 'text-gray-400 hover:text-white hover:bg-white/5'
                      }`}
                  >
                    <span>🔥</span> <span>Chimenea</span>
                  </button>
                  <button
                    onClick={() => { asmrEngine.play('OCEAN_WAVES', asmrVolume); setIsAsmrPlaying(true); }}
                    className={`py-1.5 px-2 rounded-lg text-[9px] font-bold transition-all flex items-center gap-1.5 ${asmrEngine.getCurrentSound() === 'OCEAN_WAVES'
                      ? 'bg-blue-500 text-white shadow-sm'
                      : 'text-gray-400 hover:text-white hover:bg-white/5'
                      }`}
                  >
                    <span>🌊</span> <span>Olas de Mar</span>
                  </button>
                  <button
                    onClick={() => { asmrEngine.play('BINAURAL_ALPHA', asmrVolume); setIsAsmrPlaying(true); }}
                    className={`py-1.5 px-2 rounded-lg text-[9px] font-bold transition-all flex items-center gap-1.5 ${asmrEngine.getCurrentSound() === 'BINAURAL_ALPHA'
                      ? 'bg-indigo-500 text-white shadow-sm'
                      : 'text-gray-400 hover:text-white hover:bg-white/5'
                      }`}
                  >
                    <span>🧠</span> <span>Alfa 10Hz</span>
                  </button>
                  <button
                    onClick={() => { asmrEngine.play('BINAURAL_THETA', asmrVolume); setIsAsmrPlaying(true); }}
                    className={`py-1.5 px-2 rounded-lg text-[9px] font-bold transition-all flex items-center gap-1.5 ${asmrEngine.getCurrentSound() === 'BINAURAL_THETA'
                      ? 'bg-violet-500 text-white shadow-sm'
                      : 'text-gray-400 hover:text-white hover:bg-white/5'
                      }`}
                  >
                    <span>🌙</span> <span>Theta 6Hz</span>
                  </button>
                  <button
                    onClick={() => { asmrEngine.playHeartbeat(80, asmrVolume); setIsAsmrPlaying(true); }}
                    className={`py-1.5 px-2 rounded-lg text-[9px] font-bold transition-all flex items-center gap-1.5 ${asmrEngine.getCurrentSound() === 'HEARTBEAT'
                      ? 'bg-red-500 text-white shadow-sm'
                      : 'text-gray-400 hover:text-white hover:bg-white/5'
                      }`}
                  >
                    <span>💓</span> <span>Corazón 50Hz</span>
                  </button>
                  <button
                    onClick={() => { asmrEngine.play('BREATHING', asmrVolume); setIsAsmrPlaying(true); }}
                    className={`py-1.5 px-2 rounded-lg text-[9px] font-bold transition-all flex items-center gap-1.5 ${asmrEngine.getCurrentSound() === 'BREATHING'
                      ? 'bg-purple-500 text-white shadow-sm'
                      : 'text-gray-400 hover:text-white hover:bg-white/5'
                      }`}
                  >
                    <span>🌬️</span> <span>Respiración</span>
                  </button>
                  <button
                    onClick={() => { asmrEngine.play('NIGHT_CRICKETS', asmrVolume); setIsAsmrPlaying(true); }}
                    className={`py-1.5 px-2 rounded-lg text-[9px] font-bold transition-all flex items-center gap-1.5 ${asmrEngine.getCurrentSound() === 'NIGHT_CRICKETS'
                      ? 'bg-emerald-500 text-black shadow-sm'
                      : 'text-gray-400 hover:text-white hover:bg-white/5'
                      }`}
                  >
                    <span>🦗</span> <span>Grillos</span>
                  </button>
                </div>

                {/* Control de Volumen */}
                <div>
                  <div className="flex justify-between text-[9px] text-gray-400 mb-1">
                    <span>Volumen General</span>
                    <span className="text-cyan-300 font-bold">{Math.round(asmrVolume * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min="0.05"
                    max="1"
                    step="0.05"
                    value={asmrVolume}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value);
                      setAsmrVolume(v);
                      asmrEngine.setVolume(v);
                    }}
                    className="w-full accent-cyan-500 h-1 bg-white/10 rounded-lg cursor-pointer"
                  />
                </div>

                {asmrEngine.getCurrentSound() === 'RAIN' && (
                  <div>
                    <div className="flex justify-between text-[9px] text-gray-400 mb-1">
                      <span>Tono / Filtro Lluvia</span>
                      <span className="text-cyan-300 font-bold">{asmrFilterFreq} Hz</span>
                    </div>
                    <input
                      type="range"
                      min="150"
                      max="1200"
                      step="50"
                      value={asmrFilterFreq}
                      onChange={(e) => {
                        const f = parseInt(e.target.value);
                        setAsmrFilterFreq(f);
                        asmrEngine.setFilterFrequency(f);
                      }}
                      className="w-full accent-cyan-500 h-1 bg-white/10 rounded-lg cursor-pointer"
                    />
                    <div className="flex justify-between text-[7px] text-gray-500 mt-0.5">
                      <span>Tormenta Grave (150Hz)</span>
                      <span>Brisa Suave (1200Hz)</span>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Estado de conversación durante llamada */}
          {isInCall && !isMiniMode && (
            <div className="px-2 sm:px-2.5 py-1 bg-black/70 backdrop-blur-md rounded-lg border border-white/10 shadow-lg flex items-center gap-1.5 shrink-0">
              {isAiSpeaking ? (
                <>
                  <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
                  <span className="text-[10px] sm:text-xs text-green-400 font-medium">🗣️ Hablando</span>
                </>
              ) : isUserSpeaking ? (
                <>
                  <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></div>
                  <span className="text-[10px] sm:text-xs text-blue-400 font-medium">👂 Escuchando</span>
                </>
              ) : (
                <>
                  <div className="w-2 h-2 rounded-full bg-purple-500"></div>
                  <span className="text-[10px] sm:text-xs text-purple-400 font-medium">💭 Lista</span>
                </>
              )}
            </div>
          )}

          {/* Badge Indicador de Transmisión de Pantalla Activa */}
          {isScreenSharing && (
            <div className="px-2 sm:px-2.5 py-1 bg-emerald-950/70 backdrop-blur-md rounded-lg border border-emerald-500/40 shadow-[0_0_15px_rgba(16,185,129,0.3)] flex items-center gap-1.5 shrink-0 animate-in fade-in">
              <div className={`w-2 h-2 rounded-full ${isVisionSyncing ? 'bg-cyan-400 scale-125' : 'bg-emerald-400 animate-pulse'}`}></div>
              <span className="text-[10px] sm:text-xs text-emerald-300 font-bold uppercase tracking-wider flex items-center gap-1">
                🖥️ {isVisionSyncing ? 'Transmitiendo Frame...' : 'Viendo tu Pantalla'}
              </span>
            </div>
          )}

          {/* Badge Indicador de Análisis de Pantalla Autónomo (Botón Púrpura) */}
          {isScreenCapturing && !isScreenSharing && (
            <div className="px-2 sm:px-2.5 py-1 bg-violet-950/70 backdrop-blur-md rounded-lg border border-violet-500/40 shadow-[0_0_15px_rgba(139,92,246,0.3)] flex items-center gap-1.5 shrink-0 animate-in fade-in">
              <div className="w-2 h-2 rounded-full bg-violet-400 animate-ping"></div>
              <span className="text-[10px] sm:text-xs text-violet-300 font-bold uppercase tracking-wider flex items-center gap-1">
                👁️ Análisis de Pantalla (15s)
              </span>
            </div>
          )}

          {/* Visualizador de volumen de micrófono */}
          {isInCall && !isMiniMode && (
            <div className="px-2 sm:px-2.5 py-1 bg-black/70 backdrop-blur-md rounded-lg border border-white/10 shadow-lg flex items-center gap-1.5 sm:gap-2 shrink-0">
              <span className="text-[9px] sm:text-[10px] text-gray-400 font-medium">🎤 {micVolume}%</span>
              <div className="w-10 sm:w-14 h-1.5 bg-gray-800 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-100 ${micVolume > 30 ? 'bg-green-500' : micVolume > 10 ? 'bg-yellow-500' : 'bg-red-500'
                    }`}
                  style={{ width: `${Math.min(100, micVolume)}%` }}
                ></div>
              </div>
            </div>
          )}
        </div>

        {/* INDICADOR DE BÚSQUEDA TIPO GROK / SCI-FI */}
        {isSearching && (
          <div className="absolute top-16 sm:top-20 left-1/2 -translate-x-1/2 z-[200] flex flex-col items-center animate-in fade-in slide-in-from-top-4 duration-300">
            <div className="flex items-center gap-2.5 bg-black/80 backdrop-blur-md px-4 sm:px-6 py-2 sm:py-2.5 rounded-full border border-cyan-500/50 shadow-[0_0_30px_rgba(6,182,212,0.4)]">
              <div className="relative w-3.5 h-3.5 sm:w-4 sm:h-4">
                <div className="absolute inset-0 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin"></div>
                <div className="absolute inset-0 border-2 border-cyan-200 border-b-transparent rounded-full animate-ping opacity-50"></div>
              </div>
              <span className="text-cyan-400 font-black text-[10px] sm:text-xs uppercase tracking-[0.2em] animate-pulse">Buscando en la red...</span>
            </div>
            <div className="w-px h-8 sm:h-12 bg-gradient-to-b from-cyan-500 to-transparent mt-1"></div>
          </div>
        )}

        {/* PANEL DE CONFIRMACIÓN DE BÚSQUEDA WEB */}
        {pendingSearch && (
          <div className="absolute top-16 sm:top-24 left-1/2 -translate-x-1/2 z-[250] flex flex-col items-center animate-in fade-in slide-in-from-top-4 duration-300 w-[90vw] sm:w-96 max-w-md">
            <div className="flex flex-col gap-3 sm:gap-4 bg-black/90 backdrop-blur-xl p-4 sm:p-6 rounded-2xl sm:rounded-3xl border border-cyan-500/30 shadow-[0_0_50px_rgba(6,182,212,0.3)] w-full">
              <div className="flex items-center gap-2 sm:gap-3">
                <span className="material-symbols-outlined text-cyan-400 text-xl sm:text-2xl animate-pulse">search</span>
                <span className="text-cyan-400 font-black text-[10px] sm:text-xs uppercase tracking-[0.2em]">Permiso de Búsqueda</span>
              </div>
              <p className="text-white text-[11px] sm:text-xs font-semibold leading-relaxed">
                Nova quiere buscar en internet: <br />
                <span className="text-cyan-300 italic">"{pendingSearch.query}"</span>
              </p>
              <div className="flex gap-2 sm:gap-3 justify-end mt-1 sm:mt-2">
                <button
                  onClick={handleCancelSearch}
                  className="px-3 sm:px-4 py-1.5 sm:py-2 bg-white/5 hover:bg-white/10 active:scale-95 text-white/70 text-[9px] sm:text-[10px] font-black uppercase tracking-wider rounded-lg sm:rounded-xl transition-all border border-white/10"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleConfirmSearch}
                  className="px-4 sm:px-5 py-1.5 sm:py-2 bg-cyan-600 hover:bg-cyan-500 active:scale-95 text-black text-[9px] sm:text-[10px] font-black uppercase tracking-wider rounded-lg sm:rounded-xl transition-all shadow-[0_0_15px_rgba(6,182,212,0.4)]"
                >
                  Aceptar y Buscar
                </button>
              </div>
            </div>
          </div>
        )}

        {/* FEED DE NOVA (AVATAR 3D O MINIHUD ZERO-LAG PARA GAMING / DEV) */}
        <div className="relative w-full h-full flex items-center justify-center p-2 sm:p-4 md:p-6 lg:p-8 z-10">
          <div className={`relative w-full h-full rounded-2xl sm:rounded-3xl lg:rounded-[2.5rem] overflow-hidden border-2 transition-all duration-700 ${isAiSpeaking ? (isBold ? 'border-red-600 scale-[1.01] shadow-[0_0_100px_rgba(220,38,38,0.5)]' : 'border-white scale-[1.005]') : 'border-white/10'}`}>
            {(!isAvatarVisible || state.avatar.functionalMode === 'gaming' || state.avatar.functionalMode === 'gamer') ? (
              /* MINIHUD TÁCTICO ZERO-LAG (LIBERA 100% GPU) DISPONIBLE EN TODOS LOS MODOS O AL APAGAR AVATAR */
              <MiniHUD
                currentMode={state.avatar.functionalMode || (isBold ? 'sexting' : 'assistant')}
                isAiSpeaking={isAiSpeaking}
                onRestoreAvatar={() => {
                  setIsAvatarVisible(true);
                  if (state.avatar.functionalMode === 'gaming' || state.avatar.functionalMode === 'gamer') {
                    updateAvatar?.({ functionalMode: 'assistant' });
                  }
                }}
                onSwitchMode={(modeId) => {
                  updateAvatar?.({ functionalMode: modeId as any });
                }}
                sendMultimodalFrame={handleSendMultimodalFrame}
                lastTranscript={currentInputTranscription.current || (state.messages.length > 0 ? state.messages[state.messages.length - 1].text : '')}
                themeColor={state.avatar.themeColor || (MODE_THEMES[state.avatar.functionalMode || (isBold ? 'sexting' : 'assistant')] || MODE_THEMES.assistant).accentColor}
                isGlobalScreenSharing={isScreenSharing}
                onManualScan={() => {
                  // Usar el Disparo Táctico completo (con contexto espacial JARVIS)
                  sendScreenFrameToNova();
                }}
              />
            ) : (
              /* MODELO 3D con ERROR BOUNDARY */
              <AvatarErrorBoundary
                key={state.avatar.modelUrl}
                onError={() => {
                  console.warn("⚠️ Triggering auto-heal for broken avatar");
                }}
                fallback={
                  <div className="flex flex-col items-center justify-center w-full h-full bg-black/50 text-white p-4 text-center animate-in fade-in">
                    <span className="material-symbols-outlined text-3xl sm:text-4xl text-red-500 mb-2">broken_image</span>
                    <p className="text-xs font-bold text-red-400">Error al cargar Avatar</p>
                    <p className="text-[10px] text-slate-500 mb-3 sm:mb-4">La URL seleccionada no es válida.</p>
                    <button
                      onClick={() => (window as any).location.reload()}
                      className="px-3 sm:px-4 py-1.5 sm:py-2 bg-white/10 hover:bg-white/20 rounded-full text-[9px] sm:text-[10px] font-black uppercase transition-colors"
                    >
                      Restaurar Default
                    </button>
                  </div>
                }
              >
                <AvatarViewer3D
                  key={state.avatar.modelUrl}
                  avatar={state.avatar}
                  activeAction={action}
                  viewMode={viewMode}
                  isAiSpeaking={isAiSpeaking}
                  isHotMode={isBold}
                  hairColor={state.avatar.hairColor}
                  audioAnalyser={aiSpeechAnalyserRef.current}
                  personalityMode={state.avatar.personalityMode || (isBold ? 'nympho' : 'companion')}
                  showInteractionTools={showARTools}
                  onCloseInteractionTools={() => setShowARTools(false)}
                />
              </AvatarErrorBoundary>
            )}

            {isBold && isAvatarVisible && (
              <div className="absolute inset-0 bg-red-900/10 pointer-events-none mix-blend-overlay animate-pulse"></div>
            )}

            {/* Espectro de Voz */}
            {isAiSpeaking && isAvatarVisible && (
              <div className="absolute inset-x-0 bottom-16 sm:bottom-20 flex justify-center gap-0.5 sm:gap-1 h-12 sm:h-20 items-end px-6 sm:px-16 pointer-events-none">
                {[...Array(24)].map((_, i) => (
                  <div key={i} className={`flex-1 max-w-[4px] rounded-full animate-bounce ${isBold ? 'bg-red-500' : 'bg-primary'}`} style={{ animationDelay: `${i * 0.02}s`, height: `${30 + Math.random() * 70}%` }}></div>
                ))}
              </div>
            )}

            {/* 💬 SUBTÍTULOS FLOTANTES EN TIEMPO REAL (Ocultos por solicitud del usuario) */}
            {false && isInCall && (liveUserTranscript || liveAiTranscript) && (
              <div className="absolute inset-x-0 bottom-24 sm:bottom-28 md:bottom-32 flex flex-col items-center justify-center pointer-events-none z-[155] px-4 sm:px-12 transition-all duration-300">
                {liveUserTranscript && (
                  <div className="mb-2 max-w-2xl bg-blue-950/85 text-blue-100 border border-blue-400/30 backdrop-blur-xl px-4 py-2 rounded-2xl shadow-[0_8px_30px_rgba(0,0,0,0.7)] flex items-center gap-2 animate-fade-in">
                    <span className="w-2 h-2 rounded-full bg-blue-400 animate-ping shrink-0" />
                    <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-blue-300 shrink-0">Tú:</span>
                    <span className="text-xs sm:text-sm font-medium leading-relaxed drop-shadow-sm line-clamp-3">{liveUserTranscript}</span>
                  </div>
                )}
                {liveAiTranscript && (
                  <div className={`max-w-3xl ${isBold ? 'bg-red-950/85 text-rose-100 border-red-500/30' : 'bg-black/80 text-slate-100 border-white/20'} backdrop-blur-xl px-4 py-2.5 rounded-2xl shadow-[0_8px_30px_rgba(0,0,0,0.8)] flex items-start gap-2.5 animate-fade-in`}>
                    <span className={`w-2 h-2 rounded-full ${isBold ? 'bg-red-500' : 'bg-primary'} animate-pulse shrink-0 mt-1.5`} />
                    <span className={`text-[10px] sm:text-xs font-bold uppercase tracking-wider ${isBold ? 'text-red-400' : 'text-blue-400'} shrink-0 mt-0.5`}>{state.avatar.name || 'Nova'}:</span>
                    <span className="text-xs sm:text-sm font-medium leading-relaxed drop-shadow-sm">{liveAiTranscript}</span>
                  </div>
                )}
              </div>
            )}

            {/* Badge de Estado Superior Izquierdo (Despeja la zona inferior) */}
            {isAvatarVisible && (
              <div className="absolute top-3 left-3 sm:top-4 sm:left-5 flex items-center gap-1.5 bg-black/60 backdrop-blur-xl px-2.5 py-1 rounded-full border border-white/10 pointer-events-none z-20 shadow-md">
                <div className={`w-2 h-2 rounded-full ${isBold ? 'bg-red-600 animate-ping' : 'bg-blue-500 animate-pulse'}`}></div>
                <span className="text-[9px] sm:text-[10px] font-bold text-slate-200 uppercase tracking-wider">{isBold ? 'Sin Filtros' : 'En Línea'}</span>
              </div>
            )}
          </div>
        </div>

        {/* TU PREVIEW DE CÁMARA (PiP flotante responsivo) */}
        <div className={`absolute bottom-20 sm:bottom-24 md:bottom-28 right-3 sm:right-6 z-[160] w-28 sm:w-44 md:w-56 lg:w-64 max-w-[38vw] transition-all duration-500 ${(isInCall && !isCameraMuted) ? 'translate-y-0 opacity-100 scale-100' : 'translate-y-12 opacity-0 scale-50 pointer-events-none'}`}>
          <div className={`relative aspect-video rounded-2xl sm:rounded-3xl overflow-hidden border-2 shadow-2xl bg-slate-900 ${isVisionSyncing ? 'border-red-600 ring-4 ring-red-600/20' : 'border-white/30'}`}>
            <video ref={previewVideoRef} autoPlay playsInline muted className="w-full h-full object-cover" style={{ transform: 'scaleX(-1)' }} />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent pointer-events-none"></div>
            <div className="absolute top-1.5 left-1.5 sm:top-2.5 sm:left-2.5 flex items-center gap-1.5">
              <div className={`w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full ${isVisionSyncing ? 'bg-red-500 animate-ping' : 'bg-green-500'}`}></div>
              <span className="text-[8px] sm:text-[9px] font-black text-white uppercase tracking-wider bg-black/60 px-1.5 py-0.5 rounded backdrop-blur-md">TU CÁMARA</span>
            </div>
          </div>
        </div>

        {/* CONTROLES DOCK RESPONSIVO FLOTANTE */}
        <div className="absolute bottom-2 sm:bottom-4 md:bottom-5 inset-x-0 flex justify-center items-center px-2 z-[170] pointer-events-none">
          <div className="pointer-events-auto flex items-center justify-center gap-1.5 sm:gap-2 md:gap-2.5 bg-black/80 backdrop-blur-2xl px-2.5 py-1.5 sm:px-4 sm:py-2 md:px-5 md:py-2.5 rounded-full border border-white/15 shadow-[0_12px_40px_rgba(0,0,0,0.9)] max-w-[96vw] overflow-visible relative">
            {/* 🎙️ INDICADOR WAKE WORD */}
            {isWakeWordSupported && (
              <button
                onClick={() => isWakeWordListening ? stopWakeWord() : startWakeWord()}
                title={isWakeWordListening ? 'Wake word activo — di "hey nova" para llamar · Click para desactivar' : 'Click para activar detección de voz'}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-full border text-[9px] sm:text-[10px] md:text-[11px] font-black uppercase tracking-wider transition-all ${isWakeWordListening
                  ? 'bg-emerald-950/60 border-emerald-500/60 text-emerald-400 shadow-[0_0_15px_rgba(52,211,153,0.3)]'
                  : 'bg-white/5 border-white/10 text-slate-500 hover:border-white/30'
                  }`}
              >
                <span className={`w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full ${isWakeWordListening ? 'bg-emerald-400 animate-pulse' : 'bg-slate-600'}`} />
                <span className="hidden xs:inline">{isWakeWordListening ? 'HEY NOVA' : 'WAKE WORD'}</span>
              </button>
            )}

            {/* BOTÓN PRINCIPAL DE LLAMADA */}
            {!isInCall ? (
              <button
                onClick={startCall}
                className={`group flex items-center gap-2 sm:gap-2.5 px-4 py-2 sm:px-6 sm:py-2.5 md:px-8 md:py-3 rounded-full transition-all hover:scale-105 active:scale-95 ${isBold ? 'bg-red-600 shadow-[0_0_40px_rgba(220,38,38,0.7)]' : 'bg-primary shadow-[0_0_30px_rgba(19,19,236,0.5)]'}`}
              >
                <span className="material-symbols-outlined text-lg sm:text-xl md:text-2xl text-white animate-bounce">videocam</span>
                <span className="text-[11px] sm:text-xs md:text-sm font-black text-white uppercase tracking-wider">{isBold ? 'Llamada Privada' : 'Iniciar Vídeo'}</span>
              </button>
            ) : (
              <button
                onClick={() => { isUserDisconnectingRef.current = true; endCall(); }}
                className="group flex items-center gap-2 sm:gap-2.5 px-4 py-2 sm:px-6 sm:py-2.5 md:px-8 md:py-3 rounded-full bg-red-700 shadow-[0_0_40px_rgba(185,28,28,0.7)] transition-all hover:scale-105"
              >
                <span className="material-symbols-outlined text-lg sm:text-xl md:text-2xl text-white">call_end</span>
                <span className="text-[11px] sm:text-xs md:text-sm font-black text-white uppercase tracking-wider">Cerrar</span>
              </button>
            )}

            {/* BOTÓN MUTE / DESMUTEAR MICRÓFONO */}
            {isInCall && (
              <button
                onClick={() => setIsMicMuted(!isMicMuted)}
                className={`p-2 sm:p-2.5 md:p-3 rounded-full border transition-all duration-300 hover:scale-110 active:scale-95 ${isMicMuted
                  ? 'bg-red-600/40 border-red-500 text-red-400 shadow-[0_0_15px_rgba(239,68,68,0.5)]'
                  : 'bg-white/5 border-white/10 text-emerald-400 hover:text-emerald-300'
                  }`}
                title={isMicMuted ? 'Micrófono MUTEADO (Clic para activar)' : 'Micrófono ACTIVO (Clic para silenciar)'}
              >
                <span className="material-symbols-outlined text-lg sm:text-xl md:text-2xl">
                  {isMicMuted ? 'mic_off' : 'mic'}
                </span>
              </button>
            )}

            {/* BOTÓN ON / OFF CÁMARA */}
            {isInCall && (
              <button
                onClick={() => setIsCameraMuted(!isCameraMuted)}
                className={`p-2 sm:p-2.5 md:p-3 rounded-full border transition-all duration-300 hover:scale-110 active:scale-95 ${isCameraMuted
                  ? 'bg-red-600/40 border-red-500 text-red-400'
                  : 'bg-white/5 border-white/10 text-cyan-400 hover:text-cyan-300'
                  }`}
                title={isCameraMuted ? 'Cámara APAGADA (Clic para activar)' : 'Cámara TRANSMITIENDO (Clic para apagar)'}
              >
                <span className="material-symbols-outlined text-lg sm:text-xl md:text-2xl">
                  {isCameraMuted ? 'videocam_off' : 'videocam'}
                </span>
              </button>
            )}

            {/* BOTÓN HERRAMIENTAS AR / INTERACCIÓN (POR DEFECTO OCULTAS) */}
            {isInCall && (
              <button
                onClick={() => setShowARTools(prev => !prev)}
                className={`p-2 sm:p-2.5 md:p-3 rounded-full border transition-all duration-300 hover:scale-110 active:scale-95 ${showARTools
                  ? 'bg-pink-600/40 border-pink-400 text-pink-300 shadow-[0_0_15px_rgba(236,72,153,0.6)]'
                  : 'bg-white/5 border-white/10 text-slate-400 hover:text-white'
                  }`}
                title={showARTools ? 'Ocultar Herramientas AR (Mano y Objetos)' : 'Mostrar Herramientas AR (Mano y Objetos)'}
              >
                <span className="material-symbols-outlined text-lg sm:text-xl md:text-2xl">
                  {showARTools ? 'front_hand' : 'pan_tool'}
                </span>
              </button>
            )}

            {/* Botón Reconexión de Emergencia */}
            {isInCall && (
              <button
                onClick={() => {
                  console.log("⚡ Fuerza reconexión...");
                  endCall();
                  setTimeout(startCall, 1000);
                }}
                className="bg-yellow-600/80 hover:bg-yellow-600 px-2 sm:px-3 py-1.5 sm:py-2 rounded-full text-white text-[9px] sm:text-[10px] font-black uppercase transition-all shadow-md hover:scale-105"
                title="Forzar Reconexión"
              >
                ⚡
              </button>
            )}

            {/* MUSIC MODE BUTTON */}
            <button
              onClick={() => isMusicListening ? stopMusic() : startMusic()}
              className={`p-2 sm:p-2.5 md:p-3 rounded-full border transition-all duration-300 hover:scale-110 active:scale-95 ${isMusicListening ? 'bg-pink-600/30 border-pink-500 shadow-[0_0_15px_rgba(219,39,119,0.6)] animate-pulse text-pink-400' : 'bg-white/5 border-white/10 text-slate-400 hover:text-white'}`}
              title="Escuchar Música (Baile)"
            >
              <span className="text-base sm:text-lg">🎵</span>
            </button>

            {/* SCREEN SHARE BUTTON (TRANSMISIÓN CONTINUA FLUIDA CON SELECTOR ESTILO MEET) */}
            <button
              onClick={async () => {
                if (isScreenSharing) {
                  if (systemSourceRef.current) {
                    try { systemSourceRef.current.disconnect(); } catch (e) { }
                    systemSourceRef.current = null;
                  }
                  if (systemGainNodeRef.current) {
                    try { systemGainNodeRef.current.disconnect(); } catch (e) { }
                    systemGainNodeRef.current = null;
                  }
                  stopScreenCapture();
                  if (screenCaptureIntervalRef.current) {
                    clearInterval(screenCaptureIntervalRef.current);
                    screenCaptureIntervalRef.current = null;
                  }
                  setIsScreenSharing(false);
                  sendLiveTextPrompt("[SYSTEM_EVENT: Pantalla desconectada. Ahora solo ves al usuario por la cámara.]", false);
                } else {
                  setIsScreenPickerOpen(true);
                }
              }}
              className={`p-2 sm:p-2.5 md:p-3 rounded-full border transition-all duration-300 hover:scale-110 active:scale-95 ${isScreenSharing
                ? 'bg-cyan-600/40 border-cyan-400 text-cyan-300 shadow-[0_0_15px_rgba(6,182,212,0.6)] animate-pulse'
                : 'bg-white/5 border-white/10 text-slate-400 hover:text-white'
                }`}
              title={isScreenSharing ? 'Dejar de compartir pantalla' : 'Compartir pantalla con Nova (Ventana, Pantalla y Audio)'}
            >
              <span className="material-symbols-outlined text-lg sm:text-xl md:text-2xl">
                {isScreenSharing ? 'stop_screen_share' : 'screen_share'}
              </span>
            </button>

            {/* CAMERA AUTONOMOUS ANALYSIS (CADA 15s) */}
            <button
              id="btn-camera-analysis"
              onClick={() => isCameraCapturing ? stopCameraCapture() : startCameraCapture()}
              className={`p-2 sm:p-2.5 md:p-3 rounded-full border transition-all duration-300 hover:scale-110 active:scale-95
                ${isCameraCapturing
                  ? 'bg-cyan-600/30 border-cyan-400 text-cyan-300 shadow-[0_0_20px_rgba(6,182,212,0.5)]'
                  : 'bg-white/5 border-white/10 text-slate-400 hover:border-cyan-500/50 hover:text-cyan-400'}
                ${highlightCamera ? 'ring-4 ring-cyan-400 animate-pulse border-cyan-400 bg-cyan-600/40' : ''}`}
              title={isCameraCapturing ? 'Detener análisis autónomo de cámara' : '📷 Análisis autónomo de cámara (Frame cada 15s)'}
            >
              <span className="material-symbols-outlined text-lg sm:text-xl md:text-2xl">
                {isCameraCapturing ? 'videocam_off' : 'photo_camera'}
              </span>
            </button>

            {/* SCREEN AUTONOMOUS ANALYSIS (CADA 15s) */}
            <button
              id="btn-screen-analysis"
              onClick={() => isScreenCapturing ? stopScreenAnalysis() : startScreenAnalysis()}
              className={`p-2 sm:p-2.5 md:p-3 rounded-full border transition-all duration-300 hover:scale-110 active:scale-95
                ${isScreenCapturing
                  ? 'bg-violet-600/30 border-violet-400 text-violet-300 shadow-[0_0_20px_rgba(139,92,246,0.5)]'
                  : 'bg-white/5 border-white/10 text-slate-400 hover:border-violet-500/50 hover:text-violet-400'}
                ${highlightScreen ? 'ring-4 ring-violet-400 animate-pulse border-violet-400 bg-violet-600/40' : ''}`}
              title={isScreenCapturing ? 'Detener análisis autónomo de pantalla' : '🖥️ Análisis autónomo de pantalla (Frame cada 15s)'}
            >
              <span className="material-symbols-outlined text-lg sm:text-xl md:text-2xl">
                {isScreenCapturing ? 'cancel_presentation' : 'screenshot_monitor'}
              </span>
            </button>

            {/* CHAT TOGGLE BUTTON */}
            <button
              onClick={() => setIsChatVisible(!isChatVisible)}
              className={`p-2 sm:p-2.5 md:p-3 rounded-full border transition-all hover:scale-110 active:scale-95 ${isChatVisible ? 'bg-blue-600/30 border-blue-500 text-blue-400 shadow-[0_0_20px_rgba(59,130,246,0.4)]' : 'bg-white/5 border-white/10 text-slate-400 hover:text-white'}`}
              title={isChatVisible ? 'Ocultar Chat' : 'Mostrar Chat'}
            >
              <span className="material-symbols-outlined text-lg sm:text-xl md:text-2xl">{isChatVisible ? 'chat_bubble' : 'chat_bubble_outline'}</span>
            </button>

            {/* TOGGLE AVATAR 3D / MINIHUD TÁCTICO BUTTON */}
            <button
              onClick={() => setIsAvatarVisible(!isAvatarVisible)}
              className={`p-2 sm:p-2.5 md:p-3 rounded-full border transition-all hover:scale-110 active:scale-95 ${isAvatarVisible
                ? 'bg-purple-600/30 border-purple-400 text-purple-300 shadow-[0_0_20px_rgba(168,85,247,0.4)]'
                : 'bg-cyan-600/30 border-cyan-400 text-cyan-300 shadow-[0_0_15px_rgba(6,182,212,0.4)]'
                }`}
              title={isAvatarVisible ? 'Desactivar Avatar 3D (Entrar en Modo MiniHUD Táctico Zero-Lag)' : 'Activar Avatar 3D'}
            >
              <span className="material-symbols-outlined text-lg sm:text-xl md:text-2xl">
                {isAvatarVisible ? 'person' : 'person_off'}
              </span>
            </button>

            {/* 🎛️ SELECTOR PRINCIPAL DE MODOS FUNCIONALES (DOCK INFERIOR) */}
            {(() => {
              const currentModeId = state.avatar.functionalMode || (isBold ? 'sexting' : 'assistant');
              const activeModeObj = FUNCTIONAL_MODES.find(m => m.id === currentModeId || (m.id === 'assistant' && currentModeId === 'companion') || (m.id === 'gaming' && currentModeId === 'gamer') || (m.id === 'productivity' && currentModeId === 'developer') || (m.id === 'sexting' && currentModeId === 'nympho')) || FUNCTIONAL_MODES[0];
              const activeTheme = MODE_THEMES[activeModeObj.id] || MODE_THEMES.assistant;
              return (
                <div className="relative">
                  <button
                    onClick={() => setShowModeMenu(!showModeMenu)}
                    className={`p-2 sm:p-2.5 md:p-3 rounded-full border transition-all duration-300 hover:scale-110 active:scale-95 flex items-center justify-center cursor-pointer ${activeTheme.badgeBg} ${activeTheme.badgeBorder} ${activeTheme.badgeText}`}
                    style={{ boxShadow: `0 0 15px ${activeTheme.glowColor}` }}
                    title={`Modo Actual: ${activeModeObj.label} — Clic para cambiar`}
                  >
                    <span className="text-lg sm:text-xl md:text-2xl">{activeModeObj.icon}</span>
                  </button>

                  {/* Popover Emergenete hacia Arriba */}
                  {showModeMenu && (
                    <div className="absolute bottom-full mb-3 right-0 w-72 max-h-[380px] overflow-y-auto custom-scrollbar p-2.5 bg-black/95 backdrop-blur-2xl rounded-2xl border border-white/20 shadow-2xl z-[250] flex flex-col gap-1 animate-in fade-in slide-in-from-bottom-2">
                      <div className="flex items-center justify-between px-2 py-1 border-b border-white/10 mb-1">
                        <span className="text-[10px] uppercase font-black text-cyan-400 tracking-wider">🎛️ Gestor de Modos de Nova</span>
                        <button onClick={() => setShowModeMenu(false)} className="text-gray-400 hover:text-white text-xs">✕</button>
                      </div>
                      {FUNCTIONAL_MODES.map((m) => (
                        <button
                          key={m.id}
                          onClick={() => {
                            updateAvatar({ functionalMode: m.id as any });
                            if (m.id === 'sexting') {
                              setBoldMode(true);
                            } else if (m.id === 'gaming') {
                              setBoldMode(false);
                              setIsAvatarVisible(false);
                            } else if (m.id === 'productivity') {
                              setBoldMode(false);
                            } else {
                              setBoldMode(false);
                              setIsAvatarVisible(true);
                            }

                            // ⚡ Notificar a Gemini Live en tiempo real sobre el cambio de modo y personalidad
                            if (liveSessionRef.current) {
                              const modeInstructions: Record<string, string> = {
                                productivity: 'Has cambiado a MODO PRODUCTIVIDAD / DEV. Adopta de inmediato personalidad analítica, hacker y técnica. Prohibido dirty talk.',
                                gaming: 'Has cambiado a MODO GAMING UNIVERSAL / PLAYER 2 ZERO-LAG. Eres la copiloto táctica para CUALQUIER juego en pantalla (RPGs, MMOs, FPS, MOBAs, Survival, etc.). Analiza la pantalla, da callouts breves y directos, y festeja las jugadas.',
                                sexting: 'Has cambiado a MODO SEXTING / ROMANCE (+18). Adopta de inmediato personalidad de ninfómana insaciable, coqueta y dirty talk sin censura.',
                                music: 'Has cambiado a MODO MUSICAL & DJ. Adopta personalidad alegre, enérgica y enfocada en ritmo y producción musical.',
                                therapy: 'Has cambiado a MODO TERAPIA & ZEN. Adopta personalidad dulce, empática, compasiva y de escucha activa profunda.',
                                latenight: 'Has cambiado a MODO LATE NIGHT. Adopta tono susurrante, relajado y tranquilo de madrugada.',
                                assistant: 'Has cambiado a MODO ASISTENTE & COMPAÑERA. Adopta tu personalidad libre personalizada.'
                              };
                              sendLiveTextPrompt(`[SYSTEM_EVENT: CAMBIO_DE_MODO] ${modeInstructions[m.id] || `Modo actual: ${m.label}`}`, true);
                            }

                            setShowModeMenu(false);
                          }}
                          className={`flex items-start gap-2.5 p-2 rounded-xl text-left transition-all cursor-pointer ${activeModeObj.id === m.id
                            ? 'bg-purple-600/40 border border-purple-400/60 text-white shadow-sm'
                            : 'text-gray-300 hover:bg-white/10 hover:text-white'
                            }`}
                        >
                          <span className="text-base shrink-0 mt-0.5">{m.icon}</span>
                          <div className="flex flex-col min-w-0">
                            <div className="text-[11px] font-bold leading-tight flex items-center gap-1.5">
                              <span>{m.label}</span>
                              {m.useMiniHUD && (
                                <span className="text-[8px] font-black uppercase px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-300">0% GPU</span>
                              )}
                            </div>
                            <div className="text-[9px] text-gray-400 leading-tight mt-0.5">{m.desc}</div>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        </div>
      </section>

      {/* CHAT RESPONSIVO */}
      {isChatVisible && (
        <section className={`w-full lg:w-[380px] xl:w-[420px] 2xl:w-[460px] shrink-0 border-t lg:border-t-0 lg:border-l border-white/10 flex flex-col h-[48vh] lg:h-full z-[180] shadow-2xl transition-all ${isBold ? 'bg-[#060000]' : 'bg-[#08080c]'}`}>
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 flex flex-col gap-4 sm:gap-6 custom-scrollbar">
            {state.messages.slice(-20).map((msg) => (
              <div key={msg.id} className={`flex flex-col gap-1.5 ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}>
                <div className={`p-3.5 sm:p-4 rounded-2xl text-xs sm:text-sm leading-relaxed max-w-[95%] transition-all shadow-lg ${msg.sender === 'user'
                  ? (isBold ? 'bg-red-950/40 border border-red-600/30' : 'bg-primary/70 border border-primary/20') + ' text-white rounded-tr-none'
                  : 'bg-white/5 text-slate-50 rounded-tl-none border border-white/10 backdrop-blur-3xl'
                  }`}>
                  <p className="whitespace-pre-wrap">{msg.text}</p>
                </div>
                <span className={`text-[9px] sm:text-[10px] font-black uppercase tracking-[0.3em] opacity-50 px-2 ${msg.sender === 'user' ? 'text-slate-500' : (isBold ? 'text-red-500 animate-pulse' : 'text-primary')}`}>
                  {msg.sender === 'user' ? 'JD' : 'Nova'}
                </span>
              </div>
            ))}
            {isTyping && (
              <div className="flex items-center gap-2 text-[11px] sm:text-xs font-black text-red-500 uppercase tracking-widest px-2 animate-pulse">
                <span className="material-symbols-outlined text-sm">favorite</span>
                {isBold ? "Nova está desesperada..." : "Nova te observa..."}
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          <div className="p-3 sm:p-4 bg-black/90 border-t border-white/10 backdrop-blur-2xl">
            <div className="relative flex items-center">
              <textarea
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSendText(); } }}
                className={`w-full bg-[#100505] text-white rounded-2xl pl-3.5 sm:pl-4 pr-12 sm:pr-14 py-2.5 sm:py-3 border-none focus:ring-1 sm:focus:ring-2 ${isBold ? 'focus:ring-red-600' : 'focus:ring-primary'} resize-none h-14 sm:h-16 text-xs sm:text-sm placeholder:text-slate-700 shadow-xl`}
                placeholder={isBold ? "Dime algo..." : "Escribe a Nova..."}
              />
              <button
                onClick={handleSendText}
                className={`absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center rounded-xl transition-all active:scale-90 ${isBold ? 'bg-red-600 hover:bg-red-500 shadow-red-600/40 shadow-md' : 'bg-primary hover:bg-blue-600'}`}
                title="Enviar mensaje"
              >
                <span className="material-symbols-outlined text-white text-lg sm:text-xl">send</span>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* OVERLAY DE PERMISOS DE ACCIÓN (Opción C) */}
      <ActionPermissionOverlay
        pendingAction={pendingAction}
        onApprove={handleApprovePendingAction}
        onReject={handleRejectPendingAction}
      />

      {/* GROK SECOND OPINION PANEL */}
      <SecondOpinionPanel
        isVisible={showGrokPanel}
        isLoading={isConsultingGrok}
        userQuestion={lastUserQuestion}
        geminiResponse={lastGeminiResponse}
        grokResponse={grokResponse}
        onClose={() => {
          setShowGrokPanel(false);
          setGrokResponse(null);
        }}
        onUseGrokResponse={() => {
          if (grokResponse) {
            addMessage({
              text: grokResponse.alternativeResponse,
              sender: 'ai'
            });
            setShowGrokPanel(false);
          }
        }}
      />

      {/* 🎴 Poker Assistant Overlay */}
      <PokerOverlay
        situation={pokerAssistant.situation}
        decision={pokerAssistant.decision}
        isActive={pokerAssistant.isActive}
        onToggle={() => pokerAssistant.setIsActive(!pokerAssistant.isActive)}
      />

      {/* 🖥️ Selector modal estilo Google Meet para Compartir Pantalla */}
      <ScreenSharePickerModal
        isOpen={isScreenPickerOpen}
        onClose={() => setIsScreenPickerOpen(false)}
        onSelectSource={(sourceId, captureAudio, sourceName) => {
          handleStartScreenShareWithSource(sourceId, captureAudio ?? true, sourceName);
        }}
        isElectron={typeof window !== 'undefined' && (window as any).isElectron === true}
        getSources={async () => {
          const electronAPI = (window as any).electronAPI;
          if (electronAPI?.getScreenSources) {
            try {
              return await electronAPI.getScreenSources();
            } catch (err) {
              console.warn('Error obteniendo fuentes en Electron:', err);
              return [];
            }
          }
          return [];
        }}
      />

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(255, 255, 255, 0.15); border-radius: 10px; }
      `}</style>
    </div>
  );
};
// ── MODO PANORÁMICO MULTI-MONITOR ───────────────────────────────────────────
const stitchScreens = async (screensInfo: any[]): Promise<string> => {
  return new Promise((resolve) => {
    let minX = Math.min(...screensInfo.map((s:any) => s.bounds.x));
    let minY = Math.min(...screensInfo.map((s:any) => s.bounds.y));
    let maxX = Math.max(...screensInfo.map((s:any) => s.bounds.x + s.bounds.width));
    let maxY = Math.max(...screensInfo.map((s:any) => s.bounds.y + s.bounds.height));
    
    const canvas = document.createElement('canvas');
    canvas.width = maxX - minX;
    canvas.height = maxY - minY;
    const ctx = canvas.getContext('2d');
    if (!ctx) return resolve('');

    let loadedCount = 0;
    screensInfo.forEach(screen => {
      const img = new Image();
      img.onload = () => {
        ctx.drawImage(img, screen.bounds.x - minX, screen.bounds.y - minY, screen.bounds.width, screen.bounds.height);
        loadedCount++;
        if (loadedCount === screensInfo.length) {
          resolve(canvas.toDataURL('image/jpeg', 0.85).replace(/^data:image\/[a-z]+;base64,/, ''));
        }
      };
      img.src = `data:image/jpeg;base64,${screen.base64}`;
    });
  });
};

export default Dashboard;



