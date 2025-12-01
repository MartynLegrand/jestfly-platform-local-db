import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Sparkles, Plus, Edit2, Trash2, Users, Calendar, Gift, TrendingUp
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { seasonalEventService } from "@/components/services/SeasonalEventService";

const THEMES = [
  { value: 'custom', label: 'Personalizado' },
  { value: 'summer', label: 'Verão' },
  { value: 'winter', label: 'Inverno' },
  { value: 'halloween', label: 'Halloween' },
  { value: 'christmas', label: 'Natal' },
  { value: 'new_year', label: 'Ano Novo' },
  { value: 'anniversary', label: 'Aniversário' },
];

const emptyForm = {
  name: '',
  description: '',
  theme: 'custom',
  startDate: '',
  endDate: '',
  joinBonusJC: 0,
  completionJC: 200,
  completionXP: 150,
};

export default function AdminSeasonalEvents() {
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const queryClient = useQueryClient();

  const { data: events = [] } = useQuery({
    queryKey: ['seasonal-events'],
    queryFn: () => base44.entities.SeasonalEvent.list('-created_date'),
  });

  const createMutation = useMutation({
    mutationFn: (data) => {
      const eventData = {
        name: data.name,
        description: data.description,
        theme: data.theme,
        startDate: data.startDate,
        endDate: data.endDate,
        rewards: {
          join_bonus: data.joinBonusJC,
          completion: {
            jestcoin: data.completionJC,
            xp: data.completionXP,
          },
        },
      };

      return seasonalEventService.createEvent(eventData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['seasonal-events']);
      setShowModal(false);
      setForm(emptyForm);
      toast.success('Evento criado!');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.SeasonalEvent.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['seasonal-events']);
      toast.success('Evento deletado!');
    },
  });

  const activeEvents = events.filter(e => e.status === 'active');
  const endedEvents = events.filter(e => e.status === 'ended');

  return (
    <PageShell
      title="Eventos Sazonais"
      subtitle="Crie eventos temáticos e sazonais"
      actions={
        <JButton onClick={() => setShowModal(true)} glow>
          <Plus className="w-4 h-4 mr-2" />
          Criar Evento
        </JButton>
      }
    >
      <div className="space-y-6">
        <GlassBanner
          icon={Sparkles}
          title="Eventos Especiais"
          subtitle={`${activeEvents.length} eventos ativos`}
          gradient="from-pink-500/20 via-purple-500/10 to-transparent"
          iconColor="text-pink-400"
          iconBg="bg-pink-500/20"
        />

        {activeEvents.length > 0 && (
          <div>
            <h3 className="text-lg font-semibold text-textPrimary mb-4">Eventos Ativos</h3>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {activeEvents.map(event => (
                <EventCard
                  key={event.id}
                  event={event}
                  onDelete={() => deleteMutation.mutate(event.id)}
                />
              ))}
            </div>
          </div>
        )}

        {endedEvents.length > 0 && (
          <div>
            <h3 className="text-lg font-semibold text-textPrimary mb-4">Eventos Encerrados</h3>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 opacity-60">
              {endedEvents.map(event => (
                <EventCard
                  key={event.id}
                  event={event}
                  onDelete={() => deleteMutation.mutate(event.id)}
                  isEnded
                />
              ))}
            </div>
          </div>
        )}

        <Dialog open={showModal} onOpenChange={setShowModal}>
          <DialogContent className="bg-surface border-borderSubtle max-w-2xl">
            <DialogHeader>
              <DialogTitle className="text-textPrimary">Criar Evento Sazonal</DialogTitle>
            </DialogHeader>

            <div className="space-y-4 mt-4">
              <div>
                <Label>Nome do Evento *</Label>
                <Input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Festa de Verão 2025"
                  className="mt-1"
                />
              </div>

              <div>
                <Label>Descrição</Label>
                <Textarea
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Descrição do evento..."
                  rows={3}
                  className="mt-1"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Tema</Label>
                  <Select value={form.theme} onValueChange={(v) => setForm({ ...form, theme: v })}>
                    <SelectTrigger className="mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {THEMES.map(t => (
                        <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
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

              <div className="border-t border-borderSubtle pt-4">
                <h4 className="font-semibold text-textPrimary mb-3">Recompensas</h4>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label>Bônus de Entrada (JC)</Label>
                    <Input
                      type="number"
                      value={form.joinBonusJC}
                      onChange={(e) => setForm({ ...form, joinBonusJC: parseInt(e.target.value) || 0 })}
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label>Completar: JC</Label>
                    <Input
                      type="number"
                      value={form.completionJC}
                      onChange={(e) => setForm({ ...form, completionJC: parseInt(e.target.value) || 0 })}
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <Label>Completar: XP</Label>
                    <Input
                      type="number"
                      value={form.completionXP}
                      onChange={(e) => setForm({ ...form, completionXP: parseInt(e.target.value) || 0 })}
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
                  disabled={!form.name || !form.startDate || !form.endDate || createMutation.isPending}
                >
                  {createMutation.isPending ? 'Criando...' : 'Criar Evento'}
                </JButton>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </PageShell>
  );
}

function EventCard({ event, onDelete, isEnded }) {
  return (
    <GlassCard hover>
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-lg bg-pink-500/10">
            <Sparkles className="w-5 h-5 text-pink-400" />
          </div>
          <div>
            <h4 className="font-semibold text-textPrimary">{event.name}</h4>
            <JBadge variant="secondary" size="sm">{event.theme}</JBadge>
          </div>
        </div>
        <JButton variant="ghost" size="sm" onClick={onDelete}>
          <Trash2 className="w-4 h-4 text-red-400" />
        </JButton>
      </div>

      <p className="text-sm text-textSecondary mb-4 line-clamp-2">{event.description}</p>

      <div className="space-y-2 text-sm mb-4">
        <div className="flex justify-between">
          <span className="text-textSecondary">Participantes</span>
          <span className="text-textPrimary">{event.participants_count || 0}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-textSecondary">Completaram</span>
          <span className="text-emerald-400">{event.completions_count || 0}</span>
        </div>
      </div>

      <div className="pt-3 border-t border-borderSubtle text-xs text-textSecondary">
        <p>{moment(event.starts_at).format('DD/MM/YY')} - {moment(event.ends_at).format('DD/MM/YY')}</p>
      </div>
    </GlassCard>
  );
}