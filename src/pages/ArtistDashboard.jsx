import React, { useState, useEffect } from 'react';
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { 
  Users, Coins, Sparkles, TrendingUp, ArrowRight, Calendar,
  Gift, Store, BarChart3, Eye, Heart, MessageCircle, Layers
} from "lucide-react";
import PageShell, { SectionBlock } from "@/components/ui/PageShell";
import StatCard from "@/components/ui/StatCard";
import JCard, { JCardHeader, JCardTitle } from "@/components/ui/JCard";
import CoinBalanceCard from "@/components/economy/CoinBalanceCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import JAvatar from "@/components/ui/JAvatar";
import { SlideUp } from "@/components/ui/FadeIn";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const chartData = [
  { name: 'Mon', fans: 120, earnings: 450 },
  { name: 'Tue', fans: 145, earnings: 520 },
  { name: 'Wed', fans: 132, earnings: 480 },
  { name: 'Thu', fans: 178, earnings: 680 },
  { name: 'Fri', fans: 210, earnings: 890 },
  { name: 'Sat', fans: 245, earnings: 1200 },
  { name: 'Sun', fans: 189, earnings: 750 },
];

const ArtistDashboard = () => {
  const [user, setUser] = useState(null);

  useEffect(() => {
    const loadUser = async () => {
      try {
        const userData = await base44.auth.me();
        setUser(userData);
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
    queryFn: () => base44.entities.CommunityPost.list('-created_date', 3),
  });

  const stats = {
    totalFans: 12534,
    monthlyEarnings: 4580,
    activeAirdrops: 3,
    pendingBookings: 5
  };

  const recentActivity = [
    { type: "fan", title: "New follower: Alex M.", time: "5 min ago" },
    { type: "sale", title: "NFT sold: Cosmic Dreams", time: "1 hour ago" },
    { type: "airdrop", title: "100 claims on Fan Drop", time: "3 hours ago" },
    { type: "booking", title: "New booking request", time: "5 hours ago" },
  ];

  return (
    <PageShell
      title={`Welcome back${user?.full_name ? `, ${user.full_name.split(' ')[0]}` : ''}!`}
      subtitle="Here's how your Jestfly presence is performing"
    >
      {/* Stats Grid */}
      <SectionBlock>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <SlideUp delay={0}>
            <StatCard
              title="Total Fans"
              value={stats.totalFans.toLocaleString()}
              icon={Users}
              change="+234 this month"
              changeType="positive"
            />
          </SlideUp>
          <SlideUp delay={0.05}>
            <StatCard
              title="Monthly Earnings"
              value={`${stats.monthlyEarnings.toLocaleString()} JC`}
              icon={Coins}
              change="+18% vs last month"
              changeType="positive"
            />
          </SlideUp>
          <SlideUp delay={0.1}>
            <StatCard
              title="Active Airdrops"
              value={stats.activeAirdrops}
              icon={Gift}
            />
          </SlideUp>
          <SlideUp delay={0.15}>
            <StatCard
              title="Pending Bookings"
              value={stats.pendingBookings}
              icon={Calendar}
            />
          </SlideUp>
        </div>
      </SectionBlock>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Analytics Chart */}
          <SlideUp delay={0.1}>
            <JCard>
              <JCardHeader>
                <div className="flex items-center justify-between">
                  <JCardTitle className="flex items-center gap-2">
                    <BarChart3 className="h-5 w-5 text-primary" />
                    Fan Growth & Earnings
                  </JCardTitle>
                  <Link to={createPageUrl("ArtistFanbase")}>
                    <JButton variant="ghost" size="sm">
                      View Details <ArrowRight className="ml-1 h-4 w-4" />
                    </JButton>
                  </Link>
                </div>
              </JCardHeader>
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
            </JCard>
          </SlideUp>

          {/* Quick Actions */}
          <SectionBlock title="Quick Actions">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: "New Airdrop", icon: Gift, path: "ArtistAirdrop", color: "text-purple-400" },
                { label: "Add Product", icon: Store, path: "ArtistStore", color: "text-emerald-400" },
                { label: "Create NFT", icon: Sparkles, path: "ArtistNFT", color: "text-amber-400" },
                { label: "Open Planner", icon: Calendar, path: "ArtistPlanner", color: "text-blue-400" },
              ].map((action, idx) => (
                <SlideUp key={action.label} delay={idx * 0.05}>
                  <Link to={createPageUrl(action.path)}>
                    <JCard className="text-center py-6 cursor-pointer group">
                      <action.icon className={`h-8 w-8 mx-auto mb-2 ${action.color} group-hover:scale-110 transition-transform`} />
                      <p className="text-sm font-medium text-textPrimary">{action.label}</p>
                    </JCard>
                  </Link>
                </SlideUp>
              ))}
            </div>
          </SectionBlock>

          {/* Recent Posts Performance */}
          <SectionBlock
            title="Recent Posts"
            actions={
              <Link to={createPageUrl("ArtistCommunity")}>
                <JButton variant="ghost" size="sm">
                  View All <ArrowRight className="ml-1 h-4 w-4" />
                </JButton>
              </Link>
            }
          >
            <div className="space-y-3">
              {[
                { content: "Just dropped my new single 'Midnight Dreams'...", likes: 234, comments: 45, views: 1250 },
                { content: "Amazing vibes at last night's virtual concert!", likes: 156, comments: 28, views: 890 },
                { content: "Working on something special for you all...", likes: 312, comments: 67, views: 2100 },
              ].map((post, idx) => (
                <SlideUp key={idx} delay={idx * 0.05}>
                  <JCard hover={false} className="p-4">
                    <p className="text-sm text-textPrimary mb-3 line-clamp-1">{post.content}</p>
                    <div className="flex items-center gap-4 text-sm text-textSecondary">
                      <span className="flex items-center gap-1">
                        <Eye className="h-4 w-4" />
                        {post.views}
                      </span>
                      <span className="flex items-center gap-1">
                        <Heart className="h-4 w-4" />
                        {post.likes}
                      </span>
                      <span className="flex items-center gap-1">
                        <MessageCircle className="h-4 w-4" />
                        {post.comments}
                      </span>
                    </div>
                  </JCard>
                </SlideUp>
              ))}
            </div>
          </SectionBlock>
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
                {[
                  { name: "Alex M.", type: "Consultation", date: "Dec 20" },
                  { name: "Sarah K.", type: "Performance", date: "Dec 22" },
                  { name: "Mike J.", type: "Collab", date: "Dec 25" },
                ].map((booking, idx) => (
                  <div key={idx} className="flex items-center justify-between py-2 border-b border-borderSubtle last:border-0">
                    <div className="flex items-center gap-3">
                      <JAvatar fallback={booking.name} size="sm" />
                      <div>
                        <p className="text-sm font-medium text-textPrimary">{booking.name}</p>
                        <p className="text-xs text-textSecondary">{booking.type}</p>
                      </div>
                    </div>
                    <JBadge variant="outline" size="sm">{booking.date}</JBadge>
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

          {/* Top Fans */}
          <SlideUp delay={0.25}>
            <JCard>
              <JCardHeader>
                <JCardTitle className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-textSecondary" />
                  Top Fans
                </JCardTitle>
              </JCardHeader>
              <div className="space-y-3">
                {[
                  { name: "SuperFan_Alex", engagement: "98%", img: "photo-1472099645785-5658abf4ff4e" },
                  { name: "MusicLover_23", engagement: "95%", img: "photo-1500648767791-00dcc994a43e" },
                  { name: "JestFlyer_Pro", engagement: "92%", img: "photo-1534528741775-53994a69daeb" },
                ].map((fan, idx) => (
                  <div key={idx} className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <JAvatar 
                        src={`https://images.unsplash.com/${fan.img}?w=100&q=80`}
                        fallback={fan.name}
                        size="sm"
                      />
                      <p className="text-sm font-medium text-textPrimary">{fan.name}</p>
                    </div>
                    <JBadge variant="success" size="sm">{fan.engagement}</JBadge>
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

export default ArtistDashboard;