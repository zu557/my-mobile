import { useState } from 'react';
import { View, Text, ScrollView, Pressable, TextInput, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/store/useAuth';

export default function ExtendRentalScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { token } = useAuth();
  
  const [days, setDays] = useState('1');
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    const daysInt = parseInt(days, 10);
    if (isNaN(daysInt) || daysInt <= 0) {
      Alert.alert('Invalid duration', 'Please enter a valid number of days.');
      return;
    }

    try {
      setLoading(true);
      const res = await apiFetch<any>(`/api/rentals/${id}/extend`, {
         method: 'POST',
         token,
         body: {
            extensionDays: daysInt,
            reason: reason.trim(),
         }
      });

      if (res.success) {
         Alert.alert('Success', 'Extension request sent to the seller.', [
            { text: 'OK', onPress: () => router.back() }
         ]);
      }
    } catch (e) {
      Alert.alert('Error', e instanceof Error ? e.message : 'Could not request extension');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-stone-100">
      <View className="px-5 py-4 border-b border-stone-200 bg-white flex-row items-center justify-between">
         <Pressable onPress={() => router.back()} className="p-2 -ml-2 rounded-full hover:bg-stone-100">
            <Ionicons name="arrow-back" size={24} color="#1c1917" />
         </Pressable>
         <Text className="text-xl font-bold text-stone-900 absolute left-0 right-0 text-center pointer-events-none">Extend Rental</Text>
         <View className="w-10" />
      </View>

      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 100 }}>
         <View className="bg-white rounded-3xl p-6 border border-stone-200 mb-6 gap-4">
            <Text className="text-lg font-bold text-stone-900">Request more time</Text>
            <Text className="text-sm text-stone-600 mb-2">
               Your escrow funds are locked for the original duration. If the seller approves this extension, you will be billed for the extra days seamlessly based on the equipment's daily rate.
            </Text>

            <View>
               <Text className="text-sm font-semibold text-stone-700 mb-1">Additional Days *</Text>
               <TextInput 
                  value={days} 
                  onChangeText={setDays} 
                  keyboardType="numeric"
                  placeholder="e.g. 2" 
                  className="rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3 text-base focus:border-teal-500"
               />
            </View>

            <View>
               <Text className="text-sm font-semibold text-stone-700 mb-1">Reason (Optional)</Text>
               <TextInput 
                  value={reason} 
                  onChangeText={setReason} 
                  multiline 
                  numberOfLines={3}
                  textAlignVertical="top"
                  placeholder="e.g. Job is taking longer than expected." 
                  className="rounded-2xl border border-stone-200 bg-stone-50 px-4 py-3 text-base focus:border-teal-500 min-h-[80px]"
               />
            </View>
         </View>

         <Pressable 
            disabled={loading}
            onPress={submit}
            className={`rounded-2xl px-4 py-4 w-full ${loading ? 'bg-teal-700/50' : 'bg-teal-700'}`}
         >
            <Text className="text-center font-bold text-white text-base">
               {loading ? 'Submitting...' : 'Send Request'}
            </Text>
         </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}
