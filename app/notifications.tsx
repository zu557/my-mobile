import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { apiFetch } from '@/lib/api';
import { formatDateTime, formatStatus } from '@/lib/format';

type NotificationRow = {
  id: string;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  createdAt: string;
};

export default function NotificationsScreen() {
  const [rows, setRows] = useState<NotificationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (mode: 'load' | 'refresh' = 'load') => {
    try {
      if (mode === 'load') setLoading(true);
      if (mode === 'refresh') setRefreshing(true);
      const res = await apiFetch<{ data: NotificationRow[]; unreadCount: number }>('/api/notifications?limit=40');
      setRows(res.data ?? []);
      setUnreadCount(res.unreadCount ?? 0);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load notifications');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const markAllRead = useCallback(async () => {
    try {
      await apiFetch('/api/notifications', { method: 'POST', body: { action: 'mark-all-read' } });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update notifications');
    }
  }, [load]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <SafeAreaView className="flex-1 bg-stone-100">
      <View className="flex-row items-center justify-between px-5 pb-4 pt-3">
        <View>
          <Text className="text-3xl font-bold text-stone-900">Notifications</Text>
          <Text className="mt-1 text-sm text-stone-600">{unreadCount} unread alerts across your account</Text>
        </View>
        <Pressable onPress={() => void markAllRead()} className="rounded-full border border-stone-200 bg-white px-4 py-2">
          <Text className="text-sm font-semibold text-stone-900">Mark all read</Text>
        </Pressable>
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
            <View className="rounded-3xl border border-stone-200 bg-white px-5 py-12">
              <Text className="text-center text-lg font-semibold text-stone-900">No notifications yet</Text>
              <Text className="mt-2 text-center text-sm text-stone-500">Important rental, trial, payment, and message alerts will appear here.</Text>
            </View>
          )
        }
        renderItem={({ item }) => (
          <View className="rounded-3xl border border-stone-200 bg-white px-4 py-4">
            <View className="flex-row items-start justify-between gap-3">
              <View className="flex-1">
                <Text className="text-base font-semibold text-stone-900">{item.title}</Text>
                <Text className="mt-2 text-sm text-stone-600">{item.message}</Text>
                <Text className="mt-3 text-xs text-stone-400">{formatDateTime(item.createdAt)}</Text>
              </View>
              <View className="rounded-full bg-stone-100 px-3 py-1">
                <Text className="text-xs font-semibold text-stone-700">{formatStatus(item.type)}</Text>
              </View>
            </View>
          </View>
        )}
      />
    </SafeAreaView>
  );
}
