import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Plus, Gift, Users, Clock, BarChart3, Edit, Pause, 
  Play, Trash2, Coins, Sparkles
} from "lucide-react";
import PageShell, { SectionBlock } from "@/components/ui/PageShell";
import StatCard from "@/components/ui/StatCard";
import JCard from "@/components/ui/JCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import JInput from "@/components/ui/JInput";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { SlideUp } from "@/components/ui/FadeIn";

const mockCampaigns = [
  {
    id: 1,
    title: "Fan Appreciation Drop",
    description: "Thank you for being an amazing supporter!",
    reward_type: "jestcoin",
    reward_amount: 100,
    total_budget: 50000,
    claimed_count: 234,
    max_claims: 500,
    status: "active",
    end_date: "2024-12-31",
  },
  {
    id: 2,
    title: "Exclusive NFT Giveaway",
    description: "Win a rare NFT from my latest collection.",
    reward_type: "nft",
    reward_amount: 1,
    total_budget: 10,
    claimed_count: 8,
    max_claims: 10,
    status: "active",
    end_date: "2024-12-25",
  },
  {
    id: 3,
    title: "New Album Launch",
    description: "Celebrate my new album with bonus rewards.",
    reward_type: "jestcoin",
    reward_amount: 50,
    total_budget: 25000,
    claimed_count: 500,
    max_claims: 500,
    status: "ended",
    end_date: "2024-12-10",
  },
];

const ArtistAirdrop = () => {
  const [filter, setFilter] = useState("all");
  const [showNewCampaign, setShowNewCampaign] = useState(false);
  const [newCampaign, setNewCampaign] = useState({
    title: "",
    description: "",
    reward_type: "jestcoin",
    reward_amount: "",
    max_claims: "",
    end_date: ""
  });

  const queryClient = useQueryClient();

  const { data: campaigns = mockCampaigns } = useQuery({
    queryKey: ['artist-campaigns'],
    queryFn: () => base44.entities.AirdropCampaign.list('-created_date', 20),
  });

  const createCampaign = useMutation({
    mutationFn: (data) => base44.entities.AirdropCampaign.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries(['artist-campaigns']);
      setShowNewCampaign(false);
      setNewCampaign({ title: "", description: "", reward_type: "jestcoin", reward_amount: "", max_claims: "", end_date: "" });
    }
  });

  const displayCampaigns = (campaigns.length > 0 ? campaigns : mockCampaigns)
    .filter(c => filter === "all" || c.status === filter);

  const stats = {
    activeCampaigns: mockCampaigns.filter(c => c.status === 'active').length,
    totalDistributed: 73400,
    totalClaims: 742,
    avgClaimRate: 78
  };

  const handleCreateCampaign = () => {
    createCampaign.mutate({
      ...newCampaign,
      reward_amount: parseFloat(newCampaign.reward_amount),
      max_claims: parseInt(newCampaign.max_claims),
      status: "active",
      claimed_count: 0,
      total_budget: parseFloat(newCampaign.reward_amount) * parseInt(newCampaign.max_claims)
    });
  };

  return (
    <PageShell
      title="Airdrops"
      subtitle="Reward your fans with campaigns"
      actions={
        <Dialog open={showNewCampaign} onOpenChange={setShowNewCampaign}>
          <DialogTrigger asChild>
            <JButton glow>
              <Plus className="mr-2 h-4 w-4" />
              New Campaign
            </JButton>
          </DialogTrigger>
          <DialogContent className="bg-surface border-borderSubtle">
            <DialogHeader>
              <DialogTitle className="text-textPrimary">Create Airdrop Campaign</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-4">
              <JInput
                label="Campaign Title"
                placeholder="e.g., Fan Appreciation Drop"
                value={newCampaign.title}
                onChange={(e) => setNewCampaign({ ...newCampaign, title: e.target.value })}
              />
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-textSecondary">Description</label>
                <Textarea
                  placeholder="Tell fans about this airdrop..."
                  value={newCampaign.description}
                  onChange={(e) => setNewCampaign({ ...newCampaign, description: e.target.value })}
                  className="bg-surface border-borderSubtle text-textPrimary"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-textSecondary">Reward Type</label>
                  <Select value={newCampaign.reward_type} onValueChange={(v) => setNewCampaign({ ...newCampaign, reward_type: v })}>
                    <SelectTrigger className="bg-surface border-borderSubtle text-textPrimary">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-surface border-borderSubtle">
                      <SelectItem value="jestcoin">JestCoin</SelectItem>
                      <SelectItem value="nft">NFT</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <JInput
                  label="Amount per Claim"
                  type="number"
                  placeholder="0"
                  value={newCampaign.reward_amount}
                  onChange={(e) => setNewCampaign({ ...newCampaign, reward_amount: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <JInput
                  label="Max Claims"
                  type="number"
                  placeholder="100"
                  value={newCampaign.max_claims}
                  onChange={(e) => setNewCampaign({ ...newCampaign, max_claims: e.target.value })}
                />
                <JInput
                  label="End Date"
                  type="date"
                  value={newCampaign.end_date}
                  onChange={(e) => setNewCampaign({ ...newCampaign, end_date: e.target.value })}
                />
              </div>
              <div className="flex justify-end gap-2 pt-4">
                <JButton variant="ghost" onClick={() => setShowNewCampaign(false)}>
                  Cancel
                </JButton>
                <JButton onClick={handleCreateCampaign} disabled={!newCampaign.title || !newCampaign.reward_amount}>
                  Create Campaign
                </JButton>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      }
    >
      {/* Stats */}
      <SectionBlock>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <SlideUp delay={0}>
            <StatCard title="Active Campaigns" value={stats.activeCampaigns} icon={Gift} />
          </SlideUp>
          <SlideUp delay={0.05}>
            <StatCard 
              title="Total Distributed" 
              value={`${stats.totalDistributed.toLocaleString()} JC`} 
              icon={Coins}
            />
          </SlideUp>
          <SlideUp delay={0.1}>
            <StatCard title="Total Claims" value={stats.totalClaims} icon={Users} />
          </SlideUp>
          <SlideUp delay={0.15}>
            <StatCard 
              title="Avg. Claim Rate" 
              value={`${stats.avgClaimRate}%`} 
              icon={BarChart3}
            />
          </SlideUp>
        </div>
      </SectionBlock>

      {/* Filters */}
      <SectionBlock>
        <Tabs value={filter} onValueChange={setFilter}>
          <TabsList className="bg-surface border border-borderSubtle">
            <TabsTrigger value="all" className="data-[state=active]:bg-primary data-[state=active]:text-white">
              All
            </TabsTrigger>
            <TabsTrigger value="active" className="data-[state=active]:bg-primary data-[state=active]:text-white">
              Active
            </TabsTrigger>
            <TabsTrigger value="paused" className="data-[state=active]:bg-primary data-[state=active]:text-white">
              Paused
            </TabsTrigger>
            <TabsTrigger value="ended" className="data-[state=active]:bg-primary data-[state=active]:text-white">
              Ended
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </SectionBlock>

      {/* Campaigns */}
      <div className="grid md:grid-cols-2 gap-6">
        {displayCampaigns.map((campaign, idx) => {
          const progress = (campaign.claimed_count / campaign.max_claims) * 100;
          const isEnded = campaign.status === 'ended' || campaign.claimed_count >= campaign.max_claims;

          return (
            <SlideUp key={campaign.id} delay={idx * 0.05}>
              <JCard className={isEnded ? "opacity-60" : ""}>
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold text-textPrimary">{campaign.title}</h3>
                      <JBadge 
                        variant={campaign.status === 'active' ? 'success' : campaign.status === 'paused' ? 'warning' : 'secondary'} 
                        size="sm"
                      >
                        {campaign.status}
                      </JBadge>
                    </div>
                    <p className="text-sm text-textSecondary">{campaign.description}</p>
                  </div>
                  <div className="flex gap-1">
                    {campaign.status === 'active' ? (
                      <JButton variant="ghost" size="sm">
                        <Pause className="h-4 w-4" />
                      </JButton>
                    ) : campaign.status === 'paused' ? (
                      <JButton variant="ghost" size="sm">
                        <Play className="h-4 w-4" />
                      </JButton>
                    ) : null}
                    <JButton variant="ghost" size="sm">
                      <Edit className="h-4 w-4" />
                    </JButton>
                  </div>
                </div>

                <div className="flex items-center gap-4 mb-4">
                  <JBadge variant={campaign.reward_type === 'nft' ? 'info' : 'success'} size="sm">
                    {campaign.reward_type === 'nft' ? (
                      <><Sparkles className="h-3 w-3 mr-1" />{campaign.reward_amount} NFT</>
                    ) : (
                      <><Coins className="h-3 w-3 mr-1" />{campaign.reward_amount} JC</>
                    )}
                  </JBadge>
                  <span className="text-sm text-textSecondary">
                    <Clock className="h-4 w-4 inline mr-1" />
                    Ends {campaign.end_date}
                  </span>
                </div>

                <div className="mb-4">
                  <div className="flex items-center justify-between text-sm mb-2">
                    <span className="text-textSecondary">
                      {campaign.claimed_count}/{campaign.max_claims} claimed
                    </span>
                    <span className="font-medium text-textPrimary">{Math.round(progress)}%</span>
                  </div>
                  <Progress value={progress} className="h-2 bg-surface" />
                </div>

                <div className="pt-4 border-t border-borderSubtle">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-textSecondary">Budget Used</span>
                    <span className="font-medium text-textPrimary">
                      {(campaign.claimed_count * campaign.reward_amount).toLocaleString()} / {campaign.total_budget?.toLocaleString() || (campaign.max_claims * campaign.reward_amount).toLocaleString()} JC
                    </span>
                  </div>
                </div>
              </JCard>
            </SlideUp>
          );
        })}
      </div>
    </PageShell>
  );
};

export default ArtistAirdrop;