import { Router } from 'express';
import { body } from 'express-validator';
import * as controlador from '../controllers/auth.controller.js';
import { validar } from '../middlewares/validar.js';

const router = Router();

router.post(
  '/login',
  body('email').isEmail().withMessage('Email inválido').normalizeEmail(),
  body('telefono').optional().isMobilePhone('any').withMessage('Teléfono inválido').trim(),
  body('password').notEmpty().withMessage('La contraseña es obligatoria'),
  validar,
  controlador.login
);

router.post(
  '/registro',
  body('nombre')
    .trim()
    .notEmpty()
    .withMessage('El nombre es obligatorio')
    .isLength({ max: 80 })
    .withMessage('El nombre no puede superar los 80 caracteres'),
  body('email').isEmail().withMessage('Email inválido').normalizeEmail(),
  body('password')
    .isLength({ min: 8 })
    .withMessage('La contraseña debe tener al menos 8 caracteres'),
  validar,
  controlador.registro
);

export default router;
