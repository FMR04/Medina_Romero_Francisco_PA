const express = require("express");
const mysql = require("mysql2/promise");
require("dotenv").config();

const app = express();
app.use(express.json());

// Sirve solo los tres archivos de la interfaz.
app.get("/", (req, res) => res.sendFile(__dirname + "/index.html"));
app.get("/agenda", (req, res) => res.sendFile(__dirname + "/agenda.html"));
app.get("/styles.css", (req, res) => res.sendFile(__dirname + "/styles.css"));
app.get("/app.js", (req, res) => res.sendFile(__dirname + "/app.js"));
app.get("/agenda.js", (req, res) => res.sendFile(__dirname + "/agenda.js"));

const db = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  dateStrings: true,
  // Solo permitir recuperar la clave en una conexión local de desarrollo.
  allowPublicKeyRetrieval: ["localhost", "127.0.0.1"].includes(process.env.DB_HOST),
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

app.get("/api/citas", async (req, res) => {
  const { fecha } = req.query;
  if (fecha && !/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
    return res.status(400).json({ error: "La fecha debe tener formato AAAA-MM-DD" });
  }

  try {
    const sql = `SELECT c.id, c.paciente_id, c.fecha, c.hora, c.motivo, c.estado,
                        p.nombre, p.apellidos, p.telefono
                 FROM citas c
                 INNER JOIN pacientes p ON p.id = c.paciente_id
                 ${fecha ? "WHERE c.fecha = ?" : ""}
                 ORDER BY c.fecha ASC, c.hora ASC`;
    const [citas] = await db.execute(sql, fecha ? [fecha] : []);
    res.json(citas);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "No se pudieron cargar las citas" });
  }
});

app.post("/api/citas", async (req, res) => {
  const { paciente_id, fecha, hora, motivo } = req.body;
  const pacienteId = Number(paciente_id);
  if (!Number.isInteger(pacienteId) || pacienteId < 1 || !fecha || !hora || !motivo?.trim()) {
    return res.status(400).json({ error: "Paciente, fecha, hora y motivo son obligatorios" });
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha) || !/^\d{2}:\d{2}$/.test(hora)) {
    return res.status(400).json({ error: "Revisa el formato de fecha u hora" });
  }

  try {
    const [result] = await db.execute(
      "INSERT INTO citas (paciente_id, fecha, hora, motivo) VALUES (?, ?, ?, ?)",
      [pacienteId, fecha, hora, motivo.trim()]
    );
    const [citas] = await db.execute(
      `SELECT c.id, c.paciente_id, c.fecha, c.hora, c.motivo, c.estado,
              p.nombre, p.apellidos, p.telefono
       FROM citas c INNER JOIN pacientes p ON p.id = c.paciente_id
       WHERE c.id = ?`,
      [result.insertId]
    );
    res.status(201).json(citas[0]);
  } catch (error) {
    console.error(error);
    res.status(error.code === "ER_NO_REFERENCED_ROW_2" ? 400 : 500).json({
      error: error.code === "ER_NO_REFERENCED_ROW_2"
        ? "El paciente seleccionado no existe"
        : "No se pudo guardar la cita",
    });
  }
});

const puerto = process.env.PORT || 3000;
app.listen(puerto, () => {
  console.log(`Servidor listo en http://localhost:${puerto}`);
});
