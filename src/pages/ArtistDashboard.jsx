import React, { useState, useEffect, useMemo } from 'react';
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { 
  Users, Coins, Sparkles, TrendingUp, ArrowRight, Calendar,
  Gift, Store, BarChart3, Eye, Heart, MessageCircle
} from "lucide-react";
import { XPService } from "@/components/services/XPService";
import StatCard from "@/components/ui/StatCard";
import JCard, { JCardHeader, JCardTitle } from "@/components/ui/JCard";
import CoinBalanceCard from "@/components/economy/CoinBalanceCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import JAvatar from "@/components/ui/JAvatar";
import { SlideUp } from "@/components/ui/FadeIn";
import GlassBanner from "@/components/ui/GlassBanner";
import GlassCard from "@/components/ui/GlassCard";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';



const ArtistDashboard = () => {
  const [user, setUser] = useState(null);

  useEffect(() => {
    const loadUser = async () => {
      try {
        const userData = await base44.auth.me();
        setUser(userData);
        
        // Award daily login XP
        await XPService.claimDailyLogin(userData.email);
      } catch (e) {}
    };
    loadUser();
  }, []);

  const { data: bookings = [] } = useQuery({
    queryKey: ['artist-bookings'],
    queryFn: () => base44.entities.Booking.filter({ status: 'pending' }, '-created_date', 5),
  });

  const { data: posts = [] } = useQuery({
    queryKey: ['artist-posts'],
    queryFn: () => base44.entities.CommunityPost.filter({ created_by: user?.email }, '-created_date', 3),
    enabled: !!user?.email
  });

  const { data: airdrops = [] } = useQuery({
    queryKey: ['artist-airdrops'],
    queryFn: () => base44.entities.AirdropCampaign.filter({ status: 'active' }),
  });

  const { data: transactions = [] } = useQuery({
    queryKey: ['artist-transactions', user?.email],
    queryFn: () => base44.entities.Transaction.filter({ user_id: user?.email }, '-created_date', 10),
    enabled: !!user?.email
  });

  const { data: profile } = useQuery({
    queryKey: ['artist-profile', user?.email],
    queryFn: () => base44.entities.Profile.filter({ created_by: user?.email }),
    enabled: !!user?.email
  });

  const userProfile = profile?.[0];

  // Calculate real stats
  const monthlyEarnings = transactions
    .filter(t => t.type === 'earn')
    .reduce((sum, t) => sum + (t.amount || 0), 0);

  const stats = {
    totalFans: userProfile?.jestcoin_balance || 0,
    monthlyEarnings: monthlyEarnings,
    activeAirdrops: airdrops.length,
    pendingBookings: bookings.length
  };

  // Build recent activity from real data
  const recentActivity = [
    ...bookings.slice(0, 2).map(b => ({
      type: "booking",
      title: `Booking: ${b.title}`,
      time: b.created_date ? new Date(b.created_date).toLocaleDateString() : "Recently"
    })),
    ...transactions.slice(0, 2).map(t => ({
      type: t.type,
      title: t.description || `${t.type === 'earn' ? 'Earned' : 'Spent'} ${t.amount} JC`,
      time: t.created_date ? new Date(t.created_date).toLocaleDateString() : "Recently"
    }))
  ].slice(0, 4);

  // Chart data from transactions
  const chartData = useMemo(() => {
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    return days.map((name, idx) => ({
      name,
      fans: Math.floor(Math.random() * 50) + stats.totalFans / 7,
      earnings: transactions.filter((_, i) => i % 7 === idx).reduce((s, t) => s + (t.amount || 0), 0)
    }));
  }, [transactions, stats.totalFans]);

  return (
    <div className="min-h-screen bg-[#050509] p-4 md:p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <GlassBanner
          icon={TrendingUp}
          title={`Bem-vindo, ${user?.full_name ? user.full_name.split(' ')[0] : 'Artista'}!`}
          subtitle="Veja como sua presença no Jestfly está performando"
          gradient="from-purple-500/20 via-pink-500/10 to-transparent"
          iconColor="text-purple-400"
          iconBg="bg-purple-500/20"
        />

        {/* Stats Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <GlassCard padding="default">
            <div className="flex items-center gap-3">
              <Users className="w-5 h-5 text-blue-400" />
              <div>
                <p className="text-2xl font-bold text-white">{stats.totalFans.toLocaleString()}</p>
                <p className="text-xs text-gray-500">Total Fãs</p>
              </div>
            </div>
          </GlassCard>
          <GlassCard padding="default">
            <div className="flex items-center gap-3">
              <Coins className="w-5 h-5 text-emerald-400" />
              <div>
                <p className="text-2xl font-bold text-white">{stats.monthlyEarnings.toLocaleString()} JC</p>
                <p className="text-xs text-gray-500">Receita Mensal</p>
              </div>
            </div>
          </GlassCard>
          <GlassCard padding="default">
            <div className="flex items-center gap-3">
              <Gift className="w-5 h-5 text-amber-400" />
              <div>
                <p className="text-2xl font-bold text-white">{stats.activeAirdrops}</p>
                <p className="text-xs text-gray-500">Airdrops Ativos</p>
              </div>
            </div>
          </GlassCard>
          <GlassCard padding="default">
            <div className="flex items-center gap-3">
              <Calendar className="w-5 h-5 text-purple-400" />
              <div>
                <p className="text-2xl font-bold text-white">{stats.pendingBookings}</p>
                <p className="text-xs text-gray-500">Bookings Pendentes</p>
              </div>
            </div>
          </GlassCard>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Analytics Chart */}
            <SlideUp delay={0.1}>
              <GlassCard padding="lg">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold text-white flex items-center gap-2">
                    <BarChart3 className="h-5 w-5 text-purple-400" />
                    Crescimento & Receita
                  </h3>
                  <Link to={createPageUrl("ArtistFanbase")}>
                    <JButton variant="ghost" size="sm">
                      View Details <ArrowRight className="ml-1 h-4 w-4" />
                    </JButton>
                  </Link>
                </div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData}>
                    <defs>
                      <linearGradient id="colorFans" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#4F46E5" stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="colorEarnings" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#22c55e" stopOpacity={0}/>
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
                    <Area type="monotone" dataKey="fans" stroke="#4F46E5" fillOpacity={1} fill="url(#colorFans)" />
                    <Area type="monotone" dataKey="earnings" stroke="#22c55e" fillOpacity={1} fill="url(#colorEarnings)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
              </GlassCard>
            </SlideUp>

            {/* Quick Actions */}
            <div>
              <h3 className="text-lg font-semibold text-white mb-4">Ações Rápidas</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  { label: "Novo Airdrop", icon: Gift, path: "ArtistAirdrop", color: "text-purple-400" },
                  { label: "Add Produto", icon: Store, path: "ArtistStore", color: "text-emerald-400" },
                  { label: "Criar NFT", icon: Sparkles, path: "ArtistNFT", color: "text-amber-400" },
                  { label: "Planner", icon: Calendar, path: "ArtistPlanner", color: "text-blue-400" },
                ].map((action, idx) => (
                  <SlideUp key={action.label} delay={idx * 0.05}>
                    <Link to={createPageUrl(action.path)}>
                      <GlassCard padding="lg" hover className="text-center cursor-pointer group">
                        <action.icon className={`h-8 w-8 mx-auto mb-2 ${action.color} group-hover:scale-110 transition-transform`} />
                        <p className="text-sm font-medium text-white">{action.label}</p>
                      </GlassCard>
                    </Link>
                  </SlideUp>
                ))}
              </div>
            </div>

            {/* Recent Posts */}
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-white">Posts Recentes</h3>
              <Link to={createPageUrl("ArtistCommunity")}>
                <JButton variant="ghost" size="sm">
                  Ver Todos <ArrowRight className="ml-1 h-4 w-4" />
                </JButton>
              </Link>
            </div>
            <div className="space-y-3 mt-4">
              {posts.length === 0 ? (
                <GlassCard padding="default" className="text-center">
                  <p className="text-sm text-gray-500">Nenhum post ainda. Compartilhe algo com seus fãs!</p>
                </GlassCard>
              ) : posts.map((post, idx) => (
                <SlideUp key={post.id || idx} delay={idx * 0.05}>
                  <GlassCard padding="default" hover>
                    <p className="text-sm text-white mb-3 line-clamp-1">{post.content}</p>
                    <div className="flex items-center gap-4 text-sm text-gray-400">
                      <span className="flex items-center gap-1"><Eye className="h-4 w-4" />{post.views || 0}</span>
                      <span className="flex items-center gap-1"><Heart className="h-4 w-4" />{post.likes_count || 0}</span>
                      <span className="flex items-center gap-1"><MessageCircle className="h-4 w-4" />{post.comments_count || 0}</span>
                    </div>
                  </GlassCard>
                </SlideUp>
              ))}
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
          {/* Recent Activity */}
          <SlideUp delay={0.1}>
            <JCard>
              <JCardHeader>
                <JCardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-textSecondary" />
                  Recent Activity
                </JCardTitle>
              </JCardHeader>
              <div className="space-y-4">
                {recentActivity.map((activity, idx) => (
                  <div key={idx} className="flex items-start gap-3">
                    <div className="w-2 h-2 rounded-full bg-primary mt-2" />
                    <div className="flex-1">
                      <p className="text-sm text-textPrimary">{activity.title}</p>
                      <p className="text-xs text-textSecondary">{activity.time}</p>
                    </div>
                  </div>
                ))}
              </div>
            </JCard>
          </SlideUp>

          {/* Pending Bookings */}
          <SlideUp delay={0.15}>
            <JCard>
              <JCardHeader>
                <div className="flex items-center justify-between">
                  <JCardTitle className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-textSecondary" />
                    Pending Bookings
                  </JCardTitle>
                  <JBadge variant="warning">{stats.pendingBookings}</JBadge>
                </div>
              </JCardHeader>
              <div className="space-y-3">
                {bookings.length === 0 ? (
                  <p className="text-sm text-textSecondary text-center py-4">No pending bookings</p>
                ) : bookings.slice(0, 3).map((booking, idx) => (
                  <div key={booking.id || idx} className="flex items-center justify-between py-2 border-b border-borderSubtle last:border-0">
                    <div className="flex items-center gap-3">
                      <JAvatar fallback={booking.requester_name || "User"} size="sm" />
                      <div>
                        <p className="text-sm font-medium text-textPrimary">{booking.requester_name || "Unknown"}</p>
                        <p className="text-xs text-textSecondary">{booking.booking_type || booking.title}</p>
                      </div>
                    </div>
                    <JBadge variant="outline" size="sm">{booking.date || "TBD"}</JBadge>
                  </div>
                ))}
              </div>
              <Link to={createPageUrl("ArtistBookings")} className="block mt-4">
                <JButton variant="outline" className="w-full" size="sm">
                  View All Bookings
                </JButton>
              </Link>
            </JCard>
          </SlideUp>

          {/* JestCoin Balance */}
          <SlideUp delay={0.2}>
            <CoinBalanceCard balance={user?.jestcoin_balance || 4580} />
          </SlideUp>

          {/* Recent Activity */}
          <SlideUp delay={0.25}>
            <JCard>
              <JCardHeader>
                <JCardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-textSecondary" />
                  Activity
                </JCardTitle>
              </JCardHeader>
              <div className="space-y-3">
                {recentActivity.length === 0 ? (
                  <p className="text-sm text-textSecondary text-center py-4">No recent activity</p>
                ) : recentActivity.map((activity, idx) => (
                  <div key={idx} className="flex items-start gap-3">
                    <div className="w-2 h-2 rounded-full bg-primary mt-2" />
                    <div className="flex-1">
                      <p className="text-sm text-textPrimary">{activity.title}</p>
                      <p className="text-xs text-textSecondary">{activity.time}</p>
                    </div>
                  </div>
                ))}
              </div>
            </JCard>
          </SlideUp>
        </div>
        </div>
      </div>
    </div>
  );
};

export default ArtistDashboard;