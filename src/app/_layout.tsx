import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { useColorScheme } from 'react-native';

import MellowPageview from '@/analytics/pageview';
import RioAssistant from '@/components/rio-assistant';
import { GMColors } from '@/constants/mellowtime-theme';
import RegisterPwa from '@/pwa/register-pwa';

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
      <RegisterPwa />
      <MellowPageview />
    </ThemeProvider>
  );
}
