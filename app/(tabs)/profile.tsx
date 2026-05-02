import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/Button';
import { apiFetch } from '@/lib/api';
import { formatStatus } from '@/lib/format';
import { useAuth } from '@/store/useAuth';

type Profile = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  role: string;
  status: string;
  isVerified: boolean;
  city: string | null;
  country: string | null;
  nationalIdVerified?: boolean;
  tinStatus?: string;
};

export default function ProfileScreen() {
  const { token, user, clearSession } = useAuth();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      setLoading(true);
      const res = await apiFetch<{ data: Profile }>('/api/profile', { token });
      setProfile(res.data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load profile');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  if (!token || !user) {
    return (
      <SafeAreaView className="flex-1 bg-stone-100 px-5 py-6 justify-center">
        <View className="rounded-3xl bg-white p-8 items-center border border-stone-200 shadow-sm">
          <Text className="text-2xl font-bold text-stone-900 mb-2">My Profile</Text>
          <Text className="text-sm leading-5 text-stone-600 text-center mb-8">
            Sign in to manage your account and access mobile settings.
          </Text>
          <Button
            title="Sign in to your account"
            onPress={() => router.push('/login' as never)}
            className="w-full"
          />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-stone-100">
      <ScrollView contentContainerStyle={{ padding: 20, gap: 24 }}>
        <View className="rounded-3xl bg-white p-6 border border-stone-100 shadow-sm">
          <Text className="text-3xl font-bold text-stone-900">Profile</Text>
          <Text className="mt-1 text-sm font-medium text-stone-500">Signed in as {formatStatus(user.role)}</Text>
        </View>

        {error ? (
          <View className="rounded-3xl border border-rose-100 bg-rose-50 px-5 py-4">
            <Text className="font-semibold text-rose-900">{error}</Text>
          </View>
        ) : null}

        <View className="rounded-3xl bg-white p-6 border border-stone-100 shadow-sm">
          <Text className="text-lg font-semibold text-stone-900">Account summary</Text>
          {loading ? <Text className="mt-3 text-sm text-stone-500">Refreshing profile data...</Text> : null}

          {(profile ?? user) && (
            <View className="mt-5 gap-3">
              {[
                ['Full Name', `${profile?.firstName ?? user.firstName ?? ''} ${profile?.lastName ?? user.lastName ?? ''}`],
                ['Email', profile?.email ?? user.email ?? ''],
                ['Phone', profile?.phone ?? 'Not provided'],
                ['Role', formatStatus(profile?.role ?? user.role ?? '')],
                ['Status', formatStatus(profile?.status ?? user.status ?? '')],
                ['Verified', profile?.isVerified ? 'Yes ✅' : 'No ❌'],
              ].map(([label, value]) => (
                <View key={label} className="border-b border-stone-100 pb-3">
                  <Text className="text-xs font-semibold uppercase tracking-wider text-stone-400 mb-1">{label}</Text>
                  <Text className="text-base text-stone-800 font-medium">{String(value)}</Text>
                </View>
              ))}
            </View>
          )}
        </View>

        <View>
          <View className="gap-3 mb-6">
            <Pressable
              onPress={() => router.push('/reviews' as never)}
              className="rounded-3xl border border-stone-100 bg-white px-5 py-5 shadow-sm"
            >
              <Text className="text-base font-semibold text-stone-900">Reviews</Text>
              <Text className="mt-1 text-sm text-stone-500">Leave pending reviews and view rating history.</Text>
            </Pressable>
            <Pressable
              onPress={() => router.push('/disputes' as never)}
              className="rounded-3xl border border-stone-100 bg-white px-5 py-5 shadow-sm"
            >
              <Text className="text-base font-semibold text-stone-900">Disputes</Text>
              <Text className="mt-1 text-sm text-stone-500">Track negotiations and escalate issues when needed.</Text>
            </Pressable>

            <Pressable
              onPress={() => router.push('/rentals' as never)}
              className="rounded-3xl border border-stone-100 bg-white px-5 py-5 shadow-sm"
            >
              <Text className="text-base font-semibold text-stone-900">My Rentals</Text>
              <Text className="mt-1 text-sm text-stone-500">View and manage your current and past equipment rentals.</Text>
            </Pressable>

            <Pressable
              onPress={() => router.push('/trials' as never)}
              className="rounded-3xl border border-stone-100 bg-white px-5 py-5 shadow-sm"
            >
              <Text className="text-base font-semibold text-stone-900">Field Trials</Text>
              <Text className="mt-1 text-sm text-stone-500">Check status of your 2-hour try-before-buy requests.</Text>
            </Pressable>


          </View>
          <Button
            title="Sign out"
            variant="outline"
            onPress={() => {
              clearSession();
              router.replace('/' as never);
            }}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
