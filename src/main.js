// Entry point: the Phaser game configuration and nothing else. Gameplay lives
// in scenes under src/scenes/.

import { BootScene } from './scenes/BootScene.js';
import { TitleScene } from './scenes/TitleScene.js';
import { SlotScene } from './scenes/SlotScene.js';
import { NameScene } from './scenes/NameScene.js';
import { GenreScene } from './scenes/GenreScene.js';
import { GenderScene } from './scenes/GenderScene.js';
import { CreatorScene } from './scenes/CreatorScene.js';
import { HomeScene } from './scenes/HomeScene.js';
import { WeekScene } from './scenes/WeekScene.js';
import { FameScene } from './scenes/FameScene.js';
import { StudioScene } from './scenes/StudioScene.js';
import { TrackScene } from './scenes/TrackScene.js';
import { ChartsScene } from './scenes/ChartsScene.js';
import { TourScene } from './scenes/TourScene.js';
import { MerchScene } from './scenes/MerchScene.js';
import { AwardsScene } from './scenes/AwardsScene.js';
import { ReleasesScene } from './scenes/ReleasesScene.js';
import { ReleaseManageScene } from './scenes/ReleaseManageScene.js';
import { ReleaseTypeScene } from './scenes/ReleaseTypeScene.js';
import { ParentPickScene } from './scenes/ParentPickScene.js';
import { ProjectEditScene } from './scenes/ProjectEditScene.js';
import { ProjectPickScene } from './scenes/ProjectPickScene.js';
import { ProjectScene } from './scenes/ProjectScene.js';
import { SocialScene } from './scenes/SocialScene.js';
import { AppStreamlyScene } from './scenes/AppStreamlyScene.js';
import { AppVibetubeScene } from './scenes/AppVibetubeScene.js';
import { AppCloudviewScene } from './scenes/AppCloudviewScene.js';
import { AppRoomScene } from './scenes/AppRoomScene.js';
import { AppAppleMusicScene } from './scenes/AppAppleMusicScene.js';
import { AppAudiomackScene } from './scenes/AppAudiomackScene.js';
import { AppDeezerScene } from './scenes/AppDeezerScene.js';
import { AppBandcampScene } from './scenes/AppBandcampScene.js';
import { AppTiktokScene } from './scenes/AppTiktokScene.js';
import { AppInstagramScene } from './scenes/AppInstagramScene.js';
import { AppXScene } from './scenes/AppXScene.js';
import { ArtistScene } from './scenes/ArtistScene.js';
import { RivalsScene } from './scenes/RivalsScene.js';
import { FeedScene } from './scenes/FeedScene.js';
import { BattleScene } from './scenes/BattleScene.js';
import { SettingsScene } from './scenes/SettingsScene.js';
import { AnalyticsScene } from './scenes/AnalyticsScene.js';
import { StatsScene } from './scenes/StatsScene.js';
import { FinanceScene } from './scenes/FinanceScene.js';
import { PlatformStatsScene } from './scenes/PlatformStatsScene.js';
import { DiscoverScene } from './scenes/DiscoverScene.js';
import { PlaylistScene } from './scenes/PlaylistScene.js';
import { IdeaScene } from './scenes/IdeaScene.js';
import { TrackSetupScene } from './scenes/TrackSetupScene.js';
import { CreditsScene } from './scenes/CreditsScene.js';
import { BeatPickScene } from './scenes/BeatPickScene.js';
import { WriteScene } from './scenes/WriteScene.js';
import { RecordScene } from './scenes/RecordScene.js';
import { ElementsScene } from './scenes/ElementsScene.js';
import { MixScene } from './scenes/MixScene.js';
import { ResultScene } from './scenes/ResultScene.js';
import { ReleasedScene } from './scenes/ReleasedScene.js';
import { PAL } from './game/palette.js';

// Phaser draws rounded rectangles without clamping the corner radius: a
// radius past half the shape's height bows the straight edges outward and
// paints far outside the rectangle. Several panels use a radius close to the
// shape's height for their bands and highlights, so clamp it once here for
// every fill and stroke in the game rather than at every call site.
const clampRounded = (proto, name) => {
  const raw = proto[name];
  if (!raw) return;
  proto[name] = function (x, y, width, height, radius, ...rest) {
    if (typeof radius === 'number') {
      const limit = Math.min(Math.abs(width), Math.abs(height)) / 2;
      radius = Math.min(radius, limit);
    }
    return raw.call(this, x, y, width, height, radius, ...rest);
  };
};
const gfxProto = Phaser.GameObjects.Graphics.prototype;
clampRounded(gfxProto, 'fillRoundedRect');
clampRounded(gfxProto, 'strokeRoundedRect');

// On window so the running game can be inspected from outside the module graph.
window.game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'stage',
  backgroundColor: PAL.bg,

  scale: {
    // The panel can be any shape, a phone's or a wide window's, and can change
    // size, so the game fills whatever it is given rather than assuming a
    // fixed resolution.
    // Scenes read this.scale.gameSize instead of hardcoding width and height.
    mode: Phaser.Scale.RESIZE,
    autoCenter: Phaser.Scale.CENTER_BOTH
  },

  // Nothing here moves on its own, so gravity stays off; a scene that wants it
  // can still switch it on.
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { y: 0 },
      debug: false
    }
  },

  input: {
    activePointers: 3
  },

  scene: [
    BootScene,
    TitleScene,
    SlotScene,
    NameScene,
    GenreScene,
    GenderScene,
    CreatorScene,
    HomeScene,
    WeekScene,
    FameScene,
    StudioScene,
    TrackScene,
    ChartsScene,
    TourScene,
    MerchScene,
    AwardsScene,
    ReleasesScene,
    ReleaseManageScene,
    ReleaseTypeScene,
    ParentPickScene,
    ProjectEditScene,
    ProjectPickScene,
    ProjectScene,
    SocialScene,
    AppStreamlyScene,
    AppVibetubeScene,
    AppCloudviewScene,
    AppRoomScene,
    AppAppleMusicScene,
    AppAudiomackScene,
    AppDeezerScene,
    AppBandcampScene,
    AppTiktokScene,
    AppInstagramScene,
    AppXScene,
    ArtistScene,
    RivalsScene,
    FeedScene,
    BattleScene,
    SettingsScene,
    AnalyticsScene,
    StatsScene,
    FinanceScene,
    PlatformStatsScene,
    DiscoverScene,
    PlaylistScene,
    IdeaScene,
    TrackSetupScene,
    CreditsScene,
    BeatPickScene,
    WriteScene,
    RecordScene,
    ElementsScene,
    MixScene,
    ResultScene,
    ReleasedScene
  ]
});