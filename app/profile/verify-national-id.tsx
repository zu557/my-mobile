import { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/store/useAuth';

export default function VerifyNationalIdScreen() {
  const { token, user, setSession } = useAuth();
  const [nationalId, setNationalId] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  if (!token || !user) {
    return (
      <SafeAreaView className="flex-1 bg-stone-100 items-center justify-center">
        <Text>Please sign in</Text>
      </SafeAreaView>
    );
  }

  const submit = async () => {
    const id = nationalId.trim();
    if (id.length < 10) {
      setMessage({ type: 'err', text: 'Enter a valid Ethiopian National ID (10-12 digits)' });
      return;
    }

    setLoading(true);
    setMessage(null);
    try {
      const res = await apiFetch<{ success: boolean; data: any; message: string }>('/api/verification/national-id', {
        method: 'POST',
        token,
        body: { nationalId: id },
      });

      if (res.success) {
        setMessage({ type: 'ok', text: 'National ID verified successfully!' });
        // Update local session
        setSession(token, { ...user, isVerified: true });
        Alert.alert('Verification Complete', 'Your identity has been verified.', [
          { text: 'OK', onPress: () => router.back() }
        ]);
      } else {
        setMessage({ type: 'err', text: res.message || 'Verification failed.' });
      }
    } catch (e) {
      setMessage({ type: 'err', text: e instanceof Error ? e.message : 'Network error' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-stone-100">
      <ScrollView contentContainerStyle={{ padding: 20 }}>
        <View className="rounded-3xl bg-white p-6 border border-stone-200">
          <Text className="text-2xl font-bold text-stone-900">Identity Verification</Text>
          <Text className="mt-2 text-sm text-stone-600">
            Verify your Ethiopian National ID (Faida) to unlock full platform features.
          </Text>

          <View className="mt-8 gap-4">
            <View>
              <Text className="mb-2 text-sm font-semibold text-stone-800">National ID Number</Text>
              <TextInput
                value={nationalId}
                onChangeText={setNationalId}
                placeholder="Ex: 1234567890"
                keyboardType="numeric"
                editable={!loading}
                className="w-full rounded-2xl border border-stone-200 bg-stone-50 px-4 py-4 text-base focus:border-teal-500"
              />
            </View>

            {message ? (
              <View
                className={`rounded-xl border px-4 py-3 ${
                  message.type === 'ok'
                    ? 'border-emerald-200 bg-emerald-50'
                    : 'border-rose-200 bg-rose-50'
                }`}
              >
                <Text
                  className={message.type === 'ok' ? 'text-emerald-900' : 'text-rose-900'}
                >
                  {message.text}
                </Text>
              </View>
            ) : null}

            <Pressable
              disabled={loading}
              onPress={submit}
              className={`mt-4 items-center rounded-2xl px-4 py-4 ${
                loading ? 'bg-teal-700/60' : 'bg-teal-700'
              }`}
            >
              <Text className="font-bold text-white text-base">
                {loading ? 'Verifying...' : 'Verify Identity'}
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
