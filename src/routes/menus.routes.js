import { Router } from "express";
import { crearMenu, editarMenu, listarMenus, obtenerMenuPorId } from "../controllers/menus.controllers.js";
import { autenticador, esAdmin } from "../middleware/autenticador.js";
import { reglasMenu, validarID } from "../middleware/validarMenu.js";

const router = Router();

router
  .route("/")
  .get(listarMenus)
  .post(autenticador, esAdmin, reglasMenu, crearMenu);

router
  .route("/:id")
  .get(validarID, obtenerMenuPorId)
  .put(autenticador, esAdmin, validarID, reglasMenu, editarMenu);

export default router;
