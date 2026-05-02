import { useCallback, useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import * as ExpoLinking from 'expo-linking';
import { Image } from 'expo-image';

import { apiFetch, imageUrl } from '@/lib/api';
import { formatDate, formatMoney, formatStatus } from '@/lib/format';
import { useAuth } from '@/store/useAuth';

type TrialDetail = {
  id: string;
  status: string;
  startDate: string;
  endDate: string;
  securityDeposit: number;
  trialFee: number;
  fullPurchasePrice: number;
  equipment: {
    id: string;
    title: string;
    description: string;
    images: string[];
    location: string;
    owner: {
      firstName: string;
      lastName: string;
      email: string;
    };
  };
  purchaseBreakdown?: {
    estimatedTotalDue: number;
    securityDepositCredit: number;
  };
  activities?: Array<{
    id: string;
    action: string;
    summary: string;
    createdAt: string;
  }>;
};

type PaymentInitResponse = {
  data: {
    paymentId: string;
    checkoutUrl: string | null;
  };
};

function buildMobilePaymentReturnUrlTemplate() {
  const base = ExpoLinking.createURL('/payment-success');
  return `${base}${base.includes('?') ? '&' : '?'}paymentId=__PAYMENT_ID__`;
}

export default function TrialDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { token } = useAuth();
  const [trial, setTrial] = useState<TrialDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!id || !token) return;
    try {
      setLoading(true);
      const res = await apiFetch<{ data: TrialDetail }>(`/api/trials/${id}`, { token });
      setTrial(res.data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load trial');
    } finally {
      setLoading(false);
    }
  }, [id, token]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-stone-100">
        <Text className="text-stone-600">Loading trial...</Text>
      </SafeAreaView>
    );
  }

  if (!trial) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-stone-100 px-5">
        <Text className="text-lg font-semibold text-stone-900">Could not load trial</Text>
        <Text className="mt-2 text-center text-stone-600">{error}</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-stone-100">
      <ScrollView contentContainerStyle={{ padding: 20, gap: 16 }}>
        <Image source={{ uri: imageUrl(trial.equipment.images?.[0]) }} style={{ width: '100%', height: 240, borderRadius: 24 }} contentFit="cover" />

        <View className="rounded-3xl bg-white p-6">
          <View className="flex-row items-start justify-between gap-3">
            <View className="flex-1">
              <Text className="text-2xl font-bold text-stone-900">{trial.equipment.title}</Text>
              <Text className="mt-2 text-sm text-stone-600">{trial.equipment.location}</Text>
            </View>
            <View className="rounded-full bg-stone-100 px-3 py-1">
              <Text className="text-xs font-semibold text-stone-700">{formatStatus(trial.status)}</Text>
            </View>
          </View>
          <Text className="mt-4 text-sm leading-6 text-stone-700">{trial.equipment.description}</Text>
          <View className="mt-4 gap-2">
            <Text className="text-sm text-stone-600">Start: {formatDate(trial.startDate)}</Text>
            <Text className="text-sm text-stone-600">End: {formatDate(trial.endDate)}</Text>
            <Text className="text-sm text-stone-600">Security deposit: {formatMoney(trial.securityDeposit)}</Text>
            <Text className="text-sm text-stone-600">Trial fee: {formatMoney(trial.trialFee)}</Text>
            <Text className="text-sm text-stone-600">Full purchase price: {formatMoney(trial.fullPurchasePrice)}</Text>
          </View>
        </View>

        <View className="rounded-3xl bg-white p-6">
          <Text className="text-lg font-semibold text-stone-900">Purchase flow</Text>
          <View className="mt-4 gap-2">
            <Text className="text-sm text-stone-600">Deposit credit: {formatMoney(trial.purchaseBreakdown?.securityDepositCredit ?? 0)}</Text>
            <Text className="text-sm text-stone-600">Estimated total due: {formatMoney(trial.purchaseBreakdown?.estimatedTotalDue ?? 0)}</Text>
          </View>
          <Pressable
            disabled={acting}
            onPress={async () => {
              try {
                setActing(true);
                const res = await apiFetch<PaymentInitResponse>('/api/payments/initialize', {
                  method: 'POST',
                  token,
                  body: {
                    type: 'purchase',
                    entityId: trial.id,
                    returnUrlTemplate: buildMobilePaymentReturnUrlTemplate(),
                  },
                });
                if (res.data.checkoutUrl) {
                  router.push({
                    pathname: '/payment-webview',
                    params: {
                      paymentId: res.data.paymentId,
                      checkoutUrl: res.data.checkoutUrl,
                    },
                  } as never);
                  return;
                }
                Alert.alert('Purchase flow started', 'Continue the same purchase settlement flow used by the web app.');
              } catch (err) {
                Alert.alert('Purchase could not start', err instanceof Error ? err.message : 'Could not start purchase flow');
              } finally {
                setActing(false);
              }
            }}
            className="mt-4 rounded-2xl bg-teal-700 px-4 py-4"
          >
            <Text className="text-center font-semibold text-white">{acting ? 'Starting checkout...' : 'Start purchase checkout'}</Text>
          </Pressable>
        </View>

        <View className="rounded-3xl bg-white p-6">
          <Text className="text-lg font-semibold text-stone-900">Activity</Text>
          <View className="mt-4 gap-3">
            {(trial.activities ?? []).slice(0, 8).map((activity) => (
              <View key={activity.id} className="rounded-2xl border border-stone-200 px-4 py-4">
                <Text className="font-semibold text-stone-900">{activity.summary}</Text>
                <Text className="mt-1 text-sm text-stone-500">{formatDate(activity.createdAt)}</Text>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
