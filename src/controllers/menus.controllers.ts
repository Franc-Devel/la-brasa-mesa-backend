import type { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import type { Model } from "mongoose";
import {
  ESTADOS_MENU,
  type EstadoMenu,
  type EtiquetaMenu,
} from "../constants/index.js";
import { categoriasIniciales, menusIniciales } from "../database/datosIniciales.js";
import Categoria from "../models/categoria.js";
import Menu from "../models/menu.js";
import {
  construirFiltroMenus,
  construirOrdenMenus,
  IMAGEN_POR_DEFECTO,
  normalizarLista,
  type ParametrosFiltroMenus,
} from "../utils/menuHelpers.js";
import { subirImagenACloudinary } from "../utils/subirImagen.js";

const insertarSinDuplicar = <T extends { nombre: string }>(
  modelo: Model<T>,
  documentos: readonly T[]
) =>
  modelo.bulkWrite(
    documentos.map((documento) => ({
      updateOne: {
        filter: { nombre: documento.nombre },
        update: { $setOnInsert: documento },
        upsert: true,
      },
    }))
  );

export const listarMenus = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const queryParams = req.query as ParametrosFiltroMenus & {
      pagina?: string;
      limite?: string;
      orden?: string;
    };
    const { pagina = "1", limite = "9", orden = "destacados" } = queryParams;
    const numeroPagina = Math.max(1, parseInt(pagina, 10) || 1);
    const limitePagina = Math.min(100, Math.max(1, parseInt(limite, 10) || 9));
    const filtro = construirFiltroMenus(queryParams);
    const criterioOrden = construirOrdenMenus(orden);

    const [menus, cantidadMenus] = await Promise.all([
      Menu.find(filtro)
        .sort(criterioOrden)
        .skip((numeroPagina - 1) * limitePagina)
        .limit(limitePagina),
      Menu.countDocuments(filtro),
    ]);

    return res.status(StatusCodes.OK).json({
      menus,
      cantidadMenus,
      paginaActual: numeroPagina,
      totalPaginas: Math.max(1, Math.ceil(cantidadMenus / limitePagina)),
    });
  } catch (error) {
    console.error("Error al listar menús:", error);
    return res
      .status(StatusCodes.INTERNAL_SERVER_ERROR)
      .json({ mensaje: "Error al listar los menús" });
  }
};

export const obtenerMenuPorId = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const menu = await Menu.findById(req.params.id);
    if (!menu) {
      return res
        .status(StatusCodes.NOT_FOUND)
        .json({ mensaje: "Menú no encontrado" });
    }
    return res.status(StatusCodes.OK).json(menu);
  } catch (error) {
    console.error("Error al buscar menú:", error);
    return res
      .status(StatusCodes.INTERNAL_SERVER_ERROR)
      .json({ mensaje: "Error al buscar el menú" });
  }
};

export const crearMenu = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const body = req.body as {
      nombre: string;
      categoria: string;
      precio: string | number;
      detalle: string;
      estado?: EstadoMenu;
      imagen?: string;
      ingredientes?: unknown;
      etiquetas?: unknown;
    };

    const imagen = req.file
      ? (await subirImagenACloudinary(req.file.buffer)).secure_url
      : body.imagen || IMAGEN_POR_DEFECTO;

    const menu = await Menu.create({
      nombre: body.nombre,
      categoria: body.categoria,
      precio: Number(body.precio),
      detalle: body.detalle,
      estado: body.estado || ESTADOS_MENU.DISPONIBLE,
      imagen,
      ingredientes: normalizarLista(body.ingredientes),
      etiquetas: normalizarLista(body.etiquetas) as EtiquetaMenu[],
    });

    return res
      .status(StatusCodes.CREATED)
      .json({ mensaje: "Menú creado correctamente", menu });
  } catch (error) {
    console.error("Error al crear menú:", error);
    return res
      .status(StatusCodes.INTERNAL_SERVER_ERROR)
      .json({ mensaje: "Error al intentar crear el menú" });
  }
};

export const editarMenu = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const existente = await Menu.findById(req.params.id);
    if (!existente) {
      return res
        .status(StatusCodes.NOT_FOUND)
        .json({ mensaje: "Menú no encontrado" });
    }

    const body = req.body as {
      nombre: string;
      categoria: string;
      precio: string | number;
      detalle: string;
      estado?: EstadoMenu;
      imagen?: string;
      ingredientes?: unknown;
      etiquetas?: unknown;
    };

    const datosActualizados: Record<string, unknown> = {
      nombre: body.nombre,
      categoria: body.categoria,
      precio: Number(body.precio),
      detalle: body.detalle,
      estado: body.estado || existente.estado,
      ingredientes:
        body.ingredientes !== undefined
          ? normalizarLista(body.ingredientes)
          : existente.ingredientes,
      etiquetas:
        body.etiquetas !== undefined
          ? (normalizarLista(body.etiquetas) as EtiquetaMenu[])
          : existente.etiquetas,
    };

    if (req.file) {
      datosActualizados.imagen = (
        await subirImagenACloudinary(req.file.buffer)
      ).secure_url;
    } else if (body.imagen) {
      datosActualizados.imagen = body.imagen;
    }

    const menu = await Menu.findByIdAndUpdate(req.params.id, datosActualizados, {
      new: true,
      runValidators: true,
    });
    return res
      .status(StatusCodes.OK)
      .json({ mensaje: "Menú actualizado correctamente", menu });
  } catch (error) {
    console.error("Error al editar menú:", error);
    return res
      .status(StatusCodes.INTERNAL_SERVER_ERROR)
      .json({ mensaje: "Error al editar el menú" });
  }
};

export const cambiarEstadoMenu = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const { estado } = req.body as { estado: EstadoMenu };
    const menu = await Menu.findByIdAndUpdate(
      req.params.id,
      { estado },
      { new: true, runValidators: true }
    );
    if (!menu) {
      return res
        .status(StatusCodes.NOT_FOUND)
        .json({ mensaje: "Menú no encontrado" });
    }
    const texto =
      menu.estado === ESTADOS_MENU.DISPONIBLE ? "disponible" : "no disponible";
    return res
      .status(StatusCodes.OK)
      .json({ mensaje: `"${menu.nombre}" marcado como ${texto}`, menu });
  } catch (error) {
    console.error("Error al cambiar estado del menú:", error);
    return res
      .status(StatusCodes.INTERNAL_SERVER_ERROR)
      .json({ mensaje: "Error al actualizar disponibilidad" });
  }
};

export const borrarMenu = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const borrado = await Menu.findByIdAndDelete(req.params.id);
    if (!borrado) {
      return res
        .status(StatusCodes.NOT_FOUND)
        .json({ mensaje: "No se encontró el menú para eliminar" });
    }
    return res
      .status(StatusCodes.OK)
      .json({ mensaje: "El menú fue eliminado correctamente" });
  } catch (error) {
    console.error("Error al borrar menú:", error);
    return res
      .status(StatusCodes.INTERNAL_SERVER_ERROR)
      .json({ mensaje: "Error al eliminar el menú" });
  }
};

export const restaurarCarta = async (
  _req: Request,
  res: Response
): Promise<Response> => {
  try {
    await insertarSinDuplicar(Categoria, categoriasIniciales);
    const { upsertedCount: insertados } = await insertarSinDuplicar(
      Menu,
      menusIniciales
    );
    return res.status(StatusCodes.OK).json({
      mensaje:
        insertados > 0
          ? `Carta restaurada: se agregaron ${insertados} menús de fábrica.`
          : "Todos los menús iniciales ya se encuentran cargados.",
      insertados,
    });
  } catch (error) {
    console.error("Error al restaurar carta:", error);
    return res
      .status(StatusCodes.INTERNAL_SERVER_ERROR)
      .json({ mensaje: "Error al restaurar la carta inicial" });
  }
};
