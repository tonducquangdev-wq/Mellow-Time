import { createPortal } from 'react-dom';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useMellowTimeDispatch } from '@/context/mellowtime-context';
import { usePomodoro } from '@/hooks/use-pomodoro';
import MiniTimerButton from './mini-timer-button';

type DocumentPiP = { requestWindow(options: { width: number; height: number }): Promise<Window> };
function pictureInPicture(): DocumentPiP | undefined {
  if (typeof window === 'undefined' || !window.isSecureContext) return undefined;
  const api = (window as Window & { documentPictureInPicture?: DocumentPiP }).documentPictureInPicture;
  return api && typeof api.requestWindow === 'function' ? api : undefined;
}
const clockCard: CSSProperties = {
  display: 'grid', placeItems: 'center', width: '100%', height: '100%',
  boxSizing: 'border-box', background: '#14221f', color: '#f8f5e8',
  fontFamily: 'system-ui, -apple-system, sans-serif', overflow: 'hidden', padding: 9,
};
const control: CSSProperties = {
  border: '1px solid #45645b', borderRadius: 14, background: '#233e36',
  color: '#f7ead3', width: 35, height: 35, fontSize: 15, cursor: 'pointer',
  display: 'grid', placeItems: 'center', padding: 0,
};

function MiniDial({ floating, onClose }: { floating: boolean; onClose: () => void }) {
  const timer = usePomodoro();
  const isRest = timer.mode !== 'focus';
  const color = isRest ? '#efb76b' : '#a6e2c3';
  const progress = Math.max(0, Math.min(1, timer.progress));
  const label = timer.isRunning ? 'Tạm dừng' : progress > 0 ? 'Tiếp tục' : 'Bắt đầu';
  return (
    <div style={{ ...clockCard, position: 'relative' }} data-mellow-mini-timer={floating ? 'pinned' : 'in-page'}>
      {!floating && <button aria-label="Đóng đồng hồ mini" title="Đóng" onClick={onClose}
        style={{ ...control, position: 'absolute', right: 7, top: 7, width: 28, height: 28, zIndex: 1 }}>×</button>}
      <div style={{
        width: 'min(100%, 100cqh, 180px)', maxWidth: '100%', aspectRatio: '1',
        borderRadius: '50%', padding: 5, boxSizing: 'border-box', display: 'grid', placeItems: 'center',
        background: 'repeating-conic-gradient(#527267 0deg 1.2deg, #253c32 1.2deg 6deg)',
        boxShadow: '0 0 18px #83c9ad18',
      }}>
        <div style={{ width: '100%', height: '100%', borderRadius: '50%', padding: 4, boxSizing: 'border-box',
          background: `conic-gradient(${color} ${progress * 360}deg, #334941 ${progress * 360}deg)` }}>
          <div style={{ width: '100%', height: '100%', borderRadius: '50%', background: '#1b3029',
          border: '1px solid #45665a', display: 'flex', flexDirection: 'column', alignItems: 'center',
          justifyContent: 'center', gap: 6, boxSizing: 'border-box' }}>
          <span style={{ color, fontSize: 10, letterSpacing: 1.6, fontWeight: 700 }}>
            {isRest ? 'NGHỈ' : 'TẬP TRUNG'}
          </span>
          <span data-mellow-mini-clock="" aria-label={`Thời gian còn lại ${timer.clock}`}
            style={{ fontSize: 'clamp(22px, 15cqw, 40px)', lineHeight: 1.1, fontVariantNumeric: 'tabular-nums', fontWeight: 700, letterSpacing: -1 }}>
            {timer.clock}
          </span>
          <button onClick={timer.toggle} aria-label={label} title={label} style={control}>
            <svg width="15" height="15" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
              {timer.isRunning ? <><rect x="3" y="2" width="3" height="12" rx="1" /><rect x="10" y="2" width="3" height="12" rx="1" /></> : <path d="M4 2.6a1 1 0 0 1 1.5-.85l8 5.4a1 1 0 0 1 0 1.7l-8 5.4A1 1 0 0 1 4 13.4z" />}
            </svg>
          </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function MiniTimerControl() {
  const dispatch = useMellowTimeDispatch();
  const { isRunning } = usePomodoro();
  const [miniWindow, setMiniWindow] = useState<Window | null>(null);
  const [fallback, setFallback] = useState(false);
  const [busy, setBusy] = useState(false);
  const pipRef = useRef<Window | null>(null);
  const pending = useRef(false);
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      pipRef.current?.close();
      pipRef.current = null;
    };
  }, []);

  // The original tab can be hidden while the mini document stays foreground.
  // It uses the same reducer/deadline, not an independent countdown.
  useEffect(() => {
    if (!miniWindow || !isRunning) return;
    const tick = () => dispatch({ type: 'TICK', now: Date.now() });
    const id = miniWindow.setInterval(tick, 1_000);
    return () => miniWindow.clearInterval(id);
  }, [miniWindow, isRunning, dispatch]);

  function close() {
    pipRef.current?.close();
    pipRef.current = null;
    setMiniWindow(null);
    setFallback(false);
  }

  async function toggle() {
    if (miniWindow || fallback) { close(); return; }
    if (pending.current) return;
    const api = pictureInPicture();
    if (!api) { setFallback(true); return; }
    pending.current = true;
    setBusy(true);
    try {
      // Must execute only from the user's click; no automatic window opens.
      const win = await api.requestWindow({ width: 220, height: 220 });
      if (!mounted.current) { win.close(); return; }
      pipRef.current = win;
      win.document.title = 'Mellow Time';
      Object.assign(win.document.documentElement.style, { height: '100%', background: '#14221f' });
      Object.assign(win.document.body.style, {
        margin: '0', width: '100%', height: '100%', overflow: 'hidden',
        containerType: 'size', background: '#14221f',
      });
      win.addEventListener('pagehide', () => {
        if (pipRef.current === win) {
          pipRef.current = null;
          if (mounted.current) setMiniWindow(null);
        }
      }, { once: true });
      setMiniWindow(win);
    } catch {
      if (mounted.current) setFallback(true);
    } finally {
      pending.current = false;
      if (mounted.current) setBusy(false);
    }
  }

  return (
    <>
      <MiniTimerButton open={!!miniWindow || fallback} busy={busy} onPress={() => { void toggle(); }} />
      {miniWindow && createPortal(<MiniDial floating onClose={close} />, miniWindow.document.body)}
      {fallback && typeof document !== 'undefined' && createPortal(
        <div role="region" aria-label="Đồng hồ mini (chỉ trong trang này)"
          style={{ width: 'min(192px, 48vw)', aspectRatio: '1', containerType: 'size', position: 'fixed',
            bottom: 'max(14px, env(safe-area-inset-bottom))', left: 'max(14px, env(safe-area-inset-left))',
            zIndex: 2000, border: '1px solid #52796b', borderRadius: 20, overflow: 'hidden',
            boxShadow: '0 12px 35px #0009' }}>
          <MiniDial floating={false} onClose={close} />
        </div>, document.body)}
    </>
  );
}
