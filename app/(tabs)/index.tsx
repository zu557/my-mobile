import React, { useCallback, useState } from 'react';
import { View, Text, FlatList, Pressable, TextInput, ActivityIndicator, RefreshControl, Dimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useAuth } from '@/store/useAuth';
import { apiFetch } from '@/lib/api';
import { EquipmentCard, EquipmentRow } from '@/components/ui/EquipmentCard';

const { width } = Dimensions.get('window');
const PAGE_SIZE = 8;

const FEATURES = [
  { title: 'Verified Owners', desc: 'Trust-vetted providers only.', icon: 'shield-checkmark', color: '#0f766e' },
  { title: 'Secure Escrow', desc: 'Payments held until delivery.', icon: 'lock-closed', color: '#059669' },
  { title: 'Try Before Buy', desc: 'Book a 2-hour field trial.', icon: 'flask', color: '#d97706' },
  { title: 'Support 24/7', desc: 'We help solve any dispute.', icon: 'headset', color: '#e11d48' },
];

export default function LandingMarketplaceScreen() {
  const { user } = useAuth();
  const [equipment, setEquipment] = useState<EquipmentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [query, setQuery] = useState('');
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });

  const load = useCallback(async (pageToLoad = 1, mode: 'load' | 'refresh' | 'append' = 'load') => {
    try {
      if (mode === 'load') setLoading(true);
      if (mode === 'refresh') setRefreshing(true);
      if (mode === 'append') setLoadingMore(true);

      const params = new URLSearchParams({
        limit: String(PAGE_SIZE),
        page: String(pageToLoad),
      });
      if (query.trim()) params.set('search', query.trim());

      const res = await apiFetch<{
        data: {
          equipment: EquipmentRow[];
          pagination: { page: number; totalPages: number; total: number };
        };
      }>(`/api/equipment?${params.toString()}`);

      const rows = res.data.equipment ?? [];
      setEquipment((current) => (mode === 'append' ? [...current, ...rows] : rows));
      setPagination(res.data.pagination ?? { page: pageToLoad, totalPages: 1, total: rows.length });
    } catch (err) {
      console.error('Failed to load equipment:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
      setLoadingMore(false);
    }
  }, [query]);

  useFocusEffect(
    useCallback(() => {
      void load(1, 'refresh');
    }, [load])
  );

  const loadNextPage = useCallback(() => {
    if (loading || refreshing || loadingMore) return;
    if (pagination.page >= pagination.totalPages) return;
    void load(pagination.page + 1, 'append');
  }, [load, loading, loadingMore, pagination.page, pagination.totalPages, refreshing]);

  const renderHeader = () => (
    <View>
      {/* Modern Hero Section */}
      <View className="bg-teal-950 pt-8 pb-16 px-6 rounded-b-[48px] shadow-2xl relative overflow-hidden">
        <View className="absolute -right-20 -top-20 w-64 h-64 rounded-full bg-teal-400 opacity-10" />
        <View className="absolute -left-20 -bottom-20 w-64 h-64 rounded-full bg-emerald-500 opacity-10" />
        
        <View className="flex-row items-center gap-3 mb-10">
          <View className="w-10 h-10 bg-teal-400 rounded-xl items-center justify-center">
            <Ionicons name="construct" size={24} color="#042f2e" />
          </View>
          <Text className="text-2xl font-black text-white tracking-tighter uppercase">EquipRent</Text>
        </View>

        <Text className="text-5xl font-black text-white leading-[56px] tracking-tight">
          The future of{"\n"}
          <Text className="text-teal-300">pro equipment</Text>
        </Text>
        <Text className="mt-6 text-lg leading-7 text-teal-100/80 font-medium max-w-[90%]">
          Ethiopia's first secure marketplace for heavy machinery and industrial gear.
        </Text>

        {!user && (
          <Pressable 
            onPress={() => router.push('/login')}
            className="mt-8 bg-teal-400 rounded-2xl py-4 items-center justify-center shadow-lg shadow-teal-400/20"
          >
            <Text className="text-teal-950 font-black uppercase tracking-widest text-xs">Get Started Today</Text>
          </Pressable>
        )}

        <View className="mt-6 flex-row items-center rounded-2xl bg-white/10 border border-white/20 px-4 py-4">
          <Ionicons name="search-outline" size={20} color="#ccfbf1" />
          <TextInput
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={() => load(1, 'load')}
            placeholder="Search tasks, categories..."
            placeholderTextColor="#99f6e4"
            className="ml-3 flex-1 text-base text-white font-medium"
          />
        </View>
      </View>

      {/* Value Proposition */}
      <View className="px-6 -mt-8">
         <View className="bg-white rounded-[40px] p-8 shadow-xl shadow-stone-200/50 border border-stone-100">
            <View className="flex-row flex-wrap justify-between gap-y-8">
              {FEATURES.map((f, i) => (
                <View key={i} className="w-[45%]">
                  <View 
                    style={{ backgroundColor: `${f.color}15` }}
                    className="w-10 h-10 rounded-2xl items-center justify-center mb-3"
                  >
                    <Ionicons name={f.icon as any} size={20} color={f.color} />
                  </View>
                  <Text className="text-[11px] font-black text-stone-900 leading-4">{f.title}</Text>
                  <Text className="text-[9px] text-stone-500 font-medium mt-1 leading-3">{f.desc}</Text>
                </View>
              ))}
            </View>
         </View>
      </View>

      {/* Market List Header */}
      <View className="px-6 mt-12 mb-4 flex-row justify-between items-end">
        <View>
          <Text className="text-2xl font-black text-stone-900 tracking-tight">Available Gear</Text>
          <Text className="text-xs text-stone-500 font-medium mt-1">Fresh inventory from verified owners</Text>
        </View>
        <Ionicons name="options-outline" size={20} color="#0f766e" />
      </View>
    </View>
  );

  const renderFooter = () => (
    <View className="px-6 pb-12 mt-8">
      {/* Call to Action for Sellers */}
      <Pressable 
        onPress={() => router.push('/garage')}
        className="bg-stone-900 rounded-[40px] p-8 relative overflow-hidden"
      >
        <View className="absolute right-0 top-0 bottom-0 w-1/2 bg-teal-800 opacity-20" />
        <Text className="text-2xl font-black text-white tracking-tight">Own equipment?{"\n"}Start earning.</Text>
        <View className="mt-6 self-start flex-row items-center gap-2 bg-white px-5 py-3 rounded-full">
          <Text className="text-stone-950 font-black uppercase tracking-widest text-[10px]">Open Seller Hub</Text>
          <Ionicons name="arrow-forward" size={16} color="#0c0a09" />
        </View>
      </Pressable>
      
      <View className="items-center mt-12 opacity-30">
        <Ionicons name="construct" size={24} color="#78716c" />
        <Text className="mt-2 text-[10px] font-black text-stone-500 uppercase tracking-widest">© 2026 EquipRent Ethiopia</Text>
      </View>
    </View>
  );

  return (
    <SafeAreaView className="flex-1 bg-stone-50">
      <FlatList
        data={equipment}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={renderHeader}
        ListFooterComponent={renderFooter}
        renderItem={({ item }) => (
          <View className="px-6 mb-4">
            <EquipmentCard
              item={item}
              onPress={() => router.push({ pathname: '/equipment/[id]', params: { id: item.id } } as never)}
            />
          </View>
        )}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void load(1, 'refresh')} />}
        onEndReached={loadNextPage}
        onEndReachedThreshold={0.4}
        ListEmptyComponent={
          loading ? (
            <View className="py-20 items-center justify-center">
              <ActivityIndicator size="large" color="#0f766e" />
            </View>
          ) : (
            <View className="mx-6 py-10 items-center">
              <Text className="text-stone-400 font-bold">No equipment found matching your search.</Text>
            </View>
          )
        }
      />
    </SafeAreaView>
  );
}
