import { prisma } from '../src/db.js';
import bcrypt from 'bcrypt';

async function main() {
  const passwordAdmin = process.env.ADMIN_PASSWORD;
  const passwordCliente = process.env.CUSTOMER_PASSWORD;
  if (!passwordAdmin || !passwordCliente) {
    throw new Error('Configura ADMIN_PASSWORD y CUSTOMER_PASSWORD antes de ejecutar el seed');
  }
  const [hashAdmin, hashCliente] = await Promise.all([
    bcrypt.hash(passwordAdmin, 10),
    bcrypt.hash(passwordCliente, 10),
  ]);

  await prisma.usuario.upsert({
    where: { email: 'admin@campuseats.co' },
    update: { passwordHash: hashAdmin, rol: 'ADMIN' },
    create: {
      nombre: 'Admin Cafetería',
      email: 'admin@campuseats.co',
      passwordHash: hashAdmin,
      rol: 'ADMIN',
    },
  });

  await prisma.usuario.upsert({
    where: { email: 'ana@ucaldas.edu.co' },
    update: { passwordHash: hashCliente, rol: 'CLIENTE' },
    create: {
      nombre: 'Ana Estudiante',
      email: 'ana@ucaldas.edu.co',
      passwordHash: hashCliente,
      rol: 'CLIENTE',
    },
  });

  const productos = [
    { nombre: 'Almuerzo del día', precio: 12000, stock: 25, categoria: 'Almuerzos' },
    { nombre: 'Jugo natural', precio: 4000, stock: 50, categoria: 'Bebidas' },
    { nombre: 'Café campesino', precio: 2500, stock: 100, categoria: 'Bebidas' },
    { nombre: 'Empanada', precio: 2000, stock: 40, categoria: 'Snacks' },
    { nombre: 'Sandwich de pollo', precio: 9500, stock: 15, categoria: 'Almuerzos' },
  ];

  for (const producto of productos) {
    await prisma.producto.upsert({
      where: { nombre: producto.nombre },
      update: { precio: producto.precio, stock: producto.stock, categoria: producto.categoria },
      create: producto,
    });
  }

  console.log('Seed completado: 2 usuarios y 5 productos');
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
