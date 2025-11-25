import React, { useState } from 'react';
import { motion } from "framer-motion";
import { 
  Users, TrendingUp, TrendingDown, Filter, Search,
  Star, Heart, MessageCircle, MoreHorizontal
} from "lucide-react";
import PageShell, { SectionBlock } from "@/components/ui/PageShell";
import StatCard from "@/components/ui/StatCard";
import JCard, { JCardHeader, JCardTitle } from "@/components/ui/JCard";
import JButton from "@/components/ui/JButton";
import JInput from "@/components/ui/JInput";
import JBadge from "@/components/ui/JBadge";
import JAvatar from "@/components/ui/JAvatar";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SlideUp } from "@/components/ui/FadeIn";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const growthData = [
  { name: 'Jan', fans: 8500 },
  { name: 'Feb', fans: 9200 },
  { name: 'Mar', fans: 9800 },
  { name: 'Apr', fans: 10500 },
  { name: 'May', fans: 11200 },
  { name: 'Jun', fans: 12534 },
];

const mockFans = [
  { id: 1, name: "Alex Morrison", username: "@alexm", joined: "2 months ago", engagement: 98, nfts: 5, spent: 1250, avatar: "photo-1472099645785-5658abf4ff4e", tier: "gold" },
  { id: 2, name: "Sarah Kim", username: "@sarahk", joined: "3 months ago", engagement: 95, nfts: 3, spent: 890, avatar: "photo-1534528741775-53994a69daeb", tier: "gold" },
  { id: 3, name: "Mike Johnson", username: "@mikej", joined: "1 month ago", engagement: 92, nfts: 2, spent: 650, avatar: "photo-1500648767791-00dcc994a43e", tier: "silver" },
  { id: 4, name: "Emma Davis", username: "@emmad", joined: "4 months ago", engagement: 88, nfts: 4, spent: 1100, avatar: "photo-1544005313-94ddf0286df2", tier: "gold" },
  { id: 5, name: "Chris Lee", username: "@chrisl", joined: "2 weeks ago", engagement: 75, nfts: 1, spent: 150, avatar: "photo-1507003211169-0a1dd7228f2d", tier: "bronze" },
];

const tierColors = {
  gold: "text-amber-400",
  silver: "text-gray-400",
  bronze: "text-orange-400"
};

const ArtistFanbase = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [filter, setFilter] = useState("all");

  const filteredFans = mockFans.filter(fan => 
    fan.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    fan.username.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <PageShell
      title="Fanbase"
      subtitle="Manage and engage with your community"
    >
      {/* Stats */}
      <SectionBlock>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <SlideUp delay={0}>
            <StatCard
              title="Total Fans"
              value="12,534"
              icon={Users}
              change="+234 this month"
              changeType="positive"
            />
          </SlideUp>
          <SlideUp delay={0.05}>
            <StatCard
              title="Engagement Rate"
              value="78%"
              icon={Heart}
              change="+5% vs last month"
              changeType="positive"
            />
          </SlideUp>
          <SlideUp delay={0.1}>
            <StatCard
              title="Gold Members"
              value="1,234"
              icon={Star}
            />
          </SlideUp>
          <SlideUp delay={0.15}>
            <StatCard
              title="Avg. NFTs/Fan"
              value="2.4"
              icon={TrendingUp}
              change="+0.3"
              changeType="positive"
            />
          </SlideUp>
        </div>
      </SectionBlock>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Growth Chart */}
          <SlideUp delay={0.1}>
            <JCard>
              <JCardHeader>
                <JCardTitle>Fan Growth</JCardTitle>
              </JCardHeader>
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
            </JCard>
          </SlideUp>

          {/* Fan List */}
          <SectionBlock>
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

            <div className="space-y-3">
              {filteredFans.map((fan, idx) => (
                <SlideUp key={fan.id} delay={idx * 0.05}>
                  <JCard hover={false} className="p-4">
                    <div className="flex items-center gap-4">
                      <JAvatar
                        src={`https://images.unsplash.com/${fan.avatar}?w=100&q=80`}
                        fallback={fan.name}
                        size="default"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-semibold text-textPrimary">{fan.name}</p>
                          <Star className={`h-4 w-4 fill-current ${tierColors[fan.tier]}`} />
                        </div>
                        <p className="text-sm text-textSecondary">{fan.username}</p>
                      </div>
                      <div className="hidden md:flex items-center gap-6 text-sm">
                        <div className="text-center">
                          <p className="font-semibold text-textPrimary">{fan.engagement}%</p>
                          <p className="text-xs text-textSecondary">Engagement</p>
                        </div>
                        <div className="text-center">
                          <p className="font-semibold text-textPrimary">{fan.nfts}</p>
                          <p className="text-xs text-textSecondary">NFTs</p>
                        </div>
                        <div className="text-center">
                          <p className="font-semibold text-primary">{fan.spent} JC</p>
                          <p className="text-xs text-textSecondary">Spent</p>
                        </div>
                      </div>
                      <JButton variant="ghost" size="sm">
                        <MoreHorizontal className="h-4 w-4" />
                      </JButton>
                    </div>
                  </JCard>
                </SlideUp>
              ))}
            </div>
          </SectionBlock>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Tier Breakdown */}
          <SlideUp delay={0.1}>
            <JCard>
              <JCardHeader>
                <JCardTitle>Tier Breakdown</JCardTitle>
              </JCardHeader>
              <div className="space-y-4">
                {[
                  { tier: "Gold", count: 1234, percent: 10, color: "bg-amber-400" },
                  { tier: "Silver", count: 3500, percent: 28, color: "bg-gray-400" },
                  { tier: "Bronze", count: 7800, percent: 62, color: "bg-orange-400" },
                ].map((item) => (
                  <div key={item.tier}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm text-textPrimary">{item.tier}</span>
                      <span className="text-sm text-textSecondary">{item.count.toLocaleString()}</span>
                    </div>
                    <div className="w-full h-2 bg-surface rounded-full overflow-hidden">
                      <div 
                        className={`h-full ${item.color} rounded-full`}
                        style={{ width: `${item.percent}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </JCard>
          </SlideUp>

          {/* Top Engaged */}
          <SlideUp delay={0.15}>
            <JCard>
              <JCardHeader>
                <JCardTitle className="flex items-center gap-2">
                  <Heart className="h-4 w-4 text-red-400" />
                  Most Engaged
                </JCardTitle>
              </JCardHeader>
              <div className="space-y-3">
                {mockFans.slice(0, 5).map((fan, idx) => (
                  <div key={fan.id} className="flex items-center gap-3">
                    <span className="text-sm text-textSecondary w-4">{idx + 1}</span>
                    <JAvatar
                      src={`https://images.unsplash.com/${fan.avatar}?w=100&q=80`}
                      fallback={fan.name}
                      size="sm"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-textPrimary truncate">{fan.name}</p>
                    </div>
                    <JBadge variant="success" size="sm">{fan.engagement}%</JBadge>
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

export default ArtistFanbase;