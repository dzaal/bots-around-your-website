// node tools/check.mjs: the data files are what bots-orbit.js expects, and the page has no outside dependencies
import fs from 'node:fs';
import assert from 'node:assert/strict';
const js = fs.readFileSync('bots-orbit.js', 'utf8'), kinds = new Set([...js.slice(js.indexOf('const KINDS={'), js.indexOf('};', js.indexOf('const KINDS={'))).matchAll(/(\w+):\['/g)].map(m => m[1]));
new Function(js);
assert.equal(kinds.size, 15);
for (const file of fs.readdirSync('data').filter(f => f.endsWith('.json'))) {
  const d = JSON.parse(fs.readFileSync('data/' + file, 'utf8'));
  assert.ok(d.site && Array.isArray(d.figures), file);
  for (const f of d.figures) {
    assert.ok(kinds.has(f.kind), file + ': unknown kind ' + f.kind);
    assert.ok(f.requests >= 1, file + ': requests');
    if (f.country) assert.ok(fs.existsSync('flags/' + f.country.toLowerCase() + '.svg'), file + ': flag ' + f.country);
    assert.ok(!('ip' in f), file + ': no IP addresses in example data');
  }
}
assert.ok(!/\bfetch\(|XMLHttpRequest|https?:\/\/(?!github\.com\/dzaal|www\.w3\.org)/.test(js), 'bots-orbit.js asks nothing from the network');
console.log('Data and code are fine');
