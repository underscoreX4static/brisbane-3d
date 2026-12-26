// A connection that says nothing any more is dropped, and its character is free again; one that still pings stays.
// npx wrangler dev --port 8791 --var SILENT:4000   then   node tests/silence.mjs http://localhost:8791   (fresh world)
import assert from 'node:assert/strict';
const base = process.argv[2] || 'http://localhost:8791', sleep = ms => new Promise(r => setTimeout(r, ms)), log = [];
const open = who => new Promise(ok => { const w = new WebSocket(base.replace('http', 'ws') + '/api/live', { headers: { Origin: base } }); w.onopen = () => w.send(JSON.stringify({ t: 'join', name: who, who, look: {} })); w.onmessage = e => { if (e.data === 'pong') return; const m = JSON.parse(e.data); if (who === 'chauffeur') log.push(m); if (m.t === 'welcome') ok({ w, id: m.id }); }; });
const a = await open('chauffeur'), t = setInterval(() => a.w.send('ping'), 1000), b = await open('serveur');
// and nobody creates money on the real server, whatever the page sends
a.w.send(JSON.stringify({ t: 'add', n: 100000, r: 1 })); await sleep(400); { const q = log.find(m => m.t === 'cash' && m.r === 1); assert.equal(q.ok, false); assert.equal(q.m, 1000); console.log('ok money cannot be created'); }
await sleep(9000);
assert.ok(log.some(m => m.t === 'out' && m.i === b.id), 'the silent one is gone'); assert.equal(a.w.readyState, 1); const c = await (await fetch(base + '/api/cast')).json(); assert.equal(c.serveur.on, false); assert.equal(c.chauffeur.on, true); console.log('ok a silent connection frees its character'); clearInterval(t); process.exit(0);
