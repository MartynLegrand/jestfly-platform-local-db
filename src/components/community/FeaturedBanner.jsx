import React from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Play, ExternalLink } from "lucide-react";
import { cn } from "@/lib/utils";
import JButton from "@/components/ui/JButton";
import { motion, AnimatePresence } from "framer-motion";

export default function FeaturedBanner() {
  const [currentIndex, setCurrentIndex] = React.useState(0);

  // Fetch featured content
  const { data: featuredItems = [] } = useQuery({
    queryKey: ['featured-content'],
    queryFn: async () => {
      // Get featured activities
      const activities = await base44.entities.ActivityFeed.filter({ is_featured: true }, '-created_date', 5);
      
      // Get active airdrop campaigns
      const airdrops = await base44.entities.AirdropCampaign.filter({ status: 'active' }, '-created_date', 2);
      
      // Get recent demo submissions
      const demos = await base44.entities.DemoSubmission.filter({ status: 'accepted' }, '-created_date', 2);

      const items = [];

      airdrops.forEach(a => {
        items.push({
          id: a.id,
          type: 'airdrop',
          title: a.title,
          subtitle: `${a.reward_amount} JC disponíveis`,
          description: a.description,
          image: a.image_url || 'https://images.unsplash.com/photo-1614680376593-902f74cf0d41?w=1200&q=80',
          cta: 'Resgatar Agora',
          link: 'FanAirdrop',
          accent: 'from-amber-600/80 to-orange-600/80'
        });
      });

      demos.forEach(d => {
        items.push({
          id: d.id,
          type: 'demo',
          title: d.track_title,
          subtitle: `por ${d.artist_name}`,
          description: `Nova música aceita pela Jestfly Records`,
          image: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=1200&q=80',
          cta: 'Ouvir Demo',
          accent: 'from-purple-600/80 to-pink-600/80'
        });
      });

      activities.forEach(a => {
        items.push({
          id: a.id,
          type: 'activity',
          title: a.title || 'Destaque',
          subtitle: a.user_name,
          description: a.content,
          image: a.media_url || 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=1200&q=80',
          accent: 'from-primary/80 to-indigo-600/80'
        });
      });

      return items.length > 0 ? items : [{
        id: 'welcome',
        type: 'welcome',
        title: 'Bem-vindo à Comunidade',
        subtitle: 'Jestfly',
        description: 'Conecte-se com artistas, colecione NFTs e ganhe recompensas',
        image: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=1200&q=80',
        accent: 'from-primary/80 to-purple-600/80'
      }];
    },
  });

  const nextSlide = () => setCurrentIndex((prev) => (prev + 1) % featuredItems.length);
  const prevSlide = () => setCurrentIndex((prev) => (prev - 1 + featuredItems.length) % featuredItems.length);

  React.useEffect(() => {
    if (featuredItems.length <= 1) return;
    const timer = setInterval(nextSlide, 8000);
    return () => clearInterval(timer);
  }, [featuredItems.length]);

  if (featuredItems.length === 0) return null;

  const current = featuredItems[currentIndex];

  return (
    <div className="relative rounded-2xl overflow-hidden h-[280px] md:h-[320px]">
      <AnimatePresence mode="wait">
        <motion.div
          key={current.id}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5 }}
          className="absolute inset-0"
        >
          {/* Background Image */}
          <div 
            className="absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: `url(${current.image})` }}
          />
          
          {/* Gradient Overlay */}
          <div className={cn(
            "absolute inset-0 bg-gradient-to-r",
            current.accent || "from-primary/80 to-purple-600/80"
          )} />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />

          {/* Content */}
          <div className="relative h-full flex flex-col justify-end p-6 md:p-8">
            <div className="max-w-xl">
              <span className="text-xs uppercase tracking-widest text-white/70 font-medium">
                {current.subtitle}
              </span>
              <h2 className="text-2xl md:text-3xl font-bold text-white mt-1 leading-tight">
                {current.title}
              </h2>
              {current.description && (
                <p className="text-white/80 mt-2 text-sm md:text-base line-clamp-2">
                  {current.description}
                </p>
              )}
              {current.cta && (
                <JButton className="mt-4" variant="secondary">
                  {current.cta}
                </JButton>
              )}
            </div>
          </div>
        </motion.div>
      </AnimatePresence>

      {/* Navigation */}
      {featuredItems.length > 1 && (
        <>
          <button 
            onClick={prevSlide}
            className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/30 backdrop-blur-sm flex items-center justify-center text-white hover:bg-black/50 transition-colors"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button 
            onClick={nextSlide}
            className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/30 backdrop-blur-sm flex items-center justify-center text-white hover:bg-black/50 transition-colors"
          >
            <ChevronRight className="h-5 w-5" />
          </button>

          {/* Indicators */}
          <div className="absolute bottom-4 right-6 flex gap-1.5">
            {featuredItems.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setCurrentIndex(idx)}
                className={cn(
                  "h-1 rounded-full transition-all",
                  idx === currentIndex 
                    ? "w-6 bg-white" 
                    : "w-1 bg-white/40 hover:bg-white/60"
                )}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}