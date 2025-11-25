import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { 
  User, Coins, Sparkles, Settings, Camera, 
  Twitter, Instagram, Globe, Copy, Check
} from "lucide-react";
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
      setEditing(false);
    } catch (e) {
      console.error(e);
    }
  };

  const copyWallet = () => {
    navigator.clipboard.writeText(user?.wallet_address || "0x1234...5678");
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const mockTokens = [
    { id: 1, name: "Cosmic Dreams", artist_name: "Luna Star", image_url: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=400&q=80", rarity: "rare" },
    { id: 2, name: "Neon Nights", artist_name: "DJ Blaze", image_url: "https://images.unsplash.com/photo-1634017839464-5c339bbe3c35?w=400&q=80", rarity: "uncommon" },
    { id: 3, name: "Sound Wave", artist_name: "Echo", image_url: "https://images.unsplash.com/photo-1633218388467-539651dcf81a?w=400&q=80", rarity: "epic" },
  ];

  const displayTokens = tokens.length > 0 ? tokens : mockTokens;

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
                <TabsTrigger value="activity" className="data-[state=active]:bg-primary data-[state=active]:text-white">
                  Activity
                </TabsTrigger>
              </TabsList>

              <TabsContent value="tokens">
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {displayTokens.map((token, idx) => (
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

              <TabsContent value="activity">
                <JCard>
                  <div className="space-y-4">
                    {[
                      { action: "Claimed airdrop", detail: "50 JC from Luna Star", time: "2 hours ago" },
                      { action: "Purchased NFT", detail: "Cosmic Dreams", time: "Yesterday" },
                      { action: "Joined community", detail: "DJ Blaze fan club", time: "3 days ago" },
                    ].map((item, idx) => (
                      <div key={idx} className="flex items-center justify-between py-3 border-b border-borderSubtle last:border-0">
                        <div>
                          <p className="text-sm font-medium text-textPrimary">{item.action}</p>
                          <p className="text-xs text-textSecondary">{item.detail}</p>
                        </div>
                        <span className="text-xs text-textSecondary">{item.time}</span>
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