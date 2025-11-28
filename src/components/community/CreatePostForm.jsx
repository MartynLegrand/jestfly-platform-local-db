import React, { useState, useRef } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { 
  Image, X, Send, Smile, Hash, AtSign, 
  FileImage, Video, Loader2, Sparkles
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

import GlassCard from '@/components/ui/GlassCard';
import JButton from '@/components/ui/JButton';
import JBadge from '@/components/ui/JBadge';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ActivityService } from '@/components/activity/ActivityService';
import { gamificationEngine } from '@/components/gamification/GamificationEngine';

const POST_TYPES = [
  { value: 'general', label: 'Geral', icon: '💬' },
  { value: 'announcement', label: 'Anúncio', icon: '📢' },
  { value: 'question', label: 'Pergunta', icon: '❓' },
  { value: 'showcase', label: 'Showcase', icon: '✨' },
  { value: 'feedback', label: 'Feedback', icon: '💡' },
];

const SUGGESTED_TAGS = [
  'música', 'arte', 'nft', 'novidade', 'dúvida', 
  'colaboração', 'evento', 'release', 'behind-scenes'
];

export default function CreatePostForm({ userId, userProfile, onSuccess }) {
  const [content, setContent] = useState('');
  const [postType, setPostType] = useState('general');
  const [mediaFiles, setMediaFiles] = useState([]);
  const [mediaUrls, setMediaUrls] = useState([]);
  const [tags, setTags] = useState([]);
  const [tagInput, setTagInput] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [showTagSuggestions, setShowTagSuggestions] = useState(false);
  const fileInputRef = useRef(null);
  const queryClient = useQueryClient();

  const createMutation = useMutation({
    mutationFn: async () => {
      // Upload media files first
      let uploadedUrls = [...mediaUrls];
      if (mediaFiles.length > 0) {
        setIsUploading(true);
        for (const file of mediaFiles) {
          const result = await base44.integrations.Core.UploadFile({ file });
          uploadedUrls.push(result.file_url);
        }
        setIsUploading(false);
      }

      // Create post
      const post = await base44.entities.CommunityPost.create({
        content,
        author_id: userId,
        author_name: userProfile?.display_name || userId.split('@')[0],
        author_avatar: userProfile?.avatar_url,
        author_persona: userProfile?.persona_type || 'fan',
        post_type: postType,
        media_urls: uploadedUrls,
        tags,
        likes_count: 0,
        comments_count: 0,
        is_pinned: false,
      });

      // Log activity
      await ActivityService.log(userId, 'post_create', {
        userProfile,
        targetType: 'post',
        targetId: post.id,
      });

      // Award XP
      await gamificationEngine.awardXP(userId, 15, 'post', 'Criou um post');
      await gamificationEngine.trackAction(userId, 'post');

      return post;
    },
    onSuccess: (post) => {
      queryClient.invalidateQueries(['community-posts']);
      setContent('');
      setPostType('general');
      setMediaFiles([]);
      setMediaUrls([]);
      setTags([]);
      toast.success('Post publicado!');
      onSuccess?.(post);
    },
    onError: (error) => {
      toast.error('Erro ao publicar post');
      console.error(error);
    },
  });

  const handleFileSelect = (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length + mediaFiles.length > 4) {
      toast.error('Máximo de 4 imagens');
      return;
    }

    // Validate file types
    const validFiles = files.filter(f => 
      f.type.startsWith('image/') || f.type.startsWith('video/')
    );

    if (validFiles.length !== files.length) {
      toast.error('Apenas imagens e vídeos são permitidos');
    }

    setMediaFiles(prev => [...prev, ...validFiles]);
  };

  const removeMedia = (index) => {
    setMediaFiles(prev => prev.filter((_, i) => i !== index));
  };

  const addTag = (tag) => {
    const cleanTag = tag.toLowerCase().replace(/[^a-z0-9-]/g, '');
    if (cleanTag && !tags.includes(cleanTag) && tags.length < 5) {
      setTags(prev => [...prev, cleanTag]);
    }
    setTagInput('');
    setShowTagSuggestions(false);
  };

  const removeTag = (tag) => {
    setTags(prev => prev.filter(t => t !== tag));
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && tagInput.trim()) {
      e.preventDefault();
      addTag(tagInput.trim());
    }
  };

  const canPost = content.trim().length > 0 && !createMutation.isPending && !isUploading;

  return (
    <GlassCard>
      <div className="flex gap-3">
        {/* Avatar */}
        <img
          src={userProfile?.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${userId}`}
          alt=""
          className="w-10 h-10 rounded-full border border-white/10 shrink-0"
        />

        {/* Form */}
        <div className="flex-1 space-y-3">
          {/* Content */}
          <Textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="O que você quer compartilhar?"
            className="min-h-[80px] bg-white/5 border-white/10 resize-none"
            maxLength={2000}
          />

          {/* Media Preview */}
          <AnimatePresence>
            {mediaFiles.length > 0 && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className={cn(
                  "grid gap-2",
                  mediaFiles.length === 1 && "grid-cols-1",
                  mediaFiles.length === 2 && "grid-cols-2",
                  mediaFiles.length >= 3 && "grid-cols-2"
                )}
              >
                {mediaFiles.map((file, idx) => (
                  <div 
                    key={idx} 
                    className={cn(
                      "relative overflow-hidden rounded-xl bg-white/5",
                      mediaFiles.length === 1 ? "aspect-video" : "aspect-square"
                    )}
                  >
                    {file.type.startsWith('video/') ? (
                      <video
                        src={URL.createObjectURL(file)}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <img
                        src={URL.createObjectURL(file)}
                        alt=""
                        className="w-full h-full object-cover"
                      />
                    )}
                    <button
                      onClick={() => removeMedia(idx)}
                      className="absolute top-2 right-2 p-1.5 rounded-full bg-black/60 hover:bg-black/80 transition-colors"
                    >
                      <X className="h-4 w-4 text-white" />
                    </button>
                  </div>
                ))}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Tags */}
          {tags.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {tags.map(tag => (
                <JBadge key={tag} variant="outline" size="sm" className="gap-1">
                  #{tag}
                  <button onClick={() => removeTag(tag)}>
                    <X className="h-3 w-3" />
                  </button>
                </JBadge>
              ))}
            </div>
          )}

          {/* Tag Input */}
          <div className="relative">
            <div className="flex items-center gap-2">
              <Hash className="h-4 w-4 text-gray-500" />
              <input
                type="text"
                value={tagInput}
                onChange={(e) => {
                  setTagInput(e.target.value);
                  setShowTagSuggestions(true);
                }}
                onKeyDown={handleKeyDown}
                onFocus={() => setShowTagSuggestions(true)}
                placeholder="Adicionar tag..."
                className="flex-1 bg-transparent text-sm text-white placeholder:text-gray-500 outline-none"
                maxLength={20}
              />
            </div>

            {/* Tag Suggestions */}
            <AnimatePresence>
              {showTagSuggestions && tagInput.length === 0 && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="absolute left-0 right-0 top-full mt-2 p-2 rounded-lg bg-surface border border-borderSubtle z-10"
                >
                  <p className="text-xs text-gray-500 mb-2">Sugestões:</p>
                  <div className="flex flex-wrap gap-1">
                    {SUGGESTED_TAGS.filter(t => !tags.includes(t)).map(tag => (
                      <button
                        key={tag}
                        onClick={() => addTag(tag)}
                        className="px-2 py-1 text-xs rounded-full bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white transition-colors"
                      >
                        #{tag}
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-between pt-2 border-t border-white/5">
            <div className="flex items-center gap-2">
              {/* Media Upload */}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,video/*"
                multiple
                onChange={handleFileSelect}
                className="hidden"
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={mediaFiles.length >= 4}
                className={cn(
                  "p-2 rounded-lg transition-colors",
                  mediaFiles.length >= 4 
                    ? "text-gray-600 cursor-not-allowed" 
                    : "text-gray-400 hover:text-purple-400 hover:bg-white/5"
                )}
                title="Adicionar mídia"
              >
                <FileImage className="h-5 w-5" />
              </button>

              {/* Post Type */}
              <Select value={postType} onValueChange={setPostType}>
                <SelectTrigger className="w-auto gap-2 bg-white/5 border-white/10">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-surface border-borderSubtle">
                  {POST_TYPES.map(type => (
                    <SelectItem key={type.value} value={type.value}>
                      <span className="flex items-center gap-2">
                        <span>{type.icon}</span>
                        <span>{type.label}</span>
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Submit */}
            <div className="flex items-center gap-3">
              <span className={cn(
                "text-xs",
                content.length > 1800 ? "text-amber-400" : "text-gray-600"
              )}>
                {content.length}/2000
              </span>
              <JButton
                onClick={() => createMutation.mutate()}
                disabled={!canPost}
                className="gap-2"
              >
                {createMutation.isPending || isUploading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Publicando...
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" />
                    Publicar
                  </>
                )}
              </JButton>
            </div>
          </div>
        </div>
      </div>
    </GlassCard>
  );
}