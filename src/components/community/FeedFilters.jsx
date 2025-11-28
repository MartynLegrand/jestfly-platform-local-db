import React from 'react';
import { motion } from 'framer-motion';
import { 
  Flame, Clock, Users, Star, MessageCircle, 
  Megaphone, HelpCircle, Sparkles, Lightbulb
} from 'lucide-react';
import { cn } from '@/lib/utils';

const FEED_TABS = [
  { id: 'all', label: 'Para Você', icon: Flame },
  { id: 'following', label: 'Seguindo', icon: Users },
  { id: 'trending', label: 'Em Alta', icon: Star },
];

const POST_TYPE_FILTERS = [
  { id: 'all', label: 'Todos', icon: MessageCircle },
  { id: 'announcement', label: 'Anúncios', icon: Megaphone },
  { id: 'question', label: 'Perguntas', icon: HelpCircle },
  { id: 'showcase', label: 'Showcase', icon: Sparkles },
  { id: 'feedback', label: 'Feedback', icon: Lightbulb },
];

export default function FeedFilters({ 
  feedType, 
  onFeedTypeChange,
  postType,
  onPostTypeChange,
  className 
}) {
  return (
    <div className={cn("space-y-3", className)}>
      {/* Feed Type Tabs */}
      <div className="flex gap-1 p-1 rounded-xl bg-white/[0.03] border border-white/5">
        {FEED_TABS.map(tab => {
          const Icon = tab.icon;
          const isActive = feedType === tab.id;
          
          return (
            <button
              key={tab.id}
              onClick={() => onFeedTypeChange(tab.id)}
              className={cn(
                "relative flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-sm font-medium transition-colors",
                isActive ? "text-white" : "text-gray-500 hover:text-gray-300"
              )}
            >
              {isActive && (
                <motion.div
                  layoutId="feedTab"
                  className="absolute inset-0 bg-purple-500/20 rounded-lg"
                  transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                />
              )}
              <Icon className="h-4 w-4 relative z-10" />
              <span className="relative z-10 hidden sm:inline">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Post Type Filter */}
      <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
        {POST_TYPE_FILTERS.map(filter => {
          const Icon = filter.icon;
          const isActive = postType === filter.id;
          
          return (
            <button
              key={filter.id}
              onClick={() => onPostTypeChange(filter.id)}
              className={cn(
                "flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all",
                isActive 
                  ? "bg-purple-500 text-white" 
                  : "bg-white/5 text-gray-400 hover:bg-white/10 hover:text-white"
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              {filter.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}