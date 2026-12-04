// src/services/productos.service.js
import { prisma } from '../db.js';
import { noEncontrado, conflicto } from '../errores.js';
import { cacheDel, cacheGet, cacheSet } from '../cache.js';

export async function listar({ disponibles, buscar } = {}) {
  const clave = `productos:${Boolean(disponibles)}:${buscar ?? ''}`;
  const guardado = await cacheGet(clave);
  if (guardado) return guardado;

  const productos = await prisma.producto.findMany({
    where: {
      disponible: disponibles ? true : undefined,
      stock: disponibles ? { gt: 0 } : undefined,
      nombre: buscar ? { contains: buscar, mode: 'insensitive' } : undefined,
    },
    orderBy: { id: 'asc' },
  });
  await cacheSet(clave, productos, 30);
  return productos;
}

export async function buscarPorId(id) {
  const producto = await prisma.producto.findUnique({ where: { id } });
  if (!producto) throw noEncontrado('Producto no encontrado');
  return producto;
}

export async function precioEnDolares(id) {
  const producto = await buscarPorId(id);
  const controlador = new AbortController();
  const timeout = setTimeout(() => controlador.abort(), 2500);
  try {
    const respuesta = await fetch('https://api.frankfurter.app/latest?from=COP&to=USD', { signal: controlador.signal });
    if (!respuesta.ok) throw new Error(`API de cambio respondió ${respuesta.status}`);
    const datos = await respuesta.json();
    const tasa = Number(datos.rates?.USD);
    if (!Number.isFinite(tasa)) throw new Error('La API de cambio no devolvió una tasa');
    return { productoId: producto.id, nombre: producto.nombre, precioCop: producto.precio, precioUsd: Number((producto.precio * tasa).toFixed(2)), tasa, fuente: 'Frankfurter' };
  } catch {
    const tasa = Number(process.env.COP_USD_RATE);
    if (!Number.isFinite(tasa) || tasa <= 0) throw conflicto('Precio en dólares temporalmente no disponible');
    return { productoId: producto.id, nombre: producto.nombre, precioCop: producto.precio, precioUsd: Number((producto.precio * tasa).toFixed(2)), tasa, fuente: 'respaldo' };
  } finally { clearTimeout(timeout); }
}

export async function crear({ nombre, precio, stock = 0 }) {
  const duplicado = await prisma.producto.findUnique({ where: { nombre } });
  if (duplicado) throw conflicto(`Ya existe un producto llamado "${nombre}"`);
  try {
    const producto = await prisma.producto.create({ data: { nombre, precio, stock } });
    await cacheDel('productos:*');
    return producto;
  } catch (error) {
    if (error.code === 'P2002') throw conflicto(`Ya existe un producto llamado "${nombre}"`);
    throw error;
  }
}

export async function actualizar(id, cambios) {
  await buscarPorId(id); // lanza 404 si no existe
  try {
    const producto = await prisma.producto.update({
      where: { id },
      data: {
        nombre: cambios.nombre,
        precio: cambios.precio,
        stock: cambios.stock,
        disponible: cambios.disponible,
        descripcion: cambios.descripcion,
        categoria: cambios.categoria,
      },
    });
    await cacheDel('productos:*');
    return producto;
  } catch (error) {
    if (error.code === 'P2002') throw conflicto('Ya existe un producto con ese nombre');
    throw error;
  }
}

export async function ajustarStock(id, delta) {
  const { count } = await prisma.producto.updateMany({
    where: { id, stock: { gte: -delta } },
    data: { stock: { increment: delta } },
  });
  if (count === 0) {
    const producto = await buscarPorId(id);
    throw conflicto(`Stock insuficiente: hay ${producto.stock} y se piden ${-delta}`);
  }
  await cacheDel('productos:*');
  return buscarPorId(id);
}

export async function eliminar(id) {
  await buscarPorId(id);
  await prisma.producto.delete({ where: { id } });
  await cacheDel('productos:*');
}

export async function cambiarImagen(id, imagenUrl) {
  await buscarPorId(id); // 404 si no existe
  const producto = await prisma.producto.update({ where: { id }, data: { imagenUrl } });
  await cacheDel('productos:*');
  return producto;
}
