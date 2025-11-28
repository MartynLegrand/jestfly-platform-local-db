import React, { useState, useRef } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Send, Image as ImageIcon, X, Filter, Loader2,
  Video, Link as LinkIcon, Mic, Youtube, Music, Globe
} from "lucide-react";
import JButton from "@/components/ui/JButton";
import JAvatar from "@/components/ui/JAvatar";
import JAvatar3D from "@/components/ui/JAvatar3D";
import GlassBanner from "@/components/ui/GlassBanner";
import GlassCard from "@/components/ui/GlassCard";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SlideUp } from "@/components/ui/FadeIn";
import ActivityCard from "@/components/community/ActivityCard";
import FeaturedBanner from "@/components/community/FeaturedBanner";
import TrendingSidebar from "@/components/community/TrendingSidebar";
import PostCard from "@/components/community/PostCard";
import CreatePostForm from "@/components/community/CreatePostForm";
import TrendingTags from "@/components/community/TrendingTags";
import { CommunityService } from "@/components/community/CommunityService";
import SuggestionsWidget from "@/components/social/SuggestionsWidget";
import DailyMissions from "@/components/gamification/DailyMissions";
import { XPService } from "@/components/services/XPService";
import { toast } from "sonner";
import { Users } from "lucide-react";
import { cn } from "@/lib/utils";

// Detectar plataforma de URL
const detectPlatform = (url) => {
  if (!url) return null;
  if (url.includes('youtube.com') || url.includes('youtu.be')) return 'youtube';
  if (url.includes('spotify.com')) return 'spotify';
  if (url.includes('instagram.com')) return 'instagram';
  if (url.includes('tiktok.com')) return 'tiktok';
  if (url.includes('twitter.com') || url.includes('x.com')) return 'twitter';
  if (url.includes('soundcloud.com')) return 'soundcloud';
  return 'news';
};

// Extrair ID do YouTube
const getYoutubeId = (url) => {
  const match = url?.match(/(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/);
  return match ? match[1] : null;
};

const FanCommunity = () => {
  const [newPost, setNewPost] = useState("");
  const [filter, setFilter] = useState("all");
  const [showComposer, setShowComposer] = useState(false);
  const [mediaFiles, setMediaFiles] = useState([]);
  const [mediaType, setMediaType] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [externalLink, setExternalLink] = useState('');
  const [linkPreview, setLinkPreview] = useState(null);
  const fileInputRef = useRef(null);
  const queryClient = useQueryClient();

  const [user, setUser] = useState(null);
  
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

  // Fetch unified activity feed
  const { data: activities = [], isLoading, isFetching } = useQuery({
    queryKey: ['activity-feed', filter],
    queryFn: () => base44.entities.ActivityFeed.list('-created_date', 50),
    refetchInterval: 30000, // Auto refresh every 30s
  });

  // Create post mutation
  const createPost = useMutation({
    mutationFn: async (data) => {
      const activity = await base44.entities.ActivityFeed.create({
        activity_type: 'post',
        user_id: user.email,
        user_name: profile?.display_name || user.full_name,
        user_avatar: profile?.avatar_url,
        user_persona: profile?.persona_type || 'fan',
        content: data.content,
        media_url: data.media_url,
        media_type: data.media_type,
        external_url: data.external_url,
        likes_count: 0,
        comments_count: 0
      });

      // Update mission progress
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

      // Add XP for posting using XPService
      await XPService.awardXP(user.email, 'create_post');
      
      // Extra XP for media upload
      if (data.media_url) {
        await XPService.awardXP(user.email, 'create_post', 0.5); // Half bonus
      }

      return activity;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['activity-feed']);
      queryClient.invalidateQueries(['mission-progress']);
      queryClient.invalidateQueries(['user-level']);
      queryClient.invalidateQueries(['user-achievements']);
      resetComposer();
      toast.success('Publicado');
    }
  });

  const resetComposer = () => {
    setNewPost('');
    setMediaFiles([]);
    setMediaType(null);
    setExternalLink('');
    setLinkPreview(null);
    setShowComposer(false);
  };

  // Processar link externo
  const handleLinkChange = (url) => {
    setExternalLink(url);
    if (!url.trim()) {
      setLinkPreview(null);
      return;
    }
    
    const platform = detectPlatform(url);
    if (platform) {
      const youtubeId = platform === 'youtube' ? getYoutubeId(url) : null;
      setLinkPreview({
        platform,
        url,
        thumbnail: youtubeId ? `https://img.youtube.com/vi/${youtubeId}/hqdefault.jpg` : null,
        youtubeId
      });
    }
  };

  // Handle media upload
  const handleMediaUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    setUploading(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      setMediaFiles([file_url]);
      
      if (file.type.startsWith('video/')) {
        setMediaType('video');
      } else if (file.type.startsWith('audio/')) {
        setMediaType('audio');
      } else {
        setMediaType('image');
      }
    } catch (err) {
      toast.error('Erro no upload');
    }
    setUploading(false);
  };

  const handleSubmitPost = () => {
    if (!newPost.trim() && mediaFiles.length === 0 && !externalLink) return;
    
    const platform = detectPlatform(externalLink);
    const youtubeId = platform === 'youtube' ? getYoutubeId(externalLink) : null;
    
    createPost.mutate({
      content: newPost,
      media_url: mediaFiles[0] || null,
      media_type: mediaType,
      external_url: externalLink || null,
      external_platform: platform,
      external_thumbnail: youtubeId ? `https://img.youtube.com/vi/${youtubeId}/hqdefault.jpg` : null,
      activity_type: platform && !newPost.trim() ? platform : 'post'
    });
  };

  // Filter activities
  const filteredActivities = activities.filter(a => {
    if (filter === 'following') return followingIds.includes(a.user_id);
    if (filter === 'artists') return a.user_persona === 'artist';
    if (filter === 'nfts') return ['nft_mint', 'nft_purchase'].includes(a.activity_type);
    if (filter === 'videos') return ['youtube', 'tiktok'].includes(a.activity_type) || a.external_platform === 'youtube' || a.media_type === 'video';
    if (filter === 'demos') return a.activity_type === 'demo_submission';
    return true;
  });

  return (
    <div className="min-h-screen w-full px-4 md:px-6 lg:px-8 py-6">
      <div className="max-w-7xl mx-auto w-full">
        <GlassBanner
          icon={Users}
          title="Comunidade"
          subtitle="Conecte-se com artistas e fãs. Poste, siga perfis e interaja!"
          gradient="from-blue-500/20 via-purple-500/10 to-transparent"
          iconColor="text-blue-400"
          iconBg="bg-blue-500/20"
          className="mb-6"
          action={
            user && (
              <JButton 
                size="sm" 
                onClick={() => setShowComposer(true)}
                className="whitespace-nowrap"
              >
                <Send className="h-4 w-4 mr-2" />
                Criar Post
              </JButton>
            )
          }
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-8 space-y-5 order-2 lg:order-1">
            {/* Featured Banner */}
            <FeaturedBanner />

          {/* Quick Actions Bar */}
          <div className="flex flex-wrap items-center gap-3 p-4 rounded-2xl bg-gradient-to-r from-white/[0.03] via-white/[0.02] to-transparent border border-white/[0.06]">
            {user ? (
              <>
                <JAvatar3D src={profile?.avatar_url} fallback={user?.full_name} size="sm" showGlow={false} />
                <motion.button
                  onClick={() => setShowComposer(true)}
                  className="flex-1 text-left px-4 py-2.5 rounded-xl bg-white/[0.03] hover:bg-white/[0.06] text-textSecondary/70 text-sm transition-colors border border-white/[0.04]"
                  whileHover={{ scale: 1.005 }}
                >
                  O que está acontecendo?
                </motion.button>
                <div className="flex items-center gap-2">
                  <JButton variant="outline" size="sm" onClick={() => { setShowComposer(true); }}>
                    <ImageIcon className="h-4 w-4" />
                  </JButton>
                  <JButton variant="outline" size="sm" onClick={() => { setShowComposer(true); setExternalLink(''); }}>
                    <Youtube className="h-4 w-4" />
                  </JButton>
                </div>
              </>
            ) : (
              <p className="text-textSecondary text-sm">Faça login para interagir com a comunidade</p>
            )}
          </div>

          {/* Composer */}
          <AnimatePresence>
            {showComposer && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className={cn(
                  "overflow-hidden rounded-2xl",
                  "bg-gradient-to-br from-white/[0.04] via-white/[0.02] to-transparent",
                  "backdrop-blur-xl",
                  "border border-white/[0.08]",
                  "shadow-[0_8px_32px_rgba(0,0,0,0.3)]"
                )}
              >
                <div className="p-5">
                  <div className="flex items-start gap-3">
                    <JAvatar3D src={profile?.avatar_url} fallback={user?.full_name} size="default" showGlow={false} />
                    <div className="flex-1">
                      <Textarea
                        placeholder="Compartilhe algo..."
                        value={newPost}
                        onChange={(e) => setNewPost(e.target.value)}
                        className="min-h-[100px] bg-transparent border-0 text-textPrimary placeholder:text-textSecondary/50 resize-none p-0 focus-visible:ring-0"
                        autoFocus
                      />
                    </div>
                  </div>

                  {/* Media Preview */}
                  {mediaFiles.length > 0 && (
                    <div className="relative mt-3 rounded-lg overflow-hidden bg-background">
                      {mediaType === 'video' ? (
                        <video src={mediaFiles[0]} controls className="w-full max-h-64" />
                      ) : mediaType === 'audio' ? (
                        <div className="p-4">
                          <audio src={mediaFiles[0]} controls className="w-full" />
                        </div>
                      ) : (
                        <img src={mediaFiles[0]} alt="" className="w-full max-h-64 object-cover" />
                      )}
                      <button
                        onClick={() => { setMediaFiles([]); setMediaType(null); }}
                        className="absolute top-2 right-2 p-1.5 bg-black/60 rounded-full hover:bg-black/80"
                      >
                        <X className="h-4 w-4 text-white" />
                      </button>
                    </div>
                  )}

                  {/* External Link Input */}
                  {externalLink !== null && externalLink !== undefined && (
                    <div className="mt-3 space-y-2">
                      <div className="flex items-center gap-2 p-2 bg-background rounded-lg">
                        <LinkIcon className="h-4 w-4 text-textSecondary" />
                        <input
                          type="text"
                          value={externalLink}
                          onChange={(e) => handleLinkChange(e.target.value)}
                          className="flex-1 bg-transparent text-sm text-textPrimary outline-none"
                          placeholder="Cole URL do YouTube, Spotify, Instagram..."
                        />
                        <button onClick={() => { setExternalLink(''); setLinkPreview(null); }} className="p-1 hover:bg-surface rounded">
                          <X className="h-3 w-3 text-textSecondary" />
                        </button>
                      </div>
                      
                      {/* Link Preview */}
                      {linkPreview && (
                        <div className="rounded-lg overflow-hidden border border-borderSubtle">
                          {linkPreview.youtubeId ? (
                            <div className="relative">
                              <img 
                                src={linkPreview.thumbnail} 
                                alt="" 
                                className="w-full h-40 object-cover"
                              />
                              <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                                <div className="w-12 h-12 rounded-full bg-red-500/90 flex items-center justify-center">
                                  <Youtube className="h-6 w-6 text-white" />
                                </div>
                              </div>
                            </div>
                          ) : (
                            <div className="p-3 bg-surface/50 flex items-center gap-3">
                              <div className={cn(
                                "w-10 h-10 rounded-lg flex items-center justify-center",
                                linkPreview.platform === 'spotify' && "bg-green-500/20",
                                linkPreview.platform === 'instagram' && "bg-pink-500/20",
                                linkPreview.platform === 'tiktok' && "bg-white/10",
                                linkPreview.platform === 'twitter' && "bg-blue-400/20",
                                !['spotify', 'instagram', 'tiktok', 'twitter'].includes(linkPreview.platform) && "bg-primary/20"
                              )}>
                                {linkPreview.platform === 'spotify' && <Music className="h-5 w-5 text-green-500" />}
                                {linkPreview.platform === 'instagram' && <Globe className="h-5 w-5 text-pink-500" />}
                                {linkPreview.platform === 'tiktok' && <Globe className="h-5 w-5 text-white" />}
                                {linkPreview.platform === 'twitter' && <Globe className="h-5 w-5 text-blue-400" />}
                                {!['spotify', 'instagram', 'tiktok', 'twitter'].includes(linkPreview.platform) && <LinkIcon className="h-5 w-5 text-primary" />}
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm text-textPrimary truncate">{linkPreview.url}</p>
                                <p className="text-xs text-textSecondary capitalize">{linkPreview.platform}</p>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between px-4 py-3 border-t border-white/[0.04] bg-black/20">
                  <div className="flex items-center gap-1">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*,video/*,audio/*"
                      className="hidden"
                      onChange={handleMediaUpload}
                    />
                    <button 
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploading}
                      className="p-2 rounded-lg text-textSecondary hover:text-primary hover:bg-primary/10 transition-colors"
                      title="Adicionar mídia"
                    >
                      {uploading ? <Loader2 className="h-5 w-5 animate-spin" /> : <ImageIcon className="h-5 w-5" />}
                    </button>
                    <button 
                      onClick={() => setExternalLink(externalLink ? '' : '')}
                      className={cn(
                        "p-2 rounded-lg transition-colors",
                        externalLink ? "text-red-500 bg-red-500/10" : "text-textSecondary hover:text-primary hover:bg-primary/10"
                      )}
                      title="Adicionar link (YouTube, Spotify, etc)"
                    >
                      <Youtube className="h-5 w-5" />
                    </button>
                    <button 
                      onClick={() => setExternalLink(externalLink ? '' : '')}
                      className={cn(
                        "p-2 rounded-lg transition-colors",
                        externalLink ? "text-green-500 bg-green-500/10" : "text-textSecondary hover:text-green-500 hover:bg-green-500/10"
                      )}
                      title="Adicionar link Spotify"
                    >
                      <Music className="h-5 w-5" />
                    </button>
                    <button 
                      onClick={() => setExternalLink(externalLink ? '' : '')}
                      className={cn(
                        "p-2 rounded-lg transition-colors",
                        externalLink ? "text-primary bg-primary/10" : "text-textSecondary hover:text-primary hover:bg-primary/10"
                      )}
                      title="Adicionar link externo"
                    >
                      <LinkIcon className="h-5 w-5" />
                    </button>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <JButton variant="ghost" size="sm" onClick={resetComposer}>
                      Cancelar
                    </JButton>
                    <JButton 
                      size="sm"
                      onClick={handleSubmitPost}
                      disabled={(!newPost.trim() && mediaFiles.length === 0) || createPost.isPending}
                    >
                      {createPost.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                      <span className="ml-2">Publicar</span>
                    </JButton>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Filters */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2 -mx-1 px-1 scrollbar-hide">
            {[
              { id: 'all', label: 'Tudo' },
              { id: 'following', label: 'Seguindo' },
              { id: 'artists', label: 'Artistas' },
              { id: 'nfts', label: 'NFTs' },
              { id: 'videos', label: 'Vídeos' },
              { id: 'demos', label: 'Demos' },
            ].map(tab => (
              <motion.button
                key={tab.id}
                onClick={() => setFilter(tab.id)}
                className={cn(
                  "relative px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-all",
                  filter === tab.id 
                    ? "bg-primary text-white shadow-lg shadow-primary/25" 
                    : "bg-white/[0.03] text-textSecondary hover:text-textPrimary hover:bg-white/[0.06] border border-white/[0.04]"
                )}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                {tab.label}
              </motion.button>
            ))}
            
            {isFetching && !isLoading && (
              <Loader2 className="h-4 w-4 animate-spin text-primary ml-2" />
            )}
          </div>

          {/* Feed */}
          <div className="space-y-5">
            {isLoading ? (
              <div className="space-y-4">
                {[1, 2, 3].map(i => (
                  <div key={i} className="bg-surface/50 rounded-xl p-4 animate-pulse">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-10 h-10 rounded-full bg-surface" />
                      <div className="flex-1">
                        <div className="h-4 w-32 bg-surface rounded" />
                        <div className="h-3 w-20 bg-surface rounded mt-1" />
                      </div>
                    </div>
                    <div className="h-20 bg-surface rounded" />
                  </div>
                ))}
              </div>
            ) : filteredActivities.length === 0 ? (
              <div className="text-center py-12 bg-surface/30 rounded-xl border border-borderSubtle">
                <p className="text-textSecondary">
                  {filter === 'following' 
                    ? "Nenhuma atividade de quem você segue" 
                    : "Nenhuma atividade ainda"}
                </p>
              </div>
            ) : (
              filteredActivities.map((activity, idx) => (
                <SlideUp key={activity.id} delay={Math.min(idx * 0.02, 0.2)}>
                  <ActivityCard activity={activity} user={user} />
                </SlideUp>
              ))
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="lg:col-span-4 space-y-5 order-1 lg:order-2">
          {/* Daily Missions */}
          {user && (
            <DailyMissions user={user} profile={profile} />
          )}

          {/* Trending Sidebar */}
          <TrendingSidebar user={user} following={following} />

          {/* Trending Tags */}
          <TrendingTags 
            onTagClick={(tag) => setFilter(tag)} 
            limit={6} 
          />

          {/* Follow Suggestions */}
          {user && (
            <SuggestionsWidget userId={user.email} type="artists" limit={4} />
          )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default FanCommunity;