import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Lock, Plus, Edit2, Trash2, Upload, X, Eye, Heart, Crown
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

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
import { exclusiveContentService } from "@/components/services/ExclusiveContentService";

const CONTENT_TYPES = [
  { value: 'video', label: 'Vídeo' },
  { value: 'music', label: 'Música' },
  { value: 'image', label: 'Imagem' },
  { value: 'document', label: 'Documento' },
  { value: 'other', label: 'Outro' },
];

const ACCESS_TYPES = [
  { value: 'fanclub', label: 'Membros do Fan Club' },
  { value: 'nft_holder', label: 'Holders de NFT' },
  { value: 'badge_holder', label: 'Holders de Badge' },
];

const emptyForm = {
  title: '',
  description: '',
  contentType: 'video',
  fileUrl: '',
  thumbnailUrl: '',
  accessType: 'fanclub',
  requiredTier: '',
  requiredNFTCollection: '',
};

export default function ArtistExclusiveContent() {
  const [user, setUser] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [uploading, setUploading] = useState(false);
  const queryClient = useQueryClient();

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  const { data: content = [] } = useQuery({
    queryKey: ['artist-exclusive-content', user?.email],
    queryFn: () => exclusiveContentService.getArtistContent(user.email),
    enabled: !!user?.email,
  });

  const { data: fanClub } = useQuery({
    queryKey: ['artist-fanclub', user?.email],
    queryFn: async () => {
      const clubs = await base44.entities.FanClub.filter({ artist_id: user.email });
      return clubs[0];
    },
    enabled: !!user?.email,
  });

  const createMutation = useMutation({
    mutationFn: () => exclusiveContentService.createContent(user.email, form),
    onSuccess: () => {
      queryClient.invalidateQueries(['artist-exclusive-content']);
      setShowModal(false);
      setForm(emptyForm);
      toast.success('Conteúdo criado!');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (contentId) => exclusiveContentService.deleteContent(contentId, user.email),
    onSuccess: () => {
      queryClient.invalidateQueries(['artist-exclusive-content']);
      toast.success('Conteúdo deletado!');
    },
  });

  const handleUploadFile = async (file, fieldName) => {
    setUploading(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      setForm({ ...form, [fieldName]: file_url });
      toast.success('Arquivo enviado!');
    } catch (err) {
      toast.error('Erro no upload');
    }
    setUploading(false);
  };

  return (
    <PageShell
      title="Conteúdo Exclusivo"
      subtitle="Gerencie conteúdo VIP para seus fãs"
      actions={
        <JButton onClick={() => setShowModal(true)} glow>
          <Plus className="w-4 h-4 mr-2" />
          Adicionar Conteúdo
        </JButton>
      }
    >
      <div className="space-y-6">
        <GlassBanner
          icon={Crown}
          title="Área VIP"
          subtitle={`${content.length} itens exclusivos criados`}
          gradient="from-purple-500/20 via-pink-500/10 to-transparent"
          iconColor="text-purple-400"
          iconBg="bg-purple-500/20"
        />

        {content.length === 0 ? (
          <GlassCard className="text-center py-12">
            <Lock className="w-12 h-12 text-gray-600 mx-auto mb-4" />
            <p className="text-textSecondary">Nenhum conteúdo exclusivo ainda</p>
            <JButton onClick={() => setShowModal(true)} className="mt-4">
              <Plus className="w-4 h-4 mr-2" />
              Criar Primeiro Conteúdo
            </JButton>
          </GlassCard>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {content.map((item, idx) => (
              <ContentCard
                key={item.id}
                content={item}
                index={idx}
                onDelete={() => deleteMutation.mutate(item.id)}
              />
            ))}
          </div>
        )}

        <Dialog open={showModal} onOpenChange={setShowModal}>
          <DialogContent className="bg-surface border-borderSubtle max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-textPrimary">Adicionar Conteúdo Exclusivo</DialogTitle>
            </DialogHeader>

            <div className="space-y-4 mt-4">
              <div>
                <Label>Título *</Label>
                <Input
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="Título do conteúdo..."
                  className="mt-1"
                />
              </div>

              <div>
                <Label>Descrição</Label>
                <Textarea
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Descrição..."
                  rows={3}
                  className="mt-1"
                />
              </div>

              <div>
                <Label>Tipo de Conteúdo</Label>
                <Select value={form.contentType} onValueChange={(v) => setForm({ ...form, contentType: v })}>
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CONTENT_TYPES.map(t => (
                      <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>Arquivo do Conteúdo *</Label>
                <div className="mt-1 border-2 border-dashed border-borderSubtle rounded-xl p-4 text-center relative">
                  {form.fileUrl ? (
                    <div className="flex items-center justify-between">
                      <p className="text-sm text-textPrimary truncate flex-1">{form.fileUrl.split('/').pop()}</p>
                      <button
                        onClick={() => setForm({ ...form, fileUrl: '' })}
                        className="p-1 bg-red-500 rounded"
                      >
                        <X className="w-3 h-3 text-white" />
                      </button>
                    </div>
                  ) : (
                    <div className="text-textSecondary">
                      {uploading ? (
                        <div className="animate-spin w-6 h-6 mx-auto mb-2 border-2 border-primary border-t-transparent rounded-full" />
                      ) : (
                        <Upload className="w-6 h-6 mx-auto mb-2 opacity-50" />
                      )}
                      <p className="text-sm">{uploading ? 'Enviando...' : 'Clique para upload'}</p>
                    </div>
                  )}
                  <input
                    type="file"
                    className="absolute inset-0 opacity-0 cursor-pointer"
                    onChange={(e) => e.target.files?.[0] && handleUploadFile(e.target.files[0], 'fileUrl')}
                  />
                </div>
              </div>

              <div>
                <Label>Thumbnail (opcional)</Label>
                <div className="mt-1 border-2 border-dashed border-borderSubtle rounded-xl p-4 text-center relative">
                  {form.thumbnailUrl ? (
                    <div className="relative inline-block">
                      <img src={form.thumbnailUrl} alt="" className="max-h-32 rounded-lg" />
                      <button
                        onClick={() => setForm({ ...form, thumbnailUrl: '' })}
                        className="absolute -top-2 -right-2 p-1 bg-red-500 rounded-full"
                      >
                        <X className="w-3 h-3 text-white" />
                      </button>
                    </div>
                  ) : (
                    <div className="text-textSecondary">
                      <Upload className="w-6 h-6 mx-auto mb-2 opacity-50" />
                      <p className="text-sm">Upload thumbnail</p>
                    </div>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    className="absolute inset-0 opacity-0 cursor-pointer"
                    onChange={(e) => e.target.files?.[0] && handleUploadFile(e.target.files[0], 'thumbnailUrl')}
                  />
                </div>
              </div>

              <div>
                <Label>Tipo de Acesso *</Label>
                <Select value={form.accessType} onValueChange={(v) => setForm({ ...form, accessType: v })}>
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ACCESS_TYPES.map(t => (
                      <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {form.accessType === 'fanclub' && fanClub && (
                <div>
                  <Label>Tier Necessário (opcional)</Label>
                  <Select value={form.requiredTier} onValueChange={(v) => setForm({ ...form, requiredTier: v })}>
                    <SelectTrigger className="mt-1">
                      <SelectValue placeholder="Qualquer tier" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={null}>Qualquer tier</SelectItem>
                      {fanClub.tiers?.map((tier, idx) => (
                        <SelectItem key={idx} value={tier.name}>{tier.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}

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
                  onClick={() => createMutation.mutate()}
                  disabled={!form.title || !form.fileUrl || createMutation.isPending}
                >
                  {createMutation.isPending ? 'Criando...' : 'Criar Conteúdo'}
                </JButton>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </PageShell>
  );
}

function ContentCard({ content, index, onDelete }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.03 }}
    >
      <GlassCard hover>
        <div className="relative aspect-video rounded-lg bg-gradient-to-br from-purple-500/20 to-pink-500/20 overflow-hidden mb-3">
          {content.thumbnail_url ? (
            <img src={content.thumbnail_url} alt={content.title} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <Lock className="w-12 h-12 text-gray-600" />
            </div>
          )}
        </div>

        <div className="mb-3">
          <h4 className="font-semibold text-textPrimary truncate">{content.title}</h4>
          <div className="flex items-center gap-2 mt-1">
            <JBadge variant="secondary" size="sm">{content.content_type}</JBadge>
            <JBadge variant="info" size="sm">{content.access_type}</JBadge>
          </div>
        </div>

        <div className="flex items-center gap-3 mb-3 text-xs text-textSecondary">
          <span className="flex items-center gap-1">
            <Eye className="w-3 h-3" />
            {content.views_count || 0}
          </span>
          <span className="flex items-center gap-1">
            <Heart className="w-3 h-3" />
            {content.likes_count || 0}
          </span>
        </div>

        <JButton
          variant="danger"
          size="sm"
          className="w-full"
          onClick={onDelete}
        >
          <Trash2 className="w-4 h-4 mr-2" />
          Deletar
        </JButton>
      </GlassCard>
    </motion.div>
  );
}