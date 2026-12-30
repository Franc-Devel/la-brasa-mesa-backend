import { Router } from "express";
import {
  actualizarCategoria,
  borrarCategoria,
  crearCategoria,
  listarCategorias,
} from "../controllers/categorias.controllers.js";
import { autenticador, esAdmin } from "../middleware/autenticador.js";
import {
  reglasActualizarCategoria,
  reglasCategoria,
  validarCategoriaID,
} from "../middleware/validarCategoria.js";

const router = Router();

router
  .route("/")
  .get(listarCategorias)
  .post(autenticador, esAdmin, reglasCategoria, crearCategoria);

router
  .route("/:id")
  .patch(
    autenticador,
    esAdmin,
    validarCategoriaID,
    reglasActualizarCategoria,
    actualizarCategoria
  )
  .delete(autenticador, esAdmin, validarCategoriaID, borrarCategoria);

export default router;
