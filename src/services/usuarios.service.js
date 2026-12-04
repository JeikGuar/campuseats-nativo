import { prisma } from '../db.js';
import { noEncontrado } from '../errores.js';

const camposPublicos = { id: true, nombre: true, email: true, rol: true, creadoEn: true };

export function listar() {
  return prisma.usuario.findMany({ select: camposPublicos, orderBy: { id: 'asc' } });
}

export async function buscarPorId(id) {
  const usuario = await prisma.usuario.findUnique({ where: { id }, select: camposPublicos });
  if (!usuario) throw noEncontrado('Usuario no encontrado');
  return usuario;
}

