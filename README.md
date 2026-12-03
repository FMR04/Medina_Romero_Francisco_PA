# Clínica Clara — gestión de pacientes

Aplicación web sencilla para simular la recepción de una clínica. Incluye interfaz HTML/CSS/JavaScript, servidor Node.js con Express y almacenamiento en MySQL.

## Requisitos

- Node.js 18 o posterior y npm.
- MySQL Server instalado y en ejecución, además de MySQL Workbench.

## Preparación de MySQL

1. Abre `database.sql` en MySQL Workbench, conéctate al servidor y ejecútalo con el icono del rayo.
2. Esto crea la base `clinica_clara` y la tabla `pacientes`.

## Instalación y ejecución

1. Instala dependencias con `npm install`.
2. Crea un archivo `.env` en la raíz, a partir de `.env.example`, y pon la contraseña de tu servidor MySQL en `DB_PASSWORD`.
3. Inicia la aplicación con `npm start`.
4. Abre `http://localhost:3000` en el navegador.

No subas `.env` al repositorio: contiene credenciales. `.gitignore` ya excluye ese archivo y `node_modules`.

## API

- `GET /api/pacientes`: devuelve los pacientes en JSON.
- `POST /api/pacientes`: crea un paciente. Requiere `nombre` y `apellidos`; acepta `dni`, `telefono`, `email`, `fecha_nacimiento` y `motivo_consulta` como campos opcionales.

## Desarrollo por sprints

1. **Sprint 1 — Interfaz:** panel responsive, formulario y listado con búsqueda.
2. **Sprint 2 — Persistencia:** endpoints Node.js conectados a MySQL.
3. **Sprint 3 — Validación y cierre:** revisar altas, campos obligatorios y DNI duplicado.
