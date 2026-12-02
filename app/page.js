import BackendTestPanel from './backend-test-panel.js';

export default function HomePage() {
  return (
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
  );
}
