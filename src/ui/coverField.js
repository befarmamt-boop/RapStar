// The track cover, picked by the player: a real DOM file input laid over the
// cover square, because a canvas cannot open the photo picker. The picture is
// cropped square and kept as a small JPEG, so it fits in the career's save and
// is drawn everywhere the track's own art is shown. No cover is generated.

const SIZE = 320;

function loadImageFile(file) {
  return new Promise((resolve) => {
    if (!file || !/^image\//.test(file.type || '')) {
      resolve(null);
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => resolve(null);
    reader.onload = () => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

/// Center-crops an image into a square JPEG data URL, small enough to keep in
/// the career's save, or null when the picture cannot be read.
export function cropCover(img) {
  const w = img?.naturalWidth || img?.width || 0;
  const h = img?.naturalHeight || img?.height || 0;
  if (!w || !h) return null;

  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const side = Math.min(w, h);
  const sx = (w - side) / 2;
  const sy = (h - side) / 2;
  ctx.fillStyle = '#0b0b0d';
  ctx.fillRect(0, 0, SIZE, SIZE);
  try {
    ctx.drawImage(img, sx, sy, side, side, 0, 0, SIZE, SIZE);
    return canvas.toDataURL('image/jpeg', 0.8);
  } catch {
    return null;
  }
}

export function createCoverField({ onChange, onHover } = {}) {
  const el = document.createElement('input');
  el.type = 'file';
  el.accept = 'image/*';
  el.className = 'cover-input';
  el.setAttribute('aria-label', 'کاور ترک');
  el.setAttribute('enterkeyhint', 'done');

  el.addEventListener('change', async () => {
    const file = el.files && el.files[0];
    // The input is cleared even when the picker was closed with nothing
    // picked, so picking the same picture again still counts as a change.
    el.value = '';
    if (!file) return;
    const img = await loadImageFile(file);
    onChange?.(img ? cropCover(img) : null);
  });
  el.addEventListener('pointerenter', () => onHover?.(true));
  el.addEventListener('pointerleave', () => onHover?.(false));

  document.body.appendChild(el);

  return {
    el,
    /// Covers the square at (x, y) — given by its top-left corner in the
    /// scene's virtual space — scaled by the camera's zoom like the name field.
    place(x, y, w, h, scale = 1) {
      el.style.left = `${Math.round(x * scale)}px`;
      el.style.top = `${Math.round(y * scale)}px`;
      el.style.width = `${Math.round(w * scale)}px`;
      el.style.height = `${Math.round(h * scale)}px`;
    },
    destroy() {
      el.remove();
    }
  };
}
