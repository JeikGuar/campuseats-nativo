import express from 'express';
import morgan from 'morgan';
import pedidosRouter from './routes/pedidos.routes.js';
import productosRouter from './routes/productos.routes.js';
import usuariosRouter from './routes/usuarios.routes.js';
import authRouter from './routes/auth.routes.js';
import reportesRouter from './routes/reportes.routes.js';
import { manejadorErrores } from './middlewares/errores.js';

const app = express();

app.use(morgan('dev'));
app.use(express.json());
app.use('/imagenes', express.static('uploads'));
app.get('/', (req, res) => res.json({ nombre: 'CampusEats API', version: '1.0' }));
app.get('/salud', (req, res) => res.json({ api: 'ok', tiempo: new Date().toISOString() }));
app.use(express.static('public'));
app.use('/api/auth', authRouter);
app.use('/api/pedidos', pedidosRouter);
app.use('/api/productos', productosRouter);
app.use('/api/usuarios', usuariosRouter);
app.use('/api/reportes', reportesRouter);
app.use((req, res) => res.status(404).json({ error: 'Ruta no encontrada' }));
app.use(manejadorErrores);

export default app;
