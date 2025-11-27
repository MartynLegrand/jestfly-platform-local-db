import React from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  TrendingUp, Users, Disc3, Music, ChevronRight, 
  UserPlus, Play, ExternalLink
} from "lucide-react";
import JCard from "@/components/ui/JCard";
import JAvatar from "@/components/ui/JAvatar";
import JButton from "@/components/ui/JButton";
import { cn } from "@/lib/utils";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { toast } from "sonner";

export default function TrendingSidebar({ user, following = [] }) {
  const queryClient = useQueryClient();
  const followingIds = following.map(f => f.following_id);

  // Fetch top artists
  const { data: topArtists = [] } = useQuery({
    queryKey: ['top-artists'],
    queryFn: () => base44.entities.Profile.filter({ 
      persona_type: 'artist'
    }, '-followers_count', 10),
  });

  // Fetch trending NFTs
  const { data: trendingNFTs = [] } = useQuery({
    queryKey: ['trending-nfts'],
    queryFn: () => base44.entities.NFTListing.filter({ status: 'active' }, '-created_date', 5),
  });

  // Fetch recent demos
  const { data: recentDemos = [] } = useQuery({
    queryKey: ['recent-demos'],
    queryFn: () => base44.entities.DemoSubmission.filter({ status: 'accepted' }, '-created_date', 3),
  });

  // Follow mutation
  const followMutation = useMutation({
    mutationFn: async (artist) => {
      await base44.entities.UserFollow.create({
        follower_id: user.email,
        following_id: artist.created_by,
        following_name: artist.display_name,
        following_avatar: artist.avatar_url
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['user-following']);
      queryClient.invalidateQueries(['top-artists']);
      toast.success('Seguindo');
    }
  });

  const suggestedArtists = topArtists.filter(a => 
    a.created_by !== user?.email && !followingIds.includes(a.created_by)
  ).slice(0, 4);

  return (
    <div className="space-y-5">
      {/* Quick Actions Card */}
      <div className="bg-gradient-to-br from-indigo-500/15 via-purple-500/10 to-blue-500/8 rounded-xl p-4">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 blur-[60px] rounded-full" />
        </div>
        <h3 className="font-semibold text-white text-sm mb-3 flex items-center gap-2">
          <Users className="h-4 w-4 text-indigo-400" />
          Como usar a Comunidade
        </h3>
        <div className="space-y-2 text-xs">
          <div className="flex items-start gap-2 p-2 rounded-lg bg-white/5">
            <div className="w-5 h-5 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0 mt-0.5">
              <span className="text-[10px] text-primary font-bold">1</span>
            </div>
            <p className="text-gray-300">Clique em <strong className="text-white">"Criar publicação"</strong> acima para postar</p>
          </div>
          <div className="flex items-start gap-2 p-2 rounded-lg bg-white/5">
            <div className="w-5 h-5 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0 mt-0.5">
              <span className="text-[10px] text-primary font-bold">2</span>
            </div>
            <p className="text-gray-300">Clique no <strong className="text-white"><UserPlus className="h-3 w-3 inline" /></strong> para seguir artistas</p>
          </div>
          <div className="flex items-start gap-2 p-2 rounded-lg bg-white/5">
            <div className="w-5 h-5 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0 mt-0.5">
              <span className="text-[10px] text-primary font-bold">3</span>
            </div>
            <p className="text-gray-300">Curta e comente nas publicações do feed</p>
          </div>
        </div>
      </div>

      {/* Artists to Follow */}
      {suggestedArtists.length > 0 && (
        <div className="bg-gradient-to-br from-white/[0.04] to-white/[0.02] backdrop-blur-sm rounded-xl border border-white/[0.06] p-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-textPrimary text-sm">Artistas para Seguir</h3>
            <Link 
              to={createPageUrl('Leaderboard')}
              className="text-xs text-primary hover:underline flex items-center gap-1"
            >
              Ver todos <ChevronRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="space-y-3">
            {suggestedArtists.map((artist, idx) => (
              <div key={artist.id} className="flex items-center gap-3">
                <span className="text-xs text-textSecondary w-4">{idx + 1}</span>
                <Link to={`${createPageUrl('PublicProfile')}?id=${artist.created_by}`}>
                  <JAvatar src={artist.avatar_url} fallback={artist.display_name} size="sm" />
                </Link>
                <div className="flex-1 min-w-0">
                  <Link 
                    to={`${createPageUrl('PublicProfile')}?id=${artist.created_by}`}
                    className="text-sm font-medium text-textPrimary hover:text-primary truncate block"
                  >
                    {artist.display_name}
                  </Link>
                  <p className="text-xs text-textSecondary">
                    {artist.followers_count || 0} seguidores
                  </p>
                </div>
                {user && (
                  <button
                    onClick={() => followMutation.mutate(artist)}
                    disabled={followMutation.isPending}
                    className="px-3 py-1.5 rounded-lg bg-primary/20 text-primary hover:bg-primary/30 transition-colors text-xs font-medium flex items-center gap-1"
                  >
                    <UserPlus className="h-3 w-3" />
                    Seguir
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Trending NFTs */}
      {trendingNFTs.length > 0 && (
        <div className="bg-gradient-to-br from-white/[0.04] to-white/[0.02] backdrop-blur-sm rounded-xl border border-white/[0.06] p-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-textPrimary text-sm flex items-center gap-2">
              <Disc3 className="h-4 w-4 text-purple-400" />
              NFTs em Destaque
            </h3>
            <Link 
              to={createPageUrl('NFTMarketplace')}
              className="text-xs text-primary hover:underline flex items-center gap-1"
            >
              Marketplace <ChevronRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="space-y-2">
            {trendingNFTs.slice(0, 3).map((nft) => (
              <Link 
                key={nft.id}
                to={createPageUrl('NFTMarketplace')}
                className="flex items-center gap-3 p-2 rounded-lg hover:bg-surface transition-colors"
              >
                <div className="w-10 h-10 rounded-lg bg-background overflow-hidden">
                  {nft.token_image ? (
                    <img src={nft.token_image} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Disc3 className="h-4 w-4 text-purple-400/50" />
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-textPrimary truncate">{nft.token_name}</p>
                  <p className="text-xs text-amber-400">{nft.price} JC</p>
                </div>
                <span className={cn(
                  "text-[10px] px-1.5 py-0.5 rounded uppercase",
                  nft.token_rarity === 'legendary' && "bg-amber-500/20 text-amber-400",
                  nft.token_rarity === 'epic' && "bg-purple-500/20 text-purple-400",
                  nft.token_rarity === 'rare' && "bg-blue-500/20 text-blue-400",
                  !['legendary', 'epic', 'rare'].includes(nft.token_rarity) && "bg-surface text-textSecondary"
                )}>
                  {nft.token_rarity}
                </span>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Recent Demos */}
      {recentDemos.length > 0 && (
        <div className="bg-gradient-to-br from-white/[0.04] to-white/[0.02] backdrop-blur-sm rounded-xl border border-white/[0.06] p-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-textPrimary text-sm flex items-center gap-2">
              <Music className="h-4 w-4 text-emerald-400" />
              Demos Aceitas
            </h3>
          </div>
          <div className="space-y-2">
            {recentDemos.map((demo) => (
              <div 
                key={demo.id}
                className="flex items-center gap-3 p-2 rounded-lg bg-background/30"
              >
                <button className="w-8 h-8 rounded-full bg-emerald-500/20 flex items-center justify-center flex-shrink-0">
                  <Play className="h-3 w-3 text-emerald-400 ml-0.5" />
                </button>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-textPrimary truncate">{demo.track_title}</p>
                  <p className="text-xs text-textSecondary">{demo.artist_name}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Quick Stats */}
      <div className="bg-gradient-to-br from-indigo-500/10 via-purple-500/8 to-blue-500/5 rounded-xl border border-indigo-500/20 p-4">
        <p className="text-xs uppercase tracking-wider text-primary/80 font-medium mb-3">Sua Semana</p>
        <div className="grid grid-cols-2 gap-3">
          <div className="text-center p-2 rounded-lg bg-background/30">
            <p className="text-lg font-bold text-textPrimary">0</p>
            <p className="text-[10px] text-textSecondary uppercase tracking-wide">Posts</p>
          </div>
          <div className="text-center p-2 rounded-lg bg-background/30">
            <p className="text-lg font-bold text-textPrimary">0</p>
            <p className="text-[10px] text-textSecondary uppercase tracking-wide">Likes</p>
          </div>
        </div>
      </div>
    </div>
  );
}