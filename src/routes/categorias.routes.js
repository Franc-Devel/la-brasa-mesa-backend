import { Router } from "express";
import { cambiarEstadoCategoria, crearCategoria, listarCategorias } from "../controllers/categorias.controllers.js";
import { autenticador, esAdmin } from "../middleware/autenticador.js";
import { reglasCategoria, reglasEstadoCategoria, validarCategoriaID } from "../middleware/validarCategoria.js";

const router = Router();

router
  .route("/")
  .get(listarCategorias)
  .post(autenticador, esAdmin, reglasCategoria, crearCategoria);

router.patch("/:id/estado", autenticador, esAdmin, validarCategoriaID, reglasEstadoCategoria, cambiarEstadoCategoria);

export default router;
