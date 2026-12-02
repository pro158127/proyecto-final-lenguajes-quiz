import Boton from '../components/Boton.js';
import { textos } from '../src/client/textos.js';

export default function PaginaInicio() {
  return (
    <main className="contenedor">
      <p className="antetitulo">{textos.nombreApp}</p>
      <h1>{textos.inicio.titulo}</h1>
      <p>{textos.inicio.descripcion}</p>
      <Boton variante="secundario" href="/api/leaderboard" prefetch={false}>
        {textos.inicio.consultarClasificacion}
      </Boton>
      <p className="nota">{textos.inicio.enConstruccion}</p>
    </main>
  );
}
