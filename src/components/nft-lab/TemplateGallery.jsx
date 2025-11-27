import React, { useState } from 'react';
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Sparkles, Trophy, MapPin, User, Ticket, 
  Check, ChevronRight, Palette
} from 'lucide-react';
import JCard, { JCardHeader, JCardTitle, JCardDescription } from "@/components/ui/JCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";

// Template Previews (mini versions)
import PremiumBlackDeck from './templates/PremiumBlackDeck';
import SportsCard from './templates/SportsCard';
import LocationPinCard from './templates/LocationPinCard';
import CharacterCard from './templates/CharacterCard';
import VegasTicketCard from './templates/VegasTicketCard';

const TEMPLATES = [
  {
    id: "blank",
    name: "Blank Card",
    description: "Comece do zero com um canvas em branco",
    icon: Palette,
    category: "basic",
    component: null,
  },
  {
    id: "premium-black-deck",
    name: "Premium Black Deck",
    description: "Carta de baralho premium com holografia",
    icon: Sparkles,
    category: "premium",
    component: PremiumBlackDeck,
    preview: {
      title: "JESTFLY",
      subtitle: "PREMIUM COLLECTION",
      centerSymbol: "♠",
    }
  },
  {
    id: "sports-card",
    name: "Sports Card",
    description: "Card esportivo com stats e parallax 3D",
    icon: Trophy,
    category: "sports",
    component: SportsCard,
    preview: {
      athleteName: "PLAYER",
      teamName: "TEAM",
      sportIcon: "⚽",
    }
  },
  {
    id: "location-pin",
    name: "Location Pin",
    description: "Card de localização com efeito holográfico",
    icon: MapPin,
    category: "location",
    component: LocationPinCard,
    preview: {
      locationName: "TOKYO",
      country: "JAPAN",
    }
  },
  {
    id: "character-card",
    name: "Character Card",
    description: "Card de personagem com depth layers",
    icon: User,
    category: "character",
    component: CharacterCard,
    preview: {
      characterName: "HERO",
      title: "The Legendary",
    }
  },
  {
    id: "vegas-ticket",
    name: "Vegas Ticket",
    description: "Ingresso premium estilo Las Vegas",
    icon: Ticket,
    category: "ticket",
    component: VegasTicketCard,
    preview: {
      eventName: "JESTFLY LIVE",
      venue: "MGM GRAND",
    }
  },
];

const TemplateCard = ({ template, selected, onSelect }) => {
  const Icon = template.icon;
  const isBlank = template.id === "blank";

  return (
    <motion.div
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      className={cn(
        "relative p-4 rounded-xl border-2 cursor-pointer transition-all duration-300",
        selected
          ? "border-primary bg-primary/10"
          : "border-borderSubtle bg-surface hover:border-primary/30"
      )}
      onClick={() => onSelect(template)}
    >
      {selected && (
        <div className="absolute top-2 right-2 w-6 h-6 rounded-full bg-primary flex items-center justify-center">
          <Check className="w-4 h-4 text-white" />
        </div>
      )}

      <div className="flex items-start gap-3">
        <div className={cn(
          "w-10 h-10 rounded-lg flex items-center justify-center",
          selected ? "bg-primary" : "bg-surfaceAlt"
        )}>
          <Icon className={cn(
            "w-5 h-5",
            selected ? "text-white" : "text-textSecondary"
          )} />
        </div>
        <div className="flex-1">
          <h4 className="font-semibold text-textPrimary text-sm">{template.name}</h4>
          <p className="text-textSecondary text-xs mt-0.5">{template.description}</p>
          {!isBlank && (
            <JBadge variant="secondary" size="sm" className="mt-2">
              {template.category}
            </JBadge>
          )}
        </div>
      </div>
    </motion.div>
  );
};

const TemplateGallery = ({ onSelect, selected }) => {
  const [hoveredTemplate, setHoveredTemplate] = useState(null);

  const handleSelect = (template) => {
    onSelect?.(template);
  };

  const previewTemplate = hoveredTemplate || TEMPLATES.find(t => t.id === selected);

  return (
    <div className="grid lg:grid-cols-2 gap-6">
      {/* Template List */}
      <div>
        <JCard>
          <JCardHeader>
            <JCardTitle>Escolha um Template</JCardTitle>
            <JCardDescription>
              Selecione um modelo base ou comece do zero
            </JCardDescription>
          </JCardHeader>
          <div className="grid gap-3">
            {TEMPLATES.map((template) => (
              <div
                key={template.id}
                onMouseEnter={() => setHoveredTemplate(template)}
                onMouseLeave={() => setHoveredTemplate(null)}
              >
                <TemplateCard
                  template={template}
                  selected={selected === template.id}
                  onSelect={handleSelect}
                />
              </div>
            ))}
          </div>
        </JCard>
      </div>

      {/* Preview */}
      <div className="lg:sticky lg:top-6 h-fit">
        <JCard className="p-6">
          <div className="text-center mb-4">
            <h4 className="font-semibold text-textPrimary">Preview</h4>
            <p className="text-textSecondary text-xs">
              {previewTemplate?.name || "Selecione um template"}
            </p>
          </div>

          <div className="flex items-center justify-center min-h-[400px] bg-backgroundAlt rounded-xl p-4">
            <AnimatePresence mode="wait">
              {previewTemplate?.component ? (
                <motion.div
                  key={previewTemplate.id}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ duration: 0.2 }}
                >
                  <previewTemplate.component
                    data={previewTemplate.preview}
                    size="md"
                    interactive={true}
                  />
                </motion.div>
              ) : (
                <motion.div
                  key="blank"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="w-64 h-96 rounded-2xl border-2 border-dashed border-borderSubtle flex items-center justify-center"
                >
                  <div className="text-center">
                    <Palette className="w-12 h-12 text-textSecondary/50 mx-auto mb-3" />
                    <p className="text-textSecondary text-sm">Canvas em Branco</p>
                    <p className="text-textSecondary/50 text-xs mt-1">
                      Crie seu design do zero
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {previewTemplate && previewTemplate.id !== "blank" && (
            <p className="text-center text-textSecondary text-xs mt-4">
              Mova o mouse sobre o card para ver o efeito parallax
            </p>
          )}
        </JCard>
      </div>
    </div>
  );
};

export { TEMPLATES };
export default TemplateGallery;