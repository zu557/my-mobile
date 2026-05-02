import { useState } from 'react';
import { View, Text, ScrollView, Pressable, TextInput, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, router } from 'expo-router';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/store/useAuth';

export default function LeaveReviewScreen() {
  const { rentalId, trialId, role } = useLocalSearchParams<{ rentalId?: string; trialId?: string; role?: string }>();
  const { token, user } = useAuth();
  
  const isBuyer = role === 'BUYER' || user?.role === 'BUYER';
  
  const [sellerRating, setSellerRating] = useState<number | null>(null);
  const [equipmentRating, setEquipmentRating] = useState<number | null>(null);
  const [buyerRating, setBuyerRating] = useState<number | null>(null); // For seller rating the buyer
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (isBuyer) {
      if (sellerRating === null && equipmentRating === null) {
        Alert.alert('Missing Rating', 'Please provide a seller or equipment rating.');
        return;
      }
    } else {
      if (buyerRating === null) {
        Alert.alert('Missing Rating', 'Please provide a rating for the buyer.');
        return;
      }
    }

    setLoading(true);
    try {
      const body: any = {
         rentalId,
         trialId,
         comment: comment.trim() || undefined
      };
      
      if (isBuyer) {
          body.sellerRating = sellerRating;
          body.equipmentRating = equipmentRating;
      } else {
          body.rating = buyerRating;
      }

      const res = await apiFetch<any>('/api/reviews', {
        method: 'POST',
        token,
        body
      });

      if (res.success) {
        Alert.alert('Success', 'Thank you for your feedback.', [
            { text: 'OK', onPress: () => router.back() }
        ]);
      } else {
        Alert.alert('Failed', res.message || 'Could not submit review.');
      }
    } catch (e) {
      Alert.alert('Error', e instanceof Error ? e.message : 'Network error');
    } finally {
      setLoading(false);
    }
  };

  const StarRating = ({ value, onChange, label }: { value: number | null, onChange: (v: number) => void, label: string }) => (
      <View className="mb-6">
          <Text className="text-sm font-bold text-stone-800 mb-2">{label}</Text>
          <View className="flex-row gap-2">
              {[1, 2, 3, 4, 5].map((s) => (
                  <Pressable 
                      key={s} 
                      onPress={() => onChange(s)}
                      className={`h-12 w-12 items-center justify-center rounded-full border ${value && s <= value ? 'bg-amber-500 border-amber-600' : 'bg-stone-100 border-stone-200'}`}
                  >
                      <Text className={`text-xl font-bold ${value && s <= value ? 'text-white' : 'text-stone-400'}`}>★</Text>
                  </Pressable>
              ))}
          </View>
      </View>
  );

  return (
    <SafeAreaView className="flex-1 bg-stone-100">
      <ScrollView contentContainerStyle={{ padding: 20 }}>
        <View className="rounded-3xl bg-white p-6 border border-stone-200">
          <Text className="text-2xl font-bold text-stone-900">Leave Feedback</Text>
          <Text className="mt-2 text-sm text-stone-600 mb-6">
            Honest reviews build trust in the EquipRent community.
          </Text>

          {isBuyer ? (
            <>
              <StarRating value={sellerRating} onChange={setSellerRating} label="Rate the Seller (1-5)" />
              <StarRating value={equipmentRating} onChange={setEquipmentRating} label="Rate the Equipment (1-5)" />
            </>
          ) : (
            <StarRating value={buyerRating} onChange={setBuyerRating} label="Rate the Buyer (1-5)" />
          )}

          <View className="mt-2">
              <Text className="mb-2 text-sm font-semibold text-stone-800">Comment (Optional)</Text>
              <TextInput
                value={comment}
                onChangeText={setComment}
                placeholder="Share more context about your experience..."
                multiline
                numberOfLines={4}
                textAlignVertical="top"
                editable={!loading}
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-4 py-3 text-base focus:border-teal-500 min-h-[100px]"
              />
          </View>

          <Pressable
              disabled={loading}
              onPress={submit}
              className={`mt-6 items-center rounded-2xl px-4 py-4 ${
                loading ? 'bg-teal-700/60' : 'bg-teal-700'
              }`}
          >
              <Text className="font-bold text-white text-base">
                {loading ? 'Submitting...' : 'Submit Feedback'}
              </Text>
          </Pressable>

          <Pressable
              onPress={() => router.back()}
              className="mt-3 items-center rounded-2xl border border-stone-200 bg-white px-4 py-4"
          >
              <Text className="font-semibold text-stone-900">Cancel</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
