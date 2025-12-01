import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { 
  X, Search, Sparkles, Check, Image, Grid
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

import GlassCard from '@/components/ui/GlassCard';
import JButton from '@/components/ui/JButton';
import JBadge from '@/components/ui/JBadge';

const RARITY_COLORS = {
  common: 'border-gray-500/30',
  uncommon: 'border-green-500/30',
  rare: 'border-blue-500/30',
  epic: 'border-purple-500/30',
  legendary: 'border-amber-500/30',
  mythic: 'border-pink-500/30'
};

export default function NFTPickerModal({ onSelect, onClose }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedNft, setSelectedNft] = useState(null);

  // Fetch NFTs
  const { data: nfts = [], isLoading } = useQuery({
    queryKey: ['nft-picker-list'],
    queryFn: () => base44.entities.JestToken.list('-created_date', 100),
  });

  // Fetch Card Designs
  const { data: cardDesigns = [] } = useQuery({
    queryKey: ['card-designs-picker'],
    queryFn: () => base44.entities.CardDesign.list('-created_date', 50),
  });

  // Combine and filter
  const allItems = [
    ...nfts.map(n => ({ ...n, source: 'nft' })),
    ...cardDesigns.map(c => ({ 
      ...c, 
      source: 'card_design',
      name: c.name || 'Card Design',
      image_url: c.preview_url || c.image_url
    }))
  ];

  const filteredItems = allItems.filter(item => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      item.name?.toLowerCase().includes(query) ||
      item.artist_name?.toLowerCase().includes(query) ||
      item.rarity?.toLowerCase().includes(query)
    );
  });

  const handleConfirm = () => {
    if (selectedNft) {
      onSelect(selectedNft);
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          className="w-full max-w-4xl max-h-[80vh] bg-[#0a0a12] rounded-2xl border border-white/10 overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-white/10">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-purple-500/20 flex items-center justify-center">
                <Sparkles className="h-5 w-5 text-purple-400" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-white">Selecionar NFT</h2>
                <p className="text-sm text-gray-500">Escolha um NFT ou Card Design</p>
              </div>
            </div>
            <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-lg transition-colors">
              <X className="h-5 w-5 text-gray-400" />
            </button>
          </div>

          {/* Search */}
          <div className="p-4 border-b border-white/5">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar por nome, artista ou raridade..."
                className="pl-10 bg-white/5 border-white/10 text-white"
              />
            </div>
          </div>

          {/* Grid */}
          <div className="p-4 overflow-y-auto max-h-[50vh]">
            {isLoading ? (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[...Array(8)].map((_, i) => (
                  <div key={i} className="aspect-square rounded-xl bg-white/5 animate-pulse" />
                ))}
              </div>
            ) : filteredItems.length === 0 ? (
              <div className="text-center py-12">
                <Image className="h-12 w-12 text-gray-600 mx-auto mb-4" />
                <p className="text-gray-500">Nenhum NFT encontrado</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {filteredItems.map((item) => (
                  <button
                    key={`${item.source}-${item.id}`}
                    onClick={() => setSelectedNft(item)}
                    className={cn(
                      "relative aspect-square rounded-xl overflow-hidden border-2 transition-all",
                      selectedNft?.id === item.id 
                        ? "border-purple-500 ring-2 ring-purple-500/30" 
                        : RARITY_COLORS[item.rarity] || "border-white/10 hover:border-white/30"
                    )}
                  >
                    {item.image_url ? (
                      <img 
                        src={item.image_url} 
                        alt={item.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-purple-500/20 to-pink-500/20 flex items-center justify-center">
                        <Sparkles className="h-8 w-8 text-white/30" />
                      </div>
                    )}

                    {/* Overlay with info */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent">
                      <div className="absolute bottom-0 left-0 right-0 p-2">
                        <p className="text-xs font-medium text-white truncate">{item.name}</p>
                        {item.rarity && (
                          <JBadge variant="secondary" size="sm" className="mt-1 text-[10px] capitalize">
                            {item.rarity}
                          </JBadge>
                        )}
                      </div>
                    </div>

                    {/* Selected check */}
                    {selectedNft?.id === item.id && (
                      <div className="absolute top-2 right-2 w-6 h-6 rounded-full bg-purple-500 flex items-center justify-center">
                        <Check className="h-4 w-4 text-white" />
                      </div>
                    )}

                    {/* Source badge */}
                    <div className="absolute top-2 left-2">
                      <JBadge variant="secondary" size="sm" className="text-[10px]">
                        {item.source === 'card_design' ? 'Card' : 'NFT'}
                      </JBadge>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between p-4 border-t border-white/10">
            <p className="text-sm text-gray-500">
              {selectedNft ? `Selecionado: ${selectedNft.name}` : 'Nenhum item selecionado'}
            </p>
            <div className="flex items-center gap-2">
              <JButton variant="ghost" onClick={onClose}>
                Cancelar
              </JButton>
              <JButton 
                onClick={handleConfirm}
                disabled={!selectedNft}
                glow={!!selectedNft}
              >
                <Check className="h-4 w-4 mr-1" />
                Confirmar
              </JButton>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}