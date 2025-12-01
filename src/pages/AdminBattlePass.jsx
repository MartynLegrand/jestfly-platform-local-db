import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Award, Plus, Edit2, Trash2, TrendingUp, Users, Coins, Sparkles
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import moment from 'moment';

import PageShell from "@/components/ui/PageShell";
import GlassCard from "@/components/ui/GlassCard";
import GlassBanner from "@/components/ui/GlassBanner";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { battlePassService } from "@/components/services/BattlePassService";

const emptyForm = {
  season: '',
  title: '',
  description: '',
  startDate: '',
  endDate: '',
  maxLevel: 100,
  premiumPrice: 500,
  freeTierRewards: [],
  premiumTierRewards: [],
};

export default function AdminBattlePass() {
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const queryClient = useQueryClient();

  const { data: battlePasses = [] } = useQuery({
    queryKey: ['battle-passes'],
    queryFn: () => base44.entities.BattlePass.list('-created_date'),
  });

  const { data: activeBattlePass } = useQuery({
    queryKey: ['active-battle-pass'],
    queryFn: () => battlePassService.getActiveBattlePass(),
  });

  const createMutation = useMutation({
    mutationFn: (data) => battlePassService.createBattlePass(data),
    onSuccess: () => {
      queryClient.invalidateQueries(['battle-passes']);
      queryClient.invalidateQueries(['active-battle-pass']);
      setShowModal(false);
      setForm(emptyForm);
      toast.success('Battle Pass criado!');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.BattlePass.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['battle-passes']);
      toast.success('Battle Pass deletado!');
    },
  });

  const handleSubmit = () => {
    createMutation.mutate(form);
  };

  return (
    <PageShell
      title="Battle Pass"
      subtitle="Gerencie passes de temporada e recompensas"
      actions={
        <JButton onClick={() => setShowModal(true)} glow>
          <Plus className="w-4 h-4 mr-2" />
          Criar Battle Pass
        </JButton>
      }
    >
      <div className="space-y-6">
        <GlassBanner
          icon={Award}
          title="Sistema de Battle Pass"
          subtitle={activeBattlePass ? `Temporada ativa: ${activeBattlePass.title}` : 'Nenhuma temporada ativa'}
          gradient="from-purple-500/20 via-pink-500/10 to-transparent"
          iconColor="text-purple-400"
          iconBg="bg-purple-500/20"
        />

        {activeBattlePass && (
          <GlassCard>
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="text-xl font-bold text-textPrimary">{activeBattlePass.title}</h3>
                <p className="text-textSecondary">{activeBattlePass.season}</p>
              </div>
              <JBadge variant="success">Ativo</JBadge>
            </div>

            <p className="text-textSecondary mb-4">{activeBattlePass.description}</p>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
              <div className="text-center p-3 rounded-lg bg-backgroundAlt">
                <Users className="w-6 h-6 text-blue-400 mx-auto mb-1" />
                <p className="text-lg font-bold text-textPrimary">{activeBattlePass.participants_count || 0}</p>
                <p className="text-xs text-textSecondary">Participantes</p>
              </div>
              <div className="text-center p-3 rounded-lg bg-backgroundAlt">
                <Sparkles className="w-6 h-6 text-purple-400 mx-auto mb-1" />
                <p className="text-lg font-bold text-textPrimary">{activeBattlePass.premium_purchases || 0}</p>
                <p className="text-xs text-textSecondary">Premium</p>
              </div>
              <div className="text-center p-3 rounded-lg bg-backgroundAlt">
                <TrendingUp className="w-6 h-6 text-emerald-400 mx-auto mb-1" />
                <p className="text-lg font-bold text-textPrimary">{activeBattlePass.max_level}</p>
                <p className="text-xs text-textSecondary">Níveis</p>
              </div>
              <div className="text-center p-3 rounded-lg bg-backgroundAlt">
                <Coins className="w-6 h-6 text-amber-400 mx-auto mb-1" />
                <p className="text-lg font-bold text-textPrimary">{activeBattlePass.premium_price} JC</p>
                <p className="text-xs text-textSecondary">Preço Premium</p>
              </div>
            </div>

            <div className="flex items-center justify-between text-sm text-textSecondary">
              <span>Início: {moment(activeBattlePass.starts_at).format('DD/MM/YYYY')}</span>
              <span>Término: {moment(activeBattlePass.ends_at).format('DD/MM/YYYY')}</span>
            </div>
          </GlassCard>
        )}

        <div>
          <h3 className="text-lg font-semibold text-textPrimary mb-4">Todas as Temporadas</h3>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {battlePasses.map(bp => (
              <BattlePassCard
                key={bp.id}
                battlePass={bp}
                isActive={bp.id === activeBattlePass?.id}
                onDelete={() => deleteMutation.mutate(bp.id)}
              />
            ))}
          </div>
        </div>

        <Dialog open={showModal} onOpenChange={setShowModal}>
          <DialogContent className="bg-surface border-borderSubtle max-w-2xl">
            <DialogHeader>
              <DialogTitle className="text-textPrimary">Criar Novo Battle Pass</DialogTitle>
            </DialogHeader>

            <div className="space-y-4 mt-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Temporada *</Label>
                  <Input
                    value={form.season}
                    onChange={(e) => setForm({ ...form, season: e.target.value })}
                    placeholder="Season 1"
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label>Título *</Label>
                  <Input
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="Battle Pass da Temporada 1"
                    className="mt-1"
                  />
                </div>
              </div>

              <div>
                <Label>Descrição</Label>
                <Textarea
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Descrição da temporada..."
                  rows={3}
                  className="mt-1"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Data de Início *</Label>
                  <Input
                    type="date"
                    value={form.startDate}
                    onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label>Data de Término *</Label>
                  <Input
                    type="date"
                    value={form.endDate}
                    onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                    className="mt-1"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Nível Máximo</Label>
                  <Input
                    type="number"
                    value={form.maxLevel}
                    onChange={(e) => setForm({ ...form, maxLevel: parseInt(e.target.value) || 100 })}
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label>Preço Premium (JC)</Label>
                  <Input
                    type="number"
                    value={form.premiumPrice}
                    onChange={(e) => setForm({ ...form, premiumPrice: parseInt(e.target.value) || 500 })}
                    className="mt-1"
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <JButton
                  variant="secondary"
                  className="flex-1"
                  onClick={() => setShowModal(false)}
                >
                  Cancelar
                </JButton>
                <JButton
                  className="flex-1"
                  glow
                  onClick={handleSubmit}
                  disabled={!form.season || !form.title || !form.startDate || !form.endDate || createMutation.isPending}
                >
                  {createMutation.isPending ? 'Criando...' : 'Criar Battle Pass'}
                </JButton>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </PageShell>
  );
}

function BattlePassCard({ battlePass, isActive, onDelete }) {
  return (
    <GlassCard hover className={cn(isActive && "border-primary/30")}>
      <div className="flex items-start justify-between mb-3">
        <div>
          <h4 className="font-semibold text-textPrimary">{battlePass.title}</h4>
          <p className="text-xs text-textSecondary">{battlePass.season}</p>
        </div>
        <div className="flex gap-2">
          {isActive && <JBadge variant="success" size="sm">Ativo</JBadge>}
          {battlePass.status === 'ended' && <JBadge variant="secondary" size="sm">Encerrado</JBadge>}
        </div>
      </div>

      <div className="space-y-2 text-sm mb-4">
        <div className="flex justify-between">
          <span className="text-textSecondary">Participantes</span>
          <span className="text-textPrimary">{battlePass.participants_count || 0}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-textSecondary">Premium</span>
          <span className="text-amber-400">{battlePass.premium_purchases || 0}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-textSecondary">Níveis</span>
          <span className="text-textPrimary">{battlePass.max_level}</span>
        </div>
      </div>

      <div className="pt-3 border-t border-borderSubtle text-xs text-textSecondary">
        <p>{moment(battlePass.starts_at).format('DD/MM/YY')} - {moment(battlePass.ends_at).format('DD/MM/YY')}</p>
      </div>

      {!isActive && (
        <JButton
          variant="ghost"
          size="sm"
          className="w-full mt-3"
          onClick={onDelete}
        >
          <Trash2 className="w-4 h-4 mr-2" />
          Deletar
        </JButton>
      )}
    </GlassCard>
  );
}