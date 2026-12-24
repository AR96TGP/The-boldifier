import { placePicture } from './gfx/places';
import './ui/style.css';
import { Game } from './game';
import { setUiScale } from './ui/dom';
import { DEF } from './world/defs';
import { audio } from './audio/audio';
import { PixelBuffer, C } from './gfx/pixel';
import { txt, px } from './ui/dom';

setUiScale();

// "turn your phone sideways" page, shown by CSS in portrait on touch devices
{
  const b = new PixelBuffer(26, 42);
  b.rect(1, 1, 24, 40, C([38, 28, 36]));
  b.rect(2, 2, 23, 39, C([90, 96, 110]));
  b.rect(4, 6, 21, 33, C([120, 190, 110]));
  b.rect(4, 6, 21, 14, C([150, 200, 236]));
  b.rect(10, 18, 15, 25, C([236, 224, 192]));
  b.poly([[8, 18], [12.5, 13], [17, 18]], C([180, 70, 50]));
  b.rect(11, 36, 14, 37, C([60, 66, 80]));
  const rot = document.createElement('div');
  rot.id = 'rotate';
  const phone = px(b.toCanvas(), 3);
  phone.classList.add('phone');
  rot.append(phone, txt('Turn your phone sideways', { scale: window.innerWidth < 600 ? 1 : 2, color: '#f4d27a' }), txt('Hearthwood is played in landscape'));
  document.body.appendChild(rot);
}
window.addEventListener('resize', setUiScale);
const canvas = document.getElementById('view') as HTMLCanvasElement;
// exposed for debugging and automated play-tests
Object.assign(window, { game: new Game(canvas), __defs: DEF, __place: placePicture, __audio: audio });

// offline support once built (not during development)
// (skipped when embedded in another page, e.g. a sandboxed viewer, where it is not allowed)
if ('serviceWorker' in navigator && import.meta.env.PROD && window.top === window) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
    navigator.serviceWorker.ready.then((r) => r.active?.postMessage('check')).catch(() => {});
  });
}
