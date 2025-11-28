import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Smile, Gift, Crown, Star, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';

import GlassCard from '@/components/ui/GlassCard';
import JAvatar from '@/components/ui/JAvatar';
import JButton from '@/components/ui/JButton';
import JBadge from '@/components/ui/JBadge';
import { Input } from '@/components/ui/input';

// Simulated chat messages
const DEMO_MESSAGES = [
  { id: 1, user: 'João Silva', avatar: null, message: 'Incrível! 🔥', badge: 'fan', timestamp: Date.now() - 60000 },
  { id: 2, user: 'Maria Santos', avatar: null, message: 'Melhor live do ano!', badge: 'vip', timestamp: Date.now() - 45000 },
  { id: 3, user: 'Pedro Costa', avatar: null, message: 'Qual é o nome dessa música?', badge: 'fan', timestamp: Date.now() - 30000 },
  { id: 4, user: 'Ana Oliveira', avatar: null, message: '❤️❤️❤️', badge: 'mod', timestamp: Date.now() - 15000 },
  { id: 5, user: 'Carlos Lima', avatar: null, message: 'Primeira vez aqui, amando!', badge: 'new', timestamp: Date.now() - 5000 },
];

const BADGE_STYLES = {
  fan: { label: 'Fan', className: 'bg-purple-500/20 text-purple-400' },
  vip: { label: 'VIP', className: 'bg-amber-500/20 text-amber-400', icon: Crown },
  mod: { label: 'Mod', className: 'bg-green-500/20 text-green-400', icon: Star },
  new: { label: 'Novo', className: 'bg-blue-500/20 text-blue-400', icon: Sparkles },
  artist: { label: 'Artista', className: 'bg-red-500/20 text-red-400' },
};

export default function LiveChat({ 
  streamId, 
  currentUser,
  chatMode = 'open',
  className 
}) {
  const [messages, setMessages] = useState(DEMO_MESSAGES);
  const [newMessage, setNewMessage] = useState('');
  const [showEmoji, setShowEmoji] = useState(false);
  const messagesEndRef = useRef(null);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Simulate incoming messages
  useEffect(() => {
    const interval = setInterval(() => {
      const randomMessages = [
        '🔥🔥🔥',
        'Muito bom!',
        'Quando lança a nova música?',
        'Esse drop foi insano!',
        'Melhor artista!',
        '❤️',
        'Quero mais!',
        'Alguém sabe o nome dessa track?',
      ];

      const randomNames = ['Lucas', 'Fernanda', 'Bruno', 'Julia', 'Rafael', 'Camila'];
      const randomBadges = ['fan', 'fan', 'fan', 'vip', 'new'];

      setMessages(prev => [
        ...prev.slice(-50), // Keep last 50 messages
        {
          id: Date.now(),
          user: randomNames[Math.floor(Math.random() * randomNames.length)],
          avatar: null,
          message: randomMessages[Math.floor(Math.random() * randomMessages.length)],
          badge: randomBadges[Math.floor(Math.random() * randomBadges.length)],
          timestamp: Date.now(),
        }
      ]);
    }, 3000 + Math.random() * 5000);

    return () => clearInterval(interval);
  }, []);

  const handleSend = () => {
    if (!newMessage.trim()) return;

    setMessages(prev => [
      ...prev,
      {
        id: Date.now(),
        user: currentUser?.full_name || 'Você',
        avatar: null,
        message: newMessage,
        badge: 'fan',
        timestamp: Date.now(),
        isOwn: true,
      }
    ]);

    setNewMessage('');
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const renderBadge = (badge) => {
    const style = BADGE_STYLES[badge];
    if (!style) return null;

    const Icon = style.icon;

    return (
      <span className={cn("px-1.5 py-0.5 rounded text-[10px] font-medium flex items-center gap-0.5", style.className)}>
        {Icon && <Icon className="h-2.5 w-2.5" />}
        {style.label}
      </span>
    );
  };

  return (
    <GlassCard className={cn("flex flex-col h-full", className)} padding="none">
      {/* Header */}
      <div className="p-3 border-b border-white/10 flex items-center justify-between">
        <h4 className="font-semibold text-white text-sm">Chat ao Vivo</h4>
        <JBadge size="sm" className="bg-green-500/20 text-green-400">
          {messages.length} msgs
        </JBadge>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2 scrollbar-thin">
        <AnimatePresence initial={false}>
          {messages.map((msg) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className={cn(
                "flex gap-2 group",
                msg.isOwn && "justify-end"
              )}
            >
              {!msg.isOwn && (
                <JAvatar 
                  src={msg.avatar} 
                  fallback={msg.user} 
                  size="sm" 
                  className="shrink-0"
                />
              )}
              
              <div className={cn(
                "max-w-[80%]",
                msg.isOwn && "text-right"
              )}>
                <div className="flex items-center gap-1.5 mb-0.5">
                  <span className={cn(
                    "text-xs font-medium",
                    msg.isOwn ? "text-purple-400" : "text-gray-400"
                  )}>
                    {msg.user}
                  </span>
                  {renderBadge(msg.badge)}
                </div>
                <p className={cn(
                  "text-sm px-3 py-1.5 rounded-2xl inline-block",
                  msg.isOwn 
                    ? "bg-purple-500 text-white rounded-br-md" 
                    : "bg-white/10 text-white rounded-bl-md"
                )}>
                  {msg.message}
                </p>
              </div>

              {msg.isOwn && (
                <JAvatar 
                  src={currentUser?.avatar_url} 
                  fallback={currentUser?.full_name || 'Você'} 
                  size="sm" 
                  className="shrink-0"
                />
              )}
            </motion.div>
          ))}
        </AnimatePresence>
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-3 border-t border-white/10">
        <div className="flex items-center gap-2">
          <button 
            onClick={() => setShowEmoji(!showEmoji)}
            className="p-2 rounded-full hover:bg-white/10 transition-colors"
          >
            <Smile className="h-5 w-5 text-gray-400" />
          </button>

          <Input
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Envie uma mensagem..."
            className="flex-1 bg-white/5 border-white/10 text-sm"
          />

          <button 
            className="p-2 rounded-full hover:bg-white/10 transition-colors"
            title="Enviar presente"
          >
            <Gift className="h-5 w-5 text-amber-400" />
          </button>

          <button 
            onClick={handleSend}
            disabled={!newMessage.trim()}
            className={cn(
              "p-2 rounded-full transition-colors",
              newMessage.trim() 
                ? "bg-purple-500 hover:bg-purple-600" 
                : "bg-white/10 cursor-not-allowed"
            )}
          >
            <Send className="h-5 w-5 text-white" />
          </button>
        </div>
      </div>
    </GlassCard>
  );
}