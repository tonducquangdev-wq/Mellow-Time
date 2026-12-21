import { useColorScheme as useRNColorScheme } from 'react-native';

import { useHasMounted } from './use-has-mounted';

export function useColorScheme() {
  const hasMounted = useHasMounted();
  const colorScheme = useRNColorScheme();
  return hasMounted ? colorScheme : 'light';
}
