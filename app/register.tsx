import { useState } from 'react';
import { Alert, Pressable, Text, TextInput, View, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';

import { apiFetch } from '@/lib/api';
import { useAuth } from '@/store/useAuth';
import { Button } from '@/components/ui/Button';

export default function RegisterScreen() {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState<'BUYER' | 'SELLER'>('BUYER');
  const [submitting, setSubmitting] = useState(false);
  
  const setSession = useAuth((state) => state.setSession);

  const handleRegister = async () => {
    if (!firstName || !lastName || !email || !password || !confirmPassword) {
      Alert.alert('Validation Error', 'Please fill in all required fields.');
      return;
    }

    if (password !== confirmPassword) {
      Alert.alert('Validation Error', 'Passwords do not match.');
      return;
    }

    try {
      setSubmitting(true);
      const res = await apiFetch<any>('/api/auth/register', {
        method: 'POST',
        body: { firstName, lastName, email, phone, password, confirmPassword, role },
      });
      
      // Auto-login after registration
      const loginRes = await apiFetch<any>('/api/auth/login', {
        method: 'POST',
        body: { email, password },
      });
      
      setSession(loginRes.data.token, loginRes.data.user);
      router.back();
    } catch (err) {
      Alert.alert('Registration failed', err instanceof Error ? err.message : 'Could not create account');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-stone-100">
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingVertical: 24 }}>
        <View className="rounded-3xl bg-white p-6">
          <Text className="text-3xl font-bold text-stone-900">Create Account</Text>
          <Text className="mt-2 text-sm text-stone-600 mb-6">
            Join EquipRent to start renting or listing equipment.
          </Text>

          <View className="flex-row gap-4 mb-4">
            <View className="flex-1">
              <Text className="mb-2 text-xs font-semibold uppercase tracking-wide text-stone-500">First Name *</Text>
              <TextInput
                value={firstName}
                onChangeText={setFirstName}
                className="rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3 text-stone-900"
              />
            </View>
            <View className="flex-1">
              <Text className="mb-2 text-xs font-semibold uppercase tracking-wide text-stone-500">Last Name *</Text>
              <TextInput
                value={lastName}
                onChangeText={setLastName}
                className="rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3 text-stone-900"
              />
            </View>
          </View>

          <View className="mb-4">
            <Text className="mb-2 text-xs font-semibold uppercase tracking-wide text-stone-500">Email *</Text>
            <TextInput
              autoCapitalize="none"
              keyboardType="email-address"
              value={email}
              onChangeText={setEmail}
              className="rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3 text-stone-900"
            />
          </View>
          
          <View className="mb-4">
            <Text className="mb-2 text-xs font-semibold uppercase tracking-wide text-stone-500">Phone</Text>
            <TextInput
              keyboardType="phone-pad"
              value={phone}
              onChangeText={setPhone}
              className="rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3 text-stone-900"
            />
          </View>

          <View className="mb-4">
            <Text className="mb-2 text-xs font-semibold uppercase tracking-wide text-stone-500">Password *</Text>
            <TextInput
              secureTextEntry
              value={password}
              onChangeText={setPassword}
              className="rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3 text-stone-900"
            />
          </View>

          <View className="mb-6">
            <Text className="mb-2 text-xs font-semibold uppercase tracking-wide text-stone-500">Confirm Password *</Text>
            <TextInput
              secureTextEntry
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              className="rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3 text-stone-900"
            />
          </View>

          <Text className="mb-2 text-xs font-semibold uppercase tracking-wide text-stone-500">Account Type</Text>
          <View className="flex-row gap-3 mb-8">
            <Pressable 
              onPress={() => setRole('BUYER')}
              className={`flex-1 rounded-2xl border py-3 items-center ${role === 'BUYER' ? 'bg-teal-50 border-teal-600' : 'bg-white border-stone-200'}`}
            >
              <Text className={`font-semibold ${role === 'BUYER' ? 'text-teal-700' : 'text-stone-600'}`}>Buyer</Text>
            </Pressable>
            
            <Pressable 
              onPress={() => setRole('SELLER')}
              className={`flex-1 rounded-2xl border py-3 items-center ${role === 'SELLER' ? 'bg-teal-50 border-teal-600' : 'bg-white border-stone-200'}`}
            >
              <Text className={`font-semibold ${role === 'SELLER' ? 'text-teal-700' : 'text-stone-600'}`}>Seller</Text>
            </Pressable>
          </View>

          <Button 
            title="Create Account" 
            onPress={handleRegister} 
            isLoading={submitting} 
          />
          
          <View className="mt-6 flex-row justify-center">
            <Text className="text-stone-600">Already have an account? </Text>
            <Pressable onPress={() => router.replace('/login' as never)}>
              <Text className="font-semibold text-teal-700">Sign in</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
