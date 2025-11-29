import React, { useState } from 'react';
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Wallet, ArrowUpRight, ArrowDownLeft, RefreshCw, Copy, 
  TrendingUp, TrendingDown, Sparkles, Send, CreditCard,
  History, ExternalLink, Loader2, AlertCircle, CheckCircle
} from "lucide-react";
import PageShell, { SectionBlock } from "@/components/ui/PageShell";
import JCard, { JCardHeader, JCardTitle, JCardContent } from "@/components/ui/JCard";
import JButton from "@/components/ui/JButton";
import JBadge from "@/components/ui/JBadge";
import { SlideUp } from "@/components/ui/FadeIn";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import WalletCard from "@/components/wallet/WalletCard";
import NFTCardRenderer from "@/components/nft/NFTCardRenderer";
import WalletButton from "@/components/wallet/WalletButton";
import ConnectWalletModal from "@/components/wallet/ConnectWalletModal";
import { Web3Service } from "@/components/wallet/Web3Service";
import { 
  walletService, formatJestCoin, jestCoinToBRL, jestCoinToUSD
} from "@/components/wallet/WalletService";

import { toast } from "sonner";
import { cn } from "@/lib/utils";
import moment from 'moment';

export default function WalletPage() {
  const [showBuyModal, setShowBuyModal] = useState(false);
  const [showSendModal, setShowSendModal] = useState(false);
  const [buyAmount, setBuyAmount] = useState(0.1);
  const [sendAmount, setSendAmount] = useState(0);
  const [sendAddress, setSendAddress] = useState('');
  const queryClient = useQueryClient();

  // Buscar usuário
  const { data: user } = useQuery({
    queryKey: ['current-user'],
    queryFn: () => base44.auth.me(),
  });

  // Buscar/criar carteira
  const { data: wallet, isLoading: loadingWallet } = useQuery({
    queryKey: ['user-wallet', user?.email],
    queryFn: () => walletService.getOrCreateWallet(user.email),
    enabled: !!user?.email,
  });

  // Buscar transações
  const { data: transactions = [] } = useQuery({
    queryKey: ['user-transactions', user?.email],
    queryFn: () => base44.entities.Transaction.filter({ user_id: user?.email }, '-created_date', 50),
    enabled: !!user?.email,
  });

  // Buscar NFTs da carteira
  const { data: myNFTs = [] } = useQuery({
    queryKey: ['my-nfts', wallet?.nfts_owned],
    queryFn: async () => {
      if (!wallet?.nfts_owned?.length) return [];
      const nfts = await base44.entities.JestToken.list();
      return nfts.filter(n => wallet.nfts_owned.includes(n.id));
    },
    enabled: !!wallet?.nfts_owned?.length,
  });

  // Comprar JestCoins (simulado) using TransactionService
  const buyMutation = useMutation({
    mutationFn: async (amount) => {
      await walletService.addBalance(user.email, amount, 'admin_grant', `Compra de ${formatJestCoin(amount)}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['user-wallet']);
      queryClient.invalidateQueries(['user-transactions']);
      queryClient.invalidateQueries(['user-profile']);
      toast.success('JestCoins adicionados!');
      setShowBuyModal(false);
    }
  });

  // Enviar JestCoins
  const sendMutation = useMutation({
    mutationFn: async ({ amount, toAddress }) => {
      // Find destination user by email (simplificado)
      await walletService.transferBalance(
        user.email, 
        toAddress, 
        amount, 
        'Transferência'
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['user-wallet']);
      queryClient.invalidateQueries(['user-transactions']);
      queryClient.invalidateQueries(['user-profile']);
      toast.success('Transferência realizada!');
      setShowSendModal(false);
      setSendAmount(0);
      setSendAddress('');
    },
    onError: (err) => {
      toast.error(err.message || 'Erro na transferência');
    }
  });

  const copyAddress = () => {
    navigator.clipboard.writeText(wallet?.address || '');
    toast.success('Endereço copiado!');
  };

  if (loadingWallet) {
    return (
      <PageShell title="Carteira">
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell
      title="Minha Carteira"
      subtitle="Gerencie seus JestCoins e NFTs"
      actions={
        <JButton variant="outline" onClick={() => queryClient.invalidateQueries(['user-wallet'])}>
          <RefreshCw className="h-4 w-4 mr-2" />
          Atualizar
        </JButton>
      }
    >
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Coluna Principal */}
        <div className="lg:col-span-2 space-y-6">
          {/* Card Principal da Carteira */}
          <SlideUp>
            <WalletCard 
              balance={wallet?.jestcoin_balance || 0}
              lockedBalance={wallet?.staking_balance || 0}
              pendingRewards={wallet?.staking_info?.pending_rewards || 0}
              walletAddress={wallet?.external_wallet?.address}
              isVerified={wallet?.is_verified || false}
              earned30d={wallet?.total_earned || 0}
              spent30d={wallet?.total_spent || 0}
              onConnect={() => {}}
            />
          </SlideUp>

          {/* Tabs: Transações e NFTs */}
          <Tabs defaultValue="transactions">
            <TabsList className="bg-surface border border-borderSubtle">
              <TabsTrigger value="transactions" className="data-[state=active]:bg-primary data-[state=active]:text-white">
                <History className="h-4 w-4 mr-2" />
                Transações
              </TabsTrigger>
              <TabsTrigger value="nfts" className="data-[state=active]:bg-primary data-[state=active]:text-white">
                <Sparkles className="h-4 w-4 mr-2" />
                Meus NFTs ({myNFTs.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="transactions" className="mt-4">
              <JCard>
                <JCardHeader>
                  <JCardTitle>Histórico de Transações</JCardTitle>
                </JCardHeader>
                <JCardContent>
                  {transactions.length === 0 ? (
                    <div className="text-center py-8 text-textSecondary">
                      <History className="h-12 w-12 mx-auto mb-3 opacity-50" />
                      <p>Nenhuma transação ainda</p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {transactions.map(tx => (
                        <div 
                          key={tx.id}
                          className="flex items-center justify-between p-3 rounded-lg bg-backgroundAlt hover:bg-surface transition-colors"
                        >
                          <div className="flex items-center gap-3">
                            <div className={cn(
                              "p-2 rounded-lg",
                              tx.type === 'earn' ? "bg-emerald-500/10" : "bg-red-500/10"
                            )}>
                              {tx.type === 'earn' ? (
                                <ArrowDownLeft className="h-4 w-4 text-emerald-400" />
                              ) : (
                                <ArrowUpRight className="h-4 w-4 text-red-400" />
                              )}
                            </div>
                            <div>
                              <p className="text-sm text-textPrimary">{tx.description || tx.source}</p>
                              <p className="text-xs text-textSecondary">
                                {moment(tx.created_date).format('DD/MM/YYYY HH:mm')}
                              </p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className={cn(
                              "font-medium",
                              tx.type === 'earn' ? "text-emerald-400" : "text-red-400"
                            )}>
                              {tx.type === 'earn' ? '+' : '-'}{formatJestCoin(tx.amount)}
                            </p>
                            <p className="text-xs text-textSecondary">
                              {jestCoinToBRL(tx.amount)}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </JCardContent>
              </JCard>
            </TabsContent>

            <TabsContent value="nfts" className="mt-4">
              {myNFTs.length === 0 ? (
                <JCard className="p-8 text-center">
                  <Sparkles className="h-12 w-12 mx-auto mb-3 text-textSecondary opacity-50" />
                  <p className="text-textSecondary">Você ainda não possui NFTs</p>
                </JCard>
              ) : (
                <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4">
                  {myNFTs.map(nft => (
                    <NFTCardRenderer 
                      key={nft.id}
                      nft={nft}
                      size="default"
                      showPrice={true}
                    />
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Conversão */}
          <JCard className="p-4">
            <h4 className="font-semibold text-textPrimary mb-4">Cotação JestCoin</h4>
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 rounded-lg bg-backgroundAlt">
                <span className="text-textSecondary">1 JC</span>
                <span className="font-bold text-amber-400">R$ 1.000,00</span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-lg bg-backgroundAlt">
                <span className="text-textSecondary">1 JC</span>
                <span className="font-bold text-emerald-400">≈ $181.82 USD</span>
              </div>
            </div>
            <p className="text-xs text-textSecondary mt-3 text-center">
              Cotação preparada para migração para altcoin
            </p>
          </JCard>

          {/* Ações Rápidas */}
          <JCard className="p-4">
            <h4 className="font-semibold text-textPrimary mb-4">Ações Rápidas</h4>
            <div className="space-y-2">
              <JButton 
                variant="outline" 
                className="w-full justify-start"
                onClick={() => setShowBuyModal(true)}
              >
                <CreditCard className="h-4 w-4 mr-2" />
                Comprar JestCoins
              </JButton>
              <JButton 
                variant="outline" 
                className="w-full justify-start"
                onClick={() => setShowSendModal(true)}
              >
                <Send className="h-4 w-4 mr-2" />
                Enviar JestCoins
              </JButton>
              <JButton variant="outline" className="w-full justify-start" onClick={copyAddress}>
                <Copy className="h-4 w-4 mr-2" />
                Copiar Endereço
              </JButton>
            </div>
          </JCard>

          {/* Web3 Wallet Connection */}
          <JCard className="p-4">
            <h4 className="font-semibold text-textPrimary mb-4">Carteira Web3</h4>
            <p className="text-sm text-textSecondary mb-4">
              Conecte sua carteira Web3 para transações on-chain e NFTs reais.
            </p>
            <WalletButton className="w-full" />
          </JCard>

          {/* Status da Rede */}
          <JCard className="p-4">
            <div className="flex items-center justify-between mb-3">
              <h4 className="font-semibold text-textPrimary">Status da Rede</h4>
              <JBadge variant="success" size="sm">Online</JBadge>
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-textSecondary">Rede</span>
                <span className="text-textPrimary">JestFly</span>
              </div>
              <div className="flex justify-between">
                <span className="text-textSecondary">Tipo</span>
                <span className="text-textPrimary">Interna</span>
              </div>
              <div className="flex justify-between">
                <span className="text-textSecondary">Migração</span>
                <span className="text-amber-400">Em breve</span>
              </div>
            </div>
          </JCard>
        </div>
      </div>

      {/* Modal Comprar */}
      <Dialog open={showBuyModal} onOpenChange={setShowBuyModal}>
        <DialogContent className="bg-surface border-borderSubtle">
          <DialogHeader>
            <DialogTitle className="text-textPrimary">Comprar JestCoins</DialogTitle>
            <DialogDescription className="text-textSecondary">
              Adicione JestCoins à sua carteira
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label>Quantidade (JC)</Label>
              <Input
                type="number"
                step="0.01"
                value={buyAmount}
                onChange={(e) => setBuyAmount(parseFloat(e.target.value) || 0)}
                className="mt-1"
              />
            </div>
            <div className="p-4 rounded-lg bg-backgroundAlt">
              <div className="flex justify-between mb-2">
                <span className="text-textSecondary">Valor em BRL</span>
                <span className="font-bold text-textPrimary">{jestCoinToBRL(buyAmount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-textSecondary">Valor em USD</span>
                <span className="font-bold text-textPrimary">{jestCoinToUSD(buyAmount)}</span>
              </div>
            </div>
            <JButton 
              className="w-full" 
              onClick={() => buyMutation.mutate(buyAmount)}
              disabled={buyMutation.isPending || buyAmount <= 0}
            >
              {buyMutation.isPending ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <CreditCard className="h-4 w-4 mr-2" />
              )}
              Confirmar Compra
            </JButton>
            <p className="text-xs text-textSecondary text-center">
              *Simulação - preparado para integração futura
            </p>
          </div>
        </DialogContent>
      </Dialog>

      {/* Modal Enviar */}
      <Dialog open={showSendModal} onOpenChange={setShowSendModal}>
        <DialogContent className="bg-surface border-borderSubtle">
          <DialogHeader>
            <DialogTitle className="text-textPrimary">Enviar JestCoins</DialogTitle>
            <DialogDescription className="text-textSecondary">
              Transfira JestCoins para outra carteira
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label>Endereço de Destino</Label>
              <Input
                value={sendAddress}
                onChange={(e) => setSendAddress(e.target.value)}
                placeholder="email@exemplo.com"
                className="mt-1 font-mono text-sm"
              />
            </div>
            <div>
              <Label>Quantidade (JC)</Label>
              <Input
                type="number"
                step="0.0001"
                value={sendAmount}
                onChange={(e) => setSendAmount(parseFloat(e.target.value) || 0)}
                className="mt-1"
              />
              <p className="text-xs text-textSecondary mt-1">
                Saldo disponível: {formatJestCoin(wallet?.jestcoin_balance || 0)}
              </p>
            </div>
            <div className="p-4 rounded-lg bg-backgroundAlt">
              <div className="flex justify-between">
                <span className="text-textSecondary">Valor</span>
                <span className="font-bold text-textPrimary">{jestCoinToBRL(sendAmount)}</span>
              </div>
            </div>
            <JButton 
              className="w-full" 
              onClick={() => sendMutation.mutate({ amount: sendAmount, toAddress: sendAddress })}
              disabled={sendMutation.isPending || sendAmount <= 0 || !sendAddress || sendAmount > (wallet?.jestcoin_balance || 0)}
            >
              {sendMutation.isPending ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Send className="h-4 w-4 mr-2" />
              )}
              Enviar
            </JButton>
          </div>
        </DialogContent>
      </Dialog>
    </PageShell>
  );
}