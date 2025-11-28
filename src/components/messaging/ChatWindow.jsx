import React, { useState, useRef, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { formatDistanceToNow, format, isToday, isYesterday } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { 
  Send, Image as ImageIcon, Smile, MoreVertical, 
  Reply, Trash2, Edit2, Check, CheckCheck, Loader2,
  Coins, ArrowLeft, Phone, Video, Info
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';

import { Input } from '@/components/ui/input';
import JButton from '@/components/ui/JButton';
import JBadge from '@/components/ui/JBadge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { MessagingService } from './MessagingService';
import { base44 } from '@/api/base44Client';

const REACTIONS = ['❤️', '😂', '😮', '😢', '👍', '🔥'];

// Message Bubble Component
const MessageBubble = ({ message, isOwn, onReply, onEdit, onDelete, onReact, userId }) => {
  const [showActions, setShowActions] = useState(false);

  const formatTime = (date) => format(new Date(date), 'HH:mm');

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        "flex gap-2 group",
        isOwn ? "flex-row-reverse" : "flex-row"
      )}
      onMouseEnter={() => setShowActions(true)}
      onMouseLeave={() => setShowActions(false)}
    >
      {/* Avatar */}
      {!isOwn && (
        <Link to={createPageUrl(`PublicProfile?id=${message.sender_id}`)}>
          <img
            src={message.sender_avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${message.sender_id}`}
            alt={message.sender_name}
            className="w-8 h-8 rounded-full border border-white/10 shrink-0"
          />
        </Link>
      )}

      <div className={cn("max-w-[70%]", isOwn && "items-end")}>
        {/* Reply Preview */}
        {message.reply_to && (
          <div className={cn(
            "text-xs px-3 py-1.5 rounded-t-lg border-l-2 mb-1",
            isOwn 
              ? "bg-purple-500/10 border-purple-500 text-right" 
              : "bg-white/5 border-gray-500"
          )}>
            <span className="text-gray-500">Respondendo a {message.reply_to.sender_name}</span>
            <p className="text-gray-400 truncate">{message.reply_to.content}</p>
          </div>
        )}

        {/* Message Content */}
        <div className={cn(
          "relative rounded-2xl px-4 py-2.5",
          isOwn 
            ? "bg-purple-500 text-white rounded-br-md" 
            : "bg-white/[0.08] text-gray-200 rounded-bl-md"
        )}>
          {/* Sender name for group chats */}
          {!isOwn && message.sender_name && (
            <p className="text-xs text-purple-400 font-medium mb-1">{message.sender_name}</p>
          )}

          {/* Text content */}
          {message.type === 'text' && (
            <p className="whitespace-pre-wrap break-words">{message.content}</p>
          )}

          {/* Image */}
          {message.type === 'image' && message.media_url && (
            <img
              src={message.media_url}
              alt=""
              className="rounded-lg max-w-full max-h-64 mb-2"
            />
          )}

          {/* JestCoin Transfer */}
          {message.type === 'jestcoin' && message.jestcoin_data && (
            <div className="flex items-center gap-2 p-2 rounded-lg bg-amber-500/20">
              <Coins className="h-5 w-5 text-amber-400" />
              <div>
                <p className="font-bold text-amber-400">{message.jestcoin_data.amount} JestCoins</p>
                {message.jestcoin_data.message && (
                  <p className="text-xs text-amber-200">{message.jestcoin_data.message}</p>
                )}
              </div>
            </div>
          )}

          {/* NFT Share */}
          {message.type === 'nft' && message.nft_data && (
            <div className="rounded-lg overflow-hidden bg-black/20">
              <img
                src={message.nft_data.image_url}
                alt={message.nft_data.name}
                className="w-full h-32 object-cover"
              />
              <div className="p-2">
                <p className="font-medium">{message.nft_data.name}</p>
                <p className="text-xs text-gray-400">{message.nft_data.collection}</p>
              </div>
            </div>
          )}

          {/* Time and Status */}
          <div className={cn(
            "flex items-center gap-1 mt-1",
            isOwn ? "justify-end" : "justify-start"
          )}>
            <span className={cn(
              "text-[10px]",
              isOwn ? "text-purple-200" : "text-gray-500"
            )}>
              {formatTime(message.created_date)}
              {message.is_edited && ' (editado)'}
            </span>
            {isOwn && (
              message.read_by?.length > 1 
                ? <CheckCheck className="h-3 w-3 text-purple-200" />
                : <Check className="h-3 w-3 text-purple-200" />
            )}
          </div>
        </div>

        {/* Reactions */}
        {message.reactions?.length > 0 && (
          <div className={cn(
            "flex flex-wrap gap-1 mt-1",
            isOwn && "justify-end"
          )}>
            {Object.entries(
              message.reactions.reduce((acc, r) => {
                acc[r.emoji] = (acc[r.emoji] || 0) + 1;
                return acc;
              }, {})
            ).map(([emoji, count]) => (
              <span 
                key={emoji} 
                className="text-xs px-1.5 py-0.5 rounded-full bg-white/10"
              >
                {emoji} {count}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Actions */}
      <AnimatePresence>
        {showActions && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            className={cn(
              "flex items-center gap-1 self-center",
              isOwn ? "flex-row-reverse" : "flex-row"
            )}
          >
            {/* React */}
            <Popover>
              <PopoverTrigger asChild>
                <button className="p-1 rounded hover:bg-white/10 text-gray-500 hover:text-white">
                  <Smile className="h-4 w-4" />
                </button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-2 bg-surface border-borderSubtle">
                <div className="flex gap-1">
                  {REACTIONS.map(emoji => (
                    <button
                      key={emoji}
                      onClick={() => onReact(message.id, emoji)}
                      className="p-1 hover:bg-white/10 rounded transition-colors text-lg"
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </PopoverContent>
            </Popover>

            {/* Reply */}
            <button 
              onClick={() => onReply(message)}
              className="p-1 rounded hover:bg-white/10 text-gray-500 hover:text-white"
            >
              <Reply className="h-4 w-4" />
            </button>

            {/* More */}
            {isOwn && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="p-1 rounded hover:bg-white/10 text-gray-500 hover:text-white">
                    <MoreVertical className="h-4 w-4" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="bg-surface border-borderSubtle">
                  <DropdownMenuItem onClick={() => onEdit(message)}>
                    <Edit2 className="h-4 w-4 mr-2" />
                    Editar
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => onDelete(message.id)} className="text-red-400">
                    <Trash2 className="h-4 w-4 mr-2" />
                    Apagar
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

// Date Separator
const DateSeparator = ({ date }) => {
  const d = new Date(date);
  let label;
  if (isToday(d)) label = 'Hoje';
  else if (isYesterday(d)) label = 'Ontem';
  else label = format(d, "d 'de' MMMM", { locale: ptBR });

  return (
    <div className="flex items-center gap-4 my-4">
      <div className="flex-1 h-px bg-white/10" />
      <span className="text-xs text-gray-500">{label}</span>
      <div className="flex-1 h-px bg-white/10" />
    </div>
  );
};

// Main Chat Window
export default function ChatWindow({ conversation, userId, userProfile, onBack }) {
  const [message, setMessage] = useState('');
  const [replyingTo, setReplyingTo] = useState(null);
  const [editingMessage, setEditingMessage] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const queryClient = useQueryClient();

  const { data: messages = [], isLoading } = useQuery({
    queryKey: ['messages', conversation?.id],
    queryFn: () => MessagingService.getMessages(conversation.id),
    enabled: !!conversation?.id,
    refetchInterval: 3000, // Poll every 3s
  });

  // Mark as read when opening
  useEffect(() => {
    if (conversation?.id && userId) {
      MessagingService.markAsRead(conversation.id, userId);
    }
  }, [conversation?.id, userId, messages.length]);

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMutation = useMutation({
    mutationFn: (data) => MessagingService.sendMessage(
      conversation.id,
      userId,
      data.content,
      data.options
    ),
    onSuccess: () => {
      queryClient.invalidateQueries(['messages', conversation.id]);
      queryClient.invalidateQueries(['conversations', userId]);
      setMessage('');
      setReplyingTo(null);
    },
  });

  const handleSend = () => {
    if (!message.trim() && !editingMessage) return;

    if (editingMessage) {
      MessagingService.editMessage(editingMessage.id, userId, message).then(() => {
        queryClient.invalidateQueries(['messages', conversation.id]);
        setEditingMessage(null);
        setMessage('');
      });
    } else {
      sendMutation.mutate({
        content: message,
        options: {
          replyTo: replyingTo ? {
            message_id: replyingTo.id,
            content: replyingTo.content,
            sender_name: replyingTo.sender_name,
          } : undefined,
        },
      });
    }
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      sendMutation.mutate({
        content: '',
        options: { type: 'image', mediaUrl: file_url },
      });
    } catch (err) {
      toast.error('Erro no upload');
    }
    setIsUploading(false);
  };

  const handleReact = async (messageId, emoji) => {
    await MessagingService.addReaction(messageId, userId, userProfile?.display_name, emoji);
    queryClient.invalidateQueries(['messages', conversation.id]);
  };

  const handleDelete = async (messageId) => {
    await MessagingService.deleteMessage(messageId, userId);
    queryClient.invalidateQueries(['messages', conversation.id]);
  };

  const handleEdit = (msg) => {
    setEditingMessage(msg);
    setMessage(msg.content);
  };

  // Get other participant info for header
  const otherParticipant = conversation?.participants?.find(p => p.user_id !== userId);
  const displayName = conversation?.title || otherParticipant?.user_name || 'Conversa';
  const displayAvatar = conversation?.avatar_url || otherParticipant?.user_avatar;

  // Group messages by date
  const groupedMessages = messages.reduce((acc, msg) => {
    const date = format(new Date(msg.created_date), 'yyyy-MM-dd');
    if (!acc[date]) acc[date] = [];
    acc[date].push(msg);
    return acc;
  }, {});

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center gap-3 p-4 border-b border-white/5">
        <button onClick={onBack} className="lg:hidden p-2 rounded-lg hover:bg-white/10">
          <ArrowLeft className="h-5 w-5" />
        </button>

        <Link to={createPageUrl(`PublicProfile?id=${otherParticipant?.user_id}`)}>
          <img
            src={displayAvatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${displayName}`}
            alt={displayName}
            className="w-10 h-10 rounded-full border border-white/10"
          />
        </Link>

        <div className="flex-1 min-w-0">
          <h3 className="font-medium text-white truncate">{displayName}</h3>
          {otherParticipant?.user_persona === 'artist' && (
            <JBadge variant="info" size="sm">Artista</JBadge>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button className="p-2 rounded-lg hover:bg-white/10 text-gray-400">
            <Phone className="h-5 w-5" />
          </button>
          <button className="p-2 rounded-lg hover:bg-white/10 text-gray-400">
            <Video className="h-5 w-5" />
          </button>
          <button className="p-2 rounded-lg hover:bg-white/10 text-gray-400">
            <Info className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {isLoading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-purple-400" />
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <div className="w-20 h-20 rounded-full bg-purple-500/20 flex items-center justify-center mb-4">
              <Send className="h-8 w-8 text-purple-400" />
            </div>
            <p className="text-gray-400">Nenhuma mensagem ainda</p>
            <p className="text-sm text-gray-600">Comece a conversa!</p>
          </div>
        ) : (
          Object.entries(groupedMessages).map(([date, msgs]) => (
            <div key={date}>
              <DateSeparator date={date} />
              <div className="space-y-3">
                {msgs.map(msg => (
                  <MessageBubble
                    key={msg.id}
                    message={msg}
                    isOwn={msg.sender_id === userId}
                    userId={userId}
                    onReply={setReplyingTo}
                    onEdit={handleEdit}
                    onDelete={handleDelete}
                    onReact={handleReact}
                  />
                ))}
              </div>
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Reply Preview */}
      <AnimatePresence>
        {replyingTo && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="px-4 py-2 bg-purple-500/10 border-l-2 border-purple-500"
          >
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs text-purple-400">Respondendo a {replyingTo.sender_name}</span>
                <p className="text-sm text-gray-400 truncate">{replyingTo.content}</p>
              </div>
              <button 
                onClick={() => setReplyingTo(null)}
                className="p-1 rounded hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Edit Preview */}
      <AnimatePresence>
        {editingMessage && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="px-4 py-2 bg-amber-500/10 border-l-2 border-amber-500"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs text-amber-400">Editando mensagem</span>
              <button 
                onClick={() => { setEditingMessage(null); setMessage(''); }}
                className="p-1 rounded hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Input */}
      <div className="p-4 border-t border-white/5">
        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleImageUpload}
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
            className="p-2 rounded-lg hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
          >
            {isUploading ? <Loader2 className="h-5 w-5 animate-spin" /> : <ImageIcon className="h-5 w-5" />}
          </button>

          <Input
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSend()}
            placeholder="Digite uma mensagem..."
            className="flex-1 bg-white/5 border-white/10"
          />

          <JButton
            onClick={handleSend}
            disabled={!message.trim() || sendMutation.isPending}
            className="shrink-0"
          >
            {sendMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </JButton>
        </div>
      </div>
    </div>
  );
}

// Missing X import
import { X } from 'lucide-react';