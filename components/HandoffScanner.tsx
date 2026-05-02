import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/store/useAuth';

type Props = {
  onScanned: (data: any, message: string) => void;
  onCancel: () => void;
};

export function HandoffScanner({ onScanned, onCancel }: Props) {
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [processing, setProcessing] = useState(false);
  const { token } = useAuth();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!permission) {
    return <View style={styles.center}><Text>Requesting camera permission...</Text></View>;
  }
  
  if (!permission.granted) {
    return (
      <View style={styles.container}>
        <Text style={styles.text}>We need your permission to show the camera</Text>
        <Pressable style={styles.btn} onPress={requestPermission}>
            <Text style={styles.btnText}>Grant Permission</Text>
        </Pressable>
        <Pressable style={[styles.btn, {backgroundColor: '#52525b'}]} onPress={onCancel}>
            <Text style={styles.btnText}>Cancel</Text>
        </Pressable>
      </View>
    );
  }

  const handleBarCodeScanned = async (result: { type: string; data: string }) => {
    setScanned(true);
    setProcessing(true);
    setErrorMsg(null);
    try {
      const res = await apiFetch<{success: boolean; message: string; data: any; code?: string}>('/api/handoff/consume', {
        method: 'POST',
        token,
        body: { token: result.data }
      });
      if (res.success) {
        onScanned(res.data, res.message);
      } else {
        setErrorMsg(res.message || 'Error processing QR code');
      }
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : 'Unknown error');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <View style={styles.container}>
      <CameraView
        onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
        barcodeScannerSettings={{
          barcodeTypes: ["qr"],
        }}
        style={StyleSheet.absoluteFillObject}
      />
      
      <View style={styles.topBar}>
          <Text style={styles.topBarText}>Position QR code in frame</Text>
      </View>

      {processing && (
        <View style={styles.overlay}>
          <Text style={styles.overlayText}>Processing scan...</Text>
        </View>
      )}
      
      {errorMsg && (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{errorMsg}</Text>
          <Pressable style={styles.btn} onPress={() => setScanned(false)}>
              <Text style={styles.btnText}>Tap to Scan Again</Text>
          </Pressable>
        </View>
      )}
      
      <View style={styles.buttonContainer}>
        <Pressable style={[styles.btn, {backgroundColor: '#ef4444'}]} onPress={onCancel}>
          <Text style={styles.btnText}>Cancel Scan</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', backgroundColor: '#000', alignItems: 'center' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  text: { color: '#fff', marginBottom: 20, fontSize: 16 },
  topBar: { position: 'absolute', top: 50, backgroundColor: 'rgba(0,0,0,0.6)', paddingHorizontal: 20, paddingVertical: 10, borderRadius: 20 },
  topBarText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  overlay: { position: 'absolute', backgroundColor: 'rgba(0,0,0,0.8)', padding: 20, borderRadius: 16 },
  overlayText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  errorBox: { position: 'absolute', bottom: 120, backgroundColor: 'rgba(0,0,0,0.8)', padding: 20, borderRadius: 16, alignItems: 'center' },
  errorText: { color: '#f87171', marginBottom: 15, textAlign: 'center', fontSize: 16, fontWeight: '600' },
  buttonContainer: { position: 'absolute', bottom: 40 },
  btn: { backgroundColor: '#14b8a6', paddingHorizontal: 20, paddingVertical: 12, borderRadius: 12, marginVertical: 8, minWidth: 150, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: 'bold', fontSize: 16 }
});
