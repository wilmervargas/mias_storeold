-- Migración: niveles de ubicación y rutas legibles
-- Fecha: 2026-11-30
--
-- Ejecutar una sola vez sobre bases existentes:
--   mysql -u root mias_store < database/migracion_ubicaciones_niveles.sql
--
-- Nota: el backend también aplica esta estructura de forma idempotente
-- (DbBootstrap::asegurarUbicaciones), por lo que no es obligatorio ejecutarla
-- a mano si se inicia el sistema después de actualizar el código.

SET NAMES utf8mb4;

ALTER TABLE `tipos_ubicacion`
  ADD COLUMN `orden` int(11) NOT NULL DEFAULT 0 AFTER `idestatus`,
  ADD COLUMN `prefijo` varchar(5) DEFAULT NULL AFTER `orden`,
  ADD COLUMN `descripcion` varchar(120) DEFAULT NULL AFTER `prefijo`,
  ADD KEY `idx_tipo_ubicacion_orden` (`orden`);

INSERT INTO `tipos_ubicacion` (`nombre`, `idestatus`, `orden`, `prefijo`, `descripcion`) VALUES
('General',  1, 0, 'GEN', 'Cajon por defecto del almacen'),
('Area',     1, 1, 'ARE', 'Area o departamento'),
('Zona',     1, 2, 'ZON', 'Zona dentro del area'),
('Sector',   1, 3, 'SEC', 'Subdivision de la zona'),
('Pasillo',  1, 4, 'PAS', 'Pasillo de circulacion'),
('Estante',  1, 5, 'EST', 'Estanteria o mueble'),
('Nivel',    1, 6, 'NIV', 'Nivel o repisa'),
('Posicion', 1, 7, 'POS', 'Posicion exacta'),
('Caja',     1, 8, 'CAJ', 'Caja o contenedor'),
('Vitrina',  1, 9, 'VIT', 'Vitrina o exhibicion')
ON DUPLICATE KEY UPDATE
  `idestatus` = VALUES(`idestatus`),
  `orden` = VALUES(`orden`),
  `prefijo` = VALUES(`prefijo`),
  `descripcion` = VALUES(`descripcion`);

ALTER TABLE `ubicaciones`
  ADD COLUMN `ruta_nombre` varchar(500) DEFAULT NULL AFTER `ruta`,
  ADD COLUMN `es_default` tinyint(1) NOT NULL DEFAULT 0 AFTER `profundidad`,
  ADD KEY `idx_ubicacion_ruta` (`ruta`);

-- Backfill de la ruta legible (nombres) para las ubicaciones existentes.
UPDATE `ubicaciones` u
JOIN (
  WITH RECURSIVE arbol AS (
    SELECT `id`, `padre_id`, `nombre`,
           CAST(`nombre` AS CHAR(500)) AS ruta_nombre
    FROM `ubicaciones`
    WHERE `padre_id` IS NULL
    UNION ALL
    SELECT h.`id`, h.`padre_id`, h.`nombre`,
           CONCAT(a.`ruta_nombre`, ' › ', h.`nombre`)
    FROM `ubicaciones` h
    JOIN arbol a ON a.`id` = h.`padre_id`
  )
  SELECT `id`, `ruta_nombre` FROM arbol
) x ON x.`id` = u.`id`
SET u.`ruta_nombre` = x.`ruta_nombre`
WHERE u.`ruta_nombre` IS NULL OR TRIM(u.`ruta_nombre`) = '';

-- Una sola ubicación General protegida por almacén.
UPDATE `ubicaciones` SET `es_default` = 0;
UPDATE `ubicaciones` u
JOIN `tipos_ubicacion` t ON t.`id` = u.`idtipo_ubicacion`
JOIN (
  SELECT MIN(u2.`id`) AS `id`
  FROM `ubicaciones` u2
  JOIN `tipos_ubicacion` t2 ON t2.`id` = u2.`idtipo_ubicacion`
  WHERE t2.`prefijo` = 'GEN' OR t2.`nombre` = 'General'
  GROUP BY u2.`almacen_id`
) g ON g.`id` = u.`id`
SET u.`es_default` = 1;
