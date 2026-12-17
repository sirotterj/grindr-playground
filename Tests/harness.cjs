// Exercise the real offline scripts in document order. UI geometry is checked in Simulator.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const web = path.resolve(__dirname, '../Web');
const read = (file) => fs.readFileSync(path.join(web, file), 'utf8');
const html = read('index.html');
const symbols = new Set(Array.from(html.matchAll(/<symbol\s+id="([^"]+)"/g), (m) => m[1]));

function fakeNode() {
  return {
    style: { setProperty() {} },
    classList: { toggle() {}, add() {}, remove() {} },
    focus() {},
    addEventListener() {},
    scrollTo() {},
    querySelector() {
      return null;
    },
    querySelectorAll() {
      return [];
    },
  };
}
const elements = new Map(
  ['#phone', '#screen', '#overlay', '#status', '#toast', '#draft', 'main', '.rail'].map((k) => [
    k,
    fakeNode(),
  ])
);
const noop = () => {};
const context = vm.createContext({
  console,
  assert,
  symbols,
  innerWidth: 440,
  innerHeight: 956,
  performance,
  navigator: { userAgent: '' },
  document: {
    body: fakeNode(),
    querySelector: (s) => elements.get(s),
    querySelectorAll: () => [],
    createElement: fakeNode,
    addEventListener: noop,
  },
  localStorage: { getItem: () => null, setItem: noop },
  Image: class {},
  matchMedia: () => ({ matches: true }),
  addEventListener: noop,
  setInterval: noop,
  setTimeout: noop,
  clearTimeout: noop,
  requestAnimationFrame: noop,
});
context.window = context;
for (const [, file] of html.matchAll(/<script\s+src="([^"]+)"/g))
  vm.runInContext(read(file), context, { filename: file });

function run(check, { realTimers = false } = {}) {
  if (realTimers) Object.assign(context, { setTimeout, clearTimeout });
  return vm.runInContext('(' + check.toString() + ')()', context, { filename: check.name + '.js' });
}
module.exports = { run };
