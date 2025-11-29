import React, { useState, useEffect, useMemo } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { 
  Users, TrendingUp, Sparkles, Plus, Flame, Star, BarChart2
} from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

import PageShell from "@/components/ui/PageShell";
import GlassCard from "@/components/ui/GlassCard";
import GlassBanner from "@/components/ui/GlassBanner";
import JButton from "@/components/ui/JButton";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import PostCard from "@/components/community/PostCard";
import CreatePostForm from "@/components/community/CreatePostForm";
import FeedFilters from "@/components/community/FeedFilters";
import TrendingTags from "@/components/community/TrendingTags";
import SuggestionsWidget from "@/components/social/SuggestionsWidget";

export default function FanCommunity() {
  const [user, setUser] = useState(null);
  const [userProfile, setUserProfile] = useState(null);
  const [showCreatePost, setShowCreatePost] = useState(false);
  const [filter, setFilter] = useState('all');
  const [sortBy, setSortBy] = useState('recent');

  const queryClient = useQueryClient();

  useEffect(() => {
    base44.auth.me().then(async (u) => {
      setUser(u);
      if (u?.email) {
        const profiles = await base44.entities.Profile.filter({ created_by: u.email });
        setUserProfile(profiles[0] || null);
      }
    }).catch(() => {});
  }, []);

  // Buscar posts
  const { data: posts = [], isLoading } = useQuery({
    queryKey: ['community-posts', filter, sortBy, user?.email],
    queryFn: async () => {
      let postsResult = [];
      
      if (filter === 'following' && user?.email) {
        // Posts de quem você segue
        const follows = await base44.entities.UserFollow.filter({ follower_id: user.email });
        const followingIds = follows.map(f => f.following_id);
        
        const allPosts = await base44.entities.CommunityPost.list('-created_date', 100);
        postsResult = allPosts.filter(p => followingIds.includes(p.author_id));
      } else if (filter === 'artists') {
        // Posts de artistas
        postsResult = await base44.entities.CommunityPost.filter({ author_persona: 'artist' }, '-created_date', 100);
      } else {
        // Todos os posts
        postsResult = await base44.entities.CommunityPost.list('-created_date', 100);
      }

      // Sorting
      if (sortBy === 'trending') {
        postsResult.sort((a, b) => 
          ((b.likes_count || 0) + (b.comments_count || 0) * 2) - 
          ((a.likes_count || 0) + (a.comments_count || 0) * 2)
        );
      } else if (sortBy === 'popular') {
        postsResult.sort((a, b) => (b.likes_count || 0) - (a.likes_count || 0));
      }

      return postsResult;
    },
    refetchInterval: 30000,
  });

  // Buscar featured posts
  const { data: featuredPosts = [] } = useQuery({
    queryKey: ['featured-posts'],
    queryFn: () => base44.entities.CommunityPost.filter({ is_pinned: true }, '-created_date', 3),
  });

  // Calcular stats
  const stats = useMemo(() => ({
    totalPosts: posts.length,
    totalLikes: posts.reduce((sum, p) => sum + (p.likes_count || 0), 0),
    totalComments: posts.reduce((sum, p) => sum + (p.comments_count || 0), 0),
    totalViews: posts.reduce((sum, p) => sum + (p.views_count || 0), 0),
  }), [posts]);

  return (
    <PageShell
      title="Comunidade"
      subtitle="Conecte-se com artistas e outros fãs"
    >
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Main Feed */}
        <div className="lg:col-span-2 space-y-6">
          {/* Banner */}
          <GlassBanner
            icon={Users}
            title="Feed da Comunidade"
            subtitle="Descubra, compartilhe e conecte-se"
            gradient="from-purple-500/20 via-pink-500/10 to-transparent"
            iconColor="text-purple-400"
            iconBg="bg-purple-500/20"
            action={
              <JButton onClick={() => setShowCreatePost(true)} glow>
                <Plus className="w-4 h-4 mr-2" />
                Criar Post
              </JButton>
            }
          />

          {/* Create Post */}
          {showCreatePost && user && (
            <CreatePostForm
              userId={user.email}
              userProfile={userProfile}
              onSuccess={() => {
                setShowCreatePost(false);
                queryClient.invalidateQueries(['community-posts']);
              }}
            />
          )}

          {/* Featured Banner */}
          {featuredPosts.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold text-textPrimary mb-3 flex items-center gap-2">
                <Star className="w-4 h-4 text-amber-400" />
                Em Destaque
              </h3>
              <GlassCard className="border-amber-500/20 bg-amber-500/5">
                {featuredPosts.slice(0, 1).map(post => (
                  <PostCard key={post.id} post={post} currentUserId={user?.email} />
                ))}
              </GlassCard>
            </div>
          )}

          {/* Filters */}
          <FeedFilters
            filter={filter}
            sortBy={sortBy}
            onFilterChange={setFilter}
            onSortChange={setSortBy}
          />

          {/* Posts Feed */}
          {isLoading ? (
            <div className="space-y-4">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-40 bg-surface animate-pulse rounded-xl" />
              ))}
            </div>
          ) : posts.length === 0 ? (
            <GlassCard className="text-center py-12">
              <Users className="w-12 h-12 text-gray-600 mx-auto mb-4" />
              <p className="text-textSecondary">Nenhum post encontrado</p>
              <p className="text-sm text-textSecondary mt-1">
                Ajuste os filtros ou crie o primeiro post!
              </p>
            </GlassCard>
          ) : (
            <div className="space-y-4">
              {posts.map((post, idx) => (
                <motion.div
                  key={post.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                >
                  <PostCard post={post} currentUserId={user?.email} />
                </motion.div>
              ))}
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Trending Tags */}
          <TrendingTags />

          {/* Suggestions */}
          <SuggestionsWidget />

          {/* Community Stats */}
          <GlassCard>
            <h3 className="font-semibold text-textPrimary mb-4 flex items-center gap-2">
              <BarChart2 className="w-4 h-4 text-blue-400" />
              Estatísticas
            </h3>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-textSecondary">Total de posts</span>
                <span className="text-textPrimary font-medium">{stats.totalPosts}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-textSecondary">Total de likes</span>
                <span className="text-pink-400 font-medium">{stats.totalLikes}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-textSecondary">Comentários</span>
                <span className="text-blue-400 font-medium">{stats.totalComments}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-textSecondary">Visualizações</span>
                <span className="text-emerald-400 font-medium">{stats.totalViews}</span>
              </div>
            </div>
          </GlassCard>
        </div>
      </div>
    </PageShell>
  );
}