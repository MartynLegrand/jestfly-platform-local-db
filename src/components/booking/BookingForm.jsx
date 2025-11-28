import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  Calendar, Clock, User, Mail, FileText, 
  CreditCard, AlertCircle, Check, Loader2
} from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import JButton from '@/components/ui/JButton';
import GlassCard from '@/components/ui/GlassCard';
import JBadge from '@/components/ui/JBadge';

export default function BookingForm({
  artist,
  selectedSlot,
  userBalance = 0,
  onSubmit,
  onCancel,
  isSubmitting,
}) {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    notes: '',
  });

  const hasEnoughBalance = userBalance >= (selectedSlot?.price || 0);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!selectedSlot || !hasEnoughBalance) return;
    onSubmit({ ...formData, slot_id: selectedSlot.id });
  };

  if (!selectedSlot) return null;

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      className="space-y-4"
    >
      {/* Summary */}
      <GlassCard>
        <h4 className="font-semibold text-white mb-4">Resumo da Reserva</h4>

        <div className="space-y-3">
          {/* Artist */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-purple-500/20 flex items-center justify-center">
              {artist?.avatar_url ? (
                <img src={artist.avatar_url} alt="" className="w-full h-full rounded-full object-cover" />
              ) : (
                <User className="h-5 w-5 text-purple-400" />
              )}
            </div>
            <div>
              <p className="font-medium text-white">{artist?.display_name || 'Artista'}</p>
              <p className="text-xs text-gray-500">Artista</p>
            </div>
          </div>

          {/* Date & Time */}
          <div className="flex items-center gap-3 p-3 rounded-lg bg-white/5">
            <Calendar className="h-5 w-5 text-purple-400" />
            <div>
              <p className="text-sm text-white">
                {format(new Date(selectedSlot.date), "EEEE, d 'de' MMMM", { locale: ptBR })}
              </p>
              <p className="text-xs text-gray-500">
                {selectedSlot.start_time} - {selectedSlot.end_time} ({selectedSlot.duration_minutes}min)
              </p>
            </div>
          </div>

          {/* Type */}
          <div className="flex items-center gap-3 p-3 rounded-lg bg-white/5">
            <Clock className="h-5 w-5 text-blue-400" />
            <div>
              <p className="text-sm text-white capitalize">{selectedSlot.slot_type}</p>
              <p className="text-xs text-gray-500">Tipo de sessão</p>
            </div>
          </div>

          {/* Price */}
          <div className="flex items-center justify-between p-4 rounded-lg bg-gradient-to-r from-purple-500/10 to-blue-500/10 border border-purple-500/20">
            <div className="flex items-center gap-3">
              <CreditCard className="h-5 w-5 text-purple-400" />
              <span className="text-white">Total</span>
            </div>
            <span className="text-2xl font-bold text-purple-400">
              {selectedSlot.price} JC
            </span>
          </div>

          {/* Balance Warning */}
          {!hasEnoughBalance && (
            <div className="flex items-center gap-2 p-3 rounded-lg bg-red-500/10 border border-red-500/20">
              <AlertCircle className="h-5 w-5 text-red-400" />
              <div>
                <p className="text-sm text-red-400">Saldo insuficiente</p>
                <p className="text-xs text-gray-500">
                  Você tem {userBalance} JC. Precisa de {selectedSlot.price} JC.
                </p>
              </div>
            </div>
          )}
        </div>
      </GlassCard>

      {/* Form */}
      <GlassCard>
        <h4 className="font-semibold text-white mb-4">Detalhes da Reserva</h4>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label>Título / Assunto</Label>
            <Input
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              placeholder="Ex: Consultoria de carreira"
              className="bg-white/5 border-white/10"
              required
            />
          </div>

          <div>
            <Label>Descrição</Label>
            <Textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Descreva o que você gostaria de discutir..."
              className="bg-white/5 border-white/10"
              rows={3}
            />
          </div>

          <div>
            <Label>Notas Adicionais (opcional)</Label>
            <Textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder="Informações extras..."
              className="bg-white/5 border-white/10"
              rows={2}
            />
          </div>

          <div className="flex gap-3 pt-4">
            <JButton
              type="button"
              variant="ghost"
              onClick={onCancel}
              className="flex-1"
            >
              Cancelar
            </JButton>
            <JButton
              type="submit"
              glow
              disabled={!hasEnoughBalance || isSubmitting || !formData.title}
              className="flex-1"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Reservando...
                </>
              ) : (
                <>
                  <Check className="h-4 w-4 mr-2" />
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