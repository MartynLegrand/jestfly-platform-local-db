import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { toast } from "sonner";
import { DragDropContext, Droppable, Draggable } from "@hello-pangea/dnd";
import { 
  Sparkles, Save, Download, Shuffle, Upload, Layers, 
  Plus, Trash2, CheckCircle2, GripVertical, FolderOpen, Eye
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

// Cards
import BasicCard from "@/components/nft-lab/cards/BasicCard";
import HolographicCard from "@/components/nft-lab/cards/HolographicCard";
import PremiumCard from "@/components/nft-lab/cards/PremiumCard";
import TraditionalCard from "@/components/nft-lab/cards/TraditionalCard";
import PassTicket from "@/components/nft-lab/cards/PassTicket";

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
  
  const [cardData, setCardData] = useState({
    name: 'Cosmic Explorer #4721',
    collection: 'Space Odyssey Collection',
    rarity: 'Legendary',
    price: '2.5 ETH',
    suit: 'spades',
    number: 'A',
    edition: '1/100',
    imageUrl: '',
    videoUrl: '',
    attributes: [
      { trait: 'Power', value: '95' },
      { trait: 'Speed', value: '88' },
    ],
    primaryColor: '#FFD700',
    secondaryColor: '#000000',
    holoSticker: true,
    eventDate: '25 Dez 2025',
    venue: 'Arena Premium',
  });

  const [effects3D, setEffects3D] = useState({
    intensity: 50,
    enabled: true,
    holographicEnabled: true,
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
        updateField('imageUrl', '');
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

  const CardComponent = {
    basic: BasicCard,
    holographic: HolographicCard,
    premium: PremiumCard,
    traditional: TraditionalCard,
    pass: PassTicket,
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
              <CardComponent
                name={cardData.name}
                collection={cardData.collection}
                rarity={cardData.rarity}
                price={cardData.price}
                edition={cardData.edition}
                imageUrl={cardData.imageUrl}
                videoUrl={cardData.videoUrl}
                attributes={cardData.attributes}
                suit={cardData.suit}
                number={cardData.number}
                primaryColor={cardData.primaryColor}
                secondaryColor={cardData.secondaryColor}
                holoSticker={cardData.holoSticker}
                eventDate={cardData.eventDate}
                venue={cardData.venue}
              />

              <p className="text-sm text-gray-500 text-center max-w-xs">
                Mova o mouse sobre o card para ver os efeitos 3D
              </p>

              <div className="flex gap-3 w-full max-w-[400px]">
                <SocialVideoGenerator cardData={cardData} />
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
                    <FolderOpen className="h-4 w-4" />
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
                <TabsList className="grid w-full grid-cols-5 bg-[#0a0a0f]">
                  <TabsTrigger value="basic">Básico</TabsTrigger>
                  <TabsTrigger value="holographic">Holo</TabsTrigger>
                  <TabsTrigger value="premium">Premium</TabsTrigger>
                  <TabsTrigger value="traditional">Baralho</TabsTrigger>
                  <TabsTrigger value="pass">Pass VIP</TabsTrigger>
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

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Raridade</Label>
                        <div className="flex gap-2">
                          <Select value={cardData.rarity} onValueChange={(v) => updateField('rarity', v)}>
                            <SelectTrigger className="flex-1 bg-[#0a0a0f] border-gray-700">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {Object.entries(RARITY_TIERS).map(([key, config]) => (
                                <SelectItem key={key} value={key}>
                                  <div className="flex items-center gap-2">
                                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: config.color }} />
                                    {key}
                                  </div>
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <Button variant="outline" size="icon" onClick={randomizeRarity} title="Aleatório">
                            <Shuffle className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label>Preço</Label>
                        <Input
                          value={cardData.price}
                          onChange={(e) => updateField('price', e.target.value)}
                          placeholder="Ex: 2.5 ETH"
                          className="bg-[#0a0a0f] border-gray-700"
                        />
                      </div>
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
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            className="w-full mt-2 text-red-400 hover:text-red-300"
                            onClick={() => { updateField('imageUrl', ''); updateField('videoUrl', ''); }}
                          >
                            <Trash2 className="w-4 h-4 mr-2" />
                            Remover
                          </Button>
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
                    <div className="space-y-4 p-4 bg-[#0a0a0f] rounded-lg border border-gray-700">
                      <div className="flex items-center justify-between">
                        <div>
                          <Label className="text-white">Efeitos 3D</Label>
                          <p className="text-xs text-gray-500">Habilita rotação e parallax</p>
                        </div>
                        <Switch
                          checked={effects3D.enabled}
                          onCheckedChange={(v) => setEffects3D(prev => ({ ...prev, enabled: v }))}
                        />
                      </div>

                      {effects3D.enabled && (
                        <div className="space-y-4 pt-4 border-t border-gray-700">
                          <div>
                            <div className="flex justify-between mb-2">
                              <Label className="text-sm">Intensidade</Label>
                              <span className="text-sm text-gray-400">{effects3D.intensity}%</span>
                            </div>
                            <Slider
                              value={[effects3D.intensity]}
                              onValueChange={([v]) => setEffects3D(prev => ({ ...prev, intensity: v }))}
                              max={100}
                              step={5}
                            />
                          </div>

                          <div className="flex items-center justify-between">
                            <Label className="text-sm">Efeito Holográfico</Label>
                            <Switch
                              checked={effects3D.holographicEnabled}
                              onCheckedChange={(v) => setEffects3D(prev => ({ ...prev, holographicEnabled: v }))}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </TabsContent>
                </div>
              </Tabs>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NftCardLab;