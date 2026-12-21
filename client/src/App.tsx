import { Layout } from './components/Layout';
import { Challengers } from './pages/Challengers';
import { Collection } from './pages/Collection';
import { Dashboard } from './pages/Dashboard';
import { Elite } from './pages/Elite';
import { Gyms } from './pages/Gyms';
import { Leaders } from './pages/Leaders';
import { MapPage } from './pages/MapPage';
import { GameProvider } from './store/GameProvider';
import { useRoute } from './store/useRoute';

export default function App() {
  const [route, go] = useRoute();
  return (
    <GameProvider>
      <Layout route={route} go={go}>
        {route === 'panel' && <Dashboard go={go} />}
        {route === 'mapa' && <MapPage />}
        {route === 'gimnasios' && <Gyms go={go} />}
        {route === 'coleccion' && <Collection />}
        {route === 'lideres' && <Leaders />}
        {route === 'elite' && <Elite />}
        {route === 'aspirantes' && <Challengers />}
      </Layout>
    </GameProvider>
  );
}
