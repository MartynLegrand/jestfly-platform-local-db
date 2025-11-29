import React, { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Wallet, LogOut, Copy, Check, ExternalLink, Shield, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";
import { Web3Service } from "./Web3Service";
import ConnectWalletModal from "./ConnectWalletModal";
import JBadge from "@/components/ui/JBadge";
import { toast } from "sonner";

export default function WalletButton({ className }) {
  const [showConnectModal, setShowConnectModal] = useState(false);
  const [walletInfo, setWalletInfo] = useState(null);
  const [balance, setBalance] = useState('0');
  const [copied, setCopied] = useState(false);
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    // Verificar se já está conectado
    if (Web3Service.isConnected && Web3Service.address) {
      updateWalletInfo();
    }
  }, []);

  const updateWalletInfo = async () => {
    if (Web3Service.isConnected) {
      setWalletInfo({
        address: Web3Service.address,
        formattedAddress: Web3Service.getFormattedAddress(),
        network: Web3Service.getNetworkName(),
        chainId: Web3Service.chainId
      });
      const bal = await Web3Service.getBalance();
      setBalance(bal);
    }
  };

  const handleConnect = async (result) => {
    setWalletInfo({
      address: result.address,
      formattedAddress: Web3Service.getFormattedAddress(),
      network: Web3Service.getNetworkName(),
      chainId: result.chainId
    });
    const bal = await Web3Service.getBalance();
    setBalance(bal);
    toast.success('Carteira conectada com sucesso!');
  };

  const handleDisconnect = async () => {
    await Web3Service.disconnect();
    setWalletInfo(null);
    setBalance('0');
    toast.success('Carteira desconectada');
  };

  const handleCopyAddress = () => {
    if (walletInfo?.address) {
      navigator.clipboard.writeText(walletInfo.address);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      toast.success('Endereço copiado!');
    }
  };

  const handleVerify = async () => {
    setVerifying(true);
    try {
      await Web3Service.verifyWallet();
      toast.success('Carteira verificada com sucesso!');
    } catch (error) {
      toast.error('Erro ao verificar carteira');
    } finally {
      setVerifying(false);
    }
  };

  const handleViewExplorer = () => {
    if (!walletInfo?.address) return;
    
    const explorers = {
      '0x1': 'https://etherscan.io/address/',
      '0x89': 'https://polygonscan.com/address/',
      '0x13881': 'https://mumbai.polygonscan.com/address/'
    };

    const baseUrl = explorers[walletInfo.chainId] || 'https://etherscan.io/address/';
    window.open(baseUrl + walletInfo.address, '_blank');
  };

  // Botão não conectado
  if (!walletInfo) {
    return (
      <>
        <Button
          onClick={() => setShowConnectModal(true)}
          className={cn(
            "bg-gradient-to-r from-primary to-purple-600 hover:from-primary/90 hover:to-purple-600/90",
            "text-white font-medium gap-2",
            className
          )}
        >
          <Wallet className="w-4 h-4" />
          Conectar Wallet
        </Button>

        <ConnectWalletModal
          open={showConnectModal}
          onOpenChange={setShowConnectModal}
          onConnect={handleConnect}
        />
      </>
    );
  }

  // Botão conectado com dropdown
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          className={cn(
            "border-borderSubtle bg-surface hover:bg-surfaceAlt gap-2",
            className
          )}
        >
          <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="font-mono text-sm">{walletInfo.formattedAddress}</span>
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-64 bg-surface border-borderSubtle">
        {/* Header com info da carteira */}
        <div className="p-3 border-b border-borderSubtle">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-textSecondary">Conectado</span>
            <JBadge variant="success" size="sm">{walletInfo.network}</JBadge>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary/20 to-purple-500/20 flex items-center justify-center">
              🦊
            </div>
            <div>
              <p className="font-mono text-sm text-textPrimary">{walletInfo.formattedAddress}</p>
              <p className="text-xs text-textSecondary">{balance} ETH</p>
            </div>
          </div>
        </div>

        <DropdownMenuItem onClick={handleCopyAddress} className="cursor-pointer">
          {copied ? (
            <Check className="w-4 h-4 mr-2 text-emerald-400" />
          ) : (
            <Copy className="w-4 h-4 mr-2" />
          )}
          Copiar endereço
        </DropdownMenuItem>

        <DropdownMenuItem onClick={handleViewExplorer} className="cursor-pointer">
          <ExternalLink className="w-4 h-4 mr-2" />
          Ver no Explorer
        </DropdownMenuItem>

        <DropdownMenuItem onClick={handleVerify} disabled={verifying} className="cursor-pointer">
          {verifying ? (
            <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
          ) : (
            <Shield className="w-4 h-4 mr-2" />
          )}
          Verificar carteira
        </DropdownMenuItem>

        <DropdownMenuSeparator className="bg-borderSubtle" />

        <DropdownMenuItem 
          onClick={handleDisconnect}
          className="cursor-pointer text-red-400 focus:text-red-400"
        >
          <LogOut className="w-4 h-4 mr-2" />
          Desconectar
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}