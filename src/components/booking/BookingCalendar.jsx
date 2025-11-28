import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ChevronLeft, ChevronRight, Clock, Calendar as CalendarIcon,
  Check, X, Loader2
} from 'lucide-react';
import { 
  format, startOfMonth, endOfMonth, eachDayOfInterval, 
  isSameMonth, isSameDay, isToday, isBefore, addMonths, subMonths 
} from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import JButton from '@/components/ui/JButton';
import GlassCard from '@/components/ui/GlassCard';
import JBadge from '@/components/ui/JBadge';

export default function BookingCalendar({
  slots = [],
  selectedDate,
  onDateSelect,
  selectedSlot,
  onSlotSelect,
  isLoading,
  minDate = new Date(),
}) {
  const [currentMonth, setCurrentMonth] = useState(new Date());

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const days = eachDayOfInterval({ start: monthStart, end: monthEnd });

  // Agrupar slots por data
  const slotsByDate = slots.reduce((acc, slot) => {
    if (!acc[slot.date]) acc[slot.date] = [];
    acc[slot.date].push(slot);
    return acc;
  }, {});

  // Slots do dia selecionado
  const selectedDateStr = selectedDate ? format(selectedDate, 'yyyy-MM-dd') : null;
  const daySlots = selectedDateStr ? (slotsByDate[selectedDateStr] || []) : [];

  const prevMonth = () => setCurrentMonth(subMonths(currentMonth, 1));
  const nextMonth = () => setCurrentMonth(addMonths(currentMonth, 1));

  const getDayStatus = (day) => {
    const dateStr = format(day, 'yyyy-MM-dd');
    const daySlots = slotsByDate[dateStr] || [];
    const availableSlots = daySlots.filter(s => s.status === 'available');

    if (isBefore(day, new Date()) && !isToday(day)) return 'past';
    if (availableSlots.length === 0) return 'unavailable';
    if (availableSlots.length <= 2) return 'limited';
    return 'available';
  };

  return (
    <div className="space-y-6">
      {/* Calendar */}
      <GlassCard>
        {/* Month Navigation */}
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={prevMonth}
            className="p-2 rounded-lg hover:bg-white/5 transition-colors"
          >
            <ChevronLeft className="h-5 w-5 text-gray-400" />
          </button>
          <h3 className="text-lg font-semibold text-white">
            {format(currentMonth, 'MMMM yyyy', { locale: ptBR })}
          </h3>
          <button
            onClick={nextMonth}
            className="p-2 rounded-lg hover:bg-white/5 transition-colors"
          >
            <ChevronRight className="h-5 w-5 text-gray-400" />
          </button>
        </div>

        {/* Weekday Headers */}
        <div className="grid grid-cols-7 gap-1 mb-2">
          {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map(day => (
            <div key={day} className="text-center text-xs text-gray-500 py-2">
              {day}
            </div>
          ))}
        </div>

        {/* Days Grid */}
        <div className="grid grid-cols-7 gap-1">
          {/* Empty cells for days before month start */}
          {[...Array(monthStart.getDay())].map((_, i) => (
            <div key={`empty-${i}`} className="aspect-square" />
          ))}

          {days.map(day => {
            const status = getDayStatus(day);
            const isSelected = selectedDate && isSameDay(day, selectedDate);
            const dateStr = format(day, 'yyyy-MM-dd');
            const slotsCount = (slotsByDate[dateStr] || []).filter(s => s.status === 'available').length;

            return (
              <motion.button
                key={day.toISOString()}
                whileHover={{ scale: status !== 'past' ? 1.05 : 1 }}
                whileTap={{ scale: status !== 'past' ? 0.95 : 1 }}
                onClick={() => status !== 'past' && status !== 'unavailable' && onDateSelect(day)}
                disabled={status === 'past' || status === 'unavailable'}
                className={cn(
                  "aspect-square rounded-lg flex flex-col items-center justify-center relative transition-all",
                  isSelected && "ring-2 ring-purple-500 bg-purple-500/20",
                  isToday(day) && !isSelected && "ring-1 ring-white/20",
                  status === 'past' && "opacity-30 cursor-not-allowed",
                  status === 'unavailable' && "opacity-50 cursor-not-allowed",
                  status === 'available' && !isSelected && "hover:bg-white/5 cursor-pointer",
                  status === 'limited' && !isSelected && "hover:bg-amber-500/10 cursor-pointer",
                )}
              >
                <span className={cn(
                  "text-sm font-medium",
                  isSelected ? "text-white" : 
                  isToday(day) ? "text-purple-400" : 
                  "text-gray-300"
                )}>
                  {format(day, 'd')}
                </span>

                {/* Slot indicator */}
                {slotsCount > 0 && status !== 'past' && (
                  <div className={cn(
                    "absolute bottom-1 w-1.5 h-1.5 rounded-full",
                    status === 'limited' ? "bg-amber-400" : "bg-emerald-400"
                  )} />
                )}
              </motion.button>
            );
          })}
        </div>

        {/* Legend */}
        <div className="flex items-center justify-center gap-4 mt-4 pt-4 border-t border-white/5">
          <div className="flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-full bg-emerald-400" />
            <span className="text-xs text-gray-500">Disponível</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-full bg-amber-400" />
            <span className="text-xs text-gray-500">Poucos horários</span>
          </div>
        </div>
      </GlassCard>

      {/* Time Slots */}
      <AnimatePresence mode="wait">
        {selectedDate && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
          >
            <GlassCard>
              <div className="flex items-center gap-2 mb-4">
                <CalendarIcon className="h-5 w-5 text-purple-400" />
                <h4 className="font-semibold text-white">
                  {format(selectedDate, "EEEE, d 'de' MMMM", { locale: ptBR })}
                </h4>
              </div>

              {isLoading ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-6 w-6 text-purple-400 animate-spin" />
                </div>
              ) : daySlots.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  Nenhum horário disponível nesta data
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {daySlots
                    .filter(slot => slot.status === 'available')
                    .sort((a, b) => a.start_time.localeCompare(b.start_time))
                    .map(slot => {
                      const isSlotSelected = selectedSlot?.id === slot.id;

                      return (
                        <motion.button
                          key={slot.id}
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => onSlotSelect(slot)}
                          className={cn(
                            "p-3 rounded-lg border transition-all text-left",
                            isSlotSelected 
                              ? "bg-purple-500/20 border-purple-500" 
                              : "bg-white/5 border-white/10 hover:border-white/20"
                          )}
                        >
                          <div className="flex items-center gap-2">
                            <Clock className={cn(
                              "h-4 w-4",
                              isSlotSelected ? "text-purple-400" : "text-gray-500"
                            )} />
                            <span className={cn(
                              "font-medium",
                              isSlotSelected ? "text-white" : "text-gray-300"
                            )}>
                              {slot.start_time}
                            </span>
                          </div>
                          <div className="flex items-center justify-between mt-1">
                            <span className="text-xs text-gray-500">
                              {slot.duration_minutes}min
                            </span>
                            {slot.price > 0 && (
                              <span className="text-xs text-purple-400 font-medium">
                                {slot.price} JC
                              </span>
                            )}
                          </div>
                          {isSlotSelected && (
                            <div className="absolute top-2 right-2">
                              <Check className="h-4 w-4 text-purple-400" />
                            </div>
                          )}
                        </motion.button>
                      );
                    })}
                </div>
              )}
            </GlassCard>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}