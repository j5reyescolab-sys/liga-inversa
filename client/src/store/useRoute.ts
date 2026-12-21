import { useEffect, useState } from 'react';

export type Route = 'panel' | 'mapa' | 'gimnasios' | 'aspirantes' | 'kuridex';

export const ROUTES: { id: Route; label: string; icon: string }[] = [
  { id: 'panel', label: 'Panel', icon: '🏰' },
  { id: 'mapa', label: 'Mapa', icon: '🗺️' },
  { id: 'gimnasios', label: 'Gimnasios', icon: '🏟️' },
  { id: 'aspirantes', label: 'Aspirantes', icon: '⚔️' },
  { id: 'kuridex', label: 'Kuridex', icon: '📖' },
];

/** La URL es `#/ruta` o `#/ruta/parametro` (por ejemplo, `#/gimnasios/gym-3`). */
const parse = (): { route: Route; param: string | null } => {
  const [h, param] = window.location.hash.replace(/^#\/?/, '').split('/');
  const route = ROUTES.some((r) => r.id === h) ? (h as Route) : 'panel';
  return { route, param: param || null };
};

export type Go = (r: Route, param?: string) => void;

export function useRoute(): [Route, Go, string | null] {
  const [cur, setCur] = useState(parse);
  useEffect(() => {
    const on = () => setCur(parse());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  const go: Go = (r, param) => {
    window.location.hash = param ? `/${r}/${param}` : `/${r}`;
  };
  return [cur.route, go, cur.param];
}
