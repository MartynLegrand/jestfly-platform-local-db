import React from 'react';
import { cn } from "@/lib/utils";
import { Shield, Calendar, Hash, User, QrCode, Award, CheckCircle } from "lucide-react";
import JButton from "@/components/ui/JButton";

export default function CertificateCard({
  cardName = "NFT Name",
  collection = "Collection",
  rarity = "legendary",
  edition = "1/100",
  cardId = "JT-2025-001-XXXX",
  mintDate = new Date().toISOString(),
  ownerAddress,
  authenticityHash = "0x1234...abcd",
  onDownload,
  className
}) {
  const rarityConfig = {
    common: { color: "#6b7280", bg: "bg-gray-500/10", border: "border-gray-500/30" },
    uncommon: { color: "#22c55e", bg: "bg-emerald-500/10", border: "border-emerald-500/30" },
    rare: { color: "#3b82f6", bg: "bg-blue-500/10", border: "border-blue-500/30" },
    epic: { color: "#a855f7", bg: "bg-purple-500/10", border: "border-purple-500/30" },
    legendary: { color: "#f59e0b", bg: "bg-amber-500/10", border: "border-amber-500/30" }
  };

  const config = rarityConfig[rarity] || rarityConfig.rare;

  const formatDate = (dateStr) => {
    try {
      return new Date(dateStr).toLocaleDateString('en-US', {
        day: '2-digit',
        month: 'long',
        year: 'numeric'
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <div className={cn(
      "w-full max-w-2xl bg-surface border-2 border-borderSubtle rounded-xl overflow-hidden shadow-2xl",
      className
    )}>
      {/* Header */}
      <div 
        className="p-6 text-white"
        style={{
          background: `linear-gradient(135deg, ${config.color}, ${config.color}cc)`
        }}
      >
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Shield className="h-6 w-6" />
              <h2 className="text-2xl font-bold">Certificate of Authenticity</h2>
            </div>
            <p className="text-sm opacity-90">JestToken Premium Certificate</p>
          </div>
          <div className="w-20 h-20 bg-white/20 backdrop-blur-sm rounded-lg flex items-center justify-center border-2 border-white/30">
            <QrCode className="h-14 w-14" />
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-6 space-y-6 bg-surface">
        
        {/* Main Info */}
        <div className="space-y-3">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <h3 className="text-2xl font-bold text-textPrimary mb-1">{cardName}</h3>
              <p className="text-textSecondary">{collection}</p>
            </div>
            <div 
              className={cn("px-4 py-2 rounded-full font-bold uppercase text-sm", config.bg, config.border, "border")}
              style={{ color: config.color }}
            >
              <div className="flex items-center gap-2">
                <Award className="h-4 w-4" />
                {rarity}
              </div>
            </div>
          </div>

          <div 
            className="inline-block px-3 py-1 rounded-full text-sm font-mono"
            style={{ backgroundColor: `${config.color}20`, color: config.color }}
          >
            Edition {edition}
          </div>
        </div>

        {/* Details Grid */}
        <div className="grid md:grid-cols-2 gap-4">
          <div className="flex items-start gap-3 p-4 bg-surfaceAlt rounded-lg border border-borderSubtle">
            <Hash className="h-5 w-5 mt-0.5" style={{ color: config.color }} />
            <div className="flex-1 min-w-0">
              <p className="text-sm text-textSecondary mb-1">Certificate ID</p>
              <p className="text-sm font-mono font-bold text-textPrimary truncate">{cardId}</p>
            </div>
          </div>

          <div className="flex items-start gap-3 p-4 bg-surfaceAlt rounded-lg border border-borderSubtle">
            <Calendar className="h-5 w-5 mt-0.5" style={{ color: config.color }} />
            <div className="flex-1">
              <p className="text-sm text-textSecondary mb-1">Mint Date</p>
              <p className="text-sm font-bold text-textPrimary">{formatDate(mintDate)}</p>
            </div>
          </div>

          {ownerAddress && (
            <div className="flex items-start gap-3 p-4 bg-surfaceAlt rounded-lg border border-borderSubtle md:col-span-2">
              <User className="h-5 w-5 mt-0.5" style={{ color: config.color }} />
              <div className="flex-1 min-w-0">
                <p className="text-sm text-textSecondary mb-1">Owner Address</p>
                <p className="text-sm font-mono font-bold text-textPrimary truncate">{ownerAddress}</p>
              </div>
            </div>
          )}
        </div>

        {/* Authenticity Hash */}
        <div 
          className="p-4 rounded-lg border"
          style={{ 
            backgroundColor: `${config.color}10`,
            borderColor: `${config.color}30`
          }}
        >
          <div className="flex items-start gap-3">
            <CheckCircle className="h-5 w-5 mt-0.5" style={{ color: config.color }} />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold mb-1" style={{ color: config.color }}>Authenticity Hash</p>
              <p className="text-xs font-mono break-all text-textSecondary">{authenticityHash}</p>
              <p className="text-xs text-textSecondary mt-2 leading-relaxed">
                This unique hash guarantees the authenticity and ownership of this JestToken. 
                Verify on our official platform.
              </p>
            </div>
          </div>
        </div>

        {/* Actions */}
        {onDownload && (
          <div className="pt-4 border-t border-borderSubtle">
            <JButton onClick={onDownload} className="w-full" glow>
              Download Certificate (PDF)
            </JButton>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="bg-surfaceAlt px-6 py-4 border-t border-borderSubtle">
        <p className="text-xs text-textSecondary text-center leading-relaxed">
          This digital certificate proves the authenticity and ownership of the specified JestToken.
          To verify, access: verify.jestfly.app/{cardId}
        </p>
      </div>
    </div>
  );
}