import mongoose from "mongoose";

const menuSchema = new mongoose.Schema({
    nombre: {
        type: String,
        required: [true, "El nombre del menú o plato es obligatorio"],
        trim: true,
        minlength: [2, "El nombre debe tener al menos 2 caracteres"],
        maxlength: [100, "El nombre no puede superar los 100 caracteres"],
    },
    descripcion: {
        type: String,
        required: [true, "La descripción es obligatoria"],
        trim: true,
        maxlength: [500, "La descripción no puede superar los 500 caracteres"],
    },
    precio: {
        type: Number,
        required: [true, "El precio es obligatorio"],
        min: [0, "El precio no puede ser negativo"],
    },
    categoria: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Categoria",
        required: [true, "La categoría es obligatoria"],
    },
    imagenUrl: {
        type: String,
        trim: true,
        default: "",
    },
    imagenPublicId: {
        type: String,
        trim: true,
        default: "",
    },
    disponible: {
        type: Boolean,
        default: true,
    },
}, {
    timestamps: true,
});

const Menu = mongoose.model("Menu", menuSchema);

export default Menu;