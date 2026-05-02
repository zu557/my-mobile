import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, Pressable, ActivityIndicator } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/store/useAuth';

type Props = {
  type: 'delivery' | 'return';
  rentalId: string;
  onCancel: () => void;
};

export function HandoffGenerator({ type, rentalId, onCancel }: Props) {
  const { token } = useAuth();
  const [qrToken, setQrToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchToken = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMsg(null);
      const res = await apiFetch<{ success: boolean; data?: { token: string }; message?: string }>(
        `/api/handoff/rentals/${rentalId}/${type}`,
        { method: 'POST', token }
      );
      if (res.success && res.data?.token) {
        setQrToken(res.data.token);
      } else {
        setErrorMsg(res.message || 'Failed to generate QR token');
      }
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  }, [rentalId, type, token]);

  useEffect(() => {
    void fetchToken();
  }, [fetchToken]);

  const targetRole = type === 'delivery' ? 'Seller' : 'Buyer';

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Secure Handoff</Text>
      <Text style={styles.subtitle}>Show this code to the {targetRole} to scan</Text>
      
      <View style={styles.qrContainer}>
        {loading && <ActivityIndicator size="large" color="#14b8a6" />}
        {errorMsg && (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{errorMsg}</Text>
          </View>
        )}
        {qrToken && (
           <QRCode 
              value={qrToken} 
              size={260} 
              color="#1c1917"
              backgroundColor="#ffffff"
           />
        )}
      </View>
      
      {errorMsg && (
        <Pressable style={styles.retryBtn} onPress={fetchToken}>
          <Text style={styles.btnText}>Try Again</Text>
        </Pressable>
      )}

      <View style={styles.buttonContainer}>
        <Pressable style={styles.cancelBtn} onPress={onCancel}>
          <Text style={styles.btnText}>Close</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#f5f5f4' },
  title: { fontSize: 28, fontWeight: 'bold', color: '#1c1917', marginBottom: 8 },
  subtitle: { fontSize: 16, color: '#57534e', marginBottom: 32 },
  qrContainer: { 
    padding: 24, 
    backgroundColor: '#fff', 
    borderRadius: 24, 
    elevation: 8, 
    shadowColor: '#000', 
    shadowOpacity: 0.15, 
    shadowRadius: 15,
    shadowOffset: { width: 0, height: 4 },
    minWidth: 300,
    minHeight: 300,
    alignItems: 'center',
    justifyContent: 'center'
  },
  errorBox: { padding: 20 },
  errorText: { color: '#ef4444', textAlign: 'center', fontSize: 16 },
  buttonContainer: { marginTop: 40, width: '100%', paddingHorizontal: 40 },
  retryBtn: { marginTop: 20, backgroundColor: '#14b8a6', paddingVertical: 14, paddingHorizontal: 30, borderRadius: 16 },
  cancelBtn: { backgroundColor: '#52525b', paddingVertical: 14, borderRadius: 16, alignItems: 'center' },
  btnText: { color: '#fff', fontSize: 16, fontWeight: 'bold' }
});
