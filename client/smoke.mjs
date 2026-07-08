/**
 * Optional engine sanity check (no browser needed).
 *
 *   node smoke.mjs
 *
 * Loads the ported demo engine with minimal DOM/window stubs and confirms it
 * evaluates cleanly — i.e. every public handler is defined and attached to
 * window, with no load-time ReferenceError. Useful after editing the engine.
 * Not part of the app bundle.
 */
const noop = () => {};
const elStub = {
  style: {}, classList: { add: noop, remove: noop, toggle: noop, contains: () => false },
  addEventListener: noop, removeEventListener: noop, setAttribute: noop, getAttribute: () => null,
  querySelector: () => null, querySelectorAll: () => [], appendChild: noop, innerHTML: '', value: '', children: [],
};
global.window = {};
global.document = {
  documentElement: { style: {}, classList: { add: noop, remove: noop, toggle: noop } },
  getElementById: () => null, querySelector: () => null, querySelectorAll: () => [],
  addEventListener: noop, createElement: () => ({ ...elStub }), body: elStub,
};
global.setInterval = () => 0;
global.setTimeout = () => 0;
global.localStorage = { getItem: () => null, setItem: noop, removeItem: noop };
global.requestAnimationFrame = () => 0;

const mod = await import('./src/engine/portalEngine.js');
const windowFns = Object.keys(global.window).filter((k) => typeof global.window[k] === 'function');

console.log('engine module loaded OK');
console.log('per-screen inits exported :', Object.keys(mod).length);
console.log('public handlers on window  :', windowFns.length);

const expected = ['showScreen', 'runJobMatch', 'parseCV', 'writeJD', 'recommendPathway', 'cvpRunParse', 'rbAddExp'];
const ok = expected.every((n) => typeof global.window[n] === 'function');
console.log('spot-check core handlers   :', ok ? 'all present' : 'MISSING');
process.exit(ok ? 0 : 1);
