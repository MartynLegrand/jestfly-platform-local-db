import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Calendar, Clock, User, MessageSquare, Coins, Check } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cn } from '@/lib/utils';

import GlassCard from '@/components/ui/GlassCard';
import JButton from '@/components/ui/JButton';
import JBadge from '@/components/ui/JBadge';
import JAvatar from '@/components/ui/JAvatar';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';

const TYPE_LABELS = {
  consultation: 'Consultoria',
  performance: 'Performance',
  collaboration: 'Colaboração',
  interview: 'Entrevista',
  custom: 'Outro',
};

export default function BookingForm({
  slot,
  artist,
  onSubmit,
  onCancel,
  isLoading = false,
}) {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    notes: '',
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({
      ...formData,
      slot_id: slot.id,
    });
  };

  if (!slot) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      {/* Slot Summary */}
      <GlassCard>
        <h3 className="font-semibold text-white mb-4">Resumo da Reserva</h3>
        
        <div className="space-y-4">
          {/* Artist info */}
          {artist && (
            <div className="flex items-center gap-3 p-3 rounded-xl bg-white/5">
              <JAvatar src={artist.avatar_url} fallback={artist.display_name} />
              <div>
                <p className="font-medium text-white">{artist.display_name}</p>
                <p className="text-sm text-gray-400">Artista</p>
              </div>
            </div>
          )}

          {/* Date & Time */}
          <div className="grid grid-cols-2 gap-4">
            <div className="flex items-center gap-3 p-3 rounded-xl bg-white/5">
              <div className="w-10 h-10 rounded-lg bg-purple-500/20 flex items-center justify-center">
                <Calendar className="h-5 w-5 text-purple-400" />
              </div>
              <div>
                <p className="text-xs text-gray-500">Data</p>
                <p className="font-medium text-white">
                  {format(new Date(slot.date), "dd 'de' MMMM", { locale: ptBR })}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 rounded-xl bg-white/5">
              <div className="w-10 h-10 rounded-lg bg-blue-500/20 flex items-center justify-center">
                <Clock className="h-5 w-5 text-blue-400" />
              </div>
              <div>
                <p className="text-xs text-gray-500">Horário</p>
                <p className="font-medium text-white">
                  {slot.start_time} - {slot.end_time}
                </p>
              </div>
            </div>
          </div>

          {/* Type & Price */}
          <div className="flex items-center justify-between p-3 rounded-xl bg-white/5">
            <div className="flex items-center gap-2">
              <JBadge variant="secondary">
                {TYPE_LABELS[slot.slot_type] || slot.slot_type}
              </JBadge>
              <span className="text-sm text-gray-500">
                {slot.duration_minutes} minutos
              </span>
            </div>
            {slot.price > 0 && (
              <div className="flex items-center gap-1 text-amber-400 font-semibold">
                <Coins className="h-4 w-4" />
                {slot.price} JC
              </div>
            )}
          </div>
        </div>
      </GlassCard>

      {/* Form */}
      <GlassCard>
        <h3 className="font-semibold text-white mb-4">Detalhes do Pedido</h3>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="title">Título da Reserva *</Label>
            <Input
              id="title"
              placeholder="Ex: Consultoria de Carreira Musical"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="bg-white/5 border-white/10"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Descrição</Label>
            <Textarea
              id="description"
              placeholder="Descreva o que você gostaria de discutir ou trabalhar..."
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="bg-white/5 border-white/10 min-h-[100px]"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Notas adicionais</Label>
            <Textarea
              id="notes"
              placeholder="Informações extras para o artista..."
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              className="bg-white/5 border-white/10"
              rows={3}
            />
          </div>

          {/* Price summary */}
          {slot.price > 0 && (
            <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20">
              <div className="flex items-center justify-between">
                <span className="text-gray-400">Total a pagar</span>
                <span className="text-xl font-bold text-amber-400 flex items-center gap-2">
                  <Coins className="h-5 w-5" />
                  {slot.price} JestCoins
                </span>
              </div>
              <p className="text-xs text-gray-500 mt-2">
                O valor será cobrado após a confirmação do artista
              </p>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-3 pt-4">
            <JButton
              type="button"
              variant="secondary"
              className="flex-1"
              onClick={onCancel}
              disabled={isLoading}
            >
              Cancelar
            </JButton>
            <JButton
              type="submit"
              className="flex-1 gap-2"
              disabled={isLoading || !formData.title.trim()}
              glow
            >
              {isLoading ? (
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                  className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full"
                />
              ) : (
                <>
                  <Check className="h-4 w-4" />
                  Confirmar Reserva
                </>
              )}
            </JButton>
          </div>
        </form>
      </GlassCard>
    </motion.div>
  );
}