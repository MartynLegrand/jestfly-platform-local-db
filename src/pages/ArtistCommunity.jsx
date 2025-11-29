import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Users, Plus, TrendingUp, MessageSquare, Heart, 
  Eye, Pin, Trash2, Edit2, BarChart2, Target
} from "lucide-react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

import PageShell from "@/components/ui/PageShell";
import GlassCard from "@/components/ui/GlassCard";
import GlassBanner from "@/components/ui/GlassBanner";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import PostCard from "@/components/community/PostCard";
import CreatePostForm from "@/components/community/CreatePostForm";

export default function ArtistCommunity() {
  const [user, setUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [showCreatePost, setShowCreatePost] = useState(false);

  useEffect(() => {
    base44.auth.me().then(async (u) => {
      setUser(u);
      if (u?.email) {
        const profiles = await base44.entities.Profile.filter({ created_by: u.email });
        setUserProfile(profiles[0] || null);
      }
    }).catch(() => {});
  }, []);

  const queryClient = useQueryClient();

  // Buscar posts do artista
  const { data: posts = [], isLoading } = useQuery({
    queryKey: ['artist-posts', user?.email],
    queryFn: () => base44.entities.CommunityPost.filter({ author_id: user?.email }, '-created_date'),
    enabled: !!user?.email,
  });

  // Estatísticas
  const stats = {
    totalPosts: posts.length,
    totalLikes: posts.reduce((sum, p) => sum + (p.likes_count || 0), 0),
    totalComments: posts.reduce((sum, p) => sum + (p.comments_count || 0), 0),
    totalViews: posts.reduce((sum, p) => sum + (p.views_count || 0), 0),
    avgEngagement: posts.length > 0 
      ? ((posts.reduce((sum, p) => sum + (p.likes_count || 0) + (p.comments_count || 0), 0)) / posts.length).toFixed(1)
      : 0,
  };

  // Deletar post
  const deleteMutation = useMutation({
    mutationFn: (postId) => base44.entities.CommunityPost.delete(postId),
    onSuccess: () => {
      queryClient.invalidateQueries(['artist-posts']);
      toast.success('Post deletado');
    },
  });

  // Toggle pin
  const pinMutation = useMutation({
    mutationFn: async ({ postId, isPinned }) => {
      return base44.entities.CommunityPost.update(postId, { is_pinned: !isPinned });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['artist-posts']);
    },
  });

  const handleDelete = (postId) => {
    if (confirm('Deletar este post?')) {
      deleteMutation.mutate(postId);
    }
  };

  const pinnedPosts = posts.filter(p => p.is_pinned);
  const regularPosts = posts.filter(p => !p.is_pinned);

  return (
    <PageShell
      title="Comunidade"
      subtitle="Interaja com sua fanbase"
      actions={
        <JButton onClick={() => setShowCreatePost(true)} glow>
          <Plus className="w-4 h-4 mr-2" />
          Novo Post
        </JButton>
      }
    >
      <div className="space-y-6">
        {/* Banner */}
        <GlassBanner
          icon={Users}
          title="Sua Comunidade"
          subtitle="Compartilhe atualizações e conecte-se com seus fãs"
          gradient="from-purple-500/20 via-pink-500/10 to-transparent"
          iconColor="text-purple-400"
          iconBg="bg-purple-500/20"
        />

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <GlassCard className="text-center">
            <MessageSquare className="w-8 h-8 text-purple-400 mx-auto mb-2" />
            <p className="text-2xl font-bold text-textPrimary">{stats.totalPosts}</p>
            <p className="text-xs text-textSecondary">Posts</p>
          </GlassCard>
          <GlassCard className="text-center">
            <Heart className="w-8 h-8 text-pink-400 mx-auto mb-2" />
            <p className="text-2xl font-bold text-textPrimary">{stats.totalLikes}</p>
            <p className="text-xs text-textSecondary">Likes</p>
          </GlassCard>
          <GlassCard className="text-center">
            <MessageSquare className="w-8 h-8 text-blue-400 mx-auto mb-2" />
            <p className="text-2xl font-bold text-textPrimary">{stats.totalComments}</p>
            <p className="text-xs text-textSecondary">Comentários</p>
          </GlassCard>
          <GlassCard className="text-center">
            <Eye className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
            <p className="text-2xl font-bold text-textPrimary">{stats.totalViews}</p>
            <p className="text-xs text-textSecondary">Views</p>
          </GlassCard>
          <GlassCard className="text-center">
            <TrendingUp className="w-8 h-8 text-amber-400 mx-auto mb-2" />
            <p className="text-2xl font-bold text-textPrimary">{stats.avgEngagement}</p>
            <p className="text-xs text-textSecondary">Eng. Médio</p>
          </GlassCard>
        </div>

        {/* Create Post */}
        {showCreatePost && user && (
          <CreatePostForm
            userId={user.email}
            userProfile={userProfile}
            onSuccess={() => {
              setShowCreatePost(false);
              queryClient.invalidateQueries(['artist-posts']);
            }}
          />
        )}

        {/* Posts */}
        <div>
          {/* Pinned Posts */}
          {pinnedPosts.length > 0 && (
            <div className="mb-6">
              <h3 className="text-sm font-semibold text-textPrimary mb-3 flex items-center gap-2">
                <Pin className="w-4 h-4 text-primary" />
                Posts Fixados
              </h3>
              <div className="space-y-4">
                {pinnedPosts.map((post, idx) => (
                  <PostCard
                    key={post.id}
                    post={post}
                    currentUserId={user?.email}
                    isAdmin={true}
                    onPin={() => pinMutation.mutate({ postId: post.id, isPinned: post.is_pinned })}
                    onDelete={() => handleDelete(post.id)}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Regular Posts */}
          {isLoading ? (
            <div className="space-y-4">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-40 bg-surface animate-pulse rounded-xl" />
              ))}
            </div>
          ) : posts.length === 0 ? (
            <GlassCard className="text-center py-12">
              <MessageSquare className="w-12 h-12 text-gray-600 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-textPrimary mb-2">
                Nenhum post ainda
              </h3>
              <p className="text-textSecondary mb-4">
                Crie seu primeiro post para conectar com sua fanbase
              </p>
              <JButton onClick={() => setShowCreatePost(true)}>
                <Plus className="w-4 h-4 mr-2" />
                Criar Post
              </JButton>
            </GlassCard>
          ) : (
            <div className="space-y-4">
              {regularPosts.map((post, idx) => (
                <PostCard
                  key={post.id}
                  post={post}
                  currentUserId={user?.email}
                  isAdmin={true}
                  onPin={() => pinMutation.mutate({ postId: post.id, isPinned: post.is_pinned })}
                  onDelete={() => handleDelete(post.id)}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </PageShell>
  );
}