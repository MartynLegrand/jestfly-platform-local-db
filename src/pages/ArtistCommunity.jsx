import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Heart, MessageCircle, Share2, MoreHorizontal, Image as ImageIcon,
  Send, Filter, TrendingUp, Eye, Pin, Megaphone
} from "lucide-react";
import PageShell, { SectionBlock } from "@/components/ui/PageShell";
import JCard from "@/components/ui/JCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import JAvatar from "@/components/ui/JAvatar";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SlideUp } from "@/components/ui/FadeIn";

const ArtistCommunity = () => {
  const [newPost, setNewPost] = useState("");
  const [postType, setPostType] = useState("general");
  const [showComposer, setShowComposer] = useState(false);

  const queryClient = useQueryClient();

  const { data: posts = [] } = useQuery({
    queryKey: ['artist-community-posts'],
    queryFn: () => base44.entities.CommunityPost.list('-created_date', 20),
  });

  const createPost = useMutation({
    mutationFn: (data) => base44.entities.CommunityPost.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries(['artist-community-posts']);
      setNewPost("");
      setShowComposer(false);
    }
  });

  const mockPosts = [
    {
      id: 1,
      content: "Just dropped my new single 'Midnight Dreams' 🌙 What do you all think? Would love to hear your feedback!",
      post_type: "announcement",
      likes_count: 234,
      comments_count: 45,
      views: 1250,
      is_pinned: true,
      created_date: "2024-12-15T10:30:00Z",
    },
    {
      id: 2,
      content: "Working on something special for you all... stay tuned! 🎵",
      post_type: "general",
      likes_count: 156,
      comments_count: 28,
      views: 890,
      is_pinned: false,
      created_date: "2024-12-14T18:00:00Z",
    },
    {
      id: 3,
      content: "What type of content would you like to see more of? Drop your suggestions below! 👇",
      post_type: "feedback",
      likes_count: 89,
      comments_count: 67,
      views: 650,
      is_pinned: false,
      created_date: "2024-12-13T14:00:00Z",
    },
  ];

  const displayPosts = posts.length > 0 ? posts : mockPosts;

  const handleSubmitPost = () => {
    if (!newPost.trim()) return;
    createPost.mutate({
      content: newPost,
      post_type: postType,
      likes_count: 0,
      comments_count: 0
    });
  };

  const formatTime = (date) => {
    const now = new Date();
    const postDate = new Date(date);
    const diff = Math.floor((now - postDate) / 1000 / 60);
    if (diff < 60) return `${diff}m ago`;
    if (diff < 1440) return `${Math.floor(diff / 60)}h ago`;
    return `${Math.floor(diff / 1440)}d ago`;
  };

  const postTypeConfig = {
    general: { label: "General", icon: MessageCircle },
    announcement: { label: "Announcement", icon: Megaphone },
    feedback: { label: "Feedback", icon: TrendingUp },
  };

  return (
    <PageShell
      title="Community"
      subtitle="Engage with your fans"
      actions={
        <JButton onClick={() => setShowComposer(!showComposer)} glow>
          <Send className="mr-2 h-4 w-4" />
          New Post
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
                  <div className="flex items-center gap-3 mb-4">
                    <Select value={postType} onValueChange={setPostType}>
                      <SelectTrigger className="w-[160px] bg-surface border-borderSubtle text-textPrimary">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-surface border-borderSubtle">
                        <SelectItem value="general">General Post</SelectItem>
                        <SelectItem value="announcement">Announcement</SelectItem>
                        <SelectItem value="feedback">Ask Feedback</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <Textarea
                    placeholder="Share something with your fans..."
                    value={newPost}
                    onChange={(e) => setNewPost(e.target.value)}
                    className="min-h-[120px] bg-surface border-borderSubtle text-textPrimary placeholder:text-textSecondary/50 resize-none"
                  />
                  <div className="flex items-center justify-between mt-4">
                    <div className="flex items-center gap-2">
                      <JButton variant="ghost" size="sm">
                        <ImageIcon className="h-4 w-4" />
                      </JButton>
                    </div>
                    <div className="flex items-center gap-2">
                      <JButton variant="ghost" size="sm" onClick={() => setShowComposer(false)}>
                        Cancel
                      </JButton>
                      <JButton 
                        onClick={handleSubmitPost}
                        disabled={!newPost.trim() || createPost.isPending}
                      >
                        Publish
                      </JButton>
                    </div>
                  </div>
                </JCard>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Posts */}
          <div className="space-y-4">
            {displayPosts.map((post, idx) => (
              <SlideUp key={post.id} delay={idx * 0.05}>
                <JCard hover={false}>
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2">
                      {post.is_pinned && (
                        <JBadge variant="warning" size="sm">
                          <Pin className="h-3 w-3 mr-1" />
                          Pinned
                        </JBadge>
                      )}
                      <JBadge variant="outline" size="sm">
                        {postTypeConfig[post.post_type]?.label || "Post"}
                      </JBadge>
                      <span className="text-sm text-textSecondary">
                        {formatTime(post.created_date)}
                      </span>
                    </div>
                    <JButton variant="ghost" size="sm">
                      <MoreHorizontal className="h-4 w-4" />
                    </JButton>
                  </div>

                  <p className="text-textPrimary whitespace-pre-wrap mb-4">{post.content}</p>

                  <div className="flex items-center gap-6 pt-4 border-t border-borderSubtle">
                    <div className="flex items-center gap-2 text-textSecondary">
                      <Eye className="h-4 w-4" />
                      <span className="text-sm">{post.views || 0}</span>
                    </div>
                    <div className="flex items-center gap-2 text-textSecondary">
                      <Heart className="h-4 w-4" />
                      <span className="text-sm">{post.likes_count}</span>
                    </div>
                    <div className="flex items-center gap-2 text-textSecondary">
                      <MessageCircle className="h-4 w-4" />
                      <span className="text-sm">{post.comments_count}</span>
                    </div>
                    <button className="ml-auto text-textSecondary hover:text-primary transition-colors">
                      <Share2 className="h-4 w-4" />
                    </button>
                  </div>
                </JCard>
              </SlideUp>
            ))}
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Engagement Stats */}
          <SlideUp delay={0.1}>
            <JCard>
              <h3 className="font-semibold text-textPrimary mb-4">Engagement Overview</h3>
              <div className="space-y-4">
                {[
                  { label: "Total Reach", value: "45.2K", change: "+12%", positive: true },
                  { label: "Avg. Engagement", value: "8.5%", change: "+2.3%", positive: true },
                  { label: "Comments/Post", value: "34", change: "+5", positive: true },
                ].map((stat) => (
                  <div key={stat.label} className="flex items-center justify-between">
                    <span className="text-sm text-textSecondary">{stat.label}</span>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-textPrimary">{stat.value}</span>
                      <span className={`text-xs ${stat.positive ? 'text-emerald-400' : 'text-red-400'}`}>
                        {stat.change}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </JCard>
          </SlideUp>

          {/* Top Commenters */}
          <SlideUp delay={0.15}>
            <JCard>
              <h3 className="font-semibold text-textPrimary mb-4">Top Commenters</h3>
              <div className="space-y-3">
                {[
                  { name: "Alex M.", comments: 45, img: "photo-1472099645785-5658abf4ff4e" },
                  { name: "Sarah K.", comments: 38, img: "photo-1534528741775-53994a69daeb" },
                  { name: "Mike J.", comments: 32, img: "photo-1500648767791-00dcc994a43e" },
                ].map((user) => (
                  <div key={user.name} className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <JAvatar
                        src={`https://images.unsplash.com/${user.img}?w=100&q=80`}
                        fallback={user.name}
                        size="sm"
                      />
                      <p className="text-sm font-medium text-textPrimary">{user.name}</p>
                    </div>
                    <JBadge variant="outline" size="sm">{user.comments}</JBadge>
                  </div>
                ))}
              </div>
            </JCard>
          </SlideUp>
        </div>
      </div>
    </PageShell>
  );
};

export default ArtistCommunity;