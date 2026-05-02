import { useCallback, useEffect, useState } from 'react';
import { View, Text, ScrollView, Pressable, ActivityIndicator, Alert, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, router } from 'expo-router';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/store/useAuth';
import { formatDate, formatDateTime, formatMoney, formatStatus } from '@/lib/format';
import { Ionicons } from '@expo/vector-icons';

type NegotiationData = {
  suggestedDiscussionUntil: string;
  canEscalateNow: boolean;
  offerCard: {
    status: 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'EXPIRED';
    amount: number;
    fromUserId: string;
    createdAt: string;
    decidedAt?: string;
  } | null;
  hasPendingOffer: boolean;
  events: any[];
};

export default function DisputeDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { token, user } = useAuth();
  
  const [dispute, setDispute] = useState<any>(null);
  const [negotiation, setNegotiation] = useState<NegotiationData | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [showPropose, setShowPropose] = useState(false);
  const [proposeAmount, setProposeAmount] = useState('');
  const [proposeNote, setProposeNote] = useState('');

  const load = useCallback(async () => {
    if (!token || !id) return;
    try {
      setLoading(true);
      const [disputeRes, negRes] = await Promise.all([
        apiFetch<{ success: boolean; data: any[] }>('/api/disputes', { token }),
        apiFetch<{ success: boolean; data: NegotiationData }>(`/api/disputes/${id}/negotiation`, { token })
      ]);

      if (disputeRes.success) {
        const found = disputeRes.data.find((d: any) => d.id === id);
        if (found) {
          setDispute(found);
        } else {
          setErrorMsg('Dispute not found');
        }
      }
      
      if (negRes.success) {
        setNegotiation(negRes.data);
      }
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : 'Network error');
    } finally {
      setLoading(false);
    }
  }, [token, id]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleAction = async (action: string, extraBody = {}) => {
    try {
      setSubmitting(true);
      await apiFetch(`/api/disputes/${id}/negotiation`, {
        method: 'POST',
        body: { action, ...extraBody },
        token
      });
      setShowPropose(false);
      setProposeAmount('');
      setProposeNote('');
      await load();
    } catch (err) {
      Alert.alert('Action Failed', err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView className="flex-1 bg-stone-100 justify-center items-center">
        <ActivityIndicator size="large" color="#0f766e" />
      </SafeAreaView>
    );
  }

  if (errorMsg || !dispute) {
    return (
      <SafeAreaView className="flex-1 bg-stone-100 p-5">
        <Text className="text-rose-600 font-bold text-lg">{errorMsg || 'Not found'}</Text>
        <Pressable onPress={() => router.back()} className="mt-4 p-3 bg-stone-200 rounded-xl items-center">
            <Text className="font-semibold text-stone-900">Go Back</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  const isMine = dispute.raisedBy?.id === user?.id;
  const eqTitle = dispute.rental?.equipment.title || dispute.trial?.equipment.title;
  const offer = negotiation?.offerCard;
  const isPendingOfferFromOther = offer?.status === 'PENDING' && offer.fromUserId !== user?.id;
  const isPendingOfferFromMe = offer?.status === 'PENDING' && offer.fromUserId === user?.id;

  return (
    <SafeAreaView className="flex-1 bg-stone-100">
      <ScrollView contentContainerStyle={{ padding: 20, gap: 16 }}>
        {/* Dispute Header */}
        <View className="rounded-[32px] bg-white p-6 border border-stone-200 shadow-sm">
           <View className="flex-row items-center justify-between mb-4">
               <View className={`px-3 py-1 rounded-full ${dispute.status === 'OPEN' ? 'bg-amber-100' : dispute.status === 'RESOLVED' ? 'bg-emerald-100' : 'bg-stone-100'}`}>
                   <Text className={`text-[10px] font-black uppercase tracking-widest ${dispute.status === 'OPEN' ? 'text-amber-800' : dispute.status === 'RESOLVED' ? 'text-emerald-800' : 'text-stone-700'}`}>
                     {dispute.status}
                   </Text>
               </View>
               <Text className="text-xs font-bold text-stone-400 uppercase">{formatDate(dispute.createdAt)}</Text>
           </View>
           
           <Text className="text-2xl font-black text-stone-900 tracking-tight">{dispute.title}</Text>
           <Text className="mt-3 text-sm leading-6 text-stone-600 font-medium">{dispute.description}</Text>
           
           <View className="mt-6 border-t border-stone-50 pt-5 gap-4">
              <View>
                <Text className="text-[10px] font-black text-stone-400 uppercase tracking-widest mb-1">Equipment</Text>
                <Text className="text-sm font-bold text-stone-800">{eqTitle}</Text>
              </View>
              
              <View>
                <Text className="text-[10px] font-black text-stone-400 uppercase tracking-widest mb-1">Raised By</Text>
                <Text className="text-sm font-bold text-stone-800">{isMine ? 'You' : `${dispute.raisedBy?.firstName} ${dispute.raisedBy?.lastName}`}</Text>
              </View>
           </View>
        </View>

        {/* Negotiation Offer Card */}
        {offer && (
           <View className={`rounded-[32px] p-6 border shadow-sm ${
             offer.status === 'PENDING' ? 'bg-teal-900 border-teal-800' : 
             offer.status === 'ACCEPTED' ? 'bg-emerald-50 border-emerald-100' : 'bg-rose-50 border-rose-100'
           }`}>
               <View className="flex-row items-center gap-2 mb-3">
                 <Ionicons 
                   name={offer.status === 'PENDING' ? 'time' : offer.status === 'ACCEPTED' ? 'checkmark-circle' : 'close-circle'} 
                   size={20} 
                   color={offer.status === 'PENDING' ? '#ccfbf1' : offer.status === 'ACCEPTED' ? '#065f46' : '#991b1b'} 
                 />
                 <Text className={`text-sm font-black uppercase tracking-widest ${offer.status === 'PENDING' ? 'text-teal-100' : offer.status === 'ACCEPTED' ? 'text-emerald-900' : 'text-rose-900'}`}>
                   Settlement {offer.status}
                 </Text>
               </View>
               
               <Text className={`text-3xl font-black ${offer.status === 'PENDING' ? 'text-white' : 'text-stone-900'}`}>
                 {formatMoney(offer.amount)}
               </Text>
               <Text className={`mt-1 text-xs font-bold ${offer.status === 'PENDING' ? 'text-teal-200' : 'text-stone-500'}`}>
                 {offer.status === 'PENDING' ? 'Proposed refund amount' : `Decision recorded on ${formatDate(offer.decidedAt)}`}
               </Text>

               {isPendingOfferFromOther && (
                 <View className="mt-6 flex-row gap-3">
                   <Pressable 
                     onPress={() => handleAction('accept_settlement')}
                     disabled={submitting}
                     className="flex-1 bg-white rounded-2xl py-4 items-center justify-center shadow-sm"
                   >
                     <Text className="text-teal-900 font-black uppercase tracking-widest text-xs">Accept</Text>
                   </Pressable>
                   <Pressable 
                     onPress={() => handleAction('reject_settlement')}
                     disabled={submitting}
                     className="flex-1 bg-rose-500 rounded-2xl py-4 items-center justify-center shadow-sm"
                   >
                     <Text className="text-white font-black uppercase tracking-widest text-xs">Reject</Text>
                   </Pressable>
                 </View>
               )}

               {isPendingOfferFromMe && (
                 <View className="mt-6 bg-white/10 rounded-2xl px-4 py-3 border border-white/10">
                   <Text className="text-xs font-bold text-teal-100 text-center">Awaiting response from the other party</Text>
                 </View>
               )}
           </View>
        )}

        {/* Action Buttons */}
        {dispute.status === 'OPEN' && !negotiation?.hasPendingOffer && !showPropose && (
          <Pressable 
            onPress={() => setShowPropose(true)}
            className="rounded-[24px] bg-teal-700 p-5 flex-row items-center justify-center gap-2 shadow-sm shadow-teal-900/20"
          >
            <Ionicons name="add-circle" size={24} color="white" />
            <Text className="text-white font-black uppercase tracking-widest text-sm">Propose Settlement</Text>
          </Pressable>
        )}

        {/* Propose Form */}
        {showPropose && (
          <View className="rounded-[32px] bg-white p-6 border border-teal-200 shadow-md">
            <Text className="text-lg font-black text-stone-900 mb-4">New Settlement Proposal</Text>
            
            <View className="mb-4">
              <Text className="text-[10px] font-black text-stone-400 uppercase tracking-widest mb-2">Refund Amount (ETB)</Text>
              <TextInput 
                value={proposeAmount}
                onChangeText={setProposeAmount}
                keyboardType="numeric"
                placeholder="e.g. 500"
                className="bg-stone-50 border border-stone-200 rounded-2xl px-4 py-4 text-lg font-bold text-stone-900"
              />
            </View>

            <View className="mb-6">
              <Text className="text-[10px] font-black text-stone-400 uppercase tracking-widest mb-2">Note / Message</Text>
              <TextInput 
                value={proposeNote}
                onChangeText={setProposeNote}
                placeholder="Brief explanation..."
                multiline
                numberOfLines={3}
                className="bg-stone-50 border border-stone-200 rounded-2xl px-4 py-3 text-sm font-medium text-stone-700 min-h-[100]"
              />
            </View>

            <View className="flex-row gap-3">
              <Pressable 
                onPress={() => handleAction('propose_settlement', { amount: parseFloat(proposeAmount), note: proposeNote })}
                disabled={submitting || !proposeAmount}
                className="flex-1 bg-teal-700 rounded-2xl py-4 items-center justify-center"
              >
                <Text className="text-white font-black uppercase tracking-widest text-xs">Submit Proposal</Text>
              </Pressable>
              <Pressable 
                onPress={() => setShowPropose(false)}
                className="bg-stone-100 rounded-2xl px-6 py-4 items-center justify-center"
              >
                <Text className="text-stone-500 font-bold uppercase tracking-widest text-xs">Cancel</Text>
              </Pressable>
            </View>
          </View>
        )}

        {/* Escalation */}
        {dispute.status === 'OPEN' && (
          <Pressable 
            onPress={() => {
              Alert.alert(
                'Escalate to Admin',
                'Are you sure you want to escalate this to an administrator for final resolution?',
                [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Escalate', style: 'destructive', onPress: () => handleAction('escalate_to_admin') }
                ]
              );
            }}
            disabled={submitting}
            className="rounded-[24px] border border-rose-200 bg-rose-50 p-5 flex-row items-center justify-center gap-2"
          >
            <Ionicons name="warning" size={20} color="#991b1b" />
            <Text className="text-rose-900 font-black uppercase tracking-widest text-xs">Escalate to Admin</Text>
          </Pressable>
        )}

        {/* Activity Feed */}
        <View className="mt-4">
          <Text className="text-[10px] font-black text-stone-400 uppercase tracking-widest mb-4 ml-2">Negotiation Activity</Text>
          {negotiation?.events.slice().reverse().map((ev: any) => (
            <View key={ev.id} className="mb-4 bg-white rounded-3xl p-5 border border-stone-100 shadow-sm">
               <View className="flex-row items-center justify-between mb-2">
                 <Text className="text-xs font-black text-teal-800 uppercase">
                   {ev.actorId === user?.id ? 'You' : 'Other Party'}
                 </Text>
                 <Text className="text-[10px] font-bold text-stone-400 uppercase">{formatDateTime(ev.createdAt)}</Text>
               </View>
               <Text className="text-sm font-medium text-stone-700 leading-5">{ev.message}</Text>
               {ev.metadata?.kind === 'SETTLEMENT_PROPOSAL' && (
                 <View className="mt-3 bg-stone-50 rounded-xl px-3 py-2 border border-stone-100">
                    <Text className="text-xs font-bold text-stone-600">Proposed: {formatMoney(ev.metadata.amount)}</Text>
                 </View>
               )}
            </View>
          ))}
        </View>

        <Pressable onPress={() => router.back()} className="rounded-2xl border border-stone-200 bg-stone-50 px-4 py-5 w-full items-center mt-4">
          <Text className="font-bold text-stone-500 uppercase tracking-widest text-xs">Back to List</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}
