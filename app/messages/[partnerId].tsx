import { useCallback, useEffect, useMemo, useState, useRef } from 'react';
import { ActivityIndicator, FlatList, Pressable, Text, TextInput, View, KeyboardAvoidingView, Platform } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';

import { apiFetch, imageUrl } from '@/lib/api';
import { formatDateTime } from '@/lib/format';
import { useAuth } from '@/store/useAuth';

type ThreadMessage = {
  id: string;
  content: string;
  createdAt: string;
  senderId: string;
  receiverId: string;
};

type ThreadResponse = {
  data: {
    partner: {
      id: string;
      firstName: string;
      lastName: string;
      profileImage?: string | null;
      email?: string;
    };
    messages: ThreadMessage[];
  };
};

export default function MessageThreadScreen() {
  const { partnerId } = useLocalSearchParams<{ partnerId: string }>();
  const { user } = useAuth();
  const [partner, setPartner] = useState<ThreadResponse['data']['partner'] | null>(null);
  const [messages, setMessages] = useState<ThreadMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!partnerId) return;
    try {
      const res = await apiFetch<ThreadResponse>(`/api/messages?withUserId=${partnerId}`);
      setPartner(res.data.partner);
      setMessages(res.data.messages ?? []);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load conversation');
    } finally {
      setLoading(false);
    }
  }, [partnerId]);

  useEffect(() => {
    void load();
    const timer = setInterval(() => void load(), 10000); // Poll every 10s for basic "real-time"
    return () => clearInterval(timer);
  }, [load]);

  const sendMessage = useCallback(async () => {
    const content = draft.trim();
    if (!content || !partnerId) return;
    try {
      setSending(true);
      const res = await apiFetch<{ data: ThreadMessage }>('/api/messages', {
        method: 'POST',
        body: { receiverId: partnerId, content },
      });
      setDraft('');
      setMessages(prev => [...prev, res.data]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send message');
    } finally {
      setSending(false);
    }
  }, [draft, partnerId]);

  const rows = useMemo(() => [...messages].reverse(), [messages]);

  if (loading && !partner) {
    return (
      <SafeAreaView className="flex-1 bg-stone-100 items-center justify-center">
        <ActivityIndicator size="large" color="#0f766e" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-stone-50">
      <View className="flex-row items-center px-4 py-3 bg-white border-b border-stone-100 gap-3">
        <Pressable onPress={() => router.back()} className="p-1">
          <Ionicons name="chevron-back" size={24} color="#1c1917" />
        </Pressable>
        <Image
          source={partner?.profileImage ? { uri: imageUrl(partner.profileImage) } : { uri: 'https://placehold.co/200x200/e7e5e4/1c1917?text=User' }}
          className="w-10 h-10 rounded-full bg-stone-100"
        />
        <View className="flex-1">
          <Text className="text-base font-bold text-stone-900" numberOfLines={1}>
            {partner?.firstName} {partner?.lastName}
          </Text>
          <View className="flex-row items-center gap-1">
            <View className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            <Text className="text-[10px] font-bold text-stone-400 uppercase tracking-widest">Online</Text>
          </View>
        </View>
      </View>

      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : undefined} 
        className="flex-1"
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
      >
        <FlatList
          inverted
          data={rows}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 20, gap: 16 }}
          renderItem={({ item }) => {
            const mine = item.senderId === user?.id;
            return (
              <View className={`max-w-[85%] ${mine ? 'self-end items-end' : 'self-start items-start'}`}>
                <View 
                  className={`px-4 py-3 rounded-3xl ${
                    mine 
                      ? 'bg-teal-800 rounded-tr-sm' 
                      : 'bg-white border border-stone-200 rounded-tl-sm'
                  }`}
                  style={{ shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 4, elevation: 1 }}
                >
                  <Text className={`text-[15px] leading-5 ${mine ? 'text-white' : 'text-stone-900'}`}>
                    {item.content}
                  </Text>
                </View>
                <Text className="mt-1.5 text-[10px] font-bold text-stone-400 uppercase tracking-tighter">
                  {formatDateTime(item.createdAt)}
                </Text>
              </View>
            );
          }}
        />

        <View className="p-4 bg-white border-t border-stone-100 flex-row items-end gap-3">
          <View className="flex-1 min-h-[48px] max-h-32 bg-stone-50 rounded-2xl border border-stone-200 px-4 py-2 justify-center">
            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder="Type your message..."
              multiline
              className="text-stone-900 text-[15px] leading-5"
              placeholderTextColor="#a8a29e"
            />
          </View>
          <Pressable
            onPress={() => void sendMessage()}
            disabled={sending || !draft.trim()}
            className={`w-12 h-12 rounded-2xl items-center justify-center ${
              sending || !draft.trim() ? 'bg-stone-200' : 'bg-teal-700 shadow-lg shadow-teal-900/20'
            }`}
          >
            {sending ? (
              <ActivityIndicator size="small" color="white" />
            ) : (
              <Ionicons name="send" size={20} color="white" style={{ marginLeft: 2 }} />
            )}
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
