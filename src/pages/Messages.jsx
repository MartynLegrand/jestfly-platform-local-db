import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { MessageCircle, Plus, Search } from "lucide-react";
import { cn } from "@/lib/utils";

import PageShell from "@/components/ui/PageShell";
import GlassCard from "@/components/ui/GlassCard";
import GlassBanner from "@/components/ui/GlassBanner";
import JButton from "@/components/ui/JButton";
import { Input } from "@/components/ui/input";

import ConversationList from "@/components/messaging/ConversationList";
import ChatWindow from "@/components/messaging/ChatWindow";
import NewConversationModal from "@/components/messaging/NewConversationModal";
import MessagingService from "@/components/messaging/MessagingService";

export default function Messages() {
  const [user, setUser] = useState(null);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [showNewConversation, setShowNewConversation] = useState(false);
  const [search, setSearch] = useState('');

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  // Parse URL params for conversation
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const conversationId = params.get('conversation');
    if (conversationId && user) {
      MessagingService.getConversation(conversationId).then(conv => {
        if (conv) setSelectedConversation(conv);
      });
    }
  }, [user]);

  // Fetch conversations
  const { data: conversations = [], isLoading } = useQuery({
    queryKey: ['user-conversations', user?.email],
    queryFn: () => MessagingService.getUserConversations(user.email),
    enabled: !!user?.email,
    refetchInterval: 10000, // Poll every 10s
  });

  // Fetch unread count
  const { data: unreadCount = 0 } = useQuery({
    queryKey: ['unread-messages', user?.email],
    queryFn: () => MessagingService.getUnreadCount(user.email),
    enabled: !!user?.email,
    refetchInterval: 10000,
  });

  // Filter conversations
  const filteredConversations = conversations.filter(conv => {
    if (!search) return true;
    const query = search.toLowerCase();
    
    if (conv.type === 'direct') {
      const otherParticipant = conv.participants?.find(p => p.user_id !== user?.email);
      return otherParticipant?.user_name?.toLowerCase().includes(query);
    } else {
      return conv.title?.toLowerCase().includes(query);
    }
  });

  const handleConversationSelect = (conv) => {
    setSelectedConversation(conv);
    // Mark as read
    if (user) {
      MessagingService.markAsRead(conv.id, user.email);
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <GlassCard className="max-w-md text-center p-8">
          <MessageCircle className="h-16 w-16 text-purple-400 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-white mb-2">Mensagens</h2>
          <p className="text-gray-400">Faça login para acessar suas mensagens</p>
        </GlassCard>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="h-screen flex flex-col">
        {/* Header - Mobile only */}
        <div className="lg:hidden border-b border-borderSubtle bg-surface/50 backdrop-blur-sm">
          <div className="p-4">
            <div className="flex items-center justify-between mb-3">
              <h1 className="text-xl font-bold text-textPrimary">Mensagens</h1>
              <JButton size="sm" onClick={() => setShowNewConversation(true)}>
                <Plus className="w-4 h-4" />
              </JButton>
            </div>
            {unreadCount > 0 && (
              <p className="text-sm text-textSecondary">
                {unreadCount} mensage{unreadCount > 1 ? 'ns' : 'm'} não lida{unreadCount > 1 ? 's' : ''}
              </p>
            )}
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 flex overflow-hidden">
          {/* Sidebar - Desktop */}
          <div className={cn(
            "w-full lg:w-80 border-r border-borderSubtle bg-surface/30 backdrop-blur-sm flex flex-col",
            selectedConversation && "hidden lg:flex"
          )}>
            {/* Sidebar Header */}
            <div className="hidden lg:block p-4 border-b border-borderSubtle">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold text-textPrimary">Mensagens</h2>
                <JButton size="sm" onClick={() => setShowNewConversation(true)}>
                  <Plus className="w-4 h-4" />
                </JButton>
              </div>
              
              {/* Search */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-textSecondary" />
                <Input
                  placeholder="Buscar conversas..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-10 bg-surface border-borderSubtle"
                />
              </div>
            </div>

            {/* Conversations List */}
            <div className="flex-1 overflow-y-auto">
              <ConversationList
                conversations={filteredConversations}
                currentUserId={user.email}
                selectedId={selectedConversation?.id}
                onSelect={handleConversationSelect}
                isLoading={isLoading}
              />
            </div>
          </div>

          {/* Chat Area */}
          <div className={cn(
            "flex-1 flex flex-col",
            !selectedConversation && "hidden lg:flex"
          )}>
            {selectedConversation ? (
              <ChatWindow
                conversation={selectedConversation}
                currentUser={user}
                onBack={() => setSelectedConversation(null)}
              />
            ) : (
              <div className="hidden lg:flex flex-1 items-center justify-center">
                <div className="text-center">
                  <MessageCircle className="w-16 h-16 text-gray-600 mx-auto mb-4" />
                  <p className="text-textSecondary">Selecione uma conversa</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* New Conversation Modal */}
        <NewConversationModal
          isOpen={showNewConversation}
          onClose={() => setShowNewConversation(false)}
          currentUserId={user.email}
          onConversationCreated={(conv) => {
            setSelectedConversation(conv);
            setShowNewConversation(false);
          }}
        />
      </div>
    </div>
  );
}