import bcrypt from "bcryptjs";
import type { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import {
  COOKIE_TOKEN_NOMBRE,
  ESTADOS_USUARIO,
  ROLES,
} from "../constants/index.js";
import Usuario from "../models/usuario.js";
import { cookieOptions, firmarToken } from "../utils/authCookies.js";
import { templateVerificacion } from "../utils/htmlTemplates.js";
import { enviarCorreo } from "../utils/mailer.js";

const generarCodigo = (): { codigo: string; expira: Date } => ({
  codigo: String(Math.floor(100000 + Math.random() * 900000)),
  expira: new Date(Date.now() + 15 * 60 * 1000),
});

export const registrarUsuario = async (
  req: Request,
  res: Response
): Promise<Response | void> => {
  try {
    const { nombre, apellido, email, password } = req.body as {
      nombre: string;
      apellido: string;
      email: string;
      password: string;
    };

    if (await Usuario.findOne({ email })) {
      return res
        .status(StatusCodes.CONFLICT)
        .json({ mensaje: "El email ya está registrado" });
    }

    const { codigo, expira } = generarCodigo();
    const usuario = await Usuario.create({
      nombre,
      apellido,
      email,
      password,
      rol: ROLES.CLIENTE,
      estado: ESTADOS_USUARIO.ACTIVO,
      verificationCode: codigo,
      verificationExpires: expira,
    });

    try {
      const resultadoCorreo = await enviarCorreo({
        to: usuario.email,
        subject: "¡Bienvenido a La Brasa & Mesa! Verificá tu cuenta",
        html: templateVerificacion({
          nombre: `${usuario.nombre} ${usuario.apellido}`,
          codigo,
        }),
      });
      if (resultadoCorreo.skipped) {
        console.info(`[Código verificación local] ${usuario.email} -> ${codigo}`);
      }
    } catch (errorCorreo) {
      await Usuario.findByIdAndDelete(usuario._id);
      console.error("Error al enviar correo de verificación:", errorCorreo);
      return res.status(StatusCodes.BAD_GATEWAY).json({
        mensaje:
          "No pudimos enviar el correo de verificación en este momento. Intentá nuevamente en unos minutos.",
      });
    }

    return res.status(StatusCodes.CREATED).json({
      mensaje:
        "Usuario registrado con éxito. Revisá tu email para verificar tu cuenta",
      usuario: {
        _id: usuario._id,
        nombre: usuario.nombre,
        apellido: usuario.apellido,
        email: usuario.email,
      },
    });
  } catch (error) {
    console.error("Error al registrar usuario:", error);
    return res
      .status(StatusCodes.INTERNAL_SERVER_ERROR)
      .json({ mensaje: "Error al registrar usuario" });
  }
};

export const verificarRegistro = async (
  req: Request,
  res: Response
): Promise<Response | void> => {
  try {
    const { email, codigo } = req.body as { email: string; codigo: string };
    const usuario = await Usuario.findOne({ email });
    if (!usuario) {
      return res
        .status(StatusCodes.NOT_FOUND)
        .json({ mensaje: "Usuario no encontrado" });
    }
    if (usuario.isVerified) {
      return res
        .status(StatusCodes.BAD_REQUEST)
        .json({ mensaje: "La cuenta ya fue verificada" });
    }
    if (!usuario.verificationExpires || new Date() > usuario.verificationExpires) {
      return res
        .status(StatusCodes.BAD_REQUEST)
        .json({ mensaje: "Código expirado, solicitá uno nuevo" });
    }
    if (usuario.verificationCode !== codigo) {
      return res
        .status(StatusCodes.BAD_REQUEST)
        .json({ mensaje: "Código incorrecto" });
    }

    await Usuario.findByIdAndUpdate(usuario._id, {
      $set: { isVerified: true },
      $unset: { verificationCode: 1, verificationExpires: 1 },
    });

    return res.status(StatusCodes.OK).json({
      mensaje: "Cuenta verificada con éxito, ya podés iniciar sesión",
    });
  } catch (error) {
    console.error("Error al verificar cuenta:", error);
    return res
      .status(StatusCodes.INTERNAL_SERVER_ERROR)
      .json({ mensaje: "Error al verificar la cuenta" });
  }
};

export const solicitarNuevoCodigo = async (
  req: Request,
  res: Response
): Promise<Response | void> => {
  try {
    const { email } = req.body as { email: string };
    const usuario = await Usuario.findOne({ email });
    if (!usuario) {
      return res
        .status(StatusCodes.NOT_FOUND)
        .json({ mensaje: "Usuario no encontrado" });
    }
    if (usuario.isVerified) {
      return res
        .status(StatusCodes.BAD_REQUEST)
        .json({ mensaje: "La cuenta ya fue verificada" });
    }

    const { codigo, expira } = generarCodigo();
    await Usuario.findByIdAndUpdate(usuario._id, {
      $set: { verificationCode: codigo, verificationExpires: expira },
    });

    try {
      const resultadoCorreo = await enviarCorreo({
        to: usuario.email,
        subject: "Nuevo código de verificación — La Brasa & Mesa",
        html: templateVerificacion({
          nombre: `${usuario.nombre} ${usuario.apellido}`,
          codigo,
          esReenvio: true,
        }),
      });
      if (resultadoCorreo.skipped) {
        console.info(`[Nuevo código local] ${usuario.email} -> ${codigo}`);
      }
    } catch (errorCorreo) {
      console.error("Error al reenviar correo de verificación:", errorCorreo);
      return res.status(StatusCodes.BAD_GATEWAY).json({
        mensaje:
          "No pudimos enviar el nuevo código por correo. Intentá nuevamente en unos minutos.",
      });
    }

    return res
      .status(StatusCodes.OK)
      .json({ mensaje: "Nuevo código enviado. Revisá tu email" });
  } catch (error) {
    console.error("Error al reenviar código:", error);
    return res
      .status(StatusCodes.INTERNAL_SERVER_ERROR)
      .json({ mensaje: "Error al reenviar código" });
  }
};

export const login = async (
  req: Request,
  res: Response
): Promise<Response | void> => {
  try {
    const { email, password } = req.body as { email: string; password: string };
    const usuario = await Usuario.findOne({ email });
    if (!usuario || !(await bcrypt.compare(password, usuario.password))) {
      return res
        .status(StatusCodes.UNAUTHORIZED)
        .json({ mensaje: "Credenciales inválidas" });
    }
    if (usuario.estado !== ESTADOS_USUARIO.ACTIVO) {
      return res.status(StatusCodes.FORBIDDEN).json({
        mensaje: "Tu cuenta se encuentra inactiva. Contactá al administrador",
      });
    }
    if (!usuario.isVerified) {
      return res
        .status(StatusCodes.FORBIDDEN)
        .json({ mensaje: "La cuenta aún no fue verificada" });
    }

    res.cookie(COOKIE_TOKEN_NOMBRE, firmarToken(usuario), cookieOptions());
    return res.status(StatusCodes.OK).json({
      mensaje: "Login exitoso",
      usuario: {
        _id: usuario._id,
        nombre: usuario.nombre,
        apellido: usuario.apellido,
        email: usuario.email,
        rol: usuario.rol,
        estado: usuario.estado,
        cantidadPedidos: usuario.cantidadPedidos,
      },
    });
  } catch (error) {
    console.error("Error al iniciar sesión:", error);
    return res
      .status(StatusCodes.INTERNAL_SERVER_ERROR)
      .json({ mensaje: "Error al iniciar sesión" });
  }
};

export const logout = (_req: Request, res: Response): Response => {
  const { maxAge: _maxAge, ...clearOpts } = cookieOptions();
  res.clearCookie(COOKIE_TOKEN_NOMBRE, clearOpts);
  return res.status(StatusCodes.OK).json({ mensaje: "Sesión cerrada con éxito" });
};
