import './ui/style.css';
import { Game } from './game';
import { setUiScale } from './ui/dom';
import { DEF } from './world/defs';

setUiScale();
window.addEventListener('resize', setUiScale);
const canvas = document.getElementById('view') as HTMLCanvasElement;
// exposed for debugging and automated play-tests
Object.assign(window, { game: new Game(canvas), __defs: DEF });
