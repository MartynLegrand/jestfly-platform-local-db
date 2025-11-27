import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { 
  Users, TrendingUp, TrendingDown, Filter, Search,
  Star, Heart, MessageCircle, MoreHorizontal, Loader2
} from "lucide-react";
import StatCard from "@/components/ui/StatCard";
import JCard, { JCardHeader, JCardTitle } from "@/components/ui/JCard";
import JButton from "@/components/ui/JButton";
import JInput from "@/components/ui/JInput";
import JBadge from "@/components/ui/JBadge";
import JAvatar from "@/components/ui/JAvatar";
import GlassBanner from "@/components/ui/GlassBanner";
import GlassCard from "@/components/ui/GlassCard";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SlideUp } from "@/components/ui/FadeIn";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import moment from 'moment';

const tierColors = {
  gold: "text-amber-400",
  silver: "text-gray-400",
  bronze: "text-orange-400"
};

const ArtistFanbase = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [filter, setFilter] = useState("all");

  // Fetch real fan data (profiles that are fans)
  const { data: profiles = [], isLoading: loadingProfiles } = useQuery({
    queryKey: ['artist-fanbase-profiles'],
    queryFn: () => base44.entities.Profile.filter({ persona_type: 'fan' }, '-created_date', 200),
  });

  // Fetch transactions to calculate spending
  const { data: transactions = [], isLoading: loadingTx } = useQuery({
    queryKey: ['artist-fanbase-transactions'],
    queryFn: () => base44.entities.Transaction.list('-created_date', 500),
  });

  // Fetch tokens to count NFT ownership
  const { data: tokens = [], isLoading: loadingTokens } = useQuery({
    queryKey: ['artist-fanbase-tokens'],
    queryFn: () => base44.entities.JestToken.list('-created_date', 200),
  });

  const isLoading = loadingProfiles || loadingTx;

  // Calculate fan metrics
  const fansWithMetrics = profiles.map(profile => {
    const userTx = transactions.filter(t => t.user_id === profile.id);
    const spent = userTx.filter(t => t.type === 'spend').reduce((sum, t) => sum + (t.amount || 0), 0);
    const nfts = tokens.filter(t => t.owner_id === profile.id).length;
    const engagement = Math.min(100, Math.floor(50 + spent / 20 + nfts * 10));
    
    let tier = 'bronze';
    if (spent > 1000 || nfts >= 5) tier = 'gold';
    else if (spent > 500 || nfts >= 2) tier = 'silver';

    return {
      id: profile.id,
      name: profile.display_name || 'Anonymous Fan',
      username: `@${(profile.display_name || 'user').toLowerCase().replace(/\s+/g, '')}`,
      joined: moment(profile.created_date).fromNow(),
      engagement,
      nfts,
      spent,
      avatar: profile.avatar_url,
      tier
    };
  }).sort((a, b) => b.spent - a.spent);

  // Growth data from profiles by month
  const growthData = (() => {
    const months = {};
    profiles.forEach(p => {
      const month = moment(p.created_date).format('MMM');
      months[month] = (months[month] || 0) + 1;
    });
    let cumulative = 0;
    return ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'].map(m => {
      cumulative += months[m] || Math.floor(profiles.length / 6);
      return { name: m, fans: cumulative };
    });
  })();

  // Stats
  const totalFans = fansWithMetrics.length;
  const goldMembers = fansWithMetrics.filter(f => f.tier === 'gold').length;
  const avgNfts = totalFans > 0 ? (fansWithMetrics.reduce((sum, f) => sum + f.nfts, 0) / totalFans).toFixed(1) : '0';
  const avgEngagement = totalFans > 0 ? Math.floor(fansWithMetrics.reduce((sum, f) => sum + f.engagement, 0) / totalFans) : 0;

  const filteredFans = fansWithMetrics.filter(fan => {
    const matchesSearch = fan.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      fan.username.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesTier = filter === 'all' || fan.tier === filter;
    return matchesSearch && matchesTier;
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#050509] flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-purple-500" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050509] p-4 md:p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <GlassBanner
          icon={Users}
          title="Fanbase"
          subtitle="Gerencie e engaje com sua comunidade"
          gradient="from-blue-500/20 via-purple-500/10 to-transparent"
          iconColor="text-blue-400"
          iconBg="bg-blue-500/20"
        />
        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <GlassCard padding="default">
            <div className="flex items-center gap-3">
              <Users className="w-5 h-5 text-blue-400" />
              <div>
                <p className="text-2xl font-bold text-white">{totalFans.toLocaleString()}</p>
                <p className="text-xs text-gray-500">Total Fãs</p>
              </div>
            </div>
          </GlassCard>
          <GlassCard padding="default">
            <div className="flex items-center gap-3">
              <Heart className="w-5 h-5 text-pink-400" />
              <div>
                <p className="text-2xl font-bold text-white">{avgEngagement}%</p>
                <p className="text-xs text-gray-500">Engajamento</p>
              </div>
            </div>
          </GlassCard>
          <GlassCard padding="default">
            <div className="flex items-center gap-3">
              <Star className="w-5 h-5 text-amber-400" />
              <div>
                <p className="text-2xl font-bold text-white">{goldMembers}</p>
                <p className="text-xs text-gray-500">Membros Gold</p>
              </div>
            </div>
          </GlassCard>
          <GlassCard padding="default">
            <div className="flex items-center gap-3">
              <TrendingUp className="w-5 h-5 text-purple-400" />
              <div>
                <p className="text-2xl font-bold text-white">{avgNfts}</p>
                <p className="text-xs text-gray-500">NFTs/Fã</p>
              </div>
            </div>
          </GlassCard>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Growth Chart */}
            <SlideUp delay={0.1}>
              <GlassCard padding="lg">
                  <h3 className="font-semibold text-white mb-4">Crescimento de Fãs</h3>
                <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={growthData}>
                    <defs>
                      <linearGradient id="colorFansGrowth" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.4}/>
                        <stop offset="95%" stopColor="#4F46E5" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                    <XAxis dataKey="name" stroke="#A0A0AA" fontSize={12} />
                    <YAxis stroke="#A0A0AA" fontSize={12} />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: '#101018', 
                        border: '1px solid rgba(255,255,255,0.1)',
                        borderRadius: '8px'
                      }}
                    />
                    <Area type="monotone" dataKey="fans" stroke="#4F46E5" strokeWidth={2} fillOpacity={1} fill="url(#colorFansGrowth)" />
                  </AreaChart>
                </ResponsiveContainer>
                </div>
              </GlassCard>
            </SlideUp>

            {/* Fan List */}
            <div className="flex flex-col md:flex-row gap-4 mb-6">
              <div className="flex-1">
                <JInput
                  placeholder="Search fans..."
                  icon={Search}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <Tabs value={filter} onValueChange={setFilter}>
                <TabsList className="bg-surface border border-borderSubtle">
                  <TabsTrigger value="all" className="data-[state=active]:bg-primary data-[state=active]:text-white">
                    All
                  </TabsTrigger>
                  <TabsTrigger value="gold" className="data-[state=active]:bg-primary data-[state=active]:text-white">
                    Gold
                  </TabsTrigger>
                  <TabsTrigger value="silver" className="data-[state=active]:bg-primary data-[state=active]:text-white">
                    Silver
                  </TabsTrigger>
                </TabsList>
              </Tabs>
            </div>

            <div className="space-y-3 mt-4">
              {filteredFans.slice(0, 20).map((fan, idx) => (
                <SlideUp key={fan.id} delay={idx * 0.03}>
                  <GlassCard padding="default" hover>
                    <div className="flex items-center gap-4">
                      <JAvatar
                        src={fan.avatar}
                        fallback={fan.name}
                        size="default"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-semibold text-white">{fan.name}</p>
                          <Star className={`h-4 w-4 fill-current ${tierColors[fan.tier]}`} />
                        </div>
                        <p className="text-sm text-gray-400">{fan.username}</p>
                      </div>
                      <div className="hidden md:flex items-center gap-6 text-sm">
                        <div className="text-center">
                          <p className="font-semibold text-white">{fan.engagement}%</p>
                          <p className="text-xs text-gray-500">Engajamento</p>
                        </div>
                        <div className="text-center">
                          <p className="font-semibold text-white">{fan.nfts}</p>
                          <p className="text-xs text-gray-500">NFTs</p>
                        </div>
                        <div className="text-center">
                          <p className="font-semibold text-emerald-400">{fan.spent} JC</p>
                          <p className="text-xs text-gray-500">Gasto</p>
                        </div>
                      </div>
                      <JButton variant="ghost" size="sm">
                        <MoreHorizontal className="h-4 w-4" />
                      </JButton>
                    </div>
                  </GlassCard>
                </SlideUp>
              ))}
            </div>
          </div>

          {/* Sidebar */}
        <div className="space-y-6">
              {/* Tier Breakdown */}
              <SlideUp delay={0.1}>
                <GlassCard padding="lg">
                  <h4 className="font-semibold text-white mb-4">Divisão por Tier</h4>
                  <div className="space-y-4">
                    {[
                      { tier: "Gold", count: fansWithMetrics.filter(f => f.tier === 'gold').length, percent: totalFans > 0 ? Math.round(fansWithMetrics.filter(f => f.tier === 'gold').length / totalFans * 100) : 0, color: "bg-amber-400" },
                      { tier: "Silver", count: fansWithMetrics.filter(f => f.tier === 'silver').length, percent: totalFans > 0 ? Math.round(fansWithMetrics.filter(f => f.tier === 'silver').length / totalFans * 100) : 0, color: "bg-gray-400" },
                      { tier: "Bronze", count: fansWithMetrics.filter(f => f.tier === 'bronze').length, percent: totalFans > 0 ? Math.round(fansWithMetrics.filter(f => f.tier === 'bronze').length / totalFans * 100) : 0, color: "bg-orange-400" },
                    ].map((item) => (
                      <div key={item.tier}>
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-sm text-white">{item.tier}</span>
                          <span className="text-sm text-gray-400">{item.count.toLocaleString()}</span>
                        </div>
                        <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden">
                          <div className={`h-full ${item.color} rounded-full`} style={{ width: `${item.percent}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </GlassCard>
              </SlideUp>

              {/* Top Engaged */}
              <SlideUp delay={0.15}>
                <GlassCard padding="lg">
                  <h4 className="font-semibold text-white mb-4 flex items-center gap-2">
                    <Heart className="h-4 w-4 text-pink-400" />
                    Mais Engajados
                  </h4>
                  <div className="space-y-3">
                    {fansWithMetrics.sort((a, b) => b.engagement - a.engagement).slice(0, 5).map((fan, idx) => (
                      <div key={fan.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-white/5 transition-colors">
                        <span className="text-sm text-gray-500 w-4">{idx + 1}</span>
                        <JAvatar src={fan.avatar} fallback={fan.name} size="sm" />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-white truncate">{fan.name}</p>
                        </div>
                        <JBadge variant="success" size="sm">{fan.engagement}%</JBadge>
                      </div>
                    ))}
                  </div>
                </GlassCard>
              </SlideUp>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ArtistFanbase;