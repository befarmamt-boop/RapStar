// Boot: the icon set is drawn into textures here, then the title screen opens.
// There are no image or audio files in this game — every pixel is drawn.

import { registerIcons } from '../icons.js';

const ICONS = [
  'mic', 'disc', 'zap', 'cloud', 'flame',
  'wallet', 'users', 'star', 'calendar', 'plus', 'check', 'x',
  'chevron-left', 'chevron-right', 'chevrons-left', 'chevrons-right', 'rotate-ccw', 'music', 'radio',
  'arrow-right', 'trending-up', 'sparkles', 'headphones', 'dices', 'trash-2',
  'play', 'pause', 'lock', 'house', 'settings', 'newspaper', 'message-circle',
  'volume-2', 'sliders-horizontal', 'user', 'palette', 'info', 'save',
  'crown', 'circle-play', 'megaphone', 'film', 'library', 'award', 'trophy',
  'moon', 'heart', 'banknote', 'party-popper', 'badge-check', 'receipt',
  'bell', 'search', 'clock', 'music-2', 'audio-lines', 'video', 'camera', 'at-sign', 'ticket',
  'upload', 'shuffle', 'user-plus', 'user-check', 'triangle-alert', 'refresh-cw', 'inbox',
  'list-music', 'library-big', 'folder-open', 'activity', 'shirt'
];

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create() {
    registerIcons(this, ICONS, 96, '#ffffff');
    this.scene.start('Title');
  }
}