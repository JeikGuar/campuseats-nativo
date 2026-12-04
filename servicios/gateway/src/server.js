import 'dotenv/config';
import express from 'express';
import morgan from 'morgan';
import { createProxyMiddleware } from 'http-proxy-middleware';

const core = process.env.CORE_URL ?? 'http://localhost:4001';
const dependencias = {
  core,
  notificaciones: process.env.NOTIFICACIONES_URL ?? 'http://localhost:4002',
  pagos: process.env.PAGOS_URL ?? 'http://localhost:4003',
};

const app = express();
app.use(morgan('dev'));

// No usamos express.json(): el proxy debe reenviar el body intacto al core.
const haciaCore = createProxyMiddleware({
  target: core,
  changeOrigin: true,
  pathFilter: ['/api', '/socket.io', '/imagenes', '/cliente.html', '/admin.html'],
});
app.use(haciaCore);

app.get('/', (req, res) => res.json({ gateway: 'CampusEats', reenvia_a: core }));

app.get('/salud', async (req, res) => {
  const resultados = await Promise.allSettled(
    Object.entries(dependencias).map(async ([nombre, url]) => {
      const respuesta = await fetch(`${url}/salud`, { signal: AbortSignal.timeout(2000) });
      return [nombre, respuesta.ok ? 'ok' : 'caido'];
    })
  );
  const estado = Object.fromEntries(resultados.map((resultado, indice) => [
    Object.keys(dependencias)[indice],
    resultado.status === 'fulfilled' ? resultado.value[1] : 'caido',
  ]));
  const sano = Object.values(estado).every((valor) => valor === 'ok');
  res.status(sano ? 200 : 503).json({ gateway: 'ok', servicios: estado });
});

app.use((req, res) => res.status(404).json({ error: 'Ruta no encontrada en el gateway' }));

const puerto = Number(process.env.PORT ?? 4000);
const servidor = app.listen(puerto, (error) => {
  if (error) throw error;
  console.log(`Gateway en http://localhost:${puerto} → core en ${core}`);
});

// Socket.IO negocia WebSocket por fuera del ciclo normal de Express.
servidor.on('upgrade', haciaCore.upgrade);
