import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { 
  Search, Filter, MoreHorizontal, Shield, User, 
  Mail, Calendar, Ban, CheckCircle, Edit
} from "lucide-react";
import PageShell, { SectionBlock } from "@/components/ui/PageShell";
import JCard from "@/components/ui/JCard";
import JButton from "@/components/ui/JButton";
import JInput from "@/components/ui/JInput";
import JBadge from "@/components/ui/JBadge";
import JAvatar from "@/components/ui/JAvatar";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { SlideUp } from "@/components/ui/FadeIn";



const AdminUsers = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [filter, setFilter] = useState("all");

  const { data: users = [] } = useQuery({
    queryKey: ['admin-users'],
    queryFn: () => base44.entities.User.list('-created_date', 100),
  });

  const { data: profiles = [] } = useQuery({
    queryKey: ['admin-profiles'],
    queryFn: () => base44.entities.Profile.list('-created_date', 100),
  });

  // Merge user data with profiles
  const usersWithProfiles = users.map(u => {
    const profile = profiles.find(p => p.created_by === u.email);
    return {
      ...u,
      persona: profile?.persona_type || 'fan',
      status: 'active'
    };
  });

  const displayUsers = usersWithProfiles
    .filter(u => filter === "all" || u.persona === filter || u.role === filter)
    .filter(u => 
      searchQuery === "" || 
      u.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.email?.toLowerCase().includes(searchQuery.toLowerCase())
    );

  const stats = {
    total: users.length,
    artists: usersWithProfiles.filter(u => u.persona === 'artist').length,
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
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <JCard className="p-4 text-center">
            <p className="text-2xl font-bold text-textPrimary">{stats.total}</p>
            <p className="text-sm text-textSecondary">Total Users</p>
          </JCard>
          <JCard className="p-4 text-center">
            <p className="text-2xl font-bold text-purple-400">{stats.artists}</p>
            <p className="text-sm text-textSecondary">Artists</p>
          </JCard>
          <JCard className="p-4 text-center">
            <p className="text-2xl font-bold text-emerald-400">{stats.fans}</p>
            <p className="text-sm text-textSecondary">Fans</p>
          </JCard>
          <JCard className="p-4 text-center">
            <p className="text-2xl font-bold text-amber-400">{stats.admins}</p>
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
            <TabsList className="bg-surface border border-borderSubtle">
              <TabsTrigger value="all" className="data-[state=active]:bg-primary data-[state=active]:text-white">
                All
              </TabsTrigger>
              <TabsTrigger value="artist" className="data-[state=active]:bg-primary data-[state=active]:text-white">
                Artists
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
                <TableHead className="text-textSecondary">User</TableHead>
                <TableHead className="text-textSecondary">Role</TableHead>
                <TableHead className="text-textSecondary">Persona</TableHead>
                <TableHead className="text-textSecondary">Status</TableHead>
                <TableHead className="text-textSecondary">Joined</TableHead>
                <TableHead className="text-textSecondary w-[50px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {displayUsers.map((user) => (
                <TableRow key={user.id} className="border-borderSubtle">
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <JAvatar
                        src={user.avatar ? `https://images.unsplash.com/${user.avatar}?w=100&q=80` : undefined}
                        fallback={user.full_name}
                        size="sm"
                      />
                      <div>
                        <p className="font-medium text-textPrimary">{user.full_name}</p>
                        <p className="text-xs text-textSecondary">{user.email}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <JBadge variant={user.role === 'admin' ? 'warning' : 'outline'} size="sm">
                      {user.role === 'admin' && <Shield className="h-3 w-3 mr-1" />}
                      {user.role}
                    </JBadge>
                  </TableCell>
                  <TableCell>
                    <JBadge 
                      variant={user.persona === 'artist' ? 'info' : 'secondary'} 
                      size="sm"
                    >
                      {user.persona}
                    </JBadge>
                  </TableCell>
                  <TableCell>
                    <JBadge 
                      variant={user.status === 'active' ? 'success' : 'danger'} 
                      size="sm"
                    >
                      {user.status}
                    </JBadge>
                  </TableCell>
                  <TableCell className="text-textSecondary text-sm">
                    {user.created_date}
                  </TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <JButton variant="ghost" size="sm">
                          <MoreHorizontal className="h-4 w-4" />
                        </JButton>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="bg-surface border-borderSubtle">
                        <DropdownMenuItem className="text-textSecondary hover:text-textPrimary">
                          <Edit className="h-4 w-4 mr-2" />
                          Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem className="text-textSecondary hover:text-textPrimary">
                          <Mail className="h-4 w-4 mr-2" />
                          Email
                        </DropdownMenuItem>
                        <DropdownMenuItem className="text-red-400 hover:text-red-300">
                          <Ban className="h-4 w-4 mr-2" />
                          Suspend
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
    </PageShell>
  );
};

export default AdminUsers;