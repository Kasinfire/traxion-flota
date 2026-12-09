// FRONTEND_URL: direcciones exactas y patrón con * para los previews de Vercel.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { origenesPermitidos } from '../src/config/env.js';

const acepta = (lista, origen) =>
  lista.some((o) => (o instanceof RegExp ? o.test(origen) : o === origen));

test('direcciones exactas, sin espacios ni / final', () => {
  const lista = origenesPermitidos(' http://localhost:5173 , https://milla.vercel.app/ ');
  assert.deepEqual(lista, ['http://localhost:5173', 'https://milla.vercel.app']);
});

test('el * acepta cualquier preview del proyecto', () => {
  const lista = origenesPermitidos('https://traxion-flota-*-kasinfires-projects.vercel.app');
  assert.ok(
    acepta(lista, 'https://traxion-flota-git-feat-pantallalogin-kasinfires-projects.vercel.app'),
  );
  assert.ok(acepta(lista, 'https://traxion-flota-h3k9x2-kasinfires-projects.vercel.app'));
});

test('el * no deja pasar otros dominios', () => {
  const lista = origenesPermitidos('https://traxion-flota-*-kasinfires-projects.vercel.app');
  assert.ok(!acepta(lista, 'https://traxion-flota-x-kasinfires-projects.vercel.app.evil.com'));
  assert.ok(!acepta(lista, 'https://evil.com/traxion-flota-x-kasinfires-projects.vercel.app'));
  assert.ok(!acepta(lista, 'https://traxion-flota-a.b-kasinfires-projects.vercel.app'));
  assert.ok(!acepta(lista, 'http://traxion-flota-x-kasinfires-projects.vercel.app'));
  assert.ok(!acepta(lista, 'https://otro-x-kasinfires-projects.vercel.app'));
});
