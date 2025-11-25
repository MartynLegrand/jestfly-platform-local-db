import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { 
  Gift, Clock, Users, Sparkles, CheckCircle, 
  Timer, ArrowRight, Coins
} from "lucide-react";
import PageShell, { SectionBlock } from "@/components/ui/PageShell";
import JCard from "@/components/ui/JCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import JAvatar from "@/components/ui/JAvatar";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { SlideUp } from "@/components/ui/FadeIn";

const mockCampaigns = [
  {
    id: 1,
    title: "Fan Appreciation Drop",
    description: "Thank you for being an amazing supporter! Claim your JestCoins.",
    artist_name: "Luna Star",
    artist_avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&q=80",
    reward_type: "jestcoin",
    reward_amount: 100,
    claimed_count: 234,
    max_claims: 500,
    status: "active",
    end_date: "2024-12-31",
    requirements: { must_follow: true }
  },
  {
    id: 2,
    title: "Exclusive NFT Giveaway",
    description: "Win a rare 'Neon Nights' NFT from my latest collection.",
    artist_name: "DJ Blaze",
    artist_avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&q=80",
    reward_type: "nft",
    reward_amount: 1,
    claimed_count: 89,
    max_claims: 100,
    status: "active",
    end_date: "2024-12-25",
    requirements: { min_jestcoin: 50 }
  },
  {
    id: 3,
    title: "New Year Celebration",
    description: "Celebrate 2025 with bonus JestCoins for all fans.",
    artist_name: "Echo",
    artist_avatar: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=100&q=80",
    reward_type: "jestcoin",
    reward_amount: 50,
    claimed_count: 450,
    max_claims: 1000,
    status: "active",
    end_date: "2025-01-01",
    requirements: {}
  },
  {
    id: 4,
    title: "Early Bird Bonus",
    description: "Rewards for our earliest supporters.",
    artist_name: "Aria",
    artist_avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&q=80",
    reward_type: "jestcoin",
    reward_amount: 200,
    claimed_count: 100,
    max_claims: 100,
    status: "ended",
    end_date: "2024-12-10",
    requirements: { must_own_nft: true }
  }
];

const FanAirdrop = () => {
  const [filter, setFilter] = useState("active");
  const [claimedIds, setClaimedIds] = useState([]);

  const { data: campaigns = mockCampaigns, isLoading } = useQuery({
    queryKey: ['airdrop-campaigns'],
    queryFn: () => base44.entities.AirdropCampaign.list('-created_date', 20),
  });

  const displayCampaigns = (campaigns.length > 0 ? campaigns : mockCampaigns)
    .filter(c => filter === "all" || c.status === filter);

  const handleClaim = (id) => {
    setClaimedIds(prev => [...prev, id]);
  };

  const getDaysRemaining = (endDate) => {
    const end = new Date(endDate);
    const now = new Date();
    const diff = Math.ceil((end - now) / (1000 * 60 * 60 * 24));
    return diff > 0 ? diff : 0;
  };

  return (
    <PageShell
      title="Airdrops"
      subtitle="Claim rewards from your favorite artists"
    >
      {/* Summary Stats */}
      <SectionBlock>
        <div className="grid grid-cols-3 gap-4">
          <SlideUp delay={0}>
            <JCard className="text-center py-6">
              <Gift className="h-8 w-8 text-primary mx-auto mb-2" />
              <p className="text-2xl font-bold text-textPrimary">
                {displayCampaigns.filter(c => c.status === 'active').length}
              </p>
              <p className="text-sm text-textSecondary">Active Drops</p>
            </JCard>
          </SlideUp>
          <SlideUp delay={0.05}>
            <JCard className="text-center py-6">
              <Coins className="h-8 w-8 text-amber-400 mx-auto mb-2" />
              <p className="text-2xl font-bold text-textPrimary">350</p>
              <p className="text-sm text-textSecondary">JC Claimed</p>
            </JCard>
          </SlideUp>
          <SlideUp delay={0.1}>
            <JCard className="text-center py-6">
              <Sparkles className="h-8 w-8 text-purple-400 mx-auto mb-2" />
              <p className="text-2xl font-bold text-textPrimary">2</p>
              <p className="text-sm text-textSecondary">NFTs Won</p>
            </JCard>
          </SlideUp>
        </div>
      </SectionBlock>

      {/* Filters */}
      <SectionBlock>
        <Tabs value={filter} onValueChange={setFilter}>
          <TabsList className="bg-surface border border-borderSubtle">
            <TabsTrigger value="active" className="data-[state=active]:bg-primary data-[state=active]:text-white">
              Active
            </TabsTrigger>
            <TabsTrigger value="ended" className="data-[state=active]:bg-primary data-[state=active]:text-white">
              Ended
            </TabsTrigger>
            <TabsTrigger value="all" className="data-[state=active]:bg-primary data-[state=active]:text-white">
              All
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </SectionBlock>

      {/* Campaigns */}
      <div className="grid md:grid-cols-2 gap-6">
        {displayCampaigns.map((campaign, idx) => {
          const isClaimed = claimedIds.includes(campaign.id);
          const progress = (campaign.claimed_count / campaign.max_claims) * 100;
          const daysLeft = getDaysRemaining(campaign.end_date);
          const isEnded = campaign.status === 'ended' || campaign.claimed_count >= campaign.max_claims;

          return (
            <SlideUp key={campaign.id} delay={idx * 0.05}>
              <JCard className={isEnded ? "opacity-60" : ""}>
                <div className="flex items-start gap-4 mb-4">
                  <JAvatar
                    src={campaign.artist_avatar}
                    fallback={campaign.artist_name}
                    size="lg"
                  />
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold text-textPrimary">{campaign.title}</h3>
                      {campaign.reward_type === "nft" ? (
                        <JBadge variant="info" size="sm">
                          <Sparkles className="h-3 w-3 mr-1" />
                          NFT
                        </JBadge>
                      ) : (
                        <JBadge variant="success" size="sm">
                          {campaign.reward_amount} JC
                        </JBadge>
                      )}
                    </div>
                    <p className="text-sm text-textSecondary">by {campaign.artist_name}</p>
                  </div>
                </div>

                <p className="text-sm text-textSecondary mb-4">{campaign.description}</p>

                {/* Requirements */}
                {Object.keys(campaign.requirements || {}).length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-4">
                    {campaign.requirements.must_follow && (
                      <JBadge variant="outline" size="sm">Must Follow</JBadge>
                    )}
                    {campaign.requirements.min_jestcoin && (
                      <JBadge variant="outline" size="sm">
                        Min {campaign.requirements.min_jestcoin} JC
                      </JBadge>
                    )}
                    {campaign.requirements.must_own_nft && (
                      <JBadge variant="outline" size="sm">NFT Holder</JBadge>
                    )}
                  </div>
                )}

                {/* Progress */}
                <div className="mb-4">
                  <div className="flex items-center justify-between text-sm mb-2">
                    <span className="text-textSecondary">
                      <Users className="h-4 w-4 inline mr-1" />
                      {campaign.claimed_count}/{campaign.max_claims} claimed
                    </span>
                    {!isEnded && (
                      <span className="text-textSecondary">
                        <Timer className="h-4 w-4 inline mr-1" />
                        {daysLeft}d left
                      </span>
                    )}
                  </div>
                  <Progress 
                    value={progress} 
                    className="h-2 bg-surface"
                  />
                </div>

                {/* Action */}
                {isEnded ? (
                  <JButton variant="secondary" className="w-full" disabled>
                    <CheckCircle className="mr-2 h-4 w-4" />
                    Ended
                  </JButton>
                ) : isClaimed ? (
                  <JButton variant="success" className="w-full" disabled>
                    <CheckCircle className="mr-2 h-4 w-4" />
                    Claimed
                  </JButton>
                ) : (
                  <JButton 
                    className="w-full" 
                    glow
                    onClick={() => handleClaim(campaign.id)}
                  >
                    Claim Reward
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </JButton>
                )}
              </JCard>
            </SlideUp>
          );
        })}
      </div>

      {displayCampaigns.length === 0 && (
        <div className="text-center py-16">
          <Gift className="h-12 w-12 text-textSecondary mx-auto mb-4" />
          <p className="text-textSecondary">No airdrops found</p>
        </div>
      )}
    </PageShell>
  );
};

export default FanAirdrop;