import React, { useState } from 'react';
import { Ban, AlertCircle } from 'lucide-react';
import JButton from "@/components/ui/JButton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { contentModerationService } from "@/components/services/ContentModerationService";
import { toast } from "sonner";

export default function BlockUserButton({ targetUserId, targetUserName, currentUserId, onBlockChange }) {
  const [showModal, setShowModal] = useState(false);
  const [isBlocked, setIsBlocked] = useState(false);
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);

  React.useEffect(() => {
    if (currentUserId && targetUserId) {
      contentModerationService.isBlocked(currentUserId, targetUserId).then(blocked => {
        setIsBlocked(blocked);
        setChecking(false);
      });
    }
  }, [currentUserId, targetUserId]);

  const handleToggleBlock = async () => {
    setLoading(true);
    try {
      if (isBlocked) {
        await contentModerationService.unblockUser(currentUserId, targetUserId);
        toast.success('Usuário desbloqueado');
        setIsBlocked(false);
      } else {
        await contentModerationService.blockUser(currentUserId, targetUserId);
        toast.success('Usuário bloqueado');
        setIsBlocked(true);
      }
      setShowModal(false);
      if (onBlockChange) onBlockChange(!isBlocked);
    } catch (error) {
      toast.error(error.message);
    }
    setLoading(false);
  };

  if (checking || !currentUserId || !targetUserId || currentUserId === targetUserId) {
    return null;
  }

  return (
    <>
      <JButton
        variant={isBlocked ? "secondary" : "danger"}
        size="sm"
        onClick={() => setShowModal(true)}
      >
        <Ban className="w-4 h-4 mr-1" />
        {isBlocked ? 'Desbloquear' : 'Bloquear'}
      </JButton>

      <Dialog open={showModal} onOpenChange={setShowModal}>
        <DialogContent className="bg-surface border-borderSubtle">
          <DialogHeader>
            <DialogTitle className="text-textPrimary flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-red-400" />
              {isBlocked ? 'Desbloquear Usuário?' : 'Bloquear Usuário?'}
            </DialogTitle>
            <DialogDescription className="text-textSecondary">
              {isBlocked ? (
                <>
                  Você voltará a ver posts, mensagens e interações de{' '}
                  <span className="text-textPrimary font-medium">{targetUserName}</span>.
                </>
              ) : (
                <>
                  Você não verá mais posts, mensagens ou interações de{' '}
                  <span className="text-textPrimary font-medium">{targetUserName}</span>.
                  Esta ação também removerá qualquer follow mútuo.
                </>
              )}
            </DialogDescription>
          </DialogHeader>

          <div className="flex gap-3 pt-4">
            <JButton
              variant="secondary"
              className="flex-1"
              onClick={() => setShowModal(false)}
            >
              Cancelar
            </JButton>
            <JButton
              variant={isBlocked ? "default" : "danger"}
              className="flex-1"
              onClick={handleToggleBlock}
              disabled={loading}
            >
              {loading ? 'Processando...' : isBlocked ? 'Desbloquear' : 'Bloquear'}
            </JButton>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}