import cors from 'cors';
import express from 'express';
import { createServer } from 'node:http';
import { healthRouter } from './routes/health.js';
import { leagueRouter } from './routes/league.js';

const app = express();
app.use(cors());
app.use(express.json());

app.use('/api/health', healthRouter);
app.use('/api/league', leagueRouter);

// http.Server explícito: permitirá colgar un servidor WebSocket en el mismo puerto.
const server = createServer(app);
const port = Number(process.env.PORT ?? 3001);
server.listen(port, () => console.log(`API Liga Inversa en http://localhost:${port}`));
