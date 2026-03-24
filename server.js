import express from "express";
import http from "http";
import { Server } from "socket.io";
import cors from "cors";
import mongoose from "mongoose";
import dotenv from "dotenv";

import usuarioRoutes from "./routes/usuarioRoutes.js";

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());
// prueba conexión
app.get("/conexion", (req, res) => {
  const dbState = mongoose.connection.readyState;

  if (dbState === 1) {
    return res.status(200).json({ status: "ok" });
  } else {
    return res.status(500).json({ status: "db_error" });
  }
});

// rutas
app.use("/api/usuarios", usuarioRoutes);

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: "*"
  }
});

io.on("connection", (socket) => {

  console.log("Cliente conectado:", socket.id);

  socket.on("enviarUbicacion", (data) => {

    console.log("Ubicación recibida:", data);

    io.emit("ubicacionConductor", data);

  });

  socket.on("disconnect", () => {

    console.log("Cliente desconectado");

  });

});

mongoose.connect(process.env.MONGO_DB_URI)
.then(() => {

  console.log("MongoDB conectado");

  server.listen(3000, () => {
    console.log("Servidor corriendo en puerto http://localhost:3000");
  });

})
.catch(err => console.log(err));