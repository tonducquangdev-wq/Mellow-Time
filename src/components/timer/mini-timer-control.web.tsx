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
  display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4, width: '100%', height: '100%',
  boxSizing: 'border-box', background: '#14221f', color: '#f8f5e8',
  fontFamily: 'system-ui, -apple-system, sans-serif', overflow: 'hidden', padding: 6,
};
const control: CSSProperties = {
  border: '1px solid #45645b', borderRadius: 14, background: '#233e36',
  color: '#f7ead3', width: 35, height: 35, fontSize: 15, cursor: 'pointer',
  display: 'grid', placeItems: 'center', padding: 0,
};

function MiniDial({ floating, onClose }: { floating: boolean; onClose: () => void }) {
  const timer = usePomodoro();
  const taskTitle = useMellowTimeSelector(state => state.tasks.find(task => task.id === state.activeTaskId && !task.completed)?.title);
  const restMinutes = timer.restMinutes;
  const isRest = timer.mode !== 'focus';
  const slot = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState(180);
  const label = timer.finished ? 'Hoàn thành' : timer.isRunning ? 'Tạm dừng' : timer.progress > 0 ? 'Tiếp tục' : 'Bắt đầu';
  const restLabel = isRest ? 'Về tập trung' : 'Nghỉ';
  const restAction = () => isRest ? timer.setMode('focus') : timer.startRest(restMinutes);
  // Fit the full dial to the actual PiP window (including user resizing).
  // This also handles the narrower in-page fallback on phones.
  useEffect(() => {
    const target = slot.current;
    if (!target) return;
    const fit = () => {
      const next = Math.floor(Math.min(target.clientWidth, target.clientHeight)) - 2;
      if (next > 0) setSize(Math.max(70, next));
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(target);
    return () => observer.disconnect();
  }, []);
  return (
    <div style={{ ...clockCard, position: 'relative' }} data-mellow-mini-timer={floating ? 'pinned' : 'in-page'}>
      {!floating && <button aria-label="Đóng đồng hồ mini" title="Đóng" onClick={onClose}
        style={{ ...control, position: 'absolute', right: 7, top: 7, width: 28, height: 28, zIndex: 2 }}>×</button>}
      <div ref={slot} style={{ position: 'relative', flex: '1 1 0', width: '100%', minHeight: 0, minWidth: 0, display: 'grid', placeItems: 'center' }}>
        <TimerDial size={size} clock={timer.clock} progress={timer.progress} isRest={timer.mode !== 'focus'} isRunning={timer.isRunning} mini />
      </div>
      <div style={{ flexShrink: 0, width: '100%', display: 'flex', flexDirection: 'column', gap: 6, padding: '0 2px 2px', boxSizing: 'border-box' }}>
        <span data-mellow-mini-task="" title={taskTitle ?? (timer.allTasksDone ? 'Đã hoàn thành mọi việc' : 'Chưa chọn công việc')} style={{
          color: '#B7D2C8', textAlign: 'center', fontSize: 12, fontWeight: 600,
          overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', minWidth: 0,
        }}>{taskTitle ?? (timer.allTasksDone ? 'Đã hoàn thành mọi việc' : 'Chưa chọn công việc')}</span>
        <div style={{ display: 'flex', gap: 6, width: '100%' }}>
          <button onClick={timer.toggle} disabled={!timer.canStart} aria-label={label} title={label}
            style={{ ...control, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5,
              flex: '1 1 0', minWidth: 0, width: 'auto', minHeight: 36, height: 'auto',
              borderRadius: 10, padding: '5px 3px', fontSize: 11, fontWeight: 700,
              background: timer.isRunning ? '#A6DDD0' : '#E8C78F', color: '#17322B', opacity: timer.canStart ? 1 : .5 }}>
            <svg width="13" height="13" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" style={{ flexShrink: 0 }}>
              {timer.isRunning ? <><rect x="3" y="2" width="3" height="12" rx="1" /><rect x="10" y="2" width="3" height="12" rx="1" /></> : <path d="M4 2.6a1 1 0 0 1 1.5-.85l8 5.4a1 1 0 0 1 0 1.7l-8 5.4A1 1 0 0 1 4 13.4z" />}
            </svg>
            <span>{label}</span>
          </button>
          <button onClick={restAction} disabled={!timer.canRest} aria-label={restLabel} title={isRest ? restLabel : `Nghỉ ${restMinutes} phút`}
            style={{ ...control, flex: '1 1 0', minWidth: 0, width: 'auto', minHeight: 36, height: 'auto',
              borderRadius: 10, padding: '5px 3px', fontSize: 11, fontWeight: 700, opacity: timer.canRest ? 1 : .5 }}>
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
      const win = await api.requestWindow({ width: 250, height: 310 });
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
          style={{ width: 'min(220px, 54vw)', aspectRatio: '1 / 1.27', containerType: 'size', position: 'fixed',
            bottom: 'max(14px, env(safe-area-inset-bottom))', left: 'max(14px, env(safe-area-inset-left))',
            zIndex: 2000, border: '1px solid #52796b', borderRadius: 20, overflow: 'hidden',
            boxShadow: '0 12px 35px #0009' }}>
          <MiniDial floating={false} onClose={close} />
        </div>, document.body)}
    </>
  );
}
