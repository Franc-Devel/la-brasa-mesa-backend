import { Router } from "express";
import {
  borrarMenu,
  cambiarEstadoMenu,
  crearMenu,
  editarMenu,
  listarMenus,
  obtenerMenuPorId,
  restaurarCarta,
} from "../controllers/menus.controllers.js";
import { autenticador, esAdmin } from "../middleware/autenticador.js";
import { manejarErroresMulter, subirImagen } from "../middleware/multer.js";
import { reglasEstadoMenu, reglasMenu, validarID } from "../middleware/validarMenu.js";

const router = Router();

router
  .route("/")
  .get(listarMenus)
  .post(autenticador, esAdmin, subirImagen, manejarErroresMulter, reglasMenu, crearMenu);

router.post("/restaurar", autenticador, esAdmin, restaurarCarta);

router
  .route("/:id")
  .get(validarID, obtenerMenuPorId)
  .put(autenticador, esAdmin, validarID, subirImagen, manejarErroresMulter, reglasMenu, editarMenu)
  .delete(autenticador, esAdmin, validarID, borrarMenu);

router.patch("/:id/estado", autenticador, esAdmin, validarID, reglasEstadoMenu, cambiarEstadoMenu);

export default router;
