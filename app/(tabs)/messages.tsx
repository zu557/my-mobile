import { Ionicons } from '@expo/vector-icons';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, Text, View, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useFocusEffect } from 'expo-router';
import { Image } from 'expo-image';

import { apiFetch, imageUrl } from '@/lib/api';
import { formatDateTime } from '@/lib/format';
import { useAuth } from '@/store/useAuth';

type ConversationRow = {
  partner: {
    id: string;
    firstName: string;
    lastName: string;
    profileImage?: string | null;
  };
  lastMessage: {
    id: string;
    content: string;
    createdAt: string;
    isMine: boolean;
  };
  unreadCount: number;
};

export default function MessagesScreen() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [conversations, setConversations] = useState<ConversationRow[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (mode: 'load' | 'refresh' = 'load') => {
    try {
      if (mode === 'load') setLoading(true);
      if (mode === 'refresh') setRefreshing(true);
      const res = await apiFetch<{ data: { conversations: ConversationRow[] } }>('/api/messages');
      setConversations(res.data.conversations ?? []);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load inbox');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load])
  );

  const filteredConversations = conversations.filter(c => 
    `${c.partner.firstName} ${c.partner.lastName}`.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.lastMessage.content.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (!user) {
    return (
      <SafeAreaView className="flex-1 bg-stone-100 justify-center px-5">
        <View className="rounded-3xl border border-stone-200 bg-white px-5 py-10 items-center">
          <Ionicons name="chatbubbles-outline" size={48} color="#a8a29e" />
          <Text className="mt-4 text-center text-lg font-semibold text-stone-900">Sign in required</Text>
          <Text className="mt-2 text-center text-sm text-stone-600">
            Please log in to view your messages and notifications.
          </Text>
          <Pressable onPress={() => router.push('/login' as never)} className="mt-6 bg-teal-700 px-8 py-3 rounded-2xl">
            <Text className="text-white font-bold">Sign In</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-stone-100">
      <View className="px-5 pb-4 pt-3 flex-row items-center justify-between">
        <View>
          <Text className="text-3xl font-black text-stone-900">Inbox</Text>
          <Text className="text-xs font-bold text-stone-400 uppercase tracking-widest mt-1">Direct Messages</Text>
        </View>
        <Pressable 
          onPress={() => router.push('/notifications' as never)} 
          className="w-12 h-12 rounded-2xl bg-white border border-stone-200 items-center justify-center shadow-sm"
        >
          <Ionicons name="notifications-outline" size={22} color="#44403c" />
        </Pressable>
      </View>

      <View className="px-5 mb-6">
        <View className="flex-row items-center bg-white border border-stone-200 rounded-2xl px-4 py-2.5 shadow-sm">
          <Ionicons name="search" size={18} color="#a8a29e" />
          <TextInput
            placeholder="Search conversations..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            className="flex-1 ml-3 text-stone-900 font-medium"
            placeholderTextColor="#a8a29e"
          />
        </View>
      </View>

      {error ? (
        <View className="mx-5 mb-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-4">
          <Text className="font-semibold text-rose-900">{error}</Text>
        </View>
      ) : null}

      <FlatList
        data={filteredConversations}
        keyExtractor={(item) => item.partner.id}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40, gap: 12 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void load('refresh')} />}
        ListEmptyComponent={
          loading ? (
            <View className="py-20 items-center justify-center">
              <ActivityIndicator size="large" color="#0f766e" />
            </View>
          ) : (
            <View className="rounded-[40px] border border-stone-200 bg-white px-5 py-16 items-center justify-center mt-4">
              <View className="w-20 h-20 rounded-full bg-stone-50 items-center justify-center mb-6">
                <Ionicons name="mail-unread-outline" size={32} color="#d6d3d1" />
              </View>
              <Text className="text-xl font-bold text-stone-900">No messages found</Text>
              <Text className="mt-2 text-center text-sm text-stone-500 max-w-[240px]">
                {searchQuery ? `No results for "${searchQuery}"` : "Messages appear here after rental, trial, or marketplace conversations begin."}
              </Text>
            </View>
          )
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() => router.push({ pathname: '/messages/[partnerId]', params: { partnerId: item.partner.id } } as never)}
            className="rounded-[32px] bg-white p-4 flex-row items-center gap-4 border border-white active:bg-stone-50"
            style={{ shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.02, shadowRadius: 8, elevation: 1 }}
          >
            <View className="relative">
              <Image
                source={item.partner.profileImage ? { uri: imageUrl(item.partner.profileImage) } : { uri: 'https://placehold.co/200x200/e7e5e4/1c1917?text=User' }}
                className="w-14 h-14 rounded-full bg-stone-100"
              />
              {item.unreadCount > 0 && (
                <View className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-rose-500 border-2 border-white items-center justify-center">
                  <Text className="text-[10px] font-bold text-white">{item.unreadCount}</Text>
                </View>
              )}
            </View>
            
            <View className="flex-1">
              <View className="flex-row items-center justify-between mb-1">
                <Text className="text-base font-bold text-stone-900">
                  {item.partner.firstName} {item.partner.lastName}
                </Text>
                <Text className="text-[10px] font-bold text-stone-400 uppercase tracking-tighter">
                  {formatDateTime(item.lastMessage.createdAt)}
                </Text>
              </View>
              <Text 
                className={`text-sm ${item.unreadCount > 0 ? 'font-bold text-stone-900' : 'font-medium text-stone-500'}`} 
                numberOfLines={1}
              >
                {item.lastMessage.isMine ? 'You: ' : ''}
                {item.lastMessage.content}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color="#d6d3d1" />
          </Pressable>
        )}
      />
    </SafeAreaView>
  );
}
