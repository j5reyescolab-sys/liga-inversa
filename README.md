# Liga Inversa

Juego de navegador idle/management: eres el **Campeón** y diriges la Liga frente a aspirantes NPC.
Free to play, **no pay-to-win**: solo existe una donación voluntaria sin ventajas en el juego.

## Ejecutar

```powershell
npm run install:all      # una sola vez (instala client y server)
npm run dev:client       # juego en http://localhost:5173
npm run dev:server       # API opcional en http://localhost:3001
npm run typecheck        # comprobación de tipos
npm run build            # build de producción
```

> No se usan npm workspaces porque el disco `F:` no admite los enlaces simbólicos que requieren.

## Estructura

```
client/src
  domain/       tipos, constantes y fórmulas (sin React)
  data/         datos de ejemplo (seed.ts)
  engine/       reglas de negocio puras: actions, simulation, reducer
  persistence/  interfaz GameRepository + localStorage
  store/        GameProvider (reloj, guardado, progreso offline), useRoute
  components/   piezas visuales reutilizables
  pages/        Panel, Gimnasios, Colección, Líderes, Alto Mando, Aspirantes
server/src      API REST (Express + TS) con rutas stub y bus de eventos listo para WebSockets
```

Para conectar el backend: implementar otro `GameRepository` que hable con `/api/league/state`.
El motor de combate se enchufará en `engine/simulation.ts → resolveBattle`.
