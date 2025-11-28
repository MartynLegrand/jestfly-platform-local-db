import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Plus, Gift, Users, Clock, BarChart3, Edit, Pause, 
  Play, Coins, Sparkles, Target, Rocket
} from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { AuditService } from "@/components/services/AuditService";
import { toast } from "sonner";
import GlassBanner from "@/components/ui/GlassBanner";
import GlassCard from "@/components/ui/GlassCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import { NFTCardSelector } from "@/components/nft/NFTCardPicker";

const ArtistAirdrop = () => {
  const [filter, setFilter] = useState("all");
  const [showNewCampaign, setShowNewCampaign] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [newCampaign, setNewCampaign] = useState({
    title: "", description: "", reward_type: "jestcoin", reward_amount: "", max_claims: "", end_date: "",
    nft_card: null, // NFT Card selecionado
  });

  const queryClient = useQueryClient();

  const { data: campaigns = [] } = useQuery({
    queryKey: ['artist-campaigns'],
    queryFn: () => base44.entities.AirdropCampaign.list('-created_date', 20),
  });

  const createCampaign = useMutation({
    mutationFn: async (data) => {
      const result = await base44.entities.AirdropCampaign.create(data);
      await AuditService.logEntityCreate('AirdropCampaign', result.id, data);
      return result;
    },
    onSuccess: () => { queryClient.invalidateQueries(['artist-campaigns']); resetForm(); toast.success('Campanha criada!'); }
  });

  const updateCampaign = useMutation({
    mutationFn: async ({ id, data }) => {
      const result = await base44.entities.AirdropCampaign.update(id, data);
      await AuditService.logEntityUpdate('AirdropCampaign', id, data);
      return result;
    },
    onSuccess: () => { queryClient.invalidateQueries(['artist-campaigns']); resetForm(); toast.success('Campanha atualizada!'); }
  });

  const resetForm = () => {
    setShowNewCampaign(false);
    setEditingId(null);
    setNewCampaign({ title: "", description: "", reward_type: "jestcoin", reward_amount: "", max_claims: "", end_date: "", nft_card: null });
  };

  const displayCampaigns = campaigns.filter(c => filter === "all" || c.status === filter);

  const totalClaims = campaigns.reduce((sum, c) => sum + (c.claimed_count || 0), 0);
  const totalMax = campaigns.reduce((sum, c) => sum + (c.max_claims || 1), 0);

  const stats = {
    activeCampaigns: campaigns.filter(c => c.status === 'active').length,
    totalDistributed: campaigns.reduce((sum, c) => sum + ((c.claimed_count || 0) * (c.reward_amount || 0)), 0),
    totalClaims: totalClaims,
    avgClaimRate: totalMax > 0 ? Math.round((totalClaims / totalMax) * 100) : 0
  };

  const handleCreateCampaign = () => {
    const campaignData = {
      title: newCampaign.title,
      description: newCampaign.description,
      reward_type: newCampaign.reward_type,
      reward_amount: parseFloat(newCampaign.reward_amount) || 1,
      max_claims: parseInt(newCampaign.max_claims),
      end_date: newCampaign.end_date,
      status: "active",
      claimed_count: editingId ? undefined : 0,
      total_budget: (parseFloat(newCampaign.reward_amount) || 1) * parseInt(newCampaign.max_claims),
      // NFT Card data
      nft_collection_id: newCampaign.nft_card?.id || null,
      image_url: newCampaign.nft_card?.thumbnail_url || null,
    };
    if (editingId) updateCampaign.mutate({ id: editingId, data: campaignData });
    else createCampaign.mutate(campaignData);
  };

  return (
    <div className="min-h-screen bg-[#050509] p-4 md:p-6">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header */}
        <GlassBanner
          icon={Gift}
          title="Airdrops"
          subtitle="Recompense seus fãs com campanhas exclusivas"
          gradient="from-amber-500/20 via-orange-500/10 to-transparent"
          iconColor="text-amber-400"
          iconBg="bg-amber-500/20"
          action={
            <Dialog open={showNewCampaign} onOpenChange={setShowNewCampaign}>
              <DialogTrigger asChild>
                <JButton glow onClick={() => { setEditingId(null); resetForm(); setShowNewCampaign(true); }}>
                  <Plus className="w-4 h-4 mr-1" />Nova Campanha
                </JButton>
              </DialogTrigger>
              <DialogContent className="bg-gray-900 border-gray-800">
                <DialogHeader>
                  <DialogTitle className="text-white">{editingId ? 'Editar Campanha' : 'Nova Campanha'}</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 mt-4">
                  <div>
                    <Label className="text-gray-400">Título</Label>
                    <Input value={newCampaign.title} onChange={(e) => setNewCampaign({ ...newCampaign, title: e.target.value })} placeholder="Ex: Fan Appreciation Drop" className="bg-white/5 border-white/10 text-white mt-1" />
                  </div>
                  <div>
                    <Label className="text-gray-400">Descrição</Label>
                    <Textarea value={newCampaign.description} onChange={(e) => setNewCampaign({ ...newCampaign, description: e.target.value })} placeholder="Conte sobre o airdrop..." className="bg-white/5 border-white/10 text-white mt-1" rows={3} />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="text-gray-400">Tipo de Recompensa</Label>
                      <Select value={newCampaign.reward_type} onValueChange={(v) => setNewCampaign({ ...newCampaign, reward_type: v, nft_card: v !== 'nft' ? null : newCampaign.nft_card })}>
                        <SelectTrigger className="bg-white/5 border-white/10 text-white mt-1"><SelectValue /></SelectTrigger>
                        <SelectContent className="bg-gray-900 border-gray-800">
                          <SelectItem value="jestcoin">JestCoin</SelectItem>
                          <SelectItem value="nft">NFT Card</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label className="text-gray-400">{newCampaign.reward_type === 'nft' ? 'Qtd por Claim' : 'Valor por Claim'}</Label>
                      <Input type="number" value={newCampaign.reward_amount} onChange={(e) => setNewCampaign({ ...newCampaign, reward_amount: e.target.value })} placeholder={newCampaign.reward_type === 'nft' ? '1' : '0'} className="bg-white/5 border-white/10 text-white mt-1" />
                    </div>
                  </div>

                  {/* NFT Card Selector */}
                  {newCampaign.reward_type === 'nft' && (
                    <div>
                      <Label className="text-gray-400 mb-2 block">Selecionar NFT Card</Label>
                      <NFTCardSelector
                        value={newCampaign.nft_card}
                        onChange={(card) => setNewCampaign({ ...newCampaign, nft_card: card })}
                        placeholder="Escolher NFT Card da Galeria"
                      />
                    </div>
                  )}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label className="text-gray-400">Máximo de Claims</Label>
                      <Input type="number" value={newCampaign.max_claims} onChange={(e) => setNewCampaign({ ...newCampaign, max_claims: e.target.value })} placeholder="100" className="bg-white/5 border-white/10 text-white mt-1" />
                    </div>
                    <div>
                      <Label className="text-gray-400">Data de Término</Label>
                      <Input type="date" value={newCampaign.end_date} onChange={(e) => setNewCampaign({ ...newCampaign, end_date: e.target.value })} className="bg-white/5 border-white/10 text-white mt-1" />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2 pt-4">
                    <JButton variant="ghost" onClick={resetForm}>Cancelar</JButton>
                    <JButton onClick={handleCreateCampaign} disabled={!newCampaign.title || !newCampaign.reward_amount || createCampaign.isPending || updateCampaign.isPending} glow>
                      {editingId ? 'Salvar' : 'Criar Campanha'}
                    </JButton>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          }
        />

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { label: 'Campanhas Ativas', value: stats.activeCampaigns, icon: Rocket, color: 'text-amber-400' },
            { label: 'Total Distribuído', value: `${stats.totalDistributed.toLocaleString()} JC`, icon: Coins, color: 'text-emerald-400' },
            { label: 'Total Claims', value: stats.totalClaims, icon: Users, color: 'text-blue-400' },
            { label: 'Taxa Média', value: `${stats.avgClaimRate}%`, icon: Target, color: 'text-purple-400' },
          ].map((stat, i) => (
            <GlassCard key={i} padding="default">
              <div className="flex items-center gap-3">
                <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center", `bg-${stat.color.replace('text-', '')}/20`)}>
                  <stat.icon className={cn("w-5 h-5", stat.color)} />
                </div>
                <div>
                  <p className="text-lg font-bold text-white">{stat.value}</p>
                  <p className="text-xs text-gray-500">{stat.label}</p>
                </div>
              </div>
            </GlassCard>
          ))}
        </div>

        {/* Filters */}
        <Tabs value={filter} onValueChange={setFilter}>
          <TabsList className="bg-white/5 border border-white/10 p-1">
            {['all', 'active', 'paused', 'ended'].map(f => (
              <TabsTrigger key={f} value={f} className={cn(
                "data-[state=active]:text-white rounded-lg capitalize",
                f === 'active' && "data-[state=active]:bg-emerald-500",
                f === 'paused' && "data-[state=active]:bg-amber-500",
                f === 'ended' && "data-[state=active]:bg-gray-500",
                f === 'all' && "data-[state=active]:bg-purple-500",
              )}>
                {f === 'all' ? 'Todas' : f === 'active' ? 'Ativas' : f === 'paused' ? 'Pausadas' : 'Encerradas'}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        {/* Campaigns */}
        <div className="grid md:grid-cols-2 gap-4">
          {displayCampaigns.map((campaign) => {
            const progress = (campaign.claimed_count / campaign.max_claims) * 100;
            const isEnded = campaign.status === 'ended' || campaign.claimed_count >= campaign.max_claims;

            return (
              <GlassCard key={campaign.id} padding="lg" hover className={cn(isEnded && "opacity-60")}>
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <h3 className="font-semibold text-white">{campaign.title}</h3>
                      <JBadge variant={campaign.status === 'active' ? 'success' : campaign.status === 'paused' ? 'warning' : 'secondary'} size="sm">
                        {campaign.status}
                      </JBadge>
                    </div>
                    <p className="text-sm text-gray-400 line-clamp-2">{campaign.description}</p>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    {campaign.status === 'active' ? (
                      <JButton variant="ghost" size="sm" onClick={() => updateCampaign.mutate({ id: campaign.id, data: { status: 'paused' } })}>
                        <Pause className="h-4 w-4" />
                      </JButton>
                    ) : campaign.status === 'paused' ? (
                      <JButton variant="ghost" size="sm" onClick={() => updateCampaign.mutate({ id: campaign.id, data: { status: 'active' } })}>
                        <Play className="h-4 w-4" />
                      </JButton>
                    ) : null}
                    <JButton variant="ghost" size="sm" onClick={() => {
                      setNewCampaign({
                        title: campaign.title, description: campaign.description || "",
                        reward_type: campaign.reward_type || "jestcoin",
                        reward_amount: campaign.reward_amount?.toString() || "",
                        max_claims: campaign.max_claims?.toString() || "",
                        end_date: campaign.end_date || ""
                      });
                      setEditingId(campaign.id);
                      setShowNewCampaign(true);
                    }}>
                      <Edit className="h-4 w-4" />
                    </JButton>
                  </div>
                </div>

                <div className="flex items-center gap-3 mb-4 flex-wrap">
                  <JBadge variant={campaign.reward_type === 'nft' ? 'info' : 'success'} size="sm">
                    {campaign.reward_type === 'nft' ? (
                      <><Sparkles className="h-3 w-3 mr-1" />{campaign.reward_amount} NFT</>
                    ) : (
                      <><Coins className="h-3 w-3 mr-1" />{campaign.reward_amount} JC</>
                    )}
                  </JBadge>
                  {campaign.end_date && (
                    <span className="text-sm text-gray-400 flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      Até {campaign.end_date}
                    </span>
                  )}
                </div>

                {/* NFT Card Preview */}
                {campaign.reward_type === 'nft' && campaign.image_url && (
                  <div className="mb-4 flex items-center gap-3 p-3 bg-purple-500/10 rounded-lg border border-purple-500/20">
                    <img src={campaign.image_url} alt="NFT" className="w-12 h-12 rounded-lg object-cover" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-white font-medium truncate">NFT Card Vinculado</p>
                      <p className="text-xs text-purple-400">Da galeria NFT Card Lab</p>
                    </div>
                  </div>
                )}

                <div className="mb-4">
                  <div className="flex items-center justify-between text-sm mb-2">
                    <span className="text-gray-400">{campaign.claimed_count}/{campaign.max_claims} claims</span>
                    <span className="font-medium text-white">{Math.round(progress)}%</span>
                  </div>
                  <Progress value={progress} className="h-2 bg-white/10" />
                </div>

                <div className="pt-4 border-t border-white/10">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-400">Budget Usado</span>
                    <span className="font-medium text-white">
                      {(campaign.claimed_count * campaign.reward_amount).toLocaleString()} / {campaign.total_budget?.toLocaleString() || (campaign.max_claims * campaign.reward_amount).toLocaleString()} JC
                    </span>
                  </div>
                </div>
              </GlassCard>
            );
          })}
        </div>

        {displayCampaigns.length === 0 && (
          <GlassCard padding="lg" className="text-center">
            <Gift className="w-12 h-12 text-gray-600 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-white mb-2">Nenhuma campanha ainda</h3>
            <p className="text-gray-500 mb-4">Crie sua primeira campanha de airdrop</p>
            <JButton onClick={() => setShowNewCampaign(true)} glow><Plus className="w-4 h-4 mr-1" />Criar Campanha</JButton>
          </GlassCard>
        )}
      </div>
    </div>
  );
};

export default ArtistAirdrop;