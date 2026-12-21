// Scrolling for the whole game: natural vertical scrolling with the mouse
// wheel, a trackpad or a finger, a draggable scrollbar, and the arrow and
// page keys; horizontal swipes for card strips; virtualization and chunked
// loading for long lists; and the scroll position kept when a screen is
// opened again after a detail page.
//
// The engine works in the scene's virtual coordinates: wheel and finger
// movement are divided by the view zoom, so a panel of any shape scrolls the
// same distance under the finger. Content that leaves the viewport is hidden
// by the list itself and clipped by two dark scrims drawn over it, while the
// fixed chrome (HUD, header, bottom bar) is raised above both so it never
// gets covered and never blocks a scroll.

import { PAL } from '../game/palette.js';
import { fitZone } from './zone.js';

const memory = new Map();
const CHROME_DEPTH = 1000;
const SCRIM_DEPTH = 900;
const BAR_DEPTH = 1100;
const FADE = 14;
const SLOP = 7;

// ---- the hub: one per scene, routing the pointers to its scroll cores ----

export class ScrollHub {
  constructor(scene) {
    this.scene = scene;
    this.cores = [];
    this.drag = null;
    this.barDrag = null;
    this.suppressTap = false;

    this.onWheel = (pointer, over, dx, dy) => this.wheel(pointer, dx ?? 0, dy ?? 0);
    this.onDown = (pointer) => this.down(pointer);
    this.onMove = (pointer) => this.move(pointer);
    this.onUp = () => this.up();
    this.nativeUp = () => this.up();

    scene.input.on('wheel', this.onWheel);
    scene.input.on('pointerdown', this.onDown);
    scene.input.on('pointermove', this.onMove);
    scene.input.on('pointerup', this.onUp);

    // The finger can lift outside the canvas: catch the release on the window
    // in the capture phase, before Phaser delivers the release as a tap on
    // whatever zone ended up under the finger.
    this.capture = true;
    window.addEventListener('pointerup', this.nativeUp, true);
    window.addEventListener('pointercancel', this.nativeUp, true);
    window.addEventListener('mouseup', this.nativeUp, true);
    window.addEventListener('touchend', this.nativeUp, true);

    const kb = scene.input.keyboard;
    this.keyFns = [];
    if (kb) {
      const bind = (name, action) => {
        const fn = () => this.keyScroll(action);
        kb.on(name, fn);
        this.keyFns.push([name, fn]);
      };
      bind('keydown-DOWN', 'down');
      bind('keydown-UP', 'up');
      bind('keydown-LEFT', 'left');
      bind('keydown-RIGHT', 'right');

      this.pageKeys = [
        [kb.addKey(Phaser.Input.Keyboard.KeyCodes.PAGE_DOWN), () => this.keyScroll('pageDown')],
        [kb.addKey(Phaser.Input.Keyboard.KeyCodes.PAGE_UP), () => this.keyScroll('pageUp')],
        [kb.addKey(Phaser.Input.Keyboard.KeyCodes.HOME), () => this.keyScroll('home')],
        [kb.addKey(Phaser.Input.Keyboard.KeyCodes.END), () => this.keyScroll('end')]
      ];
    }
  }

  add(core) {
    if (!this.cores.includes(core)) this.cores.push(core);
  }

  remove(core) {
    this.cores = this.cores.filter((item) => item !== core);
  }

  sorted() {
    return [...this.cores].sort((a, b) => b.priority - a.priority);
  }

  virtual(pointer) {
    const zoom = this.scene.view?.zoom || 1;
    return { x: pointer.x / zoom, y: pointer.y / zoom };
  }

  wheel(pointer, dx, dy) {
    const p = this.virtual(pointer);
    for (const core of this.sorted()) {
      if (!core.active || !core.contains(p.x, p.y)) continue;
      if (core.wheel(dx, dy)) return;
    }
  }

  down(pointer) {
    this.suppressTap = false;
    const p = this.virtual(pointer);

    // A press on the scrollbar grabs its thumb instead of the content.
    for (const core of this.sorted()) {
      if (!core.active) continue;
      if (core.startBarDrag(p)) {
        this.barDrag = { core, pointerId: pointer.id };
        return;
      }
    }

    const horizontal =
      this.sorted().find((core) => core.active && core.axis === 'x' && core.contains(p.x, p.y)) ?? null;
    const vertical =
      this.sorted().find((core) => core.active && core.axis === 'y' && core.contains(p.x, p.y)) ?? null;
    if (!horizontal && !vertical) return;

    this.drag = {
      pointerId: pointer.id,
      x0: pointer.x,
      y0: pointer.y,
      lastX: pointer.x,
      lastY: pointer.y,
      lastT: performance.now(),
      horizontal,
      vertical,
      core: null,
      velocity: 0,
      moved: false
    };
  }

  move(pointer) {
    if (this.barDrag) {
      if (pointer.id === this.barDrag.pointerId) {
        this.barDrag.core.dragBar(this.virtual(pointer));
      }
      return;
    }

    const drag = this.drag;
    if (!drag || pointer.id !== drag.pointerId) return;

    const zoom = this.scene.view?.zoom || 1;
    const now = performance.now();

    if (!drag.moved) {
      const totalX = (pointer.x - drag.x0) / zoom;
      const totalY = (pointer.y - drag.y0) / zoom;
      if (Math.abs(totalX) < SLOP && Math.abs(totalY) < SLOP) return;

      // The first movement decides what the finger is doing: sideways on a
      // strip scrolls the strip, up and down scrolls the page under it.
      let core = null;
      if (drag.horizontal && Math.abs(totalX) >= Math.abs(totalY)) core = drag.horizontal;
      else if (drag.vertical) core = drag.vertical;
      if (!core) {
        drag.moved = 'none';
        return;
      }
      drag.core = core;
      drag.moved = true;
      drag.lastX = pointer.x;
      drag.lastY = pointer.y;
      drag.lastT = now;
      drag.velocity = 0;
      return;
    }

    if (drag.moved !== true) return;

    const core = drag.core;
    const dx = (pointer.x - drag.lastX) / zoom;
    const dy = (pointer.y - drag.lastY) / zoom;
    const step = core.axis === 'y' ? -dy : dx;
    const dt = Math.max(1, now - drag.lastT);

    if (step !== 0) {
      core.dragBy(step);
      drag.velocity = (step / dt) * 16.67;
    } else {
      drag.velocity *= 0.8;
    }
    drag.lastX = pointer.x;
    drag.lastY = pointer.y;
    drag.lastT = now;
  }

  up() {
    if (this.barDrag) {
      this.barDrag = null;
      return;
    }
    const drag = this.drag;
    if (!drag) return;
    this.drag = null;
    if (drag.moved === true && drag.core) {
      drag.core.endDrag(drag.velocity);
      // The release that ends a scroll is not a tap on whatever sits under it.
      this.suppressTap = true;
    }
  }

  keyScroll(action) {
    const vertical = this.sorted().find((core) => core.active && core.axis === 'y');
    const horizontal = this.sorted().find((core) => core.active && core.axis === 'x');

    if (vertical) {
      if (action === 'down') return vertical.scrollBy(72);
      if (action === 'up') return vertical.scrollBy(-72);
      if (action === 'pageDown') return vertical.scrollBy(vertical.length * 0.85);
      if (action === 'pageUp') return vertical.scrollBy(-vertical.length * 0.85);
      if (action === 'home') return vertical.scrollTo(0);
      if (action === 'end') return vertical.scrollTo(vertical.max);
    }
    if (horizontal) {
      const step = Math.max(120, horizontal.list?.rowH ?? 200);
      if (action === 'left') return horizontal.scrollBy(step);
      if (action === 'right') return horizontal.scrollBy(-step);
      if (action === 'down') return horizontal.scrollBy(step);
      if (action === 'up') return horizontal.scrollBy(-step);
    }
    return false;
  }

  /// Everything that is fixed chrome sits above the scrolling rows and the
  /// scrims, so a list slides under the header and the bottom bar instead
  /// of over them.
  raiseChrome() {
    const scene = this.scene;
    const skip = new Set();
    for (const core of this.cores) {
      skip.add(core.scrim);
      skip.add(core.barGfx);
      const parts = core.excludeParts ? core.excludeParts() : [];
      for (const part of parts) if (part) skip.add(part);
    }
    for (const obj of scene.children.list) {
      if (skip.has(obj)) continue;
      if (typeof obj.setDepth !== 'function') continue;
      const depth = obj.depth ?? 0;
      if (depth < 0) continue;
      if (depth >= 500) continue;
      obj.setDepth(CHROME_DEPTH);
    }
  }

  update(delta) {
    for (const core of this.cores) core.update(delta);
  }

  destroy() {
    const scene = this.scene;
    scene.input.off('wheel', this.onWheel);
    scene.input.off('pointerdown', this.onDown);
    scene.input.off('pointermove', this.onMove);
    scene.input.off('pointerup', this.onUp);
    window.removeEventListener('pointerup', this.nativeUp, true);
    window.removeEventListener('pointercancel', this.nativeUp, true);
    window.removeEventListener('mouseup', this.nativeUp, true);
    window.removeEventListener('touchend', this.nativeUp, true);
    const kb = scene.input.keyboard;
    if (kb) {
      for (const [name, fn] of this.keyFns) kb.off(name, fn);
      for (const [key] of this.pageKeys ?? []) key?.removeAllListeners?.();
    }
    for (const core of this.cores) core.store();
    this.cores = [];
  }
}

// ---- one scroll axis: offset, inertia, scrollbar, scrims and memory ----

export class ScrollCore {
  constructor(scene, { axis = 'y', priority = 1, key = () => scene.scene.key } = {}) {
    this.scene = scene;
    this.axis = axis;
    this.priority = priority;
    this.keyFn = typeof key === 'function' ? key : () => key;
    this.key = null;
    this.pending = null;
    this.offset = 0;
    this.target = 0;
    this.content = 0;
    this.active = false;
    this.viewport = { left: 0, right: scene.view?.width ?? 0, top: 0, bottom: scene.view?.height ?? 0 };
    this.onScroll = null;
    this.excludeParts = null;
    this.list = null;

    this.barAlpha = 0.35;
    this.idle = 9999;
    this.barHit = null;
    this.barGrab = 0;

    this.scrim = scene.add.graphics().setDepth(SCRIM_DEPTH);
    this.barGfx = scene.add.graphics().setDepth(BAR_DEPTH);
    this.scrim.setVisible(false);
    this.barGfx.setVisible(false);

    this.hub = scene.enableScroll();
    this.hub.add(this);

    scene.events.once('shutdown', () => this.store());
  }

  get length() {
    const v = this.viewport;
    return this.axis === 'y' ? Math.max(0, v.bottom - v.top) : Math.max(0, v.right - v.left);
  }

  get max() {
    return Math.max(0, this.content - this.length);
  }

  get step() {
    return (this.list?.rowH ?? 60) + (this.list?.gap ?? 6);
  }

  clamp(value) {
    return Math.max(0, Math.min(this.max, value));
  }

  contains(x, y) {
    if (this.axis === 'x') {
      const v = this.viewport;
      return x >= v.left - 8 && x <= v.right + 8 && y >= v.top - 10 && y <= v.bottom + 10;
    }
    return true;
  }

  setViewport({ left = 0, right, top = 0, bottom }) {
    const v = this.viewport;
    v.left = left;
    v.right = right ?? this.scene.view?.width ?? 0;
    v.top = top;
    v.bottom = bottom ?? this.scene.view?.height ?? 0;
    this.hub.raiseChrome();
    this.drawScrims();
    this.drawBar();
  }

  setContent(content) {
    this.content = Math.max(0, content);
    this.target = this.clamp(this.target);
    this.offset = this.clamp(this.offset);
  }

  setActive(on) {
    this.active = Boolean(on);
    if (!this.active) {
      this.scrim.setVisible(false);
      this.barGfx.setVisible(false);
      return;
    }
    this.syncKey();
    this.hub.raiseChrome();
    this.drawScrims();
    this.drawBar();
  }

  /// Saves the offset under the old key and reads the place the same
  /// screen was left at the last time. The restored offset is held in
  /// `pending` until the list has rows to clamp it against: a screen that
  /// lays out before its data arrives must not lose the saved place.
  syncKey() {
    const next = String(this.keyFn());
    if (next === this.key) return false;
    if (this.key) memory.set(this.key, this.offset);
    this.key = next;
    this.pending = memory.get(next) ?? 0;
    this.idle = 9999;
    this.barAlpha = 0.35;
    return true;
  }

  store() {
    if (this.key) memory.set(this.key, this.offset);
  }

  scrollBy(delta) {
    if (!this.active || this.max <= 0) return false;
    this.target = this.clamp(this.target + delta);
    this.idle = 0;
    return true;
  }

  scrollTo(value, instant = false) {
    if (!this.active) return false;
    this.target = this.clamp(value);
    if (instant) {
      this.offset = this.target;
      this.idle = 0;
      this.onScroll?.(this.offset);
      this.drawBar();
    }
    this.idle = 0;
    return true;
  }

  wheel(dx, dy) {
    if (!this.active || this.max <= 0) return false;
    const delta =
      this.axis === 'y' ? dy : Math.abs(dx) > Math.abs(dy) ? -dx : dy;
    if (!delta) return false;
    this.scrollBy(delta);
    return true;
  }

  dragBy(step) {
    if (!this.active) return;
    this.offset = this.target = this.clamp(this.offset + step);
    this.idle = 0;
    this.barAlpha = 0.95;
    this.onScroll?.(this.offset);
    this.drawBar();
  }

  endDrag(velocity) {
    if (!this.active) return;
    this.target = this.clamp(this.offset + velocity * 10);
    this.idle = 0;
  }

  update(delta) {
    if (!this.active) return;

    if (this.max > 0) {
      const diff = this.target - this.offset;
      if (Math.abs(diff) > 0.35) {
        this.offset += diff * Math.min(1, delta * 0.014);
        if (Math.abs(this.target - this.offset) < 0.4) this.offset = this.target;
        this.onScroll?.(this.offset);
        this.drawBar();
      }
    }

    this.idle += delta;
    const wantAlpha = this.idle > 700 ? 0.35 : 0.95;
    if (Math.abs(this.barAlpha - wantAlpha) > 0.01) {
      this.barAlpha += (wantAlpha - this.barAlpha) * Math.min(1, delta * 0.012);
      if (Math.abs(this.barAlpha - wantAlpha) < 0.01) this.barAlpha = wantAlpha;
      this.drawBar();
    }
  }

  /// Two dark scrims just past the edges of the viewport, as wide as the
  /// row that can stick out there, so a half-scrolled row is clipped cleanly
  /// at the header and the foot without covering anything else on screen.
  drawScrims() {
    const g = this.scrim;
    g.clear();
    if (!this.active || this.max <= 0) {
      g.setVisible(false);
      return;
    }
    const view = this.scene.view;
    if (!view) return;
    const W = view.width;
    const H = view.height;
    const v = this.viewport;
    g.setVisible(true);

    const fade = FADE;
    const strips = 7;
    const reach = Math.max(48, (this.list?.rowH ?? 60) + 10);
    if (this.axis === 'y') {
      if (v.top > 0) {
        const solidTop = Math.max(0, v.top - reach);
        g.fillStyle(PAL.bg, 1);
        g.fillRect(0, solidTop, W, v.top - solidTop);
        for (let i = 0; i < strips; i += 1) {
          g.fillStyle(PAL.bg, 1 - (i + 0.5) / strips);
          g.fillRect(0, v.top + (fade / strips) * i, W, fade / strips + 1);
        }
      }
      if (v.bottom < H) {
        const solidBottom = Math.min(H, v.bottom + reach);
        g.fillStyle(PAL.bg, 1);
        g.fillRect(0, v.bottom, W, solidBottom - v.bottom);
        for (let i = 0; i < strips; i += 1) {
          g.fillStyle(PAL.bg, (i + 0.5) / strips);
          g.fillRect(0, v.bottom - fade + (fade / strips) * i, W, fade / strips + 1);
        }
      }
    } else {
      const y0 = Math.max(0, v.top);
      const y1 = Math.min(H, v.bottom);
      const h = Math.max(0, y1 - y0);
      if (v.left > 0) {
        const solidLeft = Math.max(0, v.left - reach);
        g.fillStyle(PAL.bg, 1);
        g.fillRect(solidLeft, y0, v.left - solidLeft, h);
        for (let i = 0; i < strips; i += 1) {
          g.fillStyle(PAL.bg, 1 - (i + 0.5) / strips);
          g.fillRect(v.left + (fade / strips) * i, y0, fade / strips + 1, h);
        }
      }
      if (v.right < W) {
        const solidRight = Math.min(W, v.right + reach);
        g.fillStyle(PAL.bg, 1);
        g.fillRect(v.right, y0, solidRight - v.right, h);
        for (let i = 0; i < strips; i += 1) {
          g.fillStyle(PAL.bg, (i + 0.5) / strips);
          g.fillRect(v.right - fade + (fade / strips) * i, y0, fade / strips + 1, h);
        }
      }
    }
  }

  /// The whole scrollbar, drawn on the same Graphics: a faint track and a
  /// thumb that is dragged to jump anywhere in the list.
  drawBar() {
    const g = this.barGfx;
    const view = this.scene.view;
    if (!view || !this.active || this.max <= 0) {
      g.clear();
      g.setVisible(false);
      this.barHit = null;
      return;
    }
    const W = view.width;
    const H = view.height;
    const v = this.viewport;
    const a = this.barAlpha;
    g.clear();
    g.setVisible(true);

    if (this.axis === 'y') {
      const trackTop = v.top + 3;
      const trackH = Math.max(20, v.bottom - v.top - 6);
      const trackX = Math.min(W - 5, v.right + 4);
      const thumbH = Math.max(26, Math.min(trackH, (trackH * Math.max(1, v.bottom - v.top)) / Math.max(1, this.content)));
      const travel = Math.max(1, trackH - thumbH);
      const thumbTop = trackTop + (this.offset / this.max) * travel;
      g.fillStyle(0xffffff, 0.08 * a);
      g.fillRoundedRect(trackX - 2, trackTop, 4, trackH, 2);
      g.fillStyle(0xffffff, 0.62 * a);
      g.fillRoundedRect(trackX - 2, thumbTop, 4, thumbH, 2);
      this.barHit = {
        axis: 'y',
        x: trackX,
        top: trackTop - 4,
        bottom: trackTop + trackH + 4,
        trackTop,
        trackH,
        thumbTop,
        thumbH,
        travel
      };
    } else {
      const trackLeft = v.left + 3;
      const trackW = Math.max(20, v.right - v.left - 6);
      const trackY = Math.max(v.top + 3, v.bottom - 6);
      const thumbW = Math.max(28, Math.min(trackW, (trackW * Math.max(1, v.right - v.left)) / Math.max(1, this.content)));
      const travel = Math.max(1, trackW - thumbW);
      // The strip reads right to left: its thumb starts at the right end and
      // slides left as the later cards come in.
      const thumbLeft = trackLeft + (1 - this.offset / this.max) * travel;
      g.fillStyle(0xffffff, 0.08 * a);
      g.fillRoundedRect(trackLeft, trackY - 2, trackW, 4, 2);
      g.fillStyle(0xffffff, 0.62 * a);
      g.fillRoundedRect(thumbLeft, trackY - 2, thumbW, 4, 2);
      this.barHit = {
        axis: 'x',
        y: trackY,
        left: trackLeft - 4,
        right: trackLeft + trackW + 4,
        trackLeft,
        trackW,
        thumbLeft,
        thumbW,
        travel
      };
    }
  }

  /// A press on the scrollbar jumps to that point of the list and grabs the
  /// thumb; moving the pointer then drags the list along with it.
  startBarDrag(p) {
    if (!this.active || this.max <= 0 || !this.barHit) return false;
    const h = this.barHit;
    if (h.axis === 'y') {
      if (Math.abs(p.x - h.x) > 18 || p.y < h.top || p.y > h.bottom) return false;
      const thumbCenter = h.thumbTop + h.thumbH / 2;
      const onThumb = Math.abs(p.y - thumbCenter) <= h.thumbH / 2 + 3;
      this.barGrab = onThumb ? p.y - h.thumbTop : h.thumbH / 2;
      this.dragBarTo(p.y);
      return true;
    }
    if (Math.abs(p.y - h.y) > 18 || p.x < h.left || p.x > h.right) return false;
    const thumbCenter = h.thumbLeft + h.thumbW / 2;
    const onThumb = Math.abs(p.x - thumbCenter) <= h.thumbW / 2 + 3;
    this.barGrab = onThumb ? p.x - h.thumbLeft : h.thumbW / 2;
    this.dragBarTo(p.x);
    return true;
  }

  dragBar(p) {
    this.dragBarTo(this.axis === 'y' ? p.y : p.x);
  }

  dragBarTo(pos) {
    const h = this.barHit;
    if (!h) return;
    const travel = h.travel;
    const raw =
      travel > 0
        ? (pos - this.barGrab - (this.axis === 'y' ? h.trackTop : h.trackLeft)) / travel
        : 0;
    const ratio = this.axis === 'y' ? raw : 1 - raw;
    this.offset = this.target = Math.max(0, Math.min(1, ratio)) * this.max;
    this.idle = 0;
    this.barAlpha = 0.95;
    this.onScroll?.(this.offset);
    this.drawBar();
  }

  destroy() {
    this.store();
    this.hub.remove(this);
    this.scrim.destroy();
    this.barGfx.destroy();
  }
}

// ---- virtual list: only the rows on screen exist, loaded in chunks ----

export class VirtualList {
  constructor(scene, opts = {}) {
    this.scene = scene;
    this.opts = opts;
    this.pool = opts.pool ?? [];
    this.rowH = opts.rowH ?? 64;
    this.gap = opts.gap ?? 6;
    this.chunk = opts.chunk ?? 12;
    this.overscan = opts.overscan ?? 1;
    this.items = [];
    this.loaded = 0;
    this.active = false;

    this.core = new ScrollCore(scene, {
      axis: opts.axis ?? 'y',
      priority: opts.priority ?? 1,
      key: opts.key ?? (() => scene.scene.key)
    });
    this.core.list = this;
    this.core.excludeParts = () => {
      const parts = [];
      for (const row of this.pool) {
        for (const part of this.rowParts(row)) if (part) parts.push(part);
      }
      return parts;
    };
    this.core.onScroll = () => this.render();
  }

  rowParts(row) {
    return this.opts.parts ? this.opts.parts(row) : [];
  }

  hideRow(row) {
    row.visible = false;
    for (const part of this.rowParts(row)) {
      if (!part) continue;
      part.setVisible(false);
      if (part.input) part.input.enabled = false;
    }
  }

  showRow(row) {
    row.visible = true;
    for (const part of this.rowParts(row)) {
      if (!part) continue;
      part.setVisible(true);
      if (part.input) part.input.enabled = true;
    }
  }

  hideAll() {
    for (const row of this.pool) this.hideRow(row);
  }

  setItems(items) {
    this.items = Array.isArray(items) ? items : [];
    const count = this.items.length;
    const step = this.rowH + this.gap;

    this.core.syncKey();

    if (count > 0 && this.core.pending !== null && this.core.pending !== undefined) {
      const saved = this.core.pending;
      this.core.pending = null;
      const span = this.core.length;
      const need = saved > 0 ? Math.floor(saved / step) + Math.ceil(span / step) + 2 : 0;
      this.loaded = Math.min(count, Math.max(this.chunk, need));
      this.core.setContent(this.contentLength());
      this.core.offset = this.core.target = Math.max(0, Math.min(this.core.max, saved));
    } else if (count > 0) {
      this.loaded = Math.min(count, Math.max(Math.min(this.loaded, count), Math.min(count, this.chunk)));
      this.core.setContent(this.contentLength());
    } else if (!this.core.pending) {
      this.loaded = 0;
      this.core.setContent(0);
    }
    if (!this.active) this.hideAll();
  }

  contentLength() {
    if (!this.loaded || !this.items.length) return 0;
    return this.loaded * (this.rowH + this.gap) - this.gap;
  }

  /// Lays the list out inside its viewport and draws only the rows that are
  /// on screen (plus one either side), so a long list costs the same as a
  /// short one and loads the rest a chunk at a time as the end comes near.
  configure({ top, bottom, left = 0, right, rowH, gap, active = true }) {
    const scene = this.scene;
    if (rowH !== undefined) this.rowH = rowH;
    if (gap !== undefined) this.gap = gap;

    this.core.setViewport({ top, bottom, left, right: right ?? scene.view.width });
    this.active = Boolean(active);
    this.core.active = this.active;

    if (!this.active) {
      this.core.setActive(false);
      this.hideAll();
      return;
    }

    this.setItems(this.items);
    this.core.setActive(true);
    this.render();
    this.core.drawScrims();
    this.core.drawBar();
  }

  render() {
    if (!this.active || !this.core.active) return;
    const count = this.items.length;
    if (!count || this.loaded <= 0) {
      this.hideAll();
      return;
    }

    const core = this.core;
    const step = this.rowH + this.gap;
    const itemH = this.rowH;
    const vp = core.viewport;
    const off = core.offset;
    const horizontal = core.axis === 'x';
    const span = horizontal ? vp.right - vp.left : vp.bottom - vp.top;

    // Only the rows whose box actually touches the viewport are on screen:
    // nothing beyond the header or the foot is drawn, so nothing can ever
    // leak over another part of the page.
    const edge = off - Math.floor(off / step) * step;
    let first = Math.floor(off / step);
    if (edge >= itemH) first += 1;
    first = Math.max(0, Math.min(this.loaded, first));
    let last = Math.min(this.loaded - 1, Math.ceil((off + span) / step) - 1);

    // Reaching the last row that is actually on screen brings in the next
    // chunk of the list.
    if (last >= this.loaded - 1 && this.loaded < count) {
      const previous = this.loaded;
      this.loaded = Math.min(count, this.loaded + this.chunk);
      if (this.loaded !== previous) {
        core.setContent(this.contentLength());
        last = Math.min(this.loaded - 1, Math.ceil((off + span) / step) - 1);
        this.opts.onLoadMore?.(this.loaded, count);
      }
    }

    if (last < first) {
      this.hideAll();
      return;
    }

    const pool = this.pool;
    const horizontalY = (vp.top + vp.bottom) / 2;
    let slot = 0;
    for (let index = first; index <= last && slot < pool.length; index += 1) {
      const item = this.items[index];
      if (item === undefined) break;
      const row = pool[slot];
      slot += 1;

      this.showRow(row);
      this.opts.bind?.(row, item, index);
      if (horizontal) {
        const x = vp.right - this.rowH / 2 - index * step + off;
        // A sideways strip is laid out across its own band: the band's
        // height is what its cards size themselves against, while the old
        // horizontal span was the length of the strip itself.
        this.opts.layoutRow?.(row, x, horizontalY, this.rowH, vp.bottom - vp.top);
      } else {
        const y = vp.top + index * step - off;
        this.opts.layoutRow?.(row, vp.left, y, vp.right - vp.left, this.rowH);
      }
    }
    for (let i = slot; i < pool.length; i += 1) this.hideRow(pool[i]);
  }

  /// Re-applies the layout to the rows already on screen (after new text was
  /// set) without moving the scroll position.
  relayout() {
    if (!this.active) return;
    this.render();
  }

  destroy() {
    this.core.destroy();
  }
}

// ---- a single scrollable page, for a screen whose content is not a list ----

export class ScrollPage {
  constructor(scene, opts = {}) {
    this.scene = scene;
    this.opts = opts;
    this.core = new ScrollCore(scene, {
      axis: opts.axis ?? 'y',
      priority: opts.priority ?? 1,
      key: opts.key ?? (() => scene.scene.key)
    });
    this.core.onScroll = () => this.place();
  }

  configure({ top, bottom, contentHeight = 0, active = true }) {
    const core = this.core;
    core.setViewport({ left: 0, right: this.scene.view?.width ?? 0, top, bottom });
    core.setContent(contentHeight);
    core.setActive(active);
    // The page opens where it was left the last time, once its content is
    // laid out and the saved place can be held inside it. A page that has
    // not been given its rows yet keeps the saved place for the next pass.
    if (core.active && core.pending !== null && core.pending !== undefined) {
      const saved = core.pending;
      if (saved <= 0 || core.max > 0) {
        core.pending = null;
        core.offset = core.target = core.clamp(saved);
        core.drawBar();
      }
    }
    this.place();
  }

  place() {
    if (!this.core.active) return;
    this.opts.place?.(this.core.offset, this.core);
  }
}
