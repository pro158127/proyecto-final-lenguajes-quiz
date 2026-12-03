import FormularioAlias from '../components/FormularioAlias.js';
import Frontino from '../components/Frontino.js';
import { textos } from '../src/client/textos.js';

export default function PaginaInicio() {
  return (
    <main className="contenedor">
      <Frontino />
      <p className="antetitulo">{textos.nombreApp}</p>
      <h1>{textos.inicio.titulo}</h1>
      <p>{textos.inicio.descripcion}</p>
      <FormularioAlias />
    </main>
  );
}
