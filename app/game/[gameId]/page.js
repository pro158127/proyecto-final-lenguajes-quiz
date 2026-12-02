import Boton from '../../../components/Boton.js';
import { textos } from '../../../src/client/textos.js';

// Pantalla provisional: la pregunta y las opciones llegan en el siguiente incremento.
export default function PaginaPartida() {
  return (
    <main className="contenedor">
      <h1>{textos.partida.creada}</h1>
      <p>{textos.partida.enConstruccion}</p>
      <Boton variante="secundario" href="/">{textos.comunes.volverInicio}</Boton>
    </main>
  );
}
