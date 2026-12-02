import PantallaResultado from '../../../components/PantallaResultado.js';

export default async function PaginaResultado({ params }) {
  const { gameId } = await params;
  return <PantallaResultado key={gameId} idPartida={gameId} />;
}
