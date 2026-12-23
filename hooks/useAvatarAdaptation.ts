/**
 * hooks/useAvatarAdaptation.ts
 * ─────────────────────────────────────────────────────────────────────────────
 * Hook que expone la lógica de adaptación automática de avatar.
 * Monitorea el flujo de mensajes y gatilla cambios autónomos si
 * detecta preferencias fuertes.
 */

import { useEffect, useRef } from 'react';
import { AvatarLearningService } from '../services/AvatarLearningService';
import { AvatarSettings } from '../types';
import { modelStore } from '../utils/modelStore';

interface UseAvatarAdaptationProps {
  userMessage: string;
  currentAvatar: AvatarSettings;
  updateAvatar: (settings: Partial<AvatarSettings>) => void;
  enabled?: boolean;
}

export function useAvatarAdaptation({
  userMessage,
  currentAvatar,
  updateAvatar,
  enabled = true
}: UseAvatarAdaptationProps) {
  const lastProcessedMessageRef = useRef('');

  useEffect(() => {
    if (!enabled || !userMessage || userMessage === lastProcessedMessageRef.current) return;
    lastProcessedMessageRef.current = userMessage;

    const processAdaptation = async () => {
      // 1. Detectar preferencias explícitas ("me gusta cuando usas...")
      const explicit = AvatarLearningService.learnExplicitPreference(userMessage);
      if (explicit) {
        console.log(`🧠 [useAvatarAdaptation] Preferencia explícita detectada: ${explicit.avatar} para ${explicit.topicOrMood}`);
        const customModel = await modelStore.loadModelByNickname(explicit.avatar);
        if (customModel && currentAvatar.name !== explicit.avatar) {
          updateAvatar({
            modelUrl: customModel.url,
            name: explicit.avatar
          });
        }
        return;
      }

      // 2. Aprendizaje implícito: solo registra sugerencia en consola, sin cambiar la skin automáticamente
      const contexts = AvatarLearningService.detectContext(userMessage);
      if (contexts.length === 0) return;

      const recommendation = AvatarLearningService.getBestAvatar(contexts);
      if (recommendation && recommendation.confidence > 0.6 && currentAvatar.name !== recommendation.avatarName) {
        console.log(`🧠 [useAvatarAdaptation] Sugerencia (sin cambio automático): ${recommendation.avatarName} (Confianza: ${(recommendation.confidence * 100).toFixed(0)}%)`);
      }
    };
    
    processAdaptation();
  }, [userMessage, currentAvatar.name, updateAvatar, enabled]);
}
