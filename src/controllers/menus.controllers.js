import Menu from "../models/menu.js";
import { IMAGEN_POR_DEFECTO, normalizarLista } from "../utils/menuHelpers.js";

export const listarMenus = async (_req, res) => {
  try {
    const menus = await Menu.find().sort({ createdAt: -1 });
    res.status(200).json({ menus, cantidadMenus: menus.length });
  } catch (error) {
    console.error("Error al listar menús:", error);
    res.status(500).json({ mensaje: "Error al listar los menús" });
  }
};

export const obtenerMenuPorId = async (req, res) => {
  try {
    const menu = await Menu.findById(req.params.id);
    if (!menu) return res.status(404).json({ mensaje: "Menú no encontrado" });
    res.status(200).json(menu);
  } catch (error) {
    console.error("Error al buscar menú:", error);
    res.status(500).json({ mensaje: "Error al buscar el menú" });
  }
};

export const crearMenu = async (req, res) => {
  try {
    const menu = await Menu.create({
      nombre: req.body.nombre,
      categoria: req.body.categoria,
      precio: Number(req.body.precio),
      detalle: req.body.detalle,
      estado: req.body.estado || "disponible",
      imagen: req.body.imagen || IMAGEN_POR_DEFECTO,
      ingredientes: normalizarLista(req.body.ingredientes),
      etiquetas: normalizarLista(req.body.etiquetas),
    });
    res.status(201).json({ mensaje: "Menú creado correctamente", menu });
  } catch (error) {
    console.error("Error al crear menú:", error);
    res.status(500).json({ mensaje: "Error al intentar crear el menú" });
  }
};

export const editarMenu = async (req, res) => {
  try {
    const existente = await Menu.findById(req.params.id);
    if (!existente) return res.status(404).json({ mensaje: "Menú no encontrado" });
    const datos = {
      nombre: req.body.nombre,
      categoria: req.body.categoria,
      precio: Number(req.body.precio),
      detalle: req.body.detalle,
      estado: req.body.estado || existente.estado,
      ingredientes: req.body.ingredientes !== undefined ? normalizarLista(req.body.ingredientes) : existente.ingredientes,
      etiquetas: req.body.etiquetas !== undefined ? normalizarLista(req.body.etiquetas) : existente.etiquetas,
    };
    if (req.body.imagen) datos.imagen = req.body.imagen;
    const menu = await Menu.findByIdAndUpdate(req.params.id, datos, { new: true, runValidators: true });
    res.status(200).json({ mensaje: "Menú actualizado correctamente", menu });
  } catch (error) {
    console.error("Error al editar menú:", error);
    res.status(500).json({ mensaje: "Error al editar el menú" });
  }
};
