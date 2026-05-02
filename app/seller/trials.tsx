import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';

import { apiFetch, imageUrl } from '@/lib/api';
import { formatDate, formatMoney, formatStatus } from '@/lib/format';

type SellerTrialRow = {
  id: string;
  status: string;
  trialStartDate: string;
  trialEndDate: string;
  securityDeposit: number;
  trialFee: number;
  equipment: {
    id: string;
    title: string;
    images: string[];
  };
  trialUser: {
    firstName: string;
    lastName: string;
    email: string;
  };
};

export default function SellerTrialsScreen() {
  const [rows, setRows] = useState<SellerTrialRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (mode: 'load' | 'refresh' = 'load') => {
    try {
      if (mode === 'load') setLoading(true);
      if (mode === 'refresh') setRefreshing(true);
      const res = await apiFetch<{ data: { trials: SellerTrialRow[] } }>('/api/seller/trials?status=all');
      setRows(res.data.trials ?? []);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load seller trials');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <SafeAreaView className="flex-1 bg-stone-100">
      <View className="px-5 pb-4 pt-3">
        <Text className="text-3xl font-bold text-stone-900">Seller Trials</Text>
        <Text className="mt-2 text-sm text-stone-600">Review trial requests, deposit status, and trial-to-purchase progress.</Text>
      </View>

      {error ? (
        <View className="mx-5 mb-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-4">
          <Text className="font-semibold text-rose-900">{error}</Text>
        </View>
      ) : null}

      <FlatList
        data={rows}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 24, gap: 14 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void load('refresh')} />}
        ListEmptyComponent={
          loading ? (
            <View className="py-20 items-center justify-center">
              <ActivityIndicator size="large" color="#0f766e" />
            </View>
          ) : (
            <View className="rounded-2xl border border-stone-200 bg-white px-5 py-10">
              <Text className="text-center text-lg font-semibold text-stone-900">No trials yet</Text>
            </View>
          )
        }
        renderItem={({ item }) => (
          <View className="overflow-hidden rounded-3xl border border-stone-200 bg-white">
            <Image source={{ uri: imageUrl(item.equipment.images?.[0]) }} style={{ width: '100%', height: 180 }} contentFit="cover" />
            <View className="p-4">
              <View className="flex-row items-start justify-between gap-3">
                <View className="flex-1">
                  <Text className="text-lg font-semibold text-stone-900">{item.equipment.title}</Text>
                  <Text className="mt-1 text-sm text-stone-500">{item.trialUser.firstName} {item.trialUser.lastName}</Text>
                </View>
                <View className="rounded-full bg-stone-100 px-3 py-1">
                  <Text className="text-xs font-semibold text-stone-700">{formatStatus(item.status)}</Text>
                </View>
              </View>
              <Text className="mt-3 text-sm text-stone-600">{formatDate(item.trialStartDate)} - {formatDate(item.trialEndDate)}</Text>
              <Text className="mt-2 text-sm font-semibold text-stone-900">
                Deposit {formatMoney(item.securityDeposit)} • Trial fee {formatMoney(item.trialFee)}
              </Text>
            </View>
          </View>
        )}
      />
    </SafeAreaView>
  );
}
