import React, { useState, useEffect } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { 
  BarChart2, Users, Coins, TrendingUp, ShoppingBag,
  Sparkles, MessageCircle, Calendar, Activity, Target
} from "lucide-react";
import { motion } from "framer-motion";
import { LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { cn } from "@/lib/utils";

import PageShell from "@/components/ui/PageShell";
import GlassCard from "@/components/ui/GlassCard";
import GlassBanner from "@/components/ui/GlassBanner";
import JBadge from "@/components/ui/JBadge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AnalyticsService } from "@/components/analytics/AnalyticsService";

const COLORS = ['#4F46E5', '#8B5CF6', '#EC4899', '#F59E0B', '#10B981'];

export default function AdminAnalytics() {
  const [period, setPeriod] = useState('week');

  // Fetch overview
  const { data: overview, isLoading } = useQuery({
    queryKey: ['platform-overview', period],
    queryFn: () => AnalyticsService.getPlatformOverview(period),
  });

  // Fetch time series
  const { data: userGrowth = [] } = useQuery({
    queryKey: ['time-series-users', period],
    queryFn: () => AnalyticsService.getTimeSeriesData('users', period, 'day'),
  });

  const { data: transactionTrend = [] } = useQuery({
    queryKey: ['time-series-transactions', period],
    queryFn: () => AnalyticsService.getTimeSeriesData('transactions', period, 'day'),
  });

  const { data: nftMints = [] } = useQuery({
    queryKey: ['time-series-nfts', period],
    queryFn: () => AnalyticsService.getTimeSeriesData('nfts', period, 'day'),
  });

  // Format data for charts
  const formatChartData = (data) => {
    return data.map(d => ({
      date: d.date,
      value: d.count,
    }));
  };

  const personaDistribution = [
    { name: 'Fãs', value: overview?.users?.fans || 0 },
    { name: 'Artistas', value: overview?.users?.artists || 0 },
  ];

  return (
    <PageShell
      title="Analytics"
      subtitle="Insights e métricas da plataforma"
    >
      <div className="space-y-6">
        {/* Banner */}
        <GlassBanner
          icon={BarChart2}
          title="Analytics Dashboard"
          subtitle="Métricas em tempo real da plataforma Jestfly"
          gradient="from-blue-500/20 via-purple-500/10 to-transparent"
          iconColor="text-blue-400"
          iconBg="bg-blue-500/20"
          action={
            <Select value={period} onValueChange={setPeriod}>
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="day">Hoje</SelectItem>
                <SelectItem value="week">7 dias</SelectItem>
                <SelectItem value="month">30 dias</SelectItem>
                <SelectItem value="year">Ano</SelectItem>
              </SelectContent>
            </Select>
          }
        />

        {/* Overview Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard
            icon={Users}
            label="Usuários Ativos"
            value={overview?.users?.active || 0}
            total={overview?.users?.total || 0}
            color="text-blue-400"
            bg="bg-blue-500/20"
          />
          <StatCard
            icon={Coins}
            label="Volume Total"
            value={`${overview?.economy?.totalRevenue || 0} JC`}
            subtitle={`${overview?.economy?.transactions || 0} transações`}
            color="text-amber-400"
            bg="bg-amber-500/20"
          />
          <StatCard
            icon={Sparkles}
            label="NFTs Mintados"
            value={overview?.content?.nftsMinted || 0}
            subtitle={`${overview?.economy?.nftVolume || 0} JC volume`}
            color="text-purple-400"
            bg="bg-purple-500/20"
          />
          <StatCard
            icon={MessageCircle}
            label="Engajamento"
            value={`${overview?.engagement?.posts || 0} posts`}
            subtitle={`${overview?.engagement?.likes || 0} likes`}
            color="text-pink-400"
            bg="bg-pink-500/20"
          />
        </div>

        {/* Charts */}
        <div className="grid lg:grid-cols-2 gap-6">
          {/* User Growth */}
          <GlassCard>
            <h3 className="font-semibold text-textPrimary mb-4 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-blue-400" />
              Crescimento de Usuários
            </h3>
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={formatChartData(userGrowth)}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="date" stroke="#8A8A95" fontSize={12} />
                <YAxis stroke="#8A8A95" fontSize={12} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0a0a10', border: '1px solid rgba(255,255,255,0.1)' }}
                  labelStyle={{ color: '#F5F5F7' }}
                />
                <Line type="monotone" dataKey="value" stroke="#4F46E5" strokeWidth={2} dot={{ fill: '#4F46E5' }} />
              </LineChart>
            </ResponsiveContainer>
          </GlassCard>

          {/* Transaction Trend */}
          <GlassCard>
            <h3 className="font-semibold text-textPrimary mb-4 flex items-center gap-2">
              <Activity className="w-5 h-5 text-amber-400" />
              Transações
            </h3>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={formatChartData(transactionTrend)}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="date" stroke="#8A8A95" fontSize={12} />
                <YAxis stroke="#8A8A95" fontSize={12} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0a0a10', border: '1px solid rgba(255,255,255,0.1)' }}
                  labelStyle={{ color: '#F5F5F7' }}
                />
                <Bar dataKey="value" fill="#F59E0B" />
              </BarChart>
            </ResponsiveContainer>
          </GlassCard>

          {/* NFT Mints */}
          <GlassCard>
            <h3 className="font-semibold text-textPrimary mb-4 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-purple-400" />
              NFTs Mintados
            </h3>
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={formatChartData(nftMints)}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="date" stroke="#8A8A95" fontSize={12} />
                <YAxis stroke="#8A8A95" fontSize={12} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0a0a10', border: '1px solid rgba(255,255,255,0.1)' }}
                  labelStyle={{ color: '#F5F5F7' }}
                />
                <Line type="monotone" dataKey="value" stroke="#8B5CF6" strokeWidth={2} dot={{ fill: '#8B5CF6' }} />
              </LineChart>
            </ResponsiveContainer>
          </GlassCard>

          {/* Persona Distribution */}
          <GlassCard>
            <h3 className="font-semibold text-textPrimary mb-4 flex items-center gap-2">
              <Users className="w-5 h-5 text-green-400" />
              Distribuição de Personas
            </h3>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={personaDistribution}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {personaDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0a0a10', border: '1px solid rgba(255,255,255,0.1)' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </GlassCard>
        </div>

        {/* Detailed Stats */}
        <Tabs defaultValue="economy">
          <TabsList className="bg-surface border border-borderSubtle">
            <TabsTrigger value="economy" className="data-[state=active]:bg-primary data-[state=active]:text-white">
              Economia
            </TabsTrigger>
            <TabsTrigger value="content" className="data-[state=active]:bg-primary data-[state=active]:text-white">
              Conteúdo
            </TabsTrigger>
            <TabsTrigger value="engagement" className="data-[state=active]:bg-primary data-[state=active]:text-white">
              Engajamento
            </TabsTrigger>
          </TabsList>

          <TabsContent value="economy" className="mt-4">
            <div className="grid md:grid-cols-3 gap-4">
              <MetricCard
                label="Receita Total"
                value={`${overview?.economy?.totalRevenue || 0} JC`}
                icon={Coins}
              />
              <MetricCard
                label="Volume NFT"
                value={`${overview?.economy?.nftVolume || 0} JC`}
                icon={ShoppingBag}
              />
              <MetricCard
                label="Ticket Médio"
                value={`${overview?.economy?.avgTransaction || 0} JC`}
                icon={BarChart2}
              />
            </div>
          </TabsContent>

          <TabsContent value="content" className="mt-4">
            <div className="grid md:grid-cols-3 gap-4">
              <MetricCard
                label="NFTs Criados"
                value={overview?.content?.nftsMinted || 0}
                icon={Sparkles}
              />
              <MetricCard
                label="Posts Publicados"
                value={overview?.content?.postsCreated || 0}
                icon={MessageCircle}
              />
              <MetricCard
                label="Bookings"
                value={overview?.content?.bookings || 0}
                icon={Calendar}
              />
            </div>
          </TabsContent>

          <TabsContent value="engagement" className="mt-4">
            <div className="grid md:grid-cols-3 gap-4">
              <MetricCard
                label="Total Posts"
                value={overview?.engagement?.posts || 0}
                icon={MessageCircle}
              />
              <MetricCard
                label="Total Likes"
                value={overview?.engagement?.likes || 0}
                icon={TrendingUp}
              />
              <MetricCard
                label="Total Comentários"
                value={overview?.engagement?.comments || 0}
                icon={MessageCircle}
              />
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </PageShell>
  );
}

function StatCard({ icon: Icon, label, value, total, subtitle, color, bg }) {
  return (
    <GlassCard>
      <div className="flex items-center gap-3">
        <div className={cn("w-12 h-12 rounded-xl flex items-center justify-center", bg)}>
          <Icon className={cn("w-6 h-6", color)} />
        </div>
        <div className="flex-1">
          <p className="text-xs text-textSecondary">{label}</p>
          <p className="text-xl font-bold text-textPrimary">
            {typeof value === 'number' ? value.toLocaleString() : value}
          </p>
          {(total || subtitle) && (
            <p className="text-xs text-textSecondary">
              {total ? `de ${total.toLocaleString()}` : subtitle}
            </p>
          )}
        </div>
      </div>
    </GlassCard>
  );
}

function MetricCard({ label, value, icon: Icon }) {
  return (
    <GlassCard className="text-center">
      <Icon className="w-8 h-8 text-primary mx-auto mb-2" />
      <p className="text-2xl font-bold text-textPrimary">
        {typeof value === 'number' ? value.toLocaleString() : value}
      </p>
      <p className="text-sm text-textSecondary mt-1">{label}</p>
    </GlassCard>
  );
}