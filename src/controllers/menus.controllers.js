import Menu from "../models/menu.js";
import Categoria from "../models/categoria.js";
import { categoriasIniciales, menusIniciales } from "../database/datosIniciales.js";
import { subirImagenACloudinary } from "../utils/subirImagen.js";
import { construirFiltroMenus, construirOrdenMenus, IMAGEN_POR_DEFECTO, normalizarLista } from "../utils/menuHelpers.js";

const insertarSinDuplicar = (Modelo, docs) =>
  Modelo.bulkWrite(docs.map((doc) => ({ updateOne: { filter: { nombre: doc.nombre }, update: { $setOnInsert: doc }, upsert: true } })));

export const listarMenus = async (req, res) => {
  try {
    const { pagina = 1, limite = 9, orden = "destacados" } = req.query;
    const pageNum = Math.max(1, parseInt(pagina, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(limite, 10) || 9));
    const query = construirFiltroMenus(req.query);
    const sortObj = construirOrdenMenus(orden);
    const [menus, cantidadMenus] = await Promise.all([
      Menu.find(query).sort(sortObj).skip((pageNum - 1) * limit).limit(limit),
      Menu.countDocuments(query),
    ]);
    res.status(200).json({
      menus,
      cantidadMenus,
      paginaActual: pageNum,
      totalPaginas: Math.max(1, Math.ceil(cantidadMenus / limit)),
    });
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
    const imagen = req.file
      ? (await subirImagenACloudinary(req.file.buffer)).secure_url
      : req.body.imagen || IMAGEN_POR_DEFECTO;
    const menu = await Menu.create({
      nombre: req.body.nombre,
      categoria: req.body.categoria,
      precio: Number(req.body.precio),
      detalle: req.body.detalle,
      estado: req.body.estado || "disponible",
      imagen,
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
    if (req.file) datos.imagen = (await subirImagenACloudinary(req.file.buffer)).secure_url;
    else if (req.body.imagen) datos.imagen = req.body.imagen;
    const menu = await Menu.findByIdAndUpdate(req.params.id, datos, { new: true, runValidators: true });
    res.status(200).json({ mensaje: "Menú actualizado correctamente", menu });
  } catch (error) {
    console.error("Error al editar menú:", error);
    res.status(500).json({ mensaje: "Error al editar el menú" });
  }
};

export const cambiarEstadoMenu = async (req, res) => {
  try {
    const menu = await Menu.findByIdAndUpdate(
      req.params.id,
      { estado: req.body.estado },
      { new: true, runValidators: true }
    );
    if (!menu) return res.status(404).json({ mensaje: "Menú no encontrado" });
    const texto = menu.estado === "disponible" ? "disponible" : "no disponible";
    res.status(200).json({ mensaje: `"${menu.nombre}" marcado como ${texto}`, menu });
  } catch (error) {
    console.error("Error al cambiar estado del menú:", error);
    res.status(500).json({ mensaje: "Error al actualizar disponibilidad" });
  }
};

export const borrarMenu = async (req, res) => {
  try {
    const borrado = await Menu.findByIdAndDelete(req.params.id);
    if (!borrado) return res.status(404).json({ mensaje: "No se encontró el menú para eliminar" });
    res.status(200).json({ mensaje: "El menú fue eliminado correctamente" });
  } catch (error) {
    console.error("Error al borrar menú:", error);
    res.status(500).json({ mensaje: "Error al eliminar el menú" });
  }
};

export const restaurarCarta = async (_req, res) => {
  try {
    await insertarSinDuplicar(Categoria, categoriasIniciales);
    const { upsertedCount: insertados } = await insertarSinDuplicar(Menu, menusIniciales);
    res.status(200).json({
      mensaje: insertados > 0
        ? `Carta restaurada: se agregaron ${insertados} menús de fábrica.`
        : "Todos los menús iniciales ya se encuentran cargados.",
      insertados,
    });
  } catch (error) {
    console.error("Error al restaurar carta:", error);
    res.status(500).json({ mensaje: "Error al restaurar la carta inicial" });
  }
};
