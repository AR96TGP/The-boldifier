/* Glam Dash: start-up */
(function () {
  const load = document.getElementById('loading'), txt = document.getElementById('loadTxt');
  const fail = msg => { txt.textContent = msg; };
  if (!window.THREE || !window.GD || !GD.Game || !GD.UI) { fail('The game could not load. Check your connection and reload.'); return; }
  try {
    GD.Save.load();
    GD.Game.init(document.getElementById('gl'));
    GD.UI.init();
    if (GD.Model3D && GD.Model3D.wanted()) GD.Model3D.load().then(() => { if (GD.Save.data) GD.Game.setLook(GD.Save.data.look, GD.Save.data.gender); });
    const imgs = ['logo', 'rembe_white', 'btn_pink', 'btn_purple', 'panel', 'ribbon', 'heart', 'joy_base', 'joy_knob', 'round_pink', 'round_purple', 'gear', 'map'];
    let n = 0;
    const done = () => { if (++n >= imgs.length) setTimeout(() => load.remove(), 200); };
    imgs.forEach(s => { const i = new Image(); i.onload = i.onerror = done; i.src = 'ui/' + s + '.webp'; });
    setTimeout(() => { if (load.parentNode) load.remove(); }, 6000);
  } catch (e) {
    fail('Something went wrong while starting the game.');
    console.error(e);
  }
})();
