import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { 
  Heart, MessageCircle, Share2, MoreHorizontal, Sparkles,
  Send, Bookmark, Flag, Trash2
} from "lucide-react";
import JCard from "@/components/ui/JCard";
import JBadge from "@/components/ui/JBadge";
import JAvatar from "@/components/ui/JAvatar";
import JButton from "@/components/ui/JButton";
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

export default function PostCard({ post, user, onDelete }) {
  const [showComments, setShowComments] = useState(false);
  const [newComment, setNewComment] = useState('');
  const queryClient = useQueryClient();

  // Check if user liked this post
  const { data: userLike } = useQuery({
    queryKey: ['post-like', post.id, user?.email],
    queryFn: () => base44.entities.PostLike.filter({ post_id: post.id, user_id: user?.email }),
    enabled: !!user?.email,
  });

  const isLiked = userLike?.length > 0;

  // Fetch comments
  const { data: comments = [] } = useQuery({
    queryKey: ['post-comments', post.id],
    queryFn: () => base44.entities.PostComment.filter({ post_id: post.id }, '-created_date', 20),
    enabled: showComments,
  });

  // Like mutation
  const likeMutation = useMutation({
    mutationFn: async () => {
      if (isLiked) {
        // Unlike
        await base44.entities.PostLike.delete(userLike[0].id);
        await base44.entities.CommunityPost.update(post.id, {
          likes_count: Math.max(0, (post.likes_count || 1) - 1)
        });
      } else {
        // Like
        await base44.entities.PostLike.create({
          post_id: post.id,
          user_id: user.email
        });
        await base44.entities.CommunityPost.update(post.id, {
          likes_count: (post.likes_count || 0) + 1
        });
        
        // Notify post author
        if (post.author_id !== user.email) {
          await base44.entities.Notification.create({
            user_id: post.author_id,
            type: 'community',
            title: 'Nova curtida!',
            message: `${user.full_name} curtiu seu post`,
            icon: 'heart',
          });
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['post-like', post.id]);
      queryClient.invalidateQueries(['community-posts']);
    }
  });

  // Comment mutation
  const commentMutation = useMutation({
    mutationFn: async (content) => {
      await base44.entities.PostComment.create({
        post_id: post.id,
        author_id: user.email,
        author_name: user.full_name,
        content
      });
      await base44.entities.CommunityPost.update(post.id, {
        comments_count: (post.comments_count || 0) + 1
      });
      
      // Notify post author
      if (post.author_id !== user.email) {
        await base44.entities.Notification.create({
          user_id: post.author_id,
          type: 'community',
          title: 'Novo comentário!',
          message: `${user.full_name} comentou: "${content.substring(0, 50)}..."`,
          icon: 'message-circle',
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['post-comments', post.id]);
      queryClient.invalidateQueries(['community-posts']);
      setNewComment('');
      toast.success('Comentário adicionado!');
    }
  });

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Post de ${post.author_name}`,
          text: post.content.substring(0, 100),
          url: window.location.href,
        });
      } catch (err) {
        // User cancelled
      }
    } else {
      navigator.clipboard.writeText(window.location.href);
      toast.success('Link copiado!');
    }
  };

  const formatTime = (date) => {
    return moment(date).fromNow();
  };

  return (
    <JCard hover={false}>
      <div className="flex items-start gap-3">
        <Link to={`${createPageUrl('PublicProfile')}?id=${post.author_id}`}>
          <JAvatar
            src={post.author_avatar}
            fallback={post.author_name}
            size="default"
            className="cursor-pointer hover:ring-2 hover:ring-primary transition-all"
          />
        </Link>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 flex-wrap">
              <Link 
                to={`${createPageUrl('PublicProfile')}?id=${post.author_id}`}
                className="font-semibold text-textPrimary hover:text-primary transition-colors"
              >
                {post.author_name}
              </Link>
              {post.author_persona === "artist" && (
                <JBadge variant="info" size="sm">
                  <Sparkles className="h-3 w-3 mr-1" />
                  Artista
                </JBadge>
              )}
              <span className="text-sm text-textSecondary">
                {formatTime(post.created_date)}
              </span>
            </div>
            
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="p-1 hover:bg-surface rounded-lg text-textSecondary">
                  <MoreHorizontal className="h-5 w-5" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem>
                  <Bookmark className="h-4 w-4 mr-2" />
                  Salvar
                </DropdownMenuItem>
                <DropdownMenuItem className="text-red-400">
                  <Flag className="h-4 w-4 mr-2" />
                  Denunciar
                </DropdownMenuItem>
                {post.author_id === user?.email && (
                  <DropdownMenuItem 
                    className="text-red-400"
                    onClick={() => onDelete?.(post.id)}
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Excluir
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          
          <p className="text-textPrimary mt-2 whitespace-pre-wrap">{post.content}</p>
          
          {/* Media */}
          {post.media_urls?.length > 0 && (
            <div className={cn(
              "mt-3 rounded-xl overflow-hidden",
              post.media_urls.length > 1 && "grid grid-cols-2 gap-1"
            )}>
              {post.media_urls.slice(0, 4).map((url, i) => (
                <img 
                  key={i}
                  src={url} 
                  alt="Post media"
                  className="w-full max-h-96 object-cover"
                />
              ))}
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center gap-6 mt-4">
            <button 
              onClick={() => user && likeMutation.mutate()}
              disabled={!user || likeMutation.isPending}
              className={cn(
                "flex items-center gap-2 transition-colors group",
                isLiked ? "text-red-500" : "text-textSecondary hover:text-red-500"
              )}
            >
              <Heart className={cn("h-5 w-5", isLiked && "fill-red-500")} />
              <span className="text-sm">{post.likes_count || 0}</span>
            </button>
            
            <button 
              onClick={() => setShowComments(!showComments)}
              className="flex items-center gap-2 text-textSecondary hover:text-primary transition-colors"
            >
              <MessageCircle className="h-5 w-5" />
              <span className="text-sm">{post.comments_count || 0}</span>
            </button>
            
            <button 
              onClick={handleShare}
              className="flex items-center gap-2 text-textSecondary hover:text-primary transition-colors"
            >
              <Share2 className="h-5 w-5" />
            </button>
          </div>

          {/* Comments Section */}
          {showComments && (
            <div className="mt-4 pt-4 border-t border-borderSubtle">
              {/* Comment Input */}
              {user && (
                <div className="flex items-center gap-2 mb-4">
                  <JAvatar src={null} fallback={user.full_name} size="sm" />
                  <Input
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    placeholder="Escreva um comentário..."
                    className="flex-1 bg-surface border-borderSubtle text-textPrimary"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && newComment.trim()) {
                        commentMutation.mutate(newComment.trim());
                      }
                    }}
                  />
                  <JButton 
                    size="icon"
                    onClick={() => newComment.trim() && commentMutation.mutate(newComment.trim())}
                    disabled={!newComment.trim() || commentMutation.isPending}
                  >
                    <Send className="h-4 w-4" />
                  </JButton>
                </div>
              )}

              {/* Comments List */}
              <div className="space-y-3">
                {comments.map(comment => (
                  <div key={comment.id} className="flex items-start gap-2">
                    <JAvatar 
                      src={comment.author_avatar} 
                      fallback={comment.author_name} 
                      size="sm" 
                    />
                    <div className="flex-1 bg-surface rounded-lg p-2">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-textPrimary">
                          {comment.author_name}
                        </span>
                        <span className="text-xs text-textSecondary">
                          {formatTime(comment.created_date)}
                        </span>
                      </div>
                      <p className="text-sm text-textPrimary mt-1">{comment.content}</p>
                    </div>
                  </div>
                ))}
                {comments.length === 0 && (
                  <p className="text-center text-textSecondary text-sm py-2">
                    Nenhum comentário ainda
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </JCard>
  );
}