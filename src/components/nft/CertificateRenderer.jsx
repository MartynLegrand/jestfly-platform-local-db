import React from 'react';
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { Award, Shield, Star, CheckCircle, Fingerprint } from "lucide-react";
import { formatJestCoin, jestCoinToBRL } from "./NFTCardRenderer";
import moment from 'moment';

export default function CertificateRenderer({ 
  nft, 
  template = null,
  size = "default",
  showVerification = true,
}) {
  const sizes = {
    sm: "w-72",
    default: "w-96",
    lg: "w-[500px]",
  };

  const config = template?.template_config || {};

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className={cn(
        sizes[size],
        "relative rounded-xl overflow-hidden",
        "bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900",
        "border border-amber-500/30",
        "shadow-2xl shadow-amber-500/10"
      )}
    >
      {/* Pattern de fundo */}
      <div className="absolute inset-0 opacity-5">
        <div className="absolute inset-0" style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
        }} />
      </div>

      {/* Header ornamental */}
      <div className="relative z-10 flex justify-center pt-6 pb-4">
        <div className="flex items-center gap-3">
          <div className="h-px w-12 bg-gradient-to-r from-transparent to-amber-500/50" />
          <Award className="h-8 w-8 text-amber-500" />
          <div className="h-px w-12 bg-gradient-to-l from-transparent to-amber-500/50" />
        </div>
      </div>

      {/* Título */}
      <div className="relative z-10 text-center px-6 pb-4">
        <h2 className="text-2xl font-serif text-amber-100 tracking-wide">
          Certificado de Autenticidade
        </h2>
        <p className="text-sm text-amber-500/70 mt-1">JestFly NFT Collection</p>
      </div>

      {/* Imagem do NFT */}
      <div className="relative z-10 flex justify-center px-6">
        <div className="relative w-40 h-40 rounded-lg overflow-hidden border-2 border-amber-500/30 shadow-xl">
          {nft.image_url ? (
            <img 
              src={nft.image_url} 
              alt={nft.name}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-slate-700">
              <Shield className="h-12 w-12 text-amber-500/30" />
            </div>
          )}
        </div>
      </div>

      {/* Informações do NFT */}
      <div className="relative z-10 px-6 py-6 space-y-4">
        <div className="text-center">
          <h3 className="text-xl font-bold text-white">{nft.name}</h3>
          {nft.description && (
            <p className="text-sm text-slate-400 mt-1 line-clamp-2">{nft.description}</p>
          )}
        </div>

        {/* Detalhes */}
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div className="bg-slate-800/50 rounded-lg p-3">
            <p className="text-slate-500 text-xs uppercase tracking-wider">Artista</p>
            <p className="text-white font-medium truncate">{nft.artist_name || 'Anônimo'}</p>
          </div>
          <div className="bg-slate-800/50 rounded-lg p-3">
            <p className="text-slate-500 text-xs uppercase tracking-wider">Edição</p>
            <p className="text-white font-medium">
              {nft.edition ? `#${nft.edition} de ${nft.total_editions}` : 'Única'}
            </p>
          </div>
          <div className="bg-slate-800/50 rounded-lg p-3">
            <p className="text-slate-500 text-xs uppercase tracking-wider">Tipo</p>
            <p className="text-white font-medium capitalize">{nft.token_type?.replace('_', ' ')}</p>
          </div>
          <div className="bg-slate-800/50 rounded-lg p-3">
            <p className="text-slate-500 text-xs uppercase tracking-wider">Raridade</p>
            <p className="text-amber-400 font-medium capitalize">{nft.rarity}</p>
          </div>
        </div>

        {/* Valor */}
        {nft.price !== undefined && (
          <div className="bg-amber-500/10 rounded-lg p-3 text-center">
            <p className="text-amber-500/70 text-xs uppercase tracking-wider">Valor Certificado</p>
            <p className="text-2xl font-bold text-amber-400">{formatJestCoin(nft.price)}</p>
            <p className="text-sm text-slate-400">≈ {jestCoinToBRL(nft.price)}</p>
          </div>
        )}
      </div>

      {/* Footer com verificação */}
      {showVerification && (
        <div className="relative z-10 px-6 pb-6">
          <div className="flex items-center justify-between p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
            <div className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-emerald-400" />
              <div>
                <p className="text-xs text-emerald-400 font-medium">Verificado</p>
                <p className="text-xs text-slate-500">JestFly Blockchain</p>
              </div>
            </div>
            <div className="flex items-center gap-2 text-slate-500">
              <Fingerprint className="h-4 w-4" />
              <span className="text-xs font-mono">{nft.id?.slice(-8) || 'N/A'}</span>
            </div>
          </div>
          
          <p className="text-center text-xs text-slate-600 mt-3">
            Emitido em {moment(nft.created_date).format('DD/MM/YYYY')}
          </p>
        </div>
      )}

      {/* Bordas decorativas */}
      <div className="absolute top-0 left-0 w-8 h-8 border-l-2 border-t-2 border-amber-500/30" />
      <div className="absolute top-0 right-0 w-8 h-8 border-r-2 border-t-2 border-amber-500/30" />
      <div className="absolute bottom-0 left-0 w-8 h-8 border-l-2 border-b-2 border-amber-500/30" />
      <div className="absolute bottom-0 right-0 w-8 h-8 border-r-2 border-b-2 border-amber-500/30" />
    </motion.div>
  );
}