import React from 'react';
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { motion } from "framer-motion";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import GlassCard from "@/components/ui/GlassCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import NFTVisualAsset from './NFTVisualAsset';
import { ArrowRight } from "lucide-react";

export default function ConfigurableCardGrid({ id, config = {}, globalStyles = {} }) {
  const {
    title,
    subtitle,
    columns = 3,
    card_style = 'glass',
    source_type = 'static',
    source_entity,
    source_filter = {},
    nft_collection_id,
    static_cards = [],
    show_cta = false,
    cta_text,
    cta_link
  } = config;

  // Fetch NFTs if source is nft_collection
  const { data: nfts = [] } = useQuery({
    queryKey: ['card-grid-nfts', nft_collection_id],
    queryFn: () => base44.entities.JestToken.filter({ collection_id: nft_collection_id }),
    enabled: source_type === 'nft_collection' && !!nft_collection_id
  });

  // Fetch store items if source is store_items
  const { data: storeItems = [] } = useQuery({
    queryKey: ['card-grid-store'],
    queryFn: () => base44.entities.StoreItem.filter({ is_available: true }),
    enabled: source_type === 'store_items'
  });

  // Fetch custom entity if specified
  const { data: entityItems = [] } = useQuery({
    queryKey: ['card-grid-entity', source_entity, source_filter],
    queryFn: () => base44.entities[source_entity]?.filter(source_filter),
    enabled: source_type === 'entity' && !!source_entity
  });

  // Determine cards to display
  let cards = [];
  switch (source_type) {
    case 'nft_collection':
      cards = nfts.map(nft => ({
        id: nft.id,
        title: nft.name,
        description: nft.description,
        image_url: nft.image_url,
        nft_id: nft.id,
        badge_text: nft.rarity,
        link: `NFTMarketplace?nft=${nft.id}`
      }));
      break;
    case 'store_items':
      cards = storeItems.map(item => ({
        id: item.id,
        title: item.name,
        description: item.description,
        image_url: item.image_url,
        badge_text: item.category,
        link: `PublicStore?item=${item.id}`
      }));
      break;
    case 'entity':
      cards = entityItems.map(item => ({
        id: item.id,
        title: item.name || item.title,
        description: item.description,
        image_url: item.image_url || item.cover_url,
        link: item.link
      }));
      break;
    default:
      cards = static_cards;
  }

  const gridCols = {
    1: 'grid-cols-1',
    2: 'grid-cols-1 md:grid-cols-2',
    3: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3',
    4: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-4',
    5: 'grid-cols-2 md:grid-cols-3 lg:grid-cols-5',
    6: 'grid-cols-2 md:grid-cols-3 lg:grid-cols-6'
  }[columns] || 'grid-cols-3';

  const handleCta = () => {
    if (cta_link?.startsWith('http')) {
      window.location.href = cta_link;
    } else if (cta_link) {
      window.location.href = createPageUrl(cta_link);
    }
  };

  return (
    <section id={id} className="py-16 px-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        {(title || subtitle) && (
          <div className="text-center mb-12">
            {title && (
              <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">{title}</h2>
            )}
            {subtitle && (
              <p className="text-gray-400 max-w-2xl mx-auto">{subtitle}</p>
            )}
          </div>
        )}

        {/* Grid */}
        <div className={cn("grid gap-6", gridCols)}>
          {cards.map((card, idx) => (
            <motion.div
              key={card.id || idx}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: idx * 0.1 }}
            >
              {card.nft_id && card_style === 'nft' ? (
                <NFTVisualAsset 
                  nftId={card.nft_id} 
                  showEffects 
                  interactive
                  link={card.link}
                />
              ) : (
                <CardWrapper card={card} style={card_style} />
              )}
            </motion.div>
          ))}
        </div>

        {/* CTA */}
        {show_cta && cta_text && (
          <div className="text-center mt-12">
            <JButton onClick={handleCta} variant="secondary" size="lg">
              {cta_text}
              <ArrowRight className="h-5 w-5 ml-2" />
            </JButton>
          </div>
        )}
      </div>
    </section>
  );
}

function CardWrapper({ card, style }) {
  const content = (
    <GlassCard hover className="overflow-hidden group">
      {/* Image */}
      {card.image_url && (
        <div className="relative aspect-[4/3] overflow-hidden">
          <img 
            src={card.image_url} 
            alt={card.title}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
          />
          {card.badge_text && (
            <div className="absolute top-3 left-3">
              <JBadge variant={card.badge_variant || 'default'} size="sm">
                {card.badge_text}
              </JBadge>
            </div>
          )}
        </div>
      )}

      {/* Content */}
      <div className="p-4">
        <h3 className="font-semibold text-white mb-1 group-hover:text-purple-400 transition-colors">
          {card.title}
        </h3>
        {card.description && (
          <p className="text-sm text-gray-400 line-clamp-2">{card.description}</p>
        )}
      </div>
    </GlassCard>
  );

  if (card.link) {
    const isExternal = card.link.startsWith('http');
    if (isExternal) {
      return <a href={card.link} target="_blank" rel="noopener noreferrer">{content}</a>;
    }
    return <Link to={createPageUrl(card.link)}>{content}</Link>;
  }

  return content;
}