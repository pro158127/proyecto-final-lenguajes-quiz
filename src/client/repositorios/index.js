import { crearClienteApi } from '../api/cliente-api.js';
import { crearRepositorioPartidasApi } from './repositorio-partidas-api.js';

/** Único repositorio que importan las pantallas. */
export const repositorioPartidas = crearRepositorioPartidasApi(crearClienteApi({ urlBase: '/api' }));
