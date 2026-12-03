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
