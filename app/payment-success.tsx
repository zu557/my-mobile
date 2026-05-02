import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function PaymentSuccessScreen() {
  const { paymentId, tx_ref, status } = useLocalSearchParams<{
    paymentId?: string;
    tx_ref?: string;
    status?: string;
  }>();

  useEffect(() => {
    if (typeof paymentId !== 'string' || !paymentId.trim()) return;

    const timer = setTimeout(() => {
      router.replace({
        pathname: '/payments/[id]',
        params: {
          id: paymentId,
          ...(typeof tx_ref === 'string' && tx_ref.trim() ? { tx_ref } : {}),
          ...(typeof status === 'string' && status.trim() ? { status } : {}),
        },
      } as never);
    }, 200);

    return () => clearTimeout(timer);
  }, [paymentId, status, tx_ref]);

  if (typeof paymentId !== 'string' || !paymentId.trim()) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-stone-100 px-6">
        <Text className="text-xl font-semibold text-stone-900">Payment return incomplete</Text>
        <Text className="mt-2 text-center text-sm text-stone-600">
          The app did not receive a payment ID from the return link.
        </Text>
        <Pressable
          onPress={() => router.replace('/(tabs)/payments' as never)}
          className="mt-6 rounded-2xl bg-teal-700 px-5 py-4"
        >
          <Text className="font-semibold text-white">Open payments</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 items-center justify-center bg-stone-100 px-6">
      <ActivityIndicator size="large" color="#0f766e" />
      <Text className="mt-5 text-2xl font-semibold text-stone-900">Returning to your payment</Text>
      <Text className="mt-2 text-center text-sm text-stone-600">
        We&apos;re pulling the latest Chapa result and reopening your payment status screen inside the app.
      </Text>
    </SafeAreaView>
  );
}
