import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useFocusEffect } from 'expo-router';

import { Ionicons } from '@expo/vector-icons';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/store/useAuth';
import { EquipmentCard, EquipmentRow } from '@/components/ui/EquipmentCard';
import { formatMoney, formatStatus } from '@/lib/format';

type SellerStats = {
  totalEquipment: number;
  activeListings: number;
  totalRentals: number;
  totalEarnings: number;
  pendingRequests: number;
  activeRentals: number;
  monthlyRevenue: number;
  averageRating: number;
};

const QUICK_LINKS = [
  { label: 'Equipment', subtitle: 'Listings & stock', route: '/seller/equipment', icon: 'cube-outline', color: '#0f766e' },
  { label: 'Rentals', subtitle: 'Active bookings', route: '/seller/rentals', icon: 'calendar-outline', color: '#0369a1' },
  { label: 'Sales', subtitle: 'Direct purchases', route: '/seller/sales', icon: 'cart-outline', color: '#7e22ce' },
  { label: 'Earnings', subtitle: 'Revenue & payouts', route: '/seller/earnings', icon: 'cash-outline', color: '#059669' },
  { label: 'Returns', subtitle: 'Review handoffs', route: '/seller/returns', icon: 'refresh-circle-outline', color: '#d97706' },
  { label: 'Disputes', subtitle: 'Negotiations', route: '/disputes', icon: 'alert-circle-outline', color: '#e11d48' },
  { label: 'Reviews', subtitle: 'Feedback history', route: '/reviews', icon: 'star-outline', color: '#4f46e5' },
] as const;

export default function GarageScreen() {
  const { user } = useAuth();
  const [equipment, setEquipment] = useState<EquipmentRow[]>([]);
  const [stats, setStats] = useState<SellerStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (mode: 'load' | 'refresh' = 'load') => {
    try {
      if (mode === 'load') setLoading(true);
      if (mode === 'refresh') setRefreshing(true);
      setError(null);

      const [equipmentRes, statsRes] = await Promise.all([
        apiFetch<{ data: { equipment: EquipmentRow[] } }>('/api/seller/equipment?limit=4'),
        apiFetch<{ data: SellerStats }>('/api/seller/stats'),
      ]);

      setEquipment(equipmentRes.data.equipment ?? []);
      setStats(statsRes.data ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load your garage listings');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load])
  );

  if (user?.role !== 'SELLER') {
    return (
      <SafeAreaView className="flex-1 bg-stone-100 px-5 py-6">
        <View className="rounded-3xl border border-stone-200 bg-white px-5 py-10">
          <Text className="text-center text-lg font-semibold text-stone-900">Seller access only</Text>
          <Text className="mt-2 text-center text-sm text-stone-600">
            This workspace is reserved for sellers. Buyers can continue using the marketplace, rentals, trials, and payments tabs.
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-stone-100">
      <View className="px-5 pb-4 pt-3 flex-row justify-between items-start">
        <View className="flex-1">
          <Text className="text-3xl font-bold text-stone-900">Workspace</Text>
          <Text className="mt-2 text-sm text-stone-600">Track listings, requests, returns, and revenue.</Text>
        </View>
        <Pressable 
          onPress={() => router.push('/seller/equipment/new' as never)}
          className="bg-teal-700 px-4 py-3 rounded-2xl flex-row items-center gap-2 shadow-sm"
        >
          <Ionicons name="add" size={20} color="white" />
          <Text className="text-white font-bold">List Item</Text>
        </Pressable>
      </View>

      {error ? (
        <View className="mx-5 mb-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-4">
          <Text className="font-semibold text-rose-900">{error}</Text>
        </View>
      ) : null}

      <FlatList
        data={equipment}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 24, gap: 14 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void load('refresh')} />}
        ListHeaderComponent={
          <View className="gap-4 pb-4">
            {stats ? (
              <View className="rounded-3xl bg-teal-950 px-5 py-5">
                <Text className="text-sm font-semibold uppercase tracking-[2px] text-teal-200">Seller snapshot</Text>
                <Text className="mt-3 text-3xl font-bold text-white">{formatMoney(stats.totalEarnings)}</Text>
                <Text className="mt-1 text-sm text-teal-100">Total earnings across rentals and sales</Text>
                <View className="mt-5 flex-row flex-wrap gap-3">
                  <View className="min-w-[46%] flex-1 rounded-2xl bg-white/10 px-4 py-3">
                    <Text className="text-xs uppercase tracking-wide text-teal-100">Active listings</Text>
                    <Text className="mt-1 text-xl font-bold text-white">{stats.activeListings}</Text>
                  </View>
                  <View className="min-w-[46%] flex-1 rounded-2xl bg-white/10 px-4 py-3">
                    <Text className="text-xs uppercase tracking-wide text-teal-100">Pending requests</Text>
                    <Text className="mt-1 text-xl font-bold text-white">{stats.pendingRequests}</Text>
                  </View>
                  <View className="min-w-[46%] flex-1 rounded-2xl bg-white/10 px-4 py-3">
                    <Text className="text-xs uppercase tracking-wide text-teal-100">Monthly revenue</Text>
                    <Text className="mt-1 text-xl font-bold text-white">{formatMoney(stats.monthlyRevenue)}</Text>
                  </View>
                  <View className="min-w-[46%] flex-1 rounded-2xl bg-white/10 px-4 py-3">
                    <Text className="text-xs uppercase tracking-wide text-teal-100">Seller rating</Text>
                    <Text className="mt-1 text-xl font-bold text-white">
                      {stats.averageRating ? stats.averageRating.toFixed(1) : 'New'}
                    </Text>
                  </View>
                </View>
              </View>
            ) : null}

            <View className="mt-2">
              <View className="flex-row items-center justify-between px-1 mb-4">
                <Text className="text-xl font-black text-stone-900 tracking-tight">Seller Tools</Text>
                <View className="h-2 w-2 rounded-full bg-emerald-500" />
              </View>
              
              <View className="flex-row flex-wrap gap-3">
                {QUICK_LINKS.map((item) => (
                  <Pressable
                    key={item.route}
                    onPress={() => router.push(item.route as never)}
                    style={{ width: '47.5%' }}
                    className="rounded-[28px] bg-white border border-stone-100 p-5 shadow-sm active:bg-stone-50"
                  >
                    <View 
                      style={{ backgroundColor: `${item.color}15` }}
                      className="w-12 h-12 rounded-2xl items-center justify-center mb-4"
                    >
                      <Ionicons name={item.icon as any} size={24} color={item.color} />
                    </View>
                    <Text className="text-sm font-bold text-stone-900">{item.label}</Text>
                    <Text className="text-[10px] text-stone-500 font-medium mt-0.5" numberOfLines={1}>{item.subtitle}</Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View className="flex-row items-center justify-between">
              <Text className="text-lg font-semibold text-stone-900">Recent equipment</Text>
              <Pressable onPress={() => router.push('/seller/equipment' as never)}>
                <Text className="text-sm font-semibold text-teal-700">View all</Text>
              </Pressable>
            </View>
          </View>
        }
        ListEmptyComponent={
          loading ? (
            <View className="py-20 items-center justify-center">
              <ActivityIndicator size="large" color="#0f766e" />
            </View>
          ) : (
            <View className="rounded-[40px] border border-stone-100 bg-white px-8 py-14 items-center shadow-sm">
              <View className="w-20 h-20 bg-stone-50 rounded-full items-center justify-center mb-6">
                <Ionicons name="construct" size={32} color="#a8a29e" />
              </View>
              <Text className="text-2xl font-black text-stone-900 text-center tracking-tight">Ready to earn?</Text>
              <Text className="mt-3 mb-8 text-center text-sm leading-5 text-stone-500 font-medium px-4">
                You haven't listed any equipment yet. Start your rental business by listing your first tool.
              </Text>
              <Pressable 
                onPress={() => router.push('/seller/equipment/new' as never)}
                className="bg-teal-900 w-full py-5 rounded-[24px] flex-row items-center justify-center gap-2 shadow-lg shadow-teal-900/20"
              >
                <Ionicons name="add" size={20} color="white" />
                <Text className="text-white font-black uppercase tracking-widest text-xs">List Your First Item</Text>
              </Pressable>
            </View>
          )
        }
        renderItem={({ item }) => (
          <EquipmentCard
            item={{
              ...item,
              owner: item.owner ?? { firstName: user?.firstName ?? 'Seller', lastName: user?.lastName ?? '' },
              availability: { 
                state: (item as any).status === 'RENTED' ? 'RENTED' : (item as any).status === 'TRIAL' ? 'TRIALED' : 'AVAILABLE',
                until: null,
                mode: null
              },
            }}
            onPress={() => router.push({ pathname: '/equipment/[id]', params: { id: item.id } } as never)}
          />
        )}
      />
    </SafeAreaView>
  );
}
