import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { MessageCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

import GlassCard from '@/components/ui/GlassCard';
import ConversationList from '@/components/messaging/ConversationList';
import ChatWindow from '@/components/messaging/ChatWindow';
import NewConversationModal from '@/components/messaging/NewConversationModal';
import { MessagingService } from '@/components/messaging/MessagingService';

export default function Messages() {
  const [user, setUser] = useState(null);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [showNewModal, setShowNewModal] = useState(false);

  // Load user
  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  // Get user profile
  const { data: profiles = [] } = useQuery({
    queryKey: ['user-profile', user?.email],
    queryFn: () => base44.entities.Profile.filter({ created_by: user?.email }),
    enabled: !!user?.email,
  });
  const userProfile = profiles[0];

  // Check URL for conversation param
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const convId = params.get('conversation');
    if (convId && user) {
      MessagingService.getConversation(convId).then(conv => {
        if (conv) setSelectedConversation(conv);
      });
    }
  }, [user]);

  const handleSelectConversation = (conv) => {
    setSelectedConversation(conv);
    // Update URL
    const url = new URL(window.location.href);
    url.searchParams.set('conversation', conv.id);
    window.history.pushState({}, '', url);
  };

  const handleBack = () => {
    setSelectedConversation(null);
    const url = new URL(window.location.href);
    url.searchParams.delete('conversation');
    window.history.pushState({}, '', url);
  };

  const handleNewConversation = (conv) => {
    handleSelectConversation(conv);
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
    <div className="h-[calc(100vh-4rem)] p-4 md:p-6">
      <GlassCard padding="none" className="h-full overflow-hidden">
        <div className="flex h-full">
          {/* Conversation List - Hidden on mobile when chat is open */}
          <div className={cn(
            "w-full lg:w-80 border-r border-white/5 flex-shrink-0",
            selectedConversation && "hidden lg:block"
          )}>
            <ConversationList
              userId={user.email}
              selectedId={selectedConversation?.id}
              onSelect={handleSelectConversation}
              onNewConversation={() => setShowNewModal(true)}
            />
          </div>

          {/* Chat Window */}
          <div className={cn(
            "flex-1",
            !selectedConversation && "hidden lg:flex"
          )}>
            {selectedConversation ? (
              <ChatWindow
                conversation={selectedConversation}
                userId={user.email}
                userProfile={userProfile}
                onBack={handleBack}
              />
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-center p-6">
                <div className="w-24 h-24 rounded-full bg-purple-500/20 flex items-center justify-center mb-4">
                  <MessageCircle className="h-10 w-10 text-purple-400" />
                </div>
                <h3 className="text-xl font-semibold text-white mb-2">Suas Mensagens</h3>
                <p className="text-gray-400 max-w-sm">
                  Selecione uma conversa ou inicie uma nova para começar a trocar mensagens
                </p>
              </div>
            )}
          </div>
        </div>
      </GlassCard>

      {/* New Conversation Modal */}
      <NewConversationModal
        isOpen={showNewModal}
        onClose={() => setShowNewModal(false)}
        userId={user.email}
        userProfile={userProfile}
        onConversationCreated={handleNewConversation}
      />
    </div>
  );
}