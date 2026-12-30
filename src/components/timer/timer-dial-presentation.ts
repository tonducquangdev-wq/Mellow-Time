export type TimerDialProps = {
  size: number;
  clock: string;
  progress: number;
  isRest: boolean;
  isRunning: boolean;
  mini?: boolean;
};

/** The same dial colors, typography and labels are used at every size/surface. */
export function dialPresentation({ size, clock, progress, isRest, isRunning }: TimerDialProps) {
  const ratio = Number.isFinite(progress) ? Math.max(0, Math.min(1, progress)) : 0;
  return {
    ratio,
    accent: isRest ? '#E8C78F' : '#A6DDD0',
    status: isRunning ? (isRest ? 'Đang nghỉ' : 'Đang đếm ngược') : ratio === 1 && /^0+:00(?::00)?$/.test(clock) ? 'Hoàn thành' : ratio > 0 ? 'Đã tạm dừng' : 'Sẵn sàng',
    fontSize: Math.floor(size * (clock.length > 6 ? .98 / clock.length : clock.length > 5 ? .167 : .205)),
    labelSize: Math.max(9, Math.min(13, size * .052)),
    gap: Math.max(3, Math.round(size * .022)),
  };
}
