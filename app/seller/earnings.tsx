import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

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

type EarningsSummary = {
  totalEarnings: number;
  monthlyEarnings: number;
  pendingPayments: number;
  totalRentals: number;
  totalTrials: number;
  totalSales: number;
  averageRating: number;
  availableBalance: number;
  totalWithdrawn: number;
};

export default function SellerEarningsScreen() {
  const [rows, setRows] = useState<EarningTransaction[]>([]);
  const [summary, setSummary] = useState<EarningsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (mode: 'load' | 'refresh' = 'load') => {
    try {
      if (mode === 'load') setLoading(true);
      if (mode === 'refresh') setRefreshing(true);
      const res = await apiFetch<{ data: { transactions: EarningTransaction[]; summary: EarningsSummary } }>('/api/seller/earnings');
      setRows(res.data.transactions ?? []);
      setSummary(res.data.summary ?? null);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load earnings');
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
      <FlatList
        data={rows}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingBottom: 40, gap: 16 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void load('refresh')} />}
        ListHeaderComponent={
          <View className="pb-8">
            <View className="px-6 pt-10 pb-6">
              <Text className="text-4xl font-black text-stone-900 tracking-tighter">Earnings</Text>
              <Text className="mt-1 text-base font-semibold text-teal-700">Analytics & Payouts</Text>
            </View>

            {summary ? (
              <View className="px-6 gap-6">
                <View className="rounded-[40px] bg-teal-950 px-8 py-10 shadow-2xl relative overflow-hidden">
                  <View className="absolute -right-10 -top-10 w-40 h-40 rounded-full bg-teal-400 opacity-10" />
                  <Text className="text-[10px] font-bold uppercase tracking-[3px] text-teal-300/80 mb-2">Available for Payout</Text>
                  <Text className="text-5xl font-black text-white">{formatMoney(summary.availableBalance)}</Text>
                  
                  <View className="mt-8 flex-row items-center gap-4 pt-6 border-t border-white/10">
                    <View>
                      <Text className="text-[10px] font-bold text-teal-200/50 uppercase tracking-widest">Total Revenue</Text>
                      <Text className="text-base font-bold text-white mt-1">{formatMoney(summary.totalEarnings)}</Text>
                    </View>
                    <View className="w-px h-6 bg-white/10" />
                    <View>
                      <Text className="text-[10px] font-bold text-teal-200/50 uppercase tracking-widest">Withdrawn</Text>
                      <Text className="text-base font-bold text-white mt-1">{formatMoney(summary.totalWithdrawn)}</Text>
                    </View>
                  </View>
                </View>

                <View className="flex-row gap-4">
                  <View className="flex-1 bg-white rounded-[32px] p-6 border border-stone-100 shadow-sm">
                    <Text className="text-[10px] font-bold text-stone-400 uppercase tracking-widest mb-1">This Month</Text>
                    <Text className="text-xl font-black text-stone-900">{formatMoney(summary.monthlyEarnings)}</Text>
                  </View>
                  <View className="flex-1 bg-white rounded-[32px] p-6 border border-stone-100 shadow-sm">
                    <Text className="text-[10px] font-bold text-stone-400 uppercase tracking-widest mb-1">Escrow Pending</Text>
                    <Text className="text-xl font-black text-stone-900">{formatMoney(summary.pendingPayments)}</Text>
                  </View>
                </View>
              </View>
            ) : null}

            {error ? (
              <View className="mx-6 mt-6 rounded-[24px] border border-rose-100 bg-rose-50 px-5 py-4">
                <Text className="font-bold text-rose-900 text-sm">{error}</Text>
              </View>
            ) : null}

            <View className="px-6 mt-10">
              <Text className="text-xs font-bold text-stone-400 uppercase tracking-[2px]">Recent Transactions</Text>
            </View>
          </View>
        }
        ListEmptyComponent={
          loading ? (
            <View className="py-20 items-center justify-center">
              <ActivityIndicator size="large" color="#0f766e" />
            </View>
          ) : (
            <View className="mx-6 rounded-[32px] border border-stone-100 bg-white px-8 py-14 items-center">
              <Text className="text-lg font-bold text-stone-900">No transactions recorded</Text>
              <Text className="mt-2 text-sm text-stone-500 text-center">Your rental activity will appear here once orders are confirmed.</Text>
            </View>
          )
        }
        renderItem={({ item }) => (
          <View className="mx-6 rounded-[32px] border border-stone-100 bg-white p-6 shadow-sm">
            <View className="flex-row items-start justify-between mb-6">
              <View className="flex-1">
                <Text className="text-xl font-bold text-stone-900 leading-6">{item.equipment.title}</Text>
                <Text className="mt-1 text-sm font-semibold text-teal-700">{item.customer.firstName} {item.customer.lastName}</Text>
              </View>
              <View className="px-2 py-1 rounded bg-stone-50">
                <Text className="text-[10px] font-black text-stone-400 uppercase">{formatStatus(item.type)}</Text>
              </View>
            </View>

            <View className="flex-row items-end justify-between pt-5 border-t border-stone-50">
              <View>
                <Text className="text-[10px] font-bold text-stone-400 uppercase tracking-widest">Net Payout</Text>
                <Text className="mt-1 text-2xl font-black text-stone-900">{formatMoney(item.netAmount)}</Text>
              </View>
              <View className="items-end">
                <Text className="text-[10px] font-bold text-stone-400 uppercase tracking-widest">Fees</Text>
                <Text className="mt-1 text-sm font-bold text-stone-500">
                  {formatMoney(item.platformFee)}
                </Text>
              </View>
            </View>
            <Text className="mt-4 text-[10px] font-bold text-stone-300 uppercase">{formatDateTime(item.createdAt)}</Text>
          </View>
        )}
      />
    </SafeAreaView>
  );
}
