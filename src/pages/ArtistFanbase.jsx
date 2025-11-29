import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Users, TrendingUp, UserPlus, Heart, MessageCircle,
  Mail, Gift, Zap, Search, Filter, BarChart2, Crown,
  Sparkles, Target, Calendar, Star
} from "lucide-react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

import PageShell from "@/components/ui/PageShell";
import GlassCard from "@/components/ui/GlassCard";
import GlassBanner from "@/components/ui/GlassBanner";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import JAvatar from "@/components/ui/JAvatar";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const SEGMENT_FILTERS = [
  { value: 'all', label: 'Todos' },
  { value: 'top_fans', label: 'Top Fãs' },
  { value: 'nft_holders', label: 'NFT Holders' },
  { value: 'recent', label: 'Novos' },
  { value: 'vip', label: 'VIP' },
];

export default function ArtistFanbase() {
  const [user, setUser] = useState(null);
  const [search, setSearch] = useState('');
  const [segment, setSegment] = useState('all');

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  // Buscar seguidores
  const { data: followers = [], isLoading } = useQuery({
    queryKey: ['artist-followers', user?.email],
    queryFn: async () => {
      const follows = await base44.entities.UserFollow.filter({ following_id: user.email });
      
      // Enriquecer com dados do perfil
      const followerIds = follows.map(f => f.follower_id);
      const profiles = await base44.entities.Profile.list();
      const wallets = await base44.entities.Wallet.list();
      
      return follows.map(f => {
        const profile = profiles.find(p => p.created_by === f.follower_id);
        const wallet = wallets.find(w => w.user_id === f.follower_id);
        return {
          ...f,
          profile,
          wallet,
          nfts_owned: wallet?.nfts_owned?.length || 0,
        };
      });
    },
    enabled: !!user?.email,
  });

  // Estatísticas
  const stats = {
    total: followers.length,
    growth: followers.filter(f => 
      new Date(f.created_date) > new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
    ).length,
    nftHolders: followers.filter(f => f.nfts_owned > 0).length,
    vip: followers.filter(f => f.close_friend).length,
  };

  // Filtrar seguidores
  const filteredFollowers = followers.filter(f => {
    // Search
    if (search) {
      const q = search.toLowerCase();
      const name = f.profile?.display_name?.toLowerCase() || '';
      const email = f.follower_id?.toLowerCase() || '';
      if (!name.includes(q) && !email.includes(q)) return false;
    }

    // Segment
    if (segment === 'top_fans') {
      return (f.wallet?.total_spent || 0) > 100;
    }
    if (segment === 'nft_holders') {
      return f.nfts_owned > 0;
    }
    if (segment === 'recent') {
      return new Date(f.created_date) > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    }
    if (segment === 'vip') {
      return f.close_friend;
    }

    return true;
  });

  // Top fans by spending
  const topFans = [...followers]
    .sort((a, b) => (b.wallet?.total_spent || 0) - (a.wallet?.total_spent || 0))
    .slice(0, 5);

  return (
    <PageShell
      title="Fanbase"
      subtitle="Gerencie e conecte-se com seus seguidores"
    >
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Main */}
        <div className="lg:col-span-2 space-y-6">
          {/* Banner */}
          <GlassBanner
            icon={Users}
            title="Sua Fanbase"
            subtitle={`${followers.length} seguidores`}
            gradient="from-blue-500/20 via-purple-500/10 to-transparent"
            iconColor="text-blue-400"
            iconBg="bg-blue-500/20"
          />

          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <GlassCard className="text-center">
              <Users className="w-8 h-8 text-blue-400 mx-auto mb-2" />
              <p className="text-2xl font-bold text-textPrimary">{stats.total}</p>
              <p className="text-xs text-textSecondary">Seguidores</p>
            </GlassCard>
            <GlassCard className="text-center">
              <TrendingUp className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
              <p className="text-2xl font-bold text-textPrimary">+{stats.growth}</p>
              <p className="text-xs text-textSecondary">Últimos 30d</p>
            </GlassCard>
            <GlassCard className="text-center">
              <Sparkles className="w-8 h-8 text-purple-400 mx-auto mb-2" />
              <p className="text-2xl font-bold text-textPrimary">{stats.nftHolders}</p>
              <p className="text-xs text-textSecondary">NFT Holders</p>
            </GlassCard>
            <GlassCard className="text-center">
              <Crown className="w-8 h-8 text-amber-400 mx-auto mb-2" />
              <p className="text-2xl font-bold text-textPrimary">{stats.vip}</p>
              <p className="text-xs text-textSecondary">VIP</p>
            </GlassCard>
          </div>

          {/* Filters */}
          <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-textSecondary" />
              <Input
                placeholder="Buscar seguidores..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={segment} onValueChange={setSegment}>
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SEGMENT_FILTERS.map(s => (
                  <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Followers List */}
          {isLoading ? (
            <div className="space-y-3">
              {[1,2,3].map(i => (
                <div key={i} className="h-20 bg-surface animate-pulse rounded-xl" />
              ))}
            </div>
          ) : filteredFollowers.length === 0 ? (
            <GlassCard className="text-center py-12">
              <Users className="w-12 h-12 text-gray-600 mx-auto mb-4" />
              <p className="text-textSecondary">Nenhum seguidor encontrado</p>
            </GlassCard>
          ) : (
            <div className="space-y-2">
              {filteredFollowers.map((follower, idx) => (
                <FollowerCard key={follower.id} follower={follower} index={idx} />
              ))}
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Top Fans */}
          <GlassCard>
            <h3 className="font-semibold text-textPrimary mb-4 flex items-center gap-2">
              <Flame className="w-5 h-5 text-orange-400" />
              Top Fãs
            </h3>
            <div className="space-y-3">
              {topFans.map((fan, idx) => (
                <div key={fan.follower_id} className="flex items-center gap-3">
                  <span className={cn(
                    "w-6 text-center font-bold text-sm",
                    idx === 0 && "text-amber-400",
                    idx === 1 && "text-gray-400",
                    idx === 2 && "text-amber-600",
                    idx > 2 && "text-textSecondary"
                  )}>
                    {idx + 1}
                  </span>
                  <JAvatar
                    src={fan.profile?.avatar_url}
                    fallback={fan.profile?.display_name}
                    size="sm"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-textPrimary truncate">
                      {fan.profile?.display_name || fan.follower_name}
                    </p>
                  </div>
                  <span className="text-xs text-amber-400">
                    {fan.wallet?.total_spent || 0} JC
                  </span>
                </div>
              ))}
            </div>
          </GlassCard>

          {/* Quick Actions */}
          <GlassCard>
            <h3 className="font-semibold text-textPrimary mb-4">Ações Rápidas</h3>
            <div className="space-y-2">
              <JButton variant="secondary" size="sm" className="w-full justify-start">
                <Mail className="w-4 h-4 mr-2" />
                Enviar Newsletter
              </JButton>
              <JButton variant="secondary" size="sm" className="w-full justify-start">
                <Gift className="w-4 h-4 mr-2" />
                Criar Airdrop
              </JButton>
              <JButton variant="secondary" size="sm" className="w-full justify-start">
                <Calendar className="w-4 h-4 mr-2" />
                Agendar Live
              </JButton>
            </div>
          </GlassCard>
        </div>
      </div>
    </PageShell>
  );
}

function FollowerCard({ follower, index }) {
  const profile = follower.profile;
  const wallet = follower.wallet;

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.02 }}
    >
      <GlassCard padding="sm" hover>
        <div className="flex items-center gap-3">
          <JAvatar
            src={profile?.avatar_url}
            fallback={profile?.display_name}
          />
          <div className="flex-1 min-w-0">
            <p className="font-medium text-textPrimary truncate">
              {profile?.display_name || follower.follower_name}
            </p>
            <div className="flex items-center gap-2 text-xs text-textSecondary">
              <span>Seguindo desde {new Date(follower.created_date).toLocaleDateString('pt-BR')}</span>
            </div>
          </div>
          <div className="text-right shrink-0">
            <div className="flex items-center gap-3 text-xs">
              {follower.nfts_owned > 0 && (
                <JBadge variant="info" size="sm">
                  <Sparkles className="w-3 h-3 mr-1" />
                  {follower.nfts_owned}
                </JBadge>
              )}
              {follower.close_friend && (
                <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
              )}
            </div>
          </div>
        </div>
      </GlassCard>
    </motion.div>
  );
}