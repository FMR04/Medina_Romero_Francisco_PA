const express = require("express");
const mysql = require("mysql2/promise");
require("dotenv").config();

const app = express();
app.use(express.json());

// Sirve solo los tres archivos de la interfaz.
app.get("/", (req, res) => res.sendFile(__dirname + "/index.html"));
app.get("/styles.css", (req, res) => res.sendFile(__dirname + "/styles.css"));
app.get("/app.js", (req, res) => res.sendFile(__dirname + "/app.js"));

const db = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});

app.get("/api/pacientes", async (req, res) => {
  try {
    const [pacientes] = await db.execute(
      "SELECT * FROM pacientes ORDER BY fecha_registro DESC"
    );
    res.json(pacientes);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "No se pudieron cargar los pacientes" });
  }
});

app.post("/api/pacientes", async (req, res) => {
  const {
    nombre, apellidos, dni, telefono, email,
    fecha_nacimiento, motivo_consulta,
  } = req.body;

  if (!nombre || !apellidos) {
    return res.status(400).json({ error: "Nombre y apellidos son obligatorios" });
  }

  try {
    const [result] = await db.execute(
      `INSERT INTO pacientes
       (nombre, apellidos, dni, telefono, email, fecha_nacimiento, motivo_consulta)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        nombre, apellidos, dni, telefono, email,
        fecha_nacimiento, motivo_consulta,
      ]
    );

    const [pacientes] = await db.execute(
      "SELECT * FROM pacientes WHERE id = ?",
      [result.insertId]
    );
    res.status(201).json(pacientes[0]);
  } catch (error) {
    console.error(error);
    const duplicado = error.code === "ER_DUP_ENTRY";
    res.status(duplicado ? 409 : 500).json({
      error: duplicado ? "Ese DNI ya está registrado" : "No se pudo guardar el paciente",
    });
  }
});

const puerto = process.env.PORT || 3000;
app.listen(puerto, () => {
  console.log(`Servidor listo en http://localhost:${puerto}`);
});