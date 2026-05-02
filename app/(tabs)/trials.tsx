import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Image } from 'expo-image';

import { apiFetch, imageUrl } from '@/lib/api';
import { formatDate, formatStatus } from '@/lib/format';
import { useAuth } from '@/store/useAuth';

type TrialRow = {
  id: string;
  status: string;
  startDate: string;
  endDate: string;
  equipment: {
    id: string;
    title: string;
    images: string[];
    location: string;
  };
};

export default function TrialsScreen() {
  const { token, user } = useAuth();
  const [rows, setRows] = useState<TrialRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (mode: 'load' | 'refresh' = 'load') => {
    if (!token) {
      setRows([]);
      setLoading(false);
      return;
    }
    try {
      if (mode === 'load') setLoading(true);
      if (mode === 'refresh') setRefreshing(true);
      const res = await apiFetch<{ data: TrialRow[] }>('/api/trials?limit=30', { token });
      setRows(res.data ?? []);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load trials');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  if (!token || !user) {
    return (
      <SafeAreaView className="flex-1 bg-stone-100 px-5 py-6">
        <View className="rounded-3xl bg-white p-6">
          <Text className="text-2xl font-bold text-stone-900">Trials</Text>
          <Text className="mt-2 text-sm leading-5 text-stone-600">
            Sign in to view your equipment trials, approvals, returns, and purchase progress.
          </Text>
          <Pressable onPress={() => router.push('/login' as never)} className="mt-5 rounded-2xl bg-teal-700 px-4 py-3">
            <Text className="text-center font-semibold text-white">Sign in</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-stone-100">
      <View className="px-5 pb-4 pt-3">
        <Text className="text-3xl font-bold text-stone-900">Trials</Text>
        <Text className="mt-2 text-sm text-stone-600">Track trial requests, approvals, returns, and purchase eligibility.</Text>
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
              <Text className="mt-2 text-center text-sm text-stone-600">Trial requests will show up here after you submit one.</Text>
            </View>
          )
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() => router.push({ pathname: '/trials/[id]', params: { id: item.id } } as never)}
            className="overflow-hidden rounded-3xl border border-stone-200 bg-white"
          >
            <Image source={{ uri: imageUrl(item.equipment.images?.[0]) }} style={{ width: '100%', height: 180 }} contentFit="cover" />
            <View className="p-4">
              <View className="flex-row items-start justify-between gap-3">
                <View className="flex-1">
                  <Text className="text-lg font-semibold text-stone-900">{item.equipment.title}</Text>
                  <Text className="mt-1 text-sm text-stone-600">{item.equipment.location}</Text>
                </View>
                <View className="rounded-full bg-stone-100 px-3 py-1">
                  <Text className="text-xs font-semibold text-stone-700">{formatStatus(item.status)}</Text>
                </View>
              </View>
              <Text className="mt-3 text-sm text-stone-600">
                {formatDate(item.startDate)} - {formatDate(item.endDate)}
              </Text>
            </View>
          </Pressable>
        )}
      />
    </SafeAreaView>
  );
}
