import { Stack } from 'expo-router';

export default function RootLayout() {
  return (
    <Stack>
      {/* The main tab group */}
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      
      {/* The "Create" screen as a Modal */}
      <Stack.Screen 
        name="create" 
        options={{ 
          presentation: 'modal', 
          headerTitle: 'New Note' 
        }} 
      />
      
      {/* The Details screen */}
      <Stack.Screen 
        name="details/[id]" 
        options={{ 
          headerTitle: 'Note Details',
          headerBackTitle: 'Back' 
        }} 
      />
    </Stack>
  );
}
// import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
// import { Stack } from 'expo-router';
// import { StatusBar } from 'expo-status-bar';
// import 'react-native-reanimated';

// import { useColorScheme } from '@/hooks/use-color-scheme';

// export const unstable_settings = {
//   anchor: '(tabs)',
// };

// export default function RootLayout() {
//   const colorScheme = useColorScheme();

//   return (
//     <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
//       <Stack>
//         <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
//         <Stack.Screen name="modal" options={{ presentation: 'modal', title: 'Modal' }} />
//       </Stack>
//       <StatusBar style="auto" />
//     </ThemeProvider>
//   );
// }
