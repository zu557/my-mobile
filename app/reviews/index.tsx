import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { apiFetch } from '@/lib/api';
import { formatDateTime } from '@/lib/format';
import { useAuth } from '@/store/useAuth';

type PendingBuyerReviewItem = {
  kind: 'rental' | 'trial';
  id: string;
  endDate: string;
  equipment: { title: string; owner?: { id: string; firstName: string; lastName: string } };
};

type PendingSellerRental = {
  id: string;
  endDate: string;
  renter: { firstName: string; lastName: string; email: string };
  equipment: { title: string };
};

type PendingSellerTrial = {
  id: string;
  endDate: string;
  user: { firstName: string; lastName: string; email: string };
  equipment: { title: string };
};

type ReviewRow = {
  id: string;
  rating: number;
  comment: string | null;
  reviewType: 'USER' | 'EQUIPMENT';
  createdAt: string;
  reviewee?: { firstName: string; lastName: string; role: string } | null;
  reviewer?: { firstName: string; lastName: string; role: string } | null;
  equipment: { title: string };
};

type Tab = 'pending' | 'given' | 'received';

export default function ReviewsScreen() {
  const { user } = useAuth();
  const [tab, setTab] = useState<Tab>('pending');
  const [buyerPending, setBuyerPending] = useState<PendingBuyerReviewItem[]>([]);
  const [sellerRentals, setSellerRentals] = useState<PendingSellerRental[]>([]);
  const [sellerTrials, setSellerTrials] = useState<PendingSellerTrial[]>([]);
  const [given, setGiven] = useState<ReviewRow[]>([]);
  const [received, setReceived] = useState<ReviewRow[]>([]);
  const [ratings, setRatings] = useState<Record<string, number>>({});
  const [comments, setComments] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      if (user?.role === 'SELLER') {
        const [pendingRes, historyRes] = await Promise.all([
          apiFetch<{ data: { rentals: PendingSellerRental[]; trials: PendingSellerTrial[] } }>('/api/reviews?pending=1&for=seller'),
          apiFetch<{ data: { given: ReviewRow[]; received: ReviewRow[] } }>('/api/reviews?history=1'),
        ]);
        setSellerRentals(pendingRes.data.rentals ?? []);
        setSellerTrials(pendingRes.data.trials ?? []);
        setGiven(historyRes.data.given ?? []);
        setReceived(historyRes.data.received ?? []);
      } else {
        const [pendingRes, historyRes] = await Promise.all([
          apiFetch<{ data: { rentals: Array<Omit<PendingBuyerReviewItem, 'kind'>>; trials: Array<Omit<PendingBuyerReviewItem, 'kind'>> } }>('/api/reviews?pending=1'),
          apiFetch<{ data: { given: ReviewRow[]; received: ReviewRow[] } }>('/api/reviews?history=1'),
        ]);
        setBuyerPending([
          ...(pendingRes.data.rentals ?? []).map((item) => ({ ...item, kind: 'rental' as const })),
          ...(pendingRes.data.trials ?? []).map((item) => ({ ...item, kind: 'trial' as const })),
        ]);
        setGiven(historyRes.data.given ?? []);
        setReceived(historyRes.data.received ?? []);
      }
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load reviews');
    } finally {
      setLoading(false);
    }
  }, [user?.role]);

  useEffect(() => {
    void load();
  }, [load]);

  const pendingRows = useMemo(() => {
    if (user?.role === 'SELLER') {
      return [
        ...sellerRentals.map((item) => ({ id: item.id, kind: 'rental' as const, title: item.equipment.title, counterpart: `${item.renter.firstName} ${item.renter.lastName}`, endDate: item.endDate })),
        ...sellerTrials.map((item) => ({ id: item.id, kind: 'trial' as const, title: item.equipment.title, counterpart: `${item.user.firstName} ${item.user.lastName}`, endDate: item.endDate })),
      ];
    }
    return buyerPending.map((item) => ({
      id: item.id,
      kind: item.kind,
      title: item.equipment.title,
      counterpart: item.equipment.owner ? `${item.equipment.owner.firstName} ${item.equipment.owner.lastName}` : 'Seller',
      endDate: item.endDate,
    }));
  }, [buyerPending, sellerRentals, sellerTrials, user?.role]);

  const submitReview = useCallback(async (kind: 'rental' | 'trial', id: string) => {
    try {
      setSaving(id);
      const rating = ratings[id] ?? 5;
      const comment = comments[id]?.trim();

      if (user?.role === 'SELLER') {
        await apiFetch('/api/reviews', {
          method: 'POST',
          body: kind === 'rental' ? { rentalId: id, rating, comment } : { trialId: id, rating, comment },
        });
      } else {
        await apiFetch('/api/reviews', {
          method: 'POST',
          body:
            kind === 'rental'
              ? { rentalId: id, sellerRating: rating, equipmentRating: rating, comment }
              : { trialId: id, sellerRating: rating, equipmentRating: rating, comment },
        });
      }

      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit review');
    } finally {
      setSaving(null);
    }
  }, [comments, load, ratings, user?.role]);

  const renderPending = () => (
    <FlatList
      data={pendingRows}
      keyExtractor={(item) => `${item.kind}-${item.id}`}
      contentContainerStyle={{ gap: 14, paddingBottom: 24 }}
      ListEmptyComponent={
        loading ? (
          <View className="py-20 items-center justify-center">
            <ActivityIndicator size="large" color="#0f766e" />
          </View>
        ) : (
          <View className="rounded-3xl border border-stone-200 bg-white px-5 py-12">
            <Text className="text-center text-lg font-semibold text-stone-900">No pending reviews</Text>
            <Text className="mt-2 text-center text-sm text-stone-500">Completed rentals and trials that still need feedback will appear here.</Text>
          </View>
        )
      }
      renderItem={({ item }) => (
        <View className="rounded-3xl border border-stone-200 bg-white p-4">
          <Text className="text-lg font-semibold text-stone-900">{item.title}</Text>
          <Text className="mt-1 text-sm text-stone-500">{item.counterpart} • Ended {formatDate(item.endDate)}</Text>
          <View className="mt-4 flex-row gap-2">
            {[1, 2, 3, 4, 5].map((n) => (
              <Pressable
                key={n}
                onPress={() => setRatings((prev) => ({ ...prev, [item.id]: n }))}
                className={`h-11 w-11 items-center justify-center rounded-full border ${((ratings[item.id] ?? 5) >= n) ? 'border-teal-700 bg-teal-700' : 'border-stone-200 bg-stone-100'}`}
              >
                <Text className={`font-bold ${((ratings[item.id] ?? 5) >= n) ? 'text-white' : 'text-stone-700'}`}>{n}</Text>
              </Pressable>
            ))}
          </View>
          <TextInput
            value={comments[item.id] ?? ''}
            onChangeText={(value) => setComments((prev) => ({ ...prev, [item.id]: value }))}
            placeholder="Optional comment"
            multiline
            className="mt-4 min-h-24 rounded-3xl border border-stone-200 bg-stone-50 px-4 py-3 text-base text-stone-900"
          />
          <Pressable
            onPress={() => void submitReview(item.kind, item.id)}
            disabled={saving === item.id}
            className={`mt-4 rounded-2xl px-4 py-3 ${saving === item.id ? 'bg-stone-300' : 'bg-teal-700'}`}
          >
            <Text className="text-center font-semibold text-white">{saving === item.id ? 'Submitting...' : 'Submit review'}</Text>
          </Pressable>
        </View>
      )}
    />
  );

  const renderHistory = (rows: ReviewRow[], mode: 'given' | 'received') => (
    <FlatList
      data={rows}
      keyExtractor={(item) => item.id}
      contentContainerStyle={{ gap: 14, paddingBottom: 24 }}
      ListEmptyComponent={
        loading ? (
          <View className="py-20 items-center justify-center">
            <ActivityIndicator size="large" color="#0f766e" />
          </View>
        ) : (
          <View className="rounded-3xl border border-stone-200 bg-white px-5 py-12">
            <Text className="text-center text-lg font-semibold text-stone-900">No review history yet</Text>
          </View>
        )
      }
      renderItem={({ item }) => (
        <View className="rounded-3xl border border-stone-200 bg-white p-4">
          <Text className="text-lg font-semibold text-stone-900">{item.equipment.title}</Text>
          <Text className="mt-1 text-sm text-stone-500">
            {item.reviewType === 'EQUIPMENT' ? 'Equipment review' : 'User review'} • {formatDateTime(item.createdAt)}
          </Text>
          <Text className="mt-2 text-base font-semibold text-stone-900">Rating: {item.rating}/5</Text>
          <Text className="mt-1 text-sm text-stone-600">
            {mode === 'given'
              ? item.reviewee
                ? `To ${item.reviewee.firstName} ${item.reviewee.lastName} (${item.reviewee.role})`
                : 'Equipment rating'
              : item.reviewer
                ? `From ${item.reviewer.firstName} ${item.reviewer.lastName} (${item.reviewer.role})`
                : 'Incoming feedback'}
          </Text>
          {item.comment ? <Text className="mt-3 text-sm text-stone-700">{item.comment}</Text> : null}
        </View>
      )}
    />
  );

  return (
    <SafeAreaView className="flex-1 bg-stone-100">
      <View className="px-5 pb-4 pt-3">
        <Text className="text-3xl font-bold text-stone-900">Reviews</Text>
        <Text className="mt-2 text-sm text-stone-600">
          {user?.role === 'SELLER' ? 'Rate buyers and inspect seller feedback history.' : 'Leave feedback after completed rentals and trials.'}
        </Text>
      </View>

      {error ? (
        <View className="mx-5 mb-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-4">
          <Text className="font-semibold text-rose-900">{error}</Text>
        </View>
      ) : null}

      <View className="mx-5 mb-4 flex-row gap-2">
        {(['pending', 'given', 'received'] as Tab[]).map((value) => (
          <Pressable
            key={value}
            onPress={() => setTab(value)}
            className={`rounded-full px-4 py-2 ${tab === value ? 'bg-teal-700' : 'bg-white border border-stone-200'}`}
          >
            <Text className={`font-semibold ${tab === value ? 'text-white' : 'text-stone-700'}`}>
              {value[0].toUpperCase()}{value.slice(1)}
            </Text>
          </Pressable>
        ))}
      </View>

      <View className="flex-1 px-5">
        {tab === 'pending' ? renderPending() : tab === 'given' ? renderHistory(given, 'given') : renderHistory(received, 'received')}
      </View>
    </SafeAreaView>
  );
}
