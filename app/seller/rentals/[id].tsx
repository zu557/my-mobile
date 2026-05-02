import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, Text, View, Pressable, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';

import { apiFetch, imageUrl } from '@/lib/api';
import { formatDate, formatMoney, formatStatus } from '@/lib/format';
import { Button } from '@/components/ui/Button';

type RentalDetail = {
  id: string;
  status: string;
  startDate: string;
  endDate: string;
  totalCost: number;
  deposit: number;
  equipment: {
    id: string;
    title: string;
    images: string[];
    location: string;
  };
  renter: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
  returnHandoff?: {
    buyerInitiatedAt?: string;
    buyerConfirmedDeliveryAt?: string;
    sellerConfirmedReceiptAt?: string;
  };
};

export default function SellerRentalDetailScreen() {
  const { id } = useLocalSearchParams();
  const [rental, setRental] = useState<RentalDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notes, setNotes] = useState('');

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const res = await apiFetch<{ data: RentalDetail }>(`/api/rentals/${id}`);
      setRental(res.data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load rental detail');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  const runAction = async (action: 'approve' | 'reject' | 'confirm_receipt') => {
    try {
      setActionLoading(true);
      await apiFetch(`/api/rentals/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ action, notes }),
      });
      Alert.alert('Success', `Action ${action.replace(/_/g, ' ')} completed successfully`);
      setNotes('');
      void load();
    } catch (err) {
      Alert.alert('Error', err instanceof Error ? err.message : 'Action failed');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-stone-50">
        <ActivityIndicator size="large" color="#0f766e" />
      </View>
    );
  }

  if (error || !rental) {
    return (
      <SafeAreaView className="flex-1 bg-stone-50 px-5 justify-center">
        <View className="items-center">
          <Ionicons name="alert-circle-outline" size={64} color="#ef4444" />
          <Text className="mt-4 text-lg font-bold text-stone-900">{error || 'Rental not found'}</Text>
          <Button title="Go back" onPress={() => router.back()} className="mt-6 w-full" />
        </View>
      </SafeAreaView>
    );
  }

  const handoff = rental.returnHandoff ?? {};

  return (
    <SafeAreaView className="flex-1 bg-stone-50">
      <ScrollView className="flex-1" contentContainerStyle={{ paddingBottom: 40 }}>
        {/* Header */}
        <View className="px-5 pt-4 flex-row items-center justify-between">
          <Pressable onPress={() => router.back()} className="w-10 h-10 items-center justify-center rounded-full bg-white border border-stone-200">
            <Ionicons name="arrow-back" size={20} color="#1c1917" />
          </Pressable>
          <Text className="text-lg font-bold text-stone-900">Rental Details</Text>
          <View className="w-10" />
        </View>

        {/* Equipment Card */}
        <View className="mt-6 mx-5 overflow-hidden rounded-[32px] bg-white border border-stone-100 shadow-sm">
          <Image source={{ uri: imageUrl(rental.equipment.images?.[0]) }} style={{ width: '100%', height: 240 }} contentFit="cover" />
          <View className="p-6">
            <View className="flex-row items-center gap-2 mb-2">
              <View className="px-2.5 py-1 rounded-full bg-teal-50">
                <Text className="text-[10px] font-bold text-teal-700 uppercase tracking-widest">{formatStatus(rental.status)}</Text>
              </View>
            </View>
            <Text className="text-2xl font-bold text-stone-900">{rental.equipment.title}</Text>
            <View className="mt-4 gap-3">
              <View className="flex-row items-center gap-2">
                <Ionicons name="calendar-outline" size={16} color="#78716c" />
                <Text className="text-sm text-stone-600">{formatDate(rental.startDate)} - {formatDate(rental.endDate)}</Text>
              </View>
              <View className="flex-row items-center gap-2">
                <Ionicons name="location-outline" size={16} color="#78716c" />
                <Text className="text-sm text-stone-600">{rental.equipment.location}</Text>
              </View>
              <View className="flex-row items-center gap-2">
                <Ionicons name="person-outline" size={16} color="#78716c" />
                <Text className="text-sm text-stone-600">Renter: {rental.renter.firstName} {rental.renter.lastName}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Financial Details */}
        <View className="mt-6 mx-5 p-6 rounded-[32px] bg-white border border-stone-100 shadow-sm">
          <Text className="text-xs font-bold text-stone-400 uppercase tracking-[2px] mb-4">Financial Summary</Text>
          <View className="gap-3">
            <View className="flex-row justify-between items-center">
              <Text className="text-stone-500">Rental Total</Text>
              <Text className="text-lg font-bold text-stone-900">{formatMoney(rental.totalCost)}</Text>
            </View>
            <View className="flex-row justify-between items-center">
              <Text className="text-stone-500">Security Deposit</Text>
              <Text className="text-base font-semibold text-stone-700">{formatMoney(rental.deposit)}</Text>
            </View>
          </View>
        </View>

        {/* Actions Section */}
        <View className="mt-6 mx-5 p-6 rounded-[32px] bg-white border border-stone-100 shadow-sm">
          <Text className="text-xs font-bold text-stone-400 uppercase tracking-[2px] mb-4">Management Actions</Text>
          
          {rental.status === 'PENDING' && (
            <View className="gap-3">
              <TextInput
                placeholder="Optional notes for the renter"
                value={notes}
                onChangeText={setNotes}
                className="w-full bg-stone-50 border border-stone-100 rounded-2xl px-4 py-3 text-sm min-h-[80px]"
                multiline
              />
              <View className="flex-row gap-3">
                <Button 
                  title="Approve" 
                  variant="primary" 
                  onPress={() => void runAction('approve')} 
                  isLoading={actionLoading}
                  className="flex-1"
                />
                <Button 
                  title="Reject" 
                  variant="outline" 
                  onPress={() => void runAction('reject')} 
                  isLoading={actionLoading}
                  className="flex-1"
                />
              </View>
            </View>
          )}

          {(rental.status === 'ACTIVE' || rental.status === 'EXTENDED') && (
            <View className="gap-4">
              <Text className="text-sm text-stone-600 leading-5">
                The rental is currently in progress. You can scan the buyer's delivery QR or show your return QR once the equipment is returned.
              </Text>
              <Button 
                title="Scan Delivery QR" 
                variant="primary" 
                onPress={() => router.push(`/handoff/rentals/${rental.id}/delivery/scan` as never)}
                isLoading={false}
              />
            </View>
          )}

          {(rental.status === 'RETURN_REQUESTED' || rental.status === 'RETURN_ACKNOWLEDGED') && (
            <View className="gap-4">
              <Text className="text-sm text-stone-600 leading-5">
                The renter has requested to return the equipment. Please confirm receipt once you physically have the item.
              </Text>
              <TextInput
                placeholder="Condition notes..."
                value={notes}
                onChangeText={setNotes}
                className="w-full bg-stone-50 border border-stone-100 rounded-2xl px-4 py-3 text-sm min-h-[80px]"
                multiline
              />
              <Button 
                title="Confirm Receipt" 
                variant="primary" 
                onPress={() => void runAction('confirm_receipt')} 
                isLoading={actionLoading}
              />
              <Button 
                title="Show Return QR" 
                variant="outline" 
                onPress={() => router.push(`/handoff/rentals/${rental.id}/return/qr` as never)}
                isLoading={false}
              />
            </View>
          )}

          {rental.status === 'COMPLETED' && (
            <View className="items-center py-4">
              <Ionicons name="checkmark-circle" size={48} color="#059669" />
              <Text className="mt-2 text-base font-bold text-emerald-700">Rental Completed</Text>
              <Text className="mt-1 text-sm text-stone-500 text-center">Escrow has been settled and funds are distributed.</Text>
            </View>
          )}
        </View>

        {/* Help Link */}
        <Pressable 
          onPress={() => router.push(`/seller/messages?with=${rental.renter.id}` as never)}
          className="mt-6 mx-5 flex-row items-center justify-center gap-2 p-4 rounded-[24px] bg-stone-100"
        >
          <Ionicons name="chatbubble-outline" size={18} color="#44403c" />
          <Text className="font-bold text-stone-700 uppercase tracking-widest text-xs">Message Renter</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}
