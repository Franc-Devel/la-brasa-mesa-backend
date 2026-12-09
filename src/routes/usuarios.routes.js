import { Router } from "express";
import { login, logout, registrarUsuario, solicitarNuevoCodigo, verificarRegistro } from "../controllers/auth.controllers.js";
import { reglasLogin, reglasReenviar, reglasRegistro, reglasVerificar } from "../middleware/validarAuth.js";

const router = Router();

router.post("/registro", reglasRegistro, registrarUsuario);
router.post("/verificar", reglasVerificar, verificarRegistro);
router.post("/nuevo-codigo", reglasReenviar, solicitarNuevoCodigo);
router.post("/login", reglasLogin, login);
router.post("/logout", logout);

export default router;
