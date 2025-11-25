import React from 'react';
import { 
  Users, TrendingUp, Activity, DollarSign, 
  ArrowUp, ArrowDown, Eye, ShoppingCart, Coins
} from "lucide-react";
import PageShell, { SectionBlock } from "@/components/ui/PageShell";
import StatCard from "@/components/ui/StatCard";
import JCard, { JCardHeader, JCardTitle } from "@/components/ui/JCard";
import JBadge from "@/components/ui/JBadge";
import { SlideUp } from "@/components/ui/FadeIn";
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, PieChart, Pie, Cell, LineChart, Line
} from 'recharts';

const userGrowthData = [
  { month: 'Jul', users: 5200 },
  { month: 'Aug', users: 6800 },
  { month: 'Sep', users: 8500 },
  { month: 'Oct', users: 10200 },
  { month: 'Nov', users: 12800 },
  { month: 'Dec', users: 15234 },
];

const revenueData = [
  { month: 'Jul', revenue: 45000 },
  { month: 'Aug', revenue: 52000 },
  { month: 'Sep', revenue: 68000 },
  { month: 'Oct', revenue: 85000 },
  { month: 'Nov', revenue: 102000 },
  { month: 'Dec', revenue: 125000 },
];

const engagementData = [
  { name: 'Community', value: 35 },
  { name: 'Store', value: 25 },
  { name: 'Airdrops', value: 20 },
  { name: 'Bookings', value: 12 },
  { name: 'NFTs', value: 8 },
];

const dailyActive = [
  { day: 'Mon', active: 2100 },
  { day: 'Tue', active: 2400 },
  { day: 'Wed', active: 2200 },
  { day: 'Thu', active: 2800 },
  { day: 'Fri', active: 3200 },
  { day: 'Sat', active: 4100 },
  { day: 'Sun', active: 3500 },
];

const COLORS = ['#4F46E5', '#22c55e', '#eab308', '#ef4444', '#8b5cf6'];

const jestcoinData = [
  { month: 'Jul', minted: 450000, spent: 320000, earned: 280000 },
  { month: 'Aug', minted: 520000, spent: 380000, earned: 350000 },
  { month: 'Sep', minted: 680000, spent: 450000, earned: 420000 },
  { month: 'Oct', minted: 850000, spent: 580000, earned: 520000 },
  { month: 'Nov', minted: 920000, spent: 650000, earned: 610000 },
  { month: 'Dec', minted: 1100000, spent: 780000, earned: 720000 },
];

const AdminAnalytics = () => {
  const metrics = [
    { label: "Total Users", value: "15,234", change: "+12.5%", positive: true, icon: Users },
    { label: "JestCoin Volume", value: "4.5M JC", change: "+22.4%", positive: true, icon: Coins },
    { label: "Daily Active", value: "2,847", change: "+5.3%", positive: true, icon: Activity },
    { label: "Conversion Rate", value: "3.2%", change: "-0.4%", positive: false, icon: TrendingUp },
  ];

  return (
    <PageShell
      title="Analytics"
      subtitle="Platform performance metrics"
    >
      {/* Key Metrics */}
      <SectionBlock>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {metrics.map((metric, idx) => (
            <SlideUp key={metric.label} delay={idx * 0.05}>
              <StatCard
                title={metric.label}
                value={metric.value}
                icon={metric.icon}
                change={metric.change}
                changeType={metric.positive ? "positive" : "negative"}
              />
            </SlideUp>
          ))}
        </div>
      </SectionBlock>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* User Growth */}
        <SlideUp delay={0.1}>
          <JCard>
            <JCardHeader>
              <JCardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5 text-primary" />
                User Growth
              </JCardTitle>
            </JCardHeader>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={userGrowthData}>
                  <defs>
                    <linearGradient id="colorGrowth" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#4F46E5" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="month" stroke="#A0A0AA" fontSize={12} />
                  <YAxis stroke="#A0A0AA" fontSize={12} />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: '#101018', 
                      border: '1px solid rgba(255,255,255,0.1)',
                      borderRadius: '8px'
                    }}
                  />
                  <Area type="monotone" dataKey="users" stroke="#4F46E5" strokeWidth={2} fillOpacity={1} fill="url(#colorGrowth)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </JCard>
        </SlideUp>

        {/* Revenue */}
        <SlideUp delay={0.15}>
          <JCard>
            <JCardHeader>
              <JCardTitle className="flex items-center gap-2">
                <DollarSign className="h-5 w-5 text-emerald-400" />
                Revenue Growth
              </JCardTitle>
            </JCardHeader>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={revenueData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="month" stroke="#A0A0AA" fontSize={12} />
                  <YAxis stroke="#A0A0AA" fontSize={12} />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: '#101018', 
                      border: '1px solid rgba(255,255,255,0.1)',
                      borderRadius: '8px'
                    }}
                  />
                  <Line type="monotone" dataKey="revenue" stroke="#22c55e" strokeWidth={2} dot={{ fill: '#22c55e' }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </JCard>
        </SlideUp>

        {/* Engagement Distribution */}
        <SlideUp delay={0.2}>
          <JCard>
            <JCardHeader>
              <JCardTitle className="flex items-center gap-2">
                <Eye className="h-5 w-5 text-amber-400" />
                Engagement Distribution
              </JCardTitle>
            </JCardHeader>
            <div className="h-72 flex items-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={engagementData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {engagementData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: '#101018', 
                      border: '1px solid rgba(255,255,255,0.1)',
                      borderRadius: '8px'
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-2 ml-4">
                {engagementData.map((item, idx) => (
                  <div key={item.name} className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[idx] }} />
                    <span className="text-sm text-textSecondary">{item.name}</span>
                    <span className="text-sm font-medium text-textPrimary">{item.value}%</span>
                  </div>
                ))}
              </div>
            </div>
          </JCard>
        </SlideUp>

        {/* Daily Active Users */}
        <SlideUp delay={0.25}>
          <JCard>
            <JCardHeader>
              <JCardTitle className="flex items-center gap-2">
                <Activity className="h-5 w-5 text-purple-400" />
                Daily Active Users
              </JCardTitle>
            </JCardHeader>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dailyActive}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="day" stroke="#A0A0AA" fontSize={12} />
                  <YAxis stroke="#A0A0AA" fontSize={12} />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: '#101018', 
                      border: '1px solid rgba(255,255,255,0.1)',
                      borderRadius: '8px'
                    }}
                  />
                  <Bar dataKey="active" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </JCard>
        </SlideUp>
      </div>

      {/* JestCoin Economy Section */}
      <SectionBlock title="JestCoin Economy" className="mt-6">
        <SlideUp delay={0.3}>
          <JCard>
            <JCardHeader>
              <JCardTitle className="flex items-center gap-2">
                <Coins className="h-5 w-5 text-amber-400" />
                JestCoin Flow (Minted / Spent / Earned)
              </JCardTitle>
            </JCardHeader>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={jestcoinData}>
                  <defs>
                    <linearGradient id="colorMinted" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#eab308" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#eab308" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorSpent" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorEarned" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#22c55e" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="month" stroke="#A0A0AA" fontSize={12} />
                  <YAxis stroke="#A0A0AA" fontSize={12} tickFormatter={(v) => `${v/1000}K`} />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: '#101018', 
                      border: '1px solid rgba(255,255,255,0.1)',
                      borderRadius: '8px'
                    }}
                    formatter={(value) => `${(value/1000).toFixed(0)}K JC`}
                  />
                  <Area type="monotone" dataKey="minted" stroke="#eab308" strokeWidth={2} fillOpacity={1} fill="url(#colorMinted)" />
                  <Area type="monotone" dataKey="spent" stroke="#ef4444" strokeWidth={2} fillOpacity={1} fill="url(#colorSpent)" />
                  <Area type="monotone" dataKey="earned" stroke="#22c55e" strokeWidth={2} fillOpacity={1} fill="url(#colorEarned)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <div className="flex justify-center gap-6 mt-4">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-amber-500" />
                <span className="text-sm text-textSecondary">Minted</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-red-500" />
                <span className="text-sm text-textSecondary">Spent</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-emerald-500" />
                <span className="text-sm text-textSecondary">Earned</span>
              </div>
            </div>
          </JCard>
        </SlideUp>
      </SectionBlock>
    </PageShell>
  );
};

export default AdminAnalytics;