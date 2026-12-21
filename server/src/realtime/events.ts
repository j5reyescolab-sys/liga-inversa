import { EventEmitter } from 'node:events';

/**
 * Bus de eventos del juego. Hoy solo vive en memoria; cuando se añadan WebSockets
 * (clanes, guerras, clasificación en directo) bastará con suscribir aquí un
 * `ws.Server` y reenviar los eventos a los clientes.
 */
export const gameEvents = new EventEmitter();

export type GameEventName = 'challenger:advanced' | 'league:breached' | 'war:update';
