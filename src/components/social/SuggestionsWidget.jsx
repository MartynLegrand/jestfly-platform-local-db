import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from "@/api/base44Client";
import { UserPlus, Users } from 'lucide-react';
import { motion } from 'framer-motion';
import GlassCard from '@/components/ui/GlassCard';
import JButton from '@/components/ui/JButton';
import JAvatar from '@/components/ui/JAvatar';
import JBadge from '@/components/ui/JBadge';
import { followService } from './FollowService';
import { toast } from 'sonner';

export default function SuggestionsWidget() {
  const [user, setUser] = useState(null);

  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
  }, []);

  const { data: suggestions = [] } = useQuery({
    queryKey: ['user-suggestions', user?.email],
    queryFn: async () => {
      // Buscar artistas oficiais que o usuário ainda não segue
      const profiles = await base44.entities.Profile.filter({ is_official_artist: true });
      
      // Buscar quem já segue
      const following = await base44.entities.UserFollow.filter({ follower_id: user.email });
      const followingIds = new Set(following.map(f => f.following_id));

      // Filtrar e limitar
      return profiles
        .filter(p => !followingIds.has(p.created_by) && p.created_by !== user.email)
        .slice(0, 5);
    },
    enabled: !!user?.email,
  });

  const [following, setFollowing] = useState(new Set());

  const handleFollow = async (targetId, targetName) => {
    if (!user) return;
    
    try {
      await followService.follow(user.email, targetId);
      setFollowing(prev => new Set(prev).add(targetId));
      toast.success(`Agora você segue ${targetName}!`);
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (suggestions.length === 0) return null;

  return (
    <GlassCard>
      <h3 className="font-semibold text-textPrimary mb-4 flex items-center gap-2">
        <Users className="w-5 h-5 text-blue-400" />
        Sugestões para Seguir
      </h3>
      <div className="space-y-3">
        {suggestions.map((profile, idx) => (
          <motion.div
            key={profile.created_by}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: idx * 0.05 }}
            className="flex items-center gap-3"
          >
            <JAvatar
              src={profile.avatar_url}
              fallback={profile.display_name}
              size="sm"
            />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-textPrimary truncate">
                {profile.display_name}
              </p>
              {profile.is_official_artist && (
                <JBadge variant="outline" size="sm">🎵 Artista</JBadge>
              )}
            </div>
            <JButton
              variant="secondary"
              size="sm"
              onClick={() => handleFollow(profile.created_by, profile.display_name)}
              disabled={following.has(profile.created_by)}
            >
              {following.has(profile.created_by) ? (
                <>✓ Seguindo</>
              ) : (
                <><UserPlus className="w-3 h-3 mr-1" />Seguir</>
              )}
            </JButton>
          </motion.div>
        ))}
      </div>
    </GlassCard>
  );
}