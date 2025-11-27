import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { 
  Copy, Save, Sparkles, RotateCcw, Wand2, Loader2, Upload, 
  FileJson, Download, Eye, Grid, Award, Lock, ShieldAlert,
  Palette, Settings2, Image as ImageIcon
} from "lucide-react";
import PageShell, { SectionBlock } from "@/components/ui/PageShell";
import JCard, { JCardHeader, JCardTitle, JCardDescription, JCardContent } from "@/components/ui/JCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import { SlideUp, SlideInRight } from "@/components/ui/FadeIn";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import NFTCardRenderer, { formatJestCoin, jestCoinToBRL } from "@/components/nft/NFTCardRenderer";
import CertificateRenderer from "@/components/nft/CertificateRenderer";
import TemplateUploadModal from "@/components/nft/TemplateUploadModal";
import WalletCard from "@/components/wallet/WalletCard";
import { getOrCreateWallet, addNFTToWallet, formatJC } from "@/components/wallet/WalletService";
import { logAuditEvent, AuditActions } from "@/components/audit/AuditLogger";
import { cn } from "@/lib/utils";

const RARITY_OPTIONS = [
  { value: "common", label: "Comum", color: "text-slate-400" },
  { value: "uncommon", label: "Incomum", color: "text-emerald-400" },
  { value: "rare", label: "Raro", color: "text-blue-400" },
  { value: "epic", label: "Épico", color: "text-purple-400" },
  { value: "legendary", label: "Lendário", color: "text-amber-400" },
];

const TYPE_OPTIONS = [
  { value: "artwork", label: "Artwork" },
  { value: "music", label: "Música" },
  { value: "collectible", label: "Colecionável" },
  { value: "access_pass", label: "Access Pass" },
  { value: "membership", label: "Membership" },
];

const defaultNFT = {
  name: "Cosmic Dreams #001",
  description: "Uma jornada através do cosmos digital",
  image_url: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=600&q=80",
  token_type: "collectible",
  rarity: "rare",
  edition: 1,
  total_editions: 100,
  price: 0.25, // 0.25 JC = 250 BRL
  is_for_sale: false,
  metadata: {
    attributes: [],
  }
};

export default function ArtistNftGenerator() {
  const [nft, setNft] = useState(defaultNFT);
  const [previewMode, setPreviewMode] = useState('card');
  const [showTemplateModal, setShowTemplateModal] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [attrKey, setAttrKey] = useState('');
  const [attrValue, setAttrValue] = useState('');
  const [generatingImage, setGeneratingImage] = useState(false);
  const queryClient = useQueryClient();

  // Buscar usuário atual
  const { data: user } = useQuery({
    queryKey: ['current-user'],
    queryFn: () => base44.auth.me(),
  });

  // Buscar perfil
  const { data: profiles = [] } = useQuery({
    queryKey: ['user-profile', user?.email],
    queryFn: () => base44.entities.Profile.filter({ created_by: user?.email }),
    enabled: !!user?.email,
  });
  const profile = profiles[0];

  // Buscar carteira
  const { data: wallet, isLoading: loadingWallet } = useQuery({
    queryKey: ['user-wallet', user?.email],
    queryFn: () => getOrCreateWallet(user.email),
    enabled: !!user?.email,
  });

  // Buscar templates
  const { data: templates = [] } = useQuery({
    queryKey: ['nft-templates'],
    queryFn: () => base44.entities.NFTCardTemplate.filter({ is_active: true }),
  });

  // Verificar se pode criar NFTs (admin ou artista oficial)
  const isAdmin = user?.role === 'admin';
  const isOfficialArtist = profile?.persona_type === 'artist' && profile?.is_official_artist === true;
  const canCreateNFT = isAdmin || isOfficialArtist;

  // Gerar imagem com AI
  const handleGenerateImage = async () => {
    setGeneratingImage(true);
    try {
      const prompt = `Digital NFT art: ${nft.name}. ${nft.description}. Style: futuristic, cyberpunk, neon, high quality, detailed, vibrant colors, 4k resolution.`;
      const { url } = await base44.integrations.Core.GenerateImage({ prompt });
      handleChange('image_url', url);
      toast.success("Imagem gerada!");
    } catch (err) {
      toast.error("Erro ao gerar imagem");
    }
    setGeneratingImage(false);
  };

  // Salvar NFT
  const saveMutation = useMutation({
    mutationFn: async () => {
      const token = await base44.entities.JestToken.create({
        ...nft,
        artist_id: user?.email,
        artist_name: profile?.display_name || user?.full_name,
        owner_id: user?.email,
        owner_name: profile?.display_name || user?.full_name,
      });
      
      // Adicionar à carteira do criador
      if (wallet) {
        await addNFTToWallet(wallet.id, token.id, true);
      }
      
      // Adicionar automaticamente à biblioteca de mídia
      await base44.entities.MediaFile.create({
        name: nft.name,
        type: 'nft_card',
        url: nft.image_url,
        source: 'nft_generator',
        linked_nft_id: token.id,
        nft_config: {
          rarity: nft.rarity,
          interactive: true,
          effects: true,
        },
        thumbnail_url: nft.image_url,
        tags: ['nft', nft.rarity, nft.token_type],
      });
      
      // Audit log
      await logAuditEvent(AuditActions.CREATE_NFT, {
        entityType: 'JestToken',
        entityId: token.id,
        details: {
          name: nft.name,
          rarity: nft.rarity,
          price: nft.price,
        },
        persona: isAdmin ? 'admin' : 'artist'
      });
      
      return token;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['artist-tokens']);
      queryClient.invalidateQueries(['user-wallet']);
      queryClient.invalidateQueries(['admin-media']);
      toast.success("NFT criado e adicionado à biblioteca!");
    },
    onError: () => toast.error("Erro ao criar NFT")
  });

  const handleChange = (field, value) => {
    setNft(prev => ({ ...prev, [field]: value }));
  };

  const handleAddAttribute = () => {
    if (!attrKey.trim() || !attrValue.trim()) return;
    const attrs = [...(nft.metadata?.attributes || [])];
    attrs.push({ trait: attrKey, value: attrValue });
    setNft(prev => ({ 
      ...prev, 
      metadata: { ...prev.metadata, attributes: attrs } 
    }));
    setAttrKey('');
    setAttrValue('');
  };

  const handleRemoveAttribute = (index) => {
    const attrs = [...(nft.metadata?.attributes || [])];
    attrs.splice(index, 1);
    setNft(prev => ({ 
      ...prev, 
      metadata: { ...prev.metadata, attributes: attrs } 
    }));
  };

  const handleCopyJson = () => {
    navigator.clipboard.writeText(JSON.stringify(nft, null, 2));
    toast.success("JSON copiado!");
  };

  const handleDownloadJson = () => {
    const blob = new Blob([JSON.stringify(nft, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${nft.name.replace(/\s+/g, '_')}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("JSON baixado!");
  };

  const handleReset = () => {
    setNft(defaultNFT);
    toast.info("Resetado para padrão");
  };

  // Se não pode criar, mostrar mensagem
  if (!canCreateNFT) {
    return (
      <PageShell title="NFT Card Lab" subtitle="Gerador de JestTokens">
        <JCard className="p-12 text-center">
          <ShieldAlert className="h-16 w-16 mx-auto mb-4 text-amber-500" />
          <h2 className="text-2xl font-bold text-textPrimary mb-2">
            Acesso Restrito
          </h2>
          <p className="text-textSecondary mb-6 max-w-md mx-auto">
            Apenas administradores e artistas oficiais verificados podem criar NFTs.
            {profile?.persona_type === 'artist' && !profile?.is_official_artist && (
              <span className="block mt-2 text-amber-500">
                Seu perfil de artista ainda não foi verificado. Aguarde a aprovação de um moderador.
              </span>
            )}
          </p>
          <JBadge variant="warning" size="lg">
            <Lock className="h-4 w-4 mr-2" />
            {profile?.persona_type === 'artist' ? 'Aguardando Verificação' : 'Requer Selo de Artista Oficial'}
          </JBadge>
        </JCard>
      </PageShell>
    );
  }

  return (
    <PageShell
      title="NFT Card Lab"
      subtitle="Crie JestTokens únicos e certificados"
      maxWidth="full"
      actions={
        <JButton variant="outline" onClick={() => setShowTemplateModal(true)}>
          <Upload className="h-4 w-4 mr-2" />
          Upload Design
        </JButton>
      }
    >
      <div className="grid xl:grid-cols-3 gap-6">
        {/* Coluna 1: Formulário */}
        <div className="xl:col-span-2 space-y-6">
          <Tabs defaultValue="details" className="w-full">
            <TabsList className="bg-surface border border-borderSubtle mb-4">
              <TabsTrigger value="details" className="data-[state=active]:bg-primary data-[state=active]:text-white">
                <Settings2 className="h-4 w-4 mr-2" />
                Detalhes
              </TabsTrigger>
              <TabsTrigger value="media" className="data-[state=active]:bg-primary data-[state=active]:text-white">
                <ImageIcon className="h-4 w-4 mr-2" />
                Mídia
              </TabsTrigger>
              <TabsTrigger value="attributes" className="data-[state=active]:bg-primary data-[state=active]:text-white">
                <Palette className="h-4 w-4 mr-2" />
                Atributos
              </TabsTrigger>
              <TabsTrigger value="pricing" className="data-[state=active]:bg-primary data-[state=active]:text-white">
                <Sparkles className="h-4 w-4 mr-2" />
                Preço & Venda
              </TabsTrigger>
            </TabsList>

            {/* Tab: Detalhes */}
            <TabsContent value="details">
              <JCard>
                <JCardHeader>
                  <JCardTitle>Informações do Token</JCardTitle>
                </JCardHeader>
                <JCardContent className="space-y-4">
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <Label>Nome do Token *</Label>
                      <Input
                        value={nft.name}
                        onChange={(e) => handleChange('name', e.target.value)}
                        placeholder="Cosmic Dreams #001"
                        className="mt-1"
                      />
                    </div>
                    <div>
                      <Label>Tipo</Label>
                      <Select
                        value={nft.token_type}
                        onValueChange={(value) => handleChange('token_type', value)}
                      >
                        <SelectTrigger className="mt-1">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {TYPE_OPTIONS.map((opt) => (
                            <SelectItem key={opt.value} value={opt.value}>
                              {opt.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div>
                    <Label>Descrição</Label>
                    <Textarea
                      value={nft.description}
                      onChange={(e) => handleChange('description', e.target.value)}
                      placeholder="Uma descrição detalhada do seu NFT..."
                      className="mt-1"
                      rows={3}
                    />
                  </div>

                  <div className="grid md:grid-cols-3 gap-4">
                    <div>
                      <Label>Raridade</Label>
                      <Select
                        value={nft.rarity}
                        onValueChange={(value) => handleChange('rarity', value)}
                      >
                        <SelectTrigger className="mt-1">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {RARITY_OPTIONS.map((opt) => (
                            <SelectItem key={opt.value} value={opt.value}>
                              <span className={opt.color}>{opt.label}</span>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Edição</Label>
                      <Input
                        type="number"
                        value={nft.edition}
                        onChange={(e) => handleChange('edition', parseInt(e.target.value) || 1)}
                        min={1}
                        className="mt-1"
                      />
                    </div>
                    <div>
                      <Label>Total de Edições</Label>
                      <Input
                        type="number"
                        value={nft.total_editions}
                        onChange={(e) => handleChange('total_editions', parseInt(e.target.value) || 1)}
                        min={1}
                        className="mt-1"
                      />
                    </div>
                  </div>
                </JCardContent>
              </JCard>
            </TabsContent>

            {/* Tab: Mídia */}
            <TabsContent value="media">
              <JCard>
                <JCardHeader>
                  <JCardTitle>Artwork</JCardTitle>
                  <JCardDescription>Imagem principal do NFT</JCardDescription>
                </JCardHeader>
                <JCardContent className="space-y-4">
                  <div>
                    <Label>URL da Imagem</Label>
                    <div className="flex gap-2 mt-1">
                      <Input
                        value={nft.image_url}
                        onChange={(e) => handleChange('image_url', e.target.value)}
                        placeholder="https://..."
                        className="flex-1"
                      />
                      <JButton 
                        variant="outline" 
                        onClick={handleGenerateImage}
                        disabled={generatingImage}
                      >
                        {generatingImage ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Wand2 className="h-4 w-4" />
                        )}
                      </JButton>
                    </div>
                    <p className="text-xs text-textSecondary mt-1">
                      Clique na varinha para gerar imagem com AI
                    </p>
                  </div>

                  {nft.image_url && (
                    <div className="p-4 rounded-lg bg-backgroundAlt border border-borderSubtle">
                      <img 
                        src={nft.image_url} 
                        alt="Preview" 
                        className="w-full max-h-64 object-contain rounded-lg"
                      />
                    </div>
                  )}
                </JCardContent>
              </JCard>
            </TabsContent>

            {/* Tab: Atributos */}
            <TabsContent value="attributes">
              <JCard>
                <JCardHeader>
                  <JCardTitle>Atributos Personalizados</JCardTitle>
                  <JCardDescription>Adicione propriedades únicas ao seu NFT</JCardDescription>
                </JCardHeader>
                <JCardContent className="space-y-4">
                  <div className="flex gap-2">
                    <Input
                      value={attrKey}
                      onChange={(e) => setAttrKey(e.target.value)}
                      placeholder="Propriedade (ex: Power)"
                      className="flex-1"
                    />
                    <Input
                      value={attrValue}
                      onChange={(e) => setAttrValue(e.target.value)}
                      placeholder="Valor (ex: 95)"
                      className="flex-1"
                      onKeyPress={(e) => e.key === 'Enter' && handleAddAttribute()}
                    />
                    <JButton variant="outline" onClick={handleAddAttribute}>
                      Adicionar
                    </JButton>
                  </div>

                  {nft.metadata?.attributes?.length > 0 && (
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                      {nft.metadata.attributes.map((attr, idx) => (
                        <div 
                          key={idx}
                          className="flex items-center justify-between p-3 rounded-lg bg-backgroundAlt border border-borderSubtle"
                        >
                          <div>
                            <p className="text-xs text-textSecondary">{attr.trait}</p>
                            <p className="text-sm font-medium text-textPrimary">{attr.value}</p>
                          </div>
                          <button 
                            onClick={() => handleRemoveAttribute(idx)}
                            className="text-textSecondary hover:text-red-400"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </JCardContent>
              </JCard>
            </TabsContent>

            {/* Tab: Preço */}
            <TabsContent value="pricing">
              <JCard>
                <JCardHeader>
                  <JCardTitle>Preço e Venda</JCardTitle>
                </JCardHeader>
                <JCardContent className="space-y-4">
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <Label>Preço (JestCoin)</Label>
                      <Input
                        type="number"
                        step="0.0001"
                        value={nft.price}
                        onChange={(e) => handleChange('price', parseFloat(e.target.value) || 0)}
                        className="mt-1"
                      />
                      <div className="flex gap-2 mt-2 text-sm text-textSecondary">
                        <span>≈ {jestCoinToBRL(nft.price)}</span>
                        <span>•</span>
                        <span>{formatJestCoin(nft.price)}</span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between p-4 bg-backgroundAlt rounded-lg">
                      <div>
                        <Label>Listar para Venda</Label>
                        <p className="text-xs text-textSecondary">
                          Disponibilizar no marketplace
                        </p>
                      </div>
                      <Switch
                        checked={nft.is_for_sale}
                        onCheckedChange={(checked) => handleChange('is_for_sale', checked)}
                      />
                    </div>
                  </div>

                  {/* Tabela de conversão */}
                  <div className="p-4 rounded-lg bg-surface border border-borderSubtle">
                    <p className="text-sm text-textSecondary mb-3">Referência de Preços:</p>
                    <div className="grid grid-cols-3 gap-4 text-center">
                      <div>
                        <p className="text-xs text-textSecondary">1 JC</p>
                        <p className="text-lg font-bold text-amber-400">R$ 1.000</p>
                      </div>
                      <div>
                        <p className="text-xs text-textSecondary">0.1 JC</p>
                        <p className="text-lg font-bold text-amber-400">R$ 100</p>
                      </div>
                      <div>
                        <p className="text-xs text-textSecondary">0.01 JC</p>
                        <p className="text-lg font-bold text-amber-400">R$ 10</p>
                      </div>
                    </div>
                  </div>
                </JCardContent>
              </JCard>
            </TabsContent>
          </Tabs>

          {/* Ações */}
          <div className="flex flex-wrap gap-3">
            <JButton onClick={handleCopyJson} variant="secondary">
              <Copy className="w-4 h-4 mr-2" />
              Copiar JSON
            </JButton>
            <JButton onClick={handleDownloadJson} variant="secondary">
              <Download className="w-4 h-4 mr-2" />
              Baixar JSON
            </JButton>
            <JButton 
              onClick={() => saveMutation.mutate()} 
              glow 
              disabled={saveMutation.isPending || !nft.name}
            >
              {saveMutation.isPending ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Save className="w-4 h-4 mr-2" />
              )}
              Criar NFT
            </JButton>
            <JButton onClick={handleReset} variant="ghost">
              <RotateCcw className="w-4 h-4 mr-2" />
              Reset
            </JButton>
          </div>
        </div>

        {/* Coluna 2: Preview e Carteira */}
        <div className="space-y-6">
          {/* Carteira */}
          <SlideUp>
            {wallet ? (
              <WalletCard wallet={wallet} showActions={false} />
            ) : loadingWallet ? (
              <JCard className="p-6 text-center">
                <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary" />
              </JCard>
            ) : null}
          </SlideUp>

          {/* Preview */}
          <SlideInRight>
            <JCard variant="glass" className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-textPrimary">Preview</h3>
                <div className="flex gap-1">
                  <button
                    onClick={() => setPreviewMode('card')}
                    className={cn(
                      "p-2 rounded-lg transition-colors",
                      previewMode === 'card' ? "bg-primary text-white" : "bg-surface text-textSecondary"
                    )}
                  >
                    <Grid className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => setPreviewMode('certificate')}
                    className={cn(
                      "p-2 rounded-lg transition-colors",
                      previewMode === 'certificate' ? "bg-primary text-white" : "bg-surface text-textSecondary"
                    )}
                  >
                    <Award className="h-4 w-4" />
                  </button>
                </div>
              </div>
              
              <div className="flex justify-center">
                {previewMode === 'card' ? (
                  <NFTCardRenderer 
                    nft={{
                      ...nft,
                      artist_name: profile?.display_name || user?.full_name || 'Artista',
                    }}
                    template={selectedTemplate}
                    size="lg"
                    interactive={true}
                  />
                ) : (
                  <CertificateRenderer 
                    nft={{
                      ...nft,
                      artist_name: profile?.display_name || user?.full_name || 'Artista',
                    }}
                    template={selectedTemplate}
                    size="default"
                  />
                )}
              </div>

              <p className="text-center text-textSecondary text-xs mt-4">
                Passe o mouse sobre o card para ver o efeito
              </p>
            </JCard>
          </SlideInRight>

          {/* Templates Disponíveis */}
          {templates.length > 0 && (
            <JCard className="p-4">
              <h4 className="font-semibold text-textPrimary mb-3">Templates</h4>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setSelectedTemplate(null)}
                  className={cn(
                    "p-3 rounded-lg border text-left text-sm transition-all",
                    !selectedTemplate 
                      ? "border-primary bg-primary/10 text-primary" 
                      : "border-borderSubtle bg-surface text-textSecondary hover:border-primary/50"
                  )}
                >
                  Padrão
                </button>
                {templates.map(t => (
                  <button
                    key={t.id}
                    onClick={() => setSelectedTemplate(t)}
                    className={cn(
                      "p-3 rounded-lg border text-left text-sm transition-all truncate",
                      selectedTemplate?.id === t.id 
                        ? "border-primary bg-primary/10 text-primary" 
                        : "border-borderSubtle bg-surface text-textSecondary hover:border-primary/50"
                    )}
                  >
                    {t.name}
                  </button>
                ))}
              </div>
            </JCard>
          )}
        </div>
      </div>

      {/* Modal de Upload de Template */}
      <TemplateUploadModal 
        open={showTemplateModal} 
        onOpenChange={setShowTemplateModal}
      />
    </PageShell>
  );
}