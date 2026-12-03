import { crearClienteApi } from '../api/cliente-api.js';
import { crearRepositorioPartidasApi } from './repositorio-partidas-api.js';
import { crearRepositorioPerfil } from './repositorio-perfil-local.js';

// Fuera de producción, .env.local puede desviar las peticiones al servidor falso (ver .env.example).
// Next reemplaza estas expresiones al compilar, por eso deben escribirse completas.
const urlDesarrollo = process.env.NODE_ENV !== 'production' ? process.env.NEXT_PUBLIC_URL_API : undefined;

/** Los repositorios que importan las pantallas. */
export const repositorioPerfil = crearRepositorioPerfil();

export const repositorioPartidas = crearRepositorioPartidasApi(
  crearClienteApi({ urlBase: urlDesarrollo || '/api' }),
);
