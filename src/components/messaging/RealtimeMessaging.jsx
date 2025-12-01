import { useEffect, useRef } from 'react';
import { base44 } from "@/api/base44Client";

/**
 * RealtimeMessaging - Polling-based realtime updates
 * Escuta atualizações de mensagens e conversas via polling
 */

export function useRealtimeMessages(conversationId, onNewMessage) {
  const lastMessageIdRef = useRef(null);
  const pollingIntervalRef = useRef(null);

  useEffect(() => {
    if (!conversationId) return;

    const pollMessages = async () => {
      try {
        const messages = await base44.entities.Message.filter(
          { conversation_id: conversationId },
          '-created_date',
          10
        );

        if (messages.length > 0) {
          const latestMessage = messages[0];
          
          if (lastMessageIdRef.current && latestMessage.id !== lastMessageIdRef.current) {
            if (onNewMessage) {
              onNewMessage(latestMessage);
            }
          }
          
          lastMessageIdRef.current = latestMessage.id;
        }
      } catch (error) {
        console.error('Polling error:', error);
      }
    };

    pollMessages();
    pollingIntervalRef.current = setInterval(pollMessages, 3000);

    return () => {
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
      }
    };
  }, [conversationId, onNewMessage]);
}

export function useRealtimeConversations(userId, onUpdate) {
  const pollingIntervalRef = useRef(null);

  useEffect(() => {
    if (!userId) return;

    const pollConversations = async () => {
      try {
        const conversations = await base44.entities.Conversation.filter({
          participant_ids: userId,
        });

        if (onUpdate) {
          onUpdate(conversations);
        }
      } catch (error) {
        console.error('Conversations polling error:', error);
      }
    };

    pollConversations();
    pollingIntervalRef.current = setInterval(pollConversations, 5000);

    return () => {
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
      }
    };
  }, [userId, onUpdate]);
}

export function useRealtimeNotifications(userId, onNewNotification) {
  const lastCheckRef = useRef(new Date().toISOString());
  const pollingIntervalRef = useRef(null);

  useEffect(() => {
    if (!userId) return;

    const pollNotifications = async () => {
      try {
        const notifications = await base44.entities.Notification.filter(
          { user_id: userId, is_read: false },
          '-created_date',
          20
        );

        const newOnes = notifications.filter(n => 
          new Date(n.created_date) > new Date(lastCheckRef.current)
        );

        if (newOnes.length > 0 && onNewNotification) {
          newOnes.forEach(notification => {
            onNewNotification(notification);
          });
        }

        lastCheckRef.current = new Date().toISOString();
      } catch (error) {
        console.error('Notifications polling error:', error);
      }
    };

    pollNotifications();
    pollingIntervalRef.current = setInterval(pollNotifications, 10000);

    return () => {
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
      }
    };
  }, [userId, onNewNotification]);
}

export function useTypingIndicator(conversationId, userId) {
  const sendTyping = async () => {
    try {
      // Enviar indicador de "digitando" (mock - sem implementação real ainda)
      console.log(`${userId} is typing in ${conversationId}`);
    } catch (error) {
      console.error('Typing indicator error:', error);
    }
  };

  return { sendTyping };
}