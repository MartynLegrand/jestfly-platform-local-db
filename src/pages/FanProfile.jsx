import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { 
  User, Coins, Sparkles, Settings, Camera, 
  Twitter, Instagram, Globe, Copy, Check, Award
} from "lucide-react";
import { XPService } from "@/components/services/XPService";
import { toast } from "sonner";
import PageShell, { SectionBlock } from "@/components/ui/PageShell";
import JCard, { JCardHeader, JCardTitle } from "@/components/ui/JCard";
import JButton from "@/components/ui/JButton";
import JInput from "@/components/ui/JInput";
import JBadge from "@/components/ui/JBadge";
import JAvatar from "@/components/ui/JAvatar";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { SlideUp } from "@/components/ui/FadeIn";

const FanProfile = () => {
  const [user, setUser] = useState(null);
  const [editing, setEditing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [formData, setFormData] = useState({
    display_name: "",
    bio: "",
    twitter: "",
    instagram: "",
    website: ""
  });

  useEffect(() => {
    const loadUser = async () => {
      try {
        const userData = await base44.auth.me();
        setUser(userData);
        setFormData({
          display_name: userData.display_name || userData.full_name || "",
          bio: userData.bio || "",
          twitter: userData.social_links?.twitter || "",
          instagram: userData.social_links?.instagram || "",
          website: userData.social_links?.website || ""
        });
      } catch (e) {}
    };
    loadUser();
  }, []);

  const { data: tokens = [] } = useQuery({
    queryKey: ['user-tokens'],
    queryFn: () => base44.entities.JestToken.list('-created_date', 10),
  });

  const handleSave = async () => {
    try {
      await base44.auth.updateMe({
        display_name: formData.display_name,
        bio: formData.bio,
        social_links: {
          twitter: formData.twitter,
          instagram: formData.instagram,
          website: formData.website
        }
      });
      
      // Award XP for profile completion
      if (formData.bio && formData.display_name && user?.email) {
        await XPService.awardXP(user.email, 'complete_profile');
      }
      
      setEditing(false);
      toast.success('Perfil atualizado!');
    } catch (e) {
      console.error(e);
      toast.error('Erro ao atualizar perfil');
    }
  };

  const copyWallet = () => {
    navigator.clipboard.writeText(user?.wallet_address || "0x1234...5678");
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const { data: transactions = [] } = useQuery({
    queryKey: ['user-transactions', user?.email],
    queryFn: () => base44.entities.Transaction.filter({ user_id: user?.email }, '-created_date', 10),
    enabled: !!user?.email
  });

  // Fetch user badges
  const { data: userBadges = [] } = useQuery({
    queryKey: ['user-badges', user?.email],
    queryFn: () => base44.entities.UserBadge.filter({ user_id: user?.email }, '-earned_at'),
    enabled: !!user?.email
  });

  const displayTokens = tokens;

  return (
    <PageShell
      title="Profile"
      subtitle="Manage your Jestfly profile"
      actions={
        editing ? (
          <div className="flex gap-2">
            <JButton variant="ghost" onClick={() => setEditing(false)}>Cancel</JButton>
            <JButton onClick={handleSave}>Save Changes</JButton>
          </div>
        ) : (
          <JButton variant="outline" onClick={() => setEditing(true)}>
            <Settings className="mr-2 h-4 w-4" />
            Edit Profile
          </JButton>
        )
      }
    >
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Profile Card */}
        <div className="lg:col-span-1">
          <SlideUp>
            <JCard className="text-center">
              <div className="relative inline-block mb-4">
                <JAvatar
                  src={user?.avatar_url}
                  fallback={user?.full_name || "User"}
                  size="xl"
                  className="w-24 h-24"
                />
                {editing && (
                  <button className="absolute bottom-0 right-0 p-2 bg-primary rounded-full text-white hover:bg-primary/90 transition-colors">
                    <Camera className="h-4 w-4" />
                  </button>
                )}
              </div>
              
              {editing ? (
                <JInput
                  value={formData.display_name}
                  onChange={(e) => setFormData({ ...formData, display_name: e.target.value })}
                  className="text-center mb-2"
                />
              ) : (
                <h2 className="text-xl font-bold text-textPrimary mb-1">
                  {user?.display_name || user?.full_name || "JestFlyer"}
                </h2>
              )}
              
              <JBadge variant="info" className="mb-4">
                <Sparkles className="h-3 w-3 mr-1" />
                JestFlyer
              </JBadge>

              {editing ? (
                <Textarea
                  value={formData.bio}
                  onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                  placeholder="Tell us about yourself..."
                  className="bg-surface border-borderSubtle text-textPrimary mb-4"
                />
              ) : (
                <p className="text-sm text-textSecondary mb-4">
                  {user?.bio || "No bio yet"}
                </p>
              )}

              <div className="border-t border-borderSubtle pt-4 mt-4">
                <div className="grid grid-cols-3 gap-4 text-center">
                  <div>
                    <p className="text-2xl font-bold text-textPrimary">{user?.jestcoin_balance || 1250}</p>
                    <p className="text-xs text-textSecondary">JestCoins</p>
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-textPrimary">{displayTokens.length}</p>
                    <p className="text-xs text-textSecondary">Tokens</p>
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-textPrimary">12</p>
                    <p className="text-xs text-textSecondary">Following</p>
                  </div>
                </div>
              </div>
            </JCard>
          </SlideUp>

          {/* Wallet */}
          <SlideUp delay={0.1}>
            <JCard className="mt-6">
              <JCardHeader>
                <JCardTitle>Wallet</JCardTitle>
              </JCardHeader>
              <div className="flex items-center gap-2">
                <code className="flex-1 text-sm text-textSecondary bg-surface px-3 py-2 rounded-lg truncate">
                  {user?.wallet_address || "0x1234...5678"}
                </code>
                <JButton variant="ghost" size="sm" onClick={copyWallet}>
                  {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
                </JButton>
              </div>
            </JCard>
          </SlideUp>

          {/* Social Links */}
          <SlideUp delay={0.15}>
            <JCard className="mt-6">
              <JCardHeader>
                <JCardTitle>Social Links</JCardTitle>
              </JCardHeader>
              {editing ? (
                <div className="space-y-3">
                  <JInput
                    icon={Twitter}
                    placeholder="Twitter handle"
                    value={formData.twitter}
                    onChange={(e) => setFormData({ ...formData, twitter: e.target.value })}
                  />
                  <JInput
                    icon={Instagram}
                    placeholder="Instagram handle"
                    value={formData.instagram}
                    onChange={(e) => setFormData({ ...formData, instagram: e.target.value })}
                  />
                  <JInput
                    icon={Globe}
                    placeholder="Website URL"
                    value={formData.website}
                    onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                  />
                </div>
              ) : (
                <div className="flex gap-3">
                  {user?.social_links?.twitter && (
                    <a href={`https://twitter.com/${user.social_links.twitter}`} target="_blank" rel="noopener noreferrer" className="p-2 bg-surface rounded-lg text-textSecondary hover:text-primary transition-colors">
                      <Twitter className="h-5 w-5" />
                    </a>
                  )}
                  {user?.social_links?.instagram && (
                    <a href={`https://instagram.com/${user.social_links.instagram}`} target="_blank" rel="noopener noreferrer" className="p-2 bg-surface rounded-lg text-textSecondary hover:text-primary transition-colors">
                      <Instagram className="h-5 w-5" />
                    </a>
                  )}
                  {user?.social_links?.website && (
                    <a href={user.social_links.website} target="_blank" rel="noopener noreferrer" className="p-2 bg-surface rounded-lg text-textSecondary hover:text-primary transition-colors">
                      <Globe className="h-5 w-5" />
                    </a>
                  )}
                  {!user?.social_links?.twitter && !user?.social_links?.instagram && !user?.social_links?.website && (
                    <p className="text-sm text-textSecondary">No social links added</p>
                  )}
                </div>
              )}
            </JCard>
          </SlideUp>
        </div>

        {/* Collection */}
        <div className="lg:col-span-2">
          <SlideUp delay={0.1}>
            <Tabs defaultValue="tokens">
              <TabsList className="bg-surface border border-borderSubtle mb-6">
                <TabsTrigger value="tokens" className="data-[state=active]:bg-primary data-[state=active]:text-white">
                  JestTokens
                </TabsTrigger>
                <TabsTrigger value="badges" className="data-[state=active]:bg-primary data-[state=active]:text-white">
                  Badges
                </TabsTrigger>
                <TabsTrigger value="activity" className="data-[state=active]:bg-primary data-[state=active]:text-white">
                  Activity
                </TabsTrigger>
              </TabsList>

              <TabsContent value="tokens">
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {displayTokens.length === 0 ? (
                    <div className="col-span-3 text-center py-8">
                      <Sparkles className="h-8 w-8 text-textSecondary mx-auto mb-2" />
                      <p className="text-textSecondary">No tokens owned yet</p>
                    </div>
                  ) : displayTokens.map((token, idx) => (
                    <motion.div
                      key={token.id}
                      whileHover={{ y: -4 }}
                      className="bg-surface border border-borderSubtle rounded-xl overflow-hidden"
                    >
                      <div className="aspect-square overflow-hidden">
                        <img 
                          src={token.image_url}
                          alt={token.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="p-3">
                        <p className="font-medium text-textPrimary text-sm truncate">{token.name}</p>
                        <p className="text-xs text-textSecondary">{token.artist_name}</p>
                        <JBadge variant="outline" size="sm" className="mt-2 capitalize">
                          {token.rarity}
                        </JBadge>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </TabsContent>

              <TabsContent value="badges">
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {userBadges.length === 0 ? (
                    <div className="col-span-3 text-center py-8">
                      <Award className="h-8 w-8 text-textSecondary mx-auto mb-2" />
                      <p className="text-textSecondary">Nenhum badge conquistado</p>
                      <p className="text-xs text-textSecondary mt-1">Complete missões para ganhar badges!</p>
                    </div>
                  ) : userBadges.map((badge, idx) => (
                    <motion.div
                      key={badge.id}
                      whileHover={{ y: -4, scale: 1.02 }}
                      className="bg-surface border border-borderSubtle rounded-xl p-4 text-center"
                    >
                      <div className="text-4xl mb-2">{badge.badge_icon || '🏆'}</div>
                      <p className="font-medium text-textPrimary text-sm">{badge.badge_name}</p>
                      <JBadge variant="outline" size="sm" className="mt-2 capitalize">
                        {badge.badge_rarity || 'common'}
                      </JBadge>
                      <p className="text-xs text-textSecondary mt-2">
                        {badge.earned_at ? new Date(badge.earned_at).toLocaleDateString('pt-BR') : 'Recente'}
                      </p>
                    </motion.div>
                  ))}
                </div>
              </TabsContent>

              <TabsContent value="activity">
                <JCard>
                  <div className="space-y-4">
                    {transactions.length === 0 ? (
                      <p className="text-center text-textSecondary py-4">No activity yet</p>
                    ) : transactions.map((tx, idx) => (
                      <div key={tx.id || idx} className="flex items-center justify-between py-3 border-b border-borderSubtle last:border-0">
                        <div>
                          <p className="text-sm font-medium text-textPrimary">
                            {tx.type === 'earn' ? 'Earned' : 'Spent'} {tx.amount} JC
                          </p>
                          <p className="text-xs text-textSecondary">{tx.description || tx.source}</p>
                        </div>
                        <span className="text-xs text-textSecondary">
                          {tx.created_date ? new Date(tx.created_date).toLocaleDateString() : 'Recently'}
                        </span>
                      </div>
                    ))}
                  </div>
                </JCard>
              </TabsContent>
            </Tabs>
          </SlideUp>
        </div>
      </div>
    </PageShell>
  );
};

export default FanProfile;