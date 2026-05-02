import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';

import { apiFetch } from '@/lib/api';
import { formatDateTime, formatMoney, formatStatus } from '@/lib/format';
import { useAuth } from '@/store/useAuth';

type PaymentRow = {
  id: string;
  amount: number;
  status: string;
  createdAt: string;
  rental?: {
    equipment?: {
      title: string;
    } | null;
  } | null;
  trial?: {
    equipment?: {
      title: string;
    } | null;
  } | null;
};

type PaymentStats = {
  totalPayments: number;
  totalAmount: number;
  escrowHeld: number;
};

export default function PaymentsScreen() {
  const { token, user } = useAuth();
  const [rows, setRows] = useState<PaymentRow[]>([]);
  const [stats, setStats] = useState<PaymentStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (mode: 'load' | 'refresh' = 'load') => {
    if (!token) {
      setRows([]);
      setStats(null);
      setLoading(false);
      return;
    }
    try {
      if (mode === 'load') setLoading(true);
      if (mode === 'refresh') setRefreshing(true);
      const res = await apiFetch<{ data: PaymentRow[]; stats: PaymentStats }>('/api/payments?limit=30', { token });
      setRows(res.data ?? []);
      setStats(res.stats ?? null);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load payments');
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
          <Text className="text-2xl font-bold text-stone-900">Payments</Text>
          <Text className="mt-2 text-sm leading-5 text-stone-600">
            Sign in to view payment history, escrow, and refunds from the same backend as the web app.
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
        <Text className="text-3xl font-bold text-stone-900">Payments</Text>
        <Text className="mt-2 text-sm text-stone-600">Checkout records, escrow, and refunds from your buyer account.</Text>
      </View>

      {stats ? (
        <View className="mx-5 mb-4 flex-row gap-3">
          <View className="flex-1 rounded-3xl bg-white p-4">
            <Text className="text-xs font-semibold uppercase tracking-wide text-stone-500">Total paid</Text>
            <Text className="mt-2 text-xl font-bold text-stone-900">{formatMoney(stats.totalAmount)}</Text>
          </View>
          <View className="flex-1 rounded-3xl bg-white p-4">
            <Text className="text-xs font-semibold uppercase tracking-wide text-stone-500">Escrow held</Text>
            <Text className="mt-2 text-xl font-bold text-stone-900">{formatMoney(stats.escrowHeld)}</Text>
          </View>
        </View>
      ) : null}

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
              <Text className="text-center text-lg font-semibold text-stone-900">No payments yet</Text>
              <Text className="mt-2 text-center text-sm text-stone-600">Your rental, trial, and purchase payments will appear here.</Text>
            </View>
          )
        }
        renderItem={({ item }) => {
          const title = item.rental?.equipment?.title || item.trial?.equipment?.title || 'Payment';

          return (
            <Pressable
              onPress={() => router.push({ pathname: '/payments/[id]', params: { id: item.id } } as never)}
              className="rounded-3xl border border-stone-200 bg-white p-4"
            >
              <View className="flex-row items-start justify-between gap-3">
                <View className="flex-1">
                  <Text className="text-lg font-semibold text-stone-900">{title}</Text>
                  <Text className="mt-1 text-sm text-stone-500">{formatDateTime(item.createdAt)}</Text>
                </View>
                <View className="rounded-full bg-stone-100 px-3 py-1">
                  <Text className="text-xs font-semibold text-stone-700">{formatStatus(item.status)}</Text>
                </View>
              </View>
              <Text className="mt-4 text-xl font-bold text-stone-900">{formatMoney(item.amount)}</Text>
            </Pressable>
          );
        }}
      />
    </SafeAreaView>
  );
}
