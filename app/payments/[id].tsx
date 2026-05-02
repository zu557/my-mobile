import { useCallback, useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';

import { apiFetch } from '@/lib/api';
import { formatDateTime, formatMoney, formatStatus } from '@/lib/format';
import { useAuth } from '@/store/useAuth';

type PaymentDetail = {
  id: string;
  amount: number;
  status: string;
  createdAt: string;
  transactionId?: string | null;
  escrowAmount: number;
  refundAmount: number;
  paymentMethod?: string | null;
  escrow?: {
    isHeld: boolean;
    releasedAmount: number;
    platformFeeAmount: number;
    depositAmount: number;
    estimatedSellerShare: number;
  };
  rental?: {
    equipment?: {
      title: string;
      location: string;
    } | null;
  } | null;
  trial?: {
    equipment?: {
      title: string;
      location: string;
    } | null;
  } | null;
};

export default function PaymentDetailScreen() {
  const { id, tx_ref } = useLocalSearchParams<{ id: string; tx_ref?: string }>();
  const { token } = useAuth();
  const [payment, setPayment] = useState<PaymentDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const syncAndLoad = useCallback(async () => {
    if (!id || !token) return;
    try {
      setLoading(true);

      if (typeof tx_ref === 'string' && tx_ref.trim()) {
        try {
          await apiFetch(`/api/payments/sync?tx_ref=${encodeURIComponent(tx_ref.trim())}`, { token });
        } catch {
          // Keep showing the payment detail even if manual sync is not needed or fails.
        }
      }

      const res = await apiFetch<{ data: PaymentDetail }>(`/api/payments/${id}`, { token });
      setPayment(res.data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load payment');
    } finally {
      setLoading(false);
    }
  }, [id, token, tx_ref]);

  const load = useCallback(async () => {
    if (!id || !token) return;
    try {
      setLoading(true);
      const res = await apiFetch<{ data: PaymentDetail }>(`/api/payments/${id}`, { token });
      setPayment(res.data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load payment');
    } finally {
      setLoading(false);
    }
  }, [id, token]);

  useEffect(() => {
    void syncAndLoad();
  }, [syncAndLoad]);

  useFocusEffect(
    useCallback(() => {
      void syncAndLoad();
    }, [syncAndLoad])
  );

  if (loading) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-stone-100">
        <Text className="text-stone-600">Loading payment...</Text>
      </SafeAreaView>
    );
  }

  if (!payment) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-stone-100 px-5">
        <Text className="text-lg font-semibold text-stone-900">Could not load payment</Text>
        <Text className="mt-2 text-center text-stone-600">{error}</Text>
      </SafeAreaView>
    );
  }

  const title = payment.rental?.equipment?.title || payment.trial?.equipment?.title || 'Payment';
  const location = payment.rental?.equipment?.location || payment.trial?.equipment?.location || 'Shared backend payment';

  return (
    <SafeAreaView className="flex-1 bg-stone-100">
      <ScrollView contentContainerStyle={{ padding: 20, gap: 16 }}>
        <View className="rounded-3xl bg-white p-6">
          <View className="flex-row items-start justify-between gap-3">
            <View className="flex-1">
              <Text className="text-2xl font-bold text-stone-900">{title}</Text>
              <Text className="mt-2 text-sm text-stone-600">{location}</Text>
            </View>
            <View className="rounded-full bg-stone-100 px-3 py-1">
              <Text className="text-xs font-semibold text-stone-700">{formatStatus(payment.status)}</Text>
            </View>
          </View>
          <Text className="mt-4 text-3xl font-bold text-stone-900">{formatMoney(payment.amount)}</Text>
          <Text className="mt-2 text-sm text-stone-500">{formatDateTime(payment.createdAt)}</Text>
        </View>

        <View className="rounded-3xl bg-white p-6">
          <Text className="text-lg font-semibold text-stone-900">Breakdown</Text>
          <View className="mt-4 gap-3">
            {[
              ['Escrow held', formatMoney(payment.escrowAmount)],
              ['Released to seller', formatMoney(payment.escrow?.releasedAmount ?? 0)],
              ['Refunded to buyer', formatMoney(payment.refundAmount)],
              ['Platform fee', formatMoney(payment.escrow?.platformFeeAmount ?? 0)],
              ['Deposit portion', formatMoney(payment.escrow?.depositAmount ?? 0)],
              ['Estimated seller share', formatMoney(payment.escrow?.estimatedSellerShare ?? 0)],
              ['Payment method', payment.paymentMethod || 'Unknown'],
              ['Transaction ID', payment.transactionId || 'Pending'],
            ].map(([label, value]) => (
              <View key={label} className="flex-row items-center justify-between gap-3">
                <Text className="text-sm text-stone-500">{label}</Text>
                <Text className="max-w-[60%] text-right text-sm font-semibold text-stone-900">{value}</Text>
              </View>
            ))}
          </View>
        </View>

        <Pressable
          onPress={() => void syncAndLoad()}
          className="rounded-2xl border border-teal-200 bg-teal-50 px-4 py-4"
        >
          <Text className="text-center font-semibold text-teal-900">Refresh payment status</Text>
        </Pressable>

        <Pressable
          onPress={() => Alert.alert('Next step', 'Advanced refund and escrow release actions should stay in the web seller or admin interfaces for now.')}
          className="rounded-2xl border border-stone-300 bg-white px-4 py-4"
        >
          <Text className="text-center font-semibold text-stone-900">Need advanced payment actions?</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}
