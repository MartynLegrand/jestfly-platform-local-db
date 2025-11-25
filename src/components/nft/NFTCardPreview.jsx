import React from 'react';
import BasicCard from './cards/BasicCard';
import HolographicCard from './cards/HolographicCard';
import PremiumCard from './cards/PremiumCard';
import PassTicketCard from './cards/PassTicketCard';
import TraditionalCard from './cards/TraditionalCard';

export default function NFTCardPreview({ 
  style = "basic",
  cardData = {},
  className 
}) {
  const commonProps = {
    name: cardData.name || "NFT Card",
    collection: cardData.collection || "Collection",
    rarity: cardData.rarity || "rare",
    price: cardData.price || "100",
    currency: cardData.currency || "JC",
    edition: cardData.edition || "1",
    totalEditions: cardData.totalEditions || "100",
    imageUrl: cardData.imageUrl,
    artistName: cardData.artistName,
    attributes: cardData.attributes || [],
    className
  };

  switch (style) {
    case 'holographic':
      return <HolographicCard {...commonProps} holoSticker={cardData.holoSticker !== false} />;
    
    case 'premium':
      return (
        <PremiumCard 
          {...commonProps}
          primaryColor={cardData.primaryColor || "#FFD700"}
          secondaryColor={cardData.secondaryColor || "#000000"}
          holoSticker={cardData.holoSticker !== false}
        />
      );
    
    case 'pass':
      return (
        <PassTicketCard 
          {...commonProps}
          eventDate={cardData.eventDate || "25 Dec 2025"}
          venue={cardData.venue || "Premium Arena"}
        />
      );
    
    case 'traditional':
      return (
        <TraditionalCard 
          {...commonProps}
          suit={cardData.suit || "spades"}
          cardNumber={cardData.cardNumber || "A"}
        />
      );
    
    case 'basic':
    default:
      return <BasicCard {...commonProps} />;
  }
}