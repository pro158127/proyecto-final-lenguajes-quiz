import PantallaPartida from '../../../components/PantallaPartida.js';

export default async function PaginaPartida({ params }) {
  const { gameId } = await params;
  // La clave reinicia el estado de la pantalla al cambiar de partida.
  return <PantallaPartida key={gameId} idPartida={gameId} />;
}
