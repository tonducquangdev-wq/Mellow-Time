export { default } from '@react-native-async-storage/async-storage';

// Native AsyncStorage is only read during startup, not through browser events.
export function readCurrentWorkspace(): string | null { return null; }
export function readCurrentFocusSession(): string | null { return null; }
export function subscribeFocusSession(onChange: () => void) { void onChange; return () => {}; }
