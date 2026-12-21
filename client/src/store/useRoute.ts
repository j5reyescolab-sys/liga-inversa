import { useEffect, useState } from 'react';

export type Route = 'panel' | 'mapa' | 'gimnasios' | 'coleccion' | 'lideres' | 'elite' | 'aspirantes';

export const ROUTES: { id: Route; label: string; icon: string }[] = [
  { id: 'panel', label: 'Panel', icon: '🏰' },
  { id: 'mapa', label: 'Mapa', icon: '🗺️' },
  { id: 'gimnasios', label: 'Gimnasios', icon: '🏟️' },
  { id: 'coleccion', label: 'Colección', icon: '🐾' },
  { id: 'lideres', label: 'Líderes', icon: '🎖️' },
  { id: 'elite', label: 'Alto Mando', icon: '👑' },
  { id: 'aspirantes', label: 'Aspirantes', icon: '⚔️' },
];

const parse = (): Route => {
  const h = window.location.hash.replace(/^#\/?/, '') as Route;
  return ROUTES.some((r) => r.id === h) ? h : 'panel';
};

export function useRoute(): [Route, (r: Route) => void] {
  const [route, setRoute] = useState<Route>(parse);
  useEffect(() => {
    const on = () => setRoute(parse());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return [route, (r) => (window.location.hash = `/${r}`)];
}
