import type { NextFunction, Request, Response } from "express";
import { validationResult } from "express-validator";
import { StatusCodes } from "http-status-codes";

const resultadoValidacion = (
  req: Request,
  res: Response,
  next: NextFunction
): Response | void => {
  const errores = validationResult(req);
  if (!errores.isEmpty()) {
    return res.status(StatusCodes.BAD_REQUEST).json({
      mensaje: errores.array()[0].msg,
      errores: errores.array(),
    });
  }
  next();
};

export default resultadoValidacion;
