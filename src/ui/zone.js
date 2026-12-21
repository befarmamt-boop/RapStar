// A Zone draws nothing and only exists to be tapped, which makes it the right
// hit area for a panel painted with Graphics. Its input rectangle is created
// once, when it goes interactive, so growing the zone has to grow that
// rectangle too — otherwise a panel resizes on screen but stays tappable only
// across the size it was born with.
//
// The rectangle's coordinates are top-left based (the hit test adds the
// display origin before checking), which is why it starts at 0,0 and only the
// size changes here.

export function onZoneResize(zone, width, height) {
  zone.setSize(width, height);
  const hit = zone.input?.hitArea;
  if (!hit) return;
  hit.width = width;
  hit.height = height;
}

export function fitZone(zone, x, y, width, height) {
  zone.setPosition(x, y);
  onZoneResize(zone, width, height);
  return zone;
}