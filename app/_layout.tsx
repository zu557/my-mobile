import './globals.css';

import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1, backgroundColor: '#f5f5f4' }} edges={['top', 'left', 'right']}>
        <Stack
          screenOptions={{
            headerBackTitle: 'Back',
            headerTintColor: '#115e59',
            headerTitleStyle: {
              fontWeight: '700',
            },
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="login" options={{ presentation: 'modal', title: 'Sign in' }} />
          <Stack.Screen name="payment-webview" options={{ headerShown: false }} />
          <Stack.Screen name="payment-success" options={{ headerShown: false }} />
          <Stack.Screen name="equipment/[id]" options={{ title: 'Equipment' }} />
          <Stack.Screen name="messages/[partnerId]" options={{ title: 'Conversation' }} />
          <Stack.Screen name="notifications" options={{ title: 'Notifications' }} />
          <Stack.Screen name="reviews" options={{ title: 'Reviews' }} />
          <Stack.Screen name="disputes" options={{ title: 'Disputes' }} />
          <Stack.Screen name="disputes/[id]" options={{ title: 'Dispute details' }} />
          <Stack.Screen name="rentals/[id]" options={{ title: 'Rental details' }} />
          <Stack.Screen name="payments/[id]" options={{ title: 'Payment details' }} />
          <Stack.Screen name="trials/[id]" options={{ title: 'Trial details' }} />
          <Stack.Screen name="seller/equipment" options={{ title: 'My Equipment' }} />
          <Stack.Screen name="seller/equipment/[id]" options={{ title: 'Manage listing' }} />
          <Stack.Screen name="seller/rentals" options={{ title: 'Seller Rentals' }} />
          <Stack.Screen name="seller/trials" options={{ title: 'Seller Trials' }} />
          <Stack.Screen name="seller/earnings" options={{ title: 'Seller Earnings' }} />
          <Stack.Screen name="seller/returns" options={{ title: 'Seller Returns' }} />
          <Stack.Screen name="modal" options={{ headerShown: false }} />
          <Stack.Screen name="onboarding" options={{ headerShown: false }} />
        </Stack>
        <StatusBar style="dark" />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
