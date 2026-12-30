import { body } from "express-validator";
import { REGEX_NOMBRE_PERSONA, REGEX_PASSWORD } from "../constants/index.js";
import resultadoValidacion from "./resultadoValidacion.js";

export { REGEX_NOMBRE_PERSONA, REGEX_PASSWORD };

export const reglaEmail = () =>
  body("email")
    .trim()
    .notEmpty()
    .withMessage("El correo electrónico es obligatorio")
    .isEmail()
    .withMessage("Formato de correo electrónico inválido")
    .normalizeEmail({
      gmail_remove_dots: false,
      gmail_remove_subaddress: false,
    });

export const reglaNombrePersona = (campo: "nombre" | "apellido", etiqueta: string) =>
  body(campo)
    .trim()
    .notEmpty()
    .withMessage(`El ${etiqueta} es obligatorio`)
    .isLength({ min: 2, max: 60 })
    .withMessage(`El ${etiqueta} debe tener entre 2 y 60 caracteres`)
    .matches(REGEX_NOMBRE_PERSONA)
    .withMessage(
      `El ${etiqueta} solo puede contener letras, espacios, apóstrofes o guiones`
    );

export const reglasBaseRegistro = [
  reglaNombrePersona("nombre", "nombre"),
  reglaNombrePersona("apellido", "apellido"),
  reglaEmail(),
  body("password")
    .notEmpty()
    .withMessage("La contraseña es obligatoria")
    .matches(REGEX_PASSWORD)
    .withMessage(
      "La contraseña debe tener 8-18 caracteres, mayúscula, minúscula, número y símbolo"
    ),
];

export const reglasRegistro = [...reglasBaseRegistro, resultadoValidacion];

export const reglasLogin = [
  reglaEmail(),
  body("password")
    .notEmpty()
    .withMessage("La contraseña es obligatoria")
    .isLength({ min: 8, max: 18 })
    .withMessage("La contraseña debe tener entre 8 y 18 caracteres"),
  resultadoValidacion,
];

export const reglasVerificar = [
  reglaEmail(),
  body("codigo")
    .trim()
    .notEmpty()
    .withMessage("El código es obligatorio")
    .isLength({ min: 6, max: 6 })
    .withMessage("El código debe tener 6 dígitos")
    .isNumeric()
    .withMessage("El código debe ser numérico"),
  resultadoValidacion,
];

export const reglasReenviar = [reglaEmail(), resultadoValidacion];
