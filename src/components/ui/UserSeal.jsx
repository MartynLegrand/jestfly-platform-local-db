import React from 'react';
import { cn } from "@/lib/utils";
import { 
  Sparkles, Star, Zap, Crown, Diamond, Award, Shield, CheckCircle2
} from "lucide-react";
import { motion } from "framer-motion";

// Configuração dos selos por nível
const SEAL_CONFIG = {
  newcomer: {
    label: "Newcomer",
    icon: Star,
    color: "text-slate-400",
    bgColor: "bg-slate-500/10",
    borderColor: "border-slate-500/30",
    minLevel: 1
  },
  active: {
    label: "Active",
    icon: Zap,
    color: "text-blue-400",
    bgColor: "bg-blue-500/10",
    borderColor: "border-blue-500/30",
    minLevel: 2
  },
  engaged: {
    label: "Engaged",
    icon: Sparkles,
    color: "text-emerald-400",
    bgColor: "bg-emerald-500/10",
    borderColor: "border-emerald-500/30",
    minLevel: 3
  },
  contributor: {
    label: "Contributor",
    icon: Award,
    color: "text-amber-400",
    bgColor: "bg-amber-500/10",
    borderColor: "border-amber-500/30",
    minLevel: 5
  },
  influencer: {
    label: "Influencer",
    icon: Crown,
    color: "text-purple-400",
    bgColor: "bg-purple-500/10",
    borderColor: "border-purple-500/30",
    minLevel: 7
  },
  ambassador: {
    label: "Ambassador",
    icon: Shield,
    color: "text-rose-400",
    bgColor: "bg-rose-500/10",
    borderColor: "border-rose-500/30",
    minLevel: 9
  },
  legend: {
    label: "Legend",
    icon: Diamond,
    color: "text-primary",
    bgColor: "bg-primary/10",
    borderColor: "border-primary/30",
    minLevel: 10
  }
};

// Badge de artista oficial
export function OfficialArtistBadge({ size = "default", className }) {
  const sizes = {
    sm: "text-[10px] px-1.5 py-0.5 gap-1",
    default: "text-xs px-2 py-1 gap-1.5",
    lg: "text-sm px-3 py-1.5 gap-2"
  };

  const iconSizes = {
    sm: "h-3 w-3",
    default: "h-3.5 w-3.5",
    lg: "h-4 w-4"
  };

  return (
    <motion.div
      initial={{ scale: 0.9, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      className={cn(
        "inline-flex items-center rounded-full font-medium",
        "bg-gradient-to-r from-primary/20 to-purple-500/20",
        "text-primary border border-primary/30",
        sizes[size],
        className
      )}
    >
      <CheckCircle2 className={cn(iconSizes[size], "text-primary")} />
      <span>Artista Oficial</span>
    </motion.div>
  );
}

// Badge do selo de usuário
export function UserSealBadge({ sealType = "newcomer", sealLevel = 1, size = "default", showLabel = true, className }) {
  const config = SEAL_CONFIG[sealType] || SEAL_CONFIG.newcomer;
  const Icon = config.icon;

  const sizes = {
    sm: "text-[10px] px-1.5 py-0.5 gap-1",
    default: "text-xs px-2 py-1 gap-1.5",
    lg: "text-sm px-3 py-1.5 gap-2"
  };

  const iconSizes = {
    sm: "h-3 w-3",
    default: "h-3.5 w-3.5",
    lg: "h-4 w-4"
  };

  return (
    <div
      className={cn(
        "inline-flex items-center rounded-full font-medium border",
        config.bgColor,
        config.color,
        config.borderColor,
        sizes[size],
        className
      )}
    >
      <Icon className={iconSizes[size]} />
      {showLabel && <span>{config.label}</span>}
      <span className="opacity-60">Lv.{sealLevel}</span>
    </div>
  );
}

// Componente combinado para exibir selo + artista oficial
export default function UserSeal({ 
  profile, 
  size = "default", 
  showOfficialBadge = true,
  showSealBadge = true,
  className 
}) {
  if (!profile) return null;

  const isOfficialArtist = profile.persona_type === 'artist' && profile.is_official_artist;

  return (
    <div className={cn("flex items-center gap-2 flex-wrap", className)}>
      {showOfficialBadge && isOfficialArtist && (
        <OfficialArtistBadge size={size} />
      )}
      {showSealBadge && (
        <UserSealBadge 
          sealType={profile.seal_type || "newcomer"} 
          sealLevel={profile.seal_level || 1}
          size={size}
        />
      )}
    </div>
  );
}

// Exportar configuração para uso em outros lugares
export { SEAL_CONFIG };