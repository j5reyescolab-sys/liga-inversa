import { Intro } from './components/Intro';
import { Layout } from './components/Layout';
import { RewardModal } from './components/RewardModal';
import { Collection } from './pages/Collection';
import { Dashboard } from './pages/Dashboard';
import { Gyms } from './pages/Gyms';
import { MapPage } from './pages/MapPage';
import { GameProvider, useGame } from './store/GameProvider';
import { useRoute } from './store/useRoute';

function Game() {
  const { state } = useGame();
  const [route, go, param] = useRoute();
  if (!state.introDone) return <Intro />;
  return (
    <>
      <Layout route={route} go={go}>
        {route === 'panel' && <Dashboard go={go} />}
        {route === 'mapa' && <MapPage go={go} />}
        {route === 'gimnasios' && <Gyms go={go} openId={param} />}
        {route === 'coleccion' && <Collection />}
      </Layout>
      <RewardModal go={go} />
    </>
  );
}

export default function App() {
  return (
    <GameProvider>
      <Game />
    </GameProvider>
  );
}
