import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, Switch, Text, TextInput, View } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { apiFetch } from '@/lib/api';
import { formatStatus } from '@/lib/format';

type SellerEquipmentDetail = {
  id: string;
  title: string;
  description: string;
  category: string;
  condition: string;
  pricePerDay: number | null;
  pricePerWeek: number | null;
  pricePerMonth: number | null;
  deposit: number;
  location: string;
  latitude: number | null;
  longitude: number | null;
  isAvailableForRent: boolean;
  isAvailableForTrial: boolean;
  isAvailableForSale: boolean;
  purchasePrice: number | null;
  status: string;
  adminNotes: string | null;
};

export default function SellerEquipmentDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [item, setItem] = useState<SellerEquipmentDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!id) return;
    try {
      setLoading(true);
      const res = await apiFetch<{ data: SellerEquipmentDetail }>(`/api/seller/equipment/${id}`);
      setItem(res.data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load listing');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  const updateField = <K extends keyof SellerEquipmentDetail>(key: K, value: SellerEquipmentDetail[K]) => {
    setItem((prev) => (prev ? { ...prev, [key]: value } : prev));
  };

  const save = useCallback(async () => {
    if (!item || !id) return;
    try {
      setSaving(true);
      await apiFetch(`/api/seller/equipment/${id}`, {
        method: 'PUT',
        body: {
          title: item.title,
          description: item.description,
          category: item.category,
          condition: item.condition,
          location: item.location,
          latitude: item.latitude,
          longitude: item.longitude,
          pricePerDay: item.pricePerDay ?? 0,
          pricePerWeek: item.pricePerWeek ?? 0,
          pricePerMonth: item.pricePerMonth ?? 0,
          deposit: item.deposit,
          purchasePrice: item.purchasePrice ?? undefined,
          isAvailableForRent: item.isAvailableForRent,
          isAvailableForTrial: item.isAvailableForTrial,
          isAvailableForSale: item.isAvailableForSale,
          status: item.status,
        },
      });
      Alert.alert('Saved', 'Listing updates were saved successfully.');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save listing');
    } finally {
      setSaving(false);
    }
  }, [id, item, load]);

  const remove = useCallback(() => {
    if (!id) return;
    Alert.alert('Delete listing', 'This removes the listing if there are no active rentals. Continue?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            setSaving(true);
            await apiFetch(`/api/seller/equipment/${id}`, { method: 'DELETE' });
            router.replace('/seller/equipment' as never);
          } catch (err) {
            setError(err instanceof Error ? err.message : 'Could not delete listing');
          } finally {
            setSaving(false);
          }
        },
      },
    ]);
  }, [id]);

  if (loading || !item) {
    return (
      <SafeAreaView className="flex-1 bg-stone-100 items-center justify-center">
        <ActivityIndicator size="large" color="#0f766e" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-stone-100">
      <ScrollView contentContainerStyle={{ padding: 20, gap: 16 }}>
        <View className="rounded-3xl bg-white p-5">
          <Text className="text-2xl font-bold text-stone-900">Manage listing</Text>
          <Text className="mt-2 text-sm text-stone-600">Quick mobile edits for status, pricing, and availability. Photo and map-heavy authoring can stay on the web dashboard.</Text>
        </View>

        {item.adminNotes ? (
          <View className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-4">
            <Text className="font-semibold text-amber-900">Admin note</Text>
            <Text className="mt-2 text-sm text-amber-800">{item.adminNotes}</Text>
          </View>
        ) : null}

        {error ? (
          <View className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-4">
            <Text className="font-semibold text-rose-900">{error}</Text>
          </View>
        ) : null}

        <View className="rounded-3xl bg-white p-5">
          <Text className="text-sm font-semibold uppercase tracking-wide text-stone-500">Status</Text>
          <Text className="mt-2 text-lg font-bold text-stone-900">{formatStatus(item.status)}</Text>
          <TextInput
            value={item.title}
            onChangeText={(value) => updateField('title', value)}
            placeholder="Listing title"
            className="mt-5 rounded-3xl border border-stone-200 bg-stone-50 px-4 py-3 text-base text-stone-900"
          />
          <TextInput
            value={item.description}
            onChangeText={(value) => updateField('description', value)}
            placeholder="Description"
            multiline
            className="mt-4 min-h-28 rounded-3xl border border-stone-200 bg-stone-50 px-4 py-3 text-base text-stone-900"
          />
          <TextInput
            value={item.location}
            onChangeText={(value) => updateField('location', value)}
            placeholder="Location label"
            className="mt-4 rounded-3xl border border-stone-200 bg-stone-50 px-4 py-3 text-base text-stone-900"
          />
        </View>

        <View className="rounded-3xl bg-white p-5">
          <Text className="text-lg font-semibold text-stone-900">Pricing</Text>
          {[
            ['pricePerDay', 'Daily rate'],
            ['pricePerWeek', 'Weekly rate'],
            ['pricePerMonth', 'Monthly rate'],
            ['deposit', 'Deposit'],
            ['purchasePrice', 'Buy-out price'],
          ].map(([field, label]) => (
            <TextInput
              key={field}
              value={String((item as any)[field] ?? '')}
              onChangeText={(value) => {
                const num = parseFloat(value);
                updateField(field as keyof SellerEquipmentDetail, value === '' ? null as any : (isNaN(num) ? 0 : num) as any);
              }}
              placeholder={label}
              keyboardType="numeric"
              className="mt-4 rounded-3xl border border-stone-200 bg-stone-50 px-4 py-3 text-base text-stone-900"
            />
          ))}
        </View>

        <View className="rounded-3xl bg-white p-5">
          <Text className="text-lg font-semibold text-stone-900">Availability</Text>
          {[
            ['isAvailableForRent', 'Available for rent'],
            ['isAvailableForTrial', 'Available for trial'],
            ['isAvailableForSale', 'Available for sale'],
          ].map(([field, label]) => (
            <View key={field} className="mt-4 flex-row items-center justify-between">
              <Text className="text-base text-stone-800">{label}</Text>
              <Switch
                value={Boolean((item as any)[field])}
                onValueChange={(value) => updateField(field as keyof SellerEquipmentDetail, value as any)}
                trackColor={{ false: '#d6d3d1', true: '#14b8a6' }}
              />
            </View>
          ))}
        </View>

        <Pressable
          onPress={() => void save()}
          disabled={saving}
          className={`rounded-2xl px-4 py-4 ${saving ? 'bg-stone-300' : 'bg-teal-700'}`}
        >
          <Text className="text-center font-semibold text-white">{saving ? 'Saving...' : 'Save listing changes'}</Text>
        </Pressable>

        <Pressable onPress={remove} disabled={saving} className="rounded-2xl border border-rose-300 bg-white px-4 py-4">
          <Text className="text-center font-semibold text-rose-700">Delete listing</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}
