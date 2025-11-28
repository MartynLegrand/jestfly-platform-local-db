import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { 
  Search, Sparkles, Check, Package, X, ChevronDown
} from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import JBadge from "@/components/ui/JBadge";
import { cn } from "@/lib/utils";

// Cards para preview
import BasicCard from "@/components/nft-lab/cards/BasicCard";
import HolographicCard from "@/components/nft-lab/cards/HolographicCard";
import PremiumCard from "@/components/nft-lab/cards/PremiumCard";
import TraditionalCard from "@/components/nft-lab/cards/TraditionalCard";
import PassTicket from "@/components/nft-lab/cards/PassTicket";

const CARD_COMPONENTS = {
  basic: BasicCard,
  holographic: HolographicCard,
  premium: PremiumCard,
  traditional: TraditionalCard,
  pass: PassTicket,
};

const RARITY_COLORS = {
  Common: '#6B7280',
  Uncommon: '#10B981',
  Rare: '#3B82F6',
  Epic: '#8B5CF6',
  Legendary: '#F59E0B',
};

/**
 * NFTCardPicker - Componente para selecionar um NFT Card da galeria
 * Usado em: ArtistAirdrop, ArtistStore, Challenges, etc.
 */
export default function NFTCardPicker({
  isOpen,
  onClose,
  onSelect,
  selectedId,
  title = "Selecionar NFT Card",
  filterByArtist = true, // Se true, filtra apenas cards do artista logado
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [rarityFilter, setRarityFilter] = useState('all');

  const { data: user } = useQuery({
    queryKey: ['current-user'],
    queryFn: () => base44.auth.me(),
  });

  const { data: designs = [], isLoading } = useQuery({
    queryKey: ['card-designs-picker', user?.email, filterByArtist],
    queryFn: async () => {
      if (filterByArtist && user?.email) {
        return base44.entities.CardDesign.filter({ artist_id: user.email });
      }
      return base44.entities.CardDesign.list('-created_date', 100);
    },
    enabled: isOpen && (!filterByArtist || !!user?.email),
  });

  const filteredDesigns = designs.filter(d => {
    const data = d.card_data || {};
    const matchesSearch = !searchQuery || 
      (data.name?.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (data.collection?.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesRarity = rarityFilter === 'all' || data.rarity === rarityFilter;
    return matchesSearch && matchesRarity;
  });

  const handleSelect = (design) => {
    onSelect({
      id: design.id,
      name: design.card_data?.name || design.name,
      collection: design.card_data?.collection,
      rarity: design.card_data?.rarity || 'Common',
      template_id: design.template_id,
      thumbnail_url: design.thumbnail_url || design.card_data?.imageUrl,
      card_data: design.card_data,
      hasPhysicalProduct: design.card_data?.hasPhysicalProduct,
    });
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl bg-[#0a0a0f] border-gray-800 max-h-[85vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="text-white flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-purple-500" />
            {title}
          </DialogTitle>
        </DialogHeader>

        {/* Filters */}
        <div className="flex gap-3 py-3 border-b border-gray-800">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
            <Input
              placeholder="Buscar por nome..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 bg-black/30 border-gray-700"
            />
          </div>
          <Select value={rarityFilter} onValueChange={setRarityFilter}>
            <SelectTrigger className="w-40 bg-black/30 border-gray-700">
              <SelectValue placeholder="Raridade" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas</SelectItem>
              {Object.keys(RARITY_COLORS).map(r => (
                <SelectItem key={r} value={r}>{r}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Cards Grid */}
        <div className="flex-1 overflow-y-auto py-4">
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Sparkles className="w-8 h-8 text-purple-500 animate-pulse" />
            </div>
          ) : filteredDesigns.length === 0 ? (
            <div className="text-center py-12">
              <Sparkles className="w-12 h-12 text-gray-700 mx-auto mb-3" />
              <p className="text-gray-400">Nenhum card encontrado</p>
              <p className="text-sm text-gray-500 mt-1">Crie cards no NFT Card Lab primeiro</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {filteredDesigns.map((design) => {
                const data = design.card_data || {};
                const CardComponent = CARD_COMPONENTS[design.template_id] || BasicCard;
                const isSelected = selectedId === design.id;
                const hasPhysical = data.hasPhysicalProduct;

                return (
                  <motion.div
                    key={design.id}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => handleSelect(design)}
                    className={cn(
                      "relative bg-[#111118] border rounded-xl p-3 cursor-pointer transition-all",
                      isSelected 
                        ? "border-purple-500 ring-2 ring-purple-500/30" 
                        : "border-gray-800 hover:border-purple-500/50"
                    )}
                  >
                    {/* Selected indicator */}
                    {isSelected && (
                      <div className="absolute top-2 right-2 z-10 w-6 h-6 bg-purple-500 rounded-full flex items-center justify-center">
                        <Check className="w-4 h-4 text-white" />
                      </div>
                    )}

                    {/* Physical badge */}
                    {hasPhysical && (
                      <div className="absolute top-2 left-2 z-10">
                        <div className="h-5 px-1.5 bg-emerald-500/20 border border-emerald-500/30 rounded flex items-center">
                          <Package className="w-3 h-3 text-emerald-400" />
                        </div>
                      </div>
                    )}

                    {/* Card Preview */}
                    <div className="flex justify-center mb-3 transform scale-[0.45] origin-top -my-20">
                      <CardComponent {...data} />
                    </div>

                    {/* Info */}
                    <div className="mt-2 space-y-1">
                      <h4 className="font-medium text-white text-sm truncate">{data.name || design.name}</h4>
                      <div className="flex items-center justify-between">
                        <span 
                          className="text-[10px] font-medium px-1.5 py-0.5 rounded-full"
                          style={{ 
                            backgroundColor: `${RARITY_COLORS[data.rarity] || '#6B7280'}20`,
                            color: RARITY_COLORS[data.rarity] || '#6B7280'
                          }}
                        >
                          {data.rarity || 'Common'}
                        </span>
                        <span className="text-[10px] text-gray-500">{design.template_id}</span>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="pt-4 border-t border-gray-800 flex justify-end">
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/**
 * NFTCardSelector - Versão inline/compacta para usar em formulários
 */
export function NFTCardSelector({
  value,
  onChange,
  placeholder = "Selecionar NFT Card",
  filterByArtist = true,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedCard, setSelectedCard] = useState(null);

  const handleSelect = (card) => {
    setSelectedCard(card);
    onChange?.(card);
  };

  const handleClear = (e) => {
    e.stopPropagation();
    setSelectedCard(null);
    onChange?.(null);
  };

  return (
    <>
      <div
        onClick={() => setIsOpen(true)}
        className={cn(
          "flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all",
          selectedCard 
            ? "bg-purple-500/10 border-purple-500/30" 
            : "bg-black/30 border-gray-700 hover:border-purple-500/30"
        )}
      >
        {selectedCard ? (
          <>
            {selectedCard.thumbnail_url ? (
              <img 
                src={selectedCard.thumbnail_url} 
                alt={selectedCard.name}
                className="w-10 h-10 rounded-lg object-cover"
              />
            ) : (
              <div className="w-10 h-10 rounded-lg bg-purple-500/20 flex items-center justify-center">
                <Sparkles className="w-5 h-5 text-purple-400" />
              </div>
            )}
            <div className="flex-1 min-w-0">
              <p className="font-medium text-white text-sm truncate">{selectedCard.name}</p>
              <p className="text-xs text-gray-400">{selectedCard.rarity} • {selectedCard.template_id}</p>
            </div>
            <button
              onClick={handleClear}
              className="p-1 hover:bg-white/10 rounded-full transition-colors"
            >
              <X className="w-4 h-4 text-gray-400" />
            </button>
          </>
        ) : (
          <>
            <div className="w-10 h-10 rounded-lg bg-gray-800 flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-gray-500" />
            </div>
            <div className="flex-1">
              <p className="text-gray-400 text-sm">{placeholder}</p>
            </div>
            <ChevronDown className="w-4 h-4 text-gray-500" />
          </>
        )}
      </div>

      <NFTCardPicker
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        onSelect={handleSelect}
        selectedId={selectedCard?.id || value?.id}
        filterByArtist={filterByArtist}
      />
    </>
  );
}