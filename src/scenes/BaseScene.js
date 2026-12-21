// Shared chrome for the screens that show the career: the backdrop, the HUD, the
// bottom navigation on the four main screens, and the band the content sits in.
// A scene extends it, builds its body in create(), and gets layout() called
// again on every resize.

import { createBackdrop } from '../ui/backdrop.js';
import { Hud } from '../ui/Hud.js';
import { BottomNav } from '../ui/BottomNav.js';
import { Button } from '../ui/Button.js';
import { click } from '../audio.js';
import { game } from '../game/session.js';
import { applyView, safeBottom, DESIGN_H } from '../ui/view.js';
import { feel } from '../ui/feedback.js';
import { ensureLightTextures } from '../ui/glow.js';
import { ScrollHub } from '../ui/scroll.js';

export class BaseScene extends Phaser.Scene {
  /// `nav` is the key of the main screen this one is, when it is one of the
  /// four; sub-screens leave it out and use a back button instead.
  mountChrome(opts = {}) {
    this.state = game;
    ensureLightTextures(this);
    this.backdrop = createBackdrop(this);
    this.hud = new Hud(this, game);
    this.nav = opts.nav ? new BottomNav(this, opts.nav) : null;
    this.__dead = false;
    this.scrollHub = null;

    this.events.once('shutdown', () => {
      this.__dead = true;
      this.scale.off('resize', this.onResize, this);
      this.scrollHub?.destroy();
      this.scrollHub = null;
    });
    this.scale.on('resize', this.onResize, this);
  }

  /// Turns on scrolling for this screen: a scroll core the scene hands its
  /// viewport and content to, with the wheel, a finger, the scrollbar and
  /// the keys all driving the same offset.
  enableScroll() {
    if (!this.scrollHub && !this.__dead) this.scrollHub = new ScrollHub(this);
    return this.scrollHub;
  }

  /// A tap that follows a scroll swipe is not a press on whatever happens to
  /// be under the finger when it lifts.
  tapOk() {
    return !(this.scrollHub && this.scrollHub.suppressTap);
  }

  /// Phaser drives this every frame: the scroll cores ease towards where
  /// the last wheel or swipe sent them.
  update(time, delta) {
    if (this.scrollHub) this.scrollHub.update(delta);
  }

  /// Points the camera at the virtual space, then lays out inside it.
  applyView(gameSize) {
    this.view = applyView(this, gameSize);
    this.layout(this.view);
  }

  onResize(gameSize) {
    // A resize can land while the screen is shutting down; laying out then
    // would touch children that are already gone.
    if (this.__dead) return;
    this.applyView(gameSize);
  }

  /// The area below the HUD and above the bottom bar: where a screen's own
  /// content goes. On a wide panel the column stops growing and centres, so a
  /// tablet or a landscape phone does not stretch a phone-sized layout across
  /// the whole width.
  contentSize(view) {
    const pad = Math.min(22, view.width * 0.055);
    const inner = Math.min(view.width - pad * 2, 560);
    const left = (view.width - inner) / 2;
    // The bottom bar takes its own height plus the device's home-gesture area.
    const bar = this.nav ? this.nav.height + safeBottom() / (view.zoom || 1) : 0;
    return {
      width: view.width,
      height: view.height - this.hud.height - bar,
      top: this.hud.height,
      left,
      get right() {
        return this.left + inner;
      }
    };
  }

  /// A quiet Save button for the header of a production screen: it stops
  /// the track being made where the screen left it and keeps it in Songs.
  saveButton() {
    return new Button(this, {
      icon: 'save',
      style: 'ghost',
      width: 38,
      height: 30,
      radius: 10,
      onPress: () => this.savePress()
    });
  }

  /// Puts the track being made into Songs as it stands — the screen has
  /// already written its own choices into the draft, and names the stage it
  /// is saved from. Nothing is released and no album is asked for; the
  /// track can be opened again from Songs to finish it or released later.
  saveTrack(stage) {
    if (this.leaving) return false;
    const draft = game.draft;
    if (!draft) {
      feel('deny');
      return false;
    }
    if (stage) draft.stage = stage;
    const track = game.saveDraft();
    if (!track) {
      feel('deny');
      return false;
    }
    feel('pick');
    click(0.9);
    this.leaving = true;
    this.scene.start('Studio');
    return true;
  }

  go(key, data) {
    feel('tick');
    this.scene.start(key, data);
  }
}

export { DESIGN_H };