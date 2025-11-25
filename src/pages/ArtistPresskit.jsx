import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { motion } from "framer-motion";
import { 
  Download, Copy, Image, Music, FileText, Link, 
  Camera, Instagram, Twitter, Globe, Check, Plus,
  Palette, Sparkles
} from "lucide-react";
import PageShell, { SectionBlock } from "@/components/ui/PageShell";
import JCard, { JCardHeader, JCardTitle } from "@/components/ui/JCard";
import JButton from "@/components/ui/JButton";
import JInput from "@/components/ui/JInput";
import JTextarea from "@/components/ui/JTextarea";
import JBadge from "@/components/ui/JBadge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { SlideUp } from "@/components/ui/FadeIn";
import { toast } from "sonner";

const ArtistPresskit = () => {
  const [user, setUser] = useState(null);
  const [copied, setCopied] = useState(null);
  const [presskit, setPresskit] = useState({
    bio_short: "Electronic music producer pushing the boundaries of sound.",
    bio_long: "Based in Los Angeles, I've been crafting electronic soundscapes since 2018. My music blends ambient textures with driving beats, creating immersive experiences for listeners worldwide.",
    genres: ["Electronic", "Ambient", "House"],
    achievements: ["100K+ Monthly Listeners", "Featured on Spotify Editorial", "Performed at Ultra Miami"],
    tech_rider: "Pioneer CDJ-3000, DJM-900NXS2, In-ear monitors",
    contact_email: "",
    booking_email: "",
  });

  useEffect(() => {
    const loadUser = async () => {
      try {
        const userData = await base44.auth.me();
        setUser(userData);
        setPresskit(prev => ({
          ...prev,
          contact_email: userData.email || "",
          booking_email: userData.email || ""
        }));
      } catch (e) {}
    };
    loadUser();
  }, []);

  const handleCopy = (text, label) => {
    navigator.clipboard.writeText(text);
    setCopied(label);
    setTimeout(() => setCopied(null), 2000);
    toast.success(`${label} copied to clipboard`);
  };

  const handleSave = () => {
    toast.success("Press kit updated successfully");
  };

  const presskitUrl = `https://jestfly.com/artist/${user?.full_name?.toLowerCase().replace(/\s+/g, '-') || 'artist'}/presskit`;

  return (
    <PageShell
      title="Press Kit"
      subtitle="Manage your public press kit for media and promoters"
      actions={
        <div className="flex gap-2">
          <JButton variant="outline" onClick={() => handleCopy(presskitUrl, "Link")}>
            {copied === "Link" ? <Check className="h-4 w-4 mr-2" /> : <Link className="h-4 w-4 mr-2" />}
            Copy Link
          </JButton>
          <JButton onClick={handleSave}>
            Save Changes
          </JButton>
        </div>
      }
    >
      <Tabs defaultValue="content">
        <TabsList className="bg-surface border border-borderSubtle mb-6">
          <TabsTrigger value="content" className="data-[state=active]:bg-primary data-[state=active]:text-white">
            Content
          </TabsTrigger>
          <TabsTrigger value="media" className="data-[state=active]:bg-primary data-[state=active]:text-white">
            Media Assets
          </TabsTrigger>
          <TabsTrigger value="preview" className="data-[state=active]:bg-primary data-[state=active]:text-white">
            Preview
          </TabsTrigger>
        </TabsList>

        <TabsContent value="content">
          <div className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              {/* Bio */}
              <SlideUp>
                <JCard>
                  <JCardHeader>
                    <JCardTitle>Biography</JCardTitle>
                  </JCardHeader>
                  <div className="space-y-4">
                    <JTextarea
                      label="Short Bio (for social media)"
                      value={presskit.bio_short}
                      onChange={(e) => setPresskit({ ...presskit, bio_short: e.target.value })}
                      rows={2}
                    />
                    <JTextarea
                      label="Full Bio"
                      value={presskit.bio_long}
                      onChange={(e) => setPresskit({ ...presskit, bio_long: e.target.value })}
                      rows={5}
                    />
                  </div>
                </JCard>
              </SlideUp>

              {/* Achievements */}
              <SlideUp delay={0.1}>
                <JCard>
                  <JCardHeader>
                    <JCardTitle>Achievements & Highlights</JCardTitle>
                  </JCardHeader>
                  <div className="space-y-3">
                    {presskit.achievements.map((achievement, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <Sparkles className="h-4 w-4 text-primary" />
                        <JInput
                          value={achievement}
                          onChange={(e) => {
                            const newAchievements = [...presskit.achievements];
                            newAchievements[idx] = e.target.value;
                            setPresskit({ ...presskit, achievements: newAchievements });
                          }}
                          className="flex-1"
                        />
                      </div>
                    ))}
                    <JButton 
                      variant="ghost" 
                      size="sm"
                      onClick={() => setPresskit({ ...presskit, achievements: [...presskit.achievements, ""] })}
                    >
                      <Plus className="h-4 w-4 mr-1" />
                      Add Achievement
                    </JButton>
                  </div>
                </JCard>
              </SlideUp>

              {/* Technical Rider */}
              <SlideUp delay={0.15}>
                <JCard>
                  <JCardHeader>
                    <JCardTitle>Technical Rider</JCardTitle>
                  </JCardHeader>
                  <JTextarea
                    label="Equipment & Requirements"
                    value={presskit.tech_rider}
                    onChange={(e) => setPresskit({ ...presskit, tech_rider: e.target.value })}
                    rows={4}
                    placeholder="List your equipment preferences and technical requirements..."
                  />
                </JCard>
              </SlideUp>
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              {/* Contact Info */}
              <SlideUp delay={0.05}>
                <JCard>
                  <JCardHeader>
                    <JCardTitle>Contact Info</JCardTitle>
                  </JCardHeader>
                  <div className="space-y-4">
                    <JInput
                      label="General Contact"
                      value={presskit.contact_email}
                      onChange={(e) => setPresskit({ ...presskit, contact_email: e.target.value })}
                    />
                    <JInput
                      label="Booking Email"
                      value={presskit.booking_email}
                      onChange={(e) => setPresskit({ ...presskit, booking_email: e.target.value })}
                    />
                  </div>
                </JCard>
              </SlideUp>

              {/* Genres */}
              <SlideUp delay={0.1}>
                <JCard>
                  <JCardHeader>
                    <JCardTitle>Genres</JCardTitle>
                  </JCardHeader>
                  <div className="flex flex-wrap gap-2">
                    {presskit.genres.map((genre, idx) => (
                      <JBadge key={idx} variant="outline">{genre}</JBadge>
                    ))}
                    <JButton variant="ghost" size="sm">
                      <Plus className="h-3 w-3" />
                    </JButton>
                  </div>
                </JCard>
              </SlideUp>

              {/* Quick Links */}
              <SlideUp delay={0.15}>
                <JCard>
                  <JCardHeader>
                    <JCardTitle>Quick Actions</JCardTitle>
                  </JCardHeader>
                  <div className="space-y-2">
                    <JButton variant="outline" className="w-full justify-start" onClick={() => handleCopy(presskit.bio_short, "Bio")}>
                      <Copy className="h-4 w-4 mr-2" />
                      Copy Short Bio
                    </JButton>
                    <JButton variant="outline" className="w-full justify-start">
                      <Download className="h-4 w-4 mr-2" />
                      Download Press Kit PDF
                    </JButton>
                  </div>
                </JCard>
              </SlideUp>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="media">
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Profile Photos */}
            <SlideUp>
              <JCard className="p-0 overflow-hidden">
                <div className="aspect-square bg-surface flex items-center justify-center border-b border-borderSubtle">
                  <Camera className="h-12 w-12 text-textSecondary" />
                </div>
                <div className="p-4">
                  <p className="font-medium text-textPrimary">Profile Photo</p>
                  <p className="text-sm text-textSecondary mb-3">High-res artist photo</p>
                  <JButton variant="outline" size="sm" className="w-full">
                    <Plus className="h-4 w-4 mr-1" />
                    Upload
                  </JButton>
                </div>
              </JCard>
            </SlideUp>

            <SlideUp delay={0.05}>
              <JCard className="p-0 overflow-hidden">
                <div className="aspect-square bg-surface flex items-center justify-center border-b border-borderSubtle">
                  <Image className="h-12 w-12 text-textSecondary" />
                </div>
                <div className="p-4">
                  <p className="font-medium text-textPrimary">Cover Art</p>
                  <p className="text-sm text-textSecondary mb-3">Album/single artwork</p>
                  <JButton variant="outline" size="sm" className="w-full">
                    <Plus className="h-4 w-4 mr-1" />
                    Upload
                  </JButton>
                </div>
              </JCard>
            </SlideUp>

            <SlideUp delay={0.1}>
              <JCard className="p-0 overflow-hidden">
                <div className="aspect-square bg-surface flex items-center justify-center border-b border-borderSubtle">
                  <Palette className="h-12 w-12 text-textSecondary" />
                </div>
                <div className="p-4">
                  <p className="font-medium text-textPrimary">Logo</p>
                  <p className="text-sm text-textSecondary mb-3">Artist logo/wordmark</p>
                  <JButton variant="outline" size="sm" className="w-full">
                    <Plus className="h-4 w-4 mr-1" />
                    Upload
                  </JButton>
                </div>
              </JCard>
            </SlideUp>
          </div>
        </TabsContent>

        <TabsContent value="preview">
          <JCard className="p-8 max-w-3xl mx-auto">
            <div className="text-center mb-8">
              <div className="w-24 h-24 bg-primary/20 rounded-full mx-auto mb-4 flex items-center justify-center">
                <Music className="h-12 w-12 text-primary" />
              </div>
              <h2 className="text-2xl font-bold text-textPrimary">{user?.full_name || "Artist Name"}</h2>
              <div className="flex justify-center gap-2 mt-2">
                {presskit.genres.map((genre, idx) => (
                  <JBadge key={idx} variant="outline">{genre}</JBadge>
                ))}
              </div>
            </div>

            <div className="prose prose-invert max-w-none">
              <h3 className="text-lg font-semibold text-textPrimary">About</h3>
              <p className="text-textSecondary">{presskit.bio_long}</p>

              <h3 className="text-lg font-semibold text-textPrimary mt-6">Highlights</h3>
              <ul className="text-textSecondary">
                {presskit.achievements.filter(Boolean).map((a, idx) => (
                  <li key={idx}>{a}</li>
                ))}
              </ul>

              <h3 className="text-lg font-semibold text-textPrimary mt-6">Contact</h3>
              <p className="text-textSecondary">
                General: {presskit.contact_email}<br />
                Booking: {presskit.booking_email}
              </p>
            </div>
          </JCard>
        </TabsContent>
      </Tabs>
    </PageShell>
  );
};

export default ArtistPresskit;