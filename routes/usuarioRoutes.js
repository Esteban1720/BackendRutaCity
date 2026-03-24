import express from "express";
const router = express.Router();
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import Usuario from "../models/Usuario.js";
import authMiddleware from "../middlewares/authMiddleware.js";

// login usuario

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const usuario = await Usuario.findOne({ email });
    if (!usuario) return res.status(400).json({ mensaje: "Usuario no encontrado" });

    const passwordValido = await bcrypt.compare(password, usuario.password);
    if (!passwordValido) return res.status(401).json({ mensaje: "Contraseña incorrecta" });

    const accessToken = jwt.sign({ id: usuario._id }, process.env.JWT_SECRET, { expiresIn: "15m" });
    const refreshToken = jwt.sign({ id: usuario._id }, process.env.JWT_REFRESH_SECRET, { expiresIn: "7d" });

    usuario.refreshToken = refreshToken;
    await usuario.save();

    res.json({
      mensaje: "Login exitoso",
      accessToken,
      refreshToken,
      usuario: {
        id: usuario._id,
        email: usuario.email,
        nombre: usuario.nombre,
        tipo_de_usuario: usuario.tipo_de_usuario
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});


//cuando la app se inicia, el cliente puede enviar el token para obtener los datos del usuario logueado
router.get('/perfil', authMiddleware, async (req, res) => {

    try {

        const usuario = await Usuario
            .findById(req.usuarioId)
            .select("-password");

        res.json(usuario);

    } catch (error) {

        res.status(500).json({ error: error.message });

    }

});







// crear un usuario
router.post('/', async (req, res) => {

    try {

        const { email, password, nombre, foto, perfil_id_api, tipo_de_usuario } = req.body;

        // Verificar si el usuario ya existe
        const usuarioExistente = await Usuario.findOne({ email });

        if (usuarioExistente) {
            return res.status(400).json({ mensaje: "El usuario ya existe" });
        }

        // Encriptar contraseña
        const hashedPassword = await bcrypt.hash(password, 10);

        const usuario = new Usuario({
            email,
            password: hashedPassword,
            nombre,
            foto,
            perfil_id_api,
            tipo_de_usuario
        });

        const usuarioGuardado = await usuario.save();

        res.status(201).json(usuarioGuardado);

    } catch (error) {

        res.status(500).json({ error: error.message });

    }

});

//actualizar una usuario 
router.put('/perfil', authMiddleware, async (req, res) => {

    try {

        const { nombre, foto } = req.body;

        // objeto con los campos a actualizar
        const datosActualizar = {};

        if (nombre) datosActualizar.nombre = nombre;
        if (foto) datosActualizar.foto = foto;

        const usuarioActualizado = await Usuario.findByIdAndUpdate(
            req.usuarioId,
            datosActualizar,
            { new: true }
        ).select("-password");

        res.json(usuarioActualizado);

    } catch (error) {

        res.status(500).json({ error: error.message });

    }

});


router.post('/refresh', async (req, res) => {
  const { token } = req.body;
  if (!token) return res.status(403).json({ mensaje: "Refresh token requerido" });

  try {
    const usuario = await Usuario.findOne({ refreshToken: token });
    if (!usuario) return res.status(403).json({ mensaje: "Refresh token inválido" });

    jwt.verify(token, process.env.JWT_REFRESH_SECRET);

    const newAccessToken = jwt.sign({ id: usuario._id }, process.env.JWT_SECRET, { expiresIn: "15m" });
    const newRefreshToken = jwt.sign({ id: usuario._id }, process.env.JWT_REFRESH_SECRET, { expiresIn: "7d" });

    usuario.refreshToken = newRefreshToken;
    await usuario.save();

    res.json({ accessToken: newAccessToken, refreshToken: newRefreshToken });
  } catch (error) {
    res.status(403).json({ mensaje: "Token expirado o inválido" });
  }
});

//cerrar sesión (logout)
router.post('/logout', authMiddleware, async (req, res) => {
  const usuario = await Usuario.findById(req.usuarioId);
  if (!usuario) return res.status(404).json({ mensaje: "Usuario no encontrado" });

  usuario.refreshToken = null;
  await usuario.save();

  res.json({ mensaje: "Logout exitoso" });
});




export default router;