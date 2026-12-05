// Keyboard and mouse: W thrust, A/D steer, S brake, E scan, P pause, M mute,
// Enter confirms. A click on a planet marks it as the navigation target.

export const ACTION_CONFIRM = 'confirm';
export const ACTION_PAUSE = 'pause';
export const ACTION_MUTE = 'mute';

const KEYMAP = {
  KeyW: 'thrust',
  ArrowUp: 'thrust',
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
  KeyS: 'brake',
  ArrowDown: 'brake',
  KeyE: 'scan',
};

export function createInput(canvas, onAction, onNav) {
  const held = { thrust: false, left: false, right: false, brake: false, scan: false };
  const pressed = new Set();

  function onKeyDown(event) {
    if (event.repeat) return;
    const field = KEYMAP[event.code];
    if (field) {
      held[field] = true;
      event.preventDefault();
      return;
    }
    if (event.code === 'Enter' || event.code === 'Space') {
      pressed.add(ACTION_CONFIRM);
      event.preventDefault();
    } else if (event.code === 'KeyP' || event.code === 'Escape') {
      pressed.add(ACTION_PAUSE);
    } else if (event.code === 'KeyM') {
      pressed.add(ACTION_MUTE);
    }
  }

  function onKeyUp(event) {
    const field = KEYMAP[event.code];
    if (field) held[field] = false;
  }

  function onClick(event) {
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) * (canvas.width / rect.width);
    const y = (event.clientY - rect.top) * (canvas.height / rect.height);
    onNav(x, y);
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('click', onClick);

  return {
    /** The live steering state the world reads each step. */
    read() {
      return {
        thrust: held.thrust,
        steer: (held.right ? 1 : 0) - (held.left ? 1 : 0),
        brake: held.brake,
        scan: held.scan,
      };
    },
    /** Actions pressed since the last call (confirm, pause, mute), each once. */
    actions() {
      const found = [...pressed];
      pressed.clear();
      for (const action of found) onAction(action);
      return found;
    },
  };
}
