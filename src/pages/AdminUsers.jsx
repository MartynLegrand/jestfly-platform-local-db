import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Search, Filter, MoreHorizontal, Shield, User, 
  Mail, Calendar, Ban, CheckCircle, Edit, Star, Clock, XCircle, Music
} from "lucide-react";
import PageShell, { SectionBlock } from "@/components/ui/PageShell";
import JCard from "@/components/ui/JCard";
import JButton from "@/components/ui/JButton";
import JInput from "@/components/ui/JInput";
import JBadge from "@/components/ui/JBadge";
import JAvatar from "@/components/ui/JAvatar";
import UserSeal, { OfficialArtistBadge, UserSealBadge } from "@/components/ui/UserSeal";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { SlideUp } from "@/components/ui/FadeIn";
import { toast } from "sonner";
import { cn } from "@/lib/utils";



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

  // Mutation para aprovar/rejeitar artista oficial
  const verifyArtistMutation = useMutation({
    mutationFn: async ({ profileId, action }) => {
      const updateData = action === 'approve' 
        ? { 
            is_official_artist: true, 
            artist_verification_status: 'approved',
            artist_verification_date: new Date().toISOString(),
            artist_verified_by: currentUser?.email
          }
        : { 
            is_official_artist: false, 
            artist_verification_status: 'rejected',
            artist_verification_date: new Date().toISOString(),
            artist_verified_by: currentUser?.email
          };
      
      return base44.entities.Profile.update(profileId, updateData);
    },
    onSuccess: (_, { action }) => {
      queryClient.invalidateQueries(['admin-profiles']);
      toast.success(action === 'approve' ? 'Artista aprovado como oficial!' : 'Solicitação rejeitada');
      setShowVerificationModal(false);
      setSelectedUser(null);
    }
  });

  // Mutation para alterar selo do usuário
  const updateSealMutation = useMutation({
    mutationFn: async ({ profileId, sealLevel, sealType }) => {
      return base44.entities.Profile.update(profileId, { seal_level: sealLevel, seal_type: sealType });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-profiles']);
      toast.success('Selo atualizado!');
    }
  });

  // Merge user data with profiles
  const usersWithProfiles = users.map(u => {
    const profile = profiles.find(p => p.created_by === u.email);
    return {
      ...u,
      profile,
      profileId: profile?.id,
      persona: profile?.persona_type || 'fan',
      isOfficialArtist: profile?.is_official_artist || false,
      verificationStatus: profile?.artist_verification_status || 'none',
      sealLevel: profile?.seal_level || 1,
      sealType: profile?.seal_type || 'newcomer',
      status: 'active'
    };
  });

  const displayUsers = usersWithProfiles
    .filter(u => {
      if (filter === "all") return true;
      if (filter === "pending") return u.verificationStatus === 'pending';
      if (filter === "official") return u.isOfficialArtist;
      return u.persona === filter || u.role === filter;
    })
    .filter(u => 
      searchQuery === "" || 
      u.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.email?.toLowerCase().includes(searchQuery.toLowerCase())
    );

  const stats = {
    total: users.length,
    artists: usersWithProfiles.filter(u => u.persona === 'artist').length,
    officialArtists: usersWithProfiles.filter(u => u.isOfficialArtist).length,
    pendingVerification: usersWithProfiles.filter(u => u.verificationStatus === 'pending').length,
    fans: usersWithProfiles.filter(u => u.persona === 'fan').length,
    admins: users.filter(u => u.role === 'admin').length
  };

  return (
    <PageShell
      title="Users"
      subtitle="Manage platform users"
    >
      {/* Stats */}
      <SectionBlock>
        <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
          <JCard className="p-4 text-center">
            <p className="text-2xl font-bold text-textPrimary">{stats.total}</p>
            <p className="text-sm text-textSecondary">Total Users</p>
          </JCard>
          <JCard className="p-4 text-center">
            <p className="text-2xl font-bold text-purple-400">{stats.artists}</p>
            <p className="text-sm text-textSecondary">Artistas</p>
          </JCard>
          <JCard className="p-4 text-center">
            <p className="text-2xl font-bold text-primary">{stats.officialArtists}</p>
            <p className="text-sm text-textSecondary">Oficiais</p>
          </JCard>
          <JCard className={cn("p-4 text-center", stats.pendingVerification > 0 && "border-amber-500/30 bg-amber-500/5")}>
            <p className="text-2xl font-bold text-amber-400">{stats.pendingVerification}</p>
            <p className="text-sm text-textSecondary">Pendentes</p>
          </JCard>
          <JCard className="p-4 text-center">
            <p className="text-2xl font-bold text-emerald-400">{stats.fans}</p>
            <p className="text-sm text-textSecondary">Fans</p>
          </JCard>
          <JCard className="p-4 text-center">
            <p className="text-2xl font-bold text-red-400">{stats.admins}</p>
            <p className="text-sm text-textSecondary">Admins</p>
          </JCard>
        </div>
      </SectionBlock>

      {/* Filters */}
      <SectionBlock>
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1">
            <JInput
              placeholder="Search users..."
              icon={Search}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <Tabs value={filter} onValueChange={setFilter}>
            <TabsList className="bg-surface border border-borderSubtle flex-wrap">
              <TabsTrigger value="all" className="data-[state=active]:bg-primary data-[state=active]:text-white">
                Todos
              </TabsTrigger>
              <TabsTrigger value="pending" className="data-[state=active]:bg-amber-500 data-[state=active]:text-white relative">
                Pendentes
                {stats.pendingVerification > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-500 text-white text-[10px] flex items-center justify-center">
                    {stats.pendingVerification}
                  </span>
                )}
              </TabsTrigger>
              <TabsTrigger value="official" className="data-[state=active]:bg-primary data-[state=active]:text-white">
                Oficiais
              </TabsTrigger>
              <TabsTrigger value="artist" className="data-[state=active]:bg-primary data-[state=active]:text-white">
                Artistas
              </TabsTrigger>
              <TabsTrigger value="fan" className="data-[state=active]:bg-primary data-[state=active]:text-white">
                Fans
              </TabsTrigger>
              <TabsTrigger value="admin" className="data-[state=active]:bg-primary data-[state=active]:text-white">
                Admins
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      </SectionBlock>

      {/* Users Table */}
      <SlideUp>
        <JCard className="overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="border-borderSubtle hover:bg-transparent">
                <TableHead className="text-textSecondary">Usuário</TableHead>
                <TableHead className="text-textSecondary">Selo</TableHead>
                <TableHead className="text-textSecondary">Persona</TableHead>
                <TableHead className="text-textSecondary">Verificação</TableHead>
                <TableHead className="text-textSecondary">Entrada</TableHead>
                <TableHead className="text-textSecondary w-[50px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {displayUsers.map((user) => (
                <TableRow key={user.id} className="border-borderSubtle">
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <JAvatar
                        src={user.profile?.avatar_url}
                        fallback={user.full_name}
                        size="sm"
                      />
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-medium text-textPrimary">{user.full_name}</p>
                          {user.isOfficialArtist && <OfficialArtistBadge size="sm" />}
                        </div>
                        <p className="text-xs text-textSecondary">{user.email}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <UserSealBadge 
                      sealType={user.sealType} 
                      sealLevel={user.sealLevel} 
                      size="sm" 
                    />
                  </TableCell>
                  <TableCell>
                    <JBadge 
                      variant={user.persona === 'artist' ? 'info' : 'secondary'} 
                      size="sm"
                    >
                      {user.persona === 'artist' && <Music className="h-3 w-3 mr-1" />}
                      {user.persona}
                    </JBadge>
                  </TableCell>
                  <TableCell>
                    {user.persona === 'artist' && (
                      <>
                        {user.verificationStatus === 'pending' && (
                          <JBadge variant="warning" size="sm">
                            <Clock className="h-3 w-3 mr-1" />
                            Pendente
                          </JBadge>
                        )}
                        {user.verificationStatus === 'approved' && (
                          <JBadge variant="success" size="sm">
                            <CheckCircle className="h-3 w-3 mr-1" />
                            Aprovado
                          </JBadge>
                        )}
                        {user.verificationStatus === 'rejected' && (
                          <JBadge variant="danger" size="sm">
                            <XCircle className="h-3 w-3 mr-1" />
                            Rejeitado
                          </JBadge>
                        )}
                        {user.verificationStatus === 'none' && (
                          <JBadge variant="outline" size="sm">
                            Não solicitado
                          </JBadge>
                        )}
                      </>
                    )}
                    {user.persona !== 'artist' && (
                      <span className="text-textSecondary text-xs">-</span>
                    )}
                  </TableCell>
                  <TableCell className="text-textSecondary text-sm">
                    {new Date(user.created_date).toLocaleDateString('pt-BR')}
                  </TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <JButton variant="ghost" size="sm">
                          <MoreHorizontal className="h-4 w-4" />
                        </JButton>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="bg-surface border-borderSubtle">
                        {user.persona === 'artist' && !user.isOfficialArtist && user.profileId && (
                          <>
                            <DropdownMenuItem 
                              className="text-emerald-400 hover:text-emerald-300"
                              onClick={() => {
                                setSelectedUser(user);
                                setShowVerificationModal(true);
                              }}
                            >
                              <CheckCircle className="h-4 w-4 mr-2" />
                              Aprovar como Oficial
                            </DropdownMenuItem>
                            <DropdownMenuSeparator className="bg-borderSubtle" />
                          </>
                        )}
                        {user.isOfficialArtist && user.profileId && (
                          <>
                            <DropdownMenuItem 
                              className="text-amber-400 hover:text-amber-300"
                              onClick={() => verifyArtistMutation.mutate({ profileId: user.profileId, action: 'reject' })}
                            >
                              <XCircle className="h-4 w-4 mr-2" />
                              Revogar Status Oficial
                            </DropdownMenuItem>
                            <DropdownMenuSeparator className="bg-borderSubtle" />
                          </>
                        )}
                        <DropdownMenuItem className="text-textSecondary hover:text-textPrimary">
                          <Edit className="h-4 w-4 mr-2" />
                          Editar
                        </DropdownMenuItem>
                        <DropdownMenuItem className="text-textSecondary hover:text-textPrimary">
                          <Mail className="h-4 w-4 mr-2" />
                          Email
                        </DropdownMenuItem>
                        <DropdownMenuItem className="text-red-400 hover:text-red-300">
                          <Ban className="h-4 w-4 mr-2" />
                          Suspender
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </JCard>
      </SlideUp>

      {/* Modal de Verificação de Artista */}
      <Dialog open={showVerificationModal} onOpenChange={setShowVerificationModal}>
        <DialogContent className="bg-surface border-borderSubtle">
          <DialogHeader>
            <DialogTitle className="text-textPrimary">Aprovar Artista Oficial</DialogTitle>
            <DialogDescription className="text-textSecondary">
              Ao aprovar, este usuário terá acesso ao painel completo de artista incluindo Planner, Bookings, Press Kit e ferramentas de NFT.
            </DialogDescription>
          </DialogHeader>

          {selectedUser && (
            <div className="space-y-4 mt-4">
              <div className="flex items-center gap-4 p-4 rounded-lg bg-background">
                <JAvatar
                  src={selectedUser.profile?.avatar_url}
                  fallback={selectedUser.full_name}
                  size="lg"
                />
                <div>
                  <p className="font-semibold text-textPrimary">{selectedUser.full_name}</p>
                  <p className="text-sm text-textSecondary">{selectedUser.email}</p>
                  <UserSealBadge 
                    sealType={selectedUser.sealType} 
                    sealLevel={selectedUser.sealLevel} 
                    size="sm" 
                    className="mt-2"
                  />
                </div>
              </div>

              <div className="p-4 rounded-lg bg-primary/5 border border-primary/20">
                <p className="text-sm text-textSecondary">
                  <strong className="text-textPrimary">Recursos desbloqueados:</strong>
                </p>
                <ul className="mt-2 text-sm text-textSecondary space-y-1">
                  <li>• Dashboard de Artista completo</li>
                  <li>• Planner de carreira com IA</li>
                  <li>• Gerenciamento de Bookings</li>
                  <li>• Press Kit profissional</li>
                  <li>• NFT Manager e Lab</li>
                  <li>• Gestão de Airdrops e Loja</li>
                </ul>
              </div>

              <div className="flex justify-end gap-3">
                <JButton variant="ghost" onClick={() => setShowVerificationModal(false)}>
                  Cancelar
                </JButton>
                <JButton 
                  variant="danger"
                  onClick={() => verifyArtistMutation.mutate({ profileId: selectedUser.profileId, action: 'reject' })}
                  disabled={verifyArtistMutation.isPending}
                >
                  <XCircle className="h-4 w-4 mr-2" />
                  Rejeitar
                </JButton>
                <JButton 
                  glow
                  onClick={() => verifyArtistMutation.mutate({ profileId: selectedUser.profileId, action: 'approve' })}
                  disabled={verifyArtistMutation.isPending}
                >
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Aprovar
                </JButton>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </PageShell>
  );
};

export default AdminUsers;