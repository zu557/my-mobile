import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { apiFetch } from '@/lib/api';
import { formatDateTime, formatMoney, formatStatus } from '@/lib/format';

type EarningTransaction = {
  id: string;
  type: 'RENTAL' | 'TRIAL' | 'SALE';
  amount: number;
  platformFee: number;
  netAmount: number;
  status: string;
  createdAt: string;
  equipment: {
    title: string;
  };
  customer: {
    firstName: string;
    lastName: string;
  };
};

export default function SellerSalesScreen() {
  const [rows, setRows] = useState<EarningTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (mode: 'load' | 'refresh' = 'load') => {
    try {
      if (mode === 'load') setLoading(true);
      if (mode === 'refresh') setRefreshing(true);
      const res = await apiFetch<{ data: { transactions: EarningTransaction[] } }>('/api/seller/earnings');
      // Filter only SALE transactions
      const sales = (res.data.transactions ?? []).filter(t => t.type === 'SALE');
      setRows(sales);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load sales history');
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
        <Text className="text-4xl font-black text-stone-900 tracking-tighter">Equipment Sales</Text>
        <Text className="mt-1 text-base font-semibold text-purple-700">Outright Purchases</Text>
      </View>

      {error ? (
        <View className="mx-6 mb-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-4">
          <Text className="font-semibold text-rose-900">{error}</Text>
        </View>
      ) : null}

      <FlatList
        data={rows}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingBottom: 40, gap: 16 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void load('refresh')} />}
        ListEmptyComponent={
          loading ? (
            <View className="py-20 items-center justify-center">
              <ActivityIndicator size="large" color="#7e22ce" />
            </View>
          ) : (
            <View className="mx-6 rounded-[32px] border border-stone-100 bg-white px-8 py-14 items-center">
              <View className="w-16 h-16 bg-stone-50 rounded-full items-center justify-center mb-6">
                <Ionicons name="cart-outline" size={32} color="#d6d3d1" />
              </View>
              <Text className="text-lg font-bold text-stone-900 text-center">No sales recorded yet</Text>
              <Text className="mt-2 text-sm text-stone-500 text-center">
                When buyers purchase your equipment outright, the transactions will appear here.
              </Text>
            </View>
          )
        }
        renderItem={({ item }) => (
          <View className="mx-6 rounded-[32px] border border-stone-100 bg-white p-6 shadow-sm">
            <View className="flex-row items-start justify-between mb-6">
              <View className="flex-1">
                <Text className="text-xl font-bold text-stone-900 leading-6">{item.equipment.title}</Text>
                <Text className="mt-1 text-sm font-semibold text-purple-700">Buyer: {item.customer.firstName} {item.customer.lastName}</Text>
              </View>
              <View className="px-2 py-1 rounded bg-stone-50">
                <Text className="text-[10px] font-black text-stone-400 uppercase">SOLD</Text>
              </View>
            </View>

            <View className="flex-row items-end justify-between pt-5 border-t border-stone-50">
              <View>
                <Text className="text-[10px] font-bold text-stone-400 uppercase tracking-widest">Sale Amount</Text>
                <Text className="mt-1 text-2xl font-black text-stone-900">{formatMoney(item.netAmount)}</Text>
              </View>
              <View className="items-end">
                <Text className="text-[10px] font-bold text-stone-400 uppercase tracking-widest">Platform Fee</Text>
                <Text className="mt-1 text-sm font-bold text-stone-500">{formatMoney(item.platformFee)}</Text>
              </View>
            </View>
            <View className="mt-4 pt-4 border-t border-stone-50 flex-row items-center justify-between">
              <Text className="text-[10px] font-bold text-stone-300 uppercase">{formatDateTime(item.createdAt)}</Text>
              <View className="flex-row items-center gap-1">
                <Ionicons name="checkmark-circle" size={14} color="#059669" />
                <Text className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest">{formatStatus(item.status)}</Text>
              </View>
            </View>
          </View>
        )}
      />
    </SafeAreaView>
  );
}
