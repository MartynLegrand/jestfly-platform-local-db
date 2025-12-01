import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { toast } from "sonner";
import { DragDropContext, Droppable, Draggable } from "@hello-pangea/dnd";
import { 
  Sparkles, Save, Download, Shuffle, Upload, Layers, 
  Plus, Trash2, CheckCircle2, GripVertical, FolderOpen, Eye, Move3D,
  Key, Crown, Star, Gem
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

// Components
import SocialVideoGenerator from "@/components/nft-lab/SocialVideoGenerator";
import Interactive3DPreview from "@/components/nft-lab/Interactive3DPreview";
import ImageEditorModal from "@/components/nft-lab/ImageEditorModal";

// Cards
import BasicCard from "@/components/nft-lab/cards/BasicCard";
import HolographicCard from "@/components/nft-lab/cards/HolographicCard";
import PremiumCard from "@/components/nft-lab/cards/PremiumCard";
import TraditionalCard from "@/components/nft-lab/cards/TraditionalCard";
import PassTicket from "@/components/nft-lab/cards/PassTicket";
import MansionAccessCard from "@/components/nft-lab/cards/MansionAccessCard";

// Coins
import CoinToken3D from "@/components/nft-lab/coins/CoinToken3D";

// Sistema de Selos - Raridade customizável (nome + cor)
// Não mais fixo, usuário define o nome e cor do selo
const DEFAULT_SEALS = [
  { name: 'Common', color: '#6B7280' },
  { name: 'Uncommon', color: '#10B981' },
  { name: 'Rare', color: '#3B82F6' },
  { name: 'Epic', color: '#8B5CF6' },
  { name: 'Legendary', color: '#F59E0B' },
  { name: 'Mythic', color: '#EF4444' },
  { name: 'Divine', color: '#EC4899' },
];

// Legacy support
const RARITY_TIERS = {
  Common: { color: '#6B7280', probability: 50, multiplier: 1 },
  Uncommon: { color: '#10B981', probability: 25, multiplier: 1.5 },
  Rare: { color: '#3B82F6', probability: 15, multiplier: 2 },
  Epic: { color: '#8B5CF6', probability: 8, multiplier: 3 },
  Legendary: { color: '#F59E0B', probability: 2, multiplier: 5 },
};

const NftCardLab = () => {
  const [activeStyle, setActiveStyle] = useState('basic');
  const [saveStatus, setSaveStatus] = useState('idle');
  const [uploading, setUploading] = useState(false);
  const [previewMode, setPreviewMode] = useState('standard'); // standard, 3d
  const [imageEditorOpen, setImageEditorOpen] = useState(false);
  const [imageToEdit, setImageToEdit] = useState(null);
  
  const [cardData, setCardData] = useState({
    // Basic info
    name: 'Cosmic Explorer #4721',
    collection: 'Space Odyssey Collection',
    rarity: 'Legendary',
    rarityColor: '#F59E0B', // Cor customizável do selo
    customRarityName: '', // Nome customizado do selo
    price: '500 JC',
    edition: '1/100',
    imageUrl: '',
    videoUrl: '',
    attributes: [
      { trait: 'Power', value: '95' },
      { trait: 'Speed', value: '88' },
    ],
    lore: '',
    utility: '',
    holoSticker: true,
    // Colors
    primaryColor: '#8B5CF6',
    secondaryColor: '#3B82F6',
    // 3D thickness
    cardThickness: 8,
    // Basic card controls
    glassIntensity: 60,
    borderGlow: 80,
    reflectionSpeed: 3,
    gradientAngle: 135,
    shadowIntensity: 70,
    borderRadius: 20,
    glassDepth: 50,
    parallaxIntensity: 30,
    stickerType: 'holo',
    stickerAnimation: 'spin',
    metallic: false,
    // Holographic controls
    holoIntensity: 80,
    rainbowSpeed: 4,
    sparkleAmount: 60,
    glareIntensity: 70,
    patternType: 'waves',
    chromeEffect: true,
    primaryHue: 280,
    metallicBase: false,
    // Premium controls
    frameColor: '#FFD700',
    frameStyle: 'ornate',
    innerGlow: 60,
    metalType: 'gold',
    embossDepth: 70,
    textureType: 'leather',
    luxuryLevel: 80,
    animationSpeed: 3,
    // Traditional controls - Black Iron
    suit: 'spades',
    number: 'A',
    cardStock: 'metallic',
    cornerStyle: 'classic',
    suitSize: 60,
    borderWidth: 12,
    patternDensity: 50,
    edgeWear: 0,
    holoLetters: true,
    holoIcons: true,
    metalType: 'blackiron', // Black Iron por padrão
    showBorderGlow: false,
    showReflection: false,
    // Mansion Access
    accessLevel: 'VIP',
    innerItemType: 'key',
    innerItemUrl: '',
    cubeSize: 60,
    cubeRotation: true,
    // Pass controls
    passType: 'vip',
    neonIntensity: 70,
    scanlineEffect: true,
    perforationStyle: 'circles',
    orientation: 'vertical',
    eventDate: '25 DEZ 2025',
    venue: 'Arena Premium',
    // Certificate
    certificate: {
      tokenId: '#00001',
      blockchain: 'Ethereum',
      createdAt: '2025',
    },
    hasPhysicalProduct: false,
    productImages: [],
    productDescription: '',
  });

  const { data: user } = useQuery({
    queryKey: ['current-user'],
    queryFn: () => base44.auth.me(),
  });

  const updateField = (field, value) => {
    setCardData(prev => ({ ...prev, [field]: value }));
  };

  const randomizeRarity = () => {
    const rarities = Object.keys(RARITY_TIERS);
    const random = rarities[Math.floor(Math.random() * rarities.length)];
    updateField('rarity', random);
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      if (file.type.startsWith('video/')) {
        updateField('videoUrl', file_url);
        // Gerar thumbnail do vídeo
        generateVideoThumbnail(file, file_url);
      } else {
        updateField('imageUrl', file_url);
        updateField('videoUrl', '');
      }
      toast.success("Mídia enviada!");
    } catch (err) {
      toast.error("Erro ao enviar");
    }
    setUploading(false);
  };

  // Gerar thumbnail a partir do vídeo
  const generateVideoThumbnail = async (videoFile, videoUrl) => {
    try {
      const video = document.createElement('video');
      video.src = URL.createObjectURL(videoFile);
      video.crossOrigin = 'anonymous';
      video.muted = true;
      
      video.onloadeddata = async () => {
        video.currentTime = 1; // Captura frame em 1 segundo
      };
      
      video.onseeked = async () => {
        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        
        canvas.toBlob(async (blob) => {
          if (blob) {
            const thumbnailFile = new File([blob], 'video-thumbnail.jpg', { type: 'image/jpeg' });
            const { file_url } = await base44.integrations.Core.UploadFile({ file: thumbnailFile });
            updateField('imageUrl', file_url);
            toast.success("Thumbnail do vídeo gerada!");
          }
          URL.revokeObjectURL(video.src);
        }, 'image/jpeg', 0.8);
      };
    } catch (err) {
      console.error('Erro ao gerar thumbnail:', err);
    }
  };

  // Upload de imagens do produto físico
  const [uploadingProduct, setUploadingProduct] = useState(false);
  
  const handleProductImageUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploadingProduct(true);
    
    try {
      const uploadPromises = files.map(file => 
        base44.integrations.Core.UploadFile({ file })
      );
      const results = await Promise.all(uploadPromises);
      const newUrls = results.map(r => r.file_url);
      
      setCardData(prev => ({
        ...prev,
        productImages: [...prev.productImages, ...newUrls]
      }));
      toast.success(`${files.length} imagem(ns) adicionada(s)!`);
    } catch (err) {
      toast.error("Erro ao enviar imagens");
    }
    setUploadingProduct(false);
  };

  const removeProductImage = (index) => {
    setCardData(prev => ({
      ...prev,
      productImages: prev.productImages.filter((_, i) => i !== index)
    }));
  };

  const handleSave = async () => {
    setSaveStatus('saving');
    try {
      await base44.entities.CardDesign.create({
        name: cardData.name,
        template_id: activeStyle,
        card_data: cardData,
        artist_id: user?.email,
        status: "draft",
      });
      setSaveStatus('saved');
      toast.success("Card salvo!");
      setTimeout(() => setSaveStatus('idle'), 2000);
    } catch (err) {
      toast.error("Erro ao salvar");
      setSaveStatus('idle');
    }
  };

  const handleExport = () => {
    toast.info("Exportação em desenvolvimento");
  };

  const addAttribute = () => {
    setCardData(prev => ({
      ...prev,
      attributes: [...prev.attributes, { trait: '', value: '' }]
    }));
  };

  const updateAttribute = (index, field, value) => {
    setCardData(prev => ({
      ...prev,
      attributes: prev.attributes.map((attr, i) => 
        i === index ? { ...attr, [field]: value } : attr
      )
    }));
  };

  const removeAttribute = (index) => {
    setCardData(prev => ({
      ...prev,
      attributes: prev.attributes.filter((_, i) => i !== index)
    }));
  };

  const handleAttributeDragEnd = (result) => {
    if (!result.destination) return;
    const items = Array.from(cardData.attributes);
    const [reorderedItem] = items.splice(result.source.index, 1);
    items.splice(result.destination.index, 0, reorderedItem);
    setCardData(prev => ({ ...prev, attributes: items }));
  };

  const getCardProps = () => {
    const base = {
      name: cardData.name,
      collection: cardData.collection,
      rarity: cardData.customRarityName || cardData.rarity,
      rarityColor: cardData.rarityColor,
      price: cardData.price,
      edition: cardData.edition,
      imageUrl: cardData.imageUrl,
      videoUrl: cardData.videoUrl,
      attributes: cardData.attributes,
      holoSticker: cardData.holoSticker,
      primaryColor: cardData.primaryColor,
      secondaryColor: cardData.secondaryColor,
      glassDepth: cardData.glassDepth,
      parallaxIntensity: cardData.parallaxIntensity,
      certificate: cardData.certificate,
      hasPhysicalProduct: cardData.hasPhysicalProduct,
      productImages: cardData.productImages,
      productDescription: cardData.productDescription,
    };

    switch (activeStyle) {
      case 'basic':
        return { ...base, glassIntensity: cardData.glassIntensity, borderGlow: cardData.borderGlow, reflectionSpeed: cardData.reflectionSpeed, gradientAngle: cardData.gradientAngle, shadowIntensity: cardData.shadowIntensity, borderRadius: cardData.borderRadius, stickerType: cardData.stickerType, stickerAnimation: cardData.stickerAnimation, metallic: cardData.metallic };
      case 'holographic':
        return { ...base, holoIntensity: cardData.holoIntensity, rainbowSpeed: cardData.rainbowSpeed, sparkleAmount: cardData.sparkleAmount, glareIntensity: cardData.glareIntensity, patternType: cardData.patternType, chromeEffect: cardData.chromeEffect, primaryHue: cardData.primaryHue, metallicBase: cardData.metallicBase };
      case 'premium':
        return { ...base, frameStyle: cardData.frameStyle, innerGlow: cardData.innerGlow, metalType: cardData.metalType, embossDepth: cardData.embossDepth, textureType: cardData.textureType, luxuryLevel: cardData.luxuryLevel, animationSpeed: cardData.animationSpeed };
      case 'traditional':
        return { ...base, suit: cardData.suit, number: cardData.number, cardStock: cardData.cardStock, cornerStyle: cardData.cornerStyle, suitSize: cardData.suitSize, borderWidth: cardData.borderWidth, patternDensity: cardData.patternDensity, edgeWear: cardData.edgeWear, holoLetters: cardData.holoLetters, holoIcons: cardData.holoIcons, metalType: cardData.metalType, showBorderGlow: cardData.showBorderGlow, showReflection: cardData.showReflection };
      case 'mansion':
        return { 
          ...base, 
          accessLevel: cardData.accessLevel, 
          metalType: cardData.mansionMetalType || 'gold', 
          glowIntensity: cardData.glowIntensity || 80, 
          holoEnabled: cardData.holoEnabled !== false,
          crystalColor: cardData.crystalColor || '#8B5CF6',
          crystalSecondary: cardData.crystalSecondary || '#3B82F6',
          crystalOpacity: cardData.crystalOpacity || 70,
          crystalDensity: cardData.crystalDensity || 30,
          keyImageUrl: cardData.keyImageUrl || '',
          keyScale: cardData.keyScale || 100,
          keyGlow: cardData.keyGlow !== false,
        };
      case 'pass':
        return { ...base, passType: cardData.passType, neonIntensity: cardData.neonIntensity, scanlineEffect: cardData.scanlineEffect, perforationStyle: cardData.perforationStyle, orientation: cardData.orientation, eventDate: cardData.eventDate, venue: cardData.venue };
      default:
        return base;
    }
  };

  const CardComponent = {
    basic: BasicCard,
    holographic: HolographicCard,
    premium: PremiumCard,
    traditional: TraditionalCard,
    pass: PassTicket,
    mansion: MansionAccessCard,
    coin: null, // Handled separately
  }[activeStyle];

  return (
    <div className="min-h-screen bg-[#0a0a0f]">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white mb-2 flex items-center gap-3">
            <Sparkles className="w-8 h-8 text-purple-500" />
            Gerador de NFT Cards
          </h1>
          <p className="text-gray-400">Escolha um estilo e personalize completamente seu card</p>
        </div>

        <div className="grid lg:grid-cols-[480px_1fr] gap-8">
          {/* Card Preview */}
          <div className="flex justify-center items-start lg:sticky lg:top-8">
            <div className="flex flex-col items-center gap-6 w-full">
              {/* Preview Mode Toggle */}
              <div className="flex gap-2 w-full max-w-[400px]">
                <button
                  onClick={() => setPreviewMode('standard')}
                  className={cn(
                    "flex-1 py-2 px-4 rounded-lg text-sm font-medium transition-all flex items-center justify-center gap-2",
                    previewMode === 'standard'
                      ? "bg-purple-600 text-white"
                      : "bg-gray-800 text-gray-400 hover:bg-gray-700"
                  )}
                >
                  <Eye className="w-4 h-4" />
                  Padrão
                </button>
                <button
                  onClick={() => setPreviewMode('3d')}
                  className={cn(
                    "flex-1 py-2 px-4 rounded-lg text-sm font-medium transition-all flex items-center justify-center gap-2",
                    previewMode === '3d'
                      ? "bg-purple-600 text-white"
                      : "bg-gray-800 text-gray-400 hover:bg-gray-700"
                  )}
                >
                  <Move3D className="w-4 h-4" />
                  3D Interativo
                </button>
              </div>

              {/* Standard Preview */}
              {previewMode === 'standard' && (
                <>
                  {activeStyle === 'coin' ? (
                    <div className="flex flex-col items-center gap-6">
                      <CoinToken3D 
                        size={220}
                        metalType={cardData.coinMetalType || 'gold'}
                        centerImageUrl={cardData.coinCenterImage || ''}
                        centerIcon={cardData.coinIcon || '✦'}
                        symbol={cardData.coinSymbol || 'JC'}
                        label={cardData.coinLabel || 'JESTCOIN'}
                        amount={cardData.coinAmount || 1000}
                        glowIntensity={cardData.coinGlow || 100}
                        holoIntensity={cardData.coinHoloIntensity || 100}
                        holoEnabled={cardData.coinHolo !== false}
                        animate={cardData.coinAnimate !== false}
                        rimDepth={cardData.coinRimDepth || 8}
                        edgeNotches={cardData.coinEdgeNotches || 120}
                        interactive={true}
                        editable={true}
                        onCenterImageUpload={async (file) => {
                          const { file_url } = await base44.integrations.Core.UploadFile({ file });
                          updateField('coinCenterImage', file_url);
                        }}
                      />
                    </div>
                  ) : CardComponent ? (
                    <CardComponent {...getCardProps()} />
                  ) : null}
                  <p className="text-sm text-gray-500 text-center max-w-xs">
                    Mova o mouse sobre o card para ver os efeitos 3D
                  </p>
                </>
              )}

              {/* 3D Interactive Preview */}
              {previewMode === '3d' && (
                <Interactive3DPreview 
                  cardData={getCardProps()} 
                  activeStyle={activeStyle}
                  showControls={true}
                  className="w-full"
                />
              )}

              {/* Actions */}
              <div className="flex gap-3 w-full max-w-[400px]">
                <SocialVideoGenerator cardData={{ ...cardData, cardThickness: cardData.cardThickness || 8 }} activeStyle={activeStyle} />
              </div>

              <div className="flex gap-3 w-full max-w-[400px]">
                <Button
                  onClick={handleSave}
                  variant={saveStatus === 'saved' ? 'default' : 'outline'}
                  className="flex-1 gap-2"
                  disabled={saveStatus === 'saving'}
                >
                  {saveStatus === 'saved' ? (
                    <>
                      <CheckCircle2 className="h-4 w-4" />
                      Salvo!
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4" />
                      Salvar na Galeria
                    </>
                  )}
                </Button>
                <Button variant="outline" onClick={handleExport} className="gap-2">
                  <Download className="h-4 w-4" />
                  Exportar
                </Button>
                <Link to={createPageUrl("NftGallery")}>
                  <Button variant="outline" className="gap-2">
                    <FolderOpen className="h-4 h-4" />
                    Galeria
                  </Button>
                </Link>
              </div>
              </div>
              </div>

          {/* Customization Panel */}
          <div className="space-y-6">
            {/* Style Selector */}
            <div className="bg-[#111118] border border-gray-800 rounded-xl p-6">
              <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                <Layers className="w-5 h-5 text-purple-500" />
                Estilo do Card
              </h2>

              <Tabs value={activeStyle} onValueChange={setActiveStyle}>
                <TabsList className="grid w-full grid-cols-7 bg-[#0a0a0f]">
                  <TabsTrigger value="basic">Básico</TabsTrigger>
                  <TabsTrigger value="holographic">Holo</TabsTrigger>
                  <TabsTrigger value="premium">Premium</TabsTrigger>
                  <TabsTrigger value="traditional">Baralho</TabsTrigger>
                  <TabsTrigger value="pass">Pass</TabsTrigger>
                  <TabsTrigger value="mansion">Mansion</TabsTrigger>
                  <TabsTrigger value="coin">Coins</TabsTrigger>
                </TabsList>

                <TabsContent value="basic" className="mt-4">
                  <div className="p-4 bg-[#0a0a0f] rounded-lg border border-gray-800">
                    <h3 className="font-bold text-white mb-2">Estilo Básico</h3>
                    <p className="text-sm text-gray-400">
                      Design limpo e moderno com efeitos 3D suaves, glassmorphism e brilho nas bordas.
                    </p>
                  </div>
                </TabsContent>

                <TabsContent value="holographic" className="mt-4">
                  <div className="p-4 bg-[#0a0a0f] rounded-lg border border-gray-800">
                    <h3 className="font-bold text-white mb-2">Estilo Holográfico</h3>
                    <p className="text-sm text-gray-400">
                      Efeitos holográficos vibrantes com arco-íris e brilhos que seguem o mouse.
                    </p>
                  </div>
                </TabsContent>

                <TabsContent value="premium" className="mt-4">
                  <div className="p-4 bg-[#0a0a0f] rounded-lg border border-gray-800">
                    <h3 className="font-bold text-white mb-2">Estilo Premium</h3>
                    <p className="text-sm text-gray-400">
                      Moldura dourada realista com efeitos 3D profundos. Design Black & Gold sofisticado.
                    </p>
                  </div>
                </TabsContent>

                <TabsContent value="traditional" className="mt-4">
                  <div className="p-4 bg-[#0a0a0f] rounded-lg border border-gray-800">
                    <h3 className="font-bold text-white mb-2">Estilo Baralho</h3>
                    <p className="text-sm text-gray-400">
                      Inspirado em baralhos clássicos com naipes e números. Design elegante e atemporal.
                    </p>
                  </div>
                </TabsContent>

                <TabsContent value="pass" className="mt-4">
                  <div className="p-4 bg-[#0a0a0f] rounded-lg border border-gray-800">
                    <h3 className="font-bold text-white mb-2">Pass VIP / Ingresso</h3>
                    <p className="text-sm text-gray-400">
                      Formato de ingresso premium com efeitos neon. Perfeito para eventos e acesso VIP.
                    </p>
                  </div>
                </TabsContent>

                <TabsContent value="mansion" className="mt-4">
                  <div className="p-4 bg-[#0a0a0f] rounded-lg border border-amber-800/50">
                    <h3 className="font-bold text-amber-400 mb-2">🏛️ Mansion Access Card</h3>
                    <p className="text-sm text-gray-400">
                      Card premium com cubo de vidro 3D e item interno customizável. Acesso exclusivo à Mansion.
                    </p>
                  </div>
                </TabsContent>

                <TabsContent value="coin" className="mt-4">
                  <div className="p-4 bg-[#0a0a0f] rounded-lg border border-purple-800/50">
                    <h3 className="font-bold text-purple-400 mb-2">💰 Token Coin 3D</h3>
                    <p className="text-sm text-gray-400">
                      Moeda 3D individual ultra-realista com bordas detalhadas, reflexos metálicos e efeitos holográficos.
                    </p>
                  </div>
                </TabsContent>
              </Tabs>
            </div>

            {/* Customization Tabs */}
            <div className="bg-[#111118] border border-gray-800 rounded-xl overflow-hidden">
              <div className="bg-purple-500/10 border-b border-gray-800 px-6 py-4">
                <h2 className="text-xl font-bold text-white flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-purple-500" />
                  Painel de Customização
                </h2>
              </div>

              <Tabs defaultValue="basic" className="w-full">
                <div className="border-b border-gray-800 px-6">
                  <TabsList className="w-full justify-start rounded-none bg-transparent h-auto p-0">
                    <TabsTrigger value="basic" className="rounded-none border-b-2 border-transparent data-[state=active]:border-purple-500 data-[state=active]:bg-transparent py-3">
                      Básico
                    </TabsTrigger>
                    <TabsTrigger value="design" className="rounded-none border-b-2 border-transparent data-[state=active]:border-purple-500 data-[state=active]:bg-transparent py-3">
                      Design
                    </TabsTrigger>
                    <TabsTrigger value="attributes" className="rounded-none border-b-2 border-transparent data-[state=active]:border-purple-500 data-[state=active]:bg-transparent py-3">
                      Atributos
                    </TabsTrigger>
                    <TabsTrigger value="advanced" className="rounded-none border-b-2 border-transparent data-[state=active]:border-purple-500 data-[state=active]:bg-transparent py-3">
                      Avançado
                    </TabsTrigger>
                  </TabsList>
                </div>

                <div className="p-6">
                  {/* Basic Info Tab */}
                  <TabsContent value="basic" className="mt-0 space-y-4">
                    <div className="space-y-2">
                      <Label>Nome do NFT</Label>
                      <Input
                        value={cardData.name}
                        onChange={(e) => updateField('name', e.target.value)}
                        placeholder="Ex: Cosmic Explorer #4721"
                        className="bg-[#0a0a0f] border-gray-700"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label>Coleção</Label>
                      <Input
                        value={cardData.collection}
                        onChange={(e) => updateField('collection', e.target.value)}
                        placeholder="Ex: Space Odyssey Collection"
                        className="bg-[#0a0a0f] border-gray-700"
                      />
                    </div>

                    {/* Sistema de Selos - Nome + Cor customizáveis */}
                    <div className="space-y-4 p-4 bg-[#0a0a0f] rounded-lg border border-gray-700">
                      <h4 className="text-sm font-semibold text-white flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full" style={{ background: cardData.rarityColor || cardData.primaryColor }} />
                        Sistema de Selos (Raridade)
                      </h4>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label className="text-xs">Nome do Selo</Label>
                          <div className="flex gap-2">
                            <Select value={cardData.rarity} onValueChange={(v) => {
                              const seal = DEFAULT_SEALS.find(s => s.name === v);
                              updateField('rarity', v);
                              if (seal) updateField('rarityColor', seal.color);
                            }}>
                              <SelectTrigger className="flex-1 bg-[#0a0a0f] border-gray-700">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {DEFAULT_SEALS.map((seal) => (
                                  <SelectItem key={seal.name} value={seal.name}>
                                    <div className="flex items-center gap-2">
                                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: seal.color }} />
                                      {seal.name}
                                    </div>
                                  </SelectItem>
                                ))}
                                <SelectItem value="custom">
                                  <div className="flex items-center gap-2">
                                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: cardData.rarityColor }} />
                                    Personalizado
                                  </div>
                                </SelectItem>
                              </SelectContent>
                            </Select>
                            <Button variant="outline" size="icon" onClick={randomizeRarity} title="Aleatório">
                              <Shuffle className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                        <div className="space-y-2">
                          <Label className="text-xs">Cor do Selo</Label>
                          <div className="flex gap-2">
                            <Input
                              type="color"
                              value={cardData.rarityColor || cardData.primaryColor}
                              onChange={(e) => updateField('rarityColor', e.target.value)}
                              className="w-12 h-9 p-1 bg-transparent border-gray-700"
                            />
                            <Input
                              value={cardData.rarityColor || cardData.primaryColor}
                              onChange={(e) => updateField('rarityColor', e.target.value)}
                              className="flex-1 bg-[#0a0a0f] border-gray-700 font-mono text-xs"
                            />
                          </div>
                        </div>
                      </div>
                      {cardData.rarity === 'custom' && (
                        <div className="space-y-2">
                          <Label className="text-xs">Nome Personalizado</Label>
                          <Input
                            value={cardData.customRarityName}
                            onChange={(e) => updateField('customRarityName', e.target.value)}
                            placeholder="Ex: Ultra Raro, Founder, Genesis..."
                            className="bg-[#0a0a0f] border-gray-700"
                          />
                        </div>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label>Preço (JestCoins)</Label>
                      <div className="flex gap-2">
                        <Input
                          type="number"
                          value={cardData.price?.replace(/[^0-9]/g, '') || ''}
                          onChange={(e) => updateField('price', e.target.value ? `${e.target.value} JC` : '')}
                          placeholder="500"
                          className="flex-1 bg-[#0a0a0f] border-gray-700"
                        />
                        <div className="px-3 py-2 bg-purple-500/20 border border-purple-500/30 rounded-md text-purple-400 text-sm font-bold">
                          JC
                        </div>
                      </div>
                      <p className="text-xs text-gray-500">Preço em JestCoins da plataforma</p>
                    </div>

                    <div className="space-y-2">
                      <Label>Edição</Label>
                      <Input
                        value={cardData.edition}
                        onChange={(e) => updateField('edition', e.target.value)}
                        placeholder="Ex: 1/100"
                        className="bg-[#0a0a0f] border-gray-700"
                      />
                    </div>

                    {/* Lore & Utility */}
                    <div className="space-y-2">
                      <Label>História / Lore</Label>
                      <textarea
                        value={cardData.lore}
                        onChange={(e) => updateField('lore', e.target.value)}
                        placeholder="Conte a história deste NFT, sua origem, significado e o que o torna especial..."
                        className="w-full h-24 p-3 bg-[#0a0a0f] border border-gray-700 rounded-lg text-sm text-white resize-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500"
                      />
                      <p className="text-xs text-gray-500">Esta história aparece quando alguém visualiza os detalhes do NFT</p>
                    </div>

                    <div className="space-y-2">
                      <Label>Utilidade / Benefícios</Label>
                      <textarea
                        value={cardData.utility}
                        onChange={(e) => updateField('utility', e.target.value)}
                        placeholder="Descreva os benefícios de possuir este NFT: acesso exclusivo, descontos, itens físicos..."
                        className="w-full h-20 p-3 bg-[#0a0a0f] border border-gray-700 rounded-lg text-sm text-white resize-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500"
                      />
                    </div>

                    {/* Pass VIP specific */}
                    {activeStyle === 'pass' && (
                      <div className="grid grid-cols-2 gap-4 pt-4 border-t border-gray-800">
                        <div className="space-y-2">
                          <Label>Data do Evento</Label>
                          <Input
                            value={cardData.eventDate}
                            onChange={(e) => updateField('eventDate', e.target.value)}
                            placeholder="Ex: 25 Dez 2025"
                            className="bg-[#0a0a0f] border-gray-700"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Local</Label>
                          <Input
                            value={cardData.venue}
                            onChange={(e) => updateField('venue', e.target.value)}
                            placeholder="Ex: Arena Premium"
                            className="bg-[#0a0a0f] border-gray-700"
                          />
                        </div>
                      </div>
                    )}
                  </TabsContent>

                  {/* Design Tab */}
                  <TabsContent value="design" className="mt-0 space-y-4">
                    {/* Media Upload */}
                    <div className="space-y-2">
                      <Label>Mídia (Imagem ou Vídeo)</Label>
                      <label className="flex flex-col items-center gap-3 p-6 border-2 border-dashed border-gray-700 rounded-xl cursor-pointer hover:border-purple-500/50 transition-colors bg-[#0a0a0f]">
                        <Upload className="w-8 h-8 text-gray-500" />
                        <span className="text-sm text-gray-400">
                          {uploading ? "Enviando..." : "Clique para fazer upload"}
                        </span>
                        <input type="file" accept="image/*,video/*" className="hidden" onChange={handleImageUpload} />
                      </label>
                      {(cardData.imageUrl || cardData.videoUrl) && (
                        <div className="mt-3 p-3 bg-[#0a0a0f] rounded-lg border border-gray-700">
                          {cardData.videoUrl ? (
                            <video src={cardData.videoUrl} className="w-full h-32 object-cover rounded" autoPlay loop muted />
                          ) : (
                            <img src={cardData.imageUrl} alt="" className="w-full h-32 object-cover rounded" />
                          )}
                          <div className="flex gap-2 mt-2">
                            {!cardData.videoUrl && (
                              <Button 
                                variant="outline" 
                                size="sm" 
                                className="flex-1"
                                onClick={() => { setImageToEdit(cardData.imageUrl); setImageEditorOpen(true); }}
                              >
                                <Sparkles className="w-4 h-4 mr-2" />
                                Editar
                              </Button>
                            )}
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              className="flex-1 text-red-400 hover:text-red-300"
                              onClick={() => { updateField('imageUrl', ''); updateField('videoUrl', ''); }}
                            >
                              <Trash2 className="w-4 h-4 mr-2" />
                              Remover
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Premium Colors */}
                    {activeStyle === 'premium' && (
                      <div className="space-y-4 p-4 bg-[#0a0a0f] rounded-lg border border-gray-700">
                        <h3 className="font-bold text-white text-sm">Cores Premium</h3>
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label className="text-xs">Cor Primária (Moldura)</Label>
                            <div className="flex gap-2">
                              <Input
                                type="color"
                                value={cardData.primaryColor}
                                onChange={(e) => updateField('primaryColor', e.target.value)}
                                className="w-12 h-10 p-1 bg-transparent border-gray-700"
                              />
                              <Input
                                value={cardData.primaryColor}
                                onChange={(e) => updateField('primaryColor', e.target.value)}
                                className="flex-1 bg-[#0a0a0f] border-gray-700 font-mono text-sm"
                              />
                            </div>
                          </div>
                          <div className="space-y-2">
                            <Label className="text-xs">Cor Secundária (Fundo)</Label>
                            <div className="flex gap-2">
                              <Input
                                type="color"
                                value={cardData.secondaryColor}
                                onChange={(e) => updateField('secondaryColor', e.target.value)}
                                className="w-12 h-10 p-1 bg-transparent border-gray-700"
                              />
                              <Input
                                value={cardData.secondaryColor}
                                onChange={(e) => updateField('secondaryColor', e.target.value)}
                                className="flex-1 bg-[#0a0a0f] border-gray-700 font-mono text-sm"
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Traditional Card Options */}
                    {activeStyle === 'traditional' && (
                      <div className="space-y-4 p-4 bg-[#0a0a0f] rounded-lg border border-gray-700">
                        <h3 className="font-bold text-white text-sm">Opções do Baralho</h3>
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label className="text-xs">Naipe</Label>
                            <div className="grid grid-cols-4 gap-2">
                              {[
                                { id: 'spades', icon: '♠', color: 'text-white' },
                                { id: 'hearts', icon: '♥', color: 'text-red-500' },
                                { id: 'diamonds', icon: '♦', color: 'text-red-500' },
                                { id: 'clubs', icon: '♣', color: 'text-white' },
                              ].map((suit) => (
                                <button
                                  key={suit.id}
                                  onClick={() => updateField('suit', suit.id)}
                                  className={cn(
                                    "h-12 rounded-lg border-2 text-2xl transition-all",
                                    cardData.suit === suit.id
                                      ? "border-purple-500 bg-purple-500/20"
                                      : "border-gray-700 hover:border-gray-600",
                                    suit.color
                                  )}
                                >
                                  {suit.icon}
                                </button>
                              ))}
                            </div>
                          </div>
                          <div className="space-y-2">
                            <Label className="text-xs">Número</Label>
                            <Select value={cardData.number} onValueChange={(v) => updateField('number', v)}>
                              <SelectTrigger className="bg-[#0a0a0f] border-gray-700">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'].map(n => (
                                  <SelectItem key={n} value={n}>{n}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Holo Sticker Toggle */}
                    <div className="flex items-center justify-between p-4 bg-[#0a0a0f] rounded-lg border border-gray-700">
                      <div>
                        <Label className="text-white">Selo Holográfico</Label>
                        <p className="text-xs text-gray-500">Adiciona selo de autenticidade</p>
                      </div>
                      <Switch
                        checked={cardData.holoSticker}
                        onCheckedChange={(v) => updateField('holoSticker', v)}
                      />
                    </div>

                    {/* Physical Product Section */}
                    <div className="space-y-4 p-4 bg-[#0a0a0f] rounded-lg border border-gray-700">
                      <div className="flex items-center justify-between">
                        <div>
                          <Label className="text-white">Produto Físico Incluído</Label>
                          <p className="text-xs text-gray-500">NFT acompanha produto físico</p>
                        </div>
                        <Switch
                          checked={cardData.hasPhysicalProduct}
                          onCheckedChange={(v) => updateField('hasPhysicalProduct', v)}
                        />
                      </div>

                      {cardData.hasPhysicalProduct && (
                        <div className="space-y-4 pt-4 border-t border-gray-700">
                          <div className="space-y-2">
                            <Label className="text-xs">Descrição do Produto</Label>
                            <Input
                              value={cardData.productDescription}
                              onChange={(e) => updateField('productDescription', e.target.value)}
                              placeholder="Ex: Camiseta exclusiva tamanho M"
                              className="bg-[#111118] border-gray-700"
                            />
                          </div>

                          <div className="space-y-2">
                            <Label className="text-xs">Fotos do Produto ({cardData.productImages.length})</Label>
                            <label className="flex flex-col items-center gap-2 p-4 border-2 border-dashed border-gray-700 rounded-xl cursor-pointer hover:border-purple-500/50 transition-colors">
                              <Upload className="w-6 h-6 text-gray-500" />
                              <span className="text-xs text-gray-400">
                                {uploadingProduct ? "Enviando..." : "Clique para adicionar fotos"}
                              </span>
                              <input 
                                type="file" 
                                accept="image/*" 
                                multiple 
                                className="hidden" 
                                onChange={handleProductImageUpload} 
                                disabled={uploadingProduct}
                              />
                            </label>
                          </div>

                          {cardData.productImages.length > 0 && (
                            <div className="grid grid-cols-3 gap-2">
                              {cardData.productImages.map((url, index) => (
                                <div key={index} className="relative group">
                                  <img 
                                    src={url} 
                                    alt={`Produto ${index + 1}`} 
                                    className="w-full h-20 object-cover rounded-lg border border-gray-700"
                                  />
                                  <button
                                    onClick={() => removeProductImage(index)}
                                    className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                                  >
                                    <Trash2 className="w-3 h-3 text-white" />
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </TabsContent>

                  {/* Attributes Tab */}
                  <TabsContent value="attributes" className="mt-0 space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <Label>Atributos do NFT</Label>
                        <p className="text-xs text-gray-500 mt-1">Arraste para reordenar</p>
                      </div>
                      <Button variant="outline" size="sm" onClick={addAttribute}>
                        <Plus className="w-4 h-4 mr-1" />
                        Adicionar
                      </Button>
                    </div>

                    <DragDropContext onDragEnd={handleAttributeDragEnd}>
                      <Droppable droppableId="attributes">
                        {(provided) => (
                          <div {...provided.droppableProps} ref={provided.innerRef} className="space-y-2">
                            {cardData.attributes.map((attr, index) => (
                              <Draggable key={`attr-${index}`} draggableId={`attr-${index}`} index={index}>
                                {(provided, snapshot) => (
                                  <div
                                    ref={provided.innerRef}
                                    {...provided.draggableProps}
                                    className={cn(
                                      "flex gap-2 items-center p-3 rounded-lg border transition-all",
                                      snapshot.isDragging 
                                        ? "bg-purple-500/20 border-purple-500" 
                                        : "bg-[#0a0a0f] border-gray-700"
                                    )}
                                  >
                                    <div {...provided.dragHandleProps} className="cursor-grab text-gray-500 hover:text-gray-300">
                                      <GripVertical className="w-4 h-4" />
                                    </div>
                                    <Input
                                      placeholder="Trait (ex: Power)"
                                      value={attr.trait}
                                      onChange={(e) => updateAttribute(index, 'trait', e.target.value)}
                                      className="flex-1 bg-transparent border-gray-700 h-9"
                                    />
                                    <Input
                                      placeholder="Value (ex: 95)"
                                      value={attr.value}
                                      onChange={(e) => updateAttribute(index, 'value', e.target.value)}
                                      className="flex-1 bg-transparent border-gray-700 h-9"
                                    />
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      onClick={() => removeAttribute(index)}
                                      className="h-9 w-9 text-red-400 hover:text-red-300 hover:bg-red-500/10"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </Button>
                                  </div>
                                )}
                              </Draggable>
                            ))}
                            {provided.placeholder}
                          </div>
                        )}
                      </Droppable>
                    </DragDropContext>

                    {cardData.attributes.length === 0 && (
                      <div className="text-center py-12 bg-[#0a0a0f] rounded-lg border border-dashed border-gray-700">
                        <Layers className="w-10 h-10 text-gray-700 mx-auto mb-3" />
                        <p className="text-gray-500 mb-4">Nenhum atributo adicionado</p>
                        <Button variant="outline" size="sm" onClick={addAttribute}>
                          <Plus className="w-4 h-4 mr-1" />
                          Adicionar Primeiro Atributo
                        </Button>
                      </div>
                    )}

                    {cardData.attributes.length > 0 && (
                      <div className="p-4 bg-[#0a0a0f] rounded-lg border border-gray-700">
                        <h4 className="text-sm font-medium text-white mb-3">Preview dos Atributos</h4>
                        <div className="grid grid-cols-2 gap-2">
                          {cardData.attributes.map((attr, i) => (
                            <div key={i} className="bg-gray-800/50 rounded px-3 py-2">
                              <p className="text-xs text-gray-400">{attr.trait || 'Trait'}</p>
                              <p className="text-sm font-bold text-white">{attr.value || '-'}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </TabsContent>

                  {/* Advanced Tab */}
                  <TabsContent value="advanced" className="mt-0 space-y-4">
                    {/* Basic Card Controls */}
                    {activeStyle === 'basic' && (
                      <div className="space-y-4 p-4 bg-[#0a0a0f] rounded-lg border border-gray-700">
                        <h4 className="font-medium text-white text-sm flex items-center gap-2">
                          <Sparkles className="w-4 h-4 text-purple-500" />
                          Controles do Card Básico
                        </h4>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <div className="flex justify-between mb-2">
                              <Label className="text-xs">Glassmorphism</Label>
                              <span className="text-xs text-purple-400">{cardData.glassIntensity}%</span>
                            </div>
                            <Slider value={[cardData.glassIntensity]} onValueChange={([v]) => updateField('glassIntensity', v)} max={100} step={5} />
                          </div>
                          <div>
                            <div className="flex justify-between mb-2">
                              <Label className="text-xs">Profundidade Vidro</Label>
                              <span className="text-xs text-purple-400">{cardData.glassDepth}%</span>
                            </div>
                            <Slider value={[cardData.glassDepth]} onValueChange={([v]) => updateField('glassDepth', v)} max={100} step={5} />
                          </div>
                          <div>
                            <div className="flex justify-between mb-2">
                              <Label className="text-xs">Parallax Inverso</Label>
                              <span className="text-xs text-purple-400">{cardData.parallaxIntensity}%</span>
                            </div>
                            <Slider value={[cardData.parallaxIntensity]} onValueChange={([v]) => updateField('parallaxIntensity', v)} max={100} step={5} />
                          </div>
                          <div>
                            <div className="flex justify-between mb-2">
                              <Label className="text-xs">Brilho da Borda</Label>
                              <span className="text-xs text-purple-400">{cardData.borderGlow}%</span>
                            </div>
                            <Slider value={[cardData.borderGlow]} onValueChange={([v]) => updateField('borderGlow', v)} max={100} step={5} />
                          </div>
                          <div>
                            <div className="flex justify-between mb-2">
                              <Label className="text-xs">Velocidade Reflexo</Label>
                              <span className="text-xs text-purple-400">{cardData.reflectionSpeed}s</span>
                            </div>
                            <Slider value={[cardData.reflectionSpeed]} onValueChange={([v]) => updateField('reflectionSpeed', v)} min={1} max={10} step={1} />
                          </div>
                          <div>
                            <div className="flex justify-between mb-2">
                              <Label className="text-xs">Raio da Borda</Label>
                              <span className="text-xs text-purple-400">{cardData.borderRadius}px</span>
                            </div>
                            <Slider value={[cardData.borderRadius]} onValueChange={([v]) => updateField('borderRadius', v)} min={8} max={40} step={2} />
                          </div>
                          <div>
                            <Label className="text-xs">Tipo de Selo</Label>
                            <Select value={cardData.stickerType} onValueChange={(v) => updateField('stickerType', v)}>
                              <SelectTrigger className="mt-1 h-8 bg-transparent border-gray-700">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="holo">Holográfico</SelectItem>
                                <SelectItem value="gold">Dourado</SelectItem>
                                <SelectItem value="silver">Prateado</SelectItem>
                                <SelectItem value="rainbow">Arco-íris</SelectItem>
                                <SelectItem value="none">Nenhum</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div>
                            <Label className="text-xs">Animação Selo</Label>
                            <Select value={cardData.stickerAnimation} onValueChange={(v) => updateField('stickerAnimation', v)}>
                              <SelectTrigger className="mt-1 h-8 bg-transparent border-gray-700">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="spin">Girar</SelectItem>
                                <SelectItem value="pulse">Pulsar</SelectItem>
                                <SelectItem value="shimmer">Brilhar</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                        <div className="flex items-center justify-between pt-2">
                          <Label className="text-xs">Base Metálica</Label>
                          <Switch checked={cardData.metallic} onCheckedChange={(v) => updateField('metallic', v)} />
                        </div>
                      </div>
                    )}

                    {/* Holographic Card Controls */}
                    {activeStyle === 'holographic' && (
                      <div className="space-y-4 p-4 bg-[#0a0a0f] rounded-lg border border-gray-700">
                        <h4 className="font-medium text-white text-sm flex items-center gap-2">
                          <Sparkles className="w-4 h-4 text-cyan-500" />
                          Controles Holográficos
                        </h4>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <div className="flex justify-between mb-2">
                              <Label className="text-xs">Intensidade Holo</Label>
                              <span className="text-xs text-cyan-400">{cardData.holoIntensity}%</span>
                            </div>
                            <Slider value={[cardData.holoIntensity]} onValueChange={([v]) => updateField('holoIntensity', v)} max={100} step={5} />
                          </div>
                          <div>
                            <div className="flex justify-between mb-2">
                              <Label className="text-xs">Velocidade Arco-íris</Label>
                              <span className="text-xs text-cyan-400">{cardData.rainbowSpeed}s</span>
                            </div>
                            <Slider value={[cardData.rainbowSpeed]} onValueChange={([v]) => updateField('rainbowSpeed', v)} min={1} max={10} step={1} />
                          </div>
                          <div>
                            <div className="flex justify-between mb-2">
                              <Label className="text-xs">Brilhos/Sparkles</Label>
                              <span className="text-xs text-cyan-400">{cardData.sparkleAmount}%</span>
                            </div>
                            <Slider value={[cardData.sparkleAmount]} onValueChange={([v]) => updateField('sparkleAmount', v)} max={100} step={5} />
                          </div>
                          <div>
                            <div className="flex justify-between mb-2">
                              <Label className="text-xs">Glare</Label>
                              <span className="text-xs text-cyan-400">{cardData.glareIntensity}%</span>
                            </div>
                            <Slider value={[cardData.glareIntensity]} onValueChange={([v]) => updateField('glareIntensity', v)} max={100} step={5} />
                          </div>
                          <div>
                            <div className="flex justify-between mb-2">
                              <Label className="text-xs">Matiz Principal</Label>
                              <span className="text-xs text-cyan-400">{cardData.primaryHue}°</span>
                            </div>
                            <Slider value={[cardData.primaryHue]} onValueChange={([v]) => updateField('primaryHue', v)} max={360} step={10} />
                          </div>
                          <div>
                            <Label className="text-xs">Padrão</Label>
                            <Select value={cardData.patternType} onValueChange={(v) => updateField('patternType', v)}>
                              <SelectTrigger className="mt-1 h-8 bg-transparent border-gray-700">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="waves">Ondas</SelectItem>
                                <SelectItem value="grid">Grade</SelectItem>
                                <SelectItem value="diagonal">Diagonal</SelectItem>
                                <SelectItem value="circles">Círculos</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                        <div className="flex items-center justify-between pt-2">
                          <Label className="text-xs">Efeito Chrome</Label>
                          <Switch checked={cardData.chromeEffect} onCheckedChange={(v) => updateField('chromeEffect', v)} />
                        </div>
                      </div>
                    )}

                    {/* Premium Card Controls */}
                    {activeStyle === 'premium' && (
                      <div className="space-y-4 p-4 bg-[#0a0a0f] rounded-lg border border-gray-700">
                        <h4 className="font-medium text-white text-sm flex items-center gap-2">
                          <Sparkles className="w-4 h-4 text-yellow-500" />
                          Controles Premium
                        </h4>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <Label className="text-xs">Tipo de Metal</Label>
                            <Select value={cardData.metalType} onValueChange={(v) => updateField('metalType', v)}>
                              <SelectTrigger className="mt-1 h-8 bg-transparent border-gray-700">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="gold">Ouro</SelectItem>
                                <SelectItem value="silver">Prata</SelectItem>
                                <SelectItem value="bronze">Bronze</SelectItem>
                                <SelectItem value="platinum">Platina</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div>
                            <Label className="text-xs">Estilo da Moldura</Label>
                            <Select value={cardData.frameStyle} onValueChange={(v) => updateField('frameStyle', v)}>
                              <SelectTrigger className="mt-1 h-8 bg-transparent border-gray-700">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="ornate">Ornamentado</SelectItem>
                                <SelectItem value="minimal">Minimalista</SelectItem>
                                <SelectItem value="classic">Clássico</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div>
                            <Label className="text-xs">Textura</Label>
                            <Select value={cardData.textureType} onValueChange={(v) => updateField('textureType', v)}>
                              <SelectTrigger className="mt-1 h-8 bg-transparent border-gray-700">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="leather">Couro</SelectItem>
                                <SelectItem value="velvet">Veludo</SelectItem>
                                <SelectItem value="carbon">Carbono</SelectItem>
                                <SelectItem value="marble">Mármore</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div>
                            <div className="flex justify-between mb-2">
                              <Label className="text-xs">Nível Luxo</Label>
                              <span className="text-xs text-yellow-400">{cardData.luxuryLevel}%</span>
                            </div>
                            <Slider value={[cardData.luxuryLevel]} onValueChange={([v]) => updateField('luxuryLevel', v)} max={100} step={5} />
                          </div>
                          <div>
                            <div className="flex justify-between mb-2">
                              <Label className="text-xs">Brilho Interno</Label>
                              <span className="text-xs text-yellow-400">{cardData.innerGlow}%</span>
                            </div>
                            <Slider value={[cardData.innerGlow]} onValueChange={([v]) => updateField('innerGlow', v)} max={100} step={5} />
                          </div>
                          <div>
                            <div className="flex justify-between mb-2">
                              <Label className="text-xs">Profundidade</Label>
                              <span className="text-xs text-yellow-400">{cardData.embossDepth}%</span>
                            </div>
                            <Slider value={[cardData.embossDepth]} onValueChange={([v]) => updateField('embossDepth', v)} max={100} step={5} />
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Traditional Card Controls - Black Iron */}
                    {activeStyle === 'traditional' && (
                      <div className="space-y-4 p-4 bg-[#0a0a0f] rounded-lg border border-gray-700">
                        <h4 className="font-medium text-white text-sm flex items-center gap-2">
                          <Sparkles className="w-4 h-4 text-red-500" />
                          Controles do Baralho Black Iron
                        </h4>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <Label className="text-xs">Tipo de Metal</Label>
                            <Select value={cardData.metalType} onValueChange={(v) => updateField('metalType', v)}>
                              <SelectTrigger className="mt-1 h-8 bg-transparent border-gray-700">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="blackiron">Black Iron (Premium)</SelectItem>
                                <SelectItem value="black">Preto Fosco</SelectItem>
                                <SelectItem value="silver">Prata</SelectItem>
                                <SelectItem value="gold">Ouro</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div>
                            <Label className="text-xs">Cantos</Label>
                            <Select value={cardData.cornerStyle} onValueChange={(v) => updateField('cornerStyle', v)}>
                              <SelectTrigger className="mt-1 h-8 bg-transparent border-gray-700">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="classic">Clássico</SelectItem>
                                <SelectItem value="rounded">Arredondado</SelectItem>
                                <SelectItem value="square">Quadrado</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div>
                            <div className="flex justify-between mb-2">
                              <Label className="text-xs">Profundidade Vidro</Label>
                              <span className="text-xs text-red-400">{cardData.glassDepth}%</span>
                            </div>
                            <Slider value={[cardData.glassDepth]} onValueChange={([v]) => updateField('glassDepth', v)} max={100} step={5} />
                          </div>
                          <div>
                            <div className="flex justify-between mb-2">
                              <Label className="text-xs">Parallax Inverso</Label>
                              <span className="text-xs text-red-400">{cardData.parallaxIntensity}%</span>
                            </div>
                            <Slider value={[cardData.parallaxIntensity]} onValueChange={([v]) => updateField('parallaxIntensity', v)} max={100} step={5} />
                          </div>
                          <div>
                            <div className="flex justify-between mb-2">
                              <Label className="text-xs">Tamanho Naipe</Label>
                              <span className="text-xs text-red-400">{cardData.suitSize}px</span>
                            </div>
                            <Slider value={[cardData.suitSize]} onValueChange={([v]) => updateField('suitSize', v)} min={40} max={100} step={5} />
                          </div>
                          <div>
                            <div className="flex justify-between mb-2">
                              <Label className="text-xs">Largura Borda</Label>
                              <span className="text-xs text-red-400">{cardData.borderWidth}px</span>
                            </div>
                            <Slider value={[cardData.borderWidth]} onValueChange={([v]) => updateField('borderWidth', v)} min={4} max={24} step={2} />
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4 pt-2 border-t border-gray-800 mt-2">
                          <div className="flex items-center justify-between">
                            <Label className="text-xs">Letras Holo</Label>
                            <Switch checked={cardData.holoLetters} onCheckedChange={(v) => updateField('holoLetters', v)} />
                          </div>
                          <div className="flex items-center justify-between">
                            <Label className="text-xs">Naipes Holo</Label>
                            <Switch checked={cardData.holoIcons} onCheckedChange={(v) => updateField('holoIcons', v)} />
                          </div>
                          <div className="flex items-center justify-between">
                            <Label className="text-xs">Luz de Borda</Label>
                            <Switch checked={cardData.showBorderGlow} onCheckedChange={(v) => updateField('showBorderGlow', v)} />
                          </div>
                          <div className="flex items-center justify-between">
                            <Label className="text-xs">Reflexo Metálico</Label>
                            <Switch checked={cardData.showReflection} onCheckedChange={(v) => updateField('showReflection', v)} />
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Mansion Access Card Controls - Crystal Edition */}
                    {activeStyle === 'mansion' && (
                      <div className="space-y-4 p-4 bg-[#0a0a0f] rounded-lg border border-amber-800/50">
                        <h4 className="font-medium text-amber-400 text-sm flex items-center gap-2">
                          🏛️ Mansion Crystal Access Card
                        </h4>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <Label className="text-xs">Nível de Acesso</Label>
                            <Select value={cardData.accessLevel} onValueChange={(v) => updateField('accessLevel', v)}>
                              <SelectTrigger className="mt-1 h-8 bg-transparent border-gray-700">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="VIP">⭐ VIP</SelectItem>
                                <SelectItem value="VVIP">👑 VVIP</SelectItem>
                                <SelectItem value="Platinum">💎 Platinum</SelectItem>
                                <SelectItem value="Diamond">💠 Diamond</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div>
                            <Label className="text-xs">Moldura Metal</Label>
                            <Select value={cardData.mansionMetalType || 'gold'} onValueChange={(v) => updateField('mansionMetalType', v)}>
                              <SelectTrigger className="mt-1 h-8 bg-transparent border-gray-700">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="gold">🥇 Ouro</SelectItem>
                                <SelectItem value="platinum">⬜ Platina</SelectItem>
                                <SelectItem value="obsidian">⬛ Obsidian</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>
                        
                        {/* Crystal Colors */}
                        <div className="space-y-3 pt-3 border-t border-gray-800">
                          <h5 className="text-xs font-semibold text-purple-400">Cores dos Cristais</h5>
                          <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-1">
                              <Label className="text-xs">Cor Primária</Label>
                              <div className="flex gap-2">
                                <Input
                                  type="color"
                                  value={cardData.crystalColor || '#8B5CF6'}
                                  onChange={(e) => updateField('crystalColor', e.target.value)}
                                  className="w-10 h-8 p-1 bg-transparent border-gray-700"
                                />
                                <Input
                                  value={cardData.crystalColor || '#8B5CF6'}
                                  onChange={(e) => updateField('crystalColor', e.target.value)}
                                  className="flex-1 h-8 bg-transparent border-gray-700 text-xs"
                                />
                              </div>
                            </div>
                            <div className="space-y-1">
                              <Label className="text-xs">Cor Secundária</Label>
                              <div className="flex gap-2">
                                <Input
                                  type="color"
                                  value={cardData.crystalSecondary || '#3B82F6'}
                                  onChange={(e) => updateField('crystalSecondary', e.target.value)}
                                  className="w-10 h-8 p-1 bg-transparent border-gray-700"
                                />
                                <Input
                                  value={cardData.crystalSecondary || '#3B82F6'}
                                  onChange={(e) => updateField('crystalSecondary', e.target.value)}
                                  className="flex-1 h-8 bg-transparent border-gray-700 text-xs"
                                />
                              </div>
                            </div>
                          </div>
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <div className="flex justify-between mb-1">
                                <Label className="text-xs">Opacidade Cristais</Label>
                                <span className="text-xs text-purple-400">{cardData.crystalOpacity || 70}%</span>
                              </div>
                              <Slider value={[cardData.crystalOpacity || 70]} onValueChange={([v]) => updateField('crystalOpacity', v)} max={100} step={5} />
                            </div>
                            <div>
                              <div className="flex justify-between mb-1">
                                <Label className="text-xs">Densidade</Label>
                                <span className="text-xs text-purple-400">{cardData.crystalDensity || 30}</span>
                              </div>
                              <Slider value={[cardData.crystalDensity || 30]} onValueChange={([v]) => updateField('crystalDensity', v)} min={10} max={60} step={5} />
                            </div>
                          </div>
                        </div>

                        {/* Key Image Upload */}
                        <div className="space-y-3 pt-3 border-t border-gray-800">
                          <h5 className="text-xs font-semibold text-amber-400">Chave Central (PNG)</h5>
                          <label className="flex flex-col items-center gap-2 p-4 border-2 border-dashed border-amber-700/50 rounded-xl cursor-pointer hover:border-amber-500/50 transition-colors">
                            {cardData.keyImageUrl ? (
                              <div className="relative">
                                <img src={cardData.keyImageUrl} alt="" className="w-20 h-20 object-contain" />
                                <Button 
                                  variant="ghost" 
                                  size="sm" 
                                  className="absolute -top-2 -right-2 h-6 w-6 p-0 bg-red-500 hover:bg-red-600 rounded-full"
                                  onClick={(e) => { e.preventDefault(); updateField('keyImageUrl', ''); }}
                                >
                                  <Trash2 className="w-3 h-3 text-white" />
                                </Button>
                              </div>
                            ) : (
                              <>
                                <Upload className="w-8 h-8 text-amber-500" />
                                <span className="text-xs text-gray-400">Faça upload do PNG da chave</span>
                                <span className="text-[10px] text-gray-500">Recomendado: fundo transparente</span>
                              </>
                            )}
                            <input type="file" accept="image/png" className="hidden" onChange={async (e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                const { file_url } = await base44.integrations.Core.UploadFile({ file });
                                updateField('keyImageUrl', file_url);
                              }
                            }} />
                          </label>
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <div className="flex justify-between mb-1">
                                <Label className="text-xs">Escala da Chave</Label>
                                <span className="text-xs text-amber-400">{cardData.keyScale || 100}%</span>
                              </div>
                              <Slider value={[cardData.keyScale || 100]} onValueChange={([v]) => updateField('keyScale', v)} min={50} max={150} step={5} />
                            </div>
                            <div className="flex items-center justify-between">
                              <Label className="text-xs">Glow na Chave</Label>
                              <Switch checked={cardData.keyGlow !== false} onCheckedChange={(v) => updateField('keyGlow', v)} />
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4 pt-3 border-t border-gray-800">
                          <div>
                            <div className="flex justify-between mb-1">
                              <Label className="text-xs">Intensidade Glow</Label>
                              <span className="text-xs text-amber-400">{cardData.glowIntensity || 80}%</span>
                            </div>
                            <Slider value={[cardData.glowIntensity || 80]} onValueChange={([v]) => updateField('glowIntensity', v)} max={100} step={5} />
                          </div>
                          <div className="flex items-center justify-between">
                            <Label className="text-xs">Efeito Holo</Label>
                            <Switch checked={cardData.holoEnabled !== false} onCheckedChange={(v) => updateField('holoEnabled', v)} />
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Coin Controls - Full */}
                    {activeStyle === 'coin' && (
                      <div className="space-y-4 p-4 bg-[#0a0a0f] rounded-lg border border-purple-800/50">
                        <h4 className="font-medium text-purple-400 text-sm flex items-center gap-2">
                          💰 Configuração da Coin 3D Ultra-Realista
                        </h4>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <Label className="text-xs">Tipo de Metal</Label>
                            <Select value={cardData.coinMetalType || 'gold'} onValueChange={(v) => updateField('coinMetalType', v)}>
                              <SelectTrigger className="mt-1 h-9 bg-transparent border-gray-700">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="gold">🥇 Ouro</SelectItem>
                                <SelectItem value="silver">⬜ Prata</SelectItem>
                                <SelectItem value="bronze">🥉 Bronze</SelectItem>
                                <SelectItem value="platinum">💎 Platina</SelectItem>
                                <SelectItem value="obsidian">⬛ Obsidian</SelectItem>
                                <SelectItem value="rose">🌸 Rose Gold</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div>
                            <Label className="text-xs">Símbolo</Label>
                            <Input
                              value={cardData.coinSymbol || 'JC'}
                              onChange={(e) => updateField('coinSymbol', e.target.value)}
                              placeholder="JC"
                              className="mt-1 h-9 bg-transparent border-gray-700"
                            />
                          </div>
                          <div>
                            <Label className="text-xs">Label</Label>
                            <Input
                              value={cardData.coinLabel || 'JESTCOIN'}
                              onChange={(e) => updateField('coinLabel', e.target.value)}
                              placeholder="JESTCOIN"
                              className="mt-1 h-9 bg-transparent border-gray-700"
                            />
                          </div>
                          <div>
                            <Label className="text-xs">Ícone Central</Label>
                            <Input
                              value={cardData.coinIcon || '✦'}
                              onChange={(e) => updateField('coinIcon', e.target.value)}
                              placeholder="✦"
                              className="mt-1 h-9 bg-transparent border-gray-700"
                            />
                          </div>
                          <div className="col-span-2">
                            <Label className="text-xs">Imagem Central (opcional)</Label>
                            <label className="flex flex-col items-center gap-2 p-4 mt-1 border-2 border-dashed border-purple-700/50 rounded-xl cursor-pointer hover:border-purple-500/50 transition-colors">
                              {cardData.coinCenterImage ? (
                                <div className="relative">
                                  <img src={cardData.coinCenterImage} alt="" className="w-16 h-16 object-contain" />
                                  <Button 
                                    variant="ghost" 
                                    size="sm" 
                                    className="absolute -top-2 -right-2 h-6 w-6 p-0 bg-red-500 hover:bg-red-600 rounded-full"
                                    onClick={(e) => { e.preventDefault(); updateField('coinCenterImage', ''); }}
                                  >
                                    <Trash2 className="w-3 h-3 text-white" />
                                  </Button>
                                </div>
                              ) : (
                                <>
                                  <Upload className="w-6 h-6 text-purple-500" />
                                  <span className="text-xs text-gray-400">Upload PNG para o centro</span>
                                </>
                              )}
                              <input type="file" accept="image/png" className="hidden" onChange={async (e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  const { file_url } = await base44.integrations.Core.UploadFile({ file });
                                  updateField('coinCenterImage', file_url);
                                }
                              }} />
                            </label>
                          </div>
                          <div>
                            <div className="flex justify-between mb-2">
                              <Label className="text-xs">Intensidade Glow</Label>
                              <span className="text-xs text-purple-400">{cardData.coinGlow || 100}%</span>
                            </div>
                            <Slider value={[cardData.coinGlow || 100]} onValueChange={([v]) => updateField('coinGlow', v)} max={150} step={10} />
                          </div>
                          <div>
                            <div className="flex justify-between mb-2">
                              <Label className="text-xs">Intensidade Holo</Label>
                              <span className="text-xs text-purple-400">{cardData.coinHoloIntensity || 100}%</span>
                            </div>
                            <Slider value={[cardData.coinHoloIntensity || 100]} onValueChange={([v]) => updateField('coinHoloIntensity', v)} max={150} step={10} />
                          </div>
                          <div>
                            <div className="flex justify-between mb-2">
                              <Label className="text-xs">Profundidade Borda</Label>
                              <span className="text-xs text-purple-400">{cardData.coinRimDepth || 8}px</span>
                            </div>
                            <Slider value={[cardData.coinRimDepth || 8]} onValueChange={([v]) => updateField('coinRimDepth', v)} min={4} max={16} step={1} />
                          </div>
                          <div>
                            <div className="flex justify-between mb-2">
                              <Label className="text-xs">Entalhes da Borda</Label>
                              <span className="text-xs text-purple-400">{cardData.coinEdgeNotches || 120}</span>
                            </div>
                            <Slider value={[cardData.coinEdgeNotches || 120]} onValueChange={([v]) => updateField('coinEdgeNotches', v)} min={60} max={200} step={10} />
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4 pt-2 border-t border-gray-800">
                          <div className="flex items-center justify-between">
                            <Label className="text-xs">Efeito Holográfico</Label>
                            <Switch checked={cardData.coinHolo !== false} onCheckedChange={(v) => updateField('coinHolo', v)} />
                          </div>
                          <div className="flex items-center justify-between">
                            <Label className="text-xs">Animação Rotação</Label>
                            <Switch checked={cardData.coinAnimate !== false} onCheckedChange={(v) => updateField('coinAnimate', v)} />
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Pass Ticket Controls */}
                    {activeStyle === 'pass' && (
                      <div className="space-y-4 p-4 bg-[#0a0a0f] rounded-lg border border-gray-700">
                        <h4 className="font-medium text-white text-sm flex items-center gap-2">
                          <Sparkles className="w-4 h-4 text-purple-500" />
                          Controles do Pass
                        </h4>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <Label className="text-xs">Tipo de Pass</Label>
                            <Select value={cardData.passType} onValueChange={(v) => updateField('passType', v)}>
                              <SelectTrigger className="mt-1 h-8 bg-transparent border-gray-700">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="general">General</SelectItem>
                                <SelectItem value="vip">VIP</SelectItem>
                                <SelectItem value="backstage">Backstage</SelectItem>
                                <SelectItem value="platinum">Platinum</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div>
                            <Label className="text-xs">Orientação</Label>
                            <Select value={cardData.orientation} onValueChange={(v) => updateField('orientation', v)}>
                              <SelectTrigger className="mt-1 h-8 bg-transparent border-gray-700">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="vertical">Vertical</SelectItem>
                                <SelectItem value="horizontal">Horizontal</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div>
                            <Label className="text-xs">Perfuração</Label>
                            <Select value={cardData.perforationStyle} onValueChange={(v) => updateField('perforationStyle', v)}>
                              <SelectTrigger className="mt-1 h-8 bg-transparent border-gray-700">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="circles">Círculos</SelectItem>
                                <SelectItem value="lines">Linhas</SelectItem>
                                <SelectItem value="zigzag">Zigzag</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div>
                            <div className="flex justify-between mb-2">
                              <Label className="text-xs">Parallax Inverso</Label>
                              <span className="text-xs text-purple-400">{cardData.parallaxIntensity}%</span>
                            </div>
                            <Slider value={[cardData.parallaxIntensity]} onValueChange={([v]) => updateField('parallaxIntensity', v)} max={100} step={5} />
                          </div>
                          <div>
                            <div className="flex justify-between mb-2">
                              <Label className="text-xs">Profundidade Vidro</Label>
                              <span className="text-xs text-purple-400">{cardData.glassDepth}%</span>
                            </div>
                            <Slider value={[cardData.glassDepth]} onValueChange={([v]) => updateField('glassDepth', v)} max={100} step={5} />
                          </div>
                          <div>
                            <div className="flex justify-between mb-2">
                              <Label className="text-xs">Intensidade Neon</Label>
                              <span className="text-xs text-purple-400">{cardData.neonIntensity}%</span>
                            </div>
                            <Slider value={[cardData.neonIntensity]} onValueChange={([v]) => updateField('neonIntensity', v)} max={100} step={5} />
                          </div>
                        </div>
                        <div className="flex items-center justify-between pt-2">
                          <Label className="text-xs">Efeito Scanline</Label>
                          <Switch checked={cardData.scanlineEffect} onCheckedChange={(v) => updateField('scanlineEffect', v)} />
                        </div>
                      </div>
                    )}

                    {/* Colors Section - All cards */}
                    <div className="space-y-4 p-4 bg-[#0a0a0f] rounded-lg border border-gray-700">
                      <h4 className="font-medium text-white text-sm flex items-center gap-2">
                        <div className="w-4 h-4 rounded-full" style={{ background: `linear-gradient(135deg, ${cardData.primaryColor}, ${cardData.secondaryColor})` }} />
                        Paleta de Cores
                      </h4>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label className="text-xs text-gray-400">Cor Primária</Label>
                          <div className="flex gap-2">
                            <div className="relative">
                              <input 
                                type="color" 
                                value={cardData.primaryColor} 
                                onChange={(e) => updateField('primaryColor', e.target.value)} 
                                className="w-12 h-10 rounded-lg border-2 border-gray-700 bg-transparent cursor-pointer appearance-none"
                                style={{ backgroundColor: cardData.primaryColor }}
                              />
                            </div>
                            <Input 
                              value={cardData.primaryColor} 
                              onChange={(e) => updateField('primaryColor', e.target.value)} 
                              className="flex-1 h-10 bg-gray-900 border-gray-700 font-mono text-xs uppercase" 
                            />
                          </div>
                          {/* Quick color presets */}
                          <div className="flex gap-1">
                            {['#8B5CF6', '#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#EC4899'].map(color => (
                              <button
                                key={color}
                                onClick={() => updateField('primaryColor', color)}
                                className={cn(
                                  "w-6 h-6 rounded-md border-2 transition-transform hover:scale-110",
                                  cardData.primaryColor === color ? "border-white" : "border-transparent"
                                )}
                                style={{ backgroundColor: color }}
                              />
                            ))}
                          </div>
                        </div>
                        <div className="space-y-2">
                          <Label className="text-xs text-gray-400">Cor Secundária</Label>
                          <div className="flex gap-2">
                            <div className="relative">
                              <input 
                                type="color" 
                                value={cardData.secondaryColor} 
                                onChange={(e) => updateField('secondaryColor', e.target.value)} 
                                className="w-12 h-10 rounded-lg border-2 border-gray-700 bg-transparent cursor-pointer appearance-none"
                                style={{ backgroundColor: cardData.secondaryColor }}
                              />
                            </div>
                            <Input 
                              value={cardData.secondaryColor} 
                              onChange={(e) => updateField('secondaryColor', e.target.value)} 
                              className="flex-1 h-10 bg-gray-900 border-gray-700 font-mono text-xs uppercase" 
                            />
                          </div>
                          {/* Quick color presets */}
                          <div className="flex gap-1">
                            {['#6366F1', '#2563EB', '#059669', '#D97706', '#DC2626', '#DB2777'].map(color => (
                              <button
                                key={color}
                                onClick={() => updateField('secondaryColor', color)}
                                className={cn(
                                  "w-6 h-6 rounded-md border-2 transition-transform hover:scale-110",
                                  cardData.secondaryColor === color ? "border-white" : "border-transparent"
                                )}
                                style={{ backgroundColor: color }}
                              />
                            ))}
                          </div>
                        </div>
                      </div>
                      
                      {/* Gradient preview */}
                      <div className="pt-2">
                        <Label className="text-xs text-gray-400 mb-2 block">Preview do Gradiente</Label>
                        <div 
                          className="h-8 rounded-lg"
                          style={{
                            background: `linear-gradient(${cardData.gradientAngle || 135}deg, ${cardData.primaryColor}, ${cardData.secondaryColor})`,
                          }}
                        />
                      </div>
                    </div>
                  </TabsContent>
                </div>
              </Tabs>
            </div>
          </div>
        </div>
      </div>

      {/* Image Editor Modal */}
      <ImageEditorModal
        imageUrl={imageToEdit}
        isOpen={imageEditorOpen}
        onClose={() => { setImageEditorOpen(false); setImageToEdit(null); }}
        onSave={(editedUrl) => {
          updateField('imageUrl', editedUrl);
          setImageEditorOpen(false);
          setImageToEdit(null);
        }}
      />
    </div>
  );
};

export default NftCardLab;