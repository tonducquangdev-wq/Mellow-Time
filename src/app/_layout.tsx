import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { useColorScheme } from 'react-native';

import RioAssistant from '@/components/rio-assistant';
import { GMColors } from '@/constants/mellowtime-theme';

export default function RootLayout() {
  const colorScheme = useColorScheme();
  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack>
        <Stack.Screen
          name="index"
          options={{ headerShown: false, contentStyle: { backgroundColor: GMColors.background } }}
        />
        <Stack.Screen name="explore" options={{ title: 'Explore' }} />
      </Stack>
      <RioAssistant />
    </ThemeProvider>
  );
}
