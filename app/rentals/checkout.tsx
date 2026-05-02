import { Ionicons } from '@expo/vector-icons';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import * as ExpoLinking from 'expo-linking';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/Button';
import { apiFetch } from '@/lib/api';
import { formatDate } from '@/lib/format';
import { useAuth } from '@/store/useAuth';

type EntityCreateResponse = {
  data: {
    id: string;
  };
};

type PaymentInitResponse = {
  data: {
    paymentId: string;
    checkoutUrl: string | null;
    simulation?: boolean;
  };
};

function buildMobilePaymentReturnUrlTemplate() {
  const base = ExpoLinking.createURL('/payment-success');
  return `${base}${base.includes('?') ? '&' : '?'}paymentId=__PAYMENT_ID__`;
}

function atMidday(value: Date) {
  const next = new Date(value);
  next.setHours(12, 0, 0, 0);
  return next;
}

function addDays(value: Date, days: number) {
  const next = atMidday(value);
  next.setDate(next.getDate() + days);
  return next;
}

function formatIsoDate(value: Date) {
  const year = value.getFullYear();
  const month = `${value.getMonth() + 1}`.padStart(2, '0');
  const day = `${value.getDate()}`.padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export default function CheckoutScreen() {
  const { equipmentId, type } = useLocalSearchParams<{ equipmentId: string; type: 'rental' | 'trial' }>();
  const { user } = useAuth();

  const [startDate, setStartDate] = useState(() => addDays(new Date(), 1));
  const [endDate, setEndDate] = useState(() => addDays(new Date(), 2));
  const [activePicker, setActivePicker] = useState<'start' | 'end' | null>(null);
  const [specialRequests, setSpecialRequests] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Auto redirect if not logged in
  if (!user) {
    // In standard flow, this would redirect instantly or show login prompt
    return (
      <SafeAreaView className="flex-1 px-5 items-center justify-center bg-stone-100">
        <Text className="text-xl font-bold mb-4">You need to sign in</Text>
        <Button title="Go to Login" onPress={() => router.replace('/login' as never)} />
      </SafeAreaView>
    );
  }

  async function handleCheckout() {
    if (endDate <= startDate) {
      Alert.alert('Validation Error', 'Please select an end date after the start date.');
      return;
    }

    try {
      setSubmitting(true);

      // Step 1: Create the Entity (Rental or Trial)
      const endpoint = type === 'rental' ? '/api/rentals' : '/api/trials';
      const entity = await apiFetch<EntityCreateResponse>(endpoint, {
        method: 'POST',
        body: {
          equipmentId,
          startDate: formatIsoDate(startDate),
          endDate: formatIsoDate(endDate),
          specialRequests: type === 'rental' ? specialRequests : undefined,
        },
      });

      // Step 2: Initialize Payment for the Entity
      const payment = await apiFetch<PaymentInitResponse>('/api/payments/initialize', {
        method: 'POST',
        body: {
          type,
          entityId: entity.data.id,
          returnUrlTemplate: buildMobilePaymentReturnUrlTemplate(),
        },
      });

      // Step 3: Handle Payment Redirection
      if (payment.data.checkoutUrl) {
        router.push({
          pathname: '/payment-webview',
          params: {
            paymentId: payment.data.paymentId,
            checkoutUrl: payment.data.checkoutUrl,
          },
        } as never);
      } else {
        // Simulation mode
        Alert.alert(
          'Success',
          `Your ${type} has been successfully created.`,
          [{ text: 'View Bookings', onPress: () => router.navigate('/(tabs)/rentals' as never) }]
        );
      }
    } catch (err) {
      Alert.alert('Checkout failed', err instanceof Error ? err.message : 'An error occurred during checkout');
    } finally {
      setSubmitting(false);
    }
  }

  function handleDateChange(event: DateTimePickerEvent, selectedDate?: Date) {
    if (event.type === 'dismissed') {
      setActivePicker(null);
      return;
    }

    if (!selectedDate || !activePicker) return;

    const normalized = atMidday(selectedDate);

    if (activePicker === 'start') {
      setStartDate(normalized);
      if (normalized >= endDate) {
        setEndDate(addDays(normalized, 1));
      }
    } else {
      const minEnd = addDays(startDate, 1);
      setEndDate(normalized < minEnd ? minEnd : normalized);
    }

    if (Platform.OS === 'android') {
      setActivePicker(null);
    }
  }

  const rentalDays = Math.max(
    1,
    Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24))
  );

  return (
    <SafeAreaView className="flex-1 bg-stone-100" edges={['bottom']}>
      <View className="px-5 py-4 border-b border-stone-200 bg-white flex-row items-center gap-3">
        <Ionicons name="cart-outline" size={24} color="#0f766e" />
        <Text className="text-xl font-bold text-stone-900">
          Complete your {type === 'rental' ? 'Rental' : 'Trial'}
        </Text>
      </View>

      <ScrollView contentContainerStyle={{ padding: 20, gap: 24 }}>
        <View className="bg-white rounded-[24px] p-6 border border-stone-100 shadow-sm">
          <Text className="text-sm font-semibold text-stone-500 uppercase tracking-widest mb-4">Select Dates</Text>

          <View className="gap-4">
            <View>
              <Text className="text-xs font-semibold text-stone-600 mb-2 ml-1">START DATE</Text>
              <Pressable
                onPress={() => setActivePicker('start')}
                className="rounded-2xl bg-stone-50 border border-stone-200 px-4 py-4"
              >
                <View className="flex-row items-center justify-between">
                  <View>
                    <Text className="text-base font-semibold text-stone-900">{formatDate(startDate)}</Text>
                    <Text className="mt-1 text-xs text-stone-500">Tap to choose from calendar</Text>
                  </View>
                  <Ionicons name="calendar-outline" size={22} color="#0f766e" />
                </View>
              </Pressable>
            </View>

            <View>
              <Text className="text-xs font-semibold text-stone-600 mb-2 ml-1">END DATE</Text>
              <Pressable
                onPress={() => setActivePicker('end')}
                className="rounded-2xl bg-stone-50 border border-stone-200 px-4 py-4"
              >
                <View className="flex-row items-center justify-between">
                  <View>
                    <Text className="text-base font-semibold text-stone-900">{formatDate(endDate)}</Text>
                    <Text className="mt-1 text-xs text-stone-500">Tap to choose return date</Text>
                  </View>
                  <Ionicons name="calendar-clear-outline" size={22} color="#0f766e" />
                </View>
              </Pressable>
            </View>

            <View className="rounded-2xl border border-teal-100 bg-teal-50 px-4 py-3">
              <Text className="text-xs font-semibold uppercase tracking-widest text-teal-700">Booking length</Text>
              <Text className="mt-1 text-base font-bold text-teal-900">
                {rentalDays} {rentalDays === 1 ? 'day' : 'days'}
              </Text>
            </View>
          </View>

          {activePicker ? (
            <View className="mt-4 rounded-2xl border border-stone-200 bg-white px-2 py-2">
              <DateTimePicker
                value={activePicker === 'start' ? startDate : endDate}
                mode="date"
                display={Platform.OS === 'ios' ? 'inline' : 'calendar'}
                minimumDate={activePicker === 'start' ? addDays(new Date(), 0) : addDays(startDate, 1)}
                onChange={handleDateChange}
              />
              {Platform.OS === 'ios' ? (
                <Pressable
                  onPress={() => setActivePicker(null)}
                  className="mx-3 mb-2 mt-1 rounded-xl bg-teal-700 px-4 py-3"
                >
                  <Text className="text-center font-semibold text-white">Done</Text>
                </Pressable>
              ) : null}
            </View>
          ) : null}
        </View>

        {type === 'rental' && (
          <View className="bg-white rounded-[24px] p-6 border border-stone-100 shadow-sm">
            <Text className="text-sm font-semibold text-stone-500 uppercase tracking-widest mb-4">Special Requests</Text>
            <TextInput
              value={specialRequests}
              onChangeText={setSpecialRequests}
              placeholder="e.g. Include specific attachments, exact pickup time..."
              multiline
              numberOfLines={3}
              className="rounded-2xl bg-stone-50 border border-stone-200 px-4 py-3 text-stone-900 min-h-[80px]"
              textAlignVertical="top"
            />
          </View>
        )}

        <View className="bg-teal-50 rounded-[24px] p-5 border border-teal-100 mt-2">
          <View className="flex-row items-start gap-3">
            <Ionicons name="information-circle-outline" size={20} color="#0f766e" className="mt-0.5" />
            <Text className="text-teal-800 text-sm leading-5 flex-1">
              By continuing to secure checkout, you agree to the EquipRent terms of service.
              Your payment will be securely held in escrow until the equipment is handed over.
            </Text>
          </View>
        </View>
      </ScrollView>

      <View className="absolute bottom-0 w-full bg-white border-t border-stone-200 px-5 py-4 pb-8">
        <Button
          title="Proceed to Payment"
          onPress={handleCheckout}
          isLoading={submitting}
        />
      </View>
    </SafeAreaView>
  );
}
