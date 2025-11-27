import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Search, MoreHorizontal, Shield, User, 
  Mail, Ban, CheckCircle, Edit, Clock, XCircle, Music, Users
} from "lucide-react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { AuditService } from "@/components/services/AuditService";
import { NotificationService } from "@/components/services/NotificationService";
import GlassBanner from "@/components/ui/GlassBanner";
import GlassCard from "@/components/ui/GlassCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import JAvatar from "@/components/ui/JAvatar";
import UserSeal, { OfficialArtistBadge, UserSealBadge } from "@/components/ui/UserSeal";

const AdminUsers = () => {
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [selectedUser, setSelectedUser] = useState(null);
  const [showVerificationModal, setShowVerificationModal] = useState(false);

  const { data: users = [] } = useQuery({
    queryKey: ['admin-users'],
    queryFn: () => base44.entities.User.list('-created_date', 100),
  });

  const { data: profiles = [] } = useQuery({
    queryKey: ['admin-profiles'],
    queryFn: () => base44.entities.Profile.list('-created_date', 100),
  });

  const { data: currentUser } = useQuery({
    queryKey: ['current-user'],
    queryFn: () => base44.auth.me(),
  });

  const verifyArtistMutation = useMutation({
    mutationFn: async ({ profileId, action, userEmail }) => {
      const updateData = action === 'approve' 
        ? { is_official_artist: true, artist_verification_status: 'approved', artist_verification_date: new Date().toISOString(), artist_verified_by: currentUser?.email }
        : { is_official_artist: false, artist_verification_status: 'rejected', artist_verification_date: new Date().toISOString(), artist_verified_by: currentUser?.email };
      
      await base44.entities.Profile.update(profileId, updateData);
      
      // Log to audit
      await AuditService.logModeration(
        action === 'approve' ? 'approve_artist' : 'reject_artist',
        userEmail,
        `Artist verification ${action}ed`
      );
      
      // Notify the user
      if (userEmail) {
        await NotificationService.notify(userEmail, {
          type: 'system',
          title: action === 'approve' ? '🎉 Aprovação de Artista!' : 'Atualização de Status',
          message: action === 'approve' 
            ? 'Parabéns! Você agora é um artista oficial na Jestfly!' 
            : 'Sua solicitação de artista foi revisada.',
          priority: 'high'
        });
      }
    },
    onSuccess: (_, { action }) => {
      queryClient.invalidateQueries(['admin-profiles']);
      toast.success(action === 'approve' ? 'Artista aprovado!' : 'Solicitação rejeitada');
      setShowVerificationModal(false);
      setSelectedUser(null);
    }
  });

  const usersWithProfiles = users.map(u => {
    const profile = profiles.find(p => p.created_by === u.email);
    return {
      ...u, profile, profileId: profile?.id,
      persona: profile?.persona_type || 'fan',
      isOfficialArtist: profile?.is_official_artist || false,
      verificationStatus: profile?.artist_verification_status || 'none',
      sealLevel: profile?.seal_level || 1,
      sealType: profile?.seal_type || 'newcomer',
    };
  });

  const displayUsers = usersWithProfiles
    .filter(u => {
      if (filter === "all") return true;
      if (filter === "pending") return u.verificationStatus === 'pending';
      if (filter === "official") return u.isOfficialArtist;
      return u.persona === filter || u.role === filter;
    })
    .filter(u => searchQuery === "" || u.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) || u.email?.toLowerCase().includes(searchQuery.toLowerCase()));

  const stats = {
    total: users.length,
    artists: usersWithProfiles.filter(u => u.persona === 'artist').length,
    officialArtists: usersWithProfiles.filter(u => u.isOfficialArtist).length,
    pendingVerification: usersWithProfiles.filter(u => u.verificationStatus === 'pending').length,
  };

  return (
    <div className="min-h-screen bg-[#050509] p-4 md:p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <GlassBanner
          icon={Users}
          title="Usuários"
          subtitle={`${stats.total} usuários registrados`}
          gradient="from-blue-500/20 via-purple-500/10 to-transparent"
          iconColor="text-blue-400"
          iconBg="bg-blue-500/20"
        />

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { label: 'Total', value: stats.total, color: 'text-white' },
            { label: 'Artistas', value: stats.artists, color: 'text-purple-400' },
            { label: 'Oficiais', value: stats.officialArtists, color: 'text-emerald-400' },
            { label: 'Pendentes', value: stats.pendingVerification, color: 'text-amber-400', highlight: stats.pendingVerification > 0 },
          ].map((stat, i) => (
            <GlassCard key={i} padding="default" className={stat.highlight ? "border-amber-500/30" : ""}>
              <p className={cn("text-2xl font-bold", stat.color)}>{stat.value}</p>
              <p className="text-xs text-gray-500">{stat.label}</p>
            </GlassCard>
          ))}
        </div>

        {/* Filters */}
        <div className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
            <Input
              placeholder="Buscar usuários..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 bg-white/5 border-white/10 text-white placeholder:text-gray-500"
            />
          </div>
          <Tabs value={filter} onValueChange={setFilter}>
            <TabsList className="bg-white/5 border border-white/10 p-1 flex-wrap">
              {['all', 'pending', 'official', 'artist', 'fan'].map(f => (
                <TabsTrigger 
                  key={f} 
                  value={f} 
                  className={cn(
                    "data-[state=active]:text-white rounded-lg px-3 capitalize",
                    f === 'pending' && "data-[state=active]:bg-amber-500",
                    f !== 'pending' && "data-[state=active]:bg-purple-500"
                  )}
                >
                  {f === 'all' ? 'Todos' : f === 'pending' ? 'Pendentes' : f === 'official' ? 'Oficiais' : f === 'artist' ? 'Artistas' : 'Fans'}
                  {f === 'pending' && stats.pendingVerification > 0 && (
                    <span className="ml-1 w-4 h-4 rounded-full bg-red-500 text-white text-[10px] flex items-center justify-center">
                      {stats.pendingVerification}
                    </span>
                  )}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>

        {/* Users List */}
        <div className="space-y-2">
          {displayUsers.map((user) => (
            <GlassCard key={user.id} padding="default" hover>
              <div className="flex items-center gap-4">
                <JAvatar src={user.profile?.avatar_url} fallback={user.full_name} size="md" />
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-medium text-white truncate">{user.full_name}</p>
                    {user.isOfficialArtist && <OfficialArtistBadge size="sm" />}
                  </div>
                  <p className="text-sm text-gray-500 truncate">{user.email}</p>
                </div>

                <div className="hidden sm:flex items-center gap-2">
                  <UserSealBadge sealType={user.sealType} sealLevel={user.sealLevel} size="sm" />
                </div>

                <div className="hidden md:block">
                  <JBadge variant={user.persona === 'artist' ? 'info' : 'secondary'} size="sm">
                    {user.persona === 'artist' && <Music className="h-3 w-3 mr-1" />}
                    {user.persona}
                  </JBadge>
                </div>

                <div className="hidden lg:block">
                  {user.persona === 'artist' && (
                    <>
                      {user.verificationStatus === 'pending' && <JBadge variant="warning" size="sm"><Clock className="h-3 w-3 mr-1" />Pendente</JBadge>}
                      {user.verificationStatus === 'approved' && <JBadge variant="success" size="sm"><CheckCircle className="h-3 w-3 mr-1" />Aprovado</JBadge>}
                      {user.verificationStatus === 'rejected' && <JBadge variant="danger" size="sm"><XCircle className="h-3 w-3 mr-1" />Rejeitado</JBadge>}
                      {user.verificationStatus === 'none' && <JBadge variant="outline" size="sm">Não solicitado</JBadge>}
                    </>
                  )}
                </div>

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <JButton variant="ghost" size="sm"><MoreHorizontal className="h-4 w-4" /></JButton>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="bg-gray-900 border-gray-800">
                    {user.persona === 'artist' && !user.isOfficialArtist && user.profileId && (
                      <>
                        <DropdownMenuItem className="text-emerald-400" onClick={() => { setSelectedUser(user); setShowVerificationModal(true); }}>
                          <CheckCircle className="h-4 w-4 mr-2" />Aprovar como Oficial
                        </DropdownMenuItem>
                        <DropdownMenuSeparator className="bg-gray-800" />
                      </>
                    )}
                    {user.isOfficialArtist && user.profileId && (
                      <>
                        <DropdownMenuItem className="text-amber-400" onClick={() => verifyArtistMutation.mutate({ profileId: user.profileId, action: 'reject', userEmail: user.email })}>
                          <XCircle className="h-4 w-4 mr-2" />Revogar Status
                        </DropdownMenuItem>
                        <DropdownMenuSeparator className="bg-gray-800" />
                      </>
                    )}
                    <DropdownMenuItem className="text-gray-400"><Edit className="h-4 w-4 mr-2" />Editar</DropdownMenuItem>
                    <DropdownMenuItem className="text-gray-400"><Mail className="h-4 w-4 mr-2" />Email</DropdownMenuItem>
                    <DropdownMenuItem className="text-red-400"><Ban className="h-4 w-4 mr-2" />Suspender</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </GlassCard>
          ))}

          {displayUsers.length === 0 && (
            <GlassCard padding="lg" className="text-center">
              <User className="w-12 h-12 text-gray-600 mx-auto mb-4" />
              <p className="text-gray-500">Nenhum usuário encontrado</p>
            </GlassCard>
          )}
        </div>

        {/* Verification Modal */}
        <Dialog open={showVerificationModal} onOpenChange={setShowVerificationModal}>
          <DialogContent className="bg-gray-900 border-gray-800">
            <DialogHeader>
              <DialogTitle className="text-white">Aprovar Artista Oficial</DialogTitle>
              <DialogDescription className="text-gray-400">
                Este usuário terá acesso ao painel completo de artista.
              </DialogDescription>
            </DialogHeader>
            {selectedUser && (
              <div className="space-y-4 mt-4">
                <div className="flex items-center gap-4 p-4 rounded-xl bg-white/5">
                  <JAvatar src={selectedUser.profile?.avatar_url} fallback={selectedUser.full_name} size="lg" />
                  <div>
                    <p className="font-semibold text-white">{selectedUser.full_name}</p>
                    <p className="text-sm text-gray-400">{selectedUser.email}</p>
                  </div>
                </div>
                <div className="flex justify-end gap-3">
                  <JButton variant="ghost" onClick={() => setShowVerificationModal(false)}>Cancelar</JButton>
                  <JButton variant="danger" onClick={() => verifyArtistMutation.mutate({ profileId: selectedUser.profileId, action: 'reject', userEmail: selectedUser.email })}><XCircle className="h-4 w-4 mr-2" />Rejeitar</JButton>
                  <JButton glow onClick={() => verifyArtistMutation.mutate({ profileId: selectedUser.profileId, action: 'approve', userEmail: selectedUser.email })}><CheckCircle className="h-4 w-4 mr-2" />Aprovar</JButton>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
};

export default AdminUsers;