import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { apiFetch, imageUrl } from '@/lib/api';
import { formatDate, formatMoney, formatStatus } from '@/lib/format';

type SellerRentalRow = {
  id: string;
  status: string;
  startDate: string;
  endDate: string;
  totalCost: number;
  equipment: {
    id: string;
    title: string;
    images: string[];
    pricePerDay: number;
  };
  renter: {
    firstName: string;
    lastName: string;
    email: string;
  };
};

const STATUS_FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'PENDING', label: 'Pending' },
  { key: 'ACTIVE', label: 'Active' },
  { key: 'RETURN_REQUESTED', label: 'Return Req.' },
  { key: 'COMPLETED', label: 'Completed' },
];

const STATUS_COLORS: Record<string, string> = {
  PENDING: '#d97706',
  ACTIVE: '#0f766e',
  EXTENDED: '#0369a1',
  RETURN_REQUESTED: '#7e22ce',
  RETURN_ACKNOWLEDGED: '#7e22ce',
  COMPLETED: '#059669',
  CANCELLED: '#e11d48',
  DISPUTED: '#dc2626',
};

export default function SellerRentalsScreen() {
  const [rows, setRows] = useState<SellerRentalRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState('all');

  const load = useCallback(async (mode: 'load' | 'refresh' = 'load') => {
    try {
      if (mode === 'load') setLoading(true);
      if (mode === 'refresh') setRefreshing(true);
      const res = await apiFetch<{ data: { rentals: SellerRentalRow[] } }>('/api/seller/rentals?status=all&limit=50');
      setRows(res.data.rentals ?? []);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load seller rentals');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = activeFilter === 'all' ? rows : rows.filter(r => r.status === activeFilter);

  return (
    <SafeAreaView className="flex-1 bg-stone-50">
      {/* Header */}
      <View className="px-6 pt-8 pb-4 flex-row items-center justify-between">
        <View>
          <Text className="text-4xl font-black text-stone-900 tracking-tighter">Rentals</Text>
          <Text className="mt-1 text-sm font-semibold text-teal-700">Booking requests & active rentals</Text>
        </View>
        <View className="w-12 h-12 bg-teal-50 rounded-2xl items-center justify-center">
          <Ionicons name="calendar" size={22} color="#0f766e" />
        </View>
      </View>

      {/* Status Filter Tabs */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 20, gap: 8, paddingBottom: 8 }}
      >
        {STATUS_FILTERS.map(f => (
          <Pressable
            key={f.key}
            onPress={() => setActiveFilter(f.key)}
            className={`px-4 py-2 rounded-full border ${
              activeFilter === f.key
                ? 'bg-teal-700 border-teal-700'
                : 'bg-white border-stone-200'
            }`}
          >
            <Text className={`text-sm font-semibold ${
              activeFilter === f.key ? 'text-white' : 'text-stone-600'
            }`}>
              {f.label}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      {error ? (
        <View className="mx-5 mb-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-4">
          <Text className="font-semibold text-rose-900">{error}</Text>
        </View>
      ) : null}

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40, gap: 14 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void load('refresh')} />}
        ListEmptyComponent={
          loading ? (
            <View className="py-20 items-center justify-center">
              <ActivityIndicator size="large" color="#0f766e" />
            </View>
          ) : (
            <View className="rounded-[32px] border border-stone-100 bg-white px-8 py-14 items-center">
              <View className="w-16 h-16 bg-stone-50 rounded-full items-center justify-center mb-6">
                <Ionicons name="calendar-outline" size={32} color="#d6d3d1" />
              </View>
              <Text className="text-lg font-bold text-stone-900 text-center">No rentals found</Text>
              <Text className="mt-2 text-sm text-stone-500 text-center">
                {activeFilter !== 'all' ? 'Try selecting a different filter.' : 'Booking requests will appear here once buyers reserve your equipment.'}
              </Text>
            </View>
          )
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() => router.push({ pathname: '/seller/rentals/[id]', params: { id: item.id } } as never)}
            className="overflow-hidden rounded-[28px] border border-stone-100 bg-white shadow-sm active:bg-stone-50"
          >
            <Image source={{ uri: imageUrl(item.equipment.images?.[0]) }} style={{ width: '100%', height: 180 }} contentFit="cover" />
            <View className="p-5">
              <View className="flex-row items-start justify-between gap-3">
                <View className="flex-1">
                  <Text className="text-lg font-bold text-stone-900" numberOfLines={1}>{item.equipment.title}</Text>
                  <Text className="mt-1 text-sm text-stone-500">{item.renter.firstName} {item.renter.lastName}</Text>
                </View>
                <View style={{ backgroundColor: `${STATUS_COLORS[item.status] ?? '#78716c'}18` }} className="rounded-full px-3 py-1">
                  <Text style={{ color: STATUS_COLORS[item.status] ?? '#78716c' }} className="text-xs font-bold">
                    {formatStatus(item.status)}
                  </Text>
                </View>
              </View>
              <View className="mt-4 pt-4 border-t border-stone-50 flex-row items-center justify-between">
                <View className="flex-row items-center gap-1">
                  <Ionicons name="calendar-outline" size={13} color="#a8a29e" />
                  <Text className="text-xs text-stone-500">{formatDate(item.startDate)} – {formatDate(item.endDate)}</Text>
                </View>
                <Text className="text-base font-black text-stone-900">{formatMoney(item.totalCost)}</Text>
              </View>
            </View>
          </Pressable>
        )}
      />
    </SafeAreaView>
  );
}
