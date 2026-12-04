import { prisma } from '../db.js';
import { cacheGet, cacheSet } from '../cache.js';

function fechaLocal() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota' }).format(new Date());
}

export async function ventasDelDiaConCache() {
  const fecha = fechaLocal();
  const clave = `ventas:${fecha}`;
  const guardado = await cacheGet(clave);
  if (guardado) return { ...guardado, origen: 'cache' };

  const inicio = new Date(`${fecha}T00:00:00-05:00`);
  const fin = new Date(`${fecha}T23:59:59.999-05:00`);
  const pedidos = await prisma.pedido.findMany({
    where: { creadoEn: { gte: inicio, lte: fin }, estado: { not: 'CANCELADO' } },
    select: { total: true, items: { select: { cantidad: true } } },
  });
  const datos = {
    fecha,
    pedidos: pedidos.length,
    total: pedidos.reduce((suma, pedido) => suma + pedido.total, 0),
    unidades: pedidos.reduce((suma, pedido) => suma + pedido.items.reduce((n, item) => n + item.cantidad, 0), 0),
  };
  await cacheSet(clave, datos, 60);
  return { ...datos, origen: 'postgres' };
}
