import { ErrorHttp } from '../errores.js';

export function manejadorErrores(error, req, res, next) {
  if (res.headersSent) return next(error);

  if (error instanceof ErrorHttp) {
    return res.status(error.codigo).json({ error: error.message });
  }
  if (error.code === 'P2002') {
    return res.status(409).json({ error: 'Ya existe un registro con ese valor único' });
  }
  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'JSON inválido' });
  }

  console.error('Error no controlado:', error);
  return res.status(500).json({ error: 'Error interno del servidor' });
}