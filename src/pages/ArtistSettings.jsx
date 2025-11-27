import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { 
  User, Palette, Bell, CreditCard, Link2, Settings, 
  Shield, Camera, Save, Check
} from "lucide-react";
import { XPService } from "@/components/services/XPService";
import { toast } from "sonner";
import PageShell from "@/components/ui/PageShell";
import JCard, { JCardHeader, JCardTitle, JCardDescription } from "@/components/ui/JCard";
import JButton from "@/components/ui/JButton";
import JInput from "@/components/ui/JInput";
import JAvatar from "@/components/ui/JAvatar";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SlideUp } from "@/components/ui/FadeIn";

const ArtistSettings = () => {
  const [user, setUser] = useState(null);
  const [saved, setSaved] = useState(false);
  const [profile, setProfile] = useState({
    display_name: "",
    bio: "",
    twitter: "",
    instagram: "",
    spotify: "",
    website: ""
  });

  const [notifications, setNotifications] = useState({
    email_bookings: true,
    email_sales: true,
    email_fans: false,
    push_bookings: true,
    push_sales: true,
    push_community: true
  });

  useEffect(() => {
    const loadUser = async () => {
      try {
        const userData = await base44.auth.me();
        setUser(userData);
        setProfile({
          display_name: userData.display_name || userData.full_name || "",
          bio: userData.bio || "",
          twitter: userData.social_links?.twitter || "",
          instagram: userData.social_links?.instagram || "",
          spotify: userData.social_links?.spotify || "",
          website: userData.social_links?.website || ""
        });
      } catch (e) {}
    };
    loadUser();
  }, []);

  const handleSave = async () => {
    try {
      await base44.auth.updateMe({
        display_name: profile.display_name,
        bio: profile.bio,
        social_links: {
          twitter: profile.twitter,
          instagram: profile.instagram,
          spotify: profile.spotify,
          website: profile.website
        }
      });
      
      // Award XP for profile completion
      if (profile.bio && profile.display_name && user?.email) {
        await XPService.awardXP(user.email, 'complete_profile');
      }
      
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
      toast.success('Configurações salvas!');
    } catch (e) {
      console.error(e);
      toast.error('Erro ao salvar');
    }
  };

  const settingsNav = [
    { id: "profile", label: "Profile", icon: User },
    { id: "notifications", label: "Notifications", icon: Bell },
    { id: "integrations", label: "Integrations", icon: Link2 },
    { id: "appearance", label: "Appearance", icon: Palette },
    { id: "billing", label: "Billing", icon: CreditCard },
    { id: "advanced", label: "Advanced", icon: Settings },
  ];

  return (
    <PageShell title="Settings" subtitle="Manage your account and preferences">
      <Tabs defaultValue="profile" className="flex flex-col lg:flex-row gap-6">
        {/* Sidebar */}
        <div className="lg:w-64 flex-shrink-0">
          <TabsList className="flex flex-col h-auto bg-surface border border-borderSubtle p-2 rounded-xl">
            {settingsNav.map((item) => (
              <TabsTrigger
                key={item.id}
                value={item.id}
                className="w-full justify-start gap-3 px-4 py-3 data-[state=active]:bg-primary data-[state=active]:text-white rounded-lg"
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>

        {/* Content */}
        <div className="flex-1 max-w-2xl">
          <TabsContent value="profile">
            <SlideUp>
              <JCard>
                <JCardHeader>
                  <JCardTitle>Profile Settings</JCardTitle>
                  <JCardDescription>Update your artist profile information</JCardDescription>
                </JCardHeader>

                {/* Avatar */}
                <div className="flex items-center gap-4 mb-6">
                  <div className="relative">
                    <JAvatar
                      src={user?.avatar_url}
                      fallback={user?.full_name || "Artist"}
                      size="xl"
                      className="w-20 h-20"
                    />
                    <button className="absolute bottom-0 right-0 p-1.5 bg-primary rounded-full text-white hover:bg-primary/90 transition-colors">
                      <Camera className="h-3 w-3" />
                    </button>
                  </div>
                  <div>
                    <p className="font-medium text-textPrimary">{user?.full_name}</p>
                    <p className="text-sm text-textSecondary">{user?.email}</p>
                  </div>
                </div>

                <div className="space-y-4">
                  <JInput
                    label="Display Name"
                    value={profile.display_name}
                    onChange={(e) => setProfile({ ...profile, display_name: e.target.value })}
                  />
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium text-textSecondary">Bio</label>
                    <Textarea
                      value={profile.bio}
                      onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
                      placeholder="Tell fans about yourself..."
                      className="bg-surface border-borderSubtle text-textPrimary"
                    />
                  </div>

                  <div className="pt-4 border-t border-borderSubtle">
                    <h4 className="font-medium text-textPrimary mb-4">Social Links</h4>
                    <div className="grid gap-4">
                      <JInput
                        label="Twitter"
                        placeholder="@username"
                        value={profile.twitter}
                        onChange={(e) => setProfile({ ...profile, twitter: e.target.value })}
                      />
                      <JInput
                        label="Instagram"
                        placeholder="@username"
                        value={profile.instagram}
                        onChange={(e) => setProfile({ ...profile, instagram: e.target.value })}
                      />
                      <JInput
                        label="Spotify"
                        placeholder="Artist URL"
                        value={profile.spotify}
                        onChange={(e) => setProfile({ ...profile, spotify: e.target.value })}
                      />
                      <JInput
                        label="Website"
                        placeholder="https://..."
                        value={profile.website}
                        onChange={(e) => setProfile({ ...profile, website: e.target.value })}
                      />
                    </div>
                  </div>
                </div>

                <div className="flex justify-end mt-6 pt-6 border-t border-borderSubtle">
                  <JButton onClick={handleSave}>
                    {saved ? (
                      <><Check className="mr-2 h-4 w-4" /> Saved</>
                    ) : (
                      <><Save className="mr-2 h-4 w-4" /> Save Changes</>
                    )}
                  </JButton>
                </div>
              </JCard>
            </SlideUp>
          </TabsContent>

          <TabsContent value="notifications">
            <SlideUp>
              <JCard>
                <JCardHeader>
                  <JCardTitle>Notification Preferences</JCardTitle>
                  <JCardDescription>Choose how you want to be notified</JCardDescription>
                </JCardHeader>

                <div className="space-y-6">
                  <div>
                    <h4 className="font-medium text-textPrimary mb-4">Email Notifications</h4>
                    <div className="space-y-4">
                      {[
                        { key: "email_bookings", label: "New booking requests" },
                        { key: "email_sales", label: "Sales and purchases" },
                        { key: "email_fans", label: "New followers" },
                      ].map((item) => (
                        <div key={item.key} className="flex items-center justify-between">
                          <span className="text-sm text-textSecondary">{item.label}</span>
                          <Switch
                            checked={notifications[item.key]}
                            onCheckedChange={(checked) => setNotifications({ ...notifications, [item.key]: checked })}
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="pt-6 border-t border-borderSubtle">
                    <h4 className="font-medium text-textPrimary mb-4">Push Notifications</h4>
                    <div className="space-y-4">
                      {[
                        { key: "push_bookings", label: "Booking updates" },
                        { key: "push_sales", label: "Sales notifications" },
                        { key: "push_community", label: "Community activity" },
                      ].map((item) => (
                        <div key={item.key} className="flex items-center justify-between">
                          <span className="text-sm text-textSecondary">{item.label}</span>
                          <Switch
                            checked={notifications[item.key]}
                            onCheckedChange={(checked) => setNotifications({ ...notifications, [item.key]: checked })}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </JCard>
            </SlideUp>
          </TabsContent>

          <TabsContent value="integrations">
            <SlideUp>
              <JCard>
                <JCardHeader>
                  <JCardTitle>Integrations</JCardTitle>
                  <JCardDescription>Connect external services</JCardDescription>
                </JCardHeader>
                <div className="space-y-4">
                  {[
                    { name: "Spotify", status: "connected", icon: "🎵" },
                    { name: "YouTube", status: "disconnected", icon: "📺" },
                    { name: "SoundCloud", status: "disconnected", icon: "☁️" },
                  ].map((integration) => (
                    <div key={integration.name} className="flex items-center justify-between p-4 bg-surface rounded-lg border border-borderSubtle">
                      <div className="flex items-center gap-3">
                        <span className="text-2xl">{integration.icon}</span>
                        <div>
                          <p className="font-medium text-textPrimary">{integration.name}</p>
                          <p className="text-xs text-textSecondary capitalize">{integration.status}</p>
                        </div>
                      </div>
                      <JButton variant={integration.status === "connected" ? "outline" : "default"} size="sm">
                        {integration.status === "connected" ? "Disconnect" : "Connect"}
                      </JButton>
                    </div>
                  ))}
                </div>
              </JCard>
            </SlideUp>
          </TabsContent>

          <TabsContent value="appearance">
            <SlideUp>
              <JCard>
                <JCardHeader>
                  <JCardTitle>Appearance</JCardTitle>
                  <JCardDescription>Customize your experience</JCardDescription>
                </JCardHeader>
                <div className="space-y-6">
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium text-textSecondary">Theme</label>
                    <Select defaultValue="dark">
                      <SelectTrigger className="bg-surface border-borderSubtle text-textPrimary">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-surface border-borderSubtle">
                        <SelectItem value="dark">Dark Nebula (Default)</SelectItem>
                        <SelectItem value="light">Light Mode</SelectItem>
                        <SelectItem value="system">System</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </JCard>
            </SlideUp>
          </TabsContent>

          <TabsContent value="billing">
            <SlideUp>
              <JCard>
                <JCardHeader>
                  <JCardTitle>Billing</JCardTitle>
                  <JCardDescription>Manage your subscription and payments</JCardDescription>
                </JCardHeader>
                <div className="p-6 bg-primary/10 rounded-lg border border-primary/20 mb-6">
                  <p className="text-sm text-primary font-medium">JestCreator Pro</p>
                  <p className="text-2xl font-bold text-textPrimary mt-1">Free Plan</p>
                  <p className="text-sm text-textSecondary mt-2">You're on the free plan. Upgrade to unlock more features.</p>
                </div>
                <JButton className="w-full">Upgrade to Pro</JButton>
              </JCard>
            </SlideUp>
          </TabsContent>

          <TabsContent value="advanced">
            <SlideUp>
              <JCard>
                <JCardHeader>
                  <JCardTitle>Advanced Settings</JCardTitle>
                  <JCardDescription>Danger zone and account management</JCardDescription>
                </JCardHeader>
                <div className="space-y-4">
                  <div className="p-4 bg-red-500/10 rounded-lg border border-red-500/20">
                    <h4 className="font-medium text-red-400 mb-2">Delete Account</h4>
                    <p className="text-sm text-textSecondary mb-4">
                      Once you delete your account, there is no going back. Please be certain.
                    </p>
                    <JButton variant="danger" size="sm">Delete Account</JButton>
                  </div>
                </div>
              </JCard>
            </SlideUp>
          </TabsContent>
        </div>
      </Tabs>
    </PageShell>
  );
};

export default ArtistSettings;