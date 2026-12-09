import Usuario from "../models/usuario.js";
import { enviarCorreo } from "../utils/mailer.js";
import { templateVerificacion } from "../utils/htmlTemplates.js";

const generarCodigo = () => ({
  codigo: String(Math.floor(100000 + Math.random() * 900000)),
  expira: new Date(Date.now() + 15 * 60 * 1000),
});

export const registrarUsuario = async (req, res) => {
  try {
    const { nombre, email, password } = req.body;
    if (await Usuario.findOne({ email })) {
      return res.status(409).json({ mensaje: "El email ya está registrado" });
    }
    const { codigo, expira } = generarCodigo();
    const u = await Usuario.create({
      nombre, email, password, rol: "cliente", estado: "activo",
      verificationCode: codigo, verificationExpires: expira,
    });
    const mail = await enviarCorreo({
      to: u.email,
      subject: "¡Bienvenido a La Brasa & Mesa! Verifica tu cuenta",
      html: templateVerificacion({ nombre: u.nombre, codigo }),
    });
    if (mail?.skipped) console.info(`[Código verificación local] ${u.email} -> ${codigo}`);
    res.status(201).json({
      mensaje: "Usuario registrado con éxito. Revisa tu email para verificar tu cuenta",
      usuario: { _id: u._id, nombre: u.nombre, email: u.email },
    });
  } catch (error) {
    console.error("Error al registrar usuario:", error);
    res.status(500).json({ mensaje: "Error al registrar usuario" });
  }
};

export const verificarRegistro = async (req, res) => {
  try {
    const { email, codigo } = req.body;
    const u = await Usuario.findOne({ email });
    if (!u) return res.status(404).json({ mensaje: "Usuario no encontrado" });
    if (u.isVerified) return res.status(400).json({ mensaje: "La cuenta ya fue verificada" });
    if (new Date() > u.verificationExpires) return res.status(400).json({ mensaje: "Código expirado, solicita uno nuevo" });
    if (u.verificationCode !== codigo) return res.status(400).json({ mensaje: "Código incorrecto" });

    await Usuario.findByIdAndUpdate(u._id, {
      $set: { isVerified: true },
      $unset: { verificationCode: 1, verificationExpires: 1 },
    });
    res.status(200).json({ mensaje: "Cuenta verificada con éxito, ya puedes iniciar sesión" });
  } catch (error) {
    console.error("Error al verificar cuenta:", error);
    res.status(500).json({ mensaje: "Error al verificar la cuenta" });
  }
};

export const solicitarNuevoCodigo = async (req, res) => {
  try {
    const u = await Usuario.findOne({ email: req.body.email });
    if (!u) return res.status(404).json({ mensaje: "Usuario no encontrado" });
    if (u.isVerified) return res.status(400).json({ mensaje: "La cuenta ya fue verificada" });

    const { codigo, expira } = generarCodigo();
    await Usuario.findByIdAndUpdate(u._id, { $set: { verificationCode: codigo, verificationExpires: expira } });
    const mail = await enviarCorreo({
      to: u.email,
      subject: "Nuevo código de verificación — La Brasa & Mesa",
      html: templateVerificacion({ nombre: u.nombre, codigo, esReenvio: true }),
    });
    if (mail?.skipped) console.info(`[Nuevo código local] ${u.email} -> ${codigo}`);
    res.status(200).json({ mensaje: "Nuevo código enviado. Revisa tu email" });
  } catch (error) {
    console.error("Error al reenviar código:", error);
    res.status(500).json({ mensaje: "Error al reenviar código" });
  }
};
