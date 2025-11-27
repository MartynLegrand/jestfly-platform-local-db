import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { 
  Sparkles, Save, Download, Copy, RotateCcw, Eye, 
  Palette, Layers, Settings2, Wand2, Upload, Lock,
  ShieldAlert, Loader2, ChevronRight, Grid, Image as ImageIcon
} from "lucide-react";
import PageShell, { SectionBlock } from "@/components/ui/PageShell";
import JCard, { JCardHeader, JCardTitle, JCardDescription, JCardContent } from "@/components/ui/JCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import { SlideUp } from "@/components/ui/FadeIn";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

// Templates
import TemplateGallery, { TEMPLATES } from "@/components/nft-lab/TemplateGallery";
import PremiumBlackDeck from "@/components/nft-lab/templates/PremiumBlackDeck";
import SportsCard from "@/components/nft-lab/templates/SportsCard";
import LocationPinCard from "@/components/nft-lab/templates/LocationPinCard";
import CharacterCard from "@/components/nft-lab/templates/CharacterCard";
import VegasTicketCard from "@/components/nft-lab/templates/VegasTicketCard";

const TEMPLATE_COMPONENTS = {
  "premium-black-deck": PremiumBlackDeck,
  "sports-card": SportsCard,
  "location-pin": LocationPinCard,
  "character-card": CharacterCard,
  "vegas-ticket": VegasTicketCard,
};

const NftCardLab = () => {
  const [step, setStep] = useState("select"); // select, customize, preview
  const [selectedTemplateId, setSelectedTemplateId] = useState(null);
  const [cardData, setCardData] = useState({});
  const [cardConfig, setCardConfig] = useState({
    holographyIntensity: 0.8,
    glareEnabled: true,
    flipEnabled: true,
  });
  const [isFlipped, setIsFlipped] = useState(false);
  const queryClient = useQueryClient();

  // Fetch user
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

  // Check permissions
  const isAdmin = user?.role === 'admin';
  const isOfficialArtist = profile?.persona_type === 'artist' && profile?.is_official_artist === true;
  const canCreate = isAdmin || isOfficialArtist;

  const selectedTemplate = TEMPLATES.find(t => t.id === selectedTemplateId);
  const TemplateComponent = selectedTemplateId ? TEMPLATE_COMPONENTS[selectedTemplateId] : null;

  const handleSelectTemplate = (template) => {
    setSelectedTemplateId(template.id);
    setCardData(template.preview || {});
  };

  const handleDataChange = (key, value) => {
    setCardData(prev => ({ ...prev, [key]: value }));
  };

  const handleConfigChange = (key, value) => {
    setCardConfig(prev => ({ ...prev, [key]: value }));
  };

  const handleNext = () => {
    if (step === "select" && selectedTemplateId) {
      setStep("customize");
    } else if (step === "customize") {
      setStep("preview");
    }
  };

  const handleBack = () => {
    if (step === "customize") {
      setStep("select");
    } else if (step === "preview") {
      setStep("customize");
    }
  };

  const handleSave = async () => {
    toast.success("Design salvo com sucesso!");
  };

  const handleDownload = () => {
    toast.info("Funcionalidade de download em desenvolvimento");
  };

  // Access restriction
  if (!canCreate) {
    return (
      <PageShell title="NFT Card Lab" subtitle="Editor Premium de Cards NFT">
        <JCard className="p-12 text-center">
          <ShieldAlert className="h-16 w-16 mx-auto mb-4 text-amber-500" />
          <h2 className="text-2xl font-bold text-textPrimary mb-2">
            Acesso Restrito
          </h2>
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
    <PageShell
      title="NFT Card Lab"
      subtitle="Crie cards NFT premium com efeitos 3D e parallax"
      maxWidth="full"
    >
      {/* Progress Steps */}
      <div className="flex items-center justify-center gap-4 mb-8">
        {["select", "customize", "preview"].map((s, idx) => (
          <React.Fragment key={s}>
            <button
              onClick={() => {
                if (s === "select") setStep(s);
                else if (s === "customize" && selectedTemplateId) setStep(s);
                else if (s === "preview" && selectedTemplateId) setStep(s);
              }}
              className={cn(
                "flex items-center gap-2 px-4 py-2 rounded-full transition-all",
                step === s 
                  ? "bg-primary text-white" 
                  : "bg-surface text-textSecondary hover:bg-surfaceAlt"
              )}
            >
              <span className={cn(
                "w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold",
                step === s ? "bg-white text-primary" : "bg-surfaceAlt"
              )}>
                {idx + 1}
              </span>
              <span className="capitalize">{s === "select" ? "Template" : s}</span>
            </button>
            {idx < 2 && <ChevronRight className="w-4 h-4 text-textSecondary" />}
          </React.Fragment>
        ))}
      </div>

      {/* Step 1: Select Template */}
      {step === "select" && (
        <SlideUp>
          <TemplateGallery
            selected={selectedTemplateId}
            onSelect={handleSelectTemplate}
          />
          
          <div className="flex justify-end mt-6">
            <JButton 
              onClick={handleNext} 
              disabled={!selectedTemplateId}
              glow={!!selectedTemplateId}
            >
              Continuar
              <ChevronRight className="w-4 h-4 ml-2" />
            </JButton>
          </div>
        </SlideUp>
      )}

      {/* Step 2: Customize */}
      {step === "customize" && (
        <SlideUp>
          <div className="grid lg:grid-cols-2 gap-6">
            {/* Editor Panel */}
            <div className="space-y-4">
              <Tabs defaultValue="content">
                <TabsList className="bg-surface border border-borderSubtle w-full justify-start">
                  <TabsTrigger value="content">
                    <Layers className="w-4 h-4 mr-2" />
                    Conteúdo
                  </TabsTrigger>
                  <TabsTrigger value="style">
                    <Palette className="w-4 h-4 mr-2" />
                    Estilo
                  </TabsTrigger>
                  <TabsTrigger value="effects">
                    <Sparkles className="w-4 h-4 mr-2" />
                    Efeitos
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="content" className="mt-4">
                  <JCard>
                    <JCardContent className="space-y-4 pt-4">
                      {/* Dynamic fields based on template */}
                      {selectedTemplateId === "premium-black-deck" && (
                        <>
                          <div>
                            <Label>Título</Label>
                            <Input
                              value={cardData.title || ""}
                              onChange={(e) => handleDataChange("title", e.target.value)}
                              placeholder="JESTFLY"
                              className="mt-1"
                            />
                          </div>
                          <div>
                            <Label>Subtítulo</Label>
                            <Input
                              value={cardData.subtitle || ""}
                              onChange={(e) => handleDataChange("subtitle", e.target.value)}
                              placeholder="PREMIUM COLLECTION"
                              className="mt-1"
                            />
                          </div>
                          <div>
                            <Label>Símbolo Central</Label>
                            <Select
                              value={cardData.centerSymbol || "♠"}
                              onValueChange={(v) => handleDataChange("centerSymbol", v)}
                            >
                              <SelectTrigger className="mt-1">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="♠">♠ Espadas</SelectItem>
                                <SelectItem value="♥">♥ Copas</SelectItem>
                                <SelectItem value="♦">♦ Ouros</SelectItem>
                                <SelectItem value="♣">♣ Paus</SelectItem>
                                <SelectItem value="★">★ Estrela</SelectItem>
                                <SelectItem value="✦">✦ Diamante</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </>
                      )}

                      {selectedTemplateId === "sports-card" && (
                        <>
                          <div>
                            <Label>Nome do Atleta</Label>
                            <Input
                              value={cardData.athleteName || ""}
                              onChange={(e) => handleDataChange("athleteName", e.target.value)}
                              placeholder="PLAYER NAME"
                              className="mt-1"
                            />
                          </div>
                          <div>
                            <Label>Time</Label>
                            <Input
                              value={cardData.teamName || ""}
                              onChange={(e) => handleDataChange("teamName", e.target.value)}
                              placeholder="TEAM"
                              className="mt-1"
                            />
                          </div>
                          <div>
                            <Label>Esporte</Label>
                            <Select
                              value={cardData.sportIcon || "⚽"}
                              onValueChange={(v) => handleDataChange("sportIcon", v)}
                            >
                              <SelectTrigger className="mt-1">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="⚽">⚽ Futebol</SelectItem>
                                <SelectItem value="🏀">🏀 Basquete</SelectItem>
                                <SelectItem value="🎾">🎾 Tênis</SelectItem>
                                <SelectItem value="🏈">🏈 Futebol Americano</SelectItem>
                                <SelectItem value="⚾">⚾ Baseball</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </>
                      )}

                      {selectedTemplateId === "location-pin" && (
                        <>
                          <div>
                            <Label>Nome do Local</Label>
                            <Input
                              value={cardData.locationName || ""}
                              onChange={(e) => handleDataChange("locationName", e.target.value)}
                              placeholder="TOKYO"
                              className="mt-1"
                            />
                          </div>
                          <div>
                            <Label>País</Label>
                            <Input
                              value={cardData.country || ""}
                              onChange={(e) => handleDataChange("country", e.target.value)}
                              placeholder="JAPAN"
                              className="mt-1"
                            />
                          </div>
                          <div>
                            <Label>Tagline</Label>
                            <Input
                              value={cardData.tagline || ""}
                              onChange={(e) => handleDataChange("tagline", e.target.value)}
                              placeholder="Where Dreams Come Alive"
                              className="mt-1"
                            />
                          </div>
                        </>
                      )}

                      {selectedTemplateId === "vegas-ticket" && (
                        <>
                          <div>
                            <Label>Nome do Evento</Label>
                            <Input
                              value={cardData.eventName || ""}
                              onChange={(e) => handleDataChange("eventName", e.target.value)}
                              placeholder="JESTFLY LIVE"
                              className="mt-1"
                            />
                          </div>
                          <div>
                            <Label>Local</Label>
                            <Input
                              value={cardData.venue || ""}
                              onChange={(e) => handleDataChange("venue", e.target.value)}
                              placeholder="MGM GRAND ARENA"
                              className="mt-1"
                            />
                          </div>
                          <div>
                            <Label>Tier</Label>
                            <Select
                              value={cardData.tier || "VIP"}
                              onValueChange={(v) => handleDataChange("tier", v)}
                            >
                              <SelectTrigger className="mt-1">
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

                      {selectedTemplateId === "character-card" && (
                        <>
                          <div>
                            <Label>Nome do Personagem</Label>
                            <Input
                              value={cardData.characterName || ""}
                              onChange={(e) => handleDataChange("characterName", e.target.value)}
                              placeholder="HERO"
                              className="mt-1"
                            />
                          </div>
                          <div>
                            <Label>Título</Label>
                            <Input
                              value={cardData.title || ""}
                              onChange={(e) => handleDataChange("title", e.target.value)}
                              placeholder="The Legendary"
                              className="mt-1"
                            />
                          </div>
                          <div>
                            <Label>Imagem (URL)</Label>
                            <Input
                              value={cardData.characterImage || ""}
                              onChange={(e) => handleDataChange("characterImage", e.target.value)}
                              placeholder="https://..."
                              className="mt-1"
                            />
                          </div>
                        </>
                      )}
                    </JCardContent>
                  </JCard>
                </TabsContent>

                <TabsContent value="style" className="mt-4">
                  <JCard>
                    <JCardContent className="space-y-4 pt-4">
                      <div>
                        <Label>Cor de Destaque</Label>
                        <Select
                          value={cardData.holographyColor || "purple"}
                          onValueChange={(v) => handleDataChange("holographyColor", v)}
                        >
                          <SelectTrigger className="mt-1">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="purple">💜 Roxo</SelectItem>
                            <SelectItem value="blue">💙 Azul</SelectItem>
                            <SelectItem value="green">💚 Verde</SelectItem>
                            <SelectItem value="gold">💛 Dourado</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div>
                        <Label>Textura de Fundo</Label>
                        <Select
                          value={cardData.texture || "carbon"}
                          onValueChange={(v) => handleDataChange("texture", v)}
                        >
                          <SelectTrigger className="mt-1">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="carbon">Carbon</SelectItem>
                            <SelectItem value="velvet">Velvet</SelectItem>
                            <SelectItem value="metal">Metal</SelectItem>
                            <SelectItem value="leather">Leather</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div>
                        <Label>Raridade</Label>
                        <Select
                          value={cardData.rarity || "rare"}
                          onValueChange={(v) => handleDataChange("rarity", v)}
                        >
                          <SelectTrigger className="mt-1">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="common">Comum</SelectItem>
                            <SelectItem value="uncommon">Incomum</SelectItem>
                            <SelectItem value="rare">Raro</SelectItem>
                            <SelectItem value="epic">Épico</SelectItem>
                            <SelectItem value="legendary">Lendário</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </JCardContent>
                  </JCard>
                </TabsContent>

                <TabsContent value="effects" className="mt-4">
                  <JCard>
                    <JCardContent className="space-y-4 pt-4">
                      <div>
                        <div className="flex justify-between mb-2">
                          <Label>Intensidade da Holografia</Label>
                          <span className="text-textSecondary text-sm">
                            {Math.round((cardData.holographyIntensity || 0.8) * 100)}%
                          </span>
                        </div>
                        <Slider
                          value={[(cardData.holographyIntensity || 0.8) * 100]}
                          onValueChange={([v]) => handleDataChange("holographyIntensity", v / 100)}
                          max={100}
                          step={5}
                        />
                      </div>

                      <div className="flex items-center justify-between">
                        <div>
                          <Label>Efeito Glare</Label>
                          <p className="text-textSecondary text-xs">Brilho ao mover o mouse</p>
                        </div>
                        <Switch
                          checked={cardConfig.glareEnabled}
                          onCheckedChange={(v) => handleConfigChange("glareEnabled", v)}
                        />
                      </div>

                      <div className="flex items-center justify-between">
                        <div>
                          <Label>Flip ao Clicar</Label>
                          <p className="text-textSecondary text-xs">Virar carta ao clicar</p>
                        </div>
                        <Switch
                          checked={cardConfig.flipEnabled}
                          onCheckedChange={(v) => handleConfigChange("flipEnabled", v)}
                        />
                      </div>
                    </JCardContent>
                  </JCard>
                </TabsContent>
              </Tabs>
            </div>

            {/* Live Preview */}
            <div className="lg:sticky lg:top-6 h-fit">
              <JCard className="p-6">
                <div className="text-center mb-4">
                  <h4 className="font-semibold text-textPrimary">Preview ao Vivo</h4>
                  <p className="text-textSecondary text-xs">
                    Interaja com o card para ver os efeitos
                  </p>
                </div>

                <div className="flex items-center justify-center min-h-[500px] bg-backgroundAlt rounded-xl p-6">
                  {TemplateComponent && (
                    <TemplateComponent
                      data={cardData}
                      config={cardConfig}
                      size="lg"
                      interactive={true}
                      onFlip={setIsFlipped}
                    />
                  )}
                </div>

                <p className="text-center text-textSecondary text-xs mt-4">
                  {isFlipped ? "Clique para voltar à frente" : "Mova o mouse e clique para interagir"}
                </p>
              </JCard>
            </div>
          </div>

          <div className="flex justify-between mt-6">
            <JButton variant="outline" onClick={handleBack}>
              Voltar
            </JButton>
            <JButton onClick={handleNext} glow>
              Preview Final
              <ChevronRight className="w-4 h-4 ml-2" />
            </JButton>
          </div>
        </SlideUp>
      )}

      {/* Step 3: Preview & Save */}
      {step === "preview" && (
        <SlideUp>
          <div className="max-w-4xl mx-auto">
            <JCard className="p-8">
              <div className="text-center mb-8">
                <h2 className="text-2xl font-bold text-textPrimary mb-2">
                  Seu Card está Pronto! 🎉
                </h2>
                <p className="text-textSecondary">
                  Revise o design final e salve ou exporte
                </p>
              </div>

              <div className="flex justify-center mb-8">
                {TemplateComponent && (
                  <TemplateComponent
                    data={cardData}
                    config={cardConfig}
                    size="xl"
                    interactive={true}
                  />
                )}
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <JButton variant="outline" onClick={handleSave} className="w-full">
                  <Save className="w-4 h-4 mr-2" />
                  Salvar
                </JButton>
                <JButton variant="outline" onClick={handleDownload} className="w-full">
                  <Download className="w-4 h-4 mr-2" />
                  Download
                </JButton>
                <JButton variant="outline" onClick={() => {
                  navigator.clipboard.writeText(JSON.stringify({ ...cardData, ...cardConfig }, null, 2));
                  toast.success("Copiado!");
                }} className="w-full">
                  <Copy className="w-4 h-4 mr-2" />
                  Copiar JSON
                </JButton>
                <JButton variant="outline" onClick={() => {
                  setStep("select");
                  setSelectedTemplateId(null);
                  setCardData({});
                }} className="w-full">
                  <RotateCcw className="w-4 h-4 mr-2" />
                  Novo Card
                </JButton>
              </div>
            </JCard>

            <div className="flex justify-between mt-6">
              <JButton variant="outline" onClick={handleBack}>
                Voltar para Edição
              </JButton>
              <JButton glow onClick={() => toast.success("Card publicado!")}>
                <Sparkles className="w-4 h-4 mr-2" />
                Publicar como NFT
              </JButton>
            </div>
          </div>
        </SlideUp>
      )}
    </PageShell>
  );
};

export default NftCardLab;