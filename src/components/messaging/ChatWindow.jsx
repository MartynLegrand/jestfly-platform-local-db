import React, { useState, useEffect, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  Send, ArrowLeft, MoreVertical, Image, Smile, Paperclip,
  Pin, Archive, Trash2, CheckCheck, Check
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import moment from 'moment';
import { toast } from 'sonner';

import JAvatar from '@/components/ui/JAvatar';
import JButton from '@/components/ui/JButton';
import JBadge from '@/components/ui/JBadge';
import { Input } from '@/components/ui/input';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { messagingService } from './MessagingService';
import { base44 } from '@/api/base44Client';

export default function ChatWindow({ conversation, userId, userProfile, onBack }) {
  const [message, setMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const queryClient = useQueryClient();

  // Buscar mensagens
  const { data: messages = [], isLoading } = useQuery({
    queryKey: ['messages', conversation.id],
    queryFn: () => messagingService.getMessages(conversation.id, 100),
    enabled: !!conversation.id,
    refetchInterval: 5000, // Polling a cada 5s
  });

  // Marcar como lida ao abrir
  useEffect(() => {
    if (conversation.id && userId) {
      messagingService.markAsRead(conversation.id, userId);
      queryClient.invalidateQueries(['conversations']);
    }
  }, [conversation.id, userId, messages.length]);

  // Scroll para baixo
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Enviar mensagem
  const sendMutation = useMutation({
    mutationFn: (content) => messagingService.sendMessage(
      conversation.id,
      content
    ),
    onSuccess: () => {
      queryClient.invalidateQueries(['messages', conversation.id]);
      queryClient.invalidateQueries(['conversations']);
      setMessage('');
    },
    onError: (err) => toast.error(err.message),
  });

  // Upload de mídia
  const uploadMutation = useMutation({
    mutationFn: async (file) => {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      return messagingService.sendMessage(
        conversation.id,
        file.name,
        { type: 'image', attachments: [{ url: file_url, name: file.name, size: file.size }] }
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['messages', conversation.id]);
      queryClient.invalidateQueries(['conversations']);
    },
  });

  // Toggle pin
  const pinMutation = useMutation({
    mutationFn: () => messagingService.archiveConversation(conversation.id, userId),
    onSuccess: () => {
      queryClient.invalidateQueries(['conversations']);
      toast.success(conversation.is_pinned ? 'Conversa desafixada' : 'Conversa fixada');
    },
  });

  // Toggle archive
  const archiveMutation = useMutation({
    mutationFn: () => messagingService.archiveConversation(conversation.id, userId),
    onSuccess: () => {
      queryClient.invalidateQueries(['conversations']);
      toast.success(conversation.is_archived ? 'Conversa desarquivada' : 'Conversa arquivada');
      onBack();
    },
  });

  const handleSend = () => {
    if (!message.trim()) return;
    sendMutation.mutate(message.trim());
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        toast.error('Arquivo muito grande (máx 10MB)');
        return;
      }
      uploadMutation.mutate(file);
    }
  };

  // Agrupar mensagens por data
  const groupedMessages = messages.reduce((groups, msg) => {
    const date = moment(msg.created_date).format('YYYY-MM-DD');
    if (!groups[date]) groups[date] = [];
    groups[date].push(msg);
    return groups;
  }, {});

  const formatDateHeader = (date) => {
    const m = moment(date);
    if (m.isSame(moment(), 'day')) return 'Hoje';
    if (m.isSame(moment().subtract(1, 'day'), 'day')) return 'Ontem';
    return m.format('DD [de] MMMM');
  };

  // Get other participant for direct chats
  const otherParticipant = conversation.type === 'direct' 
    ? conversation.participants?.find(p => (p.id || p.user_id) !== userId)
    : null;

  const chatName = conversation.name || conversation.title || otherParticipant?.name || otherParticipant?.user_name || 'Grupo';
  const chatAvatar = conversation.avatar_url || otherParticipant?.avatar || otherParticipant?.user_avatar;

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center gap-3 p-4 border-b border-white/5 shrink-0">
        <JButton variant="ghost" size="icon" className="lg:hidden" onClick={onBack}>
          <ArrowLeft className="w-5 h-5" />
        </JButton>
        
        <JAvatar src={chatAvatar} fallback={chatName} />
        
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-white truncate">{chatName}</h3>
          {(otherParticipant?.user_persona === 'artist' || otherParticipant?.persona === 'artist') && (
            <JBadge variant="outline" size="sm">🎵 Artista</JBadge>
          )}
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <JButton variant="ghost" size="icon">
              <MoreVertical className="w-5 h-5" />
            </JButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => pinMutation.mutate()}>
              <Pin className="w-4 h-4 mr-2" />
              {conversation.is_pinned ? 'Desafixar' : 'Fixar'}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => archiveMutation.mutate()}>
              <Archive className="w-4 h-4 mr-2" />
              {conversation.is_archived ? 'Desarquivar' : 'Arquivar'}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {isLoading ? (
          <div className="flex justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-500" />
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <p className="text-gray-500">Nenhuma mensagem ainda</p>
            <p className="text-sm text-gray-600">Envie a primeira mensagem!</p>
          </div>
        ) : (
          Object.entries(groupedMessages).map(([date, msgs]) => (
            <div key={date}>
              {/* Date header */}
              <div className="flex justify-center my-4">
                <span className="px-3 py-1 rounded-full bg-white/5 text-xs text-gray-400">
                  {formatDateHeader(date)}
                </span>
              </div>

              {/* Messages */}
              {msgs.map((msg, idx) => (
                <MessageBubble
                  key={msg.id}
                  message={msg}
                  isOwn={msg.sender_id === userId}
                  showAvatar={idx === 0 || msgs[idx - 1]?.sender_id !== msg.sender_id}
                  showTime={idx === msgs.length - 1 || msgs[idx + 1]?.sender_id !== msg.sender_id}
                />
              ))}
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-4 border-t border-white/5 shrink-0">
        <div className="flex items-center gap-2">
          <label className="cursor-pointer">
            <input 
              type="file" 
              accept="image/*" 
              className="hidden" 
              onChange={handleFileSelect}
            />
            <JButton variant="ghost" size="icon" type="button" asChild>
              <span><Image className="w-5 h-5" /></span>
            </JButton>
          </label>

          <div className="flex-1 relative">
            <Input
              ref={inputRef}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Digite sua mensagem..."
              className="bg-white/5 border-white/10 pr-12"
            />
          </div>

          <JButton 
            size="icon" 
            onClick={handleSend}
            disabled={!message.trim() || sendMutation.isPending}
          >
            <Send className="w-5 h-5" />
          </JButton>
        </div>
      </div>
    </div>
  );
}

function MessageBubble({ message, isOwn, showAvatar, showTime }) {
  const isDeleted = message.is_deleted;
  const isImage = message.type === 'image' && message.media_url;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        "flex gap-2 mb-1",
        isOwn ? "flex-row-reverse" : "flex-row"
      )}
    >
      {/* Avatar */}
      <div className="w-8 shrink-0">
        {showAvatar && !isOwn && (
          <JAvatar
            src={message.sender_avatar}
            fallback={message.sender_name}
            size="sm"
          />
        )}
      </div>

      {/* Bubble */}
      <div className={cn(
        "max-w-[70%] rounded-2xl px-4 py-2",
        isOwn 
          ? "bg-primary text-white rounded-br-sm" 
          : "bg-white/10 text-white rounded-bl-sm",
        isDeleted && "opacity-50 italic"
      )}>
        {!isOwn && showAvatar && (
          <p className="text-xs text-gray-400 mb-1">{message.sender_name}</p>
        )}

        {isImage ? (
          <img 
            src={message.media_url} 
            alt="" 
            className="max-w-full rounded-lg"
          />
        ) : (
          <p className="text-sm whitespace-pre-wrap break-words">
            {message.content}
          </p>
        )}

        {showTime && (
          <div className={cn(
            "flex items-center gap-1 mt-1",
            isOwn ? "justify-end" : "justify-start"
          )}>
            <span className="text-[10px] opacity-60">
              {moment(message.created_date).format('HH:mm')}
            </span>
            {isOwn && (
              message.read_by?.length > 1 
                ? <CheckCheck className="w-3 h-3 text-blue-400" />
                : <Check className="w-3 h-3 opacity-60" />
            )}
            {message.is_edited && (
              <span className="text-[10px] opacity-40">editada</span>
            )}
          </div>
        )}

        {/* Reactions */}
        {message.reactions?.length > 0 && (
          <div className="flex gap-1 mt-1">
            {message.reactions.map((r, i) => (
              <span key={i} className="text-sm">{r.emoji}</span>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
}