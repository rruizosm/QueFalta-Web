// node --test scripts/fetch-reintentos.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fetchReintentos } from '../src/lib/fetchReintentos.js';

const serie = (...rs) => { let i = 0; const f = async () => { const r = rs[Math.min(i++, rs.length - 1)]; if (r instanceof Error) throw r; return new Response(null, r); }; f.veces = () => i; return f; };
const probar = async (pedir, extra) => { const esperas = []; const res = await fetchReintentos('https://x.test/', { pedir, dormir: async (ms) => { esperas.push(ms); }, ...extra }); return { res, esperas }; };

test('429: espera Retry-After y reintenta', async () => {
  const { res, esperas } = await probar(serie({ status: 429, headers: { 'Retry-After': '7' } }, { status: 200 }));
  assert.equal(res.status, 200); assert.deepEqual(esperas, [7500]);
});
test('429 sin Retry-After: espera los 10 s del bloqueo', async () => {
  const { esperas } = await probar(serie({ status: 429 }, { status: 200 }));
  assert.deepEqual(esperas, [10500]);
});
test('error de red y 5xx: reintenta', async () => {
  const { res, esperas } = await probar(serie(new Error('red'), { status: 503 }, { status: 200 }));
  assert.equal(res.status, 200); assert.equal(esperas.length, 2);
});
test('404: no reintenta', async () => {
  const f = serie({ status: 404 }); const { res } = await probar(f);
  assert.equal(res.status, 404); assert.equal(f.veces(), 1);
});
test('se rinde tras los intentos: devuelve la respuesta o lanza el error', async () => {
  const f = serie({ status: 429 }); assert.equal((await probar(f, { intentos: 3 })).res.status, 429); assert.equal(f.veces(), 3);
  await assert.rejects(probar(serie(new Error('red')), { intentos: 2 }), /red/);
});
