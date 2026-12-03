import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { POST as rutaCrearPartida } from '../../../app/api/games/route.js';
import { ErrorApi } from '../../../src/client/api/error-api.js';
import { crearClienteApi } from '../../../src/client/api/cliente-api.js';
import { accionParaError } from '../../../src/client/logica/acciones-error.js';
import { IDS_AVATAR, rutaAvatar } from '../../../src/client/logica/avatares.js';
import { iniciarPartida } from '../../../src/client/logica/inicio-partida.js';
import { crearRepositorioPartidasApi } from '../../../src/client/repositorios/repositorio-partidas-api.js';
import { crearRepositorioPerfil } from '../../../src/client/repositorios/repositorio-perfil-local.js';
import { textos } from '../../../src/client/textos.js';
import { normalizeAvatarId } from '../../../src/domain/validation.js';

function almacenEnMemoria(inicial = null) {
  let valor = inicial;
  return { getItem: () => valor, setItem: (_clave, nuevo) => { valor = nuevo; } };
}
const perfilCon = (almacen) => crearRepositorioPerfil(() => almacen);

test('los avatares de la interfaz son los que admite el dominio y todos tienen nombre', () => {
  for (const id of IDS_AVATAR) {
    assert.equal(normalizeAvatarId(id), id);
    assert.ok(textos.avatares[id]);
  }
});

test('el perfil guardado se recupera', () => {
  const almacen = almacenEnMemoria();
  assert.equal(perfilCon(almacen).guardar({ alias: 'Luna', idAvatar: 'tucan' }), true);
  assert.deepEqual(perfilCon(almacen).obtener(), { alias: 'Luna', idAvatar: 'tucan' });
});

test('sin perfil, con datos dañados o con un alias inválido no hay perfil', () => {
  for (const valor of [null, 'no es json', '{}', '{"alias":" ","idAvatar":"tucan"}']) {
    assert.equal(perfilCon(almacenEnMemoria(valor)).obtener(), null);
  }
});

test('un avatar desconocido guardado se reemplaza por el predeterminado', () => {
  const perfil = perfilCon(almacenEnMemoria('{"alias":"Luna","idAvatar":"oso"}')).obtener();
  assert.deepEqual(perfil, { alias: 'Luna', idAvatar: IDS_AVATAR[0] });
});

test('un almacenamiento que falla no rompe el juego ni finge guardar', () => {
  const repositorio = crearRepositorioPerfil(() => { throw new Error('bloqueado'); });
  assert.equal(repositorio.obtener(), null);
  assert.equal(repositorio.guardar({ alias: 'Luna', idAvatar: 'jaguar' }), false);
});

test('al iniciar partida se envía el avatar elegido, y sin avatar no se envía el campo', async () => {
  const cuerpos = [];
  const repositorio = crearRepositorioPartidasApi(crearClienteApi({
    solicitar: async (_url, opciones) => {
      cuerpos.push(JSON.parse(opciones.body));
      return Response.json({ gameId: 'abc' }, { status: 201 });
    },
  }));
  await iniciarPartida('Luna', repositorio, 'condor');
  await iniciarPartida('Luna', repositorio);
  assert.deepEqual(cuerpos, [{ alias: 'Luna', avatarId: 'condor' }, { alias: 'Luna' }]);
});

test('la ruta real rechaza un avatar que no existe', async () => {
  const repositorio = crearRepositorioPartidasApi(crearClienteApi({
    solicitar: (url, opciones) => rutaCrearPartida(
      new Request(`http://localhost${url}`, { method: opciones.method, headers: opciones.headers, body: opciones.body }),
    ),
  }));
  await assert.rejects(repositorio.iniciar('Luna', 'oso'), { codigo: 'INVALID_AVATAR', estadoHttp: 400 });
});

test('cada avatar de la lista tiene su imagen y nada fuera de ella produce una ruta', () => {
  for (const id of IDS_AVATAR) {
    assert.ok(existsSync(`public${rutaAvatar(id)}`), id);
  }
  for (const ajeno of ['oso', '../frontino', 'jaguar.webp', '__proto__', 'toString', '', null, undefined, 7]) {
    assert.equal(rutaAvatar(ajeno), null, String(ajeno));
  }
});

test('INVALID_AVATAR se corrige en el inicio con un mensaje claro, sin ofrecer reintentar', async () => {
  assert.equal(accionParaError({ codigo: 'INVALID_AVATAR' }), 'corregir-avatar');
  const repositorio = {
    iniciar: async () => { throw new ErrorApi('INVALID_AVATAR', 'Selecciona un avatar válido.', 400); },
  };
  assert.deepEqual(await iniciarPartida('Luna', repositorio, 'jaguar'), {
    ok: false, campo: 'avatar', mensaje: textos.errores.avatarInvalido,
  });
});
