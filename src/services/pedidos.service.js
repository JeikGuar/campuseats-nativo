// src/services/pedidos.service.js
// Capa de negocio de pedidos. NO conoce req, res ni códigos HTTP.
import { prisma } from '../db.js';
import { conflicto, noEncontrado } from '../errores.js';
import { notificarAdmins, notificarUsuario } from '../tiemporeal.js';
import { enviarConfirmacionPedido } from './email.service.js';
import { enviarSms } from './sms.service.js';

const ESTADOS_FINALES = ['ENTREGADO', 'CANCELADO'];

const conDetalle = {
  usuario: { select: { id: true, nombre: true, email: true } },
  items: { include: { producto: { select: { id: true, nombre: true } } } },
};

export async function obtenerPedido(id) {
  const pedido = await prisma.pedido.findUnique({ where: { id }, include: conDetalle });
  if (!pedido) throw noEncontrado('Pedido no encontrado');
  return pedido;
}

export function listarPedidos({ id, rol }) {
  return prisma.pedido.findMany({
    where: rol === 'ADMIN' ? undefined : { usuarioId: id },
    include: conDetalle,
    orderBy: { creadoEn: 'desc' },
  });
}

// items llega como [{ productoId: 1, cantidad: 2 }, ...]
export async function crearPedido(usuarioId, items) {
  // $transaction con una función: todo lo que use "tx" se confirma junto o no se confirma
  const pedido = await prisma.$transaction(async (tx) => {
    const usuario = await tx.usuario.findUnique({ where: { id: usuarioId } });
    if (!usuario) throw noEncontrado(`Usuario ${usuarioId} no existe`);

    let total = 0;
    const itemsParaCrear = [];

    for (const item of items) {
      const producto = await tx.producto.findUnique({ where: { id: item.productoId } });
      if (!producto) throw noEncontrado(`Producto ${item.productoId} no existe`);

      // La condición viaja DENTRO del UPDATE (el patrón del paso 8 de la semana 6):
      // la base revisa y descuenta en un solo paso, aunque lleguen 20 pedidos a la vez
      const { count } = await tx.producto.updateMany({
        where: { id: producto.id, stock: { gte: item.cantidad } },
        data: { stock: { decrement: item.cantidad } },
      });
      if (count === 0) {
        // Este throw aborta la transacción completa: ROLLBACK automático
        throw conflicto(`Stock insuficiente de "${producto.nombre}": se piden ${item.cantidad}`);
      }

      total += producto.precio * item.cantidad; // el precio sale de la base, nunca del request
      itemsParaCrear.push({
        productoId: producto.id,
        cantidad: item.cantidad,
        precioUnitario: producto.precio, // se congela el precio de hoy
      });
    }

    // El pedido y sus items en una sola escritura anidada
    return tx.pedido.create({
      data: { usuarioId, total, items: { create: itemsParaCrear } },
      include: {
        usuario: { select: { nombre: true, email: true } },             // semana 9: a quién escribirle
        items: { include: { producto: { select: { nombre: true } } } }, // semana 9: el correo muestra nombres
      },
    });
  });

  enviarConfirmacionPedido(pedido.usuario.email, pedido).catch((err) => {
    console.error('No se pudo enviar el email de confirmación:', err.message || err.code); // ESOCKET = sin variables SMTP
  });

    notificarAdmins('pedido:nuevo', { id: pedido.id, total: pedido.total, items: pedido.items.length });

  return pedido;
}

export async function cambiarEstado(id, estado) {
  const pedido = await prisma.pedido.findUnique({
    where: { id },
    include: { usuario: { select: { telefono: true } } },
  });
  if (!pedido) throw noEncontrado('Pedido no encontrado');
  if (ESTADOS_FINALES.includes(pedido.estado)) {
    throw conflicto(`Un pedido ${pedido.estado} ya no puede cambiar de estado`);
  }

  const actualizado = await prisma.pedido.update({ where: { id }, data: { estado } });

  // El aviso se dirige únicamente a la sala del dueño del pedido.
  notificarUsuario(actualizado.usuarioId, 'pedido:estado', {
    id: actualizado.id,
    estado: actualizado.estado,
  });
  notificarAdmins('pedido:estado', {
    id: actualizado.id,
    usuarioId: actualizado.usuarioId,
    estado: actualizado.estado,
  });

  // El teléfono es opcional y el proveedor externo nunca debe bloquear la respuesta HTTP.
  if (estado === 'LISTO' && pedido.usuario.telefono) {
    enviarSms(pedido.usuario.telefono, `CampusEats: tu pedido #${id} está listo para recoger`)
      .catch((err) => console.error('No se pudo enviar el SMS:', err.message));
  }

  return actualizado;
}
