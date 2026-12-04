-- Ejecuta este script en MySQL Workbench para crear la base de datos y su tabla.
CREATE DATABASE IF NOT EXISTS clinica_clara
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_ai_ci;

USE clinica_clara;

CREATE TABLE IF NOT EXISTS pacientes (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nombre VARCHAR(80) NOT NULL,
  apellidos VARCHAR(120) NOT NULL,
  dni VARCHAR(20) NULL,
  telefono VARCHAR(30) NULL,
  email VARCHAR(150) NULL,
  fecha_nacimiento DATE NULL,
  motivo_consulta VARCHAR(180) NULL,
  fecha_registro TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_pacientes_dni (dni),
  KEY idx_pacientes_nombre (apellidos, nombre),
  KEY idx_pacientes_fecha_registro (fecha_registro)
) ENGINE=InnoDB;

-- Sprint 2: agenda de citas vinculada a pacientes.
CREATE TABLE IF NOT EXISTS citas (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  paciente_id INT UNSIGNED NOT NULL,
  fecha DATE NOT NULL,
  hora TIME NOT NULL,
  motivo VARCHAR(180) NOT NULL,
  estado ENUM('Pendiente', 'Completada', 'Cancelada') NOT NULL DEFAULT 'Pendiente',
  fecha_creacion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_citas_fecha_hora (fecha, hora),
  KEY idx_citas_paciente (paciente_id),
  CONSTRAINT fk_citas_paciente FOREIGN KEY (paciente_id)
    REFERENCES pacientes (id) ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;
