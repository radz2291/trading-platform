
export class TimeEngine {
    private currentTime: number = 0;
    private isPlaying: boolean = false;
    private speed: number = 1;
    private animationFrameId: any = null;
    private lastFrameTime: number = 0;
    private onTickCallback: (() => void) | null = null;

    constructor() { }

    tick(delta: number = 0): void {
        this.currentTime += delta;
    }

    getTime(): number {
        return this.currentTime;
    }

    setTime(time: number): void {
        this.currentTime = time;
    }

    getIsPlaying(): boolean {
        return this.isPlaying;
    }

    setSpeed(speed: number): void {
        this.speed = Math.max(0.1, speed);
    }

    onTick(callback: () => void): void {
        this.onTickCallback = callback;
    }

    play(): void {
        if (this.isPlaying) return;
        this.isPlaying = true;
        this.lastFrameTime = performance.now();
        this.loop();
    }

    private loop = (): void => {
        if (!this.isPlaying) return;

        const now = performance.now();
        // Limit max delta to avoid huge jumps if tab was backgrounded
        const dtMs = Math.min(now - this.lastFrameTime, 100);
        this.lastFrameTime = now;

        // dt (sec) * speed = simulated seconds to advance
        const deltaSec = (dtMs / 1000) * this.speed;

        // Advance internal time
        this.tick(deltaSec);

        // Notify subscribers (The TradingEngineCore will read the new time)
        if (this.onTickCallback) {
            this.onTickCallback();
        }

        // Use requestAnimationFrame for smooth UI sync
        // If running in a worker/node where requestAnimationFrame is absent, fallback to setTimeout
        if (typeof requestAnimationFrame !== 'undefined') {
            this.animationFrameId = requestAnimationFrame(this.loop);
        } else {
            this.animationFrameId = setTimeout(this.loop, 16); // ~60fps fallback
        }
    }

    pause(): void {
        this.isPlaying = false;
        if (this.animationFrameId) {
            if (typeof requestAnimationFrame !== 'undefined') {
                cancelAnimationFrame(this.animationFrameId);
            } else {
                clearTimeout(this.animationFrameId);
            }
            this.animationFrameId = null;
        }
    }
}
