# Clínica Clara — gestión de pacientes

Aplicación web sencilla para simular la recepción de una clínica. Incluye interfaz HTML/CSS/JavaScript, servidor Node.js con Express y almacenamiento en MySQL.

## Requisitos

- Node.js 18 o posterior y npm.
- MySQL Server instalado y en ejecución, además de MySQL Workbench.

## Preparación de MySQL

1. Abre `database.sql` en MySQL Workbench, conéctate al servidor y ejecútalo con el icono del rayo.
2. Esto crea la base `clinica_clara` y las tablas `pacientes` y `citas`. Si ya tenías el proyecto instalado, vuelve a ejecutar el script para añadir la tabla de citas; las tablas existentes no se borran.

## Instalación y ejecución

1. Instala dependencias con `npm install`.
2. Crea un archivo `.env` en la raíz, a partir de `.env.example`, y pon la contraseña de tu servidor MySQL en `DB_PASSWORD`.
3. Inicia la aplicación con `npm start`.
4. Abre `http://localhost:3000` en el navegador.

No subas `.env` al repositorio: contiene credenciales. `.gitignore` ya excluye ese archivo y `node_modules`.

## API

- `GET /api/pacientes`: devuelve los pacientes en JSON.
- `POST /api/pacientes`: crea un paciente. Requiere `nombre` y `apellidos`; acepta `dni`, `telefono`, `email`, `fecha_nacimiento` y `motivo_consulta` como campos opcionales.
- `PUT /api/pacientes/:id`: actualiza los datos de un paciente y valida campos, fecha y duplicados de DNI.
- `GET /api/citas?fecha=AAAA-MM-DD&estado=Pendiente`: filtra opcionalmente por fecha y estado.
- `POST /api/citas`: reserva una cita con `paciente_id`, `fecha`, `hora` y `motivo`.
- `PATCH /api/citas/:id/estado`: cambia el estado a `Pendiente`, `Completada` o `Cancelada`.

## Desarrollo por sprints

1. **Sprint 1 — Registro de pacientes:** panel responsive, alta, listado y búsqueda conectados a MySQL.
2. **Sprint 2 — Agenda de citas:** reserva vinculada a un paciente y listado filtrado por fecha.
3. **Sprint 3 — Gestión de citas:** cambio de estado desde la agenda, filtros por fecha/estado, rechazo de fechas pasadas, horas o fechas inválidas y duplicados del mismo paciente a la misma hora.
4. **Sprint 4 — Edición de fichas:** permite corregir los datos de un paciente desde el listado y buscarlo también por correo electrónico.

La aplicación necesita permisos `SELECT`, `INSERT` y `UPDATE` sobre `clinica_clara` para consultar y modificar pacientes y citas.
