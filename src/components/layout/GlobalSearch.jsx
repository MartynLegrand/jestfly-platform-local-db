import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";
import { Search, User, ShoppingBag, Gift, Music, FileText, X, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";

const GlobalSearch = ({ className }) => {
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [results, setResults] = useState({ artists: [], items: [], airdrops: [] });
  const [loading, setLoading] = useState(false);
  const inputRef = useRef(null);
  const containerRef = useRef(null);

  // Close on click outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Search on query change
  useEffect(() => {
    if (query.length < 2) {
      setResults({ artists: [], items: [], airdrops: [] });
      return;
    }

    const search = async () => {
      setLoading(true);
      try {
        const [profiles, items, airdrops] = await Promise.all([
          base44.entities.Profile.list('-created_date', 50),
          base44.entities.StoreItem.filter({ status: 'active' }, '-created_date', 50),
          base44.entities.AirdropCampaign.filter({ status: 'active' }, '-created_date', 20),
        ]);

        const q = query.toLowerCase();
        setResults({
          artists: profiles.filter(p => 
            p.display_name?.toLowerCase().includes(q) || 
            p.persona_type === 'artist' && p.bio?.toLowerCase().includes(q)
          ).slice(0, 5),
          items: items.filter(i => 
            i.title?.toLowerCase().includes(q) || 
            i.artist_name?.toLowerCase().includes(q)
          ).slice(0, 5),
          airdrops: airdrops.filter(a => 
            a.title?.toLowerCase().includes(q) || 
            a.artist_name?.toLowerCase().includes(q)
          ).slice(0, 3),
        });
      } catch (e) {
        console.error('Search error:', e);
      }
      setLoading(false);
    };

    const debounce = setTimeout(search, 300);
    return () => clearTimeout(debounce);
  }, [query]);

  const hasResults = results.artists.length > 0 || results.items.length > 0 || results.airdrops.length > 0;

  const handleSelect = (path) => {
    setIsOpen(false);
    setQuery("");
    window.location.href = path;
  };

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-textSecondary" />
        <Input
          ref={inputRef}
          placeholder="Search artists, items, airdrops..."
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          className="pl-9 pr-8 h-9 bg-surface border-borderSubtle text-textPrimary placeholder:text-textSecondary"
        />
        {query && (
          <button
            onClick={() => { setQuery(""); setIsOpen(false); }}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-textSecondary hover:text-textPrimary"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <AnimatePresence>
        {isOpen && query.length >= 2 && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="absolute top-full mt-2 left-0 right-0 bg-surface border border-borderSubtle rounded-xl shadow-2xl overflow-hidden z-50"
          >
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-5 w-5 animate-spin text-primary" />
              </div>
            ) : hasResults ? (
              <div className="max-h-[400px] overflow-y-auto">
                {/* Artists */}
                {results.artists.length > 0 && (
                  <div className="p-2">
                    <p className="px-3 py-1 text-xs font-medium text-textSecondary uppercase">Artists</p>
                    {results.artists.map((artist) => (
                      <button
                        key={artist.id}
                        onClick={() => handleSelect(createPageUrl("FanCommunity"))}
                        className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-surfaceAlt transition-colors text-left"
                      >
                        <div className="h-8 w-8 rounded-full bg-primary/20 flex items-center justify-center">
                          <User className="h-4 w-4 text-primary" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-textPrimary">{artist.display_name}</p>
                          <p className="text-xs text-textSecondary capitalize">{artist.persona_type}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                {/* Store Items */}
                {results.items.length > 0 && (
                  <div className="p-2 border-t border-borderSubtle">
                    <p className="px-3 py-1 text-xs font-medium text-textSecondary uppercase">Store</p>
                    {results.items.map((item) => (
                      <button
                        key={item.id}
                        onClick={() => handleSelect(createPageUrl("FanStore"))}
                        className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-surfaceAlt transition-colors text-left"
                      >
                        <div className="h-8 w-8 rounded-lg bg-surface overflow-hidden">
                          {item.image_url ? (
                            <img src={item.image_url} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <ShoppingBag className="h-4 w-4 text-textSecondary m-2" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-textPrimary truncate">{item.title}</p>
                          <p className="text-xs text-textSecondary">{item.price} JC</p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                {/* Airdrops */}
                {results.airdrops.length > 0 && (
                  <div className="p-2 border-t border-borderSubtle">
                    <p className="px-3 py-1 text-xs font-medium text-textSecondary uppercase">Airdrops</p>
                    {results.airdrops.map((airdrop) => (
                      <button
                        key={airdrop.id}
                        onClick={() => handleSelect(createPageUrl("FanAirdrop"))}
                        className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-surfaceAlt transition-colors text-left"
                      >
                        <div className="h-8 w-8 rounded-full bg-emerald-500/20 flex items-center justify-center">
                          <Gift className="h-4 w-4 text-emerald-400" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-textPrimary">{airdrop.title}</p>
                          <p className="text-xs text-textSecondary">{airdrop.reward_amount} JC</p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="py-8 text-center">
                <p className="text-sm text-textSecondary">No results found for "{query}"</p>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default GlobalSearch;