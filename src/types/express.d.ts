import type { RolUsuario } from "../constants/index.js";

export interface UsuarioAutenticado {
  id: string;
  rol: RolUsuario;
}

declare global {
  namespace Express {
    interface Request {
      user?: UsuarioAutenticado;
    }
  }
}
