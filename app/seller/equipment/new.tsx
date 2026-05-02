import { useCallback, useState } from 'react';
import { View, Text, ScrollView, Pressable, TextInput, Alert, Platform, ActivityIndicator, Switch } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { LocationPicker } from '@/components/ui/LocationPicker';
import { useAuth } from '@/store/useAuth';
import { API_BASE_URL } from '@/lib/api';

const CATEGORIES = [
  'Generators & Power',
  'Tools & Hardware',
  'Heavy Machinery',
  'Events & Catering',
  'Photography & Cameras',
  'Vehicles & Trailers',
  'IT & Electronics',
  'Construction Equipment',
  'Lawn & Garden',
];

const CONDITIONS = [
  { value: 'EXCELLENT', label: 'Excellent (Like New)' },
  { value: 'GOOD', label: 'Good (Minor Wear)' },
  { value: 'FAIR', label: 'Fair (Visible Wear)' },
  { value: 'POOR', label: 'Poor (Damaged)' },
];

const POWER_SOURCES = [
  { value: 'NONE', label: 'No Power Required' },
  { value: 'ELECTRIC_CORDED', label: 'Electric (Corded)' },
  { value: 'ELECTRIC_BATTERY', label: 'Electric (Battery)' },
  { value: 'DIESEL', label: 'Diesel' },
  { value: 'GASOLINE', label: 'Gasoline' },
  { value: 'HYDRAULIC', label: 'Hydraulic' },
  { value: 'PNEUMATIC', label: 'Pneumatic' },
];

export default function NewEquipmentScreen() {
  const { token } = useAuth();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);

  // --- Step 1: Basics ---
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [condition, setCondition] = useState('GOOD');
  const [location, setLocation] = useState('');
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [serialNumber, setSerialNumber] = useState('');
  const [yearManufactured, setYearManufactured] = useState('');
  const [powerSource, setPowerSource] = useState('NONE');
  const [weightKg, setWeightKg] = useState('');
  const [showIdentity, setShowIdentity] = useState(false);

  // --- Step 2: Pricing & Options ---
  const [pricePerDay, setPricePerDay] = useState('');
  const [pricePerWeek, setPricePerWeek] = useState('');
  const [pricePerMonth, setPricePerMonth] = useState('');
  const [deposit, setDeposit] = useState('');
  const [isAvailableForRent, setIsAvailableForRent] = useState(true);
  const [isAvailableForTrial, setIsAvailableForTrial] = useState(false);
  const [isAvailableForSale, setIsAvailableForSale] = useState(false);
  const [purchasePrice, setPurchasePrice] = useState('');
  const [operatorIncluded, setOperatorIncluded] = useState(false);

  // --- Step 3: Photos & Specs ---
  const [images, setImages] = useState<{ uri: string, mimeType?: string, fileName?: string | null }[]>([]);
  const [specs, setSpecs] = useState<{ key: string, value: string }[]>([{ key: '', value: '' }]);

  const pickImage = async () => {
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: true,
      selectionLimit: 10,
      quality: 0.8,
    });

    if (!result.canceled && result.assets) {
      const newImages = result.assets.map((asset: any) => ({
        uri: asset.uri,
        mimeType: asset.mimeType || 'image/jpeg',
        fileName: asset.fileName || `upload-${Date.now()}`
      }));
      setImages(prev => [...prev, ...newImages].slice(0, 10));
    }
  };

  const removeImage = (index: number) => {
    setImages(prev => prev.filter((_, i) => i !== index));
  };

  const addSpec = () => setSpecs(prev => [...prev, { key: '', value: '' }]);
  const updateSpec = (idx: number, field: 'key' | 'value', val: string) => {
    const next = [...specs];
    next[idx][field] = val;
    setSpecs(next);
  };
  const removeSpec = (idx: number) => setSpecs(prev => prev.filter((_, i) => i !== idx));

  const validateStep = (s: number) => {
    if (s === 1) {
      if (!title.trim()) return 'Title is required';
      if (!description.trim()) return 'Description is required';
    } else if (s === 2) {
      if (isAvailableForRent && !pricePerDay) return 'Daily rate is required for rentals';
      if (!deposit) return 'Refundable security deposit is required';
      if (isAvailableForSale && !purchasePrice) return 'Purchase price is required for sale';
    }
    return null;
  };

  const nextStep = () => {
    const err = validateStep(step);
    if (err) {
      Alert.alert('Validation', err);
      return;
    }
    setStep(prev => prev + 1);
  };

  const prevStep = () => setStep(prev => prev - 1);

  const submit = async () => {
    if (images.length === 0) {
      Alert.alert('Photos', 'Please add at least one photo.');
      return;
    }

    try {
      setLoading(true);
      const formData = new FormData();
      formData.append('title', title);
      formData.append('description', description);
      formData.append('category', category);
      formData.append('condition', condition);
      if (location) formData.append('location', location);
      if (latitude != null) formData.append('latitude', String(latitude));
      if (longitude != null) formData.append('longitude', String(longitude));

      formData.append('pricePerDay', pricePerDay || '0');
      formData.append('pricePerWeek', pricePerWeek || '0');
      formData.append('pricePerMonth', pricePerMonth || '0');
      formData.append('deposit', deposit || '0');
      
      formData.append('isAvailableForRent', String(isAvailableForRent));
      formData.append('isAvailableForTrial', String(isAvailableForTrial));
      formData.append('isAvailableForSale', String(isAvailableForSale));
      if (purchasePrice) formData.append('purchasePrice', purchasePrice);
      formData.append('operatorIncluded', String(operatorIncluded));

      if (brand) formData.append('brand', brand);
      if (model) formData.append('model', model);
      if (serialNumber) formData.append('serialNumber', serialNumber);
      if (yearManufactured) formData.append('yearManufactured', yearManufactured);
      formData.append('powerSource', powerSource);
      if (weightKg) formData.append('weightKg', weightKg);

      const specsObject: Record<string, string> = {};
      specs.forEach(s => {
        if (s.key.trim() && s.value.trim()) specsObject[s.key.trim()] = s.value.trim();
      });
      formData.append('specifications', JSON.stringify(specsObject));

      images.forEach((img, i) => {
        const file = {
          uri: Platform.OS === 'ios' ? img.uri.replace('file://', '') : img.uri,
          type: img.mimeType || 'image/jpeg',
          name: img.fileName || `image-${i}.jpg`
        };
        // @ts-ignore
        formData.append('images', file);
      });

      const response = await fetch(`${API_BASE_URL}/api/seller/equipment`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json',
        },
        body: formData,
      });

      const data = await response.json();
      if (data.success) {
        Alert.alert('Success', 'Listing published!', [
          { text: 'OK', onPress: () => router.replace('/(tabs)/garage' as never) }
        ]);
      } else {
        throw new Error(data.message || 'Failed to list equipment');
      }
    } catch (e) {
      Alert.alert('Error', e instanceof Error ? e.message : 'Network error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-stone-50" edges={['top']}>
      {/* Header */}
      <View className="px-6 py-4 bg-white border-b border-stone-200 flex-row items-center justify-between">
        <Pressable onPress={() => router.back()} className="w-10 h-10 items-center justify-center">
          <Ionicons name="close" size={24} color="#1c1917" />
        </Pressable>
        <View className="items-center">
          <Text className="text-sm font-black uppercase tracking-widest text-stone-400">Step {step} of 3</Text>
          <Text className="text-base font-bold text-stone-900">
            {step === 1 ? 'Basic Details' : step === 2 ? 'Pricing & Options' : 'Photos & Specs'}
          </Text>
        </View>
        <View className="w-10" />
      </View>

      <ScrollView contentContainerStyle={{ padding: 24, paddingBottom: 120 }} showsVerticalScrollIndicator={false}>
        {step === 1 && (
          <View className="gap-6">
            <View>
              <Text className="text-[10px] font-black text-stone-400 uppercase tracking-widest mb-2">Equipment Title</Text>
              <TextInput value={title} onChangeText={setTitle} placeholder="e.g. 5kVA Diesel Generator" className="rounded-2xl bg-white border border-stone-200 px-5 py-4 text-base font-bold text-stone-900 shadow-sm" />
            </View>

            <View>
              <Text className="text-[10px] font-black text-stone-400 uppercase tracking-widest mb-2">Description</Text>
              <TextInput value={description} onChangeText={setDescription} multiline numberOfLines={4} textAlignVertical="top" placeholder="Technical specs, features, included accessories..." className="rounded-2xl bg-white border border-stone-200 px-5 py-4 text-base text-stone-700 min-h-[120px] shadow-sm" />
            </View>

            <View>
              <Text className="text-[10px] font-black text-stone-400 uppercase tracking-widest mb-2">Category</Text>
              <View className="flex-row flex-wrap gap-2">
                {CATEGORIES.map(cat => (
                  <Pressable key={cat} onPress={() => setCategory(cat)} className={`px-4 py-2.5 rounded-xl border ${category === cat ? 'bg-teal-800 border-teal-800' : 'bg-white border-stone-200'}`}>
                    <Text className={`text-xs font-bold ${category === cat ? 'text-white' : 'text-stone-600'}`}>{cat}</Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View>
              <Text className="text-[10px] font-black text-stone-400 uppercase tracking-widest mb-2">Condition</Text>
              <View className="flex-row flex-wrap gap-2">
                {CONDITIONS.map(c => (
                  <Pressable key={c.value} onPress={() => setCondition(c.value)} className={`px-4 py-2.5 rounded-xl border ${condition === c.value ? 'bg-teal-800 border-teal-800' : 'bg-white border-stone-200'}`}>
                    <Text className={`text-xs font-bold ${condition === c.value ? 'text-white' : 'text-stone-600'}`}>{c.label}</Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View>
              <Text className="text-[10px] font-black text-stone-400 uppercase tracking-widest mb-4">Equipment location</Text>
              <Text className="text-xs text-stone-500 mb-4 ml-1">Search, use GPS, or pick a city so the pin matches where handover happens.</Text>
              <LocationPicker 
                latitude={latitude}
                longitude={longitude}
                label={location}
                onChange={(val) => {
                  setLatitude(val.latitude);
                  setLongitude(val.longitude);
                  setLocation(val.label);
                }}
              />
            </View>

            <Pressable onPress={() => setShowIdentity(!showIdentity)} className="flex-row items-center justify-between py-4 border-t border-stone-200">
              <Text className="text-sm font-bold text-stone-600">Equipment Identity (Optional)</Text>
              <Ionicons name={showIdentity ? "chevron-up" : "chevron-down"} size={20} color="#78716c" />
            </Pressable>

            {showIdentity && (
              <View className="gap-4">
                <View className="flex-row gap-4">
                  <View className="flex-1">
                    <Text className="text-xs text-stone-400 mb-1">Brand</Text>
                    <TextInput value={brand} onChangeText={setBrand} placeholder="Bosch" className="rounded-xl border border-stone-200 bg-white px-4 py-3" />
                  </View>
                  <View className="flex-1">
                    <Text className="text-xs text-stone-400 mb-1">Model</Text>
                    <TextInput value={model} onChangeText={setModel} placeholder="X-200" className="rounded-xl border border-stone-200 bg-white px-4 py-3" />
                  </View>
                </View>
                <View className="flex-row gap-4">
                  <View className="flex-1">
                    <Text className="text-xs text-stone-400 mb-1">Serial No.</Text>
                    <TextInput value={serialNumber} onChangeText={setSerialNumber} placeholder="SN123..." className="rounded-xl border border-stone-200 bg-white px-4 py-3" />
                  </View>
                  <View className="flex-1">
                    <Text className="text-xs text-stone-400 mb-1">Year</Text>
                    <TextInput value={yearManufactured} onChangeText={setYearManufactured} keyboardType="numeric" placeholder="2022" className="rounded-xl border border-stone-200 bg-white px-4 py-3" />
                  </View>
                </View>
                <View>
                  <Text className="text-xs text-stone-400 mb-1">Power Source</Text>
                  <View className="flex-row flex-wrap gap-2">
                    {POWER_SOURCES.map(p => (
                      <Pressable key={p.value} onPress={() => setPowerSource(p.value)} className={`px-3 py-2 rounded-lg border ${powerSource === p.value ? 'bg-stone-800 border-stone-800' : 'bg-white border-stone-200'}`}>
                        <Text className={`text-[10px] font-bold ${powerSource === p.value ? 'text-white' : 'text-stone-500'}`}>{p.label}</Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
              </View>
            )}
          </View>
        )}

        {step === 2 && (
          <View className="gap-8">
            <View className="bg-white rounded-[32px] p-6 border border-stone-100 shadow-sm gap-6">
              <Text className="text-sm font-black text-stone-900 uppercase tracking-widest">Rates & Deposit</Text>
              <View className="gap-4">
                <View>
                  <Text className="text-xs font-bold text-stone-400 mb-2">DAILY RATE (ETB)</Text>
                  <TextInput value={pricePerDay} onChangeText={setPricePerDay} keyboardType="numeric" placeholder="0.00" className="text-3xl font-black text-teal-800 border-b-2 border-teal-50 py-2" />
                </View>
                <View className="flex-row gap-4">
                  <View className="flex-1">
                    <Text className="text-xs font-bold text-stone-400 mb-1">WEEKLY</Text>
                    <TextInput value={pricePerWeek} onChangeText={setPricePerWeek} keyboardType="numeric" placeholder="Optional" className="bg-stone-50 rounded-xl px-4 py-3 font-bold" />
                  </View>
                  <View className="flex-1">
                    <Text className="text-xs font-bold text-stone-400 mb-1">MONTHLY</Text>
                    <TextInput value={pricePerMonth} onChangeText={setPricePerMonth} keyboardType="numeric" placeholder="Optional" className="bg-stone-50 rounded-xl px-4 py-3 font-bold" />
                  </View>
                </View>
                <View>
                  <Text className="text-xs font-bold text-stone-400 mb-1">SECURITY DEPOSIT * (ETB)</Text>
                  <TextInput value={deposit} onChangeText={setDeposit} keyboardType="numeric" placeholder="Refundable amount" className="bg-stone-50 rounded-xl px-4 py-3 font-bold" />
                </View>
              </View>
            </View>

            <View className="gap-4">
              <Text className="text-sm font-black text-stone-900 uppercase tracking-widest ml-1">Availability Options</Text>
              
              <View className="bg-white rounded-3xl p-5 border border-stone-100 gap-4">
                <View className="flex-row items-center justify-between">
                  <View>
                    <Text className="font-bold text-stone-900">Enable Rentals</Text>
                    <Text className="text-xs text-stone-500">Allow users to book for set dates</Text>
                  </View>
                  <Switch value={isAvailableForRent} onValueChange={setIsAvailableForRent} trackColor={{ true: '#0f766e' }} />
                </View>
                <View className="flex-row items-center justify-between">
                  <View>
                    <Text className="font-bold text-stone-900">Enable Trial</Text>
                    <Text className="text-xs text-stone-500">Try-before-buy requests</Text>
                  </View>
                  <Switch value={isAvailableForTrial} onValueChange={setIsAvailableForTrial} trackColor={{ true: '#0f766e' }} />
                </View>
                <View className="flex-row items-center justify-between">
                  <View>
                    <Text className="font-bold text-stone-900">Enable Sale</Text>
                    <Text className="text-xs text-stone-500">List for direct purchase</Text>
                  </View>
                  <Switch value={isAvailableForSale} onValueChange={setIsAvailableForSale} trackColor={{ true: '#0f766e' }} />
                </View>
                {isAvailableForSale && (
                  <View className="mt-2 border-t border-stone-50 pt-4">
                    <Text className="text-xs font-bold text-stone-400 mb-1">PURCHASE PRICE (ETB)</Text>
                    <TextInput value={purchasePrice} onChangeText={setPurchasePrice} keyboardType="numeric" placeholder="Outright sale price" className="bg-teal-50 rounded-xl px-4 py-3 font-bold text-teal-900" />
                  </View>
                )}
                <View className="flex-row items-center justify-between mt-2 border-t border-stone-50 pt-4">
                  <View>
                    <Text className="font-bold text-stone-900">Operator Included</Text>
                    <Text className="text-xs text-stone-500">You provide a qualified operator</Text>
                  </View>
                  <Switch value={operatorIncluded} onValueChange={setOperatorIncluded} trackColor={{ true: '#0f766e' }} />
                </View>
              </View>
            </View>
          </View>
        )}

        {step === 3 && (
          <View className="gap-8">
            <View>
              <Text className="text-sm font-black text-stone-900 uppercase tracking-widest mb-4 ml-1">Photos (Up to 10)</Text>
              <View className="flex-row flex-wrap gap-3">
                {images.map((img, idx) => (
                  <View key={idx} className="relative">
                    <Image source={{ uri: img.uri }} style={{ width: 100, height: 100, borderRadius: 20 }} contentFit="cover" />
                    <Pressable onPress={() => removeImage(idx)} className="absolute -top-2 -right-2 bg-rose-500 rounded-full p-1 border-2 border-white">
                      <Ionicons name="close" size={12} color="white" />
                    </Pressable>
                  </View>
                ))}
                {images.length < 10 && (
                  <Pressable onPress={pickImage} className="w-[100px] h-[100px] rounded-[20px] border-2 border-dashed border-stone-200 bg-white items-center justify-center">
                    <Ionicons name="camera-outline" size={32} color="#a8a29e" />
                  </Pressable>
                )}
              </View>
            </View>

            <View>
              <View className="flex-row items-center justify-between mb-4 px-1">
                <Text className="text-sm font-black text-stone-900 uppercase tracking-widest">Specifications</Text>
                <Pressable onPress={addSpec} className="flex-row items-center gap-1">
                  <Ionicons name="add-circle" size={20} color="#0f766e" />
                  <Text className="text-xs font-bold text-teal-700">Add Field</Text>
                </Pressable>
              </View>
              <View className="gap-3">
                {specs.map((s, idx) => (
                  <View key={idx} className="flex-row gap-2 items-center">
                    <TextInput value={s.key} onChangeText={(v) => updateSpec(idx, 'key', v)} placeholder="Key (e.g. Color)" className="flex-1 bg-white border border-stone-200 rounded-xl px-4 py-3 text-xs font-bold" />
                    <TextInput value={s.value} onChangeText={(v) => updateSpec(idx, 'value', v)} placeholder="Value (e.g. Red)" className="flex-1 bg-white border border-stone-200 rounded-xl px-4 py-3 text-xs" />
                    <Pressable onPress={() => removeSpec(idx)}>
                      <Ionicons name="trash-outline" size={18} color="#ef4444" />
                    </Pressable>
                  </View>
                ))}
              </View>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Footer Navigation */}
      <View className="absolute bottom-0 left-0 right-0 bg-white border-t border-stone-200 px-6 py-4 flex-row items-center justify-between">
        {step > 1 ? (
          <Pressable onPress={prevStep} className="px-6 py-4 rounded-2xl bg-stone-100">
            <Text className="font-bold text-stone-600">Back</Text>
          </Pressable>
        ) : (
          <View className="w-20" />
        )}

        <Pressable 
          disabled={loading}
          onPress={step === 3 ? submit : nextStep}
          className={`flex-1 ml-4 rounded-2xl px-6 py-4 flex-row items-center justify-center gap-2 ${loading ? 'bg-stone-300' : 'bg-teal-800'}`}
        >
          {loading ? (
            <ActivityIndicator color="white" />
          ) : (
            <>
              <Text className="text-white font-black uppercase tracking-widest text-sm">
                {step === 3 ? 'Publish Listing' : 'Continue'}
              </Text>
              {step < 3 && <Ionicons name="arrow-forward" size={18} color="white" />}
            </>
          )}
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
