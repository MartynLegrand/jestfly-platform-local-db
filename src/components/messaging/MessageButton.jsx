import React from 'react';
import { useNavigate } from 'react-router-dom';
import { MessageCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { createPageUrl } from '@/utils';
import { toast } from 'sonner';

import JButton from '@/components/ui/JButton';
import { MessagingService } from './MessagingService';

export default function MessageButton({ 
  targetUserId, 
  targetUserProfile,
  currentUserId,
  size = 'default',
  variant = 'outline',
  showLabel = true,
  className
}) {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = React.useState(false);

  const handleClick = async () => {
    if (!currentUserId) {
      toast.error('Faça login para enviar mensagem');
      return;
    }

    if (targetUserId === currentUserId) {
      toast.error('Você não pode enviar mensagem para si mesmo');
      return;
    }

    setIsLoading(true);
    try {
      const conversation = await MessagingService.getOrCreateDirectConversation(
        currentUserId,
        targetUserId,
        targetUserProfile
      );
      navigate(createPageUrl(`Messages?conversation=${conversation.id}`));
    } catch (err) {
      toast.error('Erro ao iniciar conversa');
    }
    setIsLoading(false);
  };

  return (
    <JButton
      variant={variant}
      size={size}
      onClick={handleClick}
      disabled={isLoading}
      className={cn("gap-2", className)}
    >
      <MessageCircle className={cn(
        size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4'
      )} />
      {showLabel && (isLoading ? 'Abrindo...' : 'Mensagem')}
    </JButton>
  );
}