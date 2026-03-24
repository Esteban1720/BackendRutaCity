import mongoose from "mongoose";



const usuarioSchema = new mongoose.Schema({

    email: {
        type: String,
        required: true,
        unique: true
    },

    password: {
        type: String,
        required: true
    },


    nombre: {
        type: String,
        required: true
    },

    foto: {
        type: String
    },

    perfil_id_api: {
        type: String
    },

    tipo_de_usuario: {
        type: String,
        enum: ["usuario", "conductor", "administrador"],
        default: "usuario"
    },

    fecha_registro: {
        type: Date,
        default: Date.now
    },

    refreshToken: {
         type: String
    }

});

export default mongoose.model("Usuario", usuarioSchema);