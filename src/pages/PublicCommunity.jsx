import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { motion } from "framer-motion";
import { 
  Heart, MessageCircle, Share2, Users, Music,
  ArrowRight, Lock, Sparkles
} from "lucide-react";
import JCard from "@/components/ui/JCard";
import JButton from "@/components/ui/JButton";
import JAvatar from "@/components/ui/JAvatar";
import JBadge from "@/components/ui/JBadge";
import { SlideUp } from "@/components/ui/FadeIn";
import PublicHeader from "@/components/public/PublicHeader";
import PublicFooter from "@/components/public/PublicFooter";
import { cn } from "@/lib/utils";
import moment from "moment";

const PublicCommunity = () => {
  const [filter, setFilter] = useState("all");

  // Fetch public posts only
  const { data: activities = [], isLoading } = useQuery({
    queryKey: ['public-community-feed'],
    queryFn: async () => {
      const posts = await base44.entities.ActivityFeed.filter(
        { visibility: 'public' }, 
        '-created_date', 
        30
      );
      // Fallback if visibility field doesn't exist yet
      if (posts.length === 0) {
        return base44.entities.ActivityFeed.list('-created_date', 30);
      }
      return posts;
    },
  });

  const filteredActivities = activities.filter(a => {
    if (filter === 'artists') return a.user_persona === 'artist';
    if (filter === 'nfts') return ['nft_mint', 'nft_purchase'].includes(a.activity_type);
    return true;
  });

  return (
    <div className="min-h-screen bg-background">
      <PublicHeader currentPage="community" />
      
      <main className="max-w-4xl mx-auto px-6 py-12">
        {/* Hero */}
        <div className="text-center mb-12">
          <SlideUp>
            <JBadge variant="success" className="mb-4">
              <Users className="h-3 w-3 mr-1" />
              Community
            </JBadge>
            <h1 className="text-2xl sm:text-4xl md:text-5xl font-bold text-textPrimary mb-4">
              JestFlyer Community
            </h1>
            <p className="text-textSecondary max-w-2xl mx-auto">
              See what's happening in the Jestfly community. Join to interact and share.
            </p>
          </SlideUp>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-6">
          {[
            { id: 'all', label: 'All Posts' },
            { id: 'artists', label: 'Artists' },
            { id: 'nfts', label: 'NFTs' },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id)}
              className={cn(
                "px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all",
                filter === tab.id 
                  ? "bg-primary text-white" 
                  : "bg-surface/50 text-textSecondary hover:text-textPrimary hover:bg-surface"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Feed */}
        <div className="space-y-4">
          {isLoading ? (
            Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="bg-surface/50 rounded-xl p-6 animate-pulse">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 rounded-full bg-surface" />
                  <div className="flex-1">
                    <div className="h-4 w-32 bg-surface rounded" />
                    <div className="h-3 w-20 bg-surface rounded mt-1" />
                  </div>
                </div>
                <div className="h-20 bg-surface rounded" />
              </div>
            ))
          ) : filteredActivities.length === 0 ? (
            <div className="text-center py-16 bg-surface/30 rounded-xl border border-borderSubtle">
              <Users className="h-12 w-12 text-textSecondary mx-auto mb-4" />
              <p className="text-textSecondary">No public posts yet</p>
            </div>
          ) : (
            filteredActivities.map((activity, idx) => (
              <SlideUp key={activity.id} delay={Math.min(idx * 0.05, 0.3)}>
                <JCard className="p-6">
                  {/* Author Header */}
                  <div className="flex items-center gap-3 mb-4">
                    <JAvatar 
                      src={activity.user_avatar} 
                      fallback={activity.user_name} 
                      size="default"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-textPrimary truncate">
                          {activity.user_name}
                        </span>
                        {activity.user_persona === 'artist' && (
                          <JBadge variant="info" size="sm">
                            <Music className="h-3 w-3 mr-1" />
                            Artist
                          </JBadge>
                        )}
                      </div>
                      <span className="text-xs text-textSecondary">
                        {moment(activity.created_date).fromNow()}
                      </span>
                    </div>
                  </div>

                  {/* Content */}
                  {activity.content && (
                    <p className="text-textPrimary mb-4 whitespace-pre-wrap">
                      {activity.content}
                    </p>
                  )}

                  {/* Media */}
                  {activity.media_url && (
                    <div className="rounded-xl overflow-hidden mb-4">
                      {activity.media_type === 'video' ? (
                        <video 
                          src={activity.media_url} 
                          controls 
                          className="w-full max-h-96"
                        />
                      ) : (
                        <img 
                          src={activity.media_url} 
                          alt="" 
                          className="w-full max-h-96 object-cover"
                        />
                      )}
                    </div>
                  )}

                  {/* Interactions (disabled for public) */}
                  <div className="flex items-center gap-6 pt-4 border-t border-borderSubtle">
                    <div className="flex items-center gap-2 text-textSecondary">
                      <Heart className="h-5 w-5" />
                      <span className="text-sm">{activity.likes_count || 0}</span>
                    </div>
                    <div className="flex items-center gap-2 text-textSecondary">
                      <MessageCircle className="h-5 w-5" />
                      <span className="text-sm">{activity.comments_count || 0}</span>
                    </div>
                    <div className="flex items-center gap-2 text-textSecondary">
                      <Share2 className="h-5 w-5" />
                    </div>
                    <div className="flex-1" />
                    <Link to={createPageUrl("Landing")}>
                      <JButton size="sm" variant="ghost">
                        <Lock className="h-3 w-3 mr-1" />
                        Login to interact
                      </JButton>
                    </Link>
                  </div>
                </JCard>
              </SlideUp>
            ))
          )}
        </div>

        {/* CTA */}
        <div className="text-center mt-16 p-8 bg-surface/50 rounded-2xl border border-borderSubtle">
          <Sparkles className="h-10 w-10 text-primary mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-textPrimary mb-3">
            Join the conversation
          </h2>
          <p className="text-textSecondary mb-6">
            Create posts, follow artists, and engage with the community.
          </p>
          <Link to={createPageUrl("Landing")}>
            <JButton glow>
              Join Jestfly
              <ArrowRight className="ml-2 h-4 w-4" />
            </JButton>
          </Link>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
};

export default PublicCommunity;