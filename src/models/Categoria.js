import mongoose from "mongoose";

const categoriaSchema = new mongoose.Schema({
    nombre: {
        type: String,
        required: [true, "El nombre de la categoría es obligatorio"],
        trim: true,
        unique: true,
        minlength: [2, "El nombre debe tener al menos 2 caracteres"],
        maxlength: [60, "El nombre no puede superar los 60 caracteres"],
    },
    descripcion: {
        type: String,
        trim: true,
        maxlength: [200, "La descripción no puede superar los 200 caracteres"],
        default: "",
    },
    activa: {
        type: Boolean,
        default: true,
    },
}, {
    timestamps: true,
});

const Categoria = mongoose.model("Categoria", categoriaSchema);

export default Categoria;