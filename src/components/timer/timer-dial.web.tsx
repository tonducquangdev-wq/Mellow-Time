import DialRings from './dial-rings';
import { dialPresentation, type TimerDialProps } from './timer-dial-presentation';

/** Shared web instrument, in the main window AND in the PiP document.
 * Inline styles make it independent of the opener's generated stylesheets. */
export default function TimerDial(props: TimerDialProps) {
  const { size, clock, isRest, isRunning, mini } = props;
  const { ratio, accent, status, fontSize, labelSize, gap } = dialPresentation(props);
  return (
    <div data-timer-dial="tech" data-timer-mode={isRest ? 'rest' : 'focus'}
      style={{
        position: 'relative', width: size, height: size, borderRadius: size / 2,
        boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center',
        flexShrink: 0, backgroundColor: '#132E2B', boxShadow: '0 8px 24px #071D1A50',
        fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
      }}>
      <DialRings progress={ratio} accent={accent} running={isRunning} />
      <div style={{
        position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center',
        justifyContent: 'center', width: '61%', gap, minWidth: 0,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 5, whiteSpace: 'nowrap' }}>
          <span aria-hidden="true" style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: accent, opacity: isRunning ? 1 : .55, flexShrink: 0 }} />
          <span style={{ fontWeight: 700, letterSpacing: 1.25, textAlign: 'center', color: accent, fontSize: labelSize }}>
            {isRest ? 'NGHỈ' : 'TẬP TRUNG'}
          </span>
        </div>
        <span data-mellow-mini-clock={mini ? '' : undefined} aria-label={`Thời gian còn lại ${clock}`}
          style={{
            width: '100%', color: '#EEF9F6', textAlign: 'center', fontWeight: 600,
            fontFamily: 'ui-monospace, SFMono-Regular, Consolas, monospace', fontVariantNumeric: 'tabular-nums',
            letterSpacing: -1.2, fontSize, lineHeight: `${Math.ceil(fontSize * 1.18)}px`, whiteSpace: 'nowrap',
          }}>{clock}</span>
        <span style={{ color: '#B7D2C8', textAlign: 'center', fontWeight: 500, whiteSpace: 'nowrap', fontSize: labelSize }}>{status}</span>
      </div>
    </div>
  );
}
