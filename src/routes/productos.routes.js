import { Router } from 'express';
import { body, param, query } from 'express-validator';
import * as controlador from '../controllers/productos.controller.js';
import { validar } from '../middlewares/validar.js';
import { autenticar, permitirRoles } from '../middlewares/auth.js';
import { subirImagen } from '../middlewares/subirImagen.js';

const router = Router();

const reglasCrear = [
  body('nombre').trim().notEmpty().withMessage('El nombre es obligatorio').isLength({ max: 80 }),
  body('precio').isInt({ min: 0 }).withMessage('El precio debe ser un entero mayor o igual a cero').toInt(),
  body('stock').optional().isInt({ min: 0 }).withMessage('El stock debe ser un entero mayor o igual a cero').toInt(),
];

router.get(
  '/',
  query('disponibles').optional().isBoolean().withMessage('disponibles debe ser true o false'),
  query('buscar').optional().isString().isLength({ max: 80 }),
  validar,
  controlador.listar
);
router.get('/:id/precio-usd', param('id').isInt({ min: 1 }), validar, controlador.precioUsd);
router.get('/:id', param('id').isInt({ min: 1 }), validar, controlador.obtener);
router.post('/', autenticar, permitirRoles('ADMIN'), reglasCrear, validar, controlador.crear);
router.patch(
  '/:id/stock',
  autenticar,
  permitirRoles('ADMIN'),
  param('id').isInt({ min: 1 }),
  body('delta').isInt().withMessage('delta debe ser un entero').toInt(),
  validar,
  controlador.ajustarStock
);
router.patch(
  '/:id',
  autenticar,
  permitirRoles('ADMIN'),
  param('id').isInt({ min: 1 }),
  body('nombre').optional().trim().notEmpty().isLength({ max: 80 }),
  body('precio').optional().isInt({ min: 0 }).toInt(),
  body('stock').optional().isInt({ min: 0 }).toInt(),
  body('disponible').optional().isBoolean().toBoolean(),
  body('descripcion').optional({ nullable: true }).isString(),
  body('categoria').optional().trim().notEmpty(),
  validar,
  controlador.actualizar
);
router.delete(
  '/:id',
  autenticar,
  permitirRoles('ADMIN'),
  param('id').isInt({ min: 1 }),
  validar,
  controlador.eliminar
);

// Semana 9: subir la foto (solo ADMIN). 'imagen' es el nombre del campo en el form-data
router.post(
  '/:id/imagen',
  autenticar,
  permitirRoles('ADMIN'),
  param('id').isInt({ min: 1 }).withMessage('El id debe ser un entero positivo'),
  validar,
  subirImagen.single('imagen'),
  controlador.subirFoto
);

export default router;
