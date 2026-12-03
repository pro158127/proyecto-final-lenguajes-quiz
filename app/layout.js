import { Inter } from 'next/font/google';
import FranjaBandera from '../components/FranjaBandera.js';
import { textos } from '../src/client/textos.js';
import './styles.css';

// next/font descarga Inter al compilar y la sirve desde la misma aplicación.
const inter = Inter({ subsets: ['latin'], variable: '--fuente-inter' });

export const metadata = {
  applicationName: textos.nombreApp,
  title: textos.metadatos.titulo,
  description: textos.metadatos.descripcion,
};

export default function RootLayout({ children }) {
  return (
    <html lang="es" className={inter.variable}>
      <body>
        <FranjaBandera />
        {children}
      </body>
    </html>
  );
}
