import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/Button';
import { apiFetch } from '@/lib/api';
import { MobileUser, useAuth } from '@/store/useAuth';

type LoginResponse = {
  data: {
    token: string;
    user: MobileUser;
  };
};

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const setSession = useAuth((state) => state.setSession);

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Sign in failed', 'Please enter email and password');
      return;
    }
    try {
      setSubmitting(true);
      const res = await apiFetch<LoginResponse>('/api/auth/login', {
        method: 'POST',
        body: { email, password },
      });
      setSession(res.data.token, res.data.user);
      router.back();
    } catch (err) {
      Alert.alert('Sign in failed', err instanceof Error ? err.message : 'Could not sign in');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-stone-100 px-5 py-6">
      <View className="rounded-3xl bg-white p-6">
        <Text className="text-3xl font-bold text-stone-900">Sign in</Text>

        <View className="mt-6 gap-4">
          <View>
            <Text className="mb-2 text-xs font-semibold uppercase tracking-wide text-stone-500">Email</Text>
            <TextInput
              autoCapitalize="none"
              keyboardType="email-address"
              value={email}
              onChangeText={setEmail}
              className="rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3 text-stone-900"
            />
          </View>
          <View>
            <Text className="mb-2 text-xs font-semibold uppercase tracking-wide text-stone-500">Password</Text>
            <TextInput
              secureTextEntry
              value={password}
              onChangeText={setPassword}
              className="rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3 text-stone-900"
            />
          </View>

          <Button 
            title="Sign in"
            isLoading={submitting}
            onPress={handleLogin}
          />
          
          <View className="mt-4 flex-row justify-center">
            <Text className="text-stone-600">Don't have an account? </Text>
            <Pressable onPress={() => router.push('/register' as never)}>
              <Text className="font-semibold text-teal-700">Create one</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}
