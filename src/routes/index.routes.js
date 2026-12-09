import { Router } from "express";
import usuariosRouter from "./usuarios.routes.js";

const router = Router();

router.get("/health", (_req, res) => res.status(200).json({ ok: true, servicio: "La Brasa & Mesa API" }));
router.use("/usuarios", usuariosRouter);

export default router;
