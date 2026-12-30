import { body, param } from "express-validator";
import { ESTADOS_PEDIDO_LISTA } from "../constants/index.js";
import resultadoValidacion from "./resultadoValidacion.js";

export const reglasCrearPedido = [
  body("menus")
    .isArray({ min: 1 })
    .withMessage("Debes seleccionar al menos un menú para realizar el pedido"),
  body("menus.*.menuId")
    .notEmpty()
    .withMessage("Falta el identificador del menú")
    .isMongoId()
    .withMessage("Uno de los menús seleccionados tiene un ID inválido"),
  body("menus.*.cantidad")
    .isInt({ min: 1, max: 50 })
    .withMessage("La cantidad de cada menú debe ser un entero entre 1 y 50"),
  body("mesa")
    .optional({ values: "null" })
    .isInt({ min: 1, max: 50 })
    .withMessage("El número de mesa debe estar entre 1 y 50"),
  body("notas")
    .optional({ values: "falsy" })
    .trim()
    .isLength({ max: 300 })
    .withMessage("Las notas no pueden superar los 300 caracteres"),
  resultadoValidacion,
];

export const reglasEstadoPedido = [
  body("estado")
    .notEmpty()
    .withMessage("El estado es obligatorio")
    .isIn([...ESTADOS_PEDIDO_LISTA])
    .withMessage("El estado debe ser 'pendiente', 'realizado' o 'cancelado'"),
  resultadoValidacion,
];

export const validarPedidoID = [
  param("id")
    .isMongoId()
    .withMessage("El id del pedido no tiene un formato válido de MongoDB"),
  resultadoValidacion,
];
