// node --test scripts/puerto-e2e.test.mjs   (sin instalar nada: el probador que trae Node)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:net';

import { fileURLToPath } from 'node:url';
import { puertoLibre, elegirServidor, HOST } from './puerto-e2e.mjs';

const ocupar = (puerto) => new Promise((r) => { const s = createServer(); s.listen(puerto, HOST, () => r(s)); });

test('sin dirección se usa un preview propio en 127.0.0.1; con dirección, ese servidor', () => {
  assert.deepEqual(elegirServidor(undefined), { url: 'http://127.0.0.1:5175/', propio: true });
  assert.deepEqual(elegirServidor('http://127.0.0.1:6000/'), { url: 'http://127.0.0.1:6000/', propio: false });
});

test('un puerto cogido por otro se ve como ocupado, y libre al soltarlo', async () => {
  const s = await ocupar(0);
  const { port } = s.address();
  assert.equal(await puertoLibre(port), false);
  await new Promise((r) => s.close(r));
  assert.equal(await puertoLibre(port), true);
});

test('las pruebas de punta a punta se paran (código 1) si el 5175 ya está cogido', async () => {
  if (!(await puertoLibre(5175))) return; // alguien lo usa de verdad: no se toca
  const s = await ocupar(5175);
  try {
    const guion = fileURLToPath(new URL('./e2e-flujos.mjs', import.meta.url));
    const r = await new Promise((resolver) => {
      // asíncrono para que el servidor que ocupa el puerto siga atendiendo mientras tanto
      import('node:child_process').then(({ execFile }) =>
        execFile(process.execPath, [guion], { timeout: 30000 }, (err, stdout, stderr) =>
          resolver({ codigo: err ? err.code : 0, stderr })));
    });
    assert.equal(r.codigo, 1);
    assert.match(r.stderr, /5175 ya está ocupado/);
  } finally {
    await new Promise((r) => s.close(r));
  }
});

