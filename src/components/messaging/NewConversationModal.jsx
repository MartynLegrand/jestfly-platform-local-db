import React, { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Search, MessageCircle, Users, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

import JAvatar from '@/components/ui/JAvatar';
import JButton from '@/components/ui/JButton';
import JBadge from '@/components/ui/JBadge';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { messagingService } from './MessagingService';
import { base44 } from '@/api/base44Client';

export default function NewConversationModal({ isOpen, onClose, userId, userProfile, onConversationCreated }) {
  const [search, setSearch] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [isSearching, setIsSearching] = useState(false);

  // Buscar usuários
  const handleSearch = async (query) => {
    setSearch(query);
    if (query.length < 2) {
      setSearchResults([]);
      return;
    }

    setIsSearching(true);
    try {
      const profiles = await base44.entities.Profile.list();
      const results = profiles
        .filter(p => 
          p.created_by !== userId &&
          (p.display_name?.toLowerCase().includes(query.toLowerCase()) ||
           p.created_by.toLowerCase().includes(query.toLowerCase()))
        )
        .slice(0, 10)
        .map(p => ({
          user_id: p.created_by,
          user_name: p.display_name || p.created_by.split('@')[0],
          user_avatar: p.avatar_url,
          user_persona: p.persona_type,
          is_official_artist: p.is_official_artist,
        }));
      setSearchResults(results.filter(u => !selectedUsers.some(s => s.user_id === u.user_id)));
    } catch (err) {
      console.error(err);
    }
    setIsSearching(false);
  };

  // Selecionar usuário
  const handleSelectUser = (user) => {
    setSelectedUsers(prev => [...prev, user]);
    setSearch('');
    setSearchResults([]);
  };

  // Remover usuário selecionado
  const handleRemoveUser = (userId) => {
    setSelectedUsers(prev => prev.filter(u => u.user_id !== userId));
  };

  // Criar conversa
  const createMutation = useMutation({
    mutationFn: async () => {
      if (selectedUsers.length === 0) throw new Error('Selecione pelo menos um usuário');

      const participants = [
        {
          user_id: userId,
          user_name: userProfile?.display_name || userId.split('@')[0],
          user_avatar: userProfile?.avatar_url,
          user_persona: userProfile?.persona_type || 'fan',
          is_admin: true,
        },
        ...selectedUsers.map(u => ({
          user_id: u.user_id,
          user_name: u.user_name,
          user_avatar: u.user_avatar,
          user_persona: u.user_persona || 'fan',
          is_admin: false,
        })),
      ];

      if (selectedUsers.length === 1) {
        return messagingService.getOrCreateConversation(userId, selectedUsers[0].user_id);
      } else {
        const { groupChatService } = await import('./GroupChatService');
        return groupChatService.createGroup(userId, {
          name: selectedUsers.map(u => u.user_name).join(', '),
          member_ids: selectedUsers.map(u => u.user_id),
        });
      }
    },
    onSuccess: (conversation) => {
      toast.success('Conversa criada!');
      onConversationCreated(conversation);
      handleClose();
    },
    onError: (err) => toast.error(err.message),
  });

  const handleClose = () => {
    setSearch('');
    setSearchResults([]);
    setSelectedUsers([]);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="bg-surface border-borderSubtle max-w-md">
        <DialogHeader>
          <DialogTitle className="text-textPrimary">Nova Conversa</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 mt-4">
          {/* Selected Users */}
          {selectedUsers.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {selectedUsers.map(user => (
                <div
                  key={user.user_id}
                  className="flex items-center gap-2 px-2 py-1 rounded-full bg-primary/20 border border-primary/30"
                >
                  <JAvatar src={user.user_avatar} fallback={user.user_name} size="sm" className="w-5 h-5" />
                  <span className="text-sm text-primary">{user.user_name}</span>
                  <button
                    onClick={() => handleRemoveUser(user.user_id)}
                    className="p-0.5 hover:bg-primary/20 rounded-full"
                  >
                    <X className="w-3 h-3 text-primary" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Search Input */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
            <Input
              placeholder="Buscar usuários..."
              value={search}
              onChange={(e) => handleSearch(e.target.value)}
              className="pl-10"
            />
          </div>

          {/* Search Results */}
          <div className="max-h-60 overflow-y-auto space-y-1">
            {isSearching ? (
              <div className="flex justify-center py-4">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-purple-500" />
              </div>
            ) : searchResults.length > 0 ? (
              <AnimatePresence>
                {searchResults.map((user, idx) => (
                  <motion.div
                    key={user.user_id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.03 }}
                    onClick={() => handleSelectUser(user)}
                    className="flex items-center gap-3 p-3 rounded-lg hover:bg-white/5 cursor-pointer transition-colors"
                  >
                    <JAvatar
                      src={user.user_avatar}
                      fallback={user.user_name}
                    />
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-textPrimary truncate">{user.user_name}</p>
                      <p className="text-xs text-textSecondary truncate">{user.user_id}</p>
                    </div>
                    {user.is_official_artist && (
                      <JBadge variant="outline" size="sm">🎵 Artista</JBadge>
                    )}
                  </motion.div>
                ))}
              </AnimatePresence>
            ) : search.length >= 2 ? (
              <p className="text-center text-gray-500 py-4">Nenhum usuário encontrado</p>
            ) : null}
          </div>

          {/* Action Button */}
          <JButton
            className="w-full"
            glow
            onClick={() => createMutation.mutate()}
            disabled={selectedUsers.length === 0 || createMutation.isPending}
          >
            <MessageCircle className="w-4 h-4 mr-2" />
            {createMutation.isPending ? 'Criando...' : 
             selectedUsers.length === 1 ? 'Iniciar Conversa' : 'Criar Grupo'}
          </JButton>
        </div>
      </DialogContent>
    </Dialog>
  );
}