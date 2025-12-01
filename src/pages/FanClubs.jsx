import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Users, Crown, Star, Lock, Check, Clock, Sparkles
} from "lucide-react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import moment from 'moment';

import PageShell from "@/components/ui/PageShell";
import GlassCard from "@/components/ui/GlassCard";
import GlassBanner from "@/components/ui/GlassBanner";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import JAvatar from "@/components/ui/JAvatar";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { fanClubService } from "@/components/services/FanClubService";

export default function FanClubs() {
  const [user, setUser] = useState(null);
  const [selectedClub, setSelectedClub] = useState(null);
  const [selectedTier, setSelectedTier] = useState(null);
  const queryClient = useQueryClient();

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  const { data: fanClubs = [] } = useQuery({
    queryKey: ['fan-clubs'],
    queryFn: () => base44.entities.FanClub.filter({ status: 'active' }),
  });

  const { data: myMemberships = [] } = useQuery({
    queryKey: ['my-memberships', user?.email],
    queryFn: () => fanClubService.getUserMemberships(user.email),
    enabled: !!user?.email,
  });

  const { data: wallet } = useQuery({
    queryKey: ['wallet', user?.email],
    queryFn: async () => {
      const wallets = await base44.entities.Wallet.filter({ user_id: user.email });
      return wallets[0];
    },
    enabled: !!user?.email,
  });

  const joinMutation = useMutation({
    mutationFn: ({ clubId, tierId }) => fanClubService.joinFanClub(clubId, user.email, tierId),
    onSuccess: () => {
      queryClient.invalidateQueries(['my-memberships']);
      queryClient.invalidateQueries(['wallet']);
      setSelectedClub(null);
      setSelectedTier(null);
      toast.success('Bem-vindo ao Fan Club!');
    },
    onError: (err) => toast.error(err.message),
  });

  const activeMemberships = myMemberships.filter(m => 
    m.status === 'active' && new Date(m.expires_at) > new Date()
  );

  return (
    <PageShell
      title="Fan Clubs"
      subtitle="Entre em clubes exclusivos dos seus artistas favoritos"
    >
      <div className="space-y-6">
        <GlassBanner
          icon={Users}
          title="Fan Clubs Exclusivos"
          subtitle={`${fanClubs.length} clubes disponíveis`}
          gradient="from-purple-500/20 via-pink-500/10 to-transparent"
          iconColor="text-purple-400"
          iconBg="bg-purple-500/20"
        />

        <Tabs defaultValue="explore">
          <TabsList className="bg-surface border border-borderSubtle">
            <TabsTrigger value="explore">
              <Sparkles className="w-4 h-4 mr-2" />
              Explorar
            </TabsTrigger>
            <TabsTrigger value="my-clubs">
              <Crown className="w-4 h-4 mr-2" />
              Minhas Memberships ({activeMemberships.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="explore" className="mt-4">
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {fanClubs.map((club, idx) => (
                <FanClubCard
                  key={club.id}
                  club={club}
                  index={idx}
                  onClick={() => setSelectedClub(club)}
                  isMember={activeMemberships.some(m => m.fanclub_id === club.id)}
                />
              ))}
            </div>
          </TabsContent>

          <TabsContent value="my-clubs" className="mt-4">
            {activeMemberships.length === 0 ? (
              <GlassCard className="text-center py-12">
                <Crown className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                <p className="text-textSecondary">Você ainda não é membro de nenhum Fan Club</p>
              </GlassCard>
            ) : (
              <div className="space-y-3">
                {activeMemberships.map(membership => (
                  <MembershipCard key={membership.id} membership={membership} />
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>

        {selectedClub && (
          <Dialog open={!!selectedClub} onOpenChange={() => setSelectedClub(null)}>
            <DialogContent className="bg-surface border-borderSubtle max-w-2xl">
              <DialogHeader>
                <DialogTitle className="text-textPrimary">{selectedClub.name}</DialogTitle>
                <DialogDescription className="text-textSecondary">
                  {selectedClub.artist_name}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 mt-4">
                {selectedClub.cover_image && (
                  <div className="aspect-video rounded-xl overflow-hidden">
                    <img src={selectedClub.cover_image} alt="" className="w-full h-full object-cover" />
                  </div>
                )}

                <p className="text-textSecondary">{selectedClub.description}</p>

                <div>
                  <h4 className="font-semibold text-textPrimary mb-3">Escolha seu Tier</h4>
                  <div className="space-y-3">
                    {selectedClub.tiers?.map((tier, idx) => (
                      <TierOption
                        key={idx}
                        tier={tier}
                        isSelected={selectedTier === tier}
                        onClick={() => setSelectedTier(tier)}
                        userBalance={wallet?.jestcoin_balance || 0}
                      />
                    ))}
                  </div>
                </div>

                <div className="flex gap-3 pt-4">
                  <JButton
                    variant="secondary"
                    className="flex-1"
                    onClick={() => {
                      setSelectedClub(null);
                      setSelectedTier(null);
                    }}
                  >
                    Cancelar
                  </JButton>
                  <JButton
                    className="flex-1"
                    glow
                    onClick={() => joinMutation.mutate({ clubId: selectedClub.id, tierId: selectedTier.name })}
                    disabled={!selectedTier || joinMutation.isPending || (wallet?.jestcoin_balance || 0) < (selectedTier?.price || 0)}
                  >
                    {joinMutation.isPending ? 'Processando...' : 'Entrar no Clube'}
                  </JButton>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </div>
    </PageShell>
  );
}

function FanClubCard({ club, index, onClick, isMember }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
    >
      <GlassCard hover onClick={onClick} className="cursor-pointer relative">
        {isMember && (
          <div className="absolute top-3 right-3">
            <JBadge variant="success" size="sm">
              <Check className="w-3 h-3 mr-1" />
              Membro
            </JBadge>
          </div>
        )}

        <div className="aspect-video rounded-lg bg-gradient-to-br from-purple-500/20 to-pink-500/20 overflow-hidden mb-3">
          {club.cover_image ? (
            <img src={club.cover_image} alt="" className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <Users className="w-12 h-12 text-gray-600" />
            </div>
          )}
        </div>

        <div className="flex items-center gap-3 mb-2">
          <JAvatar src={club.artist_avatar} fallback={club.artist_name} size="sm" />
          <div>
            <h4 className="font-semibold text-textPrimary">{club.name}</h4>
            <p className="text-xs text-textSecondary">{club.artist_name}</p>
          </div>
        </div>

        <p className="text-sm text-textSecondary line-clamp-2 mb-3">
          {club.description}
        </p>

        <div className="flex items-center justify-between pt-3 border-t border-borderSubtle text-xs">
          <span className="text-textSecondary flex items-center gap-1">
            <Users className="w-3 h-3" />
            {club.members_count || 0} membros
          </span>
          <span className="text-amber-400 font-medium">
            A partir de {club.tiers?.[0]?.price || 0} JC
          </span>
        </div>
      </GlassCard>
    </motion.div>
  );
}

function TierOption({ tier, isSelected, onClick, userBalance }) {
  const canAfford = userBalance >= tier.price;

  return (
    <button
      onClick={onClick}
      className={cn(
        "w-full p-4 rounded-xl border-2 text-left transition-all",
        isSelected 
          ? "border-primary bg-primary/5" 
          : "border-borderSubtle bg-backgroundAlt hover:border-primary/30"
      )}
    >
      <div className="flex items-start justify-between mb-2">
        <div>
          <h5 className="font-semibold text-textPrimary">{tier.name}</h5>
          <p className="text-sm text-amber-400 font-medium">{tier.price} JC / mês</p>
        </div>
        {isSelected && (
          <div className="p-1 rounded-full bg-primary">
            <Check className="w-4 h-4 text-white" />
          </div>
        )}
      </div>

      {tier.benefits && tier.benefits.length > 0 && (
        <ul className="space-y-1 text-sm text-textSecondary">
          {tier.benefits.map((benefit, idx) => (
            <li key={idx} className="flex items-center gap-2">
              <Check className="w-3 h-3 text-emerald-400 shrink-0" />
              {benefit}
            </li>
          ))}
        </ul>
      )}

      {!canAfford && (
        <p className="text-xs text-red-400 mt-2">Saldo insuficiente</p>
      )}
    </button>
  );
}

function MembershipCard({ membership }) {
  const isExpiringSoon = new Date(membership.expires_at) < new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  return (
    <GlassCard hover>
      <div className="flex items-center gap-4">
        <div className="p-3 rounded-lg bg-purple-500/10 shrink-0">
          <Crown className="w-6 h-6 text-purple-400" />
        </div>

        <div className="flex-1 min-w-0">
          <h4 className="font-semibold text-textPrimary">{membership.fanclub_name}</h4>
          <div className="flex items-center gap-2 mt-1">
            <JBadge variant="info" size="sm">{membership.tier}</JBadge>
            {membership.auto_renew && (
              <JBadge variant="success" size="sm">Auto-renovação</JBadge>
            )}
          </div>
        </div>

        <div className="text-right shrink-0">
          <p className="text-sm text-textSecondary">Expira em</p>
          <p className={cn(
            "font-medium",
            isExpiringSoon ? "text-amber-400" : "text-textPrimary"
          )}>
            {moment(membership.expires_at).fromNow()}
          </p>
        </div>
      </div>
    </GlassCard>
  );
}