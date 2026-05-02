import { imageUrl } from '@/lib/api';
import { getEquipmentModeBadges } from '@/lib/format';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Pressable, Text, View, StyleProp, ViewStyle } from 'react-native';

export type EquipmentRow = {
  id: string;
  title: string;
  category: string;
  location: string;
  pricePerDay: number | null;
  deposit: number;
  images: string[];
  isAvailableForRent?: boolean;
  isAvailableForTrial?: boolean;
  isAvailableForSale?: boolean;
  availability?: {
    state: 'AVAILABLE' | 'RENTED' | 'TRIALED' | 'SOLD_OUT';
    until: string | null;
    mode: 'rent' | 'trial' | 'sale' | null;
  };
  owner: {
    firstName: string;
    lastName: string;
    rating?: number | null;
  };
};

interface EquipmentCardProps {
  item: EquipmentRow;
  onPress: () => void;
  containerStyle?: StyleProp<ViewStyle>;
}

function formatEtb(value: any) {
  const num = typeof value === 'string' ? parseFloat(value) : value;
  if (num == null || isNaN(num)) return 'Price on request';
  return `${num.toLocaleString()} ETB/day`;
}

export function EquipmentCard({ item, onPress, containerStyle }: EquipmentCardProps) {
  const modeBadges = getEquipmentModeBadges(item);

  return (
    <View style={containerStyle}>
      <Pressable
        onPress={onPress}
        className="overflow-hidden rounded-[32px] border border-stone-100 bg-white"
        style={{ shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.03, shadowRadius: 12, elevation: 2 }}
      >
        <Image
          source={{ uri: imageUrl(item.images?.[0]) }}
          style={{ width: '100%', height: 240 }}
          contentFit="cover"
        />
        <View className="absolute left-4 top-4 flex-row flex-wrap gap-2">
          {modeBadges.map((badge) => (
            <View
              key={badge}
              className={`rounded-full px-3 py-1 ${
                badge === 'Rent'
                  ? 'bg-white/95 border border-white'
                  : badge === 'Trial'
                    ? 'bg-emerald-100 border border-emerald-200'
                    : 'bg-amber-100 border border-amber-200'
              }`}
            >
              <Text
                className={`text-[10px] font-black uppercase tracking-widest ${
                  badge === 'Rent'
                    ? 'text-teal-800'
                    : badge === 'Trial'
                      ? 'text-emerald-900'
                      : 'text-amber-950'
                }`}
              >
                {badge}
              </Text>
            </View>
          ))}
        </View>

        {/* Current Availability Status Overlay */}
        {item.availability?.state && item.availability.state !== 'AVAILABLE' && (
          <View className="absolute bottom-4 right-4 bg-stone-900/80 px-3 py-1.5 rounded-xl backdrop-blur-md border border-white/10">
            <View className="flex-row items-center gap-1.5">
              <View className={`w-1.5 h-1.5 rounded-full ${
                item.availability.state === 'RENTED' ? 'bg-rose-500' : 'bg-indigo-500'
              }`} />
              <Text className="text-[10px] font-black text-white uppercase tracking-widest">
                {item.availability.state === 'RENTED' ? 'Currently Rented' : 'Under Trial'}
              </Text>
            </View>
          </View>
        )}
        <View className="p-6">
          <View className="flex-row items-start justify-between gap-3">
            <View className="flex-1">
              <Text className="text-xl font-bold text-stone-900 tracking-tight">{item.title}</Text>
              <Text className="mt-1 text-sm font-semibold text-teal-700">{item.category}</Text>
            </View>
            {item.availability?.state && item.availability.state !== 'AVAILABLE' && (
              <View 
                className={`rounded-full px-3 py-1 border ${
                  item.availability.state === 'RENTED' 
                    ? 'bg-rose-50 border-rose-100' 
                    : item.availability.state === 'TRIALED'
                      ? 'bg-indigo-50 border-indigo-100'
                      : 'bg-stone-50 border-stone-100'
                }`}
              >
                <Text 
                  className={`text-[10px] font-black uppercase tracking-widest ${
                    item.availability.state === 'RENTED' 
                      ? 'text-rose-700' 
                      : item.availability.state === 'TRIALED'
                        ? 'text-indigo-700'
                        : 'text-stone-700'
                  }`}
                >
                  {item.availability.state === 'RENTED' ? 'Rented' : item.availability.state === 'TRIALED' ? 'Trial' : 'Sold'}
                </Text>
              </View>
            )}
            {item.availability?.state === 'AVAILABLE' && (
              <View className="rounded-full bg-teal-50 px-3 py-1 border border-teal-100">
                <Text className="text-[10px] font-black text-teal-800 uppercase tracking-widest">
                  Available
                </Text>
              </View>
            )}
          </View>

          <View className="mt-3 flex-row items-center gap-1.5">
            <Ionicons name="location" size={14} color="#0d9488" />
            <Text className="text-sm font-medium text-stone-500">{item.location}</Text>
          </View>

          <View className="mt-6 flex-row items-end justify-between pt-4 border-t border-stone-50">
            <View>
              <Text className="text-[10px] font-bold text-stone-400 uppercase tracking-widest">Daily rate</Text>
              <Text className="mt-1 text-xl font-black text-stone-900">{formatEtb(item.pricePerDay)}</Text>
            </View>
            <View className="items-end">
              <Text className="text-[10px] font-bold text-stone-400 uppercase tracking-widest">Deposit</Text>
              <Text className="mt-1 text-sm font-bold text-stone-700">
                {item.deposit?.toLocaleString?.() ?? 0} ETB
              </Text>
            </View>
          </View>
        </View>
      </Pressable>
    </View>
  );
}
