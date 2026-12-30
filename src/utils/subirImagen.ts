import type { UploadApiResponse } from "cloudinary";
import cloudinary from "../config/cloudinary.js";

export const subirImagenACloudinary = (buffer: Buffer): Promise<UploadApiResponse> =>
  new Promise((resolve, reject) => {
    cloudinary.uploader
      .upload_stream({ folder: "laBrasaRestaurante" }, (error, resultado) => {
        if (error || !resultado) {
          reject(error ?? new Error("No se obtuvo respuesta de Cloudinary"));
          return;
        }
        resolve(resultado);
      })
      .end(buffer);
  });
