import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { apiFetch } from '@/lib/api';
import { formatDateTime, formatStatus } from '@/lib/format';

type DisputeRow = {
  id: string;
  title: string;
  description: string;
  status: string;
  createdAt: string;
  rental?: { equipment: { title: string } } | null;
  trial?: { equipment: { title: string } } | null;
  negotiationSummary?: {
    offerCard?: {
      status: string;
      amount: number;
    } | null;
  };
};

export default function DisputesScreen() {
  const [rows, setRows] = useState<DisputeRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const res = await apiFetch<{ data: DisputeRow[] }>('/api/disputes');
      setRows(res.data ?? []);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load disputes');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <SafeAreaView className="flex-1 bg-stone-100">
      <View className="px-5 pb-4 pt-3">
        <Text className="text-3xl font-bold text-stone-900">Disputes</Text>
        <Text className="mt-2 text-sm text-stone-600">Open negotiation threads, settlement offers, and escalations.</Text>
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
        ListEmptyComponent={
          loading ? (
            <View className="py-20 items-center justify-center">
              <ActivityIndicator size="large" color="#0f766e" />
            </View>
          ) : (
            <View className="rounded-3xl border border-stone-200 bg-white px-5 py-12">
              <Text className="text-center text-lg font-semibold text-stone-900">No disputes yet</Text>
              <Text className="mt-2 text-center text-sm text-stone-500">Disputes appear here after a buyer opens a claim on a rental or trial.</Text>
            </View>
          )
        }
        renderItem={({ item }) => {
          const subject = item.rental?.equipment.title || item.trial?.equipment.title || 'Listing';
          const offer = item.negotiationSummary?.offerCard;
          return (
            <Pressable
              onPress={() => router.push({ pathname: '/disputes/[id]', params: { id: item.id } } as never)}
              className="rounded-3xl border border-stone-200 bg-white p-4"
            >
              <View className="flex-row items-start justify-between gap-3">
                <View className="flex-1">
                  <Text className="text-lg font-semibold text-stone-900">{item.title}</Text>
                  <Text className="mt-1 text-sm text-stone-500">{subject}</Text>
                </View>
                <View className="rounded-full bg-stone-100 px-3 py-1">
                  <Text className="text-xs font-semibold text-stone-700">{formatStatus(item.status)}</Text>
                </View>
              </View>
              <Text className="mt-3 text-sm text-stone-700" numberOfLines={3}>{item.description}</Text>
              {offer ? (
                <Text className="mt-3 text-sm font-semibold text-teal-700">
                  Offer: {offer.amount.toLocaleString()} ETB • {formatStatus(offer.status)}
                </Text>
              ) : null}
              <Text className="mt-3 text-xs text-stone-400">{formatDateTime(item.createdAt)}</Text>
            </Pressable>
          );
        }}
      />
    </SafeAreaView>
  );
}
