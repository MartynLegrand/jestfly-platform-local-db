import React, { useState, useEffect } from 'react';
import { Lock, Eye, EyeOff, ShieldCheck, X, ArrowLeft } from "lucide-react";
import { Input } from "@/components/ui/input";
import JButton from "@/components/ui/JButton";
import JCard from "@/components/ui/JCard";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";

const DEV_LOCK_PASSWORD = "12345@";
const SESSION_KEY = "jestfly_dev_lock_unlocked";

export default function DevLockGate({ children, title = "Dev Lock" }) {
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    // Check if already unlocked in this session
    const unlocked = sessionStorage.getItem(SESSION_KEY);
    if (unlocked === "true") {
      setIsUnlocked(true);
    }
    setIsChecking(false);
  }, []);

  const handleUnlock = () => {
    if (password === DEV_LOCK_PASSWORD) {
      setIsUnlocked(true);
      sessionStorage.setItem(SESSION_KEY, "true");
      toast.success("Acesso liberado!");
    } else {
      toast.error("Senha incorreta");
      setPassword("");
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      handleUnlock();
    }
  };

  const handleLock = () => {
    setIsUnlocked(false);
    sessionStorage.removeItem(SESSION_KEY);
    setPassword("");
    toast.info("Área bloqueada");
  };

  if (isChecking) {
    return null;
  }

  if (isUnlocked) {
    return (
      <div className="relative">
        {/* Lock button */}
        <button
          onClick={handleLock}
          className="fixed bottom-24 left-6 z-40 p-3 rounded-full bg-surface border border-borderSubtle hover:border-primary/30 transition-colors shadow-lg group"
          title="Bloquear área Dev"
        >
          <ShieldCheck className="h-5 w-5 text-emerald-400 group-hover:text-primary transition-colors" />
        </button>
        {children}
      </div>
    );
  }

  return (
    <div className="min-h-[60vh] flex items-center justify-center p-6">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.3 }}
      >
        <JCard className="p-8 max-w-md w-full text-center relative">
          {/* Close / Back button */}
          <Link 
            to={createPageUrl("AdminDashboard")}
            className="absolute top-4 right-4 p-2 rounded-lg hover:bg-surface text-textSecondary hover:text-textPrimary transition-colors"
            title="Voltar ao Dashboard"
          >
            <X className="h-5 w-5" />
          </Link>

          <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-6">
            <Lock className="h-8 w-8 text-primary" />
          </div>
          
          <h2 className="text-xl font-semibold text-textPrimary mb-2">
            {title}
          </h2>
          <p className="text-textSecondary mb-6">
            Esta área é restrita para desenvolvedores. Digite a senha para continuar.
          </p>

          <div className="space-y-4">
            <div className="relative">
              <Input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Digite a senha"
                className="pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-textSecondary hover:text-textPrimary transition-colors"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>

            <JButton onClick={handleUnlock} className="w-full">
              <Lock className="h-4 w-4 mr-2" />
              Desbloquear
            </JButton>

            <Link to={createPageUrl("AdminDashboard")}>
              <JButton variant="ghost" className="w-full">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Voltar ao Dashboard
              </JButton>
            </Link>
          </div>

          <p className="text-xs text-textSecondary mt-6">
            Acesso restrito a desenvolvedores autorizados
          </p>
        </JCard>
      </motion.div>
    </div>
  );
}