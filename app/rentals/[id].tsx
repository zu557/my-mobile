import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { HandoffGenerator } from '@/components/HandoffGenerator';
import { HandoffScanner } from '@/components/HandoffScanner';

import { apiFetch, imageUrl } from '@/lib/api';
import { formatDate, formatMoney, formatStatus } from '@/lib/format';
import { useAuth } from '@/store/useAuth';

type RentalDetail = {
  id: string;
  status: string;
  startDate: string;
  endDate: string;
  totalCost: number;
  deposit: number;
  renterId: string;
  statusMeta?: {
    label?: string;
    description?: string;
  };
  equipment: {
    id: string;
    title: string;
    description: string;
    images: string[];
    location: string;
    ownerId: string;
    owner: {
      firstName: string;
      lastName: string;
      email: string;
      phone?: string | null;
    };
  };
  payments: Array<{
    id: string;
    amount: number;
    status: string;
    createdAt: string;
  }>;
};

export default function RentalDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { token, user } = useAuth();
  const [rental, setRental] = useState<RentalDetail | null>(null);
  const [extensionRequest, setExtensionRequest] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showScanner, setShowScanner] = useState(false);
  const [showGenerator, setShowGenerator] = useState<'delivery' | 'return' | null>(null);

  const load = useCallback(async () => {
    if (!id || !token) return;
    try {
      setLoading(true);
      const res = await apiFetch<{ data: RentalDetail }>(`/api/rentals/${id}`, { token });
      setRental(res.data);

      if (user?.role === 'SELLER' && res.data.status === 'ACTIVE') {
        try {
          const extRes = await apiFetch<any>('/api/seller/extension-requests', { token });
          if (extRes.success && extRes.data?.requests) {
            const pendingReq = extRes.data.requests.find((r: any) => r.rentalId === id);
            if (pendingReq) setExtensionRequest(pendingReq);
          }
        } catch (e) { }
      }
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load rental');
    } finally {
      setLoading(false);
    }
  }, [id, token, user?.role]);

  useEffect(() => {
    void load();
  }, [load]);

  if (!token) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-stone-100 px-5">
        <Text className="text-center text-stone-600">Sign in to view rental details.</Text>
        <Pressable onPress={() => router.push('/login' as never)} className="mt-4 rounded-2xl bg-teal-700 px-4 py-3">
          <Text className="font-semibold text-white">Sign in</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  const handleExtensionAction = async (action: 'approve' | 'reject') => {
    if (!extensionRequest) return;
    try {
      const res = await apiFetch<any>(`/api/extension-requests/${extensionRequest.id}`, {
        method: 'PUT',
        body: { action }
      });
      if (res.success) {
        Alert.alert('Success', `Extension request ${action}d successfully`);
        setExtensionRequest(null);
        void load();
      }
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Action failed');
    }
  };

  if (loading) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-stone-100">
        <Text className="text-stone-600">Loading rental...</Text>
      </SafeAreaView>
    );
  }

  if (!rental) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-stone-100 px-5">
        <Text className="text-lg font-semibold text-stone-900">Could not load rental</Text>
        <Text className="mt-2 text-center text-stone-600">{error}</Text>
      </SafeAreaView>
    );
  }

  const canConfirmStart = rental.status === 'ACTIVE' || rental.status === 'EXTENDED';

  return (
    <SafeAreaView className="flex-1 bg-stone-100">
      <ScrollView contentContainerStyle={{ padding: 20, gap: 24 }}>
        <Image source={{ uri: imageUrl(rental.equipment.images?.[0]) }} style={{ width: '100%', height: 240, borderRadius: 24 }} contentFit="cover" />

        <View className="rounded-[24px] bg-white p-6 border border-stone-100 shadow-sm">
          <View className="flex-row items-start justify-between gap-3">
            <View className="flex-1">
              <Text className="text-2xl font-bold text-stone-900">{rental.equipment.title}</Text>
              <Text className="mt-2 text-sm text-stone-600">{rental.equipment.location}</Text>
            </View>
            <View className="rounded-full bg-stone-100 px-3 py-1">
              <Text className="text-xs font-semibold text-stone-700">{formatStatus(rental.status)}</Text>
            </View>
          </View>
          <Text className="mt-4 text-sm leading-6 text-stone-700">{rental.statusMeta?.description || rental.equipment.description}</Text>
          <View className="mt-4 gap-2">
            <Text className="text-sm text-stone-600">Start: {formatDate(rental.startDate)}</Text>
            <Text className="text-sm text-stone-600">End: {formatDate(rental.endDate)}</Text>
            <Text className="text-sm text-stone-600">Rental total: {formatMoney(rental.totalCost)}</Text>
            <Text className="text-sm text-stone-600">Deposit: {formatMoney(rental.deposit)}</Text>
            <Text className="text-sm text-stone-600">
              Seller: {rental.equipment.owner.firstName} {rental.equipment.owner.lastName}
            </Text>
          </View>
        </View>

        <View className="rounded-[24px] bg-white p-6 border border-stone-100 shadow-sm">
          <Text className="text-lg font-semibold text-stone-900">Actions</Text>
          <Text className="mt-2 text-sm text-stone-600">These buttons use the same rental endpoints as the web app.</Text>
          <View className="mt-4 gap-3">
            {user?.id === rental.renterId && canConfirmStart && (
              <Pressable onPress={() => setShowGenerator('delivery')} className="rounded-2xl bg-teal-700 px-4 py-4">
                <Text className="text-center font-semibold text-white">Generate Delivery QR</Text>
              </Pressable>
            )}
            {user?.id === rental.equipment.ownerId && canConfirmStart && (
              <Pressable onPress={() => setShowScanner(true)} className="rounded-2xl bg-teal-700 px-4 py-4">
                <Text className="text-center font-semibold text-white">Scan Buyer's QR</Text>
              </Pressable>
            )}

            {(rental.status === 'RETURN_REQUESTED' || rental.status === 'RETURN_ACKNOWLEDGED') && user?.id === rental.equipment.ownerId && (
              <Pressable onPress={() => setShowGenerator('return')} className="rounded-2xl bg-teal-700 px-4 py-4">
                <Text className="text-center font-semibold text-white">Generate Return QR</Text>
              </Pressable>
            )}
            {(rental.status === 'RETURN_REQUESTED' || rental.status === 'RETURN_ACKNOWLEDGED') && user?.id === rental.renterId && (
              <Pressable onPress={() => setShowScanner(true)} className="rounded-2xl bg-teal-700 px-4 py-4">
                <Text className="text-center font-semibold text-white">Scan Seller's QR</Text>
              </Pressable>
            )}

            <Pressable
              disabled={acting || !canConfirmStart}
              onPress={async () => {
                try {
                  setActing(true);
                  await apiFetch(`/api/rentals/${rental.id}`, {
                    method: 'PUT',
                    token,
                    body: { action: 'confirm_start_delivery' },
                  });
                  Alert.alert('Delivery confirmed', 'Your rental has been marked as received.');
                  await load();
                } catch (err) {
                  Alert.alert('Action failed', err instanceof Error ? err.message : 'Could not update rental');
                } finally {
                  setActing(false);
                }
              }}
              className={`rounded-2xl px-4 py-4 ${canConfirmStart ? 'bg-stone-300' : 'bg-stone-200'}`}
            >
              <Text className="text-center font-semibold text-stone-900">Manual Fallback Confirm</Text>
            </Pressable>

            {user?.role === 'BUYER' && user?.id === rental.renterId && (
              <Pressable
                onPress={() => router.push(`/rentals/${rental.id}/raise-dispute` as never)}
                className="rounded-2xl border border-rose-300 bg-rose-50 px-4 py-4 mt-2"
              >
                <Text className="text-center font-semibold text-rose-900">Report Issue & Raise Dispute</Text>
              </Pressable>
            )}

            {user?.role === 'BUYER' && user?.id === rental.renterId && rental.status === 'ACTIVE' && (
              <Pressable
                onPress={() => router.push(`/rentals/${rental.id}/extend` as never)}
                className="rounded-2xl border border-teal-300 bg-teal-50 px-4 py-4 mt-2"
              >
                <Text className="text-center font-semibold text-teal-900">Request Extension</Text>
              </Pressable>
            )}

            {extensionRequest && (
              <View className="rounded-2xl border border-amber-300 bg-amber-50 p-4 mt-2 gap-3">
                <Text className="font-bold text-amber-900 text-base">Extension Requested</Text>
                <Text className="text-sm text-amber-800 leading-snug">
                  The renter has requested to extend this rental by <Text className="font-bold">{extensionRequest.requestedDays}</Text> days. Additional payout: <Text className="font-bold">{extensionRequest.additionalCost} ETB</Text>.
                  {extensionRequest.reason ? `\n\nReason: ${extensionRequest.reason}` : ''}
                </Text>
                <View className="flex-row gap-3 mt-2">
                  <Pressable
                    onPress={() => handleExtensionAction('reject')}
                    className="flex-1 rounded-xl bg-white border border-rose-300 py-3"
                  >
                    <Text className="text-center font-bold text-rose-700">Reject</Text>
                  </Pressable>
                  <Pressable
                    onPress={() => handleExtensionAction('approve')}
                    className="flex-1 rounded-xl bg-teal-600 py-3 border border-teal-700"
                  >
                    <Text className="text-center font-bold text-white">Approve</Text>
                  </Pressable>
                </View>
              </View>
            )}

            <Pressable onPress={() => router.push({ pathname: '/equipment/[id]', params: { id: rental.equipment.id } } as never)} className="rounded-2xl border border-stone-300 px-4 py-4">
              <Text className="text-center font-semibold text-stone-900">Open listing</Text>
            </Pressable>
          </View>
        </View>

        <View className="rounded-[24px] bg-white p-6 border border-stone-100 shadow-sm">
          <Text className="text-lg font-semibold text-stone-900">Payments</Text>
          <View className="mt-4 gap-3">
            {rental.payments.map((payment) => (
              <Pressable
                key={payment.id}
                onPress={() => router.push({ pathname: '/payments/[id]', params: { id: payment.id } } as never)}
                className="rounded-2xl border border-stone-200 px-4 py-4"
              >
                <View className="flex-row items-center justify-between gap-3">
                  <View className="flex-1">
                    <Text className="font-semibold text-stone-900">{formatMoney(payment.amount)}</Text>
                    <Text className="mt-1 text-sm text-stone-500">{formatDate(payment.createdAt)}</Text>
                  </View>
                  <Text className="text-xs font-semibold text-stone-700">{formatStatus(payment.status)}</Text>
                </View>
              </Pressable>
            ))}
          </View>
        </View>
      </ScrollView>

      <Modal visible={showScanner} animationType="slide">
        <HandoffScanner
          onCancel={() => setShowScanner(false)}
          onScanned={(data, msg) => {
            setShowScanner(false);
            Alert.alert('Scan Successful', msg);
            void load();
          }}
        />
      </Modal>

      <Modal visible={!!showGenerator} animationType="slide">
        {showGenerator && (
          <HandoffGenerator
            type={showGenerator}
            rentalId={rental.id}
            onCancel={() => setShowGenerator(null)}
          />
        )}
      </Modal>
    </SafeAreaView>
  );
}
