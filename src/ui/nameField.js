// The stage name field.
//
// A canvas cannot raise the on-screen keyboard, so the one place the player
// types is a real DOM input laid over the stage, positioned by the scene so it
// lines up with everything drawn around it. It has to be font-size 16px:
// anything smaller makes iOS zoom the page when the field is focused.

export function createNameField({ placeholder, onEnter, maxLength = 16 }) {
  const el = document.createElement('input');
  el.type = 'text';
  el.className = 'name-field';
  el.placeholder = placeholder ?? '';
  el.maxLength = maxLength;
  el.autocomplete = 'off';
  el.autocapitalize = 'words';
  el.spellcheck = false;
  el.setAttribute('enterkeyhint', 'done');
  el.setAttribute('aria-label', placeholder ?? 'name');

  el.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      el.blur();
      onEnter?.(el.value.trim());
    }
  });

  document.body.appendChild(el);

  const HEIGHT = 46;

  return {
    el,
    get value() {
      return el.value.trim();
    },
    set value(text) {
      el.value = text;
    },
    /// Places the field centred on (x, y), given in the scene's virtual space, and
    /// scales it by the same zoom the camera uses so it sits inside the layout.
    place(x, y, width, scale = 1) {
      el.style.left = `${Math.round((x - width / 2) * scale)}px`;
      el.style.top = `${Math.round((y - HEIGHT / 2) * scale)}px`;
      el.style.width = `${Math.round(width * scale)}px`;
      el.style.height = `${Math.round(HEIGHT * scale)}px`;
    },
    focus() {
      el.focus();
    },
    destroy() {
      el.remove();
    }
  };
}