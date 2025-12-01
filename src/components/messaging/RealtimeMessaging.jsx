/**
 * RealtimeMessaging - Hook para updates em tempo real de mensagens
 * Usa polling otimizado para simular realtime
 */

import { useEffect, useRef, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQueryClient } from '@tanstack/react-query';

/**
 * Hook para realtime messaging via polling
 * @param {string} conversationId - ID da conversa
 * @param {boolean} enabled - Se o polling está ativo
 * @param {number} interval - Intervalo de polling em ms (padrão: 3000)
 */
export function useRealtimeMessages(conversationId, enabled = true, interval = 3000) {
  const queryClient = useQueryClient();
  const lastMessageIdRef = useRef(null);
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    if (!conversationId || !enabled) return;

    let intervalId;
    let isActive = true;

    const poll = async () => {
      if (!isActive) return;

      try {
        // Buscar novas mensagens
        const messages = await base44.entities.Message.filter(
          { conversation_id: conversationId },
          '-created_date',
          50
        );

        if (messages.length > 0) {
          const latestMessageId = messages[0].id;

          // Se há nova mensagem, invalidar query
          if (lastMessageIdRef.current && lastMessageIdRef.current !== latestMessageId) {
            queryClient.invalidateQueries(['messages', conversationId]);
            queryClient.invalidateQueries(['conversations']);
          }

          lastMessageIdRef.current = latestMessageId;
        }

        setIsOnline(true);
      } catch (error) {
        console.error('Realtime polling error:', error);
        setIsOnline(false);
      }
    };

    // Poll imediato
    poll();

    // Configurar intervalo
    intervalId = setInterval(poll, interval);

    return () => {
      isActive = false;
      if (intervalId) clearInterval(intervalId);
    };
  }, [conversationId, enabled, interval, queryClient]);

  return { isOnline };
}

/**
 * Hook para typing indicators
 * @param {string} conversationId
 * @param {string} userId
 */
export function useTypingIndicator(conversationId, userId) {
  const [typingUsers, setTypingUsers] = useState([]);
  const typingTimeoutRef = useRef(null);

  const startTyping = async () => {
    // Broadcast que está digitando (via metadata na conversa)
    try {
      const conversation = await base44.entities.Conversation.get(conversationId);
      const typing = conversation.metadata?.typing || {};
      typing[userId] = Date.now();

      await base44.entities.Conversation.update(conversationId, {
        metadata: {
          ...conversation.metadata,
          typing,
        },
      });

      // Auto-clear após 5 segundos
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = setTimeout(() => stopTyping(), 5000);
    } catch (e) {
      console.error('Typing indicator error:', e);
    }
  };

  const stopTyping = async () => {
    try {
      const conversation = await base44.entities.Conversation.get(conversationId);
      const typing = conversation.metadata?.typing || {};
      delete typing[userId];

      await base44.entities.Conversation.update(conversationId, {
        metadata: {
          ...conversation.metadata,
          typing,
        },
      });
    } catch (e) {
      console.error('Stop typing error:', e);
    }
  };

  useEffect(() => {
    if (!conversationId) return;

    let intervalId;
    let isActive = true;

    const pollTyping = async () => {
      if (!isActive) return;

      try {
        const conversation = await base44.entities.Conversation.get(conversationId);
        const typing = conversation.metadata?.typing || {};
        const now = Date.now();

        // Filtrar usuários que digitaram nos últimos 5 segundos
        const activeTyping = Object.entries(typing)
          .filter(([uid, timestamp]) => 
            uid !== userId && (now - timestamp) < 5000
          )
          .map(([uid]) => uid);

        setTypingUsers(activeTyping);
      } catch (e) {
        console.error('Typing poll error:', e);
      }
    };

    // Poll a cada 2 segundos
    intervalId = setInterval(pollTyping, 2000);

    return () => {
      isActive = false;
      if (intervalId) clearInterval(intervalId);
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    };
  }, [conversationId, userId]);

  return {
    typingUsers,
    startTyping,
    stopTyping,
  };
}

/**
 * Hook para presence (online/offline)
 */
export function usePresence(userId) {
  const [onlineUsers, setOnlineUsers] = useState(new Set());

  useEffect(() => {
    if (!userId) return;

    let intervalId;
    let isActive = true;

    // Atualizar próprio status
    const updateOwnPresence = async () => {
      try {
        const profiles = await base44.entities.Profile.filter({ created_by: userId });
        if (profiles[0]) {
          await base44.entities.Profile.update(profiles[0].id, {
            last_seen: new Date().toISOString(),
            is_online: true,
          });
        }
      } catch (e) {
        console.error('Presence update error:', e);
      }
    };

    // Buscar status de outros usuários
    const pollPresence = async () => {
      if (!isActive) return;

      try {
        const profiles = await base44.entities.Profile.list();
        const now = Date.now();
        const online = new Set();

        profiles.forEach(p => {
          if (p.last_seen) {
            const lastSeen = new Date(p.last_seen).getTime();
            // Considerar online se visto nos últimos 2 minutos
            if (now - lastSeen < 2 * 60 * 1000) {
              online.add(p.created_by);
            }
          }
        });

        setOnlineUsers(online);
      } catch (e) {
        console.error('Presence poll error:', e);
      }
    };

    // Update próprio status a cada 30s
    updateOwnPresence();
    const presenceInterval = setInterval(updateOwnPresence, 30000);

    // Poll presence de outros a cada 10s
    pollPresence();
    intervalId = setInterval(pollPresence, 10000);

    // Cleanup ao sair
    return () => {
      isActive = false;
      if (intervalId) clearInterval(intervalId);
      if (presenceInterval) clearInterval(presenceInterval);

      // Marcar como offline
      base44.entities.Profile.filter({ created_by: userId }).then(profiles => {
        if (profiles[0]) {
          base44.entities.Profile.update(profiles[0].id, {
            is_online: false,
          });
        }
      });
    };
  }, [userId]);

  const isOnline = (checkUserId) => onlineUsers.has(checkUserId);

  return { onlineUsers, isOnline };
}

export default {
  useRealtimeMessages,
  useTypingIndicator,
  usePresence,
};