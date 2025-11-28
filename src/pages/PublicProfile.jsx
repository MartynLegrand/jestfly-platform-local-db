import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  User, Trophy, Coins, Calendar, ExternalLink, UserPlus, UserMinus,
  Sparkles, Grid3X3, MessageSquare, Link as LinkIcon, Share2
} from "lucide-react";
import { XPService } from "@/components/services/XPService";
import { NotificationService } from "@/components/services/NotificationService";
import ShareButton from "@/components/social/ShareButton";
import MessageButton from "@/components/messaging/MessageButton";
import PageShell, { SectionBlock } from "@/components/ui/PageShell";
import JCard, { JCardHeader, JCardTitle } from "@/components/ui/JCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import JAvatar from "@/components/ui/JAvatar";
import JAvatar3D from "@/components/ui/JAvatar3D";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { SlideUp } from "@/components/ui/FadeIn";
import BadgeCard from "@/components/gamification/BadgeCard";
import PostCard from "@/components/community/PostCard";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import moment from 'moment';

export default function PublicProfile() {
  const [activeTab, setActiveTab] = useState('posts');
  const queryClient = useQueryClient();
  
  // Get profile ID from URL
  const urlParams = new URLSearchParams(window.location.search);
  const profileUserId = urlParams.get('id');

  const [currentUser, setCurrentUser] = useState(null);
  React.useEffect(() => {
    base44.auth.me().then(setCurrentUser).catch(() => {});
  }, []);

  // Fetch current user's profile
  const { data: myProfiles = [] } = useQuery({
    queryKey: ['my-profile', currentUser?.email],
    queryFn: () => base44.entities.Profile.filter({ created_by: currentUser?.email }),
    enabled: !!currentUser?.email,
  });
  const myProfile = myProfiles[0];

  // Fetch target profile
  const { data: targetProfiles = [], isLoading } = useQuery({
    queryKey: ['public-profile', profileUserId],
    queryFn: () => base44.entities.Profile.filter({ created_by: profileUserId }),
    enabled: !!profileUserId,
  });
  const profile = targetProfiles[0];

  // Check if following
  const { data: followStatus = [] } = useQuery({
    queryKey: ['follow-status', currentUser?.email, profileUserId],
    queryFn: () => base44.entities.UserFollow.filter({ 
      follower_id: currentUser?.email,
      following_id: profileUserId 
    }),
    enabled: !!currentUser?.email && !!profileUserId,
  });
  const isFollowing = followStatus.length > 0;

  // Fetch user's posts
  const { data: posts = [] } = useQuery({
    queryKey: ['user-posts', profileUserId],
    queryFn: () => base44.entities.CommunityPost.filter({ author_id: profileUserId }, '-created_date', 20),
    enabled: !!profileUserId,
  });

  // Fetch user's NFTs
  const { data: nfts = [] } = useQuery({
    queryKey: ['user-nfts', profileUserId],
    queryFn: () => base44.entities.JestToken.filter({ owner_id: profileUserId }),
    enabled: !!profileUserId,
  });

  // Fetch user's badges
  const { data: userBadges = [] } = useQuery({
    queryKey: ['user-public-badges', profileUserId],
    queryFn: () => base44.entities.UserBadge.filter({ user_id: profileUserId }),
    enabled: !!profileUserId,
  });

  const { data: allBadges = [] } = useQuery({
    queryKey: ['all-badges'],
    queryFn: () => base44.entities.Badge.filter({ is_active: true }),
  });

  // Follow/Unfollow mutation
  const followMutation = useMutation({
    mutationFn: async () => {
      if (isFollowing) {
        // Unfollow
        await base44.entities.UserFollow.delete(followStatus[0].id);
        if (profile) {
          await base44.entities.Profile.update(profile.id, {
            followers_count: Math.max(0, (profile.followers_count || 1) - 1)
          });
        }
        if (myProfile) {
          await base44.entities.Profile.update(myProfile.id, {
            following_count: Math.max(0, (myProfile.following_count || 1) - 1)
          });
        }
      } else {
        // Follow
        await base44.entities.UserFollow.create({
          follower_id: currentUser.email,
          following_id: profileUserId,
          following_name: profile?.display_name,
          following_avatar: profile?.avatar_url
        });
        if (profile) {
          await base44.entities.Profile.update(profile.id, {
            followers_count: (profile.followers_count || 0) + 1
          });
        }
        if (myProfile) {
          await base44.entities.Profile.update(myProfile.id, {
            following_count: (myProfile.following_count || 0) + 1
          });
        }
        
        // Notify user and award XP
        await NotificationService.notifyNewFollower(profileUserId, currentUser.full_name);
        await XPService.awardXP(currentUser.email, 'follow_artist');
        await XPService.awardXP(profileUserId, 'be_followed');
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['follow-status']);
      queryClient.invalidateQueries(['public-profile']);
      queryClient.invalidateQueries(['my-profile']);
      toast.success(isFollowing ? 'Deixou de seguir' : 'Seguindo!');
    }
  });

  if (isLoading) {
    return (
      <PageShell title="Perfil">
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full" />
        </div>
      </PageShell>
    );
  }

  if (!profile) {
    return (
      <PageShell title="Perfil não encontrado">
        <JCard className="p-12 text-center">
          <User className="h-16 w-16 mx-auto mb-4 text-textSecondary/30" />
          <h3 className="text-lg font-medium text-textPrimary">Usuário não encontrado</h3>
          <p className="text-textSecondary mt-1">Este perfil não existe ou não está mais disponível</p>
        </JCard>
      </PageShell>
    );
  }

  const isOwnProfile = currentUser?.email === profileUserId;

  return (
    <PageShell title="" maxWidth="7xl">
      {/* Profile Header */}
      <JCard className="overflow-hidden mb-6">
        {/* Cover */}
        <div 
          className="h-40 md:h-56 bg-gradient-to-r from-primary/30 via-purple-500/30 to-pink-500/30"
          style={profile.cover_url ? { backgroundImage: `url(${profile.cover_url})`, backgroundSize: 'cover' } : {}}
        />
        
        <div className="px-4 sm:px-6 pb-6 -mt-16 md:-mt-20">
          <div className="flex flex-col md:flex-row md:items-end gap-4 md:gap-6">
            {/* Avatar 3D */}
            <SlideUp>
              <JAvatar3D
                src={profile.avatar_url}
                fallback={profile.display_name}
                size="2xl"
                showGlow={true}
                glowColor={profile.is_official_artist ? "amber" : "primary"}
              />
            </SlideUp>

            {/* Info */}
            <div className="flex-1">
              <div className="flex items-center gap-3 flex-wrap">
                <h1 className="text-2xl md:text-3xl font-bold text-textPrimary">
                  {profile.display_name}
                </h1>
                {profile.is_official_artist && (
                  <JBadge variant="info">
                    <Sparkles className="h-3 w-3 mr-1" />
                    Artista Oficial
                  </JBadge>
                )}
              </div>
              
              {profile.bio && (
                <p className="text-textSecondary mt-2 max-w-xl">{profile.bio}</p>
              )}

              <div className="flex items-center gap-4 mt-3 text-sm text-textSecondary">
                <span className="flex items-center gap-1">
                  <Calendar className="h-4 w-4" />
                  Membro desde {moment(profile.created_date).format('MMM YYYY')}
                </span>
              </div>

              {/* Social Links */}
              {profile.social_links && Object.values(profile.social_links).some(Boolean) && (
                <div className="flex items-center gap-3 mt-3">
                  {profile.social_links.twitter && (
                    <a href={profile.social_links.twitter} target="_blank" rel="noopener noreferrer" 
                       className="text-textSecondary hover:text-primary transition-colors">
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  )}
                  {profile.social_links.instagram && (
                    <a href={profile.social_links.instagram} target="_blank" rel="noopener noreferrer"
                       className="text-textSecondary hover:text-primary transition-colors">
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  )}
                  {profile.social_links.website && (
                    <a href={profile.social_links.website} target="_blank" rel="noopener noreferrer"
                       className="text-textSecondary hover:text-primary transition-colors">
                      <LinkIcon className="h-4 w-4" />
                    </a>
                  )}
                </div>
              )}
            </div>

            {/* Stats & Actions */}
            <div className="flex flex-col gap-4">
              <div className="flex items-center gap-6 bg-surface rounded-xl p-4">
                <div className="text-center">
                  <p className="text-xl font-bold text-textPrimary">{profile.followers_count || 0}</p>
                  <p className="text-xs text-textSecondary">Seguidores</p>
                </div>
                <div className="text-center">
                  <p className="text-xl font-bold text-textPrimary">{profile.following_count || 0}</p>
                  <p className="text-xs text-textSecondary">Seguindo</p>
                </div>
                <div className="text-center">
                  <p className="text-xl font-bold text-purple-400">{nfts.length}</p>
                  <p className="text-xs text-textSecondary">NFTs</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {!isOwnProfile && currentUser && (
                  <>
                    <JButton 
                      variant={isFollowing ? "outline" : "default"}
                      glow={!isFollowing}
                      onClick={() => followMutation.mutate()}
                      disabled={followMutation.isPending}
                    >
                      {isFollowing ? (
                        <>
                          <UserMinus className="h-4 w-4 mr-2" />
                          Seguindo
                        </>
                      ) : (
                        <>
                          <UserPlus className="h-4 w-4 mr-2" />
                          Seguir
                        </>
                      )}
                    </JButton>
                    <MessageButton
                      targetUserId={profileUserId}
                      targetUserProfile={profile}
                      currentUserId={currentUser?.email}
                      variant="outline"
                    />
                  </>
                )}
                <ShareButton
                  title={`${profile.display_name} na Jestfly`}
                  description={profile.bio || `Confira o perfil de ${profile.display_name}`}
                  url={window.location.href}
                  image={profile.avatar_url}
                  type="profile"
                  variant="button"
                />
              </div>
            </div>
          </div>

          {/* Featured Badges */}
          {userBadges.length > 0 && (
            <div className="mt-6">
              <p className="text-sm text-textSecondary mb-3">Emblemas</p>
              <div className="flex gap-2 flex-wrap">
                {userBadges.slice(0, 6).map(ub => {
                  const badge = allBadges.find(b => b.id === ub.badge_id);
                  if (!badge) return null;
                  return (
                    <BadgeCard key={ub.id} badge={badge} earned compact />
                  );
                })}
                {userBadges.length > 6 && (
                  <div className="w-12 h-12 rounded-xl bg-surface border border-borderSubtle flex items-center justify-center text-textSecondary text-sm">
                    +{userBadges.length - 6}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </JCard>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="bg-surface border border-borderSubtle mb-6">
          <TabsTrigger value="posts" className="data-[state=active]:bg-primary data-[state=active]:text-white">
            <MessageSquare className="h-4 w-4 mr-2" />
            Posts ({posts.length})
          </TabsTrigger>
          <TabsTrigger value="nfts" className="data-[state=active]:bg-primary data-[state=active]:text-white">
            <Grid3X3 className="h-4 w-4 mr-2" />
            NFTs ({nfts.length})
          </TabsTrigger>
          <TabsTrigger value="badges" className="data-[state=active]:bg-primary data-[state=active]:text-white">
            <Trophy className="h-4 w-4 mr-2" />
            Emblemas ({userBadges.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="posts">
          <div className="space-y-4 max-w-2xl">
            {posts.length === 0 ? (
              <JCard className="p-8 text-center">
                <MessageSquare className="h-12 w-12 mx-auto mb-3 text-textSecondary/30" />
                <p className="text-textSecondary">Nenhum post ainda</p>
              </JCard>
            ) : (
              posts.map((post, idx) => (
                <SlideUp key={post.id} delay={idx * 0.03}>
                  <PostCard post={post} user={currentUser} />
                </SlideUp>
              ))
            )}
          </div>
        </TabsContent>

        <TabsContent value="nfts">
          {nfts.length === 0 ? (
            <JCard className="p-8 text-center">
              <Sparkles className="h-12 w-12 mx-auto mb-3 text-textSecondary/30" />
              <p className="text-textSecondary">Nenhum NFT na coleção</p>
            </JCard>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {nfts.map((nft, idx) => (
                <SlideUp key={nft.id} delay={idx * 0.03}>
                  <JCard className="overflow-hidden group">
                    <div className="aspect-square bg-surface relative">
                      {nft.image_url ? (
                        <img src={nft.image_url} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Sparkles className="h-12 w-12 text-primary/30" />
                        </div>
                      )}
                      <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <ShareButton
                          title={nft.name}
                          description={`NFT ${nft.rarity} na Jestfly`}
                          url={`${window.location.origin}/NFTMarketplace?nft=${nft.id}`}
                          image={nft.image_url}
                          type="nft"
                        />
                      </div>
                    </div>
                    <div className="p-3">
                      <h4 className="font-medium text-textPrimary truncate">{nft.name}</h4>
                      <JBadge size="sm" variant="outline" className="mt-1">
                        {nft.rarity}
                      </JBadge>
                    </div>
                  </JCard>
                </SlideUp>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="badges">
          {userBadges.length === 0 ? (
            <JCard className="p-8 text-center">
              <Trophy className="h-12 w-12 mx-auto mb-3 text-textSecondary/30" />
              <p className="text-textSecondary">Nenhum emblema conquistado</p>
            </JCard>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {userBadges.map((ub, idx) => {
                const badge = allBadges.find(b => b.id === ub.badge_id);
                if (!badge) return null;
                return (
                  <SlideUp key={ub.id} delay={idx * 0.03}>
                    <BadgeCard badge={badge} earned earnedAt={ub.earned_at} />
                  </SlideUp>
                );
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </PageShell>
  );
}