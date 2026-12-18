type LoopCallback = (now: number, dtMs: number) => void;

class SharedLoop {
  private callbacks = new Set<LoopCallback>();
  private rafId: number | null = null;
  private lastTime = 0;
  private fpsFrames = 0;
  private fpsLastSample = 0;
  public currentFps = 60;
  private paused = false;

  constructor() {
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          this.pause();
        } else {
          this.resume();
        }
      });
    }
  }

  subscribe(cb: LoopCallback): () => void {
    this.callbacks.add(cb);
    if (this.rafId === null && !this.paused) {
      this.start();
    }
    return () => {
      this.callbacks.delete(cb);
      if (this.callbacks.size === 0) {
        this.stop();
      }
    };
  }

  private start() {
    if (this.rafId !== null) return;
    this.lastTime = performance.now();
    this.fpsLastSample = this.lastTime;
    this.fpsFrames = 0;
    const tick = (now: number) => {
      if (this.paused) {
        this.rafId = null;
        return;
      }
      const dt = Math.min(100, Math.max(1, now - this.lastTime));
      this.lastTime = now;

      this.fpsFrames++;
      if (now - this.fpsLastSample >= 500) {
        this.currentFps = Math.round((this.fpsFrames * 1000) / (now - this.fpsLastSample));
        this.fpsFrames = 0;
        this.fpsLastSample = now;
      }

      this.callbacks.forEach((cb) => {
        try {
          cb(now, dt);
        } catch {
          // keep loop resilient
        }
      });

      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private stop() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  pause() {
    this.paused = true;
    this.stop();
  }

  resume() {
    this.paused = false;
    if (this.callbacks.size > 0 && this.rafId === null) {
      this.start();
    }
  }
}

export const sharedLoop = new SharedLoop();
