import type { CookieOptions } from "express";
import jwt from "jsonwebtoken";
import { ENTORNOS, type RolUsuario } from "../constants/index.js";

interface UsuarioTokenPayload {
  _id: unknown;
  rol: RolUsuario;
}

export const cookieOptions = (): CookieOptions => {
  const esProduccion = process.env.NODE_ENV === ENTORNOS.PRODUCCION;
  return {
    httpOnly: true,
    secure: esProduccion,
    sameSite: esProduccion ? "none" : "strict",
    maxAge: 3600000,
  };
};

export const firmarToken = (usuario: UsuarioTokenPayload): string => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("Falta definir JWT_SECRET en el archivo .env");
  }
  return jwt.sign({ id: String(usuario._id), rol: usuario.rol }, secret, {
    expiresIn: "1h",
  });
};
