import Categoria from "../models/categoria.js";

export const listarCategorias = async (req, res) => {
  try {
    const query = req.query.todas === "true" ? {} : { estado: "activa" };
    const categorias = await Categoria.find(query).sort({ nombre: 1 });
    res.status(200).json(categorias);
  } catch (error) {
    console.error("Error al listar categorías:", error);
    res.status(500).json({ mensaje: "Error al listar categorías" });
  }
};

export const crearCategoria = async (req, res) => {
  try {
    const categoria = await Categoria.create({ nombre: req.body.nombre.trim(), estado: "activa" });
    res.status(201).json({ mensaje: "Categoría creada correctamente", categoria });
  } catch (error) {
    console.error("Error al crear categoría:", error);
    res.status(500).json({ mensaje: "Error al crear la categoría" });
  }
};

export const cambiarEstadoCategoria = async (req, res) => {
  try {
    const categoria = await Categoria.findByIdAndUpdate(
      req.params.id,
      { estado: req.body.estado },
      { new: true, runValidators: true }
    );
    if (!categoria) return res.status(404).json({ mensaje: "Categoría no encontrada" });
    res.status(200).json({
      mensaje: `Categoría "${categoria.nombre}" actualizada a ${categoria.estado}`,
      categoria,
    });
  } catch (error) {
    console.error("Error al actualizar categoría:", error);
    res.status(500).json({ mensaje: "Error al actualizar la categoría" });
  }
};
