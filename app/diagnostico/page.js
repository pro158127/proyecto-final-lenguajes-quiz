/**
 * Página interna con el panel de prueba del backend (app/backend-test-panel.js).
 * Apagada por defecto: solo existe si el servidor tiene HABILITAR_DIAGNOSTICO=1.
 * Habilitada, crea sesiones y resultados reales a quien conozca la dirección.
 */
import { notFound } from 'next/navigation';
import BackendTestPanel from '../backend-test-panel.js';
import estilos from './diagnostico.module.css';

// La variable se consulta en cada petición; sin esto quedaría fijada al compilar.
export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Diagnóstico del backend',
  robots: { index: false, follow: false },
};

export default function PaginaDiagnostico() {
  if (process.env.HABILITAR_DIAGNOSTICO !== '1') notFound();

  return (
    <div className={estilos.diagnostico}>
      <main className="shell">
        <header className="intro">
          <p className="eyebrow">Reto Quiz · Colombia</p>
          <h1>Prueba de conexión con el backend</h1>
          <p>
            Crea una partida y recupérala desde la API para comprobar que el despliegue puede
            guardar y consultar datos.
          </p>
        </header>
        <BackendTestPanel />
        <p className="security-note">
          Esta página solo llama a rutas del servidor. Las credenciales de Supabase nunca se envían
          al navegador.
        </p>
      </main>
    </div>
  );
}
