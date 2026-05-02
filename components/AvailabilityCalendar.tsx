import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { View, Text, Pressable, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { 
  format, 
  addMonths, 
  subMonths, 
  startOfMonth, 
  endOfMonth, 
  startOfWeek, 
  endOfWeek, 
  eachDayOfInterval, 
  isSameMonth, 
  isSameDay, 
  isBefore, 
  startOfToday 
} from 'date-fns';
import { apiFetch } from '@/lib/api';

interface BookedDay {
  type: 'rental' | 'trial';
  status: string;
  renterName?: string;
}

interface AvailabilityData {
  month: number;
  year: number;
  bookedDates: Record<string, BookedDay>;
  rentals: number;
  trials: number;
}

interface AvailabilityCalendarProps {
  equipmentId: string;
}

export default function AvailabilityCalendar({ equipmentId }: AvailabilityCalendarProps) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [data, setData] = useState<AvailabilityData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const today = startOfToday();

  const fetchAvailability = useCallback(async (date: Date) => {
    try {
      setLoading(true);
      setError(null);
      const month = date.getMonth() + 1;
      const year = date.getFullYear();
      const res = await apiFetch<{ success: boolean; data: AvailabilityData }>(
        `/api/equipment/${equipmentId}/availability?month=${month}&year=${year}`
      );
      if (res.success) {
        setData(res.data);
      } else {
        setError('Failed to load availability');
      }
    } catch (err) {
      setError('Network error');
    } finally {
      setLoading(false);
    }
  }, [equipmentId]);

  useEffect(() => {
    fetchAvailability(currentDate);
  }, [currentDate, fetchAvailability]);

  const handlePrevMonth = () => {
    setCurrentDate(subMonths(currentDate, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(addMonths(currentDate, 1));
  };

  const days = useMemo(() => {
    const start = startOfWeek(startOfMonth(currentDate));
    const end = endOfWeek(endOfMonth(currentDate));
    return eachDayOfInterval({ start, end });
  }, [currentDate]);

  const renderHeader = () => (
    <View className="flex-row items-center justify-between mb-6">
      <View>
        <Text className="text-2xl font-black text-stone-900">{format(currentDate, 'MMMM')}</Text>
        <Text className="text-xs font-bold text-stone-400 uppercase tracking-widest">{format(currentDate, 'yyyy')}</Text>
      </View>
      <View className="flex-row gap-2">
        <Pressable 
          onPress={handlePrevMonth}
          className="w-10 h-10 rounded-full bg-stone-100 items-center justify-center active:bg-stone-200"
        >
          <Ionicons name="chevron-back" size={20} color="#44403c" />
        </Pressable>
        <Pressable 
          onPress={handleNextMonth}
          className="w-10 h-10 rounded-full bg-stone-100 items-center justify-center active:bg-stone-200"
        >
          <Ionicons name="chevron-forward" size={20} color="#44403c" />
        </Pressable>
      </View>
    </View>
  );

  const renderDaysOfWeek = () => {
    const daysOfWeek = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
    return (
      <View className="flex-row mb-2">
        {daysOfWeek.map((day, i) => (
          <View key={i} className="flex-1 items-center">
            <Text className="text-[10px] font-black text-stone-400 uppercase">{day}</Text>
          </View>
        ))}
      </View>
    );
  };

  const getDayStyle = (day: Date) => {
    if (!isSameMonth(day, currentDate)) return 'opacity-20';
    if (isBefore(day, today)) return 'opacity-40';
    return '';
  };

  const getBookingColor = (day: Date) => {
    if (!data) return null;
    const key = format(day, 'yyyy-MM-dd');
    const booking = data.bookedDates[key];
    if (!booking) return null;

    if (booking.type === 'trial') {
      return booking.status === 'PENDING_OWNER' ? 'bg-amber-100 border-amber-200' : 'bg-indigo-100 border-indigo-200';
    }
    
    switch (booking.status) {
      case 'PENDING': return 'bg-amber-100 border-amber-200';
      case 'ACTIVE':
      case 'EXTENDED': return 'bg-rose-100 border-rose-200';
      case 'RETURN_REQUESTED':
      case 'RETURN_ACKNOWLEDGED':
      case 'RETURN_HANDOFF_COMPLETE': return 'bg-sky-100 border-sky-200';
      default: return 'bg-stone-100 border-stone-200';
    }
  };

  const getTextColor = (day: Date) => {
    const key = format(day, 'yyyy-MM-dd');
    const booking = data?.bookedDates[key];
    if (!booking) return 'text-stone-900';
    
    if (booking.type === 'trial') return 'text-indigo-900';
    if (booking.status === 'ACTIVE' || booking.status === 'EXTENDED') return 'text-rose-900';
    if (booking.status === 'PENDING') return 'text-amber-900';
    return 'text-stone-900';
  };

  return (
    <View className="rounded-[40px] border border-stone-200 bg-white p-6 shadow-sm">
      <View className="flex-row items-center gap-3 mb-6">
        <View className="w-10 h-10 rounded-2xl bg-teal-800 items-center justify-center">
          <Ionicons name="calendar" size={20} color="white" />
        </View>
        <View>
          <Text className="text-lg font-black text-stone-900">Availability</Text>
          <Text className="text-[10px] font-bold text-stone-400 uppercase tracking-widest">Real-time schedule</Text>
        </View>
      </View>

      {renderHeader()}
      {renderDaysOfWeek()}

      <View className="flex-row flex-wrap">
        {days.map((day, i) => {
          const bookingStyle = getBookingColor(day);
          const isToday = isSameDay(day, today);
          
          return (
            <View 
              key={i} 
              className={`w-[14.28%] aspect-square items-center justify-center p-1 ${getDayStyle(day)}`}
            >
              <View 
                className={`w-full h-full rounded-xl items-center justify-center border ${bookingStyle || 'border-transparent'} ${isToday ? 'border-teal-500' : ''}`}
              >
                <Text className={`text-sm font-bold ${getTextColor(day)} ${isToday ? 'text-teal-700' : ''}`}>
                  {format(day, 'd')}
                </Text>
                {isToday && (
                  <View className="absolute bottom-1 w-1 h-1 rounded-full bg-teal-500" />
                )}
              </View>
            </View>
          );
        })}
      </View>

      {loading && (
        <View className="absolute inset-0 bg-white/60 items-center justify-center rounded-[40px]">
          <ActivityIndicator color="#0d9488" />
        </View>
      )}

      <View className="mt-8 pt-6 border-t border-stone-100">
        <Text className="text-[10px] font-black text-stone-400 uppercase tracking-widest mb-4">Legend</Text>
        <View className="flex-row flex-wrap gap-3">
          <LegendItem color="bg-rose-100" label="Rented" />
          <LegendItem color="bg-indigo-100" label="Trial" />
          <LegendItem color="bg-amber-100" label="Pending" />
          <LegendItem color="bg-white border-stone-200" label="Available" />
        </View>
      </View>
    </View>
  );
}

function LegendItem({ color, label }: { color: string; label: string }) {
  return (
    <View className="flex-row items-center gap-2">
      <View className={`w-3 h-3 rounded-md border border-black/5 ${color}`} />
      <Text className="text-[11px] font-bold text-stone-600">{label}</Text>
    </View>
  );
}
