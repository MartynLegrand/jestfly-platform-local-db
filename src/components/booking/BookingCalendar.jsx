import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ChevronLeft, ChevronRight, Clock, Check, X, Lock,
  Calendar as CalendarIcon
} from 'lucide-react';
import { 
  format, startOfMonth, endOfMonth, startOfWeek, endOfWeek,
  addDays, addMonths, subMonths, isSameDay, isSameMonth,
  isToday, isBefore, parseISO
} from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cn } from '@/lib/utils';

import GlassCard from '@/components/ui/GlassCard';
import JButton from '@/components/ui/JButton';
import JBadge from '@/components/ui/JBadge';

const SLOT_STATUS_COLORS = {
  available: 'bg-green-500/20 text-green-400 border-green-500/30 hover:bg-green-500/30',
  booked: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  blocked: 'bg-red-500/20 text-red-400 border-red-500/30',
  past: 'bg-gray-500/20 text-gray-500 border-gray-500/30',
};

const SLOT_TYPE_LABELS = {
  consultation: 'Consultoria',
  performance: 'Performance',
  collaboration: 'Colaboração',
  interview: 'Entrevista',
  custom: 'Outro',
};

export default function BookingCalendar({
  slots = [],
  bookings = [],
  onSlotSelect,
  onDateSelect,
  selectedDate,
  isArtistView = false,
  onBlockSlot,
  onUnblockSlot,
  className,
}) {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [viewMode, setViewMode] = useState('month'); // month, week, day

  // Group slots by date
  const slotsByDate = useMemo(() => {
    const grouped = {};
    slots.forEach(slot => {
      if (!grouped[slot.date]) grouped[slot.date] = [];
      grouped[slot.date].push(slot);
    });
    return grouped;
  }, [slots]);

  // Calendar days
  const calendarDays = useMemo(() => {
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(currentMonth);
    const startDate = startOfWeek(monthStart, { weekStartsOn: 0 });
    const endDate = endOfWeek(monthEnd, { weekStartsOn: 0 });

    const days = [];
    let day = startDate;

    while (day <= endDate) {
      days.push(day);
      day = addDays(day, 1);
    }

    return days;
  }, [currentMonth]);

  // Selected date slots
  const selectedDateSlots = useMemo(() => {
    if (!selectedDate) return [];
    const dateStr = format(selectedDate, 'yyyy-MM-dd');
    return slotsByDate[dateStr] || [];
  }, [selectedDate, slotsByDate]);

  const getDayStatus = (date) => {
    const dateStr = format(date, 'yyyy-MM-dd');
    const daySlots = slotsByDate[dateStr] || [];
    
    if (daySlots.length === 0) return null;

    const hasAvailable = daySlots.some(s => s.status === 'available');
    const hasBooked = daySlots.some(s => s.status === 'booked');
    const allBlocked = daySlots.every(s => s.status === 'blocked');

    if (allBlocked) return 'blocked';
    if (hasAvailable) return 'available';
    if (hasBooked) return 'booked';
    return 'full';
  };

  const handlePrevMonth = () => setCurrentMonth(subMonths(currentMonth, 1));
  const handleNextMonth = () => setCurrentMonth(addMonths(currentMonth, 1));

  return (
    <div className={cn("space-y-4", className)}>
      {/* Calendar Header */}
      <GlassCard>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <JButton variant="ghost" size="icon" onClick={handlePrevMonth}>
              <ChevronLeft className="h-5 w-5" />
            </JButton>
            <h3 className="text-lg font-semibold text-white min-w-[180px] text-center">
              {format(currentMonth, 'MMMM yyyy', { locale: ptBR })}
            </h3>
            <JButton variant="ghost" size="icon" onClick={handleNextMonth}>
              <ChevronRight className="h-5 w-5" />
            </JButton>
          </div>

          <JButton 
            variant="ghost" 
            size="sm"
            onClick={() => setCurrentMonth(new Date())}
          >
            Hoje
          </JButton>
        </div>

        {/* Week days header */}
        <div className="grid grid-cols-7 gap-1 mb-2">
          {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map(day => (
            <div key={day} className="text-center text-xs text-gray-500 py-2">
              {day}
            </div>
          ))}
        </div>

        {/* Calendar Grid */}
        <div className="grid grid-cols-7 gap-1">
          {calendarDays.map((day, idx) => {
            const dayStatus = getDayStatus(day);
            const isSelected = selectedDate && isSameDay(day, selectedDate);
            const isCurrentMonth = isSameMonth(day, currentMonth);
            const isPast = isBefore(day, new Date()) && !isToday(day);

            return (
              <motion.button
                key={idx}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => onDateSelect?.(day)}
                disabled={isPast}
                className={cn(
                  "aspect-square p-1 rounded-lg flex flex-col items-center justify-center relative transition-all",
                  isCurrentMonth ? "text-white" : "text-gray-600",
                  isToday(day) && "ring-2 ring-purple-500",
                  isSelected && "bg-purple-500 text-white",
                  !isSelected && !isPast && "hover:bg-white/10",
                  isPast && "opacity-50 cursor-not-allowed"
                )}
              >
                <span className={cn(
                  "text-sm font-medium",
                  isSelected && "text-white"
                )}>
                  {format(day, 'd')}
                </span>

                {/* Status indicator */}
                {dayStatus && !isPast && (
                  <div className={cn(
                    "absolute bottom-1 w-1.5 h-1.5 rounded-full",
                    dayStatus === 'available' && "bg-green-400",
                    dayStatus === 'booked' && "bg-blue-400",
                    dayStatus === 'blocked' && "bg-red-400",
                    dayStatus === 'full' && "bg-amber-400"
                  )} />
                )}
              </motion.button>
            );
          })}
        </div>

        {/* Legend */}
        <div className="flex items-center gap-4 mt-4 text-xs text-gray-500">
          <div className="flex items-center gap-1">
            <div className="w-2 h-2 rounded-full bg-green-400" />
            Disponível
          </div>
          <div className="flex items-center gap-1">
            <div className="w-2 h-2 rounded-full bg-blue-400" />
            Reservado
          </div>
          <div className="flex items-center gap-1">
            <div className="w-2 h-2 rounded-full bg-red-400" />
            Bloqueado
          </div>
        </div>
      </GlassCard>

      {/* Selected Date Slots */}
      <AnimatePresence mode="wait">
        {selectedDate && (
          <motion.div
            key={format(selectedDate, 'yyyy-MM-dd')}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
          >
            <GlassCard>
              <div className="flex items-center justify-between mb-4">
                <h4 className="font-semibold text-white flex items-center gap-2">
                  <CalendarIcon className="h-4 w-4 text-purple-400" />
                  {format(selectedDate, "EEEE, d 'de' MMMM", { locale: ptBR })}
                </h4>
                <JBadge>{selectedDateSlots.length} horários</JBadge>
              </div>

              {selectedDateSlots.length === 0 ? (
                <p className="text-sm text-gray-500 text-center py-8">
                  Nenhum horário disponível nesta data
                </p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                  {selectedDateSlots.map(slot => (
                    <motion.button
                      key={slot.id}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => slot.status === 'available' && onSlotSelect?.(slot)}
                      disabled={slot.status !== 'available' && !isArtistView}
                      className={cn(
                        "p-3 rounded-xl border transition-all text-left",
                        SLOT_STATUS_COLORS[slot.status],
                        slot.status !== 'available' && !isArtistView && "cursor-not-allowed opacity-60"
                      )}
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <Clock className="h-3 w-3" />
                        <span className="text-sm font-medium">
                          {slot.start_time}
                        </span>
                      </div>
                      <p className="text-xs opacity-70">
                        {slot.duration_minutes} min
                      </p>
                      {slot.price > 0 && (
                        <p className="text-xs font-medium mt-1">
                          {slot.price} JC
                        </p>
                      )}

                      {/* Artist actions */}
                      {isArtistView && (
                        <div className="flex gap-1 mt-2">
                          {slot.status === 'available' && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                onBlockSlot?.(slot);
                              }}
                              className="p-1 rounded bg-red-500/30 hover:bg-red-500/50"
                            >
                              <Lock className="h-3 w-3" />
                            </button>
                          )}
                          {slot.status === 'blocked' && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                onUnblockSlot?.(slot);
                              }}
                              className="p-1 rounded bg-green-500/30 hover:bg-green-500/50"
                            >
                              <Check className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      )}
                    </motion.button>
                  ))}
                </div>
              )}
            </GlassCard>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}