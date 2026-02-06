
export class TimeEngine {
    private currentTime: number = 0;
    private isPlaying: boolean = false;
    private speed: number = 1;
    private timer: any = null;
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
        if (this.isPlaying) {
            this.pause();
            this.play();
        }
    }

    onTick(callback: () => void): void {
        this.onTickCallback = callback;
    }

    play(): void {
        if (this.isPlaying) return;
        this.isPlaying = true;

        const interval = Math.max(10, 1000 / this.speed);
        this.timer = setInterval(() => {
            if (this.onTickCallback) this.onTickCallback();
        }, interval);
    }

    pause(): void {
        this.isPlaying = false;
        if (this.timer) {
            clearInterval(this.timer);
            this.timer = null;
        }
    }
}
