/**
 * AuctionTimer - Countdown timer para leilões de NFT
 * Atualiza em tempo real e auto-finaliza quando expira
 */

import React, { useState, useEffect } from 'react';
import { Clock, Flame } from 'lucide-react';
import { cn } from '@/lib/utils';
import JBadge from '@/components/ui/JBadge';

export default function AuctionTimer({ 
  endDate, 
  onExpire,
  size = 'default',
  showIcon = true,
}) {
  const [timeLeft, setTimeLeft] = useState(null);
  const [expired, setExpired] = useState(false);

  useEffect(() => {
    if (!endDate) return;

    const calculateTimeLeft = () => {
      const end = new Date(endDate);
      const now = new Date();
      const diff = end - now;

      if (diff <= 0) {
        setExpired(true);
        onExpire?.();
        return null;
      }

      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);

      return { days, hours, minutes, seconds, total: diff };
    };

    setTimeLeft(calculateTimeLeft());

    const interval = setInterval(() => {
      setTimeLeft(calculateTimeLeft());
    }, 1000);

    return () => clearInterval(interval);
  }, [endDate, onExpire]);

  if (expired) {
    return (
      <JBadge variant="danger" size={size}>
        <Clock className="h-3 w-3 mr-1" />
        Encerrado
      </JBadge>
    );
  }

  if (!timeLeft) {
    return null;
  }

  const isUrgent = timeLeft.total <= 3600000; // Última hora
  const isCritical = timeLeft.total <= 600000; // Últimos 10 minutos

  const formatTime = () => {
    if (timeLeft.days > 0) {
      return `${timeLeft.days}d ${timeLeft.hours}h`;
    } else if (timeLeft.hours > 0) {
      return `${timeLeft.hours}h ${timeLeft.minutes}m`;
    } else {
      return `${timeLeft.minutes}m ${timeLeft.seconds}s`;
    }
  };

  return (
    <JBadge 
      variant={isCritical ? "danger" : isUrgent ? "warning" : "info"}
      size={size}
      className={cn(
        isCritical && "animate-pulse",
        "gap-1.5"
      )}
    >
      {showIcon && (
        isCritical ? <Flame className="h-3 w-3" /> : <Clock className="h-3 w-3" />
      )}
      {formatTime()}
    </JBadge>
  );
}