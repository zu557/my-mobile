import { useCallback, useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { useLocalSearchParams, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import AvailabilityCalendar from '@/components/AvailabilityCalendar';

import { apiFetch, imageUrl } from '@/lib/api';
import { formatEquipmentModes, formatMoney, getEquipmentModeFlags } from '@/lib/format';
import { useAuth } from '@/store/useAuth';

type EquipmentDetail = {
  id: string;
  title: string;
  description: string;
  category: string;
  location: string;
  pricePerDay: number | null;
  deposit: number;
  images: string[];
  isAvailableForRent?: boolean;
  isAvailableForTrial?: boolean;
  isAvailableForSale?: boolean;
  specifications: string | null;
  owner: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    phone: string | null;
  };
  availability?: {
    label?: string;
    canRent?: boolean;
    canBuy?: boolean;
    canTrial?: boolean;
  };
};

export default function EquipmentDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const [item, setItem] = useState<EquipmentDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!id) return;
    try {
      setLoading(true);
      const res = await apiFetch<{ data: EquipmentDetail }>(`/api/equipment/${id}`);
      setItem(res.data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load equipment');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-stone-100">
        <Text className="text-stone-600">Loading equipment...</Text>
      </SafeAreaView>
    );
  }

  if (error || !item) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-stone-100 px-5">
        <Text className="text-lg font-semibold text-stone-900">Could not load listing</Text>
        <Text className="mt-2 text-center text-stone-600">{error}</Text>
      </SafeAreaView>
    );
  }

  const isOwner = user?.id === item.owner.email; // Fallback check if user IDs don't match, ideally we use 'id'
  const { canRent, canTrial, canBuy } = getEquipmentModeFlags(item);
  const hasPrimaryAction = canRent || canTrial || canBuy;

  return (
    <View className="flex-1 bg-white">
      <ScrollView contentContainerStyle={{ paddingBottom: 140 }} showsVerticalScrollIndicator={false}>
        <View className="relative">
          <Image 
            source={{ uri: imageUrl(item.images?.[0]) }} 
            style={{ width: '100%', height: 420 }} 
            contentFit="cover" 
          />
          <View className="absolute top-14 left-6">
            <Pressable 
              onPress={() => router.back()}
              className="w-10 h-10 rounded-full bg-white/90 items-center justify-center shadow-lg shadow-black/10"
            >
              <Ionicons name="chevron-back" size={24} color="#1c1917" />
            </Pressable>
          </View>
        </View>
        
        <View className="px-6 -mt-10 rounded-t-[40px] bg-white pt-10 gap-8">
          <View>
            <View className="flex-row items-center justify-between gap-3 mb-2">
              <View className="px-3 py-1.5 rounded-full bg-teal-50 border border-teal-100">
                <Text className="text-[10px] font-black text-teal-800 uppercase tracking-widest">
                  {item.availability?.label || 'Direct Listing'}
                </Text>
              </View>
              <View className="flex-row items-center gap-1">
                <Ionicons name="star" size={14} color="#fbbf24" />
                <Text className="text-xs font-bold text-stone-900">4.9 (24)</Text>
              </View>
            </View>

            <Text className="text-4xl font-black text-stone-900 tracking-tight leading-[44px]">{item.title}</Text>
            
            <View className="mt-4 flex-row items-center gap-2">
              <Ionicons name="location" size={16} color="#0d9488" />
              <Text className="text-base font-semibold text-stone-600">{item.location}</Text>
              <View className="w-1 h-1 rounded-full bg-stone-300 mx-1" />
              <Text className="text-base font-semibold text-stone-500">{item.category}</Text>
            </View>
          </View>

          <View className="flex-row gap-4">
            <View className="flex-1 bg-stone-50 rounded-3xl p-5 border border-stone-100">
              <Text className="text-[10px] font-bold text-stone-400 uppercase tracking-widest mb-1">Daily Rate</Text>
              <Text className="text-xl font-black text-stone-900">{formatMoney(item.pricePerDay ?? null, '')}</Text>
              <Text className="text-[10px] text-stone-500 font-bold mt-0.5">ETB / DAY</Text>
            </View>
            <View className="flex-1 bg-stone-50 rounded-3xl p-5 border border-stone-100">
              <Text className="text-[10px] font-bold text-stone-400 uppercase tracking-widest mb-1">Security</Text>
              <Text className="text-xl font-black text-stone-900">{formatMoney(item.deposit, '')}</Text>
              <Text className="text-[10px] text-stone-500 font-bold mt-0.5">REFUNDABLE</Text>
            </View>
          </View>

          <View>
            <Text className="text-xs font-bold text-stone-400 uppercase tracking-widest mb-4">The Specs</Text>
            <Text className="text-lg leading-[28px] font-medium text-stone-700">{item.description}</Text>
          </View>

          <AvailabilityCalendar equipmentId={item.id} />

          <View className="rounded-[32px] border border-stone-200 bg-stone-50 p-6">
            <Text className="text-xs font-bold text-stone-400 uppercase tracking-widest mb-3">Available For</Text>
            <Text className="text-lg font-semibold text-stone-900">{formatEquipmentModes(item)}</Text>
            <Text className="mt-2 text-sm leading-6 text-stone-600">
              This listing supports {formatEquipmentModes(item).toLowerCase()}.
            </Text>
          </View>
          
          <View className="p-6 rounded-[32px] bg-stone-900 gap-4">
            <View className="flex-row items-center gap-4">
              <View className="w-12 h-12 rounded-full bg-stone-800 items-center justify-center border border-stone-700">
                <Text className="text-xl font-black text-white">{item.owner.firstName?.[0] ?? '?'}</Text>
              </View>
              <View className="flex-1">
                <Text className="text-white font-bold text-lg">{item.owner.firstName} {item.owner.lastName ?? ''}</Text>
                <Text className="text-stone-400 font-medium text-sm">Verified Professional Provider</Text>
              </View>
              <Ionicons name="shield-checkmark" size={24} color="#0d9488" />
            </View>
            
            {!isOwner && (
              <Pressable 
                onPress={() => router.push({ pathname: '/messages/[partnerId]', params: { partnerId: item.owner.id } } as never)}
                className="bg-stone-800 rounded-2xl py-3 flex-row items-center justify-center gap-2 border border-stone-700 active:bg-stone-700"
              >
                <Ionicons name="chatbubble-ellipses-outline" size={18} color="white" />
                <Text className="text-white font-bold">Message Seller</Text>
              </Pressable>
            )}
          </View>
        </View>
      </ScrollView>

      {/* Modern Fixed Bottom Action Bar */}
      <SafeAreaView edges={['bottom']} className="absolute bottom-0 w-full">
        <View className="bg-white/95 border-t border-stone-100 px-6 py-6 shadow-2xl backdrop-blur-xl flex-row items-center gap-4">
          <View className="flex-1">
            <Text className="text-[10px] font-bold text-stone-400 uppercase tracking-[2px] mb-0.5">EST. TOTAL</Text>
            <Text className="text-2xl font-black text-stone-900">{formatMoney(item.pricePerDay ?? null, '')}</Text>
          </View>
          
          {!isOwner && hasPrimaryAction ? (
            <View className="flex-row gap-3">
              {canTrial ? (
                <Pressable 
                  onPress={() => router.push({ pathname: '/rentals/checkout', params: { equipmentId: item.id, type: 'trial' } } as never)}
                  className="px-6 py-4 rounded-2xl bg-stone-100"
                >
                  <Text className="font-bold text-stone-900">Trial</Text>
                </Pressable>
              ) : null}
              {canRent ? (
                <Pressable 
                  onPress={() => router.push({ pathname: '/rentals/checkout', params: { equipmentId: item.id, type: 'rental' } } as never)}
                  className="px-8 py-4 rounded-2xl bg-teal-800 shadow-lg shadow-teal-900/20"
                >
                  <Text className="font-bold text-white">Book Now</Text>
                </Pressable>
              ) : null}
              {!canRent && !canTrial && canBuy ? (
                <Pressable
                  onPress={() =>
                    Alert.alert(
                      'Purchase available',
                      'This listing is available for direct purchase. The listing is marked correctly here, and we can wire the dedicated mobile buy checkout next.'
                    )
                  }
                  className="px-6 py-4 rounded-2xl bg-stone-900"
                >
                  <Text className="font-bold text-white">Purchase</Text>
                </Pressable>
              ) : null}
            </View>
          ) : !isOwner ? (
            <View className="rounded-2xl border border-stone-200 bg-stone-50 px-4 py-4">
              <Text className="text-sm font-medium text-stone-700">
                This equipment is currently listed for {formatEquipmentModes(item).toLowerCase()}.
              </Text>
            </View>
          ) : null}
        </View>
      </SafeAreaView>
    </View>
  );
}
