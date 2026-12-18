export type GestureEventMap = {
  tap: { x: number; y: number };
  dwellClick: { x: number; y: number };
  dragStart: { x: number; y: number; handSize: number };
  dragMove: { x: number; y: number; dx: number; dy: number; handSize: number };
  dragEnd: { x: number; y: number };
  twoHandZoom: {
    p1: { x: number; y: number };
    p2: { x: number; y: number };
    scaleDelta: number;
    distance: number;
  };
  twoHandZoomEnd: undefined;
  toggleLauncher: undefined;
  closeWindow: { x: number; y: number };
  minimizeWindow: { x: number; y: number };
  exitVr: undefined;
  swipeWorkspace: { direction: 'left' | 'right' };
  scroll: { deltaY: number; x: number; y: number };
  confirm: undefined;
  togglePassthrough: undefined;
  recenter: undefined;
};

type Handler<K extends keyof GestureEventMap> = (payload: GestureEventMap[K]) => void;

class GestureEventBus {
  private listeners = new Map<keyof GestureEventMap, Set<(payload: never) => void>>();

  on<K extends keyof GestureEventMap>(event: K, handler: Handler<K>): () => void {
    let set = this.listeners.get(event);
    if (!set) {
      set = new Set();
      this.listeners.set(event, set);
    }
    const fn = handler as unknown as (payload: never) => void;
    set.add(fn);
    return () => {
      set?.delete(fn);
    };
  }

  emit<K extends keyof GestureEventMap>(
    event: K,
    ...args: GestureEventMap[K] extends undefined ? [] : [GestureEventMap[K]]
  ): void {
    const payload = args[0] as never;
    this.listeners.get(event)?.forEach((h) => {
      try {
        h(payload);
      } catch {
        // isolate subscriber errors
      }
    });
  }
}

export const gestureBus = new GestureEventBus();
