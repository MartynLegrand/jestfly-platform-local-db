import React from 'react';
import { cn } from "@/lib/utils";
import { 
  Inbox, Search, FileX, Users, Gift, ShoppingBag, 
  Calendar, Sparkles, MessageSquare, Image, Music
} from "lucide-react";
import JButton from "@/components/ui/JButton";

/**
 * Consistent empty states across the app
 */

const iconMap = {
  default: Inbox,
  search: Search,
  file: FileX,
  users: Users,
  gift: Gift,
  store: ShoppingBag,
  calendar: Calendar,
  nft: Sparkles,
  community: MessageSquare,
  media: Image,
  music: Music,
};

const EmptyState = ({ 
  icon = "default",
  title = "No data yet",
  message = "There's nothing here at the moment.",
  action = null,
  actionLabel = "Get Started",
  onAction = null,
  compact = false,
  className
}) => {
  const Icon = typeof icon === 'string' ? (iconMap[icon] || Inbox) : icon;

  if (compact) {
    return (
      <div className={cn("text-center py-8", className)}>
        <Icon className="h-8 w-8 text-textSecondary mx-auto mb-2" />
        <p className="text-sm text-textSecondary">{message}</p>
        {(action || onAction) && (
          <JButton 
            variant="outline" 
            size="sm" 
            className="mt-3"
            onClick={onAction}
          >
            {actionLabel}
          </JButton>
        )}
      </div>
    );
  }

  return (
    <div className={cn("text-center py-12 px-6", className)}>
      <div className="w-16 h-16 rounded-full bg-surface flex items-center justify-center mx-auto mb-4">
        <Icon className="h-8 w-8 text-textSecondary" />
      </div>
      <h3 className="text-lg font-semibold text-textPrimary mb-1">{title}</h3>
      <p className="text-sm text-textSecondary max-w-sm mx-auto mb-6">{message}</p>
      {(action || onAction) && (
        <JButton onClick={onAction}>
          {actionLabel}
        </JButton>
      )}
    </div>
  );
};

// Pre-configured empty states
export const NoAirdrops = ({ onAction }) => (
  <EmptyState
    icon="gift"
    title="No Airdrops"
    message="There are no active airdrops at the moment. Check back later!"
    actionLabel="Explore Store"
    onAction={onAction}
  />
);

export const NoNFTs = ({ onAction }) => (
  <EmptyState
    icon="nft"
    title="No NFTs Yet"
    message="You don't own any JestTokens yet. Start collecting!"
    actionLabel="Browse NFTs"
    onAction={onAction}
  />
);

export const NoBookings = ({ onAction }) => (
  <EmptyState
    icon="calendar"
    title="No Bookings"
    message="You haven't received any booking requests yet."
    actionLabel="Set Availability"
    onAction={onAction}
  />
);

export const NoPosts = ({ onAction }) => (
  <EmptyState
    icon="community"
    title="No Posts Yet"
    message="Be the first to share something with the community!"
    actionLabel="Create Post"
    onAction={onAction}
  />
);

export const NoResults = ({ query }) => (
  <EmptyState
    icon="search"
    title="No Results"
    message={`No results found for "${query}". Try a different search term.`}
    compact
  />
);

export const NoTransactions = () => (
  <EmptyState
    icon="default"
    title="No Transactions"
    message="Your transaction history will appear here."
    compact
  />
);

export default EmptyState;