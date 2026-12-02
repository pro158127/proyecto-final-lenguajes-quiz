import { crearClienteApi } from '../api/cliente-api.js';
import { crearRepositorioPartidasApi } from './repositorio-partidas-api.js';

// Fuera de producción, .env.local puede desviar las peticiones al servidor falso (ver .env.example).
// Next reemplaza estas expresiones al compilar, por eso deben escribirse completas.
const urlDesarrollo = process.env.NODE_ENV !== 'production' ? process.env.NEXT_PUBLIC_URL_API : undefined;

/** Único repositorio que importan las pantallas. */
export const repositorioPartidas = crearRepositorioPartidasApi(
  crearClienteApi({ urlBase: urlDesarrollo || '/api' }),
);
