import React, { useState, useEffect } from 'react';
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { 
  Coins, Sparkles, Users, Gift, TrendingUp, ArrowRight,
  Music, Calendar, Star, Clock
} from "lucide-react";
import PageShell, { SectionBlock } from "@/components/ui/PageShell";
import StatCard from "@/components/ui/StatCard";
import JCard, { JCardHeader, JCardTitle } from "@/components/ui/JCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import JAvatar from "@/components/ui/JAvatar";
import { SlideUp } from "@/components/ui/FadeIn";
import CoinBalanceCard from "@/components/economy/CoinBalanceCard";
import TransactionList from "@/components/economy/TransactionList";
import ArtistBadge from "@/components/ui/ArtistBadge";

const FanDashboard = () => {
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

  const { data: airdrops = [] } = useQuery({
    queryKey: ['fan-airdrops'],
    queryFn: () => base44.entities.AirdropCampaign.filter({ status: 'active' }, '-created_date', 3),
  });

  const { data: tokens = [] } = useQuery({
    queryKey: ['fan-tokens'],
    queryFn: () => base44.entities.JestToken.list('-created_date', 4),
  });

  const { data: profile } = useQuery({
    queryKey: ['user-profile', user?.email],
    queryFn: () => base44.entities.Profile.filter({ created_by: user?.email }),
    enabled: !!user?.email
  });

  const { data: transactions = [] } = useQuery({
    queryKey: ['user-transactions', user?.email],
    queryFn: () => base44.entities.Transaction.filter({ user_id: user?.email }, '-created_date', 5),
    enabled: !!user?.email
  });

  const userProfile = profile?.[0];

  const stats = {
    jestcoin: userProfile?.jestcoin_balance || 0,
    tokens: tokens.length,
    following: 0,
    rewards: airdrops.length
  };

  return (
    <PageShell
      title={`Welcome back${user?.full_name ? `, ${user.full_name.split(' ')[0]}` : ''}!`}
      subtitle="Here's what's happening in your Jestfly world"
    >
      {/* Stats Grid */}
      <SectionBlock>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <SlideUp delay={0}>
            <StatCard
              title="JestCoin Balance"
              value={`${stats.jestcoin.toLocaleString()} JC`}
              icon={Coins}
              change="+120 this week"
              changeType="positive"
            />
          </SlideUp>
          <SlideUp delay={0.05}>
            <StatCard
              title="JestTokens Owned"
              value={stats.tokens}
              icon={Sparkles}
              change="+2 this month"
              changeType="positive"
            />
          </SlideUp>
          <SlideUp delay={0.1}>
            <StatCard
              title="Following"
              value={stats.following}
              icon={Users}
            />
          </SlideUp>
          <SlideUp delay={0.15}>
            <StatCard
              title="Unclaimed Rewards"
              value={stats.rewards}
              icon={Gift}
            />
          </SlideUp>
        </div>
      </SectionBlock>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-6">
        {/* Active Airdrops */}
        <div className="lg:col-span-2 space-y-6">
          <SectionBlock
            title="Active Airdrops"
            description="Claim rewards from your favorite artists"
            actions={
              <Link to={createPageUrl("FanAirdrop")}>
                <JButton variant="ghost" size="sm">
                  View All <ArrowRight className="ml-1 h-4 w-4" />
                </JButton>
              </Link>
            }
          >
            <div className="grid sm:grid-cols-2 gap-4">
              {airdrops.length === 0 ? (
              <JCard className="col-span-2 text-center py-8">
                <Gift className="h-8 w-8 text-textSecondary mx-auto mb-2" />
                <p className="text-textSecondary">No active airdrops at the moment</p>
              </JCard>
            ) : airdrops.map((drop, idx) => (
                <SlideUp key={drop.id} delay={idx * 0.05}>
                  <JCard className="group cursor-pointer">
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <JBadge variant={drop.reward_type === 'nft' ? 'info' : 'success'} size="sm">
                          {drop.reward_type === 'nft' ? 'NFT' : `${drop.reward_amount} JC`}
                        </JBadge>
                      </div>
                      <div className="text-xs text-textSecondary">
                        {drop.claimed_count}/{drop.max_claims} claimed
                      </div>
                    </div>
                    <h4 className="font-semibold text-textPrimary group-hover:text-primary transition-colors">
                      {drop.title}
                    </h4>
                    <p className="text-sm text-textSecondary mt-1">by {drop.artist_name}</p>
                    <div className="mt-4">
                      <div className="w-full h-1.5 bg-surface rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-primary rounded-full transition-all"
                          style={{ width: `${(drop.claimed_count / drop.max_claims) * 100}%` }}
                        />
                      </div>
                    </div>
                  </JCard>
                </SlideUp>
              ))}
            </div>
          </SectionBlock>

          {/* Featured NFTs */}
          <SectionBlock
            title="Featured JestTokens"
            description="Collectibles you might like"
            actions={
              <Link to={createPageUrl("FanStore")}>
                <JButton variant="ghost" size="sm">
                  Browse Store <ArrowRight className="ml-1 h-4 w-4" />
                </JButton>
              </Link>
            }
          >
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {tokens.length === 0 ? (
              <div className="col-span-4 text-center py-8">
                <Sparkles className="h-8 w-8 text-textSecondary mx-auto mb-2" />
                <p className="text-textSecondary">No tokens available yet</p>
              </div>
            ) : tokens.map((token, idx) => (
                <SlideUp key={token.id} delay={idx * 0.05}>
                  <motion.div
                    whileHover={{ y: -4 }}
                    className="bg-surface border border-borderSubtle rounded-xl overflow-hidden cursor-pointer group"
                  >
                    <div className="aspect-square overflow-hidden">
                      <img 
                        src={token.image_url}
                        alt={token.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                    <div className="p-3">
                      <p className="font-medium text-textPrimary text-sm truncate">{token.name}</p>
                      <p className="text-xs text-textSecondary">{token.artist_name}</p>
                      <div className="flex items-center justify-between mt-2">
                        <span className="text-xs text-primary font-medium">{token.price} JC</span>
                        <JBadge variant="outline" size="sm" className="capitalize">
                          {token.rarity}
                        </JBadge>
                      </div>
                    </div>
                  </motion.div>
                </SlideUp>
              ))}
            </div>
          </SectionBlock>
        </div>

        {/* Sidebar */}
        <div className="space-y-4 lg:space-y-6">
          {/* JestCoin Balance Card */}
          <SlideUp delay={0.05}>
            <CoinBalanceCard 
              balance={stats.jestcoin}
              change={120}
              changeType="earn"
            />
          </SlideUp>

          {/* Transaction History */}
          <SlideUp delay={0.1}>
            <TransactionList 
              transactions={transactions}
              limit={5}
            />
          </SlideUp>

          {/* Top Artists */}
          <SlideUp delay={0.15}>
            <JCard>
              <JCardHeader>
                <JCardTitle className="flex items-center gap-2">
                  <Star className="h-4 w-4 text-textSecondary" />
                  Top Artists
                </JCardTitle>
              </JCardHeader>
              <div className="space-y-3">
                {[
                  { name: "Luna Star", followers: "12.5K", img: "photo-1494790108377-be9c29b29330" },
                  { name: "DJ Blaze", followers: "8.2K", img: "photo-1507003211169-0a1dd7228f2d" },
                  { name: "Echo", followers: "6.8K", img: "photo-1438761681033-6461ffad8d80" },
                ].map((artist, idx) => (
                  <div key={idx} className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <JAvatar 
                        src={`https://images.unsplash.com/${artist.img}?w=100&q=80`}
                        fallback={artist.name}
                        size="sm"
                      />
                      <div>
                        <p className="text-sm font-medium text-textPrimary">{artist.name}</p>
                        <p className="text-xs text-textSecondary">{artist.followers} followers</p>
                      </div>
                    </div>
                    <JButton variant="outline" size="sm">Follow</JButton>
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

export default FanDashboard;