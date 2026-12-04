import 'dotenv/config';
import express from 'express';

const app = express();
app.use(express.json());
app.get('/salud', (req, res) => res.json({ servicio: 'pagos', ok: true }));
app.use((req, res, next) => {
  if (req.headers['x-servicio-token'] !== process.env.TOKEN_INTERNO) {
    return res.status(401).json({ error: 'Servicio no autorizado' });
  }
  next();
});

const CUPO = 100000;
const transacciones = new Map();
const esperar = (ms) => new Promise((resolver) => setTimeout(resolver, ms));

app.post('/pagos/cobrar', async (req, res) => {
  const { monto, referencia } = req.body ?? {};
  if (!Number.isInteger(monto) || monto <= 0 || !referencia) {
    return res.status(400).json({ error: 'monto (entero positivo) y referencia son obligatorios' });
  }
  await esperar(Number(process.env.LATENCIA_MS ?? 300));
  if (monto > CUPO) {
    console.log(`💳 RECHAZADO ${referencia}: $${monto}`);
    return res.status(402).json({ estado: 'RECHAZADO', referencia, motivo: 'Cupo insuficiente (simulado)' });
  }
  const transaccionId = `tx-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  transacciones.set(transaccionId, { monto, referencia, estado: 'APROBADO' });
  console.log(`💳 APROBADO ${referencia}: $${monto} → ${transaccionId}`);
  return res.json({ estado: 'APROBADO', referencia, transaccionId });
});

app.post('/pagos/reembolsar', (req, res) => {
  const transaccionId = req.body?.transaccionId;
  const transaccion = transacciones.get(transaccionId);
  if (!transaccion) return res.status(404).json({ error: 'Transacción no encontrada' });
  if (transaccion.estado === 'REEMBOLSADO') return res.status(409).json({ error: 'Ya estaba reembolsada' });
  transaccion.estado = 'REEMBOLSADO';
  console.log(`↩️ REEMBOLSADO ${transaccionId}: $${transaccion.monto}`);
  return res.json({ estado: 'REEMBOLSADO', transaccionId });
});

const puerto = Number(process.env.PORT ?? 4003);
app.listen(puerto, (error) => {
  if (error) throw error;
  console.log(`Pagos simulado en http://localhost:${puerto}`);
});
