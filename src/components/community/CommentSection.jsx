import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { 
  MessageCircle, Send, MoreHorizontal, Reply, Trash2, 
  Edit2, Pin, ChevronDown, ChevronUp 
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';

import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import JButton from '@/components/ui/JButton';
import JBadge from '@/components/ui/JBadge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { PostInteractionService } from './PostInteractionService';

// Single Comment Component
const Comment = ({ 
  comment, 
  currentUserId, 
  postId, 
  onReply, 
  depth = 0,
  isAdmin = false 
}) => {
  const [showReplies, setShowReplies] = useState(depth === 0);
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState(comment.content);
  const queryClient = useQueryClient();

  const editMutation = useMutation({
    mutationFn: () => PostInteractionService.editComment(comment.id, currentUserId, editContent),
    onSuccess: () => {
      queryClient.invalidateQueries(['comments', postId]);
      setIsEditing(false);
      toast.success('Comentário editado');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => PostInteractionService.deleteComment(comment.id, currentUserId, isAdmin),
    onSuccess: () => {
      queryClient.invalidateQueries(['comments', postId]);
      toast.success('Comentário removido');
    },
  });

  const isOwner = comment.user_id === currentUserId;
  const canModify = isOwner || isAdmin;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn("flex gap-3", depth > 0 && "ml-8 mt-3")}
    >
      <Link to={createPageUrl(`PublicProfile?id=${comment.user_id}`)}>
        <img
          src={comment.user_avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${comment.user_id}`}
          alt={comment.user_name}
          className="w-8 h-8 rounded-full border border-white/10 shrink-0"
        />
      </Link>

      <div className="flex-1 min-w-0">
        <div className="bg-white/[0.03] rounded-xl p-3">
          {/* Header */}
          <div className="flex items-center justify-between mb-1">
            <div className="flex items-center gap-2">
              <Link 
                to={createPageUrl(`PublicProfile?id=${comment.user_id}`)}
                className="text-sm font-medium text-white hover:text-purple-400"
              >
                {comment.user_name}
              </Link>
              {comment.user_persona === 'artist' && (
                <JBadge variant="info" size="sm">Artista</JBadge>
              )}
              {comment.is_pinned && (
                <JBadge variant="warning" size="sm">
                  <Pin className="h-2.5 w-2.5 mr-1" />
                  Fixado
                </JBadge>
              )}
            </div>

            {canModify && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="p-1 rounded hover:bg-white/10 transition-colors">
                    <MoreHorizontal className="h-4 w-4 text-gray-500" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="bg-surface border-borderSubtle">
                  {isOwner && (
                    <DropdownMenuItem onClick={() => setIsEditing(true)}>
                      <Edit2 className="h-4 w-4 mr-2" />
                      Editar
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem 
                    onClick={() => deleteMutation.mutate()}
                    className="text-red-400"
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Excluir
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>

          {/* Content */}
          {isEditing ? (
            <div className="space-y-2">
              <Textarea
                value={editContent}
                onChange={(e) => setEditContent(e.target.value)}
                className="bg-white/5 border-white/10 min-h-[60px]"
              />
              <div className="flex gap-2">
                <JButton 
                  size="sm" 
                  onClick={() => editMutation.mutate()}
                  disabled={editMutation.isPending}
                >
                  Salvar
                </JButton>
                <JButton 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => setIsEditing(false)}
                >
                  Cancelar
                </JButton>
              </div>
            </div>
          ) : (
            <p className="text-sm text-gray-300 whitespace-pre-wrap">{comment.content}</p>
          )}

          {/* Footer */}
          <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">
            <span>
              {formatDistanceToNow(new Date(comment.created_date), { 
                addSuffix: true, 
                locale: ptBR 
              })}
              {comment.is_edited && ' (editado)'}
            </span>
            
            {depth === 0 && (
              <button
                onClick={() => onReply(comment)}
                className="flex items-center gap-1 hover:text-purple-400 transition-colors"
              >
                <Reply className="h-3 w-3" />
                Responder
              </button>
            )}
          </div>
        </div>

        {/* Replies */}
        {comment.replies && comment.replies.length > 0 && (
          <div className="mt-2">
            <button
              onClick={() => setShowReplies(!showReplies)}
              className="flex items-center gap-1 text-xs text-purple-400 hover:text-purple-300"
            >
              {showReplies ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
              {comment.replies.length} resposta{comment.replies.length > 1 ? 's' : ''}
            </button>

            <AnimatePresence>
              {showReplies && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="space-y-2 mt-2"
                >
                  {comment.replies.map(reply => (
                    <Comment
                      key={reply.id}
                      comment={reply}
                      currentUserId={currentUserId}
                      postId={postId}
                      onReply={onReply}
                      depth={depth + 1}
                      isAdmin={isAdmin}
                    />
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>
    </motion.div>
  );
};

// Main Comment Section
export default function CommentSection({ postId, currentUserId, isAdmin = false }) {
  const [newComment, setNewComment] = useState('');
  const [replyingTo, setReplyingTo] = useState(null);
  const queryClient = useQueryClient();

  const { data: comments = [], isLoading } = useQuery({
    queryKey: ['comments', postId],
    queryFn: () => PostInteractionService.getCommentsWithReplies(postId),
  });

  const addMutation = useMutation({
    mutationFn: () => PostInteractionService.addComment(
      postId, 
      currentUserId, 
      newComment, 
      replyingTo?.id
    ),
    onSuccess: () => {
      queryClient.invalidateQueries(['comments', postId]);
      setNewComment('');
      setReplyingTo(null);
      toast.success('Comentário adicionado');
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    if (!currentUserId) {
      toast.error('Faça login para comentar');
      return;
    }
    addMutation.mutate();
  };

  return (
    <div className="space-y-4">
      {/* Comment Input */}
      <form onSubmit={handleSubmit} className="flex gap-3">
        <div className="flex-1">
          {replyingTo && (
            <div className="flex items-center gap-2 mb-2 text-xs text-purple-400">
              <Reply className="h-3 w-3" />
              Respondendo a {replyingTo.user_name}
              <button
                type="button"
                onClick={() => setReplyingTo(null)}
                className="text-gray-500 hover:text-white"
              >
                ✕
              </button>
            </div>
          )}
          <div className="flex gap-2">
            <Input
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder={replyingTo ? 'Escreva uma resposta...' : 'Escreva um comentário...'}
              className="flex-1 bg-white/5 border-white/10"
            />
            <JButton 
              type="submit"
              disabled={!newComment.trim() || addMutation.isPending}
              className="shrink-0"
            >
              <Send className="h-4 w-4" />
            </JButton>
          </div>
        </div>
      </form>

      {/* Comments List */}
      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-20 bg-white/5 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : comments.length === 0 ? (
        <div className="text-center py-8">
          <MessageCircle className="h-10 w-10 text-gray-700 mx-auto mb-3" />
          <p className="text-gray-500">Seja o primeiro a comentar!</p>
        </div>
      ) : (
        <div className="space-y-4">
          <AnimatePresence>
            {comments.map(comment => (
              <Comment
                key={comment.id}
                comment={comment}
                currentUserId={currentUserId}
                postId={postId}
                onReply={setReplyingTo}
                isAdmin={isAdmin}
              />
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}