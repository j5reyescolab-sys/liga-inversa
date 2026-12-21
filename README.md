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
  pages/        Panel, Mapa, Gimnasios (con líderes y Alto Mando), Colección (con tienda)
server/src      API REST (Express + TS) con rutas stub y bus de eventos listo para WebSockets
```

Para conectar el backend: implementar otro `GameRepository` que hable con `/api/league/state`.
El motor de combate se enchufará en `engine/simulation.ts → resolveBattle`.

## Equilibrio

Todo usa una curva de niveles común (`domain/constants.ts`): poder = 55 × nivel.

| Etapa | Nivel máximo |
| --- | --- |
| Gimnasios 1 a 8 | 20, 25, 30, 35, 40, 45, 50, 55 |
| Alto Mando 1 a 4 | empiezan en 60, 65, 70, 75 (hasta +5) |
| Campeón | empieza en 80 (hasta 90) |
| Aspirantes | hasta 100, según su dificultad |

`npx tsx client/tools/balance.ts` simula 4 horas con tres bots (pasivo, mejorador, estratega).

## Combate

Automático y por turnos, bicho contra bicho (`domain/battle.ts`, `engine/fighters.ts`): vida, ataque, defensa y velocidad
salen del nivel, el tipo, los ataques y las estadísticas de cada bicho. El aspirante elige su equipo solo entre su grupo de bichos
(10 en la primera región, hasta 54 en la última).
