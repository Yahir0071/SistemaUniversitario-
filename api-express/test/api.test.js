import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { copyFile, unlink } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const PORT = 3099;
const BASE = `http://127.0.0.1:${PORT}`;
const entryPath = fileURLToPath(new URL('../src/index.js', import.meta.url));
const dbPath = fileURLToPath(new URL('../src/data/db.json', import.meta.url));
const backupPath = `${dbPath}.test-bak`;

let server;
let tokenEstudiante;
let tokenAdmin;

async function req(ruta, opciones = {}) {
  const res = await fetch(`${BASE}${ruta}`, opciones);
  const texto = await res.text();
  return { status: res.status, data: texto ? JSON.parse(texto) : null };
}

before(async () => {
  await copyFile(dbPath, backupPath);

  server = spawn(process.execPath, [entryPath], {
    env: {
      ...process.env,
      FOODCAMPUS_PORT: String(PORT),
      JWT_SECRETO: 'secreto-pruebas-foodcampus',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  for (let i = 0; i < 40; i++) {
    try {
      const r = await fetch(`${BASE}/`);
      if (r.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error('api-express no inició a tiempo');
});

after(async () => {
  if (server) server.kill();
  await copyFile(backupPath, dbPath);
  await unlink(backupPath);
});

describe('API Express FoodCampus (Avance 5)', () => {
  test('GET / responde estado de la API v5.0', async () => {
    const res = await req('/');
    assert.equal(res.status, 200);
    assert.equal(res.data.version, '5.0');
  });

  test('GET /pedidos sin JWT devuelve 401 y /pedidos/publicos omite datos privados', async () => {
    const privado = await req('/pedidos');
    assert.equal(privado.status, 401);

    const publicos = await req('/pedidos/publicos');
    assert.equal(publicos.status, 200);
    assert.ok(Array.isArray(publicos.data));
    if (publicos.data.length > 0) {
      assert.equal(publicos.data[0].usuarioId, undefined);
      assert.equal(publicos.data[0].notas, undefined);
    }
  });

  test('POST /auth/login autentica estudiante y admin, y rechaza credenciales inválidas', async () => {
    const invalido = await req('/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ correo: 'u20231234@utp.edu.pe', password: 'incorrecta' }),
    });
    assert.equal(invalido.status, 401);

    const est = await req('/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ correo: 'u20231234@utp.edu.pe', password: 'est123' }),
    });
    assert.equal(est.status, 200);
    assert.ok(est.data.token);
    assert.equal(est.data.usuario.password, undefined);
    tokenEstudiante = est.data.token;

    const adm = await req('/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ correo: 'admin1@utp.edu.pe', password: 'admin123' }),
    });
    assert.equal(adm.status, 200);
    assert.ok(adm.data.token);
    assert.equal(adm.data.usuario.rol, 'admin');
    tokenAdmin = adm.data.token;
  });

  test('GET /usuarios restringe a estudiantes (403) y permite a admin sin password', async () => {
    const est = await req('/usuarios', {
      headers: { Authorization: `Bearer ${tokenEstudiante}` },
    });
    assert.equal(est.status, 403);

    const adm = await req('/usuarios', {
      headers: { Authorization: `Bearer ${tokenAdmin}` },
    });
    assert.equal(adm.status, 200);
    assert.ok(adm.data.every((u) => u.password === undefined));
  });

  test('CRUD /platos requiere admin y conserva el campo opcional imagen', async () => {
    const intentoEst = await req('/platos', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenEstudiante}`,
      },
      body: JSON.stringify({
        nombre: 'Plato No Autorizado',
        categoria: 'Entradas',
        precio: 10,
        ingredientes: ['Papa'],
        estado: 'disponible',
      }),
    });
    assert.equal(intentoEst.status, 403);

    const creado = await req('/platos', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenAdmin}`,
      },
      body: JSON.stringify({
        nombre: 'Causa Limeña Test',
        categoria: 'Entradas',
        precio: 14.5,
        ingredientes: ['Papa amarilla', 'Pollo'],
        estado: 'disponible',
        imagen: 'https://example.com/causa.jpg',
      }),
    });
    assert.equal(creado.status, 201);
    assert.equal(creado.data.imagen, 'https://example.com/causa.jpg');

    const editado = await req(`/platos/${creado.data.id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenAdmin}`,
      },
      body: JSON.stringify({
        nombre: 'Causa Limeña Test',
        categoria: 'Entradas',
        precio: 15,
        ingredientes: ['Papa amarilla', 'Pollo'],
        estado: 'disponible',
        imagen: 'https://example.com/causa-v2.jpg',
      }),
    });
    assert.equal(editado.status, 200);
    assert.equal(editado.data.imagen, 'https://example.com/causa-v2.jpg');

    const eliminado = await req(`/platos/${creado.data.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${tokenAdmin}` },
    });
    assert.equal(eliminado.status, 204);
  });

  test('POST /pedidos genera código PED-XXXX, bloquea duplicados (409) y PATCH solo permite admin', async () => {
    const platos = await req('/platos');
    const disponible = platos.data.find((p) => p.estado === 'disponible');
    assert.ok(disponible);

    const primero = await req('/pedidos', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenEstudiante}`,
      },
      body: JSON.stringify({
        platoId: disponible.id,
        fecha: '2026-12-20',
        hora: '12:30',
        cantidad: 1,
        precioTotal: disponible.precio,
        notas: 'Sin ají',
      }),
    });
    assert.equal(primero.status, 201);
    assert.match(primero.data.codigo, /^PED-\d{4}$/);

    const duplicado = await req('/pedidos', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenEstudiante}`,
      },
      body: JSON.stringify({
        platoId: disponible.id,
        fecha: '2026-12-20',
        hora: '12:30',
        cantidad: 1,
        precioTotal: disponible.precio,
      }),
    });
    assert.equal(duplicado.status, 409);

    const patchEst = await req(`/pedidos/${primero.data.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenEstudiante}`,
      },
      body: JSON.stringify({ estado: 'aprobada' }),
    });
    assert.equal(patchEst.status, 403);

    const patchAdm = await req(`/pedidos/${primero.data.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenAdmin}`,
      },
      body: JSON.stringify({ estado: 'aprobada' }),
    });
    assert.equal(patchAdm.status, 200);
    assert.equal(patchAdm.data.estado, 'aprobada');
  });

  test('GET /estadisticas requiere JWT y devuelve métricas de core-js', async () => {
    const sinToken = await req('/estadisticas');
    assert.equal(sinToken.status, 401);

    const stats = await req('/estadisticas', {
      headers: { Authorization: `Bearer ${tokenEstudiante}` },
    });
    assert.equal(stats.status, 200);
    assert.ok(stats.data.porEstado);
    assert.ok(Array.isArray(stats.data.categorias));
    assert.ok(Array.isArray(stats.data.ranking));
  });
});
