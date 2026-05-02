import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, Text, View, Pressable } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { apiFetch } from '@/lib/api';
import { EquipmentCard, EquipmentRow } from '@/components/ui/EquipmentCard';
import { useAuth } from '@/store/useAuth';
import { formatStatus } from '@/lib/format';

type SellerEquipmentRow = EquipmentRow & {
  status?: string;
};

export default function SellerEquipmentScreen() {
  const { user } = useAuth();
  const [rows, setRows] = useState<SellerEquipmentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (mode: 'load' | 'refresh' = 'load') => {
    try {
      if (mode === 'load') setLoading(true);
      if (mode === 'refresh') setRefreshing(true);
      const res = await apiFetch<{ data: { equipment: SellerEquipmentRow[] } }>('/api/seller/equipment');
      setRows(res.data.equipment ?? []);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load seller equipment');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <SafeAreaView className="flex-1 bg-stone-50">
      <View className="px-6 pt-10 pb-6">
        <Text className="text-4xl font-black text-stone-900 tracking-tighter">My Inventory</Text>
        <Text className="mt-1 text-base font-semibold text-teal-700">Manage Your Assets</Text>
      </View>

      {error ? (
        <View className="mx-6 mb-6 rounded-[24px] border border-rose-100 bg-rose-50 px-5 py-4">
          <Text className="font-bold text-rose-900 text-sm">{error}</Text>
        </View>
      ) : null}

      <FlatList
        data={rows}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingBottom: 100, gap: 20 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void load('refresh')} />}
        ListEmptyComponent={
          loading ? (
            <View className="py-20 items-center justify-center">
              <ActivityIndicator size="large" color="#0f766e" />
            </View>
          ) : (
            <View className="mx-6 rounded-[32px] border border-stone-100 bg-white px-8 py-14 items-center">
              <Text className="text-lg font-bold text-stone-900">Catalogue is empty</Text>
              <Text className="mt-2 text-sm text-stone-500 text-center">List your tools and start earning revenue through secure escrow trials.</Text>
              <Pressable 
                onPress={() => router.push('/seller/equipment/new' as never)}
                className="mt-8 px-8 py-4 bg-teal-50 rounded-2xl border border-teal-100"
              >
                <Text className="text-teal-800 font-bold">Add first item</Text>
              </Pressable>
            </View>
          )
        }
        renderItem={({ item }) => (
          <EquipmentCard
            containerStyle={{ paddingHorizontal: 24 }}
            item={{
              ...item,
              owner: item.owner ?? { firstName: user?.firstName ?? 'Seller', lastName: user?.lastName ?? '' },
              availability: { 
                state: item.status === 'RENTED' ? 'RENTED' : item.status === 'TRIAL' ? 'TRIALED' : 'AVAILABLE',
                until: null,
                mode: null
              },
            }}
            onPress={() => router.push({ pathname: '/seller/equipment/[id]', params: { id: item.id } } as never)}
          />
        )}
      />

      <Pressable 
        onPress={() => router.push('/seller/equipment/new' as never)}
        className="absolute bottom-8 right-8 w-16 h-16 bg-stone-900 rounded-[24px] items-center justify-center shadow-2xl shadow-black/40"
      >
        <Ionicons name="add" size={32} color="white" />
      </Pressable>
    </SafeAreaView>
  );
}
