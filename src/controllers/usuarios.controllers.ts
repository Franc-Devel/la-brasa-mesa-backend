import type { Request, Response } from "express";
import { StatusCodes } from "http-status-codes";
import jwt, { type JwtPayload } from "jsonwebtoken";
import {
  COOKIE_TOKEN_NOMBRE,
  ESTADOS_USUARIO,
  REGEX_OBJECT_ID,
  ROLES,
  type EstadoUsuario,
  type RolUsuario,
} from "../constants/index.js";
import Usuario, { type UsuarioDocument } from "../models/usuario.js";
import {
  escaparRegex,
  templateContactoCliente,
  templateContactoRestaurante,
} from "../utils/htmlTemplates.js";
import { enviarCorreo } from "../utils/mailer.js";

const CAMPOS_OCULTOS = "-password -verificationCode -verificationExpires";

interface TokenPayload extends JwtPayload {
  id: string;
}

const resumirUsuario = (usuario: UsuarioDocument) => ({
  _id: usuario._id,
  nombre: usuario.nombre,
  apellido: usuario.apellido,
  email: usuario.email,
  rol: usuario.rol,
  estado: usuario.estado,
  isVerified: usuario.isVerified,
  cantidadPedidos: usuario.cantidadPedidos,
});

const resolverObjetivo = async (
  req: Request,
  res: Response,
  accion: string
): Promise<UsuarioDocument | null> => {
  if (req.user?.id === req.params.id) {
    res.status(StatusCodes.BAD_REQUEST).json({
      mensaje: `No podés ${accion} tu propia cuenta de administrador`,
    });
    return null;
  }
  const objetivo = await Usuario.findById(req.params.id);
  if (!objetivo) {
    res.status(StatusCodes.NOT_FOUND).json({ mensaje: "Usuario no encontrado" });
    return null;
  }
  if (objetivo.rol === ROLES.ADMIN) {
    res
      .status(StatusCodes.FORBIDDEN)
      .json({ mensaje: "Las cuentas de administrador están protegidas" });
    return null;
  }
  return objetivo;
};

export const obtenerSesion = async (
  req: Request,
  res: Response
): Promise<Response> => {
  res.set("Cache-Control", "no-store");
  const token = req.cookies?.[COOKIE_TOKEN_NOMBRE] as string | undefined;
  if (!token) return res.status(StatusCodes.OK).json({ usuario: null });

  const secret = process.env.JWT_SECRET;
  if (!secret) return res.status(StatusCodes.OK).json({ usuario: null });

  let usuarioId: string;
  try {
    const payload = jwt.verify(token, secret) as TokenPayload;
    usuarioId = payload.id;
  } catch {
    return res.status(StatusCodes.OK).json({ usuario: null });
  }

  if (typeof usuarioId !== "string" || !REGEX_OBJECT_ID.test(usuarioId)) {
    return res.status(StatusCodes.OK).json({ usuario: null });
  }

  try {
    const usuario = await Usuario.findOne({
      _id: usuarioId,
      estado: ESTADOS_USUARIO.ACTIVO,
      isVerified: true,
    }).select(CAMPOS_OCULTOS);

    return res.status(StatusCodes.OK).json({
      usuario: usuario ? resumirUsuario(usuario) : null,
    });
  } catch (error) {
    console.error("Error al consultar sesión:", error);
    return res
      .status(StatusCodes.INTERNAL_SERVER_ERROR)
      .json({ mensaje: "Error al consultar la sesión" });
  }
};

export const obtenerPerfil = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const usuario = await Usuario.findById(req.user?.id).select(CAMPOS_OCULTOS);
    if (!usuario) {
      return res
        .status(StatusCodes.NOT_FOUND)
        .json({ mensaje: "Usuario no encontrado" });
    }
    return res.status(StatusCodes.OK).json(usuario);
  } catch (error) {
    console.error("Error al obtener perfil:", error);
    return res
      .status(StatusCodes.INTERNAL_SERVER_ERROR)
      .json({ mensaje: "Error al obtener perfil" });
  }
};

export const actualizarPerfil = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const { nombre, apellido, password } = req.body as {
      nombre: string;
      apellido: string;
      password?: string;
    };
    const usuario = await Usuario.findById(req.user?.id);
    if (!usuario) {
      return res
        .status(StatusCodes.NOT_FOUND)
        .json({ mensaje: "Usuario no encontrado" });
    }
    usuario.nombre = nombre.trim();
    usuario.apellido = apellido.trim();
    if (password) usuario.password = password;
    await usuario.save({ validateModifiedOnly: true });
    return res.status(StatusCodes.OK).json({
      mensaje: "Datos de cuenta actualizados correctamente",
      usuario: resumirUsuario(usuario),
    });
  } catch (error) {
    console.error("Error al actualizar perfil:", error);
    return res
      .status(StatusCodes.INTERNAL_SERVER_ERROR)
      .json({ mensaje: "Error al actualizar tu perfil" });
  }
};

export const listarUsuarios = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const { termino, nombre, apellido } = req.query as {
      termino?: string;
      nombre?: string;
      apellido?: string;
    };
    const filtro: Record<string, unknown> = {};
    if (termino?.trim()) {
      const regexTermino = { $regex: escaparRegex(termino.trim()), $options: "i" };
      filtro.$or = [
        { nombre: regexTermino },
        { apellido: regexTermino },
        { email: regexTermino },
      ];
    }
    if (nombre?.trim()) {
      filtro.nombre = { $regex: escaparRegex(nombre.trim()), $options: "i" };
    }
    if (apellido?.trim()) {
      filtro.apellido = { $regex: escaparRegex(apellido.trim()), $options: "i" };
    }

    const usuarios = await Usuario.find(filtro)
      .select(CAMPOS_OCULTOS)
      .sort({ createdAt: -1 });
    return res.status(StatusCodes.OK).json(usuarios);
  } catch (error) {
    console.error("Error al listar usuarios:", error);
    return res
      .status(StatusCodes.INTERNAL_SERVER_ERROR)
      .json({ mensaje: "Error al listar usuarios" });
  }
};

export const crearUsuarioAdmin = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const {
      nombre,
      apellido,
      email,
      password,
      rol = ROLES.CLIENTE,
      estado = ESTADOS_USUARIO.ACTIVO,
    } = req.body as {
      nombre: string;
      apellido: string;
      email: string;
      password: string;
      rol?: RolUsuario;
      estado?: EstadoUsuario;
    };

    if (await Usuario.findOne({ email })) {
      return res
        .status(StatusCodes.CONFLICT)
        .json({ mensaje: "El email ya está registrado" });
    }

    const usuario = await Usuario.create({
      nombre,
      apellido,
      email,
      password,
      rol,
      estado,
      isVerified: true,
    });
    return res.status(StatusCodes.CREATED).json({
      mensaje: "Usuario dado de alta correctamente",
      usuario: resumirUsuario(usuario),
    });
  } catch (error) {
    console.error("Error al dar de alta usuario:", error);
    return res
      .status(StatusCodes.INTERNAL_SERVER_ERROR)
      .json({ mensaje: "Error al dar de alta el usuario" });
  }
};

export const cambiarEstadoUsuario = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const objetivo = await resolverObjetivo(req, res, "inactivar");
    if (!objetivo) return res;

    const { estado } = req.body as { estado: EstadoUsuario };
    objetivo.estado = estado;
    await objetivo.save({ validateModifiedOnly: true });
    const verbo =
      objetivo.estado === ESTADOS_USUARIO.INACTIVO ? "inactivado" : "reactivado";
    const nombreCompleto = `${objetivo.nombre} ${objetivo.apellido}`.trim();

    return res.status(StatusCodes.OK).json({
      mensaje: `Usuario "${nombreCompleto}" ${verbo} correctamente`,
      usuario: resumirUsuario(objetivo),
    });
  } catch (error) {
    console.error("Error al cambiar estado de usuario:", error);
    return res
      .status(StatusCodes.INTERNAL_SERVER_ERROR)
      .json({ mensaje: "Error al actualizar el estado del usuario" });
  }
};

export const borrarUsuario = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const objetivo = await resolverObjetivo(req, res, "eliminar");
    if (!objetivo) return res;
    await Usuario.findByIdAndDelete(req.params.id);
    return res
      .status(StatusCodes.OK)
      .json({ mensaje: "Usuario eliminado correctamente" });
  } catch (error) {
    console.error("Error al eliminar usuario:", error);
    return res
      .status(StatusCodes.INTERNAL_SERVER_ERROR)
      .json({ mensaje: "Error al eliminar usuario" });
  }
};

export const enviarContacto = async (
  req: Request,
  res: Response
): Promise<Response> => {
  try {
    const { nombre, apellido, email, mensaje } = req.body as {
      nombre: string;
      apellido: string;
      email: string;
      mensaje: string;
    };
    const nombreCompleto = `${nombre.trim()} ${apellido.trim()}`;
    const correoRestaurante =
      process.env.RESTAURANT_EMAIL ||
      process.env.BREVO_SENDER_EMAIL ||
      "contacto@labrasaymesa.com";

    await enviarCorreo({
      to: correoRestaurante,
      replyTo: email,
      subject: `Nueva consulta web de ${nombreCompleto}`,
      html: templateContactoRestaurante({
        nombre: nombreCompleto,
        email,
        mensaje,
      }),
    });

    await enviarCorreo({
      to: email,
      subject: "Recibimos tu consulta — La Brasa & Mesa",
      html: templateContactoCliente({ nombre: nombreCompleto, mensaje }),
    });

    return res.status(StatusCodes.OK).json({
      mensaje:
        "Consulta enviada correctamente. Te enviamos una confirmación por correo.",
    });
  } catch (error) {
    console.error("Error al enviar consulta de contacto:", error);
    return res.status(StatusCodes.BAD_GATEWAY).json({
      mensaje:
        "No pudimos enviar el correo de consulta en este momento. Intentá nuevamente en unos minutos.",
    });
  }
};
