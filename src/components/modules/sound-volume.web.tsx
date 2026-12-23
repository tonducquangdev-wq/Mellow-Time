import type { CSSProperties } from 'react';
import type { SoundVolumeProps } from './sound-volume';
import styles from './sound-volume.module.css';

export default function SoundVolume({ name, volume, tint, onChange }: SoundVolumeProps) {
  return (
    <div className={styles.row}>
      <input className={styles.volume} type="range" min={0} max={100} step={1}
        aria-label={`Âm lượng ${name}`} aria-valuetext={`${volume}%`}
        value={volume} onChange={(event) => onChange(event.currentTarget.valueAsNumber)}
        style={{ '--level': `${volume}%`, '--tone': tint } as CSSProperties} />
      <span className={styles.value} aria-hidden="true">{volume}%</span>
    </div>
  );
}
