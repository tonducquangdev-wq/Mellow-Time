/**
 * MellowTime Glassmorphism design tokens (Frosted Glass + Soft Nature).
 * React Native styles only — no CSS is shared with the web design.
 */

import type { AmbientSound, Task } from '@/types/mellowtime';

/* ─────────────────────────────────────────────
   Palette (Frosted Glass + Soft Nature)
   ───────────────────────────────────────────── */
export const GMColors = {
  /** Deep background (used as SafeArea fill + overlay base). */
  background: '#172C29',
  deepSage: '#172C29',
  forestGreen: '#354E49',
  mutedGreen: '#526F62',

  /** Glass surface — dark mode (default). */
  surfaceDark: 'rgba(23, 44, 41, 0.52)',
  surfaceDarkSoft: 'rgba(23, 44, 41, 0.38)',
  /** Glass surface — light mode override. */
  surfaceLight: 'rgba(240, 242, 234, 0.72)',
  surfaceLightSoft: 'rgba(240, 242, 234, 0.55)',

  /** Default surface (dark mode). Kept for backwards-compat. */
  surface: 'rgba(23, 44, 41, 0.52)',
  surfaceSoft: 'rgba(23, 44, 41, 0.38)',
  surfaceStrong: 'rgba(23, 44, 41, 0.62)',

  /** Frosted border. */
  border: 'rgba(255, 255, 255, 0.18)',
  borderSoft: 'rgba(255, 255, 255, 0.10)',
  borderAccent: 'rgba(213, 199, 161, 0.35)',

  /** Palette text & accent. */
  primarySage: '#A3BDA9',
  accent: '#D5C7A1',
  text: '#F0F2EA',
  textSecondary: '#AABBB0',
  onAccent: '#172C29',

  /** Decorative blobs (mesh gradient overlay, subtle). */
  blobForest: 'rgba(53, 78, 73, 0.35)',
  blobSage: 'rgba(163, 189, 169, 0.18)',
  blobAccent: 'rgba(213, 199, 161, 0.12)',

  /** Overlay placed on top of the natural background image so UI pops. */
  overlayDark: 'linear-gradient(180deg, rgba(23,44,41,0.55) 0%, rgba(23,44,41,0.45) 60%, rgba(23,44,41,0.55) 100%)',
} as const;

/** Panel corner radius, per spec 20–28px. */
export const GMRadii = {
  panel: 24,
  card: 20,
  pill: 999,
} as const;

/** Standard spacing scale used by the MellowTime screens. */
export const GMSpacing = {
  xs: 6,
  sm: 12,
  md: 18,
  lg: 24,
  xl: 32,
} as const;

/** Typography scale (font sizes). */
export const GMType = {
  display: 96,      // big clock
  h1: 32,           // logo
  h2: 20,           // section titles
  body: 15,         // primary text
  bodySmall: 13,    // secondary text
  caption: 11,      // labels, chips
} as const;

/** Default Pomodoro durations, in minutes (per product spec). */
export const DEFAULT_TIMER_SETTINGS = {
  focusMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  autoAdvance: true,
  completionSound: true,
} as const;

/** Focus sessions before a Long Break is suggested. */
export const FOCUS_CYCLE_LENGTH = 4;

/** Sample tasks shown until real persistence exists. */
export const SAMPLE_TASKS: Task[] = [
  {
    id: 'task-sample-1',
    title: 'Hoàn thiện báo cáo tuần',
    completed: false,
    createdAt: Date.now(),
  },
  {
    id: 'task-sample-2',
    title: 'Đọc 20 trang sách chuyên ngành',
    completed: false,
    createdAt: Date.now() - 60_000,
  },
  {
    id: 'task-sample-3',
    title: 'Luyện tập thuyết trình 15 phút',
    completed: true,
    createdAt: Date.now() - 120_000,
  },
];

export const AMBIENT_SOUNDS: AmbientSound[] = [
  { id: 'sound-piano', category: 'music', name: 'Piano thư giãn', description: 'Piano nhẹ, nhịp chậm', icon: 'music.note', playing: false, volume: 38 },
  { id: 'sound-guitar', category: 'music', name: 'Guitar nhẹ', description: 'Giai điệu guitar lặp nhẹ nhàng', icon: 'music.note', playing: false, volume: 36 },
  { id: 'sound-lofi', category: 'music', name: 'Lo-fi êm', description: 'Nhịp chậm, hợp để đọc sách', icon: 'music.note', playing: false, volume: 34 },
  { id: 'sound-ambient', category: 'music', name: 'Handpan thư giãn', description: 'Giai điệu handpan vang nhẹ', icon: 'music.note', playing: false, volume: 32 },
  {
    id: 'sound-rain',
    name: 'Mưa nhẹ',
    description: 'Tiếng mưa rơi dịu',
    icon: 'cloud.rain.fill',
    playing: false,
    volume: 60,
  },
  { id: 'sound-rain-steady', name: 'Mưa đều', description: 'Màn mưa rơi liên tục', icon: 'cloud.rain.fill', playing: false, volume: 45 },
  {
    id: 'sound-forest',
    name: 'Rừng xanh',
    description: 'Chim hót và gió lướt qua lá',
    icon: 'leaf.fill',
    playing: false,
    volume: 45,
  },
  {
    id: 'sound-ocean',
    name: 'Sóng biển',
    description: 'Sóng vỗ bờ êm và đều',
    icon: 'waveform',
    playing: false,
    volume: 50,
  },
  {
    id: 'sound-fireplace',
    name: 'Lửa trại',
    description: 'Củi cháy ấm, lách tách nhẹ',
    icon: 'flame.fill',
    playing: false,
    volume: 35,
  },

  { id: 'sound-stream', name: 'Suối róc rách', description: 'Dòng nước chảy qua đá nhỏ', icon: 'drop.fill', playing: false, volume: 45 },
  { id: 'sound-wind', name: 'Gió mùa đông', description: 'Tiếng gió rít trong không khí lạnh', icon: 'wind', playing: false, volume: 35 },
  { id: 'sound-thunder', name: 'Mưa giông', description: 'Mưa rào xen tiếng sấm', icon: 'cloud.bolt.rain.fill', playing: false, volume: 30 },
  { id: 'sound-thunder-heavy', name: 'Sấm lớn', description: 'Tiếng sấm rền rồi tan dần', icon: 'cloud.bolt.rain.fill', playing: false, volume: 20 },
  { id: 'sound-brown', name: 'Tiếng ồn nâu', description: 'Âm trầm đều, ít chói tai', icon: 'waveform.path', playing: false, volume: 30 },
  { id: 'sound-night', name: 'Dế đêm', description: 'Dế xa trong đêm yên', icon: 'moon.stars.fill', playing: false, volume: 35 },
];
