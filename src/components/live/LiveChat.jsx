/**
 * LiveChat - Chat em tempo real para lives
 * Integrado 100% ao DB
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Pin, Heart, Coins, Crown, ShieldCheck, MoreVertical, Smile } from 'lucide-react';
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import liveService from './LiveService';

const TIP_AMOUNTS = [10, 50, 100, 500, 1000];

export default function LiveChat({ 
  streamId, 
  isHost = false,
  onTip,
  className = '' 
}) {
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [showTipOptions, setShowTipOptions] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const messagesEndRef = useRef(null);
  const pollIntervalRef = useRef(null);

  // Load current user
  useEffect(() => {
    const loadUser = async () => {
      try {
        const user = await base44.auth.me();
        setCurrentUser(user);
      } catch (e) {
        console.warn('Not logged in');
      }
    };
    loadUser();
  }, []);

  // Load messages
  const loadMessages = useCallback(async () => {
    if (!streamId) return;
    try {
      const msgs = await liveService.getChatMessages(streamId, 100);
      setMessages(msgs.reverse()); // Oldest first
      setLoading(false);
    } catch (error) {
      console.error('Error loading messages:', error);
      setLoading(false);
    }
  }, [streamId]);

  // Initial load + polling
  useEffect(() => {
    loadMessages();

    // Poll every 2 seconds for new messages
    pollIntervalRef.current = setInterval(loadMessages, 2000);

    return () => {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
      }
    };
  }, [loadMessages]);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Send message
  const handleSend = async (e) => {
    e?.preventDefault();
    if (!newMessage.trim() || sending || !currentUser) return;

    setSending(true);
    try {
      await liveService.sendChatMessage(streamId, newMessage.trim());
      setNewMessage('');
      await loadMessages();
    } catch (error) {
      console.error('Error sending message:', error);
    } finally {
      setSending(false);
    }
  };

  // Send tip
  const handleTip = async (amount) => {
    if (!currentUser) return;
    try {
      await liveService.sendLiveTip(streamId, amount, `💰 Enviou ${amount} JC!`);
      setShowTipOptions(false);
      await loadMessages();
      onTip?.(amount);
    } catch (error) {
      console.error('Error sending tip:', error);
      alert(error.message);
    }
  };

  // Pin message (host only)
  const handlePin = async (messageId) => {
    if (!isHost) return;
    try {
      await liveService.pinChatMessage(messageId);
      await loadMessages();
    } catch (error) {
      console.error('Error pinning message:', error);
    }
  };

  // Render message
  const renderMessage = (msg) => {
    const isTip = msg.message_type === 'tip';
    const isPinned = msg.is_pinned;
    const isOwnMessage = msg.sender_id === currentUser?.email;

    return (
      <motion.div
        key={msg.id}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className={cn(
          "flex items-start gap-2 p-2 rounded-lg group",
          isTip && "bg-amber-500/10 border border-amber-500/20",
          isPinned && "bg-primary/10 border border-primary/20",
        )}
      >
        <Avatar className="h-7 w-7">
          <AvatarImage src={msg.sender_avatar} />
          <AvatarFallback className="text-xs bg-surface">
            {msg.sender_name?.charAt(0) || '?'}
          </AvatarFallback>
        </Avatar>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <span className={cn(
              "font-medium text-xs truncate",
              isTip ? "text-amber-400" : "text-primary"
            )}>
              {msg.sender_name}
            </span>
            
            {isPinned && (
              <Pin className="h-3 w-3 text-primary" />
            )}
            
            {isTip && (
              <span className="flex items-center gap-0.5 text-amber-400 text-xs">
                <Coins className="h-3 w-3" />
                {msg.metadata?.tip_amount}
              </span>
            )}
          </div>

          <p className={cn(
            "text-sm text-gray-300 break-words",
            isTip && "text-amber-200"
          )}>
            {msg.content}
          </p>
        </div>

        {isHost && !isOwnMessage && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button 
                variant="ghost" 
                size="icon" 
                className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <MoreVertical className="h-3 w-3" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem onClick={() => handlePin(msg.id)}>
                <Pin className="h-4 w-4 mr-2" />
                Fixar mensagem
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </motion.div>
    );
  };

  // Pinned messages
  const pinnedMessages = messages.filter(m => m.is_pinned);

  return (
    <div className={cn("flex flex-col h-full bg-surface/50 rounded-xl border border-borderSubtle", className)}>
      {/* Header */}
      <div className="p-3 border-b border-borderSubtle flex items-center justify-between">
        <h3 className="font-semibold text-sm">Chat ao Vivo</h3>
        <span className="text-xs text-gray-500">{messages.length} msgs</span>
      </div>

      {/* Pinned messages */}
      {pinnedMessages.length > 0 && (
        <div className="p-2 bg-primary/5 border-b border-borderSubtle">
          <div className="flex items-center gap-1.5 text-xs text-primary mb-1">
            <Pin className="h-3 w-3" />
            Mensagem Fixada
          </div>
          {pinnedMessages.slice(-1).map(msg => (
            <p key={msg.id} className="text-sm text-gray-300 truncate">
              <span className="font-medium">{msg.sender_name}:</span> {msg.content}
            </p>
          ))}
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {loading ? (
          <div className="flex items-center justify-center h-full text-gray-500 text-sm">
            Carregando chat...
          </div>
        ) : messages.length === 0 ? (
          <div className="flex items-center justify-center h-full text-gray-500 text-sm">
            Nenhuma mensagem ainda. Seja o primeiro!
          </div>
        ) : (
          <>
            {messages.map(renderMessage)}
            <div ref={messagesEndRef} />
          </>
        )}
      </div>

      {/* Tip options */}
      <AnimatePresence>
        {showTipOptions && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="p-3 border-t border-borderSubtle bg-surface"
          >
            <p className="text-xs text-gray-400 mb-2">Escolha o valor do tip:</p>
            <div className="flex flex-wrap gap-2">
              {TIP_AMOUNTS.map(amount => (
                <Button
                  key={amount}
                  variant="outline"
                  size="sm"
                  onClick={() => handleTip(amount)}
                  className="gap-1 border-amber-500/30 text-amber-400 hover:bg-amber-500/10"
                >
                  <Coins className="h-3 w-3" />
                  {amount} JC
                </Button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Input */}
      <form onSubmit={handleSend} className="p-3 border-t border-borderSubtle">
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => setShowTipOptions(!showTipOptions)}
            className={cn(
              "shrink-0",
              showTipOptions && "bg-amber-500/10 border-amber-500/30 text-amber-400"
            )}
          >
            <Coins className="h-4 w-4" />
          </Button>

          <Input
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder={currentUser ? "Digite uma mensagem..." : "Faça login para participar"}
            disabled={!currentUser || sending}
            className="flex-1 bg-background border-borderSubtle"
            maxLength={500}
          />

          <Button
            type="submit"
            size="icon"
            disabled={!newMessage.trim() || sending || !currentUser}
            className="shrink-0 bg-primary hover:bg-primary/90"
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </form>
    </div>
  );
}