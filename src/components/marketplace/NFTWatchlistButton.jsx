/**
 * NFTWatchlistButton - Botão para adicionar/remover NFT da watchlist
 */

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Heart, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { base44 } from '@/api/base44Client';
import watchlistService from './WatchlistService';
import JButton from '@/components/ui/JButton';

export default function NFTWatchlistButton({ 
  token, 
  size = 'default',
  iconOnly = false,
  className 
}) {
  const [user, setUser] = useState(null);
  const queryClient = useQueryClient();

  React.useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  // Check if in watchlist
  const { data: isInWatchlist = false } = useQuery({
    queryKey: ['watchlist-check', user?.email, token.id],
    queryFn: () => watchlistService.isInWatchlist(user.email, token.id),
    enabled: !!user?.email,
  });

  const toggleMutation = useMutation({
    mutationFn: async () => {
      if (isInWatchlist) {
        await watchlistService.removeFromWatchlist(user.email, token.id);
        return { added: false };
      } else {
        await watchlistService.addToWatchlist(user.email, token);
        return { added: true };
      }
    },
    onSuccess: ({ added }) => {
      queryClient.invalidateQueries({ queryKey: ['watchlist-check'] });
      queryClient.invalidateQueries({ queryKey: ['user-watchlist'] });
      toast.success(added ? 'Adicionado aos favoritos' : 'Removido dos favoritos');
    },
    onError: () => {
      toast.error('Erro ao atualizar favoritos');
    },
  });

  if (!user) return null;

  if (iconOnly) {
    return (
      <button
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          toggleMutation.mutate();
        }}
        disabled={toggleMutation.isPending}
        className={cn(
          "p-2 rounded-lg transition-all",
          isInWatchlist 
            ? "bg-pink-500/20 text-pink-400 hover:bg-pink-500/30" 
            : "bg-white/5 text-gray-400 hover:bg-white/10 hover:text-pink-400",
          className
        )}
      >
        {toggleMutation.isPending ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Heart className={cn("h-4 w-4", isInWatchlist && "fill-current")} />
        )}
      </button>
    );
  }

  return (
    <JButton
      variant={isInWatchlist ? "success" : "secondary"}
      size={size}
      onClick={() => toggleMutation.mutate()}
      disabled={toggleMutation.isPending}
      className={cn("gap-2", className)}
    >
      {toggleMutation.isPending ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <Heart className={cn("h-4 w-4", isInWatchlist && "fill-current")} />
      )}
      {isInWatchlist ? 'Favoritado' : 'Favoritar'}
    </JButton>
  );
}