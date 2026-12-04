// src/controllers/pedidos.controller.js — traduce HTTP ↔ negocio (mismo patrón de productos)
import * as servicio from '../services/pedidos.service.js';

export async function obtener(req, res, next) {
  try {
    const pedido = await servicio.obtenerPedido(Number(req.params.id));
    if (req.usuario.rol !== 'ADMIN' && pedido.usuarioId !== req.usuario.id) {
      return res.status(403).json({ error: 'No tienes permisos para consultar este pedido' });
    }
    res.json(pedido);
  } catch (error) {
    next(error); // el 404 lo lanza el service
  }
}

export async function listar(req, res, next) {
  try {
    res.json(await servicio.listarPedidos(req.usuario));
  } catch (error) {
    next(error);
  }
}

export async function crear(req, res, next) {
  try {
    const pedido = await servicio.crearPedido(req.usuario.id, req.body.items);
    res.status(201).json(pedido);
  } catch (error) {
    next(error);
  }
}

export async function cambiarEstado(req, res, next) {
  try {
    const pedido = await servicio.cambiarEstado(Number(req.params.id), req.body.estado);
    res.json(pedido);
  } catch (error) {
    next(error);
  }
}
