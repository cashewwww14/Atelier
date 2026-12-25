/** Seconds to watch before saying anything, and the fewest frames to say it from. */
const WINDOW = 1.8;
const FEWEST = 12;
/** Slower than this is late, and slower than this is not worth watching. */
const LATE = 1 / 42;
const CRAWL = 1 / 24;

/**
 * How sharply to draw, judged by how the last few seconds went.
 *
 * Resolution goes before smoothness, and the scene before the page: a machine
 * that is late gets fewer pixels, and one that crawls all the same gets the
 * photographs. Two things look like a slow machine and are not one.
 *
 * - A tab come back to, or a model arriving, is one very long frame. So this
 *   goes by what most frames took and never by an average.
 * - A phone saving its battery is given thirty frames a second whatever is
 *   drawn. Fewer pixels buy it nothing, so it gets them back.
 */
export class Pace {
  private frames: number[] = [];
  private watched = 0;
  private excused = false;
  private crawls = 0;
  /** How it went before any pixels were given up. */
  private before: { sharpness: number; usual: number } | null = null;
  private settled = false;

  /** Something heavy has just arrived: being a little late says nothing for now. */
  excuse() {
    this.excused = true;
  }

  /** One more frame took `delta` seconds. How sharply to go on, or null to stop. */
  next(delta: number, sharpness: number): number | null {
    this.frames.push(delta);
    this.watched += delta;
    if (this.watched < WINDOW || this.frames.length < FEWEST) return sharpness;

    // What six frames in ten took at least.
    const usual = this.frames.sort((a, b) => a - b)[Math.floor(this.frames.length * 0.4)];
    const { excused, before } = this;
    this.frames = [];
    this.watched = 0;
    this.excused = false;

    if (usual > CRAWL) {
      // Once can be anything. Twice running is the machine.
      if (++this.crawls < 2) return sharpness;
      this.crawls = 0;
      return sharpness > 1 && usual < 0.1 ? 1 : null;
    }
    this.crawls = 0;
    if (usual <= LATE || excused || this.settled) return sharpness;
    if (sharpness > 1) {
      this.before ??= { sharpness, usual };
      return Math.max(1, sharpness - 0.3);
    }
    if (!before || usual < before.usual * 0.9) return sharpness;
    this.settled = true;
    return before.sharpness;
  }
}
