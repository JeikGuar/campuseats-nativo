import * as servicio from '../services/reportes.service.js';

export async function ventasDelDia(req, res, next) {
  try {
    res.json(await servicio.ventasDelDiaConCache());
  } catch (error) {
    next(error);
  }
}
