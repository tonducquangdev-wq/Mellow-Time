import { memo, useId } from 'react';

type Props = { progress: number; accent: string; running: boolean };
const radius = 104;
const circumference = 2 * Math.PI * radius;
const point = (r: number, degrees: number) => ({
  x: Math.round((150 + r * Math.sin(degrees * Math.PI / 180)) * 1000) / 1000,
  y: Math.round((150 - r * Math.cos(degrees * Math.PI / 180)) * 1000) / 1000,
});
const ticks = Array.from({ length: 60 }, (_, index) => ({
  major: index % 5 === 0,
  start: point(index % 5 === 0 ? 120 : 125, index * 6),
  end: point(133, index * 6),
}));

// Decorative gauge only: the clock's values and controls live in TimerDial.
export default memo(function DialRings({ progress, accent, running }: Props) {
  const id = useId();
  const fill = `${id}-surface`;
  const glow = `${id}-bevel`;
  const marker = point(radius, progress * 360);
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 300 300"
      width="100%" height="100%" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
      <defs>
        <radialGradient id={fill} cx="46%" cy="36%" r="69%">
          <stop stopColor="#26423E" />
          <stop offset=".7" stopColor="#122C2B" />
          <stop offset="1" stopColor="#0A1C1C" />
        </radialGradient>
        <linearGradient id={glow} x1="0%" y1="0%" x2="85%" y2="100%">
          <stop stopColor="#90B9AD" stopOpacity=".62" />
          <stop offset=".5" stopColor="#57746D" stopOpacity=".17" />
          <stop offset="1" stopColor="#8CB6A9" stopOpacity=".38" />
        </linearGradient>
      </defs>
      <circle cx="150" cy="150" r="147" fill={`url(#${fill})`} stroke={`url(#${glow})`} strokeWidth="1.5" />
      <circle cx="150" cy="150" r="140" fill="none" stroke="#90B8AC" strokeOpacity=".16" strokeWidth="1" />
      {ticks.map(({ start, end, major }, index) => (
        <line key={index} x1={start.x} y1={start.y} x2={end.x} y2={end.y}
          stroke={index < progress * 60 ? accent : '#A0BEB4'}
          strokeOpacity={index < progress * 60 ? '.85' : major ? '.72' : '.28'}
          strokeWidth={major ? 2.4 : 1.3} strokeLinecap="round" />
      ))}
      <circle cx="150" cy="150" r="113" fill="none" stroke="#91B5AC" strokeOpacity=".21" />
      <circle cx="150" cy="150" r={radius} fill="none" stroke="#587870" strokeOpacity=".41" strokeWidth="5" />
      {progress > 0 && <>
        <circle cx="150" cy="150" r={radius} fill="none" stroke={accent} strokeOpacity=".12"
          strokeWidth="13" strokeDasharray={circumference} strokeDashoffset={circumference * (1 - progress)}
          transform="rotate(-90 150 150)" />
        <circle cx="150" cy="150" r={radius} fill="none" stroke={accent} strokeWidth="5"
          strokeDasharray={circumference} strokeDashoffset={circumference * (1 - progress)}
          strokeLinecap="round" transform="rotate(-90 150 150)" data-dial-progress={progress} />
      </>}
      <circle cx="150" cy="150" r="94" fill="#0C2422" fillOpacity=".57" stroke="#759E91" strokeOpacity=".23" />
      <circle cx={marker.x} cy={marker.y} r={running ? 5 : 4} fill={accent} stroke="#102521" strokeWidth="1.4" />
    </svg>
  );
});
