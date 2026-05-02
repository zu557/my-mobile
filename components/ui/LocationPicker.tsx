import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, TextInput, Pressable, ScrollView, ActivityIndicator, StyleSheet, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { API_BASE_URL } from '@/lib/api';

// Native module safety
let MapView: any = null;
let Marker: any = null;
let Location: any = null;

try {
  const Maps = require('react-native-maps');
  MapView = Maps.default || Maps;
  Marker = Maps.Marker;
  Location = require('expo-location');
} catch (e) {
  console.warn('Native map/location modules not available');
}

const DEFAULT_CENTER = {
  latitude: 9.032,
  longitude: 38.746,
  latitudeDelta: 0.1,
  longitudeDelta: 0.1,
};

type LocationValue = {
  latitude: number;
  longitude: number;
  label: string;
};

type Props = {
  latitude: number | null;
  longitude: number | null;
  label: string;
  onChange: (val: LocationValue) => void;
};

const LOCATION_AREA_PRESETS = [
  { id: 'addis-ababa', name: 'Addis Ababa', lat: 9.032, lon: 38.746 },
  { id: 'dire-dawa', name: 'Dire Dawa', lat: 9.6, lon: 41.866 },
  { id: 'mekelle', name: 'Mekelle', lat: 13.496, lon: 39.475 },
  { id: 'hawassa', name: 'Hawassa', lat: 7.062, lon: 38.476 },
  { id: 'bahir-dar', name: 'Bahir Dar', lat: 11.595, lon: 37.39 },
  { id: 'adama', name: 'Adama', lat: 8.541, lon: 39.268 },
];

export function LocationPicker({ latitude, longitude, label, onChange }: Props) {
  const mapRef = useRef<MapView>(null);
  const [searchQ, setSearchQ] = useState('');
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<{ lat: number; lon: number; label: string }[]>([]);
  const [resolving, setResolving] = useState(false);
  const [showPresets, setShowPresets] = useState(false);

  const reverseGeocode = async (lat: number, lon: number) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/geocode?lat=${lat}&lon=${lon}`);
      const json = await res.json();
      if (json.success && json.data.label) {
        return json.data.label;
      }
    } catch (e) {
      console.warn('Reverse geocode failed', e);
    }
    return `${lat.toFixed(5)}, ${lon.toFixed(5)}`;
  };

  const handleMapPress = async (e: any) => {
    const { latitude: lat, longitude: lon } = e.nativeEvent.coordinate;
    setResolving(true);
    const lbl = await reverseGeocode(lat, lon);
    setResolving(false);
    onChange({ latitude: lat, longitude: lon, label: lbl });
  };

  const handleMarkerDragEnd = async (e: any) => {
    const { latitude: lat, longitude: lon } = e.nativeEvent.coordinate;
    setResolving(true);
    const lbl = await reverseGeocode(lat, lon);
    setResolving(false);
    onChange({ latitude: lat, longitude: lon, label: lbl });
  };

  const runSearch = async () => {
    if (!searchQ.trim() || searchQ.length < 2) return;
    setSearching(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/geocode?q=${encodeURIComponent(searchQ)}`);
      const json = await res.json();
      setResults(json.success && json.data.results ? json.data.results : []);
    } catch (e) {
      console.warn('Search failed', e);
    } finally {
      setSearching(false);
    }
  };

  const useMyLocation = async () => {
    if (!Location) {
      alert('Location services not available');
      return;
    }
    let { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      alert('Permission to access location was denied');
      return;
    }

    setResolving(true);
    try {
      let location = await Location.getCurrentPositionAsync({});
      const { latitude: lat, longitude: lon } = location.coords;
      const lbl = await reverseGeocode(lat, lon);
      
      mapRef.current?.animateToRegion({
        latitude: lat,
        longitude: lon,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      });

      onChange({ latitude: lat, longitude: lon, label: lbl });
    } catch (e) {
      alert('Could not get current location');
    } finally {
      setResolving(false);
    }
  };

  const pickPreset = async (p: typeof LOCATION_AREA_PRESETS[0]) => {
    mapRef.current?.animateToRegion({
      latitude: p.lat,
      longitude: p.lon,
      latitudeDelta: 0.05,
      longitudeDelta: 0.05,
    });
    const lbl = await reverseGeocode(p.lat, p.lon);
    onChange({ latitude: p.lat, longitude: p.lon, label: lbl });
    setShowPresets(false);
  };

  const pickResult = async (r: { lat: number; lon: number; label: string }) => {
    mapRef.current?.animateToRegion({
      latitude: r.lat,
      longitude: r.lon,
      latitudeDelta: 0.01,
      longitudeDelta: 0.01,
    });
    onChange({ latitude: r.lat, longitude: r.lon, label: r.label });
    setResults([]);
    setSearchQ('');
  };

  return (
    <View className="gap-3">
      {/* Search Bar */}
      <View className="flex-row gap-2">
        <View className="flex-1 relative">
          <TextInput
            value={searchQ}
            onChangeText={setSearchQ}
            placeholder="Search address in Ethiopia..."
            className="bg-white border border-stone-200 rounded-xl px-4 py-3 text-sm pr-10"
            onSubmitEditing={runSearch}
          />
          {searching && (
            <ActivityIndicator size="small" color="#0f766e" className="absolute right-3 top-3" />
          )}
        </View>
        <Pressable 
          onPress={useMyLocation}
          className="bg-teal-50 border border-teal-200 rounded-xl px-3 items-center justify-center"
        >
          <Ionicons name="navigate" size={18} color="#0f766e" />
        </Pressable>
      </View>

      {/* Results Dropdown */}
      {results.length > 0 && (
        <View className="bg-white border border-stone-200 rounded-xl overflow-hidden shadow-lg z-20">
          <ScrollView style={{ maxHeight: 200 }}>
            {results.map((r, i) => (
              <Pressable 
                key={i} 
                onPress={() => pickResult(r)}
                className="px-4 py-3 border-b border-stone-50 active:bg-stone-50"
              >
                <Text className="text-xs text-stone-800">{r.label}</Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}

      {/* Quick Area Chips */}
      <View>
        <Text className="text-[10px] font-bold text-stone-400 uppercase tracking-widest mb-2 ml-1">Quick Area</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="gap-2">
          {LOCATION_AREA_PRESETS.map(p => (
            <Pressable 
              key={p.id} 
              onPress={() => pickPreset(p)}
              className="bg-stone-100 px-4 py-2 rounded-full border border-stone-200 mr-2"
            >
              <Text className="text-[10px] font-bold text-stone-600">{p.name}</Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      {/* Map */}
      <View className="h-60 rounded-3xl overflow-hidden border border-stone-200 bg-stone-100">
        {MapView && Marker ? (
          <MapView
            ref={mapRef}
            style={StyleSheet.absoluteFill}
            initialRegion={
              latitude && longitude 
                ? { latitude, longitude, latitudeDelta: 0.01, longitudeDelta: 0.01 }
                : DEFAULT_CENTER
            }
            onPress={handleMapPress}
          >
            {latitude && longitude && (
              <Marker
                coordinate={{ latitude, longitude }}
                draggable
                onDragEnd={handleMarkerDragEnd}
                pinColor="#0f766e"
              />
            )}
          </MapView>
        ) : (
          <View className="flex-1 items-center justify-center p-6">
            <Ionicons name="map-outline" size={32} color="#a8a29e" />
            <Text className="text-xs text-stone-500 text-center mt-2">Interactive map is unavailable. Please use search or GPS.</Text>
          </View>
        )}
        
        {resolving && (
          <View className="absolute inset-0 items-center justify-center bg-white/40">
            <ActivityIndicator color="#0f766e" />
          </View>
        )}
      </View>

      {/* Selected Info */}
      <View className="bg-white border border-stone-100 rounded-2xl p-4 flex-row gap-3">
        <Ionicons name="location" size={20} color="#0f766e" />
        <View className="flex-1">
          <Text className="text-[10px] font-black text-stone-400 uppercase tracking-widest">Handover Location</Text>
          <Text className="text-sm font-bold text-stone-900 mt-1" numberOfLines={2}>
            {latitude && longitude ? label || 'Resolving address...' : 'Tap the map to set location'}
          </Text>
          {latitude && longitude && (
            <Text className="text-[10px] font-mono text-stone-400 mt-1">
              {latitude.toFixed(6)}, {longitude.toFixed(6)}
            </Text>
          )}
        </View>
      </View>
    </View>
  );
}
