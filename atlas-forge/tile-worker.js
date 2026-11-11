// Background worker: builds worlds and paints map tiles off the main thread.
importScripts('core.js', 'styles.js', 'lang.js', 'history.js', 'world.js');
let T = null, P = null, pal = null, setl = [], worldId = 0;
self.onmessage = (ev) => {
  const d = ev.data;
  if (d.type === 'gen') {
    const w = AtlasWorld.generateWorld(d.style, d.seed, d.opts);
    delete w.T; // functions cannot be sent between threads
    self.postMessage({ style: d.style, seed: d.seed, world: w });
  } else if (d.type === 'init') {
    P = d.P; pal = d.pal; setl = d.setl; worldId = d.worldId;
    T = AtlasCore.makeTerrain(P, d.clim);
  } else if (d.type === 'tile') {
    if (d.worldId !== worldId || !T) { self.postMessage({ type: 'skip', key: d.key, worldId: d.worldId }); return; }
    const px = AtlasCore.renderTile(T, P, pal, setl, d.ppu, d.x0, d.y0, d.N);
    self.postMessage({ type: 'tile', key: d.key, worldId: d.worldId, px }, [px.buffer]);
  }
};
