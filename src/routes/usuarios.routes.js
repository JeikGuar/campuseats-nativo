import { Router } from 'express';
import { param } from 'express-validator';
import * as controlador from '../controllers/usuarios.controller.js';
import { validar } from '../middlewares/validar.js';
import { autenticar, permitirRoles } from '../middlewares/auth.js';

const router = Router();

router.get('/', autenticar, permitirRoles('ADMIN'), controlador.listar);
router.get(
  '/:id',
  autenticar,
  permitirRoles('ADMIN'),
  param('id').isInt({ min: 1 }),
  validar,
  controlador.obtener
);

export default router;
