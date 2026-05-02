import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView, type WebViewNavigation } from 'react-native-webview';

function isAppDeepLink(url: string) {
  return url.startsWith('mymobile://') || url.startsWith('exp://') || url.startsWith('exps://');
}

export default function PaymentWebViewScreen() {
  const { checkoutUrl, paymentId } = useLocalSearchParams<{
    checkoutUrl?: string;
    paymentId?: string;
  }>();
  const [pageTitle, setPageTitle] = useState('Secure payment');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const sourceUrl = useMemo(() => {
    if (typeof checkoutUrl !== 'string') return null;
    const trimmed = checkoutUrl.trim();
    return trimmed ? trimmed : null;
  }, [checkoutUrl]);

  const handleDeepLink = useCallback(async (url: string) => {
    try {
      // If it's an internal link to /payment-success, we can try to navigate directly
      if (url.includes('/payment-success')) {
        const urlObj = new URL(url.replace('mymobile://', 'http://localhost/').replace('exp://', 'http://localhost/'));
        const pid = urlObj.searchParams.get('paymentId');
        const tr = urlObj.searchParams.get('tx_ref');
        const st = urlObj.searchParams.get('status');
        
        if (pid) {
          router.replace({
            pathname: '/payments/[id]',
            params: { 
              id: pid,
              ...(tr ? { tx_ref: tr } : {}),
              ...(st ? { status: st } : {}),
            },
          } as never);
          return true;
        }
      }

      // Fallback to system linking
      await Linking.openURL(url);
      return true;
    } catch (err) {
      // If URL parsing fails, just try Linking
      try {
        await Linking.openURL(url);
        return true;
      } catch (innerErr) {
        setError(err instanceof Error ? err.message : 'Could not return to the app');
        return false;
      }
    }
  }, []);

  const handleNavigationAttempt = useCallback(
    (url: string) => {
      if (!url) return true;
      if (isAppDeepLink(url)) {
        void handleDeepLink(url);
        return false;
      }
      return true;
    },
    [handleDeepLink]
  );

  const handleNavigationStateChange = useCallback(
    (navState: WebViewNavigation) => {
      setPageTitle(navState.title?.trim() || 'Secure payment');
      if (isAppDeepLink(navState.url)) {
        void handleDeepLink(navState.url);
      }
    },
    [handleDeepLink]
  );

  if (!sourceUrl) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-stone-100 px-6">
        <Text className="text-lg font-semibold text-stone-900">Payment page unavailable</Text>
        <Text className="mt-2 text-center text-sm text-stone-600">
          The secure checkout URL is missing. Please go back and try the payment again.
        </Text>
        <Pressable
          onPress={() => router.back()}
          className="mt-6 rounded-2xl bg-teal-700 px-5 py-4"
        >
          <Text className="font-semibold text-white">Go back</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['top', 'left', 'right', 'bottom']}>
      <View className="flex-row items-center border-b border-stone-200 bg-white px-4 py-3">
        <Pressable
          onPress={() => router.back()}
          className="mr-3 h-10 w-10 items-center justify-center rounded-full bg-stone-100"
        >
          <Ionicons name="close" size={22} color="#1c1917" />
        </Pressable>
        <View className="flex-1">
          <Text className="text-base font-semibold text-stone-900" numberOfLines={1}>
            {pageTitle}
          </Text>
          <Text className="mt-0.5 text-xs text-stone-500">
            Complete your Chapa payment without leaving the app
          </Text>
        </View>
        {paymentId ? (
          <Pressable
            onPress={() =>
              router.replace({
                pathname: '/payments/[id]',
                params: { id: paymentId },
              } as never)
            }
            className="rounded-full border border-stone-200 px-3 py-2"
          >
            <Text className="text-xs font-semibold text-stone-800">Status</Text>
          </Pressable>
        ) : null}
      </View>

      {error ? (
        <View className="border-b border-rose-200 bg-rose-50 px-4 py-3">
          <Text className="text-sm font-medium text-rose-900">{error}</Text>
        </View>
      ) : null}

      <WebView
        source={{ uri: sourceUrl }}
        originWhitelist={['*']}
        startInLoadingState
        javaScriptEnabled
        domStorageEnabled
        setSupportMultipleWindows={false}
        onLoadStart={() => setLoading(true)}
        onLoadEnd={() => setLoading(false)}
        onShouldStartLoadWithRequest={(request) => handleNavigationAttempt(request.url)}
        onNavigationStateChange={handleNavigationStateChange}
        renderLoading={() => (
          <View className="flex-1 items-center justify-center bg-stone-100">
            <ActivityIndicator size="large" color="#0f766e" />
            <Text className="mt-3 text-sm text-stone-500">Opening secure payment...</Text>
          </View>
        )}
      />

      {loading ? (
        <View className="absolute bottom-6 left-6 right-6 rounded-2xl border border-stone-200 bg-white/95 px-4 py-4">
          <Text className="text-center text-sm font-medium text-stone-700">
            Loading payment form…
          </Text>
        </View>
      ) : null}
    </SafeAreaView>
  );
}
