import mongoose, { Schema, type HydratedDocument } from "mongoose";
import bcrypt from "bcryptjs";
import {
  ESTADOS_USUARIO,
  ESTADOS_USUARIO_LISTA,
  REGEX_EMAIL,
  REGEX_PASSWORD,
  ROLES,
  ROLES_LISTA,
  type EstadoUsuario,
  type RolUsuario,
} from "../constants/index.js";

export interface IUsuario {
  nombre: string;
  apellido: string;
  email: string;
  password: string;
  estado: EstadoUsuario;
  rol: RolUsuario;
  isVerified: boolean;
  verificationCode?: string;
  verificationExpires?: Date;
  cantidadPedidos: number;
  createdAt?: Date;
  updatedAt?: Date;
}

export type UsuarioDocument = HydratedDocument<IUsuario>;

const usuarioSchema = new Schema<IUsuario>(
  {
    nombre: {
      type: String,
      required: true,
      minLength: 2,
      maxLength: 60,
      trim: true,
    },
    apellido: {
      type: String,
      required: true,
      minLength: 2,
      maxLength: 60,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      validate: {
        validator: (valor: string) => REGEX_EMAIL.test(valor),
        message: "El correo electrónico no tiene un formato válido",
      },
    },
    password: {
      type: String,
      required: true,
      trim: true,
      validate: {
        validator: (valor: string) => REGEX_PASSWORD.test(valor),
        message:
          "La contraseña debe tener 8-18 caracteres, mayúscula, minúscula, número y símbolo",
      },
    },
    estado: {
      type: String,
      required: true,
      enum: ESTADOS_USUARIO_LISTA,
      default: ESTADOS_USUARIO.ACTIVO,
    },
    rol: {
      type: String,
      required: true,
      enum: ROLES_LISTA,
      default: ROLES.CLIENTE,
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    verificationCode: { type: String },
    verificationExpires: { type: Date },
    cantidadPedidos: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { timestamps: true }
);

usuarioSchema.pre("save", async function hashPassword() {
  if (!this.isModified("password")) return;
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

export default mongoose.model<IUsuario>("Usuario", usuarioSchema);
