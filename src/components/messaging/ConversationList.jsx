import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { MessageCircle, Plus, Search, Archive, Pin, Users } from 'lucide-react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import moment from 'moment';

import JAvatar from '@/components/ui/JAvatar';
import JButton from '@/components/ui/JButton';
import JBadge from '@/components/ui/JBadge';
import { Input } from '@/components/ui/input';
import { messagingService } from './MessagingService';

export default function ConversationList({ userId, selectedId, onSelect, onNewConversation }) {
  const [search, setSearch] = React.useState('');

  const { data: conversations = [], isLoading } = useQuery({
    queryKey: ['conversations', userId],
    queryFn: () => messagingService.getUserConversations(userId),
    enabled: !!userId,
    refetchInterval: 30000,
  });

  const filteredConversations = conversations.filter(conv => {
    if (!search) return true;
    const query = search.toLowerCase();
    // Handle both old and new participant format
    const participantNames = conv.participants?.map(p => (p.name || p.user_name || '').toLowerCase()).join(' ') || '';
    const title = (conv.name || conv.title || '').toLowerCase();
    return participantNames.includes(query) || title.includes(query);
  });

  const pinnedConversations = filteredConversations.filter(c => c.is_pinned);
  const regularConversations = filteredConversations.filter(c => !c.is_pinned);

  const getConversationName = (conv) => {
    if (conv.name || conv.title) return conv.name || conv.title;
    // For direct chats, show the other participant's name
    const otherParticipants = conv.participants?.filter(p => p.id !== userId) || [];
    if (conv.type === 'direct' && otherParticipants.length > 0) {
      return otherParticipants[0].name || otherParticipants[0].user_name || 'Usuário';
    }
    return otherParticipants.map(p => p.name || p.user_name).join(', ') || 'Conversa';
  };

  const getConversationAvatar = (conv) => {
    if (conv.avatar_url) return conv.avatar_url;
    const otherParticipants = conv.participants?.filter(p => p.id !== userId) || [];
    if (conv.type === 'direct' && otherParticipants.length > 0) {
      return otherParticipants[0].avatar || otherParticipants[0].user_avatar;
    }
    return null;
  };

  const formatTime = (date) => {
    if (!date) return '';
    const m = moment(date);
    if (m.isSame(moment(), 'day')) return m.format('HH:mm');
    if (m.isSame(moment().subtract(1, 'day'), 'day')) return 'Ontem';
    if (m.isSame(moment(), 'week')) return m.format('ddd');
    return m.format('DD/MM');
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b border-white/5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-white">Mensagens</h2>
          <JButton variant="ghost" size="icon" onClick={onNewConversation}>
            <Plus className="w-5 h-5" />
          </JButton>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
          <Input
            placeholder="Buscar conversas..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10 bg-white/5 border-white/10"
          />
        </div>
      </div>

      {/* Conversation List */}
      <div className="flex-1 overflow-y-auto">
        {isLoading ? (
          <div className="p-4 space-y-3">
            {[1, 2, 3].map(i => (
              <div key={i} className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-white/5 animate-pulse" />
                <div className="flex-1">
                  <div className="h-4 w-24 bg-white/5 rounded animate-pulse mb-2" />
                  <div className="h-3 w-32 bg-white/5 rounded animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredConversations.length === 0 ? (
          <div className="p-8 text-center">
            <MessageCircle className="w-12 h-12 text-gray-600 mx-auto mb-3" />
            <p className="text-gray-500">Nenhuma conversa</p>
            <JButton 
              variant="ghost" 
              size="sm" 
              className="mt-2"
              onClick={onNewConversation}
            >
              Iniciar conversa
            </JButton>
          </div>
        ) : (
          <>
            {/* Pinned */}
            {pinnedConversations.length > 0 && (
              <div>
                <p className="px-4 py-2 text-xs text-gray-500 uppercase flex items-center gap-1">
                  <Pin className="w-3 h-3" /> Fixadas
                </p>
                {pinnedConversations.map((conv, idx) => (
                  <ConversationItem
                    key={conv.id}
                    conversation={conv}
                    isSelected={selectedId === conv.id}
                    onClick={() => onSelect(conv)}
                    getName={getConversationName}
                    getAvatar={getConversationAvatar}
                    formatTime={formatTime}
                    index={idx}
                    userId={userId}
                  />
                ))}
              </div>
            )}

            {/* Regular */}
            {regularConversations.map((conv, idx) => (
              <ConversationItem
                key={conv.id}
                conversation={conv}
                isSelected={selectedId === conv.id}
                onClick={() => onSelect(conv)}
                getName={getConversationName}
                getAvatar={getConversationAvatar}
                formatTime={formatTime}
                index={idx}
                userId={userId}
              />
            ))}
          </>
        )}
      </div>
    </div>
  );
}

function ConversationItem({ conversation, isSelected, onClick, getName, getAvatar, formatTime, index, userId }) {
  const conv = conversation;
  // unread_count is an object mapping user_id -> count
  const unreadCount = typeof conv.unread_count === 'object' ? (conv.unread_count?.[userId] || 0) : (conv.unread_count || 0);
  const lastMessageText = conv.last_message;

  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.02 }}
      onClick={onClick}
      className={cn(
        "flex items-center gap-3 px-4 py-3 cursor-pointer transition-colors",
        isSelected ? "bg-primary/10 border-l-2 border-primary" : "hover:bg-white/5",
        unreadCount > 0 && "bg-white/[0.02]"
      )}
    >
      {/* Avatar */}
      <div className="relative shrink-0">
        {conv.type === 'group' ? (
          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-purple-500/30 to-blue-500/30 flex items-center justify-center">
            <Users className="w-5 h-5 text-gray-400" />
          </div>
        ) : (
          <JAvatar
            src={getAvatar(conv)}
            fallback={getName(conv)}
            size="default"
          />
        )}
        {conv.is_pinned && (
          <Pin className="absolute -top-1 -right-1 w-3 h-3 text-primary" />
        )}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between">
          <p className={cn(
            "font-medium truncate",
            unreadCount > 0 ? "text-white" : "text-gray-300"
          )}>
            {getName(conv)}
          </p>
          <span className={cn(
            "text-xs shrink-0 ml-2",
            unreadCount > 0 ? "text-primary" : "text-gray-500"
          )}>
            {formatTime(conv.last_message_at)}
          </span>
        </div>
        <div className="flex items-center justify-between mt-0.5">
          <p className={cn(
            "text-sm truncate",
            unreadCount > 0 ? "text-gray-300" : "text-gray-500"
          )}>
            {lastMessageText || 'Sem mensagens'}
          </p>
          {unreadCount > 0 && (
            <span className="shrink-0 ml-2 min-w-[20px] h-5 px-1.5 rounded-full bg-primary text-white text-xs font-bold flex items-center justify-center">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </div>
      </div>
    </motion.div>
  );
}