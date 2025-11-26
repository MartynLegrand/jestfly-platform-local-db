import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Heart, MessageCircle, Share2, Image as ImageIcon,
  Send, Filter, TrendingUp, Clock, Sparkles, UserPlus, X
} from "lucide-react";
import PageShell, { SectionBlock } from "@/components/ui/PageShell";
import JCard from "@/components/ui/JCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import JAvatar from "@/components/ui/JAvatar";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { SlideUp } from "@/components/ui/FadeIn";
import PostCard from "@/components/community/PostCard";
import DailyMissions from "@/components/gamification/DailyMissions";
import LeaderboardWidget from "@/components/gamification/LeaderboardWidget";
import { toast } from "sonner";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";

const FanCommunity = () => {
  const [newPost, setNewPost] = useState("");
  const [filter, setFilter] = useState("all");
  const [showComposer, setShowComposer] = useState(false);
  const [mediaFiles, setMediaFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const queryClient = useQueryClient();

  const [user, setUser] = React.useState(null);
  
  React.useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  // Fetch user profile
  const { data: profiles = [] } = useQuery({
    queryKey: ['user-profile', user?.email],
    queryFn: () => base44.entities.Profile.filter({ created_by: user?.email }),
    enabled: !!user?.email,
  });
  const profile = profiles[0];

  // Fetch following list
  const { data: following = [] } = useQuery({
    queryKey: ['user-following', user?.email],
    queryFn: () => base44.entities.UserFollow.filter({ follower_id: user?.email }),
    enabled: !!user?.email,
  });

  const followingIds = following.map(f => f.following_id);

  const { data: posts = [], isLoading } = useQuery({
    queryKey: ['community-posts', filter],
    queryFn: () => base44.entities.CommunityPost.list('-created_date', 30),
  });

  // Fetch suggested artists to follow
  const { data: suggestedArtists = [] } = useQuery({
    queryKey: ['suggested-artists', user?.email],
    queryFn: async () => {
      const artistProfiles = await base44.entities.Profile.filter({ 
        persona_type: 'artist',
        is_official_artist: true 
      }, '-followers_count', 10);
      return artistProfiles.filter(a => 
        a.created_by !== user?.email && !followingIds.includes(a.created_by)
      );
    },
    enabled: !!user?.email,
  });

  // Fetch trending tags from recent posts
  const trendingTags = React.useMemo(() => {
    const tagCounts = {};
    posts.forEach(p => {
      p.tags?.forEach(tag => {
        tagCounts[tag] = (tagCounts[tag] || 0) + 1;
      });
    });
    return Object.entries(tagCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([tag, count]) => ({ tag, count }));
  }, [posts]);

  // Create post mutation
  const createPost = useMutation({
    mutationFn: async (data) => {
      const post = await base44.entities.CommunityPost.create(data);
      
      // Update daily mission progress for 'post' action
      const today = new Date().toISOString().split('T')[0];
      const missions = await base44.entities.DailyMission.filter({ action_type: 'post', is_active: true });
      
      for (const mission of missions) {
        let progress = await base44.entities.UserMissionProgress.filter({
          user_id: user.email,
          mission_id: mission.id,
          date: today
        });

        if (progress.length === 0) {
          await base44.entities.UserMissionProgress.create({
            user_id: user.email,
            mission_id: mission.id,
            mission_title: mission.title,
            date: today,
            current_count: 1,
            target_count: mission.target_count,
            is_completed: 1 >= mission.target_count
          });
        } else if (!progress[0].is_completed) {
          const newCount = (progress[0].current_count || 0) + 1;
          await base44.entities.UserMissionProgress.update(progress[0].id, {
            current_count: newCount,
            is_completed: newCount >= mission.target_count
          });
        }
      }

      return post;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['community-posts']);
      queryClient.invalidateQueries(['mission-progress']);
      setNewPost("");
      setMediaFiles([]);
      setShowComposer(false);
      toast.success('Post publicado!');
    }
  });

  // Follow mutation
  const followMutation = useMutation({
    mutationFn: async (artistProfile) => {
      await base44.entities.UserFollow.create({
        follower_id: user.email,
        following_id: artistProfile.created_by,
        following_name: artistProfile.display_name,
        following_avatar: artistProfile.avatar_url
      });

      // Update counts
      await base44.entities.Profile.update(artistProfile.id, {
        followers_count: (artistProfile.followers_count || 0) + 1
      });

      if (profile) {
        await base44.entities.Profile.update(profile.id, {
          following_count: (profile.following_count || 0) + 1
        });
      }

      // Notify artist
      await base44.entities.Notification.create({
        user_id: artistProfile.created_by,
        type: 'community',
        title: 'Novo seguidor!',
        message: `${user.full_name} começou a seguir você`,
        icon: 'user-plus'
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['user-following']);
      queryClient.invalidateQueries(['suggested-artists']);
      toast.success('Seguindo!');
    }
  });

  // Delete post mutation
  const deletePost = useMutation({
    mutationFn: (postId) => base44.entities.CommunityPost.delete(postId),
    onSuccess: () => {
      queryClient.invalidateQueries(['community-posts']);
      toast.success('Post excluído');
    }
  });

  // Handle media upload
  const handleMediaUpload = async (e) => {
    const files = Array.from(e.target.files);
    setUploading(true);
    
    try {
      const urls = [];
      for (const file of files.slice(0, 4)) {
        const { file_url } = await base44.integrations.Core.UploadFile({ file });
        urls.push(file_url);
      }
      setMediaFiles(prev => [...prev, ...urls].slice(0, 4));
    } catch (err) {
      toast.error('Erro ao fazer upload');
    }
    setUploading(false);
  };

  const handleSubmitPost = () => {
    if (!newPost.trim() && mediaFiles.length === 0) return;
    
    // Extract tags from content
    const tags = newPost.match(/#\w+/g)?.map(t => t.slice(1)) || [];
    
    createPost.mutate({
      content: newPost,
      author_id: user?.email,
      author_name: profile?.display_name || user?.full_name || "Anônimo",
      author_avatar: profile?.avatar_url,
      author_persona: profile?.persona_type || "fan",
      post_type: "general",
      media_urls: mediaFiles,
      tags,
      likes_count: 0,
      comments_count: 0
    });
  };

  // Filter posts
  const displayPosts = posts.filter(p => {
    if (filter === 'following') {
      return followingIds.includes(p.author_id);
    }
    if (filter === 'artists') {
      return p.author_persona === 'artist';
    }
    return true;
  });

  return (
    <PageShell
      title="Comunidade"
      subtitle="Conecte-se com artistas e fãs"
      actions={
        <JButton onClick={() => setShowComposer(!showComposer)} glow>
          <Send className="mr-2 h-4 w-4" />
          Novo Post
        </JButton>
      }
    >
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Main Feed */}
        <div className="lg:col-span-2 space-y-6">
          {/* Composer */}
          <AnimatePresence>
            {showComposer && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
              >
                <JCard>
                  <div className="flex items-start gap-3">
                    <JAvatar 
                      src={profile?.avatar_url} 
                      fallback={user?.full_name}
                      size="default"
                    />
                    <div className="flex-1">
                      <Textarea
                        placeholder="O que está acontecendo? Use #tags para categorizar..."
                        value={newPost}
                        onChange={(e) => setNewPost(e.target.value)}
                        className="min-h-[100px] bg-surface border-borderSubtle text-textPrimary placeholder:text-textSecondary/50 resize-none"
                      />
                      
                      {/* Media Preview */}
                      {mediaFiles.length > 0 && (
                        <div className="grid grid-cols-2 gap-2 mt-3">
                          {mediaFiles.map((url, i) => (
                            <div key={i} className="relative rounded-lg overflow-hidden">
                              <img src={url} alt="" className="w-full h-24 object-cover" />
                              <button
                                onClick={() => setMediaFiles(prev => prev.filter((_, idx) => idx !== i))}
                                className="absolute top-1 right-1 p-1 bg-black/50 rounded-full"
                              >
                                <X className="h-3 w-3 text-white" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="flex items-center justify-between mt-4">
                        <div className="flex items-center gap-2">
                          <label className="cursor-pointer">
                            <input
                              type="file"
                              accept="image/*"
                              multiple
                              className="hidden"
                              onChange={handleMediaUpload}
                              disabled={uploading || mediaFiles.length >= 4}
                            />
                            <JButton variant="ghost" size="sm" asChild>
                              <span>
                                <ImageIcon className="h-4 w-4" />
                                {uploading && "..."}
                              </span>
                            </JButton>
                          </label>
                        </div>
                        <div className="flex items-center gap-2">
                          <JButton variant="ghost" size="sm" onClick={() => {
                            setShowComposer(false);
                            setNewPost('');
                            setMediaFiles([]);
                          }}>
                            Cancelar
                          </JButton>
                          <JButton 
                            onClick={handleSubmitPost}
                            disabled={(!newPost.trim() && mediaFiles.length === 0) || createPost.isPending}
                          >
                            Publicar
                          </JButton>
                        </div>
                      </div>
                    </div>
                  </div>
                </JCard>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Filters */}
          <div className="flex items-center gap-4">
            <Tabs value={filter} onValueChange={setFilter}>
              <TabsList className="bg-surface border border-borderSubtle">
                <TabsTrigger value="all" className="data-[state=active]:bg-primary data-[state=active]:text-white">
                  Todos
                </TabsTrigger>
                <TabsTrigger value="following" className="data-[state=active]:bg-primary data-[state=active]:text-white">
                  Seguindo
                </TabsTrigger>
                <TabsTrigger value="artists" className="data-[state=active]:bg-primary data-[state=active]:text-white">
                  Artistas
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          {/* Posts */}
          <div className="space-y-4">
            {displayPosts.length === 0 ? (
              <JCard className="text-center py-8">
                <MessageCircle className="h-8 w-8 text-textSecondary mx-auto mb-2" />
                <p className="text-textSecondary">
                  {filter === 'following' 
                    ? "Nenhum post de quem você segue ainda" 
                    : "Nenhum post ainda. Seja o primeiro!"}
                </p>
              </JCard>
            ) : displayPosts.map((post, idx) => (
              <SlideUp key={post.id} delay={idx * 0.03}>
                <PostCard 
                  post={post} 
                  user={user}
                  onDelete={(id) => deletePost.mutate(id)}
                />
              </SlideUp>
            ))}
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Daily Missions */}
          {user && (
            <SlideUp delay={0.05}>
              <DailyMissions user={user} profile={profile} />
            </SlideUp>
          )}

          {/* Trending */}
          {trendingTags.length > 0 && (
            <SlideUp delay={0.1}>
              <JCard>
                <h3 className="font-semibold text-textPrimary flex items-center gap-2 mb-4">
                  <TrendingUp className="h-4 w-4 text-primary" />
                  Trending
                </h3>
                <div className="space-y-3">
                  {trendingTags.map(({ tag, count }) => (
                    <div key={tag} className="flex items-center justify-between">
                      <span className="text-primary font-medium">#{tag}</span>
                      <span className="text-xs text-textSecondary">{count} posts</span>
                    </div>
                  ))}
                </div>
              </JCard>
            </SlideUp>
          )}

          {/* Suggested Artists */}
          {suggestedArtists.length > 0 && (
            <SlideUp delay={0.15}>
              <JCard>
                <h3 className="font-semibold text-textPrimary flex items-center gap-2 mb-4">
                  <Sparkles className="h-4 w-4 text-primary" />
                  Artistas Sugeridos
                </h3>
                <div className="space-y-3">
                  {suggestedArtists.slice(0, 5).map((artist) => (
                    <div key={artist.id} className="flex items-center justify-between">
                      <Link 
                        to={`${createPageUrl('PublicProfile')}?id=${artist.created_by}`}
                        className="flex items-center gap-3 hover:opacity-80"
                      >
                        <JAvatar 
                          src={artist.avatar_url}
                          fallback={artist.display_name}
                          size="sm"
                        />
                        <div>
                          <p className="text-sm font-medium text-textPrimary">{artist.display_name}</p>
                          <p className="text-xs text-textSecondary">
                            {artist.followers_count || 0} seguidores
                          </p>
                        </div>
                      </Link>
                      <JButton 
                        variant="outline" 
                        size="sm"
                        onClick={() => followMutation.mutate(artist)}
                        disabled={followMutation.isPending}
                      >
                        <UserPlus className="h-3 w-3 mr-1" />
                        Seguir
                      </JButton>
                    </div>
                  ))}
                </div>
              </JCard>
            </SlideUp>
          )}

          {/* Leaderboard */}
          <SlideUp delay={0.2}>
            <LeaderboardWidget user={user} />
          </SlideUp>
        </div>
      </div>
    </PageShell>
  );
};

export default FanCommunity;