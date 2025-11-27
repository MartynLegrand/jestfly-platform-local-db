import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { 
  Heart, MessageCircle, MoreHorizontal, ExternalLink,
  Music, Disc3, ShoppingBag, Gift, Trophy, UserPlus, Play,
  Bookmark, Flag, Volume2, Sparkles, AtSign, Reply, Youtube, Repeat2
} from "lucide-react";
import { motion } from "framer-motion";
import ShareButton from "@/components/social/ShareButton";
import JCard from "@/components/ui/JCard";
import JBadge from "@/components/ui/JBadge";
import JAvatar from "@/components/ui/JAvatar";
import JButton from "@/components/ui/JButton";
import JAvatar3D from "@/components/ui/JAvatar3D";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import moment from 'moment';
import { addXP, checkAchievements, XP_VALUES } from "@/components/gamification/XPService";
import { addSealPoints } from "@/components/gamification/SealService";
import ExternalLinkPreview from "@/components/community/ExternalLinkPreview";

const ACTIVITY_CONFIG = {
  post: { 
    icon: null, 
    label: null,
    color: 'text-textSecondary'
  },
  demo_submission: { 
    icon: Music, 
    label: 'submeteu uma demo',
    color: 'text-purple-400',
    accent: 'border-l-purple-500'
  },
  nft_mint: { 
    icon: Disc3, 
    label: 'criou um novo NFT',
    color: 'text-blue-400',
    accent: 'border-l-blue-500'
  },
  nft_purchase: { 
    icon: ShoppingBag, 
    label: 'adquiriu um NFT',
    color: 'text-emerald-400',
    accent: 'border-l-emerald-500'
  },
  airdrop_claim: { 
    icon: Gift, 
    label: 'resgatou recompensa',
    color: 'text-amber-400',
    accent: 'border-l-amber-500'
  },
  achievement: { 
    icon: Trophy, 
    label: 'desbloqueou conquista',
    color: 'text-yellow-400',
    accent: 'border-l-yellow-500'
  },
  follow: { 
    icon: UserPlus, 
    label: 'começou a seguir',
    color: 'text-pink-400',
    accent: 'border-l-pink-500'
  },
  instagram: { 
    icon: null,
    label: 'compartilhou do Instagram',
    color: 'text-pink-500',
    accent: 'border-l-pink-500'
  },
  tiktok: { 
    icon: null,
    label: 'compartilhou do TikTok',
    color: 'text-textPrimary',
    accent: 'border-l-white'
  },
  spotify: { 
    icon: Volume2,
    label: 'compartilhou do Spotify',
    color: 'text-green-500',
    accent: 'border-l-green-500'
  },
  youtube: {
    icon: Youtube,
    label: 'compartilhou do YouTube',
    color: 'text-red-500',
    accent: 'border-l-red-500'
  },
  twitter: {
    icon: null,
    label: 'compartilhou do X',
    color: 'text-blue-400',
    accent: 'border-l-blue-400'
  },
  news: {
    icon: null,
    label: 'compartilhou notícia',
    color: 'text-blue-400',
    accent: 'border-l-blue-400'
  },
  repost: {
    icon: Repeat2,
    label: 'repostou',
    color: 'text-emerald-400',
    accent: 'border-l-emerald-400'
  },
};

export default function ActivityCard({ activity, user, onDelete, compact = false }) {
  const [showComments, setShowComments] = useState(false);
  const [newComment, setNewComment] = useState('');
  const queryClient = useQueryClient();
  
  const config = ACTIVITY_CONFIG[activity.activity_type] || ACTIVITY_CONFIG.post;
  const Icon = config.icon;

  // Check if user liked
  const { data: userLike } = useQuery({
    queryKey: ['activity-like', activity.id, user?.email],
    queryFn: () => base44.entities.PostLike.filter({ post_id: activity.id, user_id: user?.email }),
    enabled: !!user?.email,
  });
  const isLiked = userLike?.length > 0;

  // Fetch comments
  const { data: comments = [] } = useQuery({
    queryKey: ['activity-comments', activity.id],
    queryFn: () => base44.entities.PostComment.filter({ post_id: activity.id }, '-created_date', 10),
    enabled: showComments,
  });

  // Like mutation
  const likeMutation = useMutation({
    mutationFn: async () => {
      if (isLiked) {
        await base44.entities.PostLike.delete(userLike[0].id);
        await base44.entities.ActivityFeed.update(activity.id, {
          likes_count: Math.max(0, (activity.likes_count || 1) - 1)
        });
      } else {
        await base44.entities.PostLike.create({ post_id: activity.id, user_id: user.email });
        await base44.entities.ActivityFeed.update(activity.id, {
          likes_count: (activity.likes_count || 0) + 1
        });
        
        // Add XP and Seal points for liking
        await addXP(user.email, XP_VALUES.like, 'like');
        await addSealPoints(user.email, 'like_post');
        await checkAchievements(user.email);
        
        // Reward post author for receiving like
        if (activity.user_id !== user.email) {
          await addSealPoints(activity.user_id, 'receive_like');
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['activity-like', activity.id]);
      queryClient.invalidateQueries(['activity-feed']);
      queryClient.invalidateQueries(['user-level']);
    }
  });

  // Comment mutation
  const commentMutation = useMutation({
    mutationFn: async (content) => {
      await base44.entities.PostComment.create({
        post_id: activity.id,
        author_id: user.email,
        author_name: user.full_name,
        content
      });
      await base44.entities.ActivityFeed.update(activity.id, {
        comments_count: (activity.comments_count || 0) + 1
      });
      
      // Add XP and Seal points for commenting
      await addXP(user.email, XP_VALUES.comment, 'comment');
      await addSealPoints(user.email, 'comment_post');
      await checkAchievements(user.email);
      
      // Reward post author for receiving comment
      if (activity.user_id !== user.email) {
        await addSealPoints(activity.user_id, 'receive_comment');
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['activity-comments', activity.id]);
      queryClient.invalidateQueries(['activity-feed']);
      queryClient.invalidateQueries(['user-level']);
      setNewComment('');
    }
  });

  const formatTime = (date) => moment(date).fromNow();

  if (compact) {
    return (
      <div className={cn(
        "flex items-center gap-3 p-3 rounded-lg bg-surface/50 border-l-2",
        config.accent || "border-l-transparent"
      )}>
        <JAvatar src={activity.user_avatar} fallback={activity.user_name} size="sm" />
        <div className="flex-1 min-w-0">
          <p className="text-sm text-textPrimary truncate">
            <span className="font-medium">{activity.user_name}</span>
            {config.label && <span className={cn("ml-1", config.color)}>{config.label}</span>}
          </p>
          <p className="text-xs text-textSecondary">{formatTime(activity.created_date)}</p>
        </div>
        {Icon && <Icon className={cn("h-4 w-4", config.color)} />}
      </div>
    );
  }

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        // Glassmorphism card
        "relative overflow-hidden rounded-2xl",
        "bg-gradient-to-br from-white/[0.04] via-white/[0.02] to-transparent",
        "backdrop-blur-sm",
        "border border-white/[0.06]",
        // Hover effect
        "hover:border-white/[0.1] hover:bg-white/[0.03]",
        "transition-all duration-300",
        // Shadow
        "shadow-[0_4px_24px_rgba(0,0,0,0.2)]",
        "hover:shadow-[0_8px_32px_rgba(0,0,0,0.3)]"
      )}>
      {/* Header */}
      <div className="flex items-start gap-3 p-5 pb-3">
        <Link to={`${createPageUrl('PublicProfile')}?id=${activity.user_id}`}>
          <JAvatar3D
            src={activity.user_avatar}
            fallback={activity.user_name}
            size="default"
            showGlow={activity.user_persona === 'artist'}
            glowColor={activity.user_persona === 'artist' ? 'amber' : 'primary'}
          />
        </Link>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <Link 
              to={`${createPageUrl('PublicProfile')}?id=${activity.user_id}`}
              className="font-semibold text-textPrimary hover:text-primary transition-colors"
            >
              {activity.user_name}
            </Link>
            {activity.user_handle && (
              <span className="text-sm text-textSecondary">@{activity.user_handle}</span>
            )}
            {activity.user_persona === "artist" && (
              <span className="px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider bg-primary/10 text-primary rounded flex items-center gap-1">
                <Sparkles className="h-3 w-3" />
                Artista
              </span>
            )}
            {activity.user_persona === "staff" && (
              <span className="px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider bg-amber-500/10 text-amber-400 rounded">
                Staff
              </span>
            )}
            {config.label && (
              <span className={cn("text-sm", config.color)}>
                {config.label}
              </span>
            )}
          </div>
          <p className="text-xs text-textSecondary mt-0.5">
            {formatTime(activity.created_date)}
          </p>
        </div>
        
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="p-1.5 hover:bg-surface rounded-lg text-textSecondary">
              <MoreHorizontal className="h-4 w-4" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="bg-surface border-borderSubtle">
            <DropdownMenuItem className="text-textSecondary hover:text-textPrimary">
              <Bookmark className="h-4 w-4 mr-2" />
              Salvar
            </DropdownMenuItem>
            <DropdownMenuItem className="text-red-400">
              <Flag className="h-4 w-4 mr-2" />
              Reportar
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Content */}
      <div className="px-4 py-3">
        {activity.title && (
          <h4 className="font-medium text-textPrimary mb-1">{activity.title}</h4>
        )}
        {activity.content && (
          <p className="text-textPrimary whitespace-pre-wrap">{activity.content}</p>
        )}
      </div>

      {/* Media */}
      {activity.media_url && (
        <div className="relative">
          {activity.media_type === 'video' ? (
            <div className="aspect-video bg-black">
              <video 
                src={activity.media_url} 
                controls 
                className="w-full h-full object-contain"
              />
            </div>
          ) : activity.media_type === 'audio' ? (
            <div className="px-4 py-3 bg-background/50">
              <audio src={activity.media_url} controls className="w-full" />
            </div>
          ) : activity.media_type === 'embed' ? (
            <div className="aspect-video">
              <iframe 
                src={activity.media_url}
                className="w-full h-full"
                allowFullScreen
              />
            </div>
          ) : (
            <img 
              src={activity.media_url} 
              alt=""
              className="w-full max-h-[500px] object-cover"
            />
          )}

          {/* Play overlay for audio/video previews */}
          {(activity.activity_type === 'demo_submission' || activity.activity_type === 'spotify') && !activity.media_type && (
            <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-t from-black/60 to-transparent">
              <button className="w-14 h-14 rounded-full bg-white/10 backdrop-blur-sm flex items-center justify-center hover:bg-white/20 transition-colors">
                <Play className="h-6 w-6 text-white ml-1" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* NFT Preview */}
      {(activity.activity_type === 'nft_mint' || activity.activity_type === 'nft_purchase') && activity.metadata && (
        <div className="mx-4 mb-3 p-3 rounded-lg bg-background/50 border border-borderSubtle">
          <div className="flex items-center gap-3">
            {activity.metadata.image && (
              <img 
                src={activity.metadata.image} 
                alt="" 
                className="w-16 h-16 rounded-lg object-cover"
              />
            )}
            <div>
              <p className="font-medium text-textPrimary">{activity.metadata.name}</p>
              <div className="flex items-center gap-2 mt-1">
                <span className={cn(
                  "text-xs px-2 py-0.5 rounded",
                  activity.metadata.rarity === 'legendary' && "bg-amber-500/20 text-amber-400",
                  activity.metadata.rarity === 'epic' && "bg-purple-500/20 text-purple-400",
                  activity.metadata.rarity === 'rare' && "bg-blue-500/20 text-blue-400",
                  !['legendary', 'epic', 'rare'].includes(activity.metadata.rarity) && "bg-surface text-textSecondary"
                )}>
                  {activity.metadata.rarity}
                </span>
                {activity.metadata.price && (
                  <span className="text-xs text-amber-400">{activity.metadata.price} JC</span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* External Link Preview */}
      {activity.external_url && (
        <div className="mx-4 mb-3">
          <ExternalLinkPreview
            url={activity.external_url}
            platform={activity.external_platform}
            thumbnail={activity.external_thumbnail}
            title={activity.external_title}
          />
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center gap-1 px-4 py-3 border-t border-white/[0.04] bg-white/[0.01]">
        <button 
          onClick={() => user && likeMutation.mutate()}
          disabled={!user || likeMutation.isPending}
          className={cn(
            "flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all",
            isLiked 
              ? "text-red-500 bg-red-500/10" 
              : "text-textSecondary hover:text-red-500 hover:bg-red-500/5"
          )}
        >
          <Heart className={cn("h-4 w-4", isLiked && "fill-red-500")} />
          <span className="text-sm font-medium">{activity.likes_count || 0}</span>
        </button>
        
        <button 
          onClick={() => setShowComments(!showComments)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-textSecondary hover:text-primary hover:bg-primary/5 transition-all"
        >
          <MessageCircle className="h-4 w-4" />
          <span className="text-sm font-medium">{activity.comments_count || 0}</span>
        </button>
        
        <ShareButton
          title={activity.title || `Post de ${activity.user_name}`}
          description={activity.content?.substring(0, 100)}
          url={`${window.location.origin}${window.location.pathname}?activity=${activity.id}`}
          image={activity.media_url}
          type={activity.activity_type}
          variant="inline"
        />
      </div>

      {/* Comments */}
      {showComments && (
        <div className="px-4 pb-4 border-t border-white/[0.04] bg-black/20">
          {user && (
            <div className="flex items-start gap-2.5 pt-3 pb-2">
              <JAvatar3D src={null} fallback={user?.full_name} size="sm" showGlow={false} />
              <div className="flex-1">
                <Input
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  placeholder="Escreva um comentário..."
                  className="bg-background/50 border-borderSubtle text-textPrimary text-sm"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && newComment.trim()) {
                      commentMutation.mutate(newComment.trim());
                    }
                  }}
                />
              </div>
            </div>
          )}

          <div className="space-y-3 mt-2">
            {comments.map(comment => (
              <div key={comment.id} className="flex items-start gap-2.5 group">
                <Link to={`${createPageUrl('PublicProfile')}?id=${comment.author_id}`}>
                  <JAvatar3D
                    src={comment.author_avatar} 
                    fallback={comment.author_name} 
                    size="sm"
                    showGlow={false}
                  />
                </Link>
                <div className="flex-1 bg-background/50 rounded-lg p-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Link 
                        to={`${createPageUrl('PublicProfile')}?id=${comment.author_id}`}
                        className="text-sm font-medium text-textPrimary hover:text-primary transition-colors"
                      >
                        {comment.author_name}
                      </Link>
                      <span className="text-xs text-textSecondary">{formatTime(comment.created_date)}</span>
                    </div>
                    <button className="opacity-0 group-hover:opacity-100 p-1 text-textSecondary hover:text-primary transition-all">
                      <Reply className="h-3 w-3" />
                    </button>
                  </div>
                  <p className="text-sm text-textPrimary mt-1">{comment.content}</p>
                </div>
              </div>
            ))}
            {comments.length === 0 && (
              <p className="text-center text-textSecondary text-sm py-4">
                Seja o primeiro a comentar
              </p>
            )}
          </div>
        </div>
      )}
    </motion.div>
  );
}