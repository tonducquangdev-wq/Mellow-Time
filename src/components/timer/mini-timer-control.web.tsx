import { createPortal } from 'react-dom';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useMellowTimeDispatch, useMellowTimeSelector } from '@/context/mellowtime-context';
import { usePomodoro } from '@/hooks/use-pomodoro';
import MiniTimerButton from './mini-timer-button';
import TimerDial from './timer-dial';

type DocumentPiP = { requestWindow(options: { width: number; height: number }): Promise<Window> };
function pictureInPicture(): DocumentPiP | undefined {
  if (typeof window === 'undefined' || !window.isSecureContext) return undefined;
  const api = (window as Window & { documentPictureInPicture?: DocumentPiP }).documentPictureInPicture;
  return api && typeof api.requestWindow === 'function' ? api : undefined;
}
const clockCard: CSSProperties = {
  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, width: '100%', height: '100%',
  boxSizing: 'border-box', color: '#edf7f2',
  background: 'radial-gradient(ellipse at 50% 12%, #203c35 0%, #142923 52%, #101f1b 100%)',
  fontFamily: 'system-ui, -apple-system, sans-serif', overflow: 'hidden', padding: 12,
};
const control: CSSProperties = {
  border: '1px solid #45645b', borderRadius: 11, background: '#253d36',
  color: '#e2eee8', width: 35, height: 35, fontSize: 15, cursor: 'pointer',
  display: 'grid', placeItems: 'center', padding: 0, boxSizing: 'border-box',
};

function MiniDial({ floating, onClose }: { floating: boolean; onClose: () => void }) {
  const timer = usePomodoro();
  const taskTitle = useMellowTimeSelector(state => state.tasks.find(task => task.id === state.activeTaskId && !task.completed)?.title);
  const restMinutes = timer.restMinutes;
  const isRest = timer.mode !== 'focus';
  const accent = isRest ? '#E8C78F' : '#A6DDD0';
  const card = useRef<HTMLDivElement>(null);
  const slot = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState(164);
  const [wide, setWide] = useState(false);
  const [compact, setCompact] = useState(false);
  const label = timer.finished ? 'Hoàn thành' : timer.isRunning ? 'Tạm dừng' : timer.progress > 0 ? 'Tiếp tục' : 'Bắt đầu';
  const restLabel = isRest ? 'Về tập trung' : 'Nghỉ';
  const restAction = () => isRest ? timer.setMode('focus') : timer.startRest(restMinutes);
  const task = taskTitle ?? (timer.allTasksDone ? 'Đã hoàn thành mọi việc' : 'Chưa chọn công việc');
  // Adapt to both portrait and landscape PiP windows, and to the small phone overlay.
  useEffect(() => {
    const root = card.current;
    const target = slot.current;
    if (!root || !target) return;
    const fit = () => {
      const w = root.clientWidth;
      const h = root.clientHeight;
      setWide(w >= 300 && w >= h * 1.25);
      setCompact(w < 205 || h < 235);
      const next = Math.min(218, Math.floor(Math.min(target.clientWidth, target.clientHeight)) - 2);
      if (next > 0) setSize(Math.max(40, next));
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(root);
    observer.observe(target);
    return () => observer.disconnect();
  }, []);
  const disabledPrimary: CSSProperties = !timer.canStart ? { background: '#2a3b35', borderColor: '#43584e', color: '#a1b3aa', cursor: 'not-allowed' } : {};
  return (
    <div ref={card} style={{ ...clockCard, position: 'relative', flexDirection: wide ? 'row' : 'column',
      padding: compact ? 8 : 12, gap: compact ? 6 : 10 }}
      data-mellow-mini-timer={floating ? 'pinned' : 'in-page'}>
      {!floating && <button aria-label="Đóng đồng hồ mini" title="Đóng" onClick={onClose}
        style={{ ...control, position: 'absolute', right: 6, top: 6, width: 26, height: 26, zIndex: 2, borderRadius: 9 }}>×</button>}
      <div ref={slot} style={{ position: 'relative', flex: '1 1 0', width: wide ? undefined : '100%', height: wide ? '100%' : undefined,
        minHeight: 0, minWidth: 0, display: 'grid', placeItems: 'center' }}>
        <TimerDial size={size} clock={timer.clock} progress={timer.progress} isRest={isRest} isRunning={timer.isRunning} mini />
      </div>
      <div style={{ flex: wide ? '1 1 0' : '0 0 auto', width: wide ? undefined : '100%', minWidth: 0,
        display: 'flex', flexDirection: 'column', gap: compact ? 6 : 9, boxSizing: 'border-box' }}>
        <div style={{
          display: 'flex', alignItems: 'center', gap: 9, minWidth: 0, padding: compact ? '7px 9px' : '9px 11px',
          background: '#21362f', border: '1px solid #3b554a', borderRadius: 12, boxSizing: 'border-box',
        }}>
          <span aria-hidden="true" style={{ display: 'grid', placeItems: 'center', width: 26, height: 26, flexShrink: 0,
            borderRadius: 8, background: '#2d4a3e', color: accent }}>
            <svg width="15" height="15" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 5h2m3 0h7M4 10h2m3 0h7M4 15h2m3 0h7" />
            </svg>
          </span>
          <span data-mellow-mini-task="" title={task} style={{
            color: taskTitle ? '#f0faf4' : '#b4c8bd', fontSize: compact ? 11 : 13, fontWeight: 600,
            overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0, flex: 1,
          }}>{task}</span>
        </div>
        <div style={{ display: 'flex', gap: 7, width: '100%' }}>
          <button onClick={timer.toggle} disabled={!timer.canStart} aria-label={label} title={label}
            style={{ ...control, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5,
              flex: '1.45 1 0', minWidth: 0, width: 'auto', minHeight: compact ? 34 : 40, height: 'auto',
              padding: '6px 4px', fontSize: compact ? 11 : 12, fontWeight: 700,
              background: accent, borderColor: accent, color: '#172f27', ...disabledPrimary }}>
            <svg width="13" height="13" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" style={{ flexShrink: 0 }}>
              {timer.isRunning ? <><rect x="3" y="2" width="3" height="12" rx="1" /><rect x="10" y="2" width="3" height="12" rx="1" /></> : <path d="M4 2.6a1 1 0 0 1 1.5-.85l8 5.4a1 1 0 0 1 0 1.7l-8 5.4A1 1 0 0 1 4 13.4z" />}
            </svg>
            <span>{label}</span>
          </button>
          <button onClick={restAction} disabled={!timer.canRest} aria-label={restLabel} title={isRest ? restLabel : `Nghỉ ${restMinutes} phút`}
            style={{ ...control, flex: '1 1 0', minWidth: 0, width: 'auto', minHeight: compact ? 34 : 40, height: 'auto',
              padding: '6px 4px', fontSize: compact ? 11 : 12, fontWeight: 700,
              ...(timer.canRest ? {} : { background: '#1b2c26', color: '#899f94', cursor: 'not-allowed' }) }}>
            {restLabel}
          </button>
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
      const win = await api.requestWindow({ width: 252, height: 302 });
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
          style={{ width: 'min(220px, 54vw)', aspectRatio: '1 / 1.30', containerType: 'size', position: 'fixed',
            bottom: 'max(14px, env(safe-area-inset-bottom))', left: 'max(14px, env(safe-area-inset-left))',
            zIndex: 2000, border: '1px solid #52796b', borderRadius: 20, overflow: 'hidden',
            boxShadow: '0 12px 35px #0009' }}>
          <MiniDial floating={false} onClose={close} />
        </div>, document.body)}
    </>
  );
}
