import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Target, Plus, Edit2, Trash2, Users, TrendingUp, 
  Clock, Award, BarChart2, Eye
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
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { challengeService } from "@/components/services/ChallengeService";

const CATEGORIES = [
  { value: 'general', label: 'Geral' },
  { value: 'nft', label: 'NFT' },
  { value: 'social', label: 'Social' },
  { value: 'marketplace', label: 'Marketplace' },
  { value: 'community', label: 'Comunidade' },
  { value: 'rewards', label: 'Recompensas' },
];

const DIFFICULTIES = [
  { value: 'easy', label: 'Fácil', color: 'text-green-400' },
  { value: 'medium', label: 'Médio', color: 'text-amber-400' },
  { value: 'hard', label: 'Difícil', color: 'text-red-400' },
];

const emptyForm = {
  title: '',
  description: '',
  category: 'general',
  difficulty: 'medium',
  durationDays: 7,
  maxParticipants: null,
  requirementAction: 'custom',
  requirementTarget: 10,
  rewardJC: 100,
  rewardXP: 100,
  rewardSealPoints: 0,
};

export default function AdminChallenges() {
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [editingChallenge, setEditingChallenge] = useState(null);
  const queryClient = useQueryClient();

  const { data: challenges = [], isLoading } = useQuery({
    queryKey: ['all-challenges'],
    queryFn: () => base44.entities.Challenge.list('-created_date'),
  });

  const createMutation = useMutation({
    mutationFn: async (data) => {
      const challengeData = {
        title: data.title,
        description: data.description,
        category: data.category,
        difficulty: data.difficulty,
        duration_days: data.durationDays,
        max_participants: data.maxParticipants || null,
        requirements: {
          action: data.requirementAction,
          target: data.requirementTarget,
        },
        rewards: {
          jestcoin: data.rewardJC,
          xp: data.rewardXP,
          seal_points: data.rewardSealPoints,
        },
      };

      return challengeService.createChallenge(challengeData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['all-challenges']);
      setShowModal(false);
      setForm(emptyForm);
      toast.success('Desafio criado!');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.Challenge.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['all-challenges']);
      toast.success('Desafio deletado!');
    },
  });

  const activeChallenges = challenges.filter(c => c.status === 'active');
  const endedChallenges = challenges.filter(c => c.status === 'ended');

  return (
    <PageShell
      title="Desafios & Gamificação"
      subtitle="Crie e gerencie desafios para engajar usuários"
      actions={
        <JButton onClick={() => { setEditingChallenge(null); setForm(emptyForm); setShowModal(true); }} glow>
          <Plus className="w-4 h-4 mr-2" />
          Criar Desafio
        </JButton>
      }
    >
      <div className="space-y-6">
        <GlassBanner
          icon={Target}
          title="Central de Desafios"
          subtitle={`${activeChallenges.length} desafios ativos`}
          gradient="from-purple-500/20 via-pink-500/10 to-transparent"
          iconColor="text-purple-400"
          iconBg="bg-purple-500/20"
        />

        <Tabs defaultValue="active">
          <TabsList className="bg-surface border border-borderSubtle">
            <TabsTrigger value="active">
              <Target className="w-4 h-4 mr-2" />
              Ativos ({activeChallenges.length})
            </TabsTrigger>
            <TabsTrigger value="ended">
              <Clock className="w-4 h-4 mr-2" />
              Encerrados ({endedChallenges.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="active" className="mt-4">
            {activeChallenges.length === 0 ? (
              <GlassCard className="text-center py-12">
                <Target className="w-12 h-12 text-gray-600 mx-auto mb-4" />
                <p className="text-textSecondary">Nenhum desafio ativo</p>
                <JButton onClick={() => setShowModal(true)} className="mt-4">
                  <Plus className="w-4 h-4 mr-2" />
                  Criar Primeiro Desafio
                </JButton>
              </GlassCard>
            ) : (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {activeChallenges.map(challenge => (
                  <ChallengeCard
                    key={challenge.id}
                    challenge={challenge}
                    onDelete={() => deleteMutation.mutate(challenge.id)}
                  />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="ended" className="mt-4">
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {endedChallenges.map(challenge => (
                <ChallengeCard
                  key={challenge.id}
                  challenge={challenge}
                  onDelete={() => deleteMutation.mutate(challenge.id)}
                  isEnded
                />
              ))}
            </div>
          </TabsContent>
        </Tabs>

        <Dialog open={showModal} onOpenChange={setShowModal}>
          <DialogContent className="bg-surface border-borderSubtle max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-textPrimary">
                {editingChallenge ? 'Editar Desafio' : 'Criar Novo Desafio'}
              </DialogTitle>
            </DialogHeader>

            <div className="space-y-4 mt-4">
              <div>
                <Label>Título *</Label>
                <Input
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="Nome do desafio..."
                  className="mt-1"
                />
              </div>

              <div>
                <Label>Descrição *</Label>
                <Textarea
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Descreva o desafio..."
                  rows={3}
                  className="mt-1"
                />
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label>Categoria</Label>
                  <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
                    <SelectTrigger className="mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CATEGORIES.map(c => (
                        <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Dificuldade</Label>
                  <Select value={form.difficulty} onValueChange={(v) => setForm({ ...form, difficulty: v })}>
                    <SelectTrigger className="mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {DIFFICULTIES.map(d => (
                        <SelectItem key={d.value} value={d.value}>{d.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Duração (dias)</Label>
                  <Input
                    type="number"
                    value={form.durationDays}
                    onChange={(e) => setForm({ ...form, durationDays: parseInt(e.target.value) || 7 })}
                    className="mt-1"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Ação Requerida</Label>
                  <Input
                    value={form.requirementAction}
                    onChange={(e) => setForm({ ...form, requirementAction: e.target.value })}
                    placeholder="Ex: post, comment, nft_purchase"
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label>Meta</Label>
                  <Input
                    type="number"
                    value={form.requirementTarget}
                    onChange={(e) => setForm({ ...form, requirementTarget: parseInt(e.target.value) || 10 })}
                    placeholder="10"
                    className="mt-1"
                  />
                </div>
              </div>

              <div>
                <Label>Máximo de Participantes</Label>
                <Input
                  type="number"
                  value={form.maxParticipants || ''}
                  onChange={(e) => setForm({ ...form, maxParticipants: e.target.value ? parseInt(e.target.value) : null })}
                  placeholder="Ilimitado"
                  className="mt-1"
                />
              </div>

              <div className="border-t border-borderSubtle pt-4">
                <h4 className="font-semibold text-textPrimary mb-3">Recompensas</h4>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label>JestCoins</Label>
                    <Input
                      type="number"
                      value={form.rewardJC}
                      onChange={(e) => setForm({ ...form, rewardJC: parseInt(e.target.value) || 0 })}
                      className="mt-1"
                    />
                  </div>

                  <div>
                    <Label>XP</Label>
                    <Input
                      type="number"
                      value={form.rewardXP}
                      onChange={(e) => setForm({ ...form, rewardXP: parseInt(e.target.value) || 0 })}
                      className="mt-1"
                    />
                  </div>

                  <div>
                    <Label>Seal Points</Label>
                    <Input
                      type="number"
                      value={form.rewardSealPoints}
                      onChange={(e) => setForm({ ...form, rewardSealPoints: parseInt(e.target.value) || 0 })}
                      className="mt-1"
                    />
                  </div>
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
                  onClick={() => createMutation.mutate(form)}
                  disabled={!form.title || !form.description || createMutation.isPending}
                >
                  {createMutation.isPending ? 'Criando...' : 'Criar Desafio'}
                </JButton>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </PageShell>
  );
}

function ChallengeCard({ challenge, onDelete, isEnded }) {
  const difficultyConfig = DIFFICULTIES.find(d => d.value === challenge.difficulty) || DIFFICULTIES[1];
  const isExpired = new Date(challenge.ends_at) < new Date();

  return (
    <GlassCard hover className={cn(isEnded && "opacity-60")}>
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className={cn(
            "p-2 rounded-lg",
            challenge.difficulty === 'easy' && "bg-green-500/10",
            challenge.difficulty === 'medium' && "bg-amber-500/10",
            challenge.difficulty === 'hard' && "bg-red-500/10"
          )}>
            <Target className={cn("w-5 h-5", difficultyConfig.color)} />
          </div>
          <div>
            <h4 className="font-semibold text-textPrimary">{challenge.title}</h4>
            <JBadge variant="secondary" size="sm">{challenge.category}</JBadge>
          </div>
        </div>
        <JButton
          variant="ghost"
          size="sm"
          onClick={onDelete}
        >
          <Trash2 className="w-4 h-4 text-red-400" />
        </JButton>
      </div>

      <p className="text-sm text-textSecondary mb-4 line-clamp-2">{challenge.description}</p>

      <div className="space-y-2 text-sm mb-4">
        <div className="flex items-center justify-between">
          <span className="text-textSecondary">Dificuldade</span>
          <JBadge variant="outline" size="sm" className={difficultyConfig.color}>
            {difficultyConfig.label}
          </JBadge>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-textSecondary">Participantes</span>
          <span className="text-textPrimary font-medium">
            {challenge.participants_count || 0}
            {challenge.max_participants && ` / ${challenge.max_participants}`}
          </span>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-textSecondary">Completaram</span>
          <span className="text-emerald-400 font-medium">{challenge.completions_count || 0}</span>
        </div>

        {challenge.ends_at && (
          <div className="flex items-center justify-between">
            <span className="text-textSecondary">Termina em</span>
            <span className={cn(
              "text-textPrimary",
              isExpired && "text-red-400"
            )}>
              {moment(challenge.ends_at).fromNow()}
            </span>
          </div>
        )}
      </div>

      <div className="pt-3 border-t border-borderSubtle text-xs text-textSecondary">
        <p>Recompensas: {challenge.rewards?.jestcoin || 0} JC, {challenge.rewards?.xp || 0} XP</p>
      </div>
    </GlassCard>
  );
}