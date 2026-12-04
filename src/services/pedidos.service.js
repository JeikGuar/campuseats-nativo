import { prisma } from '../db.js';
import { conflicto, noEncontrado, ErrorHttp } from '../errores.js';
import { notificarAdmins, notificarUsuario } from '../tiemporeal.js';
import { cobrar, reembolsar } from '../clientes/pagos.cliente.js';
import { enviarConfirmacionPedido, enviarSms } from '../clientes/notificaciones.cliente.js';
import { cacheDel } from '../cache.js';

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

async function calcularTotal(items) {
  let total = 0;
  for (const item of items) {
    const producto = await prisma.producto.findUnique({ where: { id: item.productoId } });
    if (!producto) throw noEncontrado(`Producto ${item.productoId} no existe`);
    total += producto.precio * item.cantidad;
  }
  return total;
}

async function cobrarPedido(usuarioId, total) {
  try {
    const pago = await cobrar({ monto: total, referencia: `u${usuarioId}-${Date.now()}` });
    if (!pago.aprobado) throw new ErrorHttp(402, `Pago rechazado: ${pago.motivo}`);
    return pago;
  } catch (error) {
    if (error instanceof ErrorHttp) throw error;
    console.error('Pagos no disponible:', error.message);
    throw new ErrorHttp(503, 'El servicio de pagos no está disponible, intenta en unos minutos');
  }
}

export async function crearPedido(usuarioId, items) {
  const pago = await cobrarPedido(usuarioId, await calcularTotal(items));
  let pedido;
  try {
    pedido = await prisma.$transaction(async (tx) => {
      const usuario = await tx.usuario.findUnique({ where: { id: usuarioId } });
      if (!usuario) throw noEncontrado(`Usuario ${usuarioId} no existe`);

      let total = 0;
      const itemsParaCrear = [];
      for (const item of items) {
        const producto = await tx.producto.findUnique({ where: { id: item.productoId } });
        if (!producto) throw noEncontrado(`Producto ${item.productoId} no existe`);
        const { count } = await tx.producto.updateMany({
          where: { id: producto.id, stock: { gte: item.cantidad } },
          data: { stock: { decrement: item.cantidad } },
        });
        if (count === 0) throw conflicto(`Stock insuficiente de "${producto.nombre}": se piden ${item.cantidad}`);
        total += producto.precio * item.cantidad;
        itemsParaCrear.push({ productoId: producto.id, cantidad: item.cantidad, precioUnitario: producto.precio });
      }

      return tx.pedido.create({
        data: { usuarioId, total, pagoRef: pago.transaccionId, items: { create: itemsParaCrear } },
        include: {
          usuario: { select: { nombre: true, email: true } },
          items: { include: { producto: { select: { nombre: true } } } },
        },
      });
    });
  } catch (error) {
    await reembolsar(pago.transaccionId).catch((reembolso) => {
      console.error('No se pudo reembolsar el pago:', reembolso.message);
    });
    throw error;
  }

  enviarConfirmacionPedido(pedido.usuario.email, pedido).catch((error) => {
    console.error('No se pudo enviar el email de confirmación:', error.message || error.code);
  });
  cacheDel('ventas:*').catch((error) => console.error('No se pudo invalidar el reporte:', error.message));
  notificarAdmins('pedido:nuevo', { id: pedido.id, total: pedido.total, items: pedido.items.length });
  return pedido;
}

export async function cambiarEstado(id, estado) {
  const pedido = await prisma.pedido.findUnique({
    where: { id },
    include: { usuario: { select: { telefono: true } } },
  });
  if (!pedido) throw noEncontrado('Pedido no encontrado');
  if (ESTADOS_FINALES.includes(pedido.estado)) throw conflicto(`Un pedido ${pedido.estado} ya no puede cambiar de estado`);

  const actualizado = await prisma.pedido.update({ where: { id }, data: { estado } });
  notificarUsuario(actualizado.usuarioId, 'pedido:estado', { id: actualizado.id, estado: actualizado.estado });
  notificarAdmins('pedido:estado', { id: actualizado.id, usuarioId: actualizado.usuarioId, estado: actualizado.estado });

  if (estado === 'LISTO' && pedido.usuario.telefono) {
    enviarSms(pedido.usuario.telefono, `CampusEats: tu pedido #${id} está listo para recoger`)
      .catch((error) => console.error('No se pudo enviar el SMS:', error.message));
  }
  return actualizado;
}
