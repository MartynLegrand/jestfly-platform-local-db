import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Tag, Plus, Edit2, Trash2, Copy, Percent, Calendar,
  DollarSign, TrendingUp, Eye, EyeOff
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
import { Switch } from "@/components/ui/switch";

const emptyForm = {
  code: '',
  description: '',
  discountType: 'percentage',
  discountValue: 10,
  minPurchase: 0,
  maxDiscount: null,
  usageLimit: null,
  validFrom: '',
  validUntil: '',
  isActive: true,
};

export default function AdminDiscountCodes() {
  const [showModal, setShowModal] = useState(false);
  const [editingCode, setEditingCode] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const queryClient = useQueryClient();

  const { data: codes = [], isLoading } = useQuery({
    queryKey: ['discount-codes'],
    queryFn: () => base44.entities.DiscountCode.list('-created_date'),
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.DiscountCode.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries(['discount-codes']);
      setShowModal(false);
      setForm(emptyForm);
      toast.success('Código criado!');
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.DiscountCode.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['discount-codes']);
      setShowModal(false);
      setEditingCode(null);
      setForm(emptyForm);
      toast.success('Código atualizado!');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.DiscountCode.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['discount-codes']);
      toast.success('Código deletado!');
    },
  });

  const handleSubmit = () => {
    const data = {
      code: form.code.toUpperCase(),
      description: form.description,
      discount_type: form.discountType,
      discount_value: parseFloat(form.discountValue),
      min_purchase: parseFloat(form.minPurchase) || 0,
      max_discount: form.maxDiscount ? parseFloat(form.maxDiscount) : null,
      usage_limit: form.usageLimit ? parseInt(form.usageLimit) : null,
      usage_count: 0,
      valid_from: form.validFrom || null,
      valid_until: form.validUntil || null,
      is_active: form.isActive,
    };

    if (editingCode) {
      updateMutation.mutate({ id: editingCode.id, data });
    } else {
      createMutation.mutate(data);
    }
  };

  const handleEdit = (code) => {
    setEditingCode(code);
    setForm({
      code: code.code,
      description: code.description || '',
      discountType: code.discount_type,
      discountValue: code.discount_value,
      minPurchase: code.min_purchase || 0,
      maxDiscount: code.max_discount,
      usageLimit: code.usage_limit,
      validFrom: code.valid_from || '',
      validUntil: code.valid_until || '',
      isActive: code.is_active,
    });
    setShowModal(true);
  };

  const handleCopyCode = (code) => {
    navigator.clipboard.writeText(code);
    toast.success('Código copiado!');
  };

  const activeCodes = codes.filter(c => c.is_active);
  const inactiveCodes = codes.filter(c => !c.is_active);

  return (
    <PageShell
      title="Códigos de Desconto"
      subtitle="Gerencie cupons promocionais da loja"
      actions={
        <JButton onClick={() => { setEditingCode(null); setForm(emptyForm); setShowModal(true); }} glow>
          <Plus className="w-4 h-4 mr-2" />
          Criar Código
        </JButton>
      }
    >
      <div className="space-y-6">
        <GlassBanner
          icon={Tag}
          title="Cupons Promocionais"
          subtitle={`${activeCodes.length} códigos ativos`}
          gradient="from-emerald-500/20 via-cyan-500/10 to-transparent"
          iconColor="text-emerald-400"
          iconBg="bg-emerald-500/20"
        />

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {activeCodes.map(code => (
            <DiscountCodeCard
              key={code.id}
              code={code}
              onEdit={() => handleEdit(code)}
              onDelete={() => deleteMutation.mutate(code.id)}
              onCopy={() => handleCopyCode(code.code)}
            />
          ))}
        </div>

        {inactiveCodes.length > 0 && (
          <>
            <h3 className="text-lg font-semibold text-textPrimary mt-8">Códigos Inativos</h3>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4 opacity-60">
              {inactiveCodes.map(code => (
                <DiscountCodeCard
                  key={code.id}
                  code={code}
                  onEdit={() => handleEdit(code)}
                  onDelete={() => deleteMutation.mutate(code.id)}
                />
              ))}
            </div>
          </>
        )}

        {codes.length === 0 && !isLoading && (
          <GlassCard className="text-center py-12">
            <Tag className="w-12 h-12 text-gray-600 mx-auto mb-4" />
            <p className="text-textSecondary">Nenhum código criado</p>
            <JButton onClick={() => setShowModal(true)} className="mt-4">
              <Plus className="w-4 h-4 mr-2" />
              Criar Primeiro Código
            </JButton>
          </GlassCard>
        )}

        <Dialog open={showModal} onOpenChange={setShowModal}>
          <DialogContent className="bg-surface border-borderSubtle max-w-2xl">
            <DialogHeader>
              <DialogTitle className="text-textPrimary">
                {editingCode ? 'Editar Código' : 'Criar Código de Desconto'}
              </DialogTitle>
            </DialogHeader>

            <div className="space-y-4 mt-4">
              <div>
                <Label>Código *</Label>
                <Input
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                  placeholder="PROMO2024"
                  className="mt-1 font-mono"
                />
              </div>

              <div>
                <Label>Descrição</Label>
                <Textarea
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Descrição interna do código..."
                  rows={2}
                  className="mt-1"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Tipo de Desconto</Label>
                  <Select
                    value={form.discountType}
                    onValueChange={(v) => setForm({ ...form, discountType: v })}
                  >
                    <SelectTrigger className="mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="percentage">Porcentagem (%)</SelectItem>
                      <SelectItem value="fixed">Valor Fixo (JC)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Valor do Desconto *</Label>
                  <Input
                    type="number"
                    value={form.discountValue}
                    onChange={(e) => setForm({ ...form, discountValue: e.target.value })}
                    placeholder={form.discountType === 'percentage' ? '10' : '50'}
                    className="mt-1"
                  />
                  <p className="text-xs text-textSecondary mt-1">
                    {form.discountType === 'percentage' ? 'Porcentagem de desconto' : 'Valor fixo em JC'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Compra Mínima (JC)</Label>
                  <Input
                    type="number"
                    value={form.minPurchase}
                    onChange={(e) => setForm({ ...form, minPurchase: e.target.value })}
                    placeholder="0"
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label>Desconto Máximo (JC)</Label>
                  <Input
                    type="number"
                    value={form.maxDiscount || ''}
                    onChange={(e) => setForm({ ...form, maxDiscount: e.target.value || null })}
                    placeholder="Ilimitado"
                    className="mt-1"
                  />
                </div>
              </div>

              <div>
                <Label>Limite de Uso</Label>
                <Input
                  type="number"
                  value={form.usageLimit || ''}
                  onChange={(e) => setForm({ ...form, usageLimit: e.target.value || null })}
                  placeholder="Ilimitado"
                  className="mt-1"
                />
                <p className="text-xs text-textSecondary mt-1">
                  Deixe em branco para uso ilimitado
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Válido de</Label>
                  <Input
                    type="datetime-local"
                    value={form.validFrom}
                    onChange={(e) => setForm({ ...form, validFrom: e.target.value })}
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label>Válido até</Label>
                  <Input
                    type="datetime-local"
                    value={form.validUntil}
                    onChange={(e) => setForm({ ...form, validUntil: e.target.value })}
                    className="mt-1"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between p-3 rounded-lg bg-backgroundAlt">
                <div>
                  <Label>Código Ativo</Label>
                  <p className="text-xs text-textSecondary">Usuários podem usar este código</p>
                </div>
                <Switch
                  checked={form.isActive}
                  onCheckedChange={(checked) => setForm({ ...form, isActive: checked })}
                />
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
                  disabled={!form.code || !form.discountValue || createMutation.isPending || updateMutation.isPending}
                >
                  {editingCode ? 'Atualizar' : 'Criar Código'}
                </JButton>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </PageShell>
  );
}

function DiscountCodeCard({ code, onEdit, onDelete, onCopy }) {
  const isExpired = code.valid_until && new Date(code.valid_until) < new Date();
  const isLimited = code.usage_limit && code.usage_count >= code.usage_limit;

  return (
    <GlassCard hover className={cn(
      isExpired || isLimited ? "opacity-50" : ""
    )}>
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-lg bg-emerald-500/10">
            <Tag className="w-5 h-5 text-emerald-400" />
          </div>
          <div>
            <p className="font-bold text-textPrimary font-mono">{code.code}</p>
            {code.description && (
              <p className="text-xs text-textSecondary">{code.description}</p>
            )}
          </div>
        </div>
        {code.is_active ? (
          <JBadge variant="success" size="sm">Ativo</JBadge>
        ) : (
          <JBadge variant="secondary" size="sm">Inativo</JBadge>
        )}
      </div>

      <div className="space-y-2 text-sm mb-4">
        <div className="flex items-center justify-between">
          <span className="text-textSecondary">Desconto</span>
          <span className="text-textPrimary font-medium">
            {code.discount_type === 'percentage' 
              ? `${code.discount_value}%` 
              : `${code.discount_value} JC`}
          </span>
        </div>

        {code.min_purchase > 0 && (
          <div className="flex items-center justify-between">
            <span className="text-textSecondary">Compra mínima</span>
            <span className="text-textPrimary">{code.min_purchase} JC</span>
          </div>
        )}

        {code.usage_limit && (
          <div className="flex items-center justify-between">
            <span className="text-textSecondary">Usos</span>
            <span className="text-textPrimary">
              {code.usage_count || 0} / {code.usage_limit}
            </span>
          </div>
        )}

        {code.valid_until && (
          <div className="flex items-center justify-between">
            <span className="text-textSecondary">Expira em</span>
            <span className={cn(
              "text-textPrimary",
              isExpired && "text-red-400"
            )}>
              {moment(code.valid_until).format('DD/MM/YYYY')}
            </span>
          </div>
        )}
      </div>

      <div className="flex gap-2">
        <JButton
          variant="secondary"
          size="sm"
          className="flex-1"
          onClick={onCopy}
        >
          <Copy className="w-4 h-4 mr-1" />
          Copiar
        </JButton>
        <JButton
          variant="secondary"
          size="sm"
          onClick={onEdit}
        >
          <Edit2 className="w-4 h-4" />
        </JButton>
        <JButton
          variant="danger"
          size="sm"
          onClick={onDelete}
        >
          <Trash2 className="w-4 h-4" />
        </JButton>
      </div>
    </GlassCard>
  );
}