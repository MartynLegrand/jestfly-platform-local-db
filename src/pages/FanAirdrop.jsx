import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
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
import { PageLoading, StatCardSkeleton } from "@/components/ui/LoadingState";
import { PageError } from "@/components/ui/ErrorState";
import EmptyState from "@/components/ui/EmptyState";
import { logAuditEvent, AuditActions } from "@/components/audit/AuditLogger";
import { notifyAirdropClaimed, notifyTransactionReceived } from "@/components/notifications/NotificationService";
import { toast } from "sonner";



const FanAirdrop = () => {
  const [filter, setFilter] = useState("active");
  const [claimedIds, setClaimedIds] = useState([]);

  const [user, setUser] = React.useState(null);
  
  React.useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  const { data: campaigns = [], isLoading, isError, refetch } = useQuery({
    queryKey: ['airdrop-campaigns'],
    queryFn: () => base44.entities.AirdropCampaign.filter({ status: 'active' }, '-created_date', 20),
  });

  const { data: userProfile } = useQuery({
    queryKey: ['user-profile', user?.email],
    queryFn: () => base44.entities.Profile.filter({ created_by: user?.email }),
    enabled: !!user?.email
  });

  const { data: transactions = [] } = useQuery({
    queryKey: ['user-transactions', user?.email],
    queryFn: () => base44.entities.Transaction.filter({ user_id: user?.email, source: 'airdrop' }),
    enabled: !!user?.email
  });

  const claimedJC = transactions.filter(t => t.type === 'earn').reduce((sum, t) => sum + (t.amount || 0), 0);
  const nftsWon = transactions.filter(t => t.description?.toLowerCase().includes('nft')).length;

  const displayCampaigns = campaigns
    .filter(c => filter === "all" || c.status === filter);

  const queryClient = useQueryClient();

  const claimAirdrop = useMutation({
    mutationFn: async (campaign) => {
      const profile = userProfile?.[0];
      const newBalance = (profile?.jestcoin_balance || 0) + campaign.reward_amount;
      
      // Update campaign claimed count
      await base44.entities.AirdropCampaign.update(campaign.id, {
        claimed_count: (campaign.claimed_count || 0) + 1,
        status: (campaign.claimed_count || 0) + 1 >= campaign.max_claims ? 'ended' : campaign.status
      });
      
      // Create transaction for user with balance_after
      await base44.entities.Transaction.create({
        user_id: user?.email,
        amount: campaign.reward_amount,
        type: 'earn',
        source: 'airdrop',
        description: `Claimed from ${campaign.title}`,
        reference_id: campaign.id,
        balance_after: newBalance
      });
      
      // Update user balance
      if (profile) {
        await base44.entities.Profile.update(profile.id, {
          jestcoin_balance: newBalance
        });
      }
      
      // Audit log
      await logAuditEvent(AuditActions.CLAIM_AIRDROP, {
        entityType: 'AirdropCampaign',
        entityId: campaign.id,
        details: { 
          campaignTitle: campaign.title,
          rewardAmount: campaign.reward_amount,
          rewardType: campaign.reward_type,
          newBalance
        },
        persona: 'fan'
      });
      
      // Send notifications
      await notifyAirdropClaimed(user?.email, campaign, campaign.reward_amount);
      await notifyTransactionReceived(user?.email, campaign.reward_amount, campaign.title);
      
      return campaign;
    },
    onSuccess: (campaign) => {
      queryClient.invalidateQueries(['airdrop-campaigns']);
      queryClient.invalidateQueries(['user-transactions']);
      queryClient.invalidateQueries(['user-profile']);
      toast.success(`Claimed ${campaign.reward_amount} JC from ${campaign.title}!`);
    },
    onError: (err) => {
      toast.error("Failed to claim airdrop. Please try again.");
    }
  });

  const handleClaim = (campaign) => {
    setClaimedIds(prev => [...prev, campaign.id]);
    claimAirdrop.mutate(campaign);
  };

  const getDaysRemaining = (endDate) => {
    const end = new Date(endDate);
    const now = new Date();
    const diff = Math.ceil((end - now) / (1000 * 60 * 60 * 24));
    return diff > 0 ? diff : 0;
  };

  if (isLoading) {
    return (
      <PageShell title="Airdrops" subtitle="Claim rewards from your favorite artists">
        <SectionBlock>
          <div className="grid grid-cols-3 gap-4">
            <StatCardSkeleton />
            <StatCardSkeleton />
            <StatCardSkeleton />
          </div>
        </SectionBlock>
      </PageShell>
    );
  }

  if (isError) {
    return (
      <PageShell title="Airdrops" subtitle="Claim rewards from your favorite artists">
        <PageError 
          title="Failed to load airdrops"
          message="We couldn't load the airdrop campaigns. Please try again."
          onRetry={refetch}
        />
      </PageShell>
    );
  }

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
                {campaigns.length}
              </p>
              <p className="text-sm text-textSecondary">Active Drops</p>
            </JCard>
          </SlideUp>
          <SlideUp delay={0.05}>
            <JCard className="text-center py-6">
              <Coins className="h-8 w-8 text-amber-400 mx-auto mb-2" />
              <p className="text-2xl font-bold text-textPrimary">{claimedJC}</p>
              <p className="text-sm text-textSecondary">JC Claimed</p>
            </JCard>
          </SlideUp>
          <SlideUp delay={0.1}>
            <JCard className="text-center py-6">
              <Sparkles className="h-8 w-8 text-purple-400 mx-auto mb-2" />
              <p className="text-2xl font-bold text-textPrimary">{nftsWon}</p>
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
                    onClick={() => handleClaim(campaign)}
                    disabled={claimAirdrop.isPending}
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
        <EmptyState
          icon="gift"
          title="No Airdrops Available"
          message={filter === 'active' 
            ? "There are no active airdrops right now. Check back soon!" 
            : "No airdrops match your filter."}
        />
      )}
    </PageShell>
  );
};

export default FanAirdrop;