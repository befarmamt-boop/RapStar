// One place that decides how the game's virtual layout maps onto the panel.
//
// A phone held upright is taller than DESIGN_H, so the layout runs 1:1. A panel
// shorter than that — the same phone on its side, a wide window — gets a wider
// and taller virtual space zoomed down onto it. Everything is drawn in the
// virtual space, which is why no screen has to fold its layout into a band too
// short for it. A DOM overlay (the name field) is real CSS pixels, so it is
// placed with the same zoom applied.

export const DESIGN_H = 560;

/// Returns the virtual size the scene should lay out in, after pointing the
/// camera at it.
export function applyView(scene, gameSize) {
  const { width, height } = gameSize;
  const zoom = Math.min(1, height / DESIGN_H);

  scene.cameras.resize(width, height);
  const cam = scene.cameras.main;
  cam.setZoom(zoom);

  const vw = width / zoom;
  const vh = height / zoom;
  cam.centerOn(vw / 2, vh / 2);

  // Every screen opens out of the room's own dark rather than snapping in;
  // a resize of a screen already open leaves it alone.
  if (!scene.__opened) {
    scene.__opened = true;
    if (typeof cam.fadeIn === 'function') cam.fadeIn(220, 0, 0, 0);
    scene.events?.once('shutdown', () => {
      scene.__opened = false;
    });
  }

  return { width: vw, height: vh, zoom };
}

// The bottom safe area the device keeps for its own home gesture, in CSS pixels.
// Read from CSS so it is right on every phone, and zero where there is none.
let probe = null;

export function safeBottom() {
  if (!probe) {
    probe = document.createElement('div');
    probe.style.cssText =
      'position:fixed;left:0;bottom:0;width:1px;height:env(safe-area-inset-bottom,0px);' +
      'visibility:hidden;pointer-events:none;';
    document.body.appendChild(probe);
  }
  return probe.getBoundingClientRect().height;
}