export class LowPassFilter {
  private y = 0;
  private s = 0;
  private initialized = false;

  reset(): void {
    this.initialized = false;
  }

  filter(value: number, alpha: number): number {
    if (!this.initialized) {
      this.s = value;
      this.initialized = true;
    } else {
      this.s = alpha * value + (1 - alpha) * this.s;
    }
    this.y = value;
    return this.s;
  }

  lastRaw(): number {
    return this.y;
  }

  lastFiltered(): number {
    return this.s;
  }

  isInitialized(): boolean {
    return this.initialized;
  }
}

export class OneEuroFilter {
  private xFilter = new LowPassFilter();
  private dxFilter = new LowPassFilter();
  private lastTime = 0;

  constructor(
    public minCutoff = 1.4,
    public beta = 0.04,
    public dCutoff = 1.0
  ) {}

  reset(): void {
    this.xFilter.reset();
    this.dxFilter.reset();
    this.lastTime = 0;
  }

  private alpha(cutoff: number, dt: number): number {
    const r = 2 * Math.PI * cutoff * dt;
    return r / (r + 1);
  }

  filter(value: number, timestampMs: number): number {
    if (this.lastTime === 0) {
      this.lastTime = timestampMs;
      return this.xFilter.filter(value, 1);
    }

    const dt = Math.max(0.001, (timestampMs - this.lastTime) / 1000);
    this.lastTime = timestampMs;

    const prevFiltered = this.xFilter.isInitialized() ? this.xFilter.lastFiltered() : value;
    const dx = (value - prevFiltered) / dt;
    const edx = this.dxFilter.filter(dx, this.alpha(this.dCutoff, dt));
    const cutoff = this.minCutoff + this.beta * Math.abs(edx);
    return this.xFilter.filter(value, this.alpha(cutoff, dt));
  }
}

export class OneEuroFilter2D {
  private fx: OneEuroFilter;
  private fy: OneEuroFilter;

  constructor(minCutoff = 1.5, beta = 0.045, dCutoff = 1.0) {
    this.fx = new OneEuroFilter(minCutoff, beta, dCutoff);
    this.fy = new OneEuroFilter(minCutoff, beta, dCutoff);
  }

  reset(): void {
    this.fx.reset();
    this.fy.reset();
  }

  filter(x: number, y: number, timestampMs: number): { x: number; y: number } {
    return {
      x: this.fx.filter(x, timestampMs),
      y: this.fy.filter(y, timestampMs),
    };
  }
}
