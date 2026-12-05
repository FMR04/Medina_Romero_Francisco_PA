const express = require("express");
const mysql = require("mysql2/promise");
require("dotenv").config();

const app = express();
app.use(express.json());

const estadosCita = ["Pendiente", "Completada", "Cancelada"];

function fechaValida(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return year >= 1000 && date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

function consultaCitaSql(where) {
  return `SELECT c.id, c.paciente_id, c.fecha, c.hora, c.motivo, c.estado,
                 p.nombre, p.apellidos, p.telefono
          FROM citas c INNER JOIN pacientes p ON p.id = c.paciente_id
          ${where} ORDER BY c.fecha ASC, c.hora ASC`;
}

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

app.put("/api/pacientes/:id", async (req, res) => {
  const pacienteId = Number(req.params.id);
  const body = req.body || {};
  const campos = ["dni", "telefono", "email", "fecha_nacimiento", "motivo_consulta"];
  if (!Number.isInteger(pacienteId) || pacienteId < 1) {
    return res.status(400).json({ error: "El identificador del paciente no es válido" });
  }
  if (typeof body.nombre !== "string" || !body.nombre.trim() ||
      typeof body.apellidos !== "string" || !body.apellidos.trim()) {
    return res.status(400).json({ error: "Nombre y apellidos son obligatorios" });
  }
  for (const campo of campos) {
    if (body[campo] != null && typeof body[campo] !== "string") {
      return res.status(400).json({ error: `El campo ${campo} no es válido` });
    }
  }

  const paciente = {
    nombre: body.nombre.trim(),
    apellidos: body.apellidos.trim(),
    dni: body.dni?.trim() || null,
    telefono: body.telefono?.trim() || null,
    email: body.email?.trim() || null,
    fecha_nacimiento: body.fecha_nacimiento?.trim() || null,
    motivo_consulta: body.motivo_consulta?.trim() || null,
  };
  if (paciente.nombre.length > 80 || paciente.apellidos.length > 120 ||
      paciente.dni?.length > 20 || paciente.telefono?.length > 30 ||
      paciente.email?.length > 150 || paciente.motivo_consulta?.length > 180) {
    return res.status(400).json({ error: "Uno de los campos supera la longitud permitida" });
  }
  if (paciente.fecha_nacimiento && !fechaValida(paciente.fecha_nacimiento)) {
    return res.status(400).json({ error: "La fecha de nacimiento no es válida" });
  }
  if (paciente.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(paciente.email)) {
    return res.status(400).json({ error: "El correo electrónico no tiene un formato válido" });
  }

  try {
    await db.execute(
      `UPDATE pacientes SET nombre = ?, apellidos = ?, dni = ?, telefono = ?,
       email = ?, fecha_nacimiento = ?, motivo_consulta = ? WHERE id = ?`,
      [paciente.nombre, paciente.apellidos, paciente.dni, paciente.telefono,
        paciente.email, paciente.fecha_nacimiento, paciente.motivo_consulta, pacienteId]
    );
    const [pacientes] = await db.execute("SELECT * FROM pacientes WHERE id = ?", [pacienteId]);
    if (!pacientes.length) return res.status(404).json({ error: "No se encontró ese paciente" });
    res.json(pacientes[0]);
  } catch (error) {
    console.error(error);
    const duplicado = error.code === "ER_DUP_ENTRY";
    res.status(duplicado ? 409 : 500).json({
      error: duplicado ? "Ese DNI ya pertenece a otro paciente" : "No se pudo actualizar el paciente",
    });
  }
});

app.get("/api/citas", async (req, res) => {
  const { fecha, estado } = req.query;
  if (fecha && !fechaValida(fecha)) {
    return res.status(400).json({ error: "La fecha no es válida; usa el formato AAAA-MM-DD" });
  }
  if (estado && !estadosCita.includes(estado)) {
    return res.status(400).json({ error: "El estado de cita no es válido" });
  }

  try {
    const condiciones = [];
    const valores = [];
    if (fecha) { condiciones.push("c.fecha = ?"); valores.push(fecha); }
    if (estado) { condiciones.push("c.estado = ?"); valores.push(estado); }
    const where = condiciones.length ? `WHERE ${condiciones.join(" AND ")}` : "";
    const [citas] = await db.execute(consultaCitaSql(where), valores);
    res.json(citas);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "No se pudieron cargar las citas" });
  }
});

app.post("/api/citas", async (req, res) => {
  const { paciente_id, fecha, hora, motivo } = req.body || {};
  const pacienteId = Number(paciente_id);
  if (!Number.isInteger(pacienteId) || pacienteId < 1 || !fecha || !hora || typeof motivo !== "string" || !motivo.trim()) {
    return res.status(400).json({ error: "Paciente, fecha, hora y motivo son obligatorios" });
  }
  if (!fechaValida(fecha) || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(hora)) {
    return res.status(400).json({ error: "Revisa el formato de fecha u hora" });
  }
  if (motivo.trim().length > 180) {
    return res.status(400).json({ error: "El motivo no puede superar los 180 caracteres" });
  }

  try {
    const [[fechaInfo]] = await db.execute("SELECT CAST(? AS DATE) < CURRENT_DATE() AS pasada", [fecha]);
    if (fechaInfo.pasada) {
      return res.status(400).json({ error: "No se pueden reservar citas en fechas pasadas" });
    }
    const [duplicadas] = await db.execute(
      `SELECT id FROM citas
       WHERE paciente_id = ? AND fecha = ? AND hora = ? AND estado <> 'Cancelada'
       LIMIT 1`,
      [pacienteId, fecha, hora]
    );
    if (duplicadas.length) {
      return res.status(409).json({ error: "Ese paciente ya tiene una cita a esa hora" });
    }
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

app.patch("/api/citas/:id/estado", async (req, res) => {
  const citaId = Number(req.params.id);
  const { estado } = req.body || {};
  if (!Number.isInteger(citaId) || citaId < 1) {
    return res.status(400).json({ error: "El identificador de la cita no es válido" });
  }
  if (!estadosCita.includes(estado)) {
    return res.status(400).json({ error: "El estado debe ser Pendiente, Completada o Cancelada" });
  }

  try {
    await db.execute("UPDATE citas SET estado = ? WHERE id = ?", [estado, citaId]);
    const [citas] = await db.execute(`${consultaCitaSql("WHERE c.id = ?")}`, [citaId]);
    if (!citas.length) return res.status(404).json({ error: "No se encontró esa cita" });
    res.json(citas[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "No se pudo actualizar el estado de la cita" });
  }
});

const puerto = process.env.PORT || 3000;
app.listen(puerto, () => {
  console.log(`Servidor listo en http://localhost:${puerto}`);
});
