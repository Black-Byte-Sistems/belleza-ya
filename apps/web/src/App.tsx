import { Ambiente } from './components/Ambiente.js';
import { Navegacion } from './components/Navegacion.js';
import { Pie } from './components/Pie.js';
import { LandingPage } from './pages/LandingPage.js';

export function App() {
  return (
    <>
      <a className="salto" href="#main">
        Saltar al contenido
      </a>
      <Ambiente />
      <Navegacion />
      <LandingPage />
      <Pie />
    </>
  );
}
