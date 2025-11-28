import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { 
  Search, Plus, Pin, BellOff, Archive, MoreHorizontal,
  MessageCircle, Users, Headphones, Calendar
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';

import { Input } from '@/components/ui/input';
import JBadge from '@/components/ui/JBadge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { MessagingService } from './MessagingService';

const TYPE_ICONS = {
  direct: MessageCircle,
  group: Users,
  support: Headphones,
  booking: Calendar,
};

export default function ConversationList({ 
  userId, 
  selectedId, 
  onSelect,
  onNewConversation 
}) {
  const [search, setSearch] = useState('');

  const { data: conversations = [], isLoading } = useQuery({
    queryKey: ['conversations', userId],
    queryFn: () => MessagingService.getUserConversations(userId),
    enabled: !!userId,
    refetchInterval: 10000, // Refresh every 10s
  });

  const filteredConversations = conversations.filter(conv => {
    if (!search) return true;
    const lowerSearch = search.toLowerCase();
    
    // Search by participant name or title
    if (conv.title?.toLowerCase().includes(lowerSearch)) return true;
    return conv.participants?.some(p => 
      p.user_name?.toLowerCase().includes(lowerSearch)
    );
  });

  const getConversationDisplay = (conv) => {
    if (conv.type === 'group' || conv.title) {
      return {
        name: conv.title || 'Grupo',
        avatar: conv.avatar_url,
      };
    }

    // Direct conversation - show other participant
    const other = conv.participants?.find(p => p.user_id !== userId);
    return {
      name: other?.user_name || 'Usuário',
      avatar: other?.user_avatar,
      persona: other?.user_persona,
    };
  };

  const handleAction = async (convId, action) => {
    switch (action) {
      case 'pin':
        await MessagingService.pinConversation(convId, true);
        break;
      case 'unpin':
        await MessagingService.pinConversation(convId, false);
        break;
      case 'mute':
        await MessagingService.muteConversation(convId, userId, true);
        break;
      case 'unmute':
        await MessagingService.muteConversation(convId, userId, false);
        break;
      case 'archive':
        await MessagingService.archiveConversation(convId, true);
        break;
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b border-white/5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-white">Mensagens</h2>
          <button
            onClick={onNewConversation}
            className="p-2 rounded-lg bg-purple-500/20 text-purple-400 hover:bg-purple-500/30 transition-colors"
          >
            <Plus className="h-5 w-5" />
          </button>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar conversas..."
            className="pl-9 bg-white/5 border-white/10"
          />
        </div>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto">
        {isLoading ? (
          <div className="space-y-2 p-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-16 bg-white/5 rounded-xl animate-pulse" />
            ))}
          </div>
        ) : filteredConversations.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center p-6">
            <MessageCircle className="h-12 w-12 text-gray-700 mb-3" />
            <p className="text-gray-500 text-sm">
              {search ? 'Nenhuma conversa encontrada' : 'Nenhuma conversa ainda'}
            </p>
          </div>
        ) : (
          <div className="p-2 space-y-1">
            <AnimatePresence>
              {filteredConversations.map((conv, idx) => {
                const display = getConversationDisplay(conv);
                const unread = conv.unread_counts?.[userId] || 0;
                const TypeIcon = TYPE_ICONS[conv.type];
                const isSelected = selectedId === conv.id;
                const isMuted = conv.participants?.find(p => p.user_id === userId)?.is_muted;

                return (
                  <motion.div
                    key={conv.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.02 }}
                    onClick={() => onSelect(conv)}
                    className={cn(
                      "flex items-center gap-3 p-3 rounded-xl cursor-pointer transition-all group",
                      isSelected 
                        ? "bg-purple-500/20 border border-purple-500/30" 
                        : "hover:bg-white/5"
                    )}
                  >
                    {/* Avatar */}
                    <div className="relative shrink-0">
                      <img
                        src={display.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${display.name}`}
                        alt={display.name}
                        className="w-12 h-12 rounded-full border border-white/10"
                      />
                      {conv.type !== 'direct' && (
                        <div className="absolute -bottom-1 -right-1 p-1 rounded-full bg-surface border border-white/10">
                          <TypeIcon className="h-3 w-3 text-gray-400" />
                        </div>
                      )}
                      {conv.is_pinned && (
                        <div className="absolute -top-1 -right-1 p-0.5 rounded-full bg-amber-500">
                          <Pin className="h-2.5 w-2.5 text-white" />
                        </div>
                      )}
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className={cn(
                            "font-medium truncate",
                            unread > 0 ? "text-white" : "text-gray-300"
                          )}>
                            {display.name}
                          </span>
                          {display.persona === 'artist' && (
                            <JBadge variant="info" size="sm">Artista</JBadge>
                          )}
                          {isMuted && <BellOff className="h-3 w-3 text-gray-600" />}
                        </div>
                        <span className="text-xs text-gray-600">
                          {conv.last_message?.sent_at && formatDistanceToNow(
                            new Date(conv.last_message.sent_at),
                            { addSuffix: false, locale: ptBR }
                          )}
                        </span>
                      </div>

                      <div className="flex items-center justify-between mt-0.5">
                        <p className={cn(
                          "text-sm truncate max-w-[180px]",
                          unread > 0 ? "text-gray-300" : "text-gray-500"
                        )}>
                          {conv.last_message?.sender_id === userId && (
                            <span className="text-gray-600">Você: </span>
                          )}
                          {conv.last_message?.content || 'Sem mensagens'}
                        </p>
                        
                        {unread > 0 && (
                          <span className="px-2 py-0.5 text-xs font-bold rounded-full bg-purple-500 text-white">
                            {unread > 99 ? '99+' : unread}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Actions */}
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <button 
                          onClick={(e) => e.stopPropagation()}
                          className="p-1.5 rounded-lg opacity-0 group-hover:opacity-100 hover:bg-white/10 transition-all"
                        >
                          <MoreHorizontal className="h-4 w-4 text-gray-500" />
                        </button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="bg-surface border-borderSubtle">
                        <DropdownMenuItem onClick={() => handleAction(conv.id, conv.is_pinned ? 'unpin' : 'pin')}>
                          <Pin className="h-4 w-4 mr-2" />
                          {conv.is_pinned ? 'Desafixar' : 'Fixar'}
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleAction(conv.id, isMuted ? 'unmute' : 'mute')}>
                          <BellOff className="h-4 w-4 mr-2" />
                          {isMuted ? 'Ativar notificações' : 'Silenciar'}
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleAction(conv.id, 'archive')}>
                          <Archive className="h-4 w-4 mr-2" />
                          Arquivar
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
}