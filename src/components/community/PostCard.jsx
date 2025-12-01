import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { 
  MessageCircle, Share2, Bookmark, MoreHorizontal,
  Pin, Flag, Trash2, ChevronDown, ChevronUp
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

import GlassCard from '@/components/ui/GlassCard';
import ReportButton from '@/components/community/ReportButton';
import JBadge from '@/components/ui/JBadge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import LikeButton from './LikeButton';
import CommentSection from './CommentSection';

const POST_TYPE_BADGES = {
  general: null,
  announcement: { label: 'Anúncio', variant: 'warning' },
  feedback: { label: 'Feedback', variant: 'info' },
  question: { label: 'Pergunta', variant: 'secondary' },
  showcase: { label: 'Showcase', variant: 'success' },
};

export default function PostCard({ 
  post, 
  currentUserId, 
  isAdmin = false,
  onDelete,
  onPin,
  compact = false 
}) {
  const [showComments, setShowComments] = useState(false);

  const typeBadge = POST_TYPE_BADGES[post.post_type];
  const isOwner = post.author_id === currentUserId;

  const handleShare = async () => {
    const url = `${window.location.origin}${createPageUrl('FanCommunity')}?post=${post.id}`;
    await navigator.clipboard.writeText(url);
    toast.success('Link copiado!');
  };

  return (
    <GlassCard padding="none">
      <div className={cn("p-4", compact && "p-3")}>
        {/* Header */}
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-3">
            <Link to={createPageUrl(`PublicProfile?id=${post.author_id}`)}>
              <img
                src={post.author_avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${post.author_id}`}
                alt={post.author_name}
                className="w-10 h-10 rounded-full border border-white/10 hover:border-purple-500/50 transition-colors"
              />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <Link 
                  to={createPageUrl(`PublicProfile?id=${post.author_id}`)}
                  className="font-medium text-white hover:text-purple-400 transition-colors"
                >
                  {post.author_name}
                </Link>
                {post.author_persona === 'artist' && (
                  <JBadge variant="info" size="sm">Artista</JBadge>
                )}
                {typeBadge && (
                  <JBadge variant={typeBadge.variant} size="sm">{typeBadge.label}</JBadge>
                )}
              </div>
              <p className="text-xs text-gray-500">
                {formatDistanceToNow(new Date(post.created_date), { 
                  addSuffix: true, 
                  locale: ptBR 
                })}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {post.is_pinned && (
              <JBadge variant="warning" size="sm">
                <Pin className="h-2.5 w-2.5 mr-1" />
                Fixado
              </JBadge>
            )}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="p-1.5 rounded-lg hover:bg-white/10 transition-colors">
                  <MoreHorizontal className="h-4 w-4 text-gray-500" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="bg-surface border-borderSubtle">
                <DropdownMenuItem onClick={handleShare}>
                  <Share2 className="h-4 w-4 mr-2" />
                  Compartilhar
                </DropdownMenuItem>
                <DropdownMenuItem>
                  <Bookmark className="h-4 w-4 mr-2" />
                  Salvar
                </DropdownMenuItem>
                {(isOwner || isAdmin) && (
                  <>
                    <DropdownMenuSeparator className="bg-borderSubtle" />
                    {isAdmin && (
                      <DropdownMenuItem onClick={() => onPin?.(post.id, !post.is_pinned)}>
                        <Pin className="h-4 w-4 mr-2" />
                        {post.is_pinned ? 'Desafixar' : 'Fixar'}
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuItem 
                      onClick={() => onDelete?.(post.id)}
                      className="text-red-400"
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      Excluir
                    </DropdownMenuItem>
                  </>
                )}
                {!isOwner && currentUserId && (
                  <>
                    <DropdownMenuSeparator className="bg-borderSubtle" />
                    <DropdownMenuItem asChild>
                      <div className="w-full">
                        <ReportButton 
                          contentType="post" 
                          contentId={post.id} 
                          userId={currentUserId} 
                        />
                      </div>
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Content */}
        <div className="mb-4">
          <p className="text-gray-200 whitespace-pre-wrap">{post.content}</p>
        </div>

        {/* Media */}
        {post.media_urls && post.media_urls.length > 0 && (
          <div className={cn(
            "mb-4 grid gap-2",
            post.media_urls.length === 1 && "grid-cols-1",
            post.media_urls.length === 2 && "grid-cols-2",
            post.media_urls.length >= 3 && "grid-cols-2"
          )}>
            {post.media_urls.slice(0, 4).map((url, idx) => (
              <div 
                key={idx} 
                className={cn(
                  "relative overflow-hidden rounded-xl",
                  post.media_urls.length === 1 ? "aspect-video" : "aspect-square",
                  post.media_urls.length === 3 && idx === 0 && "row-span-2"
                )}
              >
                <img
                  src={url}
                  alt=""
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                />
                {post.media_urls.length > 4 && idx === 3 && (
                  <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                    <span className="text-2xl font-bold text-white">+{post.media_urls.length - 4}</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Tags */}
        {post.tags && post.tags.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-4">
            {post.tags.map(tag => (
              <JBadge key={tag} variant="outline" size="sm">#{tag}</JBadge>
            ))}
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center justify-between pt-3 border-t border-white/5">
          <div className="flex items-center gap-4">
            <LikeButton 
              postId={post.id} 
              userId={currentUserId}
              initialCount={post.likes_count || 0}
            />
            
            <button
              onClick={() => setShowComments(!showComments)}
              className={cn(
                "flex items-center gap-1.5 text-sm transition-colors",
                showComments ? "text-purple-400" : "text-gray-500 hover:text-purple-400"
              )}
            >
              <MessageCircle className="h-4 w-4" />
              {post.comments_count || 0}
            </button>
          </div>

          <button
            onClick={handleShare}
            className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-purple-400 transition-colors"
          >
            <Share2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Comments Section */}
      <AnimatePresence>
        {showComments && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="border-t border-white/5"
          >
            <div className="p-4">
              <CommentSection 
                postId={post.id} 
                currentUserId={currentUserId}
                isAdmin={isAdmin}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </GlassCard>
  );
}