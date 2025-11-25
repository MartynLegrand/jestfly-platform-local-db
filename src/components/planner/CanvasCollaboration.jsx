import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from "framer-motion";
import { 
  Users, MessageSquare, Send, X, Circle, ChevronDown, ChevronUp
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { base44 } from "@/api/base44Client";

// Simulated collaboration - in production, this would use WebSockets
const COLORS = [
  '#4F46E5', '#EC4899', '#10B981', '#F59E0B', '#8B5CF6', 
  '#06B6D4', '#EF4444', '#84CC16'
];

// Cursor component for other users
export function CollaboratorCursor({ user, position, scale }) {
  const color = COLORS[user.id?.charCodeAt(0) % COLORS.length] || COLORS[0];
  
  return (
    <motion.div
      className="absolute pointer-events-none z-50"
      style={{
        left: position.x * scale,
        top: position.y * scale,
      }}
      initial={{ opacity: 0, scale: 0 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0 }}
      transition={{ duration: 0.15 }}
    >
      {/* Cursor */}
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
        <path
          d="M5 3L19 12L12 13L9 20L5 3Z"
          fill={color}
          stroke="white"
          strokeWidth="1.5"
        />
      </svg>
      
      {/* Name label */}
      <div
        className="absolute left-5 top-4 px-2 py-0.5 rounded-full text-[10px] font-medium text-white whitespace-nowrap shadow-lg"
        style={{ backgroundColor: color }}
      >
        {user.name || user.email?.split('@')[0]}
      </div>
    </motion.div>
  );
}

// Activity notification
export function ActivityNotification({ activity, onDismiss }) {
  const color = COLORS[activity.user?.id?.charCodeAt(0) % COLORS.length] || COLORS[0];
  
  useEffect(() => {
    const timer = setTimeout(onDismiss, 3000);
    return () => clearTimeout(timer);
  }, [onDismiss]);

  return (
    <motion.div
      initial={{ opacity: 0, x: 100 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 100 }}
      className="flex items-center gap-2 px-3 py-2 rounded-lg bg-gray-900/95 border border-gray-700 shadow-xl"
    >
      <div
        className="w-2 h-2 rounded-full"
        style={{ backgroundColor: color }}
      />
      <span className="text-xs text-gray-300">
        <span className="font-medium" style={{ color }}>{activity.user?.name}</span>
        {' '}{activity.action}
      </span>
    </motion.div>
  );
}

// Collaborators panel
export function CollaboratorsPanel({ collaborators, currentUser }) {
  return (
    <div className="flex items-center gap-1">
      {collaborators.slice(0, 5).map((user, idx) => {
        const color = COLORS[user.id?.charCodeAt(0) % COLORS.length] || COLORS[0];
        const isCurrentUser = user.id === currentUser?.id;
        
        return (
          <div
            key={user.id || idx}
            className={cn(
              "relative w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white border-2 border-gray-900",
              isCurrentUser && "ring-2 ring-primary ring-offset-2 ring-offset-gray-900"
            )}
            style={{ backgroundColor: color, marginLeft: idx > 0 ? -8 : 0 }}
            title={user.name || user.email}
          >
            {(user.name || user.email || 'U')[0].toUpperCase()}
            <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-emerald-500 rounded-full border-2 border-gray-900" />
          </div>
        );
      })}
      
      {collaborators.length > 5 && (
        <div className="w-8 h-8 rounded-full bg-gray-700 flex items-center justify-center text-xs text-gray-300 border-2 border-gray-900" style={{ marginLeft: -8 }}>
          +{collaborators.length - 5}
        </div>
      )}
    </div>
  );
}

// Chat component
export function CollaborationChat({ flowId, currentUser }) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [unreadCount, setUnreadCount] = useState(0);
  const messagesEndRef = useRef(null);

  // Simulated initial messages
  useEffect(() => {
    setMessages([
      { id: 1, user: { name: 'Sistema', color: '#6b7280' }, text: 'Chat de colaboração iniciado', timestamp: new Date() }
    ]);
  }, [flowId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = () => {
    if (!newMessage.trim()) return;
    
    const msg = {
      id: Date.now(),
      user: currentUser || { name: 'Você', color: '#4F46E5' },
      text: newMessage,
      timestamp: new Date()
    };
    
    setMessages(prev => [...prev, msg]);
    setNewMessage('');
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="absolute bottom-4 left-4 z-30">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="mb-2 w-80 bg-gray-900/95 backdrop-blur-xl rounded-2xl border border-gray-700 shadow-2xl overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-800">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-primary" />
                <span className="font-semibold text-white text-sm">Chat</span>
              </div>
              <button onClick={() => setIsOpen(false)} className="p-1 hover:bg-gray-800 rounded-lg">
                <ChevronDown className="w-4 h-4 text-gray-400" />
              </button>
            </div>

            {/* Messages */}
            <div className="h-64 overflow-y-auto p-3 space-y-3">
              {messages.map((msg) => {
                const isMe = msg.user?.name === 'Você' || msg.user?.id === currentUser?.id;
                const color = msg.user?.color || COLORS[msg.user?.id?.charCodeAt(0) % COLORS.length] || COLORS[0];
                
                return (
                  <div key={msg.id} className={cn("flex", isMe && "justify-end")}>
                    <div className={cn(
                      "max-w-[85%] rounded-2xl px-3 py-2",
                      isMe 
                        ? "bg-primary text-white rounded-br-sm" 
                        : "bg-gray-800 text-gray-200 rounded-bl-sm"
                    )}>
                      {!isMe && (
                        <p className="text-[10px] font-medium mb-0.5" style={{ color }}>
                          {msg.user?.name}
                        </p>
                      )}
                      <p className="text-sm">{msg.text}</p>
                      <p className="text-[9px] opacity-60 mt-1">
                        {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div className="p-3 border-t border-gray-800">
              <div className="flex items-center gap-2">
                <Input
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="Digite uma mensagem..."
                  className="flex-1 bg-gray-800 border-gray-700 text-white text-sm"
                />
                <Button size="sm" onClick={sendMessage} disabled={!newMessage.trim()}>
                  <Send className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Toggle button */}
      <button
        onClick={() => { setIsOpen(!isOpen); setUnreadCount(0); }}
        className={cn(
          "flex items-center gap-2 px-4 py-2.5 rounded-xl transition-all",
          "bg-gray-900/95 backdrop-blur-xl border border-gray-700 shadow-xl",
          "hover:border-primary hover:bg-gray-800",
          isOpen && "bg-primary/20 border-primary"
        )}
      >
        <MessageSquare className={cn("w-5 h-5", isOpen ? "text-primary" : "text-gray-400")} />
        <span className="text-sm font-medium text-white">Chat</span>
        {unreadCount > 0 && (
          <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-red-500 text-white">
            {unreadCount}
          </span>
        )}
      </button>
    </div>
  );
}

// Hook to track mouse position for cursor sharing
export function useCollaboratorCursors(canvasRef, scale, offset) {
  const [cursors, setCursors] = useState({});
  const lastPositionRef = useRef({ x: 0, y: 0 });
  const throttleRef = useRef(null);

  useEffect(() => {
    const handleMouseMove = (e) => {
      if (!canvasRef?.current) return;
      
      const rect = canvasRef.current.getBoundingClientRect();
      const x = (e.clientX - rect.left - offset.x) / scale;
      const y = (e.clientY - rect.top - offset.y) / scale;
      
      // Throttle updates
      if (throttleRef.current) return;
      throttleRef.current = setTimeout(() => {
        throttleRef.current = null;
        lastPositionRef.current = { x, y };
        // In production: send position via WebSocket
      }, 50);
    };

    const canvas = canvasRef?.current;
    if (canvas) {
      canvas.addEventListener('mousemove', handleMouseMove);
      return () => canvas.removeEventListener('mousemove', handleMouseMove);
    }
  }, [canvasRef, scale, offset]);

  return cursors;
}

export default {
  CollaboratorCursor,
  ActivityNotification,
  CollaboratorsPanel,
  CollaborationChat,
  useCollaboratorCursors
};