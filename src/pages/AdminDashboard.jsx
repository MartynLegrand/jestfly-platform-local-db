import React from 'react';
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { motion } from "framer-motion";
import { 
  Users, Activity, BarChart3, Shield, AlertTriangle, 
  TrendingUp, ArrowRight, Server, Database, Zap
} from "lucide-react";
import PageShell, { SectionBlock } from "@/components/ui/PageShell";
import StatCard from "@/components/ui/StatCard";
import JCard, { JCardHeader, JCardTitle } from "@/components/ui/JCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import { SlideUp } from "@/components/ui/FadeIn";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';

const activityData = [
  { name: '00:00', users: 120 },
  { name: '04:00', users: 80 },
  { name: '08:00', users: 250 },
  { name: '12:00', users: 420 },
  { name: '16:00', users: 380 },
  { name: '20:00', users: 520 },
  { name: '24:00', users: 350 },
];

const revenueData = [
  { name: 'Mon', revenue: 4500 },
  { name: 'Tue', revenue: 5200 },
  { name: 'Wed', revenue: 4800 },
  { name: 'Thu', revenue: 6800 },
  { name: 'Fri', revenue: 8900 },
  { name: 'Sat', revenue: 12000 },
  { name: 'Sun', revenue: 7500 },
];

const AdminDashboard = () => {
  const stats = {
    totalUsers: 15234,
    activeArtists: 523,
    activeAirdrops: 45,
    platformRevenue: 125000
  };

  const alerts = [
    { type: "warning", message: "High server load detected", time: "5 min ago" },
    { type: "info", message: "New artist verification pending", time: "1 hour ago" },
    { type: "success", message: "Database backup completed", time: "3 hours ago" },
  ];

  const recentActivity = [
    { action: "New user registered", user: "alex@example.com", time: "2 min ago" },
    { action: "NFT minted", user: "luna.star", time: "5 min ago" },
    { action: "Airdrop created", user: "dj.blaze", time: "12 min ago" },
    { action: "Booking accepted", user: "echo", time: "25 min ago" },
  ];

  return (
    <PageShell
      title="Admin Dashboard"
      subtitle="Platform overview and management"
    >
      {/* Stats */}
      <SectionBlock>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <SlideUp delay={0}>
            <StatCard
              title="Total Users"
              value={stats.totalUsers.toLocaleString()}
              icon={Users}
              change="+234 this week"
              changeType="positive"
            />
          </SlideUp>
          <SlideUp delay={0.05}>
            <StatCard
              title="Active Artists"
              value={stats.activeArtists}
              icon={Activity}
              change="+12 this month"
              changeType="positive"
            />
          </SlideUp>
          <SlideUp delay={0.1}>
            <StatCard
              title="Active Airdrops"
              value={stats.activeAirdrops}
              icon={Zap}
            />
          </SlideUp>
          <SlideUp delay={0.15}>
            <StatCard
              title="Platform Revenue"
              value={`${(stats.platformRevenue / 1000).toFixed(0)}K JC`}
              icon={TrendingUp}
              change="+18%"
              changeType="positive"
            />
          </SlideUp>
        </div>
      </SectionBlock>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Charts */}
        <div className="lg:col-span-2 space-y-6">
          <SlideUp delay={0.1}>
            <JCard>
              <JCardHeader>
                <div className="flex items-center justify-between">
                  <JCardTitle className="flex items-center gap-2">
                    <Activity className="h-5 w-5 text-primary" />
                    User Activity (24h)
                  </JCardTitle>
                </div>
              </JCardHeader>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={activityData}>
                    <defs>
                      <linearGradient id="colorUsers" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.3}/>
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
                    <Area type="monotone" dataKey="users" stroke="#4F46E5" fillOpacity={1} fill="url(#colorUsers)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </JCard>
          </SlideUp>

          <SlideUp delay={0.15}>
            <JCard>
              <JCardHeader>
                <JCardTitle className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5 text-emerald-400" />
                  Weekly Revenue
                </JCardTitle>
              </JCardHeader>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={revenueData}>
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
                    <Bar dataKey="revenue" fill="#22c55e" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </JCard>
          </SlideUp>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* System Alerts */}
          <SlideUp delay={0.1}>
            <JCard>
              <JCardHeader>
                <JCardTitle className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-amber-400" />
                  System Alerts
                </JCardTitle>
              </JCardHeader>
              <div className="space-y-3">
                {alerts.map((alert, idx) => (
                  <div key={idx} className="flex items-start gap-3 p-3 bg-surface rounded-lg">
                    <div className={`w-2 h-2 rounded-full mt-1.5 ${
                      alert.type === 'warning' ? 'bg-amber-400' :
                      alert.type === 'success' ? 'bg-emerald-400' : 'bg-blue-400'
                    }`} />
                    <div className="flex-1">
                      <p className="text-sm text-textPrimary">{alert.message}</p>
                      <p className="text-xs text-textSecondary">{alert.time}</p>
                    </div>
                  </div>
                ))}
              </div>
            </JCard>
          </SlideUp>

          {/* Recent Activity */}
          <SlideUp delay={0.15}>
            <JCard>
              <JCardHeader>
                <JCardTitle>Recent Activity</JCardTitle>
              </JCardHeader>
              <div className="space-y-3">
                {recentActivity.map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between py-2 border-b border-borderSubtle last:border-0">
                    <div>
                      <p className="text-sm text-textPrimary">{item.action}</p>
                      <p className="text-xs text-textSecondary">{item.user}</p>
                    </div>
                    <span className="text-xs text-textSecondary">{item.time}</span>
                  </div>
                ))}
              </div>
            </JCard>
          </SlideUp>

          {/* Quick Actions */}
          <SlideUp delay={0.2}>
            <JCard>
              <JCardHeader>
                <JCardTitle>Quick Actions</JCardTitle>
              </JCardHeader>
              <div className="grid grid-cols-2 gap-2">
                <Link to={createPageUrl("AdminUsers")}>
                  <JButton variant="outline" size="sm" className="w-full">
                    <Users className="h-4 w-4 mr-1" />
                    Users
                  </JButton>
                </Link>
                <Link to={createPageUrl("AdminAnalytics")}>
                  <JButton variant="outline" size="sm" className="w-full">
                    <BarChart3 className="h-4 w-4 mr-1" />
                    Analytics
                  </JButton>
                </Link>
                <Link to={createPageUrl("AdminMedia")}>
                  <JButton variant="outline" size="sm" className="w-full">
                    <Database className="h-4 w-4 mr-1" />
                    Media
                  </JButton>
                </Link>
                <Link to={createPageUrl("AdminDesignSystem")}>
                  <JButton variant="outline" size="sm" className="w-full">
                    <Shield className="h-4 w-4 mr-1" />
                    Design
                  </JButton>
                </Link>
              </div>
            </JCard>
          </SlideUp>
        </div>
      </div>
    </PageShell>
  );
};

export default AdminDashboard;