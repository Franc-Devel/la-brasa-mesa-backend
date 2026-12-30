import type { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import { ESTADOS_CATEGORIA, type EstadoCategoria } from "../constants/index.js";
import Categoria from "../models/categoria.js";
import Menu from "../models/menu.js";

export const listarCategorias = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const filtro =
      req.query.todas === "true" ? {} : { estado: ESTADOS_CATEGORIA.ACTIVA };
    const categorias = await Categoria.find(filtro).sort({ nombre: 1 });
    return res.status(StatusCodes.OK).json(categorias);
  } catch (error) {
    console.error("Error al listar categorías:", error);
    return res
      .status(StatusCodes.INTERNAL_SERVER_ERROR)
      .json({ mensaje: "Error al listar categorías" });
  }
};

export const crearCategoria = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const { nombre } = req.body as { nombre: string };
    const categoria = await Categoria.create({
      nombre: nombre.trim(),
      estado: ESTADOS_CATEGORIA.ACTIVA,
    });
    return res
      .status(StatusCodes.CREATED)
      .json({ mensaje: "Categoría creada correctamente", categoria });
  } catch (error) {
    console.error("Error al crear categoría:", error);
    return res
      .status(StatusCodes.INTERNAL_SERVER_ERROR)
      .json({ mensaje: "Error al crear la categoría" });
  }
};

export const actualizarCategoria = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const categoriaActual = await Categoria.findById(req.params.id);
    if (!categoriaActual) {
      return res
        .status(StatusCodes.NOT_FOUND)
        .json({ mensaje: "Categoría no encontrada" });
    }

    const { nombre, estado } = req.body as {
      nombre?: string;
      estado?: EstadoCategoria;
    };

    const nombreAnterior = categoriaActual.nombre;
    if (nombre !== undefined) {
      categoriaActual.nombre = nombre.trim();
    }
    if (estado !== undefined) {
      categoriaActual.estado = estado;
    }

    await categoriaActual.save();

    if (nombre !== undefined && categoriaActual.nombre !== nombreAnterior) {
      await Menu.updateMany(
        { categoria: nombreAnterior },
        { $set: { categoria: categoriaActual.nombre } }
      );
    }

    return res.status(StatusCodes.OK).json({
      mensaje: `Categoría "${categoriaActual.nombre}" actualizada correctamente`,
      categoria: categoriaActual,
    });
  } catch (error) {
    console.error("Error al actualizar categoría:", error);
    return res
      .status(StatusCodes.INTERNAL_SERVER_ERROR)
      .json({ mensaje: "Error al actualizar la categoría" });
  }
};

export const borrarCategoria = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const categoria = await Categoria.findById(req.params.id);
    if (!categoria) {
      return res
        .status(StatusCodes.NOT_FOUND)
        .json({ mensaje: "Categoría no encontrada" });
    }

    const platosAsociados = await Menu.countDocuments({
      categoria: categoria.nombre,
    });
    if (platosAsociados > 0) {
      return res.status(StatusCodes.CONFLICT).json({
        mensaje: `No se puede eliminar "${categoria.nombre}" porque tiene ${platosAsociados} plato(s) asociado(s). Reasigná o eliminá esos platos primero, o desactivá la categoría.`,
      });
    }

    await Categoria.findByIdAndDelete(req.params.id);
    return res.status(StatusCodes.OK).json({
      mensaje: `Categoría "${categoria.nombre}" eliminada correctamente`,
    });
  } catch (error) {
    console.error("Error al eliminar categoría:", error);
    return res
      .status(StatusCodes.INTERNAL_SERVER_ERROR)
      .json({ mensaje: "Error al eliminar la categoría" });
  }
};
