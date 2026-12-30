import { body, param } from "express-validator";
import { ESTADOS_CATEGORIA_LISTA } from "../constants/index.js";
import Categoria from "../models/categoria.js";
import { escaparRegex } from "../utils/htmlTemplates.js";
import resultadoValidacion from "./resultadoValidacion.js";

const validarNombreUnicoCategoria = async (
  valor: string,
  categoriaId?: string
): Promise<boolean> => {
  const existente = await Categoria.findOne({
    nombre: { $regex: `^${escaparRegex(valor)}$`, $options: "i" },
  });
  if (existente && existente._id.toString() !== categoriaId) {
    throw new Error("La categoría ya existe");
  }
  return true;
};

export const reglasCategoria = [
  body("nombre")
    .trim()
    .notEmpty()
    .withMessage("El nombre de la categoría es obligatorio")
    .isLength({ min: 2, max: 60 })
    .withMessage("Debe tener entre 2 y 60 caracteres")
    .custom((valor: string, { req }) =>
      validarNombreUnicoCategoria(valor, req.params?.id)
    ),
  resultadoValidacion,
];

export const reglasActualizarCategoria = [
  body()
    .custom((cuerpo: { nombre?: unknown; estado?: unknown }) => {
      if (cuerpo?.nombre === undefined && cuerpo?.estado === undefined) {
        throw new Error("Debes enviar al menos 'nombre' o 'estado' para actualizar");
      }
      return true;
    }),
  body("nombre")
    .optional()
    .trim()
    .notEmpty()
    .withMessage("El nombre de la categoría no puede quedar vacío")
    .isLength({ min: 2, max: 60 })
    .withMessage("Debe tener entre 2 y 60 caracteres")
    .custom((valor: string, { req }) =>
      validarNombreUnicoCategoria(valor, req.params?.id)
    ),
  body("estado")
    .optional()
    .isIn([...ESTADOS_CATEGORIA_LISTA])
    .withMessage("El estado debe ser 'activa' o 'inactiva'"),
  resultadoValidacion,
];

export const validarCategoriaID = [
  param("id")
    .isMongoId()
    .withMessage("El id de categoría no tiene un formato válido"),
  resultadoValidacion,
];
