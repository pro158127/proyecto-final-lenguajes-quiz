import test from 'node:test';
import assert from 'node:assert/strict';
import { getSupabaseConfig } from '../../src/server/supabase-config.js';

test('la configuración Supabase recorta URL y clave de servicio', () => {
  assert.deepEqual(getSupabaseConfig({
    SUPABASE_URL: ' https://quiz.supabase.co ',
    SUPABASE_SERVICE_ROLE_KEY: ' service-role-secret ',
  }), {
    url: 'https://quiz.supabase.co',
    serviceRoleKey: 'service-role-secret',
  });
});

test('la configuración Supabase informa qué variables requeridas faltan', () => {
  assert.throws(
    () => getSupabaseConfig({ SUPABASE_URL: 'https://quiz.supabase.co' }),
    { message: 'Falta configurar SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY.' },
  );
});

test('la configuración Supabase rechaza URLs mal formadas o esquemas inseguros', () => {
  for (const url of ['not-a-url', 'ftp://quiz.supabase.co']) {
    assert.throws(
      () => getSupabaseConfig({ SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: 'secret' }),
      { message: 'SUPABASE_URL debe ser una URL HTTP o HTTPS válida.' },
    );
  }
});
