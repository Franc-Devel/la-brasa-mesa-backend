import type { NextFunction, Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import multer from "multer";
import { MAX_BYTES_IMAGEN, TIPOS_IMAGEN_PERMITIDOS } from "../constants/index.js";

const ERRORES_MULTER: Record<string, string> = {
  LIMIT_FILE_SIZE: "La imagen supera el tamaño máximo permitido (2MB)",
  LIMIT_UNEXPECTED_FILE: 'El campo de la imagen debe llamarse "imagen"',
};

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_BYTES_IMAGEN, files: 1 },
  fileFilter: (_req, archivo, callback) => {
    const tipoValido = (TIPOS_IMAGEN_PERMITIDOS as readonly string[]).includes(
      archivo.mimetype
    );
    if (tipoValido) {
      callback(null, true);
      return;
    }
    callback(new Error("Formato no permitido. Solo se aceptan JPG, PNG o WEBP"));
  },
});

export const subirImagen = upload.single("imagen");

export const manejarErroresMulter = (
  error: unknown,
  _req: Request,
  res: Response,
  next: NextFunction
): Response | void => {
  if (!error) return next();
  const mensaje =
    error instanceof multer.MulterError
      ? ERRORES_MULTER[error.code] || error.message
      : error instanceof Error
        ? error.message
        : "Error al procesar la imagen";
  return res.status(StatusCodes.BAD_REQUEST).json({ mensaje });
};
