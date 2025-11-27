import React, { useState, useRef, useCallback } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { 
  Sparkles, Save, Download, Copy, RotateCcw, Eye, Upload, Lock,
  ShieldAlert, Loader2, Trash2, FolderOpen, LayoutGrid, Palette,
  Layers, Settings2, Award, ShoppingBag, Maximize2, ZoomIn, ZoomOut,
  Undo, Redo, Image as ImageIcon, MousePointer, Move
} from "lucide-react";
import PageShell from "@/components/ui/PageShell";
import JCard, { JCardHeader, JCardTitle, JCardContent } from "@/components/ui/JCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import { SlideUp } from "@/components/ui/FadeIn";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

// Editor Components
import ColorPicker from "@/components/nft-lab/editor/ColorPicker";
import EffectsPanel from "@/components/nft-lab/editor/EffectsPanel";
import BorderPanel from "@/components/nft-lab/editor/BorderPanel";
import LayersPanel from "@/components/nft-lab/editor/LayersPanel";
import CertificateEditor from "@/components/nft-lab/editor/CertificateEditor";

// Cards - Estilo v0-nft-card-generator
import BasicCard from "@/components/nft-lab/cards/BasicCard";
import HolographicCard from "@/components/nft-lab/cards/HolographicCard";
import PremiumCard from "@/components/nft-lab/cards/PremiumCard";
import TraditionalCard from "@/components/nft-lab/cards/TraditionalCard";
import PassTicket from "@/components/nft-lab/cards/PassTicket";

// Templates antigos
import PremiumBlackDeck from "@/components/nft-lab/templates/PremiumBlackDeck";
import SportsCard from "@/components/nft-lab/templates/SportsCard";
import LocationPinCard from "@/components/nft-lab/templates/LocationPinCard";
import CharacterCard from "@/components/nft-lab/templates/CharacterCard";
import VegasTicketCard from "@/components/nft-lab/templates/VegasTicketCard";

const TEMPLATES = [
  { id: "basic", name: "Básico", icon: "🎨", component: BasicCard, category: "cards" },
  { id: "holographic", name: "Holográfico", icon: "✨", component: HolographicCard, category: "cards" },
  { id: "premium", name: "Premium", icon: "👑", component: PremiumCard, category: "cards" },
  { id: "traditional", name: "Tradicional", icon: "♠️", component: TraditionalCard, category: "cards" },
  { id: "pass", name: "Pass VIP", icon: "🎫", component: PassTicket, category: "cards" },
  { id: "premium-black-deck", name: "Black Deck", icon: "🃏", component: PremiumBlackDeck, category: "special" },
  { id: "sports-card", name: "Sports Card", icon: "⚽", component: SportsCard, category: "special" },
  { id: "location-pin", name: "Location Pin", icon: "📍", component: LocationPinCard, category: "special" },
  { id: "character-card", name: "Character", icon: "👤", component: CharacterCard, category: "special" },
  { id: "vegas-ticket", name: "Vegas Ticket", icon: "🎰", component: VegasTicketCard, category: "special" },
];

const NftCardLab = () => {
  // State
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [cardData, setCardData] = useState({});
  const [cardConfig, setCardConfig] = useState({
    holographyEnabled: true,
    holographyIntensity: 0.8,
    glowEnabled: true,
    glowIntensity: 0.5,
    parallaxEnabled: true,
    flipEnabled: true,
    glareEnabled: true,
  });
  const [borderConfig, setBorderConfig] = useState({
    cardShape: "rounded",
    borderRadius: 16,
    borderWidth: 1,
    borderStyle: "solid",
  });
  const [certificate, setCertificate] = useState({
    purpose: "nft",
    ownerName: "",
    nftId: "#0001",
    edition: "1 of 100",
    collection: "Premium Collection",
  });
  const [layers, setLayers] = useState([]);
  const [selectedLayerId, setSelectedLayerId] = useState(null);
  const [zoom, setZoom] = useState(100);
  const [isFlipped, setIsFlipped] = useState(false);
  const [activeTab, setActiveTab] = useState("template");
  const [savedDesigns, setSavedDesigns] = useState([]);
  const [uploading, setUploading] = useState(false);

  const queryClient = useQueryClient();
  const canvasRef = useRef(null);

  // Auth
  const { data: user } = useQuery({
    queryKey: ['current-user'],
    queryFn: () => base44.auth.me(),
  });

  const { data: profiles = [] } = useQuery({
    queryKey: ['user-profile', user?.email],
    queryFn: () => base44.entities.Profile.filter({ created_by: user?.email }),
    enabled: !!user?.email,
  });
  const profile = profiles[0];

  const isAdmin = user?.role === 'admin';
  const isOfficialArtist = profile?.persona_type === 'artist' && profile?.is_official_artist === true;
  const canCreate = isAdmin || isOfficialArtist;

  // Handlers
  const handleDataChange = (key, value) => {
    setCardData(prev => ({ ...prev, [key]: value }));
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      handleDataChange('imageUrl', file_url);
      toast.success("Imagem enviada!");
    } catch (err) {
      toast.error("Erro ao enviar imagem");
    }
    setUploading(false);
  };

  const handleSave = async () => {
    try {
      const design = await base44.entities.CardDesign.create({
        name: cardData.title || cardData.characterName || cardData.eventName || "Untitled Design",
        template_id: selectedTemplate,
        purpose: certificate.purpose,
        card_data: cardData,
        card_config: cardConfig,
        border_config: borderConfig,
        certificate,
        layers,
        artist_id: user?.email,
        status: "draft",
      });
      setSavedDesigns(prev => [...prev, design]);
      toast.success("Design salvo na base de dados!");
    } catch (err) {
      toast.error("Erro ao salvar design");
    }
  };

  const handleDownload = () => {
    const designJson = JSON.stringify({
      template: selectedTemplate,
      data: cardData,
      config: cardConfig,
      border: borderConfig,
      certificate,
      layers,
    }, null, 2);

    const blob = new Blob([designJson], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nft-card-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Design exportado!");
  };

  const handleDelete = () => {
    setSelectedTemplate(null);
    setCardData({});
    setLayers([]);
    toast.info("Design resetado");
  };

  const TemplateComponent = selectedTemplate ? TEMPLATES.find(t => t.id === selectedTemplate)?.component : null;

  // Access restriction
  if (!canCreate) {
    return (
      <PageShell title="NFT Card Lab" subtitle="Editor Premium de Cards NFT">
        <JCard className="p-12 text-center">
          <ShieldAlert className="h-16 w-16 mx-auto mb-4 text-amber-500" />
          <h2 className="text-2xl font-bold text-textPrimary mb-2">Acesso Restrito</h2>
          <p className="text-textSecondary mb-6 max-w-md mx-auto">
            O NFT Card Lab é exclusivo para administradores e artistas oficiais verificados.
          </p>
          <JBadge variant="warning" size="lg">
            <Lock className="h-4 w-4 mr-2" />
            Requer Verificação de Artista
          </JBadge>
        </JCard>
      </PageShell>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Top Toolbar */}
      <div className="sticky top-0 z-20 bg-surface/95 backdrop-blur-sm border-b border-borderSubtle px-4 py-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <h1 className="font-bold text-textPrimary flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-primary" />
              NFT Card Lab
            </h1>
            <div className="hidden md:flex items-center gap-1 text-xs text-textSecondary">
              <span>Template:</span>
              <span className="text-textPrimary font-medium">
                {selectedTemplate ? TEMPLATES.find(t => t.id === selectedTemplate)?.name : "Nenhum"}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Zoom Controls */}
            <div className="hidden md:flex items-center gap-1 bg-surfaceAlt rounded-lg px-2 py-1">
              <button onClick={() => setZoom(Math.max(50, zoom - 10))} className="p-1 hover:bg-surface rounded">
                <ZoomOut className="w-4 h-4 text-textSecondary" />
              </button>
              <span className="text-xs text-textSecondary w-10 text-center">{zoom}%</span>
              <button onClick={() => setZoom(Math.min(150, zoom + 10))} className="p-1 hover:bg-surface rounded">
                <ZoomIn className="w-4 h-4 text-textSecondary" />
              </button>
            </div>

            <div className="h-6 w-px bg-borderSubtle mx-2" />

            <JButton variant="ghost" size="sm" onClick={handleDelete}>
              <Trash2 className="w-4 h-4" />
            </JButton>
            <JButton variant="outline" size="sm" onClick={handleDownload}>
              <Download className="w-4 h-4 mr-1" />
              Exportar
            </JButton>
            <JButton size="sm" onClick={handleSave} glow>
              <Save className="w-4 h-4 mr-1" />
              Salvar
            </JButton>
          </div>
        </div>
      </div>

      <div className="flex h-[calc(100vh-57px)]">
        {/* Left Sidebar - Templates & Layers */}
        <div className="w-64 border-r border-borderSubtle bg-surface/50 overflow-y-auto p-4 space-y-4">
          {/* Cards NFT */}
          <div>
            <h3 className="text-xs font-semibold text-textSecondary uppercase tracking-wider mb-3">
              Cards NFT
            </h3>
            <div className="grid grid-cols-2 gap-2">
              {TEMPLATES.filter(t => t.category === "cards").map((template) => (
                <button
                  key={template.id}
                  onClick={() => {
                    setSelectedTemplate(template.id);
                    setCardData({});
                  }}
                  className={cn(
                    "flex flex-col items-center gap-1 p-3 rounded-lg border transition-all",
                    selectedTemplate === template.id
                      ? "border-primary bg-primary/10"
                      : "border-borderSubtle bg-surface hover:border-primary/50"
                  )}
                >
                  <span className="text-2xl">{template.icon}</span>
                  <span className="text-[10px] text-textSecondary text-center leading-tight">
                    {template.name}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Templates Especiais */}
          <div>
            <h3 className="text-xs font-semibold text-textSecondary uppercase tracking-wider mb-3">
              Especiais
            </h3>
            <div className="grid grid-cols-2 gap-2">
              {TEMPLATES.filter(t => t.category === "special").map((template) => (
                <button
                  key={template.id}
                  onClick={() => {
                    setSelectedTemplate(template.id);
                    setCardData({});
                  }}
                  className={cn(
                    "flex flex-col items-center gap-1 p-3 rounded-lg border transition-all",
                    selectedTemplate === template.id
                      ? "border-primary bg-primary/10"
                      : "border-borderSubtle bg-surface hover:border-primary/50"
                  )}
                >
                  <span className="text-2xl">{template.icon}</span>
                  <span className="text-[10px] text-textSecondary text-center leading-tight">
                    {template.name}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Layers */}
          <LayersPanel
            layers={layers}
            selectedLayerId={selectedLayerId}
            onReorder={setLayers}
            onSelect={(layer) => setSelectedLayerId(layer.id)}
            onAdd={(layer) => setLayers(prev => [...prev, layer])}
            onDelete={(layer) => setLayers(prev => prev.filter(l => l.id !== layer.id))}
            onDuplicate={(layer) => setLayers(prev => [...prev, { ...layer, id: `${layer.type}-${Date.now()}` }])}
            onToggleVisibility={(layer) => setLayers(prev => prev.map(l => 
              l.id === layer.id ? { ...l, visible: !l.visible } : l
            ))}
            onToggleLock={(layer) => setLayers(prev => prev.map(l => 
              l.id === layer.id ? { ...l, locked: !l.locked } : l
            ))}
          />
        </div>

        {/* Main Canvas */}
        <div className="flex-1 bg-backgroundAlt overflow-auto p-8">
          <div 
            ref={canvasRef}
            className="min-h-full flex items-center justify-center"
            style={{ transform: `scale(${zoom / 100})`, transformOrigin: 'center center' }}
          >
            {selectedTemplate && TemplateComponent ? (
              ["basic", "holographic", "premium", "traditional", "pass"].includes(selectedTemplate) ? (
                <TemplateComponent
                  name={cardData.name || "Cosmic Explorer #4721"}
                  collection={cardData.collection || "Space Odyssey Collection"}
                  rarity={cardData.rarity || "Legendary"}
                  price={cardData.price || "2.5 ETH"}
                  edition={cardData.edition || "1/100"}
                  imageUrl={cardData.imageUrl || ""}
                  videoUrl={cardData.videoUrl || ""}
                  attributes={cardData.attributes || []}
                  suit={cardData.suit || "spades"}
                  number={cardData.number || "A"}
                  primaryColor={cardData.primaryColor || "#FFD700"}
                  secondaryColor={cardData.secondaryColor || "#000000"}
                  holoSticker={cardConfig.holographyEnabled !== false}
                  eventDate={cardData.eventDate || "31 Dez 2025"}
                  venue={cardData.venue || "Arena Premium"}
                />
              ) : (
                <TemplateComponent
                  data={cardData}
                  config={{ ...cardConfig, ...borderConfig }}
                  certificate={certificate}
                  size="xl"
                  interactive={true}
                  onFlip={setIsFlipped}
                />
              )
            ) : (
              <div className="text-center">
                <LayoutGrid className="w-16 h-16 text-textSecondary/20 mx-auto mb-4" />
                <p className="text-textSecondary">Selecione um template para começar</p>
              </div>
            )}
          </div>
        </div>

        {/* Right Sidebar - Properties */}
        <div className="w-80 border-l border-borderSubtle bg-surface/50 overflow-y-auto">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="h-full flex flex-col">
            <TabsList className="w-full justify-start rounded-none border-b border-borderSubtle bg-transparent px-2 pt-2">
              <TabsTrigger value="template" className="text-xs data-[state=active]:bg-primary/10">
                <Settings2 className="w-3 h-3 mr-1" />
                Conteúdo
              </TabsTrigger>
              <TabsTrigger value="style" className="text-xs data-[state=active]:bg-primary/10">
                <Palette className="w-3 h-3 mr-1" />
                Estilo
              </TabsTrigger>
              <TabsTrigger value="effects" className="text-xs data-[state=active]:bg-primary/10">
                <Sparkles className="w-3 h-3 mr-1" />
                Efeitos
              </TabsTrigger>
              <TabsTrigger value="certificate" className="text-xs data-[state=active]:bg-primary/10">
                <Award className="w-3 h-3 mr-1" />
                Cert.
              </TabsTrigger>
            </TabsList>

            <div className="flex-1 overflow-y-auto p-4">
              <TabsContent value="template" className="mt-0 space-y-4">
                {/* Cards NFT - campos universais */}
                {["basic", "holographic", "premium", "traditional", "pass"].includes(selectedTemplate) && (
                  <>
                    <div>
                      <Label className="text-xs">Nome do NFT</Label>
                      <Input
                        value={cardData.name || ""}
                        onChange={(e) => handleDataChange("name", e.target.value)}
                        placeholder="Cosmic Explorer #4721"
                        className="mt-1 h-8 text-xs"
                      />
                    </div>
                    <div>
                      <Label className="text-xs">Coleção</Label>
                      <Input
                        value={cardData.collection || ""}
                        onChange={(e) => handleDataChange("collection", e.target.value)}
                        placeholder="Space Odyssey Collection"
                        className="mt-1 h-8 text-xs"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <Label className="text-xs">Raridade</Label>
                        <Select
                          value={cardData.rarity || "Legendary"}
                          onValueChange={(v) => handleDataChange("rarity", v)}
                        >
                          <SelectTrigger className="mt-1 h-8 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Common">Common</SelectItem>
                            <SelectItem value="Uncommon">Uncommon</SelectItem>
                            <SelectItem value="Rare">Rare</SelectItem>
                            <SelectItem value="Epic">Epic</SelectItem>
                            <SelectItem value="Legendary">Legendary</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label className="text-xs">Preço</Label>
                        <Input
                          value={cardData.price || ""}
                          onChange={(e) => handleDataChange("price", e.target.value)}
                          placeholder="2.5 ETH"
                          className="mt-1 h-8 text-xs"
                        />
                      </div>
                    </div>
                    <div>
                      <Label className="text-xs">Edição</Label>
                      <Input
                        value={cardData.edition || ""}
                        onChange={(e) => handleDataChange("edition", e.target.value)}
                        placeholder="1/100"
                        className="mt-1 h-8 text-xs"
                      />
                    </div>
                    <div>
                      <Label className="text-xs">Imagem / Vídeo</Label>
                      <div className="mt-1">
                        <label className="flex items-center gap-2 p-3 border border-dashed border-borderSubtle rounded-lg cursor-pointer hover:border-primary/50 transition-colors">
                          <Upload className="w-4 h-4 text-textSecondary" />
                          <span className="text-xs text-textSecondary">
                            {uploading ? "Enviando..." : "Upload de mídia"}
                          </span>
                          <input type="file" accept="image/*,video/*" className="hidden" onChange={handleImageUpload} />
                        </label>
                        {cardData.imageUrl && (
                          <div className="mt-2 p-2 bg-surfaceAlt rounded-lg">
                            <img src={cardData.imageUrl} alt="" className="h-16 object-contain mx-auto rounded" />
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Campos específicos do Traditional */}
                    {selectedTemplate === "traditional" && (
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <Label className="text-xs">Naipe</Label>
                          <div className="grid grid-cols-4 gap-1 mt-1">
                            {[
                              { id: "spades", icon: "♠", color: "text-white" },
                              { id: "hearts", icon: "♥", color: "text-red-500" },
                              { id: "diamonds", icon: "♦", color: "text-red-500" },
                              { id: "clubs", icon: "♣", color: "text-white" },
                            ].map((suit) => (
                              <button
                                key={suit.id}
                                onClick={() => handleDataChange("suit", suit.id)}
                                className={cn(
                                  "w-full h-10 rounded-lg border text-xl transition-all",
                                  cardData.suit === suit.id
                                    ? "border-primary bg-primary/10"
                                    : "border-borderSubtle bg-surface hover:border-primary/50",
                                  suit.color
                                )}
                              >
                                {suit.icon}
                              </button>
                            ))}
                          </div>
                        </div>
                        <div>
                          <Label className="text-xs">Número</Label>
                          <Select
                            value={cardData.number || "A"}
                            onValueChange={(v) => handleDataChange("number", v)}
                          >
                            <SelectTrigger className="mt-1 h-8 text-xs">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"].map(n => (
                                <SelectItem key={n} value={n}>{n}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    )}

                    {/* Campos específicos do Premium */}
                    {selectedTemplate === "premium" && (
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <Label className="text-xs">Cor Primária</Label>
                          <Input
                            type="color"
                            value={cardData.primaryColor || "#FFD700"}
                            onChange={(e) => handleDataChange("primaryColor", e.target.value)}
                            className="mt-1 h-8"
                          />
                        </div>
                        <div>
                          <Label className="text-xs">Cor Secundária</Label>
                          <Input
                            type="color"
                            value={cardData.secondaryColor || "#000000"}
                            onChange={(e) => handleDataChange("secondaryColor", e.target.value)}
                            className="mt-1 h-8"
                          />
                        </div>
                      </div>
                    )}

                    {/* Campos específicos do Pass VIP */}
                    {selectedTemplate === "pass" && (
                      <>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <Label className="text-xs">Data do Evento</Label>
                            <Input
                              value={cardData.eventDate || ""}
                              onChange={(e) => handleDataChange("eventDate", e.target.value)}
                              placeholder="31 Dez 2025"
                              className="mt-1 h-8 text-xs"
                            />
                          </div>
                          <div>
                            <Label className="text-xs">Local</Label>
                            <Input
                              value={cardData.venue || ""}
                              onChange={(e) => handleDataChange("venue", e.target.value)}
                              placeholder="Arena Premium"
                              className="mt-1 h-8 text-xs"
                            />
                          </div>
                        </div>
                        <div>
                          <Label className="text-xs">Tier</Label>
                          <Select
                            value={cardData.rarity || "VIP"}
                            onValueChange={(v) => handleDataChange("rarity", v)}
                          >
                            <SelectTrigger className="mt-1 h-8 text-xs">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="GENERAL">General</SelectItem>
                              <SelectItem value="VIP">VIP</SelectItem>
                              <SelectItem value="BACKSTAGE">Backstage</SelectItem>
                              <SelectItem value="PLATINUM">Platinum</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </>
                    )}
                  </>
                )}

                {/* Template-specific fields - Special templates */}
                {selectedTemplate === "premium-black-deck" && (
                  <>
                    <div>
                      <Label className="text-xs">Título</Label>
                      <Input
                        value={cardData.title || ""}
                        onChange={(e) => handleDataChange("title", e.target.value)}
                        placeholder="JESTFLY"
                        className="mt-1 h-8 text-xs"
                      />
                    </div>
                    <div>
                      <Label className="text-xs">Subtítulo</Label>
                      <Input
                        value={cardData.subtitle || ""}
                        onChange={(e) => handleDataChange("subtitle", e.target.value)}
                        placeholder="PREMIUM COLLECTION"
                        className="mt-1 h-8 text-xs"
                      />
                    </div>
                    <div>
                      <Label className="text-xs">Símbolo Central</Label>
                      <div className="grid grid-cols-6 gap-2 mt-1">
                        {["♠", "♥", "♦", "♣", "★", "✦", "♛", "⚡"].map((sym) => (
                          <button
                            key={sym}
                            onClick={() => handleDataChange("centerSymbol", sym)}
                            className={cn(
                              "w-10 h-10 rounded-lg border text-xl transition-all",
                              cardData.centerSymbol === sym
                                ? "border-primary bg-primary/10"
                                : "border-borderSubtle bg-surface hover:border-primary/50"
                            )}
                          >
                            {sym}
                          </button>
                        ))}
                      </div>
                    </div>
                    <ColorPicker
                      label="Cor do Naipe"
                      value={cardData.suitColor}
                      onChange={(v) => handleDataChange("suitColor", v)}
                      showGradients
                    />
                  </>
                )}

                {selectedTemplate === "sports-card" && (
                  <>
                    <div>
                      <Label className="text-xs">Nome do Atleta</Label>
                      <Input
                        value={cardData.athleteName || ""}
                        onChange={(e) => handleDataChange("athleteName", e.target.value)}
                        placeholder="PLAYER NAME"
                        className="mt-1 h-8 text-xs"
                      />
                    </div>
                    <div>
                      <Label className="text-xs">Time</Label>
                      <Input
                        value={cardData.teamName || ""}
                        onChange={(e) => handleDataChange("teamName", e.target.value)}
                        placeholder="TEAM"
                        className="mt-1 h-8 text-xs"
                      />
                    </div>
                    <div>
                      <Label className="text-xs">Esporte</Label>
                      <div className="grid grid-cols-5 gap-2 mt-1">
                        {["⚽", "🏀", "🎾", "🏈", "⚾", "🏒", "🏐", "🎱", "🥊", "⛳"].map((icon) => (
                          <button
                            key={icon}
                            onClick={() => handleDataChange("sportIcon", icon)}
                            className={cn(
                              "w-10 h-10 rounded-lg border text-xl transition-all",
                              cardData.sportIcon === icon
                                ? "border-primary bg-primary/10"
                                : "border-borderSubtle bg-surface hover:border-primary/50"
                            )}
                          >
                            {icon}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <Label className="text-xs">Foto do Atleta</Label>
                      <div className="mt-1">
                        <label className="flex items-center gap-2 p-3 border border-dashed border-borderSubtle rounded-lg cursor-pointer hover:border-primary/50 transition-colors">
                          <Upload className="w-4 h-4 text-textSecondary" />
                          <span className="text-xs text-textSecondary">
                            {uploading ? "Enviando..." : "Upload de imagem"}
                          </span>
                          <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                        </label>
                      </div>
                    </div>
                  </>
                )}

                {selectedTemplate === "character-card" && (
                  <>
                    <div>
                      <Label className="text-xs">Nome do Personagem</Label>
                      <Input
                        value={cardData.characterName || ""}
                        onChange={(e) => handleDataChange("characterName", e.target.value)}
                        placeholder="HERO"
                        className="mt-1 h-8 text-xs"
                      />
                    </div>
                    <div>
                      <Label className="text-xs">Título</Label>
                      <Input
                        value={cardData.title || ""}
                        onChange={(e) => handleDataChange("title", e.target.value)}
                        placeholder="The Legendary"
                        className="mt-1 h-8 text-xs"
                      />
                    </div>
                    <div>
                      <Label className="text-xs">Imagem do Personagem (PNG)</Label>
                      <div className="mt-1">
                        <label className="flex items-center gap-2 p-3 border border-dashed border-borderSubtle rounded-lg cursor-pointer hover:border-primary/50 transition-colors">
                          <ImageIcon className="w-4 h-4 text-textSecondary" />
                          <span className="text-xs text-textSecondary">
                            {uploading ? "Enviando..." : "Upload PNG com transparência"}
                          </span>
                          <input 
                            type="file" 
                            accept="image/png" 
                            className="hidden" 
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              setUploading(true);
                              try {
                                const { file_url } = await base44.integrations.Core.UploadFile({ file });
                                handleDataChange('characterImage', file_url);
                                toast.success("Imagem enviada!");
                              } catch { toast.error("Erro ao enviar"); }
                              setUploading(false);
                            }} 
                          />
                        </label>
                        {cardData.characterImage && (
                          <div className="mt-2 p-2 bg-surfaceAlt rounded-lg">
                            <img src={cardData.characterImage} alt="" className="h-20 object-contain mx-auto" />
                          </div>
                        )}
                      </div>
                    </div>
                  </>
                )}

                {selectedTemplate === "vegas-ticket" && (
                  <>
                    <div>
                      <Label className="text-xs">Nome do Evento</Label>
                      <Input
                        value={cardData.eventName || ""}
                        onChange={(e) => handleDataChange("eventName", e.target.value)}
                        placeholder="JESTFLY LIVE"
                        className="mt-1 h-8 text-xs"
                      />
                    </div>
                    <div>
                      <Label className="text-xs">Local</Label>
                      <Input
                        value={cardData.venue || ""}
                        onChange={(e) => handleDataChange("venue", e.target.value)}
                        placeholder="MGM GRAND ARENA"
                        className="mt-1 h-8 text-xs"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <Label className="text-xs">Data</Label>
                        <Input
                          value={cardData.date || ""}
                          onChange={(e) => handleDataChange("date", e.target.value)}
                          placeholder="DEC 31, 2024"
                          className="mt-1 h-8 text-xs"
                        />
                      </div>
                      <div>
                        <Label className="text-xs">Hora</Label>
                        <Input
                          value={cardData.time || ""}
                          onChange={(e) => handleDataChange("time", e.target.value)}
                          placeholder="10:00 PM"
                          className="mt-1 h-8 text-xs"
                        />
                      </div>
                    </div>
                    <div>
                      <Label className="text-xs">Tier</Label>
                      <Select
                        value={cardData.tier || "VIP"}
                        onValueChange={(v) => handleDataChange("tier", v)}
                      >
                        <SelectTrigger className="mt-1 h-8 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="GENERAL">General</SelectItem>
                          <SelectItem value="VIP">VIP</SelectItem>
                          <SelectItem value="BACKSTAGE">Backstage</SelectItem>
                          <SelectItem value="PLATINUM">Platinum</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label className="text-xs">Foto do Evento</Label>
                      <div className="mt-1">
                        <label className="flex items-center gap-2 p-3 border border-dashed border-borderSubtle rounded-lg cursor-pointer hover:border-primary/50 transition-colors">
                          <Upload className="w-4 h-4 text-textSecondary" />
                          <span className="text-xs text-textSecondary">Upload de imagem</span>
                          <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                        </label>
                      </div>
                    </div>
                  </>
                )}

                {selectedTemplate === "location-pin" && (
                  <>
                    <div>
                      <Label className="text-xs">Nome do Local</Label>
                      <Input
                        value={cardData.locationName || ""}
                        onChange={(e) => handleDataChange("locationName", e.target.value)}
                        placeholder="TOKYO"
                        className="mt-1 h-8 text-xs"
                      />
                    </div>
                    <div>
                      <Label className="text-xs">País</Label>
                      <Input
                        value={cardData.country || ""}
                        onChange={(e) => handleDataChange("country", e.target.value)}
                        placeholder="JAPAN"
                        className="mt-1 h-8 text-xs"
                      />
                    </div>
                    <div>
                      <Label className="text-xs">Coordenadas</Label>
                      <Input
                        value={cardData.coordinates || ""}
                        onChange={(e) => handleDataChange("coordinates", e.target.value)}
                        placeholder="35.6762° N, 139.6503° E"
                        className="mt-1 h-8 text-xs"
                      />
                    </div>
                    <div>
                      <Label className="text-xs">Tagline</Label>
                      <Input
                        value={cardData.tagline || ""}
                        onChange={(e) => handleDataChange("tagline", e.target.value)}
                        placeholder="Where Dreams Come Alive"
                        className="mt-1 h-8 text-xs"
                      />
                    </div>
                    <ColorPicker
                      label="Cor do Holograma"
                      value={cardData.holographyColor}
                      onChange={(v) => handleDataChange("holographyColor", v)}
                    />
                  </>
                )}

                {!selectedTemplate && (
                  <div className="text-center py-12 text-textSecondary text-sm">
                    Selecione um template para ver as opções de edição
                  </div>
                )}
              </TabsContent>

              <TabsContent value="style" className="mt-0">
                <BorderPanel config={borderConfig} onChange={setBorderConfig} />
              </TabsContent>

              <TabsContent value="effects" className="mt-0">
                <EffectsPanel config={cardConfig} onChange={setCardConfig} />
              </TabsContent>

              <TabsContent value="certificate" className="mt-0">
                <CertificateEditor certificate={certificate} onChange={setCertificate} />
              </TabsContent>
            </div>
          </Tabs>
        </div>
      </div>
    </div>
  );
};

export default NftCardLab;