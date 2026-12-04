import 'dotenv/config';
import express from 'express';

const app = express();
app.use(express.json());
app.get('/salud', (req, res) => res.json({ servicio: 'notificaciones', ok: true }));
app.use((req, res, next) => {
  if (req.headers['x-servicio-token'] !== process.env.TOKEN_INTERNO) {
    return res.status(401).json({ error: 'Servicio no autorizado' });
  }
  next();
});

app.post('/notificaciones/email-pedido', (req, res) => {
  const { destinatario, pedido } = req.body ?? {};
  if (!destinatario || !pedido?.items) {
    return res.status(400).json({ error: 'destinatario y pedido son obligatorios' });
  }
  console.log(`✉️ EMAIL SIMULADO a ${destinatario}: pedido #${pedido.id} recibido`);
  return res.status(202).json({ aceptado: true });
});

app.post('/notificaciones/sms', (req, res) => {
  const { telefono, mensaje } = req.body ?? {};
  if (!telefono || !mensaje) {
    return res.status(400).json({ error: 'telefono y mensaje son obligatorios' });
  }
  console.log(`📱 SMS SIMULADO a ${telefono}: ${mensaje}`);
  return res.status(202).json({ aceptado: true });
});

const puerto = Number(process.env.PORT ?? 4002);
app.listen(puerto, (error) => {
  if (error) throw error;
  console.log(`Notificaciones en http://localhost:${puerto}`);
});
