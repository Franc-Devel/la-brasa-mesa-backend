import mongoose, { type Model } from "mongoose";
import { ROLES, type RolUsuario } from "../constants/index.js";
import { conectarDB } from "./db.js";
import { categoriasIniciales, menusIniciales } from "./datosIniciales.js";
import Categoria from "../models/categoria.js";
import Menu from "../models/menu.js";
import Usuario from "../models/usuario.js";

const insertarSinDuplicar = <T extends { nombre: string }>(
  modelo: Model<T>,
  datos: readonly T[]
) =>
  modelo.bulkWrite(
    datos.map((documento) => ({
      updateOne: {
        filter: { nombre: documento.nombre },
        update: { $setOnInsert: documento },
        upsert: true,
      },
    }))
  );

const crearUsuario = async (prefijo: string, rol: RolUsuario): Promise<void> => {
  const nombre = process.env[`${prefijo}_NAME`];
  const apellido = process.env[`${prefijo}_LASTNAME`] || "La Brasa";
  const email = process.env[`${prefijo}_EMAIL`];
  const password = process.env[`${prefijo}_PASSWORD`];
  if (!nombre || !email || !password) {
    console.info(`${prefijo}_* no definido: se omite el usuario ${rol}`);
    return;
  }
  if (await Usuario.exists({ email: email.toLowerCase() })) {
    console.info(`El usuario ${rol} ya existe`);
    return;
  }
  await Usuario.create({ nombre, apellido, email, password, rol, isVerified: true });
  console.info(`Usuario ${rol} creado`);
};

const ejecutarSeed = async (): Promise<void> => {
  try {
    await conectarDB();
    const categorias = await insertarSinDuplicar(Categoria, categoriasIniciales);
    const menus = await insertarSinDuplicar(Menu, menusIniciales);
    console.info(
      `Categorías nuevas: ${categorias.upsertedCount} · Menús nuevos: ${menus.upsertedCount}`
    );
    await crearUsuario("SEED_ADMIN", ROLES.ADMIN);
    await crearUsuario("SEED_CLIENT", ROLES.CLIENTE);
  } catch (error) {
    const mensaje = error instanceof Error ? error.message : String(error);
    console.error("Error en el seed:", mensaje);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

void ejecutarSeed();
