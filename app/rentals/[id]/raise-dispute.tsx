import { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, router } from 'expo-router';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/store/useAuth';

export default function RaiseDisputeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>(); // rental Id
  const { token } = useAuth();
  
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  // In a real mobile app we would use expo-image-picker here to upload images,
  // then pass the uploaded URLs. For now, we allow submitting without evidence or mock.
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const submit = async () => {
    if (!title.trim() || title.length < 3) {
      setErrorMsg('Title must be at least 3 characters.');
      return;
    }
    if (!description.trim() || description.length < 10) {
      setErrorMsg('Description must be at least 10 characters.');
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await apiFetch<{ success: boolean; data: any; message?: string }>('/api/disputes', {
        method: 'POST',
        token,
        body: {
          title,
          description,
          rentalId: id,
          evidence: [] // Evidence array can be populated via expo-image-picker later
        },
      });

      if (res.success) {
        Alert.alert('Dispute Raised', 'Your dispute has been successfully opened.', [
          { text: 'View Disputes', onPress: () => router.replace('/disputes' as never) },
          { text: 'Close', onPress: () => router.back() }
        ]);
      } else {
        setErrorMsg(res.message || 'Failed to raise dispute.');
      }
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : 'Network error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-stone-100">
      <ScrollView contentContainerStyle={{ padding: 20 }}>
        <View className="rounded-3xl bg-white p-6 border border-stone-200">
          <Text className="text-2xl font-bold text-stone-900">Raise a Dispute</Text>
          <Text className="mt-2 text-sm text-stone-600">
            If there is an issue with your rental (e.g. damage, missing items, or early return policy issues), open a dispute here. It will immediately pause escrow payouts.
          </Text>

          {errorMsg && (
            <View className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3">
              <Text className="text-sm font-medium text-rose-900">{errorMsg}</Text>
            </View>
          )}

          <View className="mt-6 gap-4">
            <View>
              <Text className="mb-2 text-sm font-semibold text-stone-800">Title</Text>
              <TextInput
                value={title}
                onChangeText={setTitle}
                placeholder="Brief summary of the issue"
                editable={!loading}
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 text-base focus:border-teal-500"
              />
            </View>

            <View>
              <Text className="mb-2 text-sm font-semibold text-stone-800">Description</Text>
              <TextInput
                value={description}
                onChangeText={setDescription}
                placeholder="Provide detailed information about what happened..."
                multiline
                numberOfLines={6}
                textAlignVertical="top"
                editable={!loading}
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 text-base focus:border-teal-500 min-h-[120px]"
              />
            </View>

            <View className="mt-2 rounded-xl bg-amber-50 p-4 border border-amber-200">
              <Text className="text-sm text-amber-900 font-medium">
                Photo evidence uploading logic can be added here using native image pickers.
              </Text>
            </View>

            <Pressable
              disabled={loading}
              onPress={submit}
              className={`mt-4 items-center rounded-2xl px-4 py-4 ${
                loading ? 'bg-red-700/60' : 'bg-red-600'
              }`}
            >
              <Text className="font-bold text-white text-base">
                {loading ? 'Submitting...' : 'Submit Dispute'}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => router.back()}
              className="mt-2 items-center rounded-2xl border border-stone-200 bg-white px-4 py-4"
            >
              <Text className="font-semibold text-stone-900">Cancel</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
