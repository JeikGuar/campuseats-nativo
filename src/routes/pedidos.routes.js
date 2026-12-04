// src/routes/pedidos.routes.js — validación de formato en la frontera
import { Router } from 'express';
import { body, param } from 'express-validator';
import * as controlador from '../controllers/pedidos.controller.js';
import { validar } from '../middlewares/validar.js';
import { autenticar, permitirRoles } from '../middlewares/auth.js';

const router = Router();

router.get('/', autenticar, controlador.listar);

router.get(
  '/:id',
  autenticar,
  param('id').isInt({ min: 1 }).withMessage('id debe ser un entero positivo').toInt(),
  validar,
  controlador.obtener
);

router.post(
  '/',
  autenticar,
  permitirRoles('CLIENTE'),
  body('items').isArray({ min: 1 }).withMessage('items debe ser un arreglo con al menos un producto'),
  body('items.*.productoId').isInt({ min: 1 }).withMessage('productoId debe ser un entero positivo').toInt(),
  body('items.*.cantidad').isInt({ min: 1 }).withMessage('La cantidad mínima es 1').toInt(),
  validar,
  controlador.crear
);

router.patch(
  '/:id/estado',
  autenticar,
  permitirRoles('ADMIN'),
  param('id').isInt({ min: 1 }).withMessage('id debe ser un entero positivo').toInt(),
  body('estado')
    .isIn(['RECIBIDO', 'PREPARANDO', 'LISTO', 'ENTREGADO', 'CANCELADO'])
    .withMessage('estado inválido'),
  validar,
  controlador.cambiarEstado
);

export default router;
