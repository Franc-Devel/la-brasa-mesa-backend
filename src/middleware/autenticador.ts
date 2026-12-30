import type { NextFunction, Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import jwt, { type JwtPayload } from "jsonwebtoken";
import {
  COOKIE_TOKEN_NOMBRE,
  ESTADOS_USUARIO,
  ROLES,
} from "../constants/index.js";
import Usuario from "../models/usuario.js";

interface TokenPayload extends JwtPayload {
  id: string;
}

export const autenticador = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<Response | void> => {
  try {
    const token = req.cookies?.[COOKIE_TOKEN_NOMBRE] as string | undefined;
    if (!token) {
      return res
        .status(StatusCodes.UNAUTHORIZED)
        .json({ mensaje: "Acceso no autorizado: falta el token" });
    }
    const secret = process.env.JWT_SECRET;
    if (!secret) {
      return res
        .status(StatusCodes.INTERNAL_SERVER_ERROR)
        .json({ mensaje: "JWT_SECRET no configurado en el servidor" });
    }
    const decoded = jwt.verify(token, secret) as TokenPayload;
    const usuario = await Usuario.findById(decoded.id).select("rol estado");
    if (!usuario) {
      return res
        .status(StatusCodes.UNAUTHORIZED)
        .json({ mensaje: "Sesión inválida" });
    }
    if (usuario.estado !== ESTADOS_USUARIO.ACTIVO) {
      return res
        .status(StatusCodes.FORBIDDEN)
        .json({ mensaje: "Tu cuenta se encuentra inactiva" });
    }
    req.user = { id: decoded.id, rol: usuario.rol };
    next();
  } catch {
    return res
      .status(StatusCodes.UNAUTHORIZED)
      .json({ mensaje: "Token inválido o expirado" });
  }
};

export const esAdmin = (
  req: Request,
  res: Response,
  next: NextFunction
): Response | void => {
  if (!req.user || req.user.rol !== ROLES.ADMIN) {
    return res
      .status(StatusCodes.FORBIDDEN)
      .json({ mensaje: "Acceso denegado: se requiere rol de administrador" });
  }
  next();
};

export const soloCliente = (
  req: Request,
  res: Response,
  next: NextFunction
): Response | void => {
  if (!req.user || req.user.rol === ROLES.ADMIN) {
    return res.status(StatusCodes.FORBIDDEN).json({
      mensaje: "Las cuentas de administrador no pueden realizar pedidos",
    });
  }
  next();
};
