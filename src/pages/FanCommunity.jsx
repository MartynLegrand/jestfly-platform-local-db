import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Heart, MessageCircle, Share2, MoreHorizontal, Image as ImageIcon,
  Send, Filter, TrendingUp, Clock, Sparkles
} from "lucide-react";
import PageShell, { SectionBlock } from "@/components/ui/PageShell";
import JCard from "@/components/ui/JCard";
import JButton from "@/components/ui/JButton";
import JInput from "@/components/ui/JInput";
import JBadge from "@/components/ui/JBadge";
import JAvatar from "@/components/ui/JAvatar";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { SlideUp } from "@/components/ui/FadeIn";



const FanCommunity = () => {
  const [newPost, setNewPost] = useState("");
  const [filter, setFilter] = useState("all");
  const [showComposer, setShowComposer] = useState(false);

  const [user, setUser] = React.useState(null);
  
  React.useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  const { data: posts = [], isLoading } = useQuery({
    queryKey: ['community-posts', filter],
    queryFn: () => base44.entities.CommunityPost.list('-created_date', 20),
  });

  const queryClient = useQueryClient();

  const createPost = useMutation({
    mutationFn: (data) => base44.entities.CommunityPost.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries(['community-posts']);
      setNewPost("");
      setShowComposer(false);
    }
  });

  const handleSubmitPost = () => {
    if (!newPost.trim()) return;
    createPost.mutate({
      content: newPost,
      author_id: user?.email,
      author_name: user?.full_name || "Anonymous",
      author_persona: "fan",
      post_type: "general",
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

  const displayPosts = posts;

  return (
    <PageShell
      title="Community"
      subtitle="Connect with artists and fans"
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
                  <Textarea
                    placeholder="Share something with the community..."
                    value={newPost}
                    onChange={(e) => setNewPost(e.target.value)}
                    className="min-h-[100px] bg-surface border-borderSubtle text-textPrimary placeholder:text-textSecondary/50 resize-none"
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
                        Post
                      </JButton>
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
                  All
                </TabsTrigger>
                <TabsTrigger value="following" className="data-[state=active]:bg-primary data-[state=active]:text-white">
                  Following
                </TabsTrigger>
                <TabsTrigger value="artists" className="data-[state=active]:bg-primary data-[state=active]:text-white">
                  Artists
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          {/* Posts */}
          <div className="space-y-4">
            {displayPosts.length === 0 ? (
              <JCard className="text-center py-8">
                <MessageCircle className="h-8 w-8 text-textSecondary mx-auto mb-2" />
                <p className="text-textSecondary">No posts yet. Be the first to share!</p>
              </JCard>
            ) : displayPosts.map((post, idx) => (
              <SlideUp key={post.id} delay={idx * 0.05}>
                <JCard hover={false}>
                  <div className="flex items-start gap-3">
                    <JAvatar
                      src={post.author_avatar}
                      fallback={post.author_name}
                      size="default"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-textPrimary">{post.author_name}</span>
                        {post.author_persona === "artist" && (
                          <JBadge variant="info" size="sm">
                            <Sparkles className="h-3 w-3 mr-1" />
                            Artist
                          </JBadge>
                        )}
                        <span className="text-sm text-textSecondary">
                          {formatTime(post.created_date)}
                        </span>
                      </div>
                      <p className="text-textPrimary mt-2 whitespace-pre-wrap">{post.content}</p>
                      
                      {post.media_urls?.length > 0 && (
                        <div className="mt-3 rounded-xl overflow-hidden">
                          <img 
                            src={post.media_urls[0]} 
                            alt="Post media"
                            className="w-full max-h-96 object-cover"
                          />
                        </div>
                      )}

                      <div className="flex items-center gap-6 mt-4">
                        <button className="flex items-center gap-2 text-textSecondary hover:text-primary transition-colors group">
                          <Heart className="h-5 w-5 group-hover:fill-primary" />
                          <span className="text-sm">{post.likes_count}</span>
                        </button>
                        <button className="flex items-center gap-2 text-textSecondary hover:text-primary transition-colors">
                          <MessageCircle className="h-5 w-5" />
                          <span className="text-sm">{post.comments_count}</span>
                        </button>
                        <button className="flex items-center gap-2 text-textSecondary hover:text-primary transition-colors">
                          <Share2 className="h-5 w-5" />
                        </button>
                        <button className="ml-auto text-textSecondary hover:text-textPrimary transition-colors">
                          <MoreHorizontal className="h-5 w-5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </JCard>
              </SlideUp>
            ))}
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Trending */}
          <SlideUp delay={0.1}>
            <JCard>
              <h3 className="font-semibold text-textPrimary flex items-center gap-2 mb-4">
                <TrendingUp className="h-4 w-4 text-primary" />
                Trending
              </h3>
              <div className="space-y-3">
                {["#NewMusic", "#JestToken", "#LivePerformance", "#Collab"].map((tag, idx) => (
                  <div key={tag} className="flex items-center justify-between">
                    <span className="text-primary font-medium">{tag}</span>
                    <span className="text-xs text-textSecondary">{120 - idx * 23} posts</span>
                  </div>
                ))}
              </div>
            </JCard>
          </SlideUp>

          {/* Suggested Artists */}
          <SlideUp delay={0.15}>
            <JCard>
              <h3 className="font-semibold text-textPrimary flex items-center gap-2 mb-4">
                <Sparkles className="h-4 w-4 text-primary" />
                Suggested Artists
              </h3>
              <div className="space-y-3">
                {[
                  { name: "Echo", followers: "6.8K", img: "photo-1438761681033-6461ffad8d80" },
                  { name: "Aria", followers: "4.2K", img: "photo-1534528741775-53994a69daeb" },
                  { name: "Nova", followers: "3.1K", img: "photo-1544005313-94ddf0286df2" },
                ].map((artist) => (
                  <div key={artist.name} className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <JAvatar 
                        src={`https://images.unsplash.com/${artist.img}?w=100&q=80`}
                        fallback={artist.name}
                        size="sm"
                      />
                      <div>
                        <p className="text-sm font-medium text-textPrimary">{artist.name}</p>
                        <p className="text-xs text-textSecondary">{artist.followers} followers</p>
                      </div>
                    </div>
                    <JButton variant="outline" size="sm">Follow</JButton>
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

export default FanCommunity;