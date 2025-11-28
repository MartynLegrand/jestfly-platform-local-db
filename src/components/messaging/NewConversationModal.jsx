import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Search, X, Check, Users, MessageCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import JButton from '@/components/ui/JButton';
import JBadge from '@/components/ui/JBadge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { MessagingService } from './MessagingService';

export default function NewConversationModal({ 
  isOpen, 
  onClose, 
  userId, 
  userProfile,
  onConversationCreated 
}) {
  const [search, setSearch] = useState('');
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [groupName, setGroupName] = useState('');
  const [mode, setMode] = useState('direct'); // direct or group
  const [isCreating, setIsCreating] = useState(false);

  // Get following list
  const { data: following = [] } = useQuery({
    queryKey: ['following-for-dm', userId],
    queryFn: () => base44.entities.UserFollow.filter({ follower_id: userId }),
    enabled: !!userId && isOpen,
  });

  // Get all profiles
  const { data: profiles = [] } = useQuery({
    queryKey: ['profiles-for-dm', search],
    queryFn: async () => {
      const all = await base44.entities.Profile.list('-created_date', 100);
      return all.filter(p => p.created_by !== userId);
    },
    enabled: isOpen,
  });

  const followingIds = following.map(f => f.following_id);

  const filteredProfiles = profiles.filter(p => {
    if (!search) return followingIds.includes(p.created_by); // Show following by default
    const lowerSearch = search.toLowerCase();
    return p.display_name?.toLowerCase().includes(lowerSearch) ||
           p.created_by?.toLowerCase().includes(lowerSearch);
  });

  const toggleUser = (profile) => {
    if (mode === 'direct') {
      setSelectedUsers([profile]);
    } else {
      setSelectedUsers(prev => {
        const exists = prev.find(p => p.created_by === profile.created_by);
        if (exists) {
          return prev.filter(p => p.created_by !== profile.created_by);
        }
        return [...prev, profile];
      });
    }
  };

  const handleCreate = async () => {
    if (selectedUsers.length === 0) return;

    setIsCreating(true);
    try {
      let conversation;

      if (mode === 'direct' && selectedUsers.length === 1) {
        conversation = await MessagingService.getOrCreateDirectConversation(
          userId,
          selectedUsers[0].created_by,
          selectedUsers[0]
        );
      } else {
        conversation = await MessagingService.createGroupConversation(
          userId,
          userProfile,
          selectedUsers.map(p => ({
            user_id: p.created_by,
            user_name: p.display_name,
            user_avatar: p.avatar_url,
            user_persona: p.persona_type,
          })),
          groupName || `Grupo (${selectedUsers.length + 1})`,
          null
        );
      }

      onConversationCreated(conversation);
      handleClose();
    } catch (err) {
      console.error(err);
    }
    setIsCreating(false);
  };

  const handleClose = () => {
    setSearch('');
    setSelectedUsers([]);
    setGroupName('');
    setMode('direct');
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="bg-surface border-borderSubtle max-w-md">
        <DialogHeader>
          <DialogTitle className="text-white">Nova Conversa</DialogTitle>
        </DialogHeader>

        <Tabs value={mode} onValueChange={setMode}>
          <TabsList className="w-full bg-white/5">
            <TabsTrigger value="direct" className="flex-1 gap-2">
              <MessageCircle className="h-4 w-4" />
              Direta
            </TabsTrigger>
            <TabsTrigger value="group" className="flex-1 gap-2">
              <Users className="h-4 w-4" />
              Grupo
            </TabsTrigger>
          </TabsList>

          <TabsContent value="direct" className="mt-4">
            {/* Search */}
            <div className="relative mb-4">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar usuário..."
                className="pl-9 bg-white/5 border-white/10"
              />
            </div>

            {/* User List */}
            <div className="max-h-64 overflow-y-auto space-y-2">
              {filteredProfiles.length === 0 ? (
                <p className="text-center text-gray-500 py-4">
                  {search ? 'Nenhum usuário encontrado' : 'Siga alguém para enviar mensagem'}
                </p>
              ) : (
                filteredProfiles.map(profile => {
                  const isSelected = selectedUsers.some(p => p.created_by === profile.created_by);
                  return (
                    <motion.button
                      key={profile.id}
                      onClick={() => toggleUser(profile)}
                      className={cn(
                        "w-full flex items-center gap-3 p-3 rounded-xl transition-all",
                        isSelected 
                          ? "bg-purple-500/20 border border-purple-500/30" 
                          : "hover:bg-white/5"
                      )}
                    >
                      <img
                        src={profile.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${profile.created_by}`}
                        alt={profile.display_name}
                        className="w-10 h-10 rounded-full border border-white/10"
                      />
                      <div className="flex-1 text-left">
                        <p className="font-medium text-white">{profile.display_name}</p>
                        <div className="flex items-center gap-2">
                          {profile.persona_type === 'artist' && (
                            <JBadge variant="info" size="sm">Artista</JBadge>
                          )}
                        </div>
                      </div>
                      {isSelected && (
                        <div className="w-6 h-6 rounded-full bg-purple-500 flex items-center justify-center">
                          <Check className="h-4 w-4 text-white" />
                        </div>
                      )}
                    </motion.button>
                  );
                })
              )}
            </div>
          </TabsContent>

          <TabsContent value="group" className="mt-4 space-y-4">
            {/* Group Name */}
            <Input
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              placeholder="Nome do grupo"
              className="bg-white/5 border-white/10"
            />

            {/* Selected Users */}
            {selectedUsers.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {selectedUsers.map(profile => (
                  <div
                    key={profile.id}
                    className="flex items-center gap-2 px-2 py-1 rounded-full bg-purple-500/20 border border-purple-500/30"
                  >
                    <img
                      src={profile.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${profile.created_by}`}
                      alt=""
                      className="w-5 h-5 rounded-full"
                    />
                    <span className="text-sm text-white">{profile.display_name}</span>
                    <button onClick={() => toggleUser(profile)}>
                      <X className="h-3 w-3 text-gray-400" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Adicionar participantes..."
                className="pl-9 bg-white/5 border-white/10"
              />
            </div>

            {/* User List */}
            <div className="max-h-48 overflow-y-auto space-y-2">
              {filteredProfiles.map(profile => {
                const isSelected = selectedUsers.some(p => p.created_by === profile.created_by);
                return (
                  <motion.button
                    key={profile.id}
                    onClick={() => toggleUser(profile)}
                    className={cn(
                      "w-full flex items-center gap-3 p-2 rounded-lg transition-all",
                      isSelected 
                        ? "bg-purple-500/20" 
                        : "hover:bg-white/5"
                    )}
                  >
                    <img
                      src={profile.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${profile.created_by}`}
                      alt=""
                      className="w-8 h-8 rounded-full"
                    />
                    <span className="text-sm text-white">{profile.display_name}</span>
                    {isSelected && <Check className="h-4 w-4 text-purple-400 ml-auto" />}
                  </motion.button>
                );
              })}
            </div>
          </TabsContent>
        </Tabs>

        {/* Actions */}
        <div className="flex justify-end gap-2 mt-4">
          <JButton variant="ghost" onClick={handleClose}>
            Cancelar
          </JButton>
          <JButton
            onClick={handleCreate}
            disabled={selectedUsers.length === 0 || isCreating}
          >
            {isCreating ? 'Criando...' : 'Iniciar Conversa'}
          </JButton>
        </div>
      </DialogContent>
    </Dialog>
  );
}