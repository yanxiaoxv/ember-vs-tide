// Keyboard and mouse, read as edges: held keys for movement, fresh presses for attacks.
// Player 1 plays on A/D/W/S + F/G/H; player 2 on arrows + J/K/L. Enter or a click confirms.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

const P1_KEYS = {
  left: ['KeyA'], right: ['KeyD'], jump: ['KeyW'], block: ['KeyS'],
  jab: ['KeyF'], kick: ['KeyG'], special: ['KeyH'],
};
const P2_KEYS = {
  left: ['ArrowLeft'], right: ['ArrowRight'], jump: ['ArrowUp'], block: ['ArrowDown'],
  jab: ['KeyJ'], kick: ['KeyK'], special: ['KeyL'],
};

function makePad(keys) {
  return {
    keys, held: {}, pressed: {},
    read(code) {
      return !!this.held[code];
    },
  };
}

export function createInput(canvas) {
  const held = new Set();
  const fresh = new Set();
  const p1 = makePad(P1_KEYS);
  const p2 = makePad(P2_KEYS);
  let confirmFresh = false;
  let pauseFresh = false;
  let clickAt = null;

  function isGameKey(code) {
    return code.startsWith('Arrow') || code.startsWith('Key') || code === 'Space' || code === 'Enter' || code === 'Escape';
  }

  window.addEventListener('keydown', (event) => {
    if (!isGameKey(event.code)) return;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) event.preventDefault();
    if (!held.has(event.code)) fresh.add(event.code);
    held.add(event.code);
    if (event.code === 'Enter' || event.code === 'Space') confirmFresh = true;
    if (event.code === 'Escape' || event.code === 'KeyP') pauseFresh = true;
  });
  window.addEventListener('keyup', (event) => {
    held.delete(event.code);
  });
  canvas.addEventListener('mousedown', (event) => {
    const rect = canvas.getBoundingClientRect();
    clickAt = { x: (event.clientX - rect.left) * (canvas.width / rect.width), y: (event.clientY - rect.top) * (canvas.height / rect.height) };
    confirmFresh = true;
  });
  window.addEventListener('blur', () => {
    held.clear();
  });

  function padState(pad) {
    const state = { left: false, right: false, jump: false, block: false, jab: false, kick: false, special: false };
    for (const [action, codes] of Object.entries(pad.keys)) {
      state[action] = codes.some((code) => held.has(code));
      if (action === 'jab' || action === 'kick' || action === 'special' || action === 'jump') {
        state[`${action}Pressed`] = codes.some((code) => fresh.has(code));
      }
    }
    return state;
  }

  return {
    /** The two pads' states this frame; attacks and jumps only fire on the press edge. */
    readPads() {
      return [padState(p1), padState(p2)];
    },
    /** Menu actions pressed since the last call; also consumes the click point. */
    takeActions() {
      let actions = 0;
      if (confirmFresh) actions |= ACTION_CONFIRM;
      if (pauseFresh) actions |= ACTION_PAUSE;
      confirmFresh = false;
      pauseFresh = false;
      const click = clickAt;
      clickAt = null;
      return { actions, click };
    },
    /** Clear the press edges at the end of the frame. */
    endFrame() {
      fresh.clear();
    },
  };
}
