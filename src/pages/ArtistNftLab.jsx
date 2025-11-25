import React, { useState, useRef } from 'react';
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Sparkles, Save, Download, Shuffle, Upload, Image as ImageIcon,
  Palette, Sliders, FileText, CheckCircle2
} from "lucide-react";
import PageShell, { SectionBlock } from "@/components/ui/PageShell";
import JCard from "@/components/ui/JCard";
import JButton from "@/components/ui/JButton";
import JInput from "@/components/ui/JInput";
import JTextarea from "@/components/ui/JTextarea";
import JSelect from "@/components/ui/JSelect";
import JSwitch from "@/components/ui/JSwitch";
import JTabs from "@/components/ui/JTabs";
import { Slider } from "@/components/ui/slider";
import NFTCardPreview from "@/components/nft/NFTCardPreview";
import CertificateCard from "@/components/nft/cards/CertificateCard";
import { SlideUp } from "@/components/ui/FadeIn";

const CARD_STYLES = [
  { value: "basic", label: "Basic" },
  { value: "holographic", label: "Holographic" },
  { value: "premium", label: "Premium" },
  { value: "pass", label: "Pass/Ticket" },
  { value: "traditional", label: "Traditional" }
];

const RARITY_OPTIONS = [
  { value: "common", label: "Common" },
  { value: "uncommon", label: "Uncommon" },
  { value: "rare", label: "Rare" },
  { value: "epic", label: "Epic" },
  { value: "legendary", label: "Legendary" }
];

const SUIT_OPTIONS = [
  { value: "spades", label: "♠ Spades" },
  { value: "hearts", label: "♥ Hearts" },
  { value: "diamonds", label: "♦ Diamonds" },
  { value: "clubs", label: "♣ Clubs" }
];

const DEFAULT_CARD_DATA = {
  name: "Cosmic Explorer #4721",
  collection: "Space Odyssey",
  rarity: "legendary",
  price: "500",
  currency: "JC",
  edition: "1",
  totalEditions: "100",
  imageUrl: "",
  artistName: "",
  attributes: [
    { trait: "Power", value: "95" },
    { trait: "Speed", value: "88" }
  ],
  primaryColor: "#FFD700",
  secondaryColor: "#000000",
  holoSticker: true,
  eventDate: "25 Dec 2025",
  venue: "Premium Arena",
  suit: "spades",
  cardNumber: "A"
};

export default function ArtistNftLab() {
  const [activeStyle, setActiveStyle] = useState("basic");
  const [cardData, setCardData] = useState(DEFAULT_CARD_DATA);
  const [saveStatus, setSaveStatus] = useState("idle");
  const [showCertificate, setShowCertificate] = useState(false);
  const fileInputRef = useRef(null);

  const queryClient = useQueryClient();

  const createToken = useMutation({
    mutationFn: (data) => base44.entities.JestToken.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries(['artist-nfts']);
      setSaveStatus("saved");
      setTimeout(() => setSaveStatus("idle"), 2000);
    }
  });

  const updateField = (field, value) => {
    setCardData(prev => ({ ...prev, [field]: value }));
  };

  const randomizeRarity = () => {
    const rarities = ["common", "uncommon", "rare", "epic", "legendary"];
    const weights = [40, 25, 20, 10, 5];
    const totalWeight = weights.reduce((a, b) => a + b, 0);
    let random = Math.random() * totalWeight;
    
    for (let i = 0; i < rarities.length; i++) {
      random -= weights[i];
      if (random <= 0) {
        updateField("rarity", rarities[i]);
        return;
      }
    }
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    try {
      const result = await base44.integrations.Core.UploadFile({ file });
      updateField("imageUrl", result.file_url);
    } catch (error) {
      console.error("Upload failed:", error);
    }
  };

  const handleSave = () => {
    setSaveStatus("saving");
    createToken.mutate({
      name: cardData.name,
      description: cardData.collection,
      image_url: cardData.imageUrl,
      token_type: activeStyle === "pass" ? "access_pass" : "collectible",
      rarity: cardData.rarity,
      price: parseFloat(cardData.price) || 0,
      edition: parseInt(cardData.edition) || 1,
      total_editions: parseInt(cardData.totalEditions) || 100,
      is_for_sale: true,
      metadata: {
        style: activeStyle,
        attributes: cardData.attributes,
        primaryColor: cardData.primaryColor,
        secondaryColor: cardData.secondaryColor
      }
    });
  };

  const tabItems = [
    { value: "basic", label: "Basic", icon: FileText },
    { value: "design", label: "Design", icon: Palette },
    { value: "attributes", label: "Attributes", icon: Sliders }
  ];

  return (
    <PageShell
      title="NFT Lab"
      subtitle="Create professional NFT cards with multiple styles"
    >
      <div className="grid lg:grid-cols-[1fr_400px] gap-8">
        
        {/* Preview Panel */}
        <div className="order-2 lg:order-1">
          <SlideUp>
            <JCard className="p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-semibold text-textPrimary flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-primary" />
                  Card Preview
                </h2>
                <JButton 
                  variant="ghost" 
                  size="sm"
                  onClick={() => setShowCertificate(!showCertificate)}
                >
                  {showCertificate ? "Show Card" : "Show Certificate"}
                </JButton>
              </div>

              <div className="flex justify-center items-center min-h-[500px] py-8">
                {showCertificate ? (
                  <CertificateCard
                    cardName={cardData.name}
                    collection={cardData.collection}
                    rarity={cardData.rarity}
                    edition={`${cardData.edition}/${cardData.totalEditions}`}
                    cardId={`JT-2025-${String(Math.random()).slice(2, 8)}`}
                    mintDate={new Date().toISOString()}
                    authenticityHash={`0x${String(Math.random()).slice(2, 18)}...${String(Math.random()).slice(2, 6)}`}
                  />
                ) : (
                  <NFTCardPreview 
                    style={activeStyle} 
                    cardData={cardData}
                  />
                )}
              </div>

              <p className="text-sm text-textSecondary text-center mt-4">
                Move your mouse over the card to see 3D effects
              </p>

              {/* Actions */}
              <div className="flex gap-3 mt-6">
                <JButton
                  onClick={handleSave}
                  className="flex-1"
                  disabled={saveStatus === "saving"}
                  glow={saveStatus === "saved"}
                >
                  {saveStatus === "saved" ? (
                    <>
                      <CheckCircle2 className="h-4 w-4 mr-2" />
                      Saved!
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4 mr-2" />
                      Save to Gallery
                    </>
                  )}
                </JButton>
                <JButton variant="outline">
                  <Download className="h-4 w-4 mr-2" />
                  Export
                </JButton>
              </div>
            </JCard>
          </SlideUp>
        </div>

        {/* Customization Panel */}
        <div className="order-1 lg:order-2 space-y-6">
          
          {/* Style Selector */}
          <SlideUp delay={0.05}>
            <JCard>
              <h3 className="font-semibold text-textPrimary mb-4">Card Style</h3>
              <div className="grid grid-cols-5 gap-2">
                {CARD_STYLES.map(style => (
                  <button
                    key={style.value}
                    onClick={() => setActiveStyle(style.value)}
                    className={`px-3 py-2 rounded-lg text-xs font-medium transition-all ${
                      activeStyle === style.value
                        ? "bg-primary text-white"
                        : "bg-surfaceAlt text-textSecondary hover:bg-surface border border-borderSubtle"
                    }`}
                  >
                    {style.label}
                  </button>
                ))}
              </div>
            </JCard>
          </SlideUp>

          {/* Customization Tabs */}
          <SlideUp delay={0.1}>
            <JCard className="p-0 overflow-hidden">
              <JTabs items={tabItems} defaultValue="basic">
                {/* Basic Tab */}
                <div data-value="basic" className="p-6 space-y-4">
                  <JInput
                    label="NFT Name"
                    value={cardData.name}
                    onChange={(e) => updateField("name", e.target.value)}
                    placeholder="Enter NFT name"
                  />

                  <JInput
                    label="Collection"
                    value={cardData.collection}
                    onChange={(e) => updateField("collection", e.target.value)}
                    placeholder="Collection name"
                  />

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-textSecondary">Rarity</label>
                      <div className="flex gap-2">
                        <JSelect
                          value={cardData.rarity}
                          onValueChange={(v) => updateField("rarity", v)}
                          options={RARITY_OPTIONS}
                          className="flex-1"
                        />
                        <JButton variant="outline" size="icon" onClick={randomizeRarity}>
                          <Shuffle className="h-4 w-4" />
                        </JButton>
                      </div>
                    </div>
                    <JInput
                      label="Price (JC)"
                      type="number"
                      value={cardData.price}
                      onChange={(e) => updateField("price", e.target.value)}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <JInput
                      label="Edition"
                      value={cardData.edition}
                      onChange={(e) => updateField("edition", e.target.value)}
                    />
                    <JInput
                      label="Total Editions"
                      value={cardData.totalEditions}
                      onChange={(e) => updateField("totalEditions", e.target.value)}
                    />
                  </div>

                  <JInput
                    label="Artist Name"
                    value={cardData.artistName}
                    onChange={(e) => updateField("artistName", e.target.value)}
                    placeholder="Your artist name"
                  />

                  {/* Pass-specific fields */}
                  {activeStyle === "pass" && (
                    <>
                      <JInput
                        label="Event Date"
                        value={cardData.eventDate}
                        onChange={(e) => updateField("eventDate", e.target.value)}
                        placeholder="25 Dec 2025"
                      />
                      <JInput
                        label="Venue"
                        value={cardData.venue}
                        onChange={(e) => updateField("venue", e.target.value)}
                        placeholder="Arena name"
                      />
                    </>
                  )}

                  {/* Traditional-specific fields */}
                  {activeStyle === "traditional" && (
                    <div className="grid grid-cols-2 gap-4">
                      <JSelect
                        label="Suit"
                        value={cardData.suit}
                        onValueChange={(v) => updateField("suit", v)}
                        options={SUIT_OPTIONS}
                      />
                      <JInput
                        label="Card Number"
                        value={cardData.cardNumber}
                        onChange={(e) => updateField("cardNumber", e.target.value)}
                        placeholder="A, K, Q, J, 10..."
                      />
                    </div>
                  )}
                </div>

                {/* Design Tab */}
                <div data-value="design" className="p-6 space-y-4">
                  {/* Image Upload */}
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-textSecondary">Card Image</label>
                    <div 
                      onClick={() => fileInputRef.current?.click()}
                      className="border-2 border-dashed border-borderSubtle rounded-xl p-8 text-center cursor-pointer hover:border-primary/50 transition-colors"
                    >
                      {cardData.imageUrl ? (
                        <img 
                          src={cardData.imageUrl} 
                          alt="Preview" 
                          className="w-24 h-24 object-cover rounded-lg mx-auto mb-2"
                        />
                      ) : (
                        <Upload className="h-8 w-8 text-textSecondary mx-auto mb-2" />
                      )}
                      <p className="text-sm text-textSecondary">
                        {cardData.imageUrl ? "Click to change" : "Drop artwork or click to upload"}
                      </p>
                      <p className="text-xs text-textSecondary/60 mt-1">PNG, JPG, GIF up to 10MB</p>
                    </div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                  </div>

                  {/* Premium Colors */}
                  {activeStyle === "premium" && (
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-sm font-medium text-textSecondary">Primary Color</label>
                        <input
                          type="color"
                          value={cardData.primaryColor}
                          onChange={(e) => updateField("primaryColor", e.target.value)}
                          className="w-full h-10 rounded-lg cursor-pointer"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-medium text-textSecondary">Secondary Color</label>
                        <input
                          type="color"
                          value={cardData.secondaryColor}
                          onChange={(e) => updateField("secondaryColor", e.target.value)}
                          className="w-full h-10 rounded-lg cursor-pointer"
                        />
                      </div>
                    </div>
                  )}

                  {/* Holo Sticker Toggle */}
                  {(activeStyle === "holographic" || activeStyle === "premium") && (
                    <JSwitch
                      label="Holographic Sticker"
                      description="Show animated holographic authenticity seal"
                      checked={cardData.holoSticker}
                      onCheckedChange={(v) => updateField("holoSticker", v)}
                    />
                  )}
                </div>

                {/* Attributes Tab */}
                <div data-value="attributes" className="p-6 space-y-4">
                  <p className="text-sm text-textSecondary mb-4">
                    Add custom attributes to your NFT card
                  </p>
                  
                  {cardData.attributes.map((attr, idx) => (
                    <div key={idx} className="grid grid-cols-2 gap-3">
                      <JInput
                        placeholder="Trait name"
                        value={attr.trait}
                        onChange={(e) => {
                          const newAttrs = [...cardData.attributes];
                          newAttrs[idx] = { ...attr, trait: e.target.value };
                          updateField("attributes", newAttrs);
                        }}
                      />
                      <JInput
                        placeholder="Value"
                        value={attr.value}
                        onChange={(e) => {
                          const newAttrs = [...cardData.attributes];
                          newAttrs[idx] = { ...attr, value: e.target.value };
                          updateField("attributes", newAttrs);
                        }}
                      />
                    </div>
                  ))}

                  <JButton
                    variant="outline"
                    size="sm"
                    onClick={() => updateField("attributes", [...cardData.attributes, { trait: "", value: "" }])}
                    className="w-full"
                  >
                    + Add Attribute
                  </JButton>
                </div>
              </JTabs>
            </JCard>
          </SlideUp>
        </div>
      </div>
    </PageShell>
  );
}