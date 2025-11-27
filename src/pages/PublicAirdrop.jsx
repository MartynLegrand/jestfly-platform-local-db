import React from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { motion } from "framer-motion";
import { 
  Gift, Sparkles, ArrowRight, CheckCircle, Users, Coins, 
  Trophy, Zap, Clock, Target, Star
} from "lucide-react";
import JCard from "@/components/ui/JCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import { SlideUp } from "@/components/ui/FadeIn";
import { Progress } from "@/components/ui/progress";
import PublicHeader from "@/components/public/PublicHeader";
import PublicFooter from "@/components/public/PublicFooter";
import BackgroundRippleEffect from "@/components/ui/BackgroundRippleEffect";
import moment from "moment";

const benefits = [
  { icon: Coins, title: 'Earn JestCoins', description: 'Get free tokens just for participating' },
  { icon: Sparkles, title: 'Exclusive NFTs', description: 'Access to limited edition collectibles' },
  { icon: Trophy, title: 'VIP Access', description: 'Early access to events and content' },
  { icon: Users, title: 'Community Perks', description: 'Special badges and recognition' },
];

const PublicAirdrop = () => {
  const { data: campaigns = [], isLoading } = useQuery({
    queryKey: ['public-airdrops'],
    queryFn: () => base44.entities.AirdropCampaign.filter({ status: 'active' }, '-created_date', 10),
  });

  const getRewardIcon = (type) => {
    switch (type) {
      case 'nft': return Sparkles;
      case 'merch': return Gift;
      case 'access': return Star;
      default: return Coins;
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <PublicHeader currentPage="airdrop" />
      
      {/* Hero Section */}
      <section className="relative py-24 overflow-hidden">
        <BackgroundRippleEffect color="rgba(79, 70, 229, 0.08)" count={3} />
        
        <div className="relative z-10 max-w-5xl mx-auto px-6 text-center">
          <SlideUp>
            <JBadge variant="success" className="mb-6">
              <Gift className="h-3 w-3 mr-1" />
              Airdrops & Rewards
            </JBadge>
          </SlideUp>
          
          <SlideUp delay={0.1}>
            <h1 className="text-3xl sm:text-5xl md:text-6xl font-bold text-textPrimary tracking-tight mb-6">
              Claim Free
              <span className="block bg-gradient-to-r from-primary via-purple-400 to-pink-400 bg-clip-text text-transparent">
                JestTokens & Rewards
              </span>
            </h1>
          </SlideUp>
          
          <SlideUp delay={0.2}>
            <p className="text-lg md:text-xl text-textSecondary max-w-2xl mx-auto mb-10">
              Join Jestfly and participate in exclusive airdrop campaigns. 
              Earn JestCoins, NFTs, and special access just by being part of our community.
            </p>
          </SlideUp>
          
          <SlideUp delay={0.3}>
            <Link to={createPageUrl("Landing")}>
              <JButton size="lg" glow>
                Join to Claim Rewards
                <ArrowRight className="ml-2 h-5 w-5" />
              </JButton>
            </Link>
          </SlideUp>
        </div>
      </section>

      {/* Benefits Grid */}
      <section className="py-16 bg-backgroundAlt">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center mb-12">
            <SlideUp>
              <h2 className="text-3xl font-bold text-textPrimary mb-4">
                Why Join Our Airdrops?
              </h2>
              <p className="text-textSecondary">
                Multiple ways to earn rewards in the Jestfly ecosystem
              </p>
            </SlideUp>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            {benefits.map((benefit, idx) => {
              const Icon = benefit.icon;
              return (
                <SlideUp key={benefit.title} delay={idx * 0.1}>
                  <JCard className="text-center p-6 h-full">
                    <div className="w-14 h-14 bg-primary/20 rounded-2xl flex items-center justify-center mx-auto mb-4">
                      <Icon className="h-7 w-7 text-primary" />
                    </div>
                    <h3 className="text-lg font-semibold text-textPrimary mb-2">
                      {benefit.title}
                    </h3>
                    <p className="text-sm text-textSecondary">
                      {benefit.description}
                    </p>
                  </JCard>
                </SlideUp>
              );
            })}
          </div>
        </div>
      </section>

      {/* Active Campaigns */}
      <section className="py-16">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center mb-12">
            <SlideUp>
              <h2 className="text-3xl font-bold text-textPrimary mb-4">
                Active Campaigns
              </h2>
              <p className="text-textSecondary">
                Limited time offers - don't miss out!
              </p>
            </SlideUp>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="bg-surface/50 rounded-xl p-6 animate-pulse h-64" />
              ))}
            </div>
          ) : campaigns.length === 0 ? (
            <div className="text-center py-12 bg-surface/30 rounded-xl border border-borderSubtle">
              <Gift className="h-12 w-12 text-textSecondary mx-auto mb-4" />
              <p className="text-textSecondary mb-4">No active campaigns right now</p>
              <p className="text-sm text-textSecondary">
                Join Jestfly to be notified when new airdrops launch!
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
              {campaigns.map((campaign, idx) => {
                const RewardIcon = getRewardIcon(campaign.reward_type);
                const progress = campaign.max_claims 
                  ? Math.round((campaign.claimed_count / campaign.max_claims) * 100)
                  : 0;
                
                return (
                  <SlideUp key={campaign.id} delay={idx * 0.1}>
                    <JCard className="overflow-hidden h-full">
                      {campaign.image_url && (
                        <div className="h-40 overflow-hidden">
                          <img 
                            src={campaign.image_url}
                            alt={campaign.title}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      )}
                      <div className="p-5">
                        <div className="flex items-start justify-between mb-3">
                          <JBadge variant="info" size="sm">
                            <RewardIcon className="h-3 w-3 mr-1" />
                            {campaign.reward_type}
                          </JBadge>
                          {campaign.end_date && (
                            <div className="flex items-center text-xs text-textSecondary">
                              <Clock className="h-3 w-3 mr-1" />
                              {moment(campaign.end_date).fromNow(true)} left
                            </div>
                          )}
                        </div>
                        
                        <h3 className="text-lg font-semibold text-textPrimary mb-2">
                          {campaign.title}
                        </h3>
                        <p className="text-sm text-textSecondary mb-4 line-clamp-2">
                          {campaign.description}
                        </p>
                        
                        <div className="flex items-center justify-between text-sm mb-3">
                          <span className="text-primary font-semibold">
                            {campaign.reward_amount} {campaign.reward_type === 'jestcoin' ? 'JC' : 'Reward'}
                          </span>
                          {campaign.max_claims && (
                            <span className="text-textSecondary">
                              {campaign.claimed_count}/{campaign.max_claims} claimed
                            </span>
                          )}
                        </div>

                        {campaign.max_claims && (
                          <Progress value={progress} className="h-1.5 mb-4" />
                        )}

                        <Link to={createPageUrl("Landing")}>
                          <JButton className="w-full" variant="outline">
                            <Zap className="h-4 w-4 mr-2" />
                            Join to Claim
                          </JButton>
                        </Link>
                      </div>
                    </JCard>
                  </SlideUp>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 relative overflow-hidden">
        <BackgroundRippleEffect color="rgba(34, 197, 94, 0.06)" />
        <div className="relative z-10 max-w-4xl mx-auto px-6 text-center">
          <SlideUp>
            <h2 className="text-3xl md:text-4xl font-bold text-textPrimary mb-6">
              Don't Miss the Next Airdrop
            </h2>
            <p className="text-lg text-textSecondary mb-10 max-w-2xl mx-auto">
              Create your account now and be the first to know about new campaigns.
            </p>
            <Link to={createPageUrl("Landing")}>
              <JButton size="lg" glow>
                <Gift className="mr-2 h-5 w-5" />
                Get Started Free
              </JButton>
            </Link>
          </SlideUp>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
};

export default PublicAirdrop;