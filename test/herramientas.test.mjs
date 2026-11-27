// Las herramientas contra un Treeflow de mentira: qué ruta piden, con qué cabecera, y cómo cuentan un error.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { ClienteDelAdmin, configuracion } from '../dist/cliente.js';
import { HERRAMIENTAS } from '../dist/herramientas.js';
import { crearServidor } from '../dist/index.js';

const CLAVE = 'tfa_live_prueba';

function falso(respuestas = {}) {
  const pedidas = [];
  const buscar = async (url, init) => {
    const u = new URL(url);
    pedidas.push({ metodo: init.method, ruta: u.pathname, consulta: Object.fromEntries(u.searchParams), cuerpo: init.body ? JSON.parse(init.body) : undefined, auth: init.headers.Authorization });
    const r = respuestas[`${init.method} ${u.pathname}`] ?? { estado: 200, cuerpo: { ok: true } };
    return new Response(JSON.stringify(r.cuerpo), { status: r.estado });
  };
  return { pedidas, cliente: new ClienteDelAdmin({ url: 'https://bot.ejemplo.mx/backend', clave: CLAVE, soloLectura: false }, buscar) };
}

async function conectar(cliente, soloLectura = false) {
  const servidor = crearServidor(cliente, soloLectura);
  const [a, b] = InMemoryTransport.createLinkedPair();
  const mcp = new Client({ name: 'prueba', version: '0' });
  await Promise.all([servidor.connect(a), mcp.connect(b)]);
  return mcp;
}

test('pide la ruta con la clave y los filtros', async () => {
  const { pedidas, cliente } = falso();
  const mcp = await conectar(cliente);
  await mcp.callTool({ name: 'admin_workspaces', arguments: { buscar: 'cecy', plan: 'partner' } });
  assert.deepEqual(pedidas[0], { metodo: 'GET', ruta: '/backend/platform-admin/workspaces', consulta: { search: 'cecy', tier: 'partner' }, cuerpo: undefined, auth: `Bearer ${CLAVE}` });
  await mcp.callTool({ name: 'admin_cambiar_plan', arguments: { workspace_id: 'ws 1', plan: 'premium' } });
  assert.equal(pedidas[1].ruta, '/backend/platform-admin/workspaces/ws%201/tier');
  assert.deepEqual(pedidas[1].cuerpo, { tier: 'premium', cancelar_suscripcion: false });
});

test('con sólo lectura no ofrece ninguna que cambie, y marca las delicadas', async () => {
  const { cliente } = falso();
  const lista = (await (await conectar(cliente, true)).listTools()).tools;
  assert.ok(lista.length > 5 && lista.every((t) => t.annotations?.readOnlyHint === true));
  const todas = (await (await conectar(cliente)).listTools()).tools;
  assert.equal(todas.length, HERRAMIENTAS.length);
  assert.equal(todas.find((t) => t.name === 'admin_actualizar').annotations.destructiveHint, true);
  assert.ok(!lista.some((t) => t.name === 'admin_logs'), 'los logs piden una clave de cambios');
  assert.ok(!todas.some((t) => /consola|reparar|migracion|clave|apagado|pago/.test(t.name)), 'nada de lo que el servidor no deja a una clave');
});

test('un error de Treeflow llega con su detalle', async () => {
  const { cliente } = falso({ 'POST /backend/platform-admin/trees/b1/deactivate': { estado: 403, cuerpo: { detail: 'Esta clave de API es de sólo lectura.' } } });
  const r = await (await conectar(cliente)).callTool({ name: 'admin_apagar_bot', arguments: { tree_id: 'b1' } });
  assert.equal(r.isError, true);
  assert.match(r.content[0].text, /403: Esta clave de API es de sólo lectura/);
});

test('programar convierte la hora a segundos y los logs se recortan', async () => {
  const { pedidas, cliente } = falso({ 'GET /backend/platform-admin/logs': { estado: 200, cuerpo: { lines_count: 3, logs: 'x'.repeat(30000) } } });
  const mcp = await conectar(cliente);
  await mcp.callTool({ name: 'admin_programar_actualizacion', arguments: { version: '0.11.70', cuando: '2026-11-27T03:00:00-06:00' } });
  assert.deepEqual(pedidas[0].cuerpo, { version: '0.11.70', cuando: 1795770000 });
  const r = JSON.parse((await mcp.callTool({ name: 'admin_logs', arguments: {} })).content[0].text);
  assert.equal(r.recortado, true);
  assert.equal(r.logs.length, 20000);
});

test('la configuración exige la dirección y una clave del Admin', () => {
  assert.throws(() => configuracion({ TREEFLOW_ADMIN_API_KEY: CLAVE }), /TREEFLOW_URL/);
  assert.throws(() => configuracion({ TREEFLOW_URL: 'https://x', TREEFLOW_ADMIN_API_KEY: 'tf_live_de_la_app' }), /tfa_live_/);
  assert.deepEqual(configuracion({ TREEFLOW_URL: 'https://x/', TREEFLOW_ADMIN_API_KEY: CLAVE, TREEFLOW_ADMIN_SOLO_LECTURA: 'sí' }),
    { url: 'https://x', clave: CLAVE, soloLectura: true });
});
