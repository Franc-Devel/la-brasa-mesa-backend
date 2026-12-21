import { body, param } from "express-validator";
import Categoria from "../models/categoria.js";
import resultadoValidacion from "./resultadoValidacion.js";

const escaparRegex = (txt) => txt.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const reglasCategoria = [
  body("nombre")
    .trim()
    .notEmpty().withMessage("El nombre de la categoría es obligatorio")
    .isLength({ min: 2, max: 60 }).withMessage("Debe tener entre 2 y 60 caracteres")
    .custom(async (valor, { req }) => {
      const existe = await Categoria.findOne({ nombre: { $regex: `^${escaparRegex(valor)}$`, $options: "i" } });
      if (existe && existe._id.toString() !== req.params?.id) throw new Error("La categoría ya existe");
      return true;
    }),
  resultadoValidacion,
];

export const reglasEstadoCategoria = [
  body("estado")
    .notEmpty().withMessage("El estado es obligatorio")
    .isIn(["activa", "inactiva"]).withMessage("El estado debe ser 'activa' o 'inactiva'"),
  resultadoValidacion,
];

export const validarCategoriaID = [
  param("id").isMongoId().withMessage("El id de categoría no tiene un formato válido"),
  resultadoValidacion,
];
