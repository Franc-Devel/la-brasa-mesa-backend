import { body, param } from "express-validator";
import {
  ESTADOS_USUARIO_LISTA,
  REGEX_PASSWORD,
  ROLES_LISTA,
} from "../constants/index.js";
import resultadoValidacion from "./resultadoValidacion.js";
import {
  reglaEmail,
  reglaNombrePersona,
  reglasBaseRegistro,
} from "./validarAuth.js";

export const reglasAltaUsuarioAdmin = [
  ...reglasBaseRegistro,
  body("rol").optional().isIn([...ROLES_LISTA]).withMessage("Rol inválido"),
  body("estado")
    .optional()
    .isIn([...ESTADOS_USUARIO_LISTA])
    .withMessage("Estado inválido"),
  resultadoValidacion,
];

export const reglasEstadoUsuario = [
  body("estado")
    .notEmpty()
    .withMessage("El estado es obligatorio")
    .isIn([...ESTADOS_USUARIO_LISTA])
    .withMessage("El estado debe ser 'activo' o 'inactivo'"),
  resultadoValidacion,
];

export const reglasActualizarPerfil = [
  reglaNombrePersona("nombre", "nombre"),
  reglaNombrePersona("apellido", "apellido"),
  body("password")
    .optional({ values: "falsy" })
    .matches(REGEX_PASSWORD)
    .withMessage(
      "La nueva contraseña debe tener 8-18 caracteres, mayúscula, minúscula, número y símbolo"
    ),
  resultadoValidacion,
];

export const reglasContacto = [
  reglaNombrePersona("nombre", "nombre"),
  reglaNombrePersona("apellido", "apellido"),
  reglaEmail(),
  body("mensaje")
    .trim()
    .notEmpty()
    .withMessage("El mensaje es obligatorio")
    .isLength({ min: 10, max: 600 })
    .withMessage("El mensaje debe tener entre 10 y 600 caracteres"),
  resultadoValidacion,
];

export const validarUsuarioID = [
  param("id")
    .isMongoId()
    .withMessage("El id de usuario no tiene un formato válido de MongoDB"),
  resultadoValidacion,
];
