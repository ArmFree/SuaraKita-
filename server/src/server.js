import http from 'node:http';
import app from './app.js';
import { env } from './config/env.js';
import { initSocketServer } from './sockets/socketServer.js';

const server = http.createServer(app);
initSocketServer(server, app);

server.listen(env.port, () => {
  console.log(
    `SuaraKita! server running in ${env.nodeEnv} mode on http://localhost:${env.port}`
  );
});
