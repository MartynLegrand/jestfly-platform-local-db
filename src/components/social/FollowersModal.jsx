import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Users, UserPlus, Search, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import JBadge from '@/components/ui/JBadge';
import FollowButton from './FollowButton';
import { FollowService } from './FollowService';

export default function FollowersModal({ 
  userId, 
  currentUserId,
  open, 
  onOpenChange,
  defaultTab = 'followers' 
}) {
  const [tab, setTab] = useState(defaultTab);
  const [search, setSearch] = useState('');

  const { data: followers = [], isLoading: loadingFollowers } = useQuery({
    queryKey: ['followers', userId],
    queryFn: () => FollowService.getFollowers(userId),
    enabled: open && tab === 'followers',
  });

  const { data: following = [], isLoading: loadingFollowing } = useQuery({
    queryKey: ['following', userId],
    queryFn: () => FollowService.getFollowing(userId),
    enabled: open && tab === 'following',
  });

  const { data: mutual = [], isLoading: loadingMutual } = useQuery({
    queryKey: ['mutual', userId],
    queryFn: () => FollowService.getMutualFollows(userId),
    enabled: open && tab === 'mutual',
  });

  const getData = () => {
    switch (tab) {
      case 'followers': return followers;
      case 'following': return following;
      case 'mutual': return mutual;
      default: return [];
    }
  };

  const getUser = (item) => {
    if (tab === 'followers') {
      return {
        id: item.follower_id,
        name: item.follower_name,
        avatar: item.follower_avatar,
      };
    } else {
      return {
        id: item.following_id,
        name: item.following_name,
        avatar: item.following_avatar,
        persona: item.following_persona,
      };
    }
  };

  const data = getData();
  const filteredData = search 
    ? data.filter(item => {
        const user = getUser(item);
        return user.name?.toLowerCase().includes(search.toLowerCase());
      })
    : data;

  const isLoading = loadingFollowers || loadingFollowing || loadingMutual;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-surface border-borderSubtle max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-white">
            <Users className="h-5 w-5 text-purple-400" />
            Conexões
          </DialogTitle>
        </DialogHeader>

        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="w-full bg-white/5">
            <TabsTrigger value="followers" className="flex-1">
              Seguidores
              <JBadge variant="outline" size="sm" className="ml-2">
                {followers.length}
              </JBadge>
            </TabsTrigger>
            <TabsTrigger value="following" className="flex-1">
              Seguindo
              <JBadge variant="outline" size="sm" className="ml-2">
                {following.length}
              </JBadge>
            </TabsTrigger>
            <TabsTrigger value="mutual" className="flex-1">
              Mútuos
              <JBadge variant="outline" size="sm" className="ml-2">
                {mutual.length}
              </JBadge>
            </TabsTrigger>
          </TabsList>

          {/* Search */}
          <div className="relative mt-4">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
            <Input
              placeholder="Buscar..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 bg-white/5 border-white/10"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2"
              >
                <X className="h-4 w-4 text-gray-500" />
              </button>
            )}
          </div>

          {/* Content */}
          <div className="mt-4 max-h-[400px] overflow-y-auto space-y-2">
            {isLoading ? (
              <div className="space-y-2">
                {[1, 2, 3].map(i => (
                  <div key={i} className="h-14 bg-white/5 rounded-lg animate-pulse" />
                ))}
              </div>
            ) : filteredData.length === 0 ? (
              <div className="text-center py-8">
                <Users className="h-10 w-10 text-gray-700 mx-auto mb-3" />
                <p className="text-gray-500">
                  {search ? 'Nenhum resultado' : 'Nenhuma conexão ainda'}
                </p>
              </div>
            ) : (
              <AnimatePresence>
                {filteredData.map((item, idx) => {
                  const user = getUser(item);
                  return (
                    <motion.div
                      key={user.id}
                      initial={{ opacity: 0, y: 5 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -5 }}
                      transition={{ delay: idx * 0.02 }}
                      className="flex items-center gap-3 p-3 rounded-xl bg-white/[0.02] hover:bg-white/[0.05] transition-colors"
                    >
                      <Link 
                        to={createPageUrl(`PublicProfile?id=${user.id}`)}
                        onClick={() => onOpenChange(false)}
                      >
                        <img
                          src={user.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.id}`}
                          alt={user.name}
                          className="w-10 h-10 rounded-full border border-white/10"
                        />
                      </Link>

                      <div className="flex-1 min-w-0">
                        <Link 
                          to={createPageUrl(`PublicProfile?id=${user.id}`)}
                          onClick={() => onOpenChange(false)}
                        >
                          <p className="text-sm font-medium text-white hover:text-purple-400 truncate">
                            {user.name}
                          </p>
                        </Link>
                        {user.persona && (
                          <p className="text-xs text-gray-500 capitalize">{user.persona}</p>
                        )}
                      </div>

                      {currentUserId && currentUserId !== user.id && (
                        <FollowButton
                          currentUserId={currentUserId}
                          targetUserId={user.id}
                          size="sm"
                          showDropdown={false}
                        />
                      )}
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            )}
          </div>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}