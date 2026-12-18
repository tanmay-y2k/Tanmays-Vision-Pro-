import { AppId, SpatialWindow, store } from '../core/store';

const DEFAULT_SIZES: Record<AppId, { w: number; h: number }> = {
  browser: { w: 360, h: 380 },
  paint: { w: 350, h: 370 },
  video: { w: 360, h: 330 },
  notes: { w: 330, h: 340 },
  games: { w: 340, h: 390 },
  camera: { w: 320, h: 330 },
  gallery: { w: 350, h: 340 },
  clock: { w: 290, h: 250 },
  settings: { w: 350, h: 410 },
};

const SNAP_GRID = 16;

export function snapToGrid(val: number): number {
  return Math.round(val / SNAP_GRID) * SNAP_GRID;
}

function nextZIndex(windows: SpatialWindow[]): number {
  return windows.reduce((max, w) => Math.max(max, w.zIndex), 0) + 1;
}

export const windowManager = {
  openApp(appId: AppId): string {
    const state = store.getState();
    const existing = state.windows.find((w) => w.appId === appId);
    if (existing) {
      const topZ = nextZIndex(state.windows);
      const updated = state.windows.map((w) =>
        w.id === existing.id
          ? { ...w, minimized: false, focused: true, zIndex: topZ }
          : { ...w, focused: false }
      );
      store.setState({ windows: updated, focusedWindowId: existing.id });
      store.saveLayout();
      return existing.id;
    }

    const size = DEFAULT_SIZES[appId] ?? { w: 330, h: 320 };
    const vw = typeof window !== 'undefined' ? window.innerWidth : 400;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 750;
    const w = Math.min(size.w, Math.max(250, vw - 24));
    const h = Math.min(size.h, Math.max(210, vh - 140));

    const offsetIdx = state.windows.length % 5;
    const id = `win_${appId}_${Date.now().toString(36)}`;
    const topZ = nextZIndex(state.windows);

    const created: SpatialWindow = {
      id,
      appId,
      x: snapToGrid((offsetIdx - 2) * 18),
      y: snapToGrid((offsetIdx - 2) * 16 - 24),
      z: (offsetIdx - 1) * 15,
      w,
      h,
      minimized: false,
      maximized: false,
      focused: true,
      zIndex: topZ,
    };

    const updated = state.windows.map((win) => ({ ...win, focused: false })).concat(created);
    store.setState({ windows: updated, focusedWindowId: id });
    store.saveLayout();
    return id;
  },

  focusWindow(id: string): void {
    const state = store.getState();
    const target = state.windows.find((w) => w.id === id);
    if (!target) return;
    if (state.focusedWindowId === id && target.focused && !target.minimized) return;

    const topZ = nextZIndex(state.windows);
    const updated = state.windows.map((w) =>
      w.id === id ? { ...w, minimized: false, focused: true, zIndex: topZ } : { ...w, focused: false }
    );
    store.setState({ windows: updated, focusedWindowId: id });
    store.saveLayout();
  },

  moveWindow(id: string, x: number, y: number, snap = false): void {
    const finalX = snap ? snapToGrid(x) : x;
    const finalY = snap ? snapToGrid(y) : y;
    const updated = store.getState().windows.map((w) =>
      w.id === id ? { ...w, x: finalX, y: finalY } : w
    );
    store.setState({ windows: updated });
    if (snap) store.saveLayout();
  },

  resizeWindow(id: string, width: number, height: number, snap = false): void {
    const wClamped = Math.max(240, Math.min(860, snap ? snapToGrid(width) : width));
    const hClamped = Math.max(190, Math.min(720, snap ? snapToGrid(height) : height));
    const updated = store.getState().windows.map((win) =>
      win.id === id ? { ...win, w: wClamped, h: hClamped, maximized: false } : win
    );
    store.setState({ windows: updated });
    if (snap) store.saveLayout();
  },

  commitWindowRect(
    id: string,
    rect: { x: number; y: number; z: number; w: number; h: number }
  ): void {
    const updated = store.getState().windows.map((win) =>
      win.id === id
        ? {
            ...win,
            x: snapToGrid(rect.x),
            y: snapToGrid(rect.y),
            z: Math.max(-140, Math.min(140, Math.round(rect.z))),
            w: Math.max(240, Math.min(860, snapToGrid(rect.w))),
            h: Math.max(190, Math.min(720, snapToGrid(rect.h))),
            maximized: false,
          }
        : win
    );
    store.setState({ windows: updated });
    store.saveLayout();
  },

  zoomFocusedWindow(scaleDelta: number): void {
    const state = store.getState();
    const id = state.focusedWindowId;
    if (!id) return;
    const win = state.windows.find((w) => w.id === id);
    if (!win || win.minimized) return;
    const nextW = Math.max(240, Math.min(860, win.w + scaleDelta * 420));
    const nextH = Math.max(190, Math.min(720, win.h + scaleDelta * 360));
    const nextZ = Math.max(-140, Math.min(140, win.z + scaleDelta * 180));
    const updated = state.windows.map((item) =>
      item.id === id ? { ...item, w: nextW, h: nextH, z: nextZ, maximized: false } : item
    );
    store.setState({ windows: updated });
    store.saveLayout();
  },

  minimizeWindow(id: string): void {
    const state = store.getState();
    const updated = state.windows.map((w) =>
      w.id === id ? { ...w, minimized: true, focused: false } : w
    );
    const nextFocused = updated.filter((w) => !w.minimized).sort((a, b) => b.zIndex - a.zIndex)[0];
    if (nextFocused) nextFocused.focused = true;
    store.setState({
      windows: updated,
      focusedWindowId: nextFocused?.id ?? null,
    });
    store.saveLayout();
  },

  toggleMaximize(id: string): void {
    const updated = store.getState().windows.map((w) =>
      w.id === id ? { ...w, maximized: !w.maximized } : w
    );
    store.setState({ windows: updated });
    store.saveLayout();
  },

  closeWindow(id: string): void {
    const state = store.getState();
    const remaining = state.windows.filter((w) => w.id !== id);
    const nextFocused = remaining.filter((w) => !w.minimized).sort((a, b) => b.zIndex - a.zIndex)[0];
    const finalized = remaining.map((w) => ({
      ...w,
      focused: nextFocused ? w.id === nextFocused.id : false,
    }));
    store.setState({
      windows: finalized,
      focusedWindowId: nextFocused?.id ?? null,
    });
    store.saveLayout();
  },

  closeFocusedWindow(): boolean {
    const id = store.getState().focusedWindowId;
    if (!id) return false;
    this.closeWindow(id);
    return true;
  },

  cycleWindow(direction: 'left' | 'right'): void {
    const state = store.getState();
    const visible = state.windows.filter((w) => !w.minimized);
    if (visible.length <= 1) return;
    const sorted = [...visible].sort((a, b) => a.id.localeCompare(b.id));
    const idx = sorted.findIndex((w) => w.id === state.focusedWindowId);
    const step = direction === 'right' ? 1 : -1;
    const nextIdx = (idx + step + sorted.length) % sorted.length;
    this.focusWindow(sorted[nextIdx].id);
  },
};
