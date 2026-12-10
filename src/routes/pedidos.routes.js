import { Router } from "express";
import { crearPedido } from "../controllers/pedidos.controllers.js";
import { autenticador, soloCliente } from "../middleware/autenticador.js";

const router = Router();

router.post("/", autenticador, soloCliente, crearPedido);

export default router;
