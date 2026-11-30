<?php
declare(strict_types=1);

require_once __DIR__ . '/../config/Database.php';

/**
 * Arbol de ubicaciones fisicas dentro de un almacen.
 * Cada ubicacion conoce su padre, su ruta tecnica (codigos) y su ruta legible (nombres).
 *
 * Niveles sugeridos (tabla tipos_ubicacion):
 *   General > Area > Zona > Sector > Pasillo > Estante > Nivel > Posicion > Caja > Vitrina
 * La jerarquia se sugiere por el orden del tipo, pero no se bloquea: cada almacen
 * puede usar solo los niveles que necesite.
 */
class Ubicacion
{
    private const SEPARADOR_RUTA = ' › ';

    /**
     * Arbol de ubicaciones con filtros: q, tipo, estatus.
     * Devuelve stock directo y stock acumulado del subarbol.
     */
    public static function obtenerTodas(?int $almacenId = null, bool $soloActivas = true, array $f = []): array
    {
        $db     = Database::conectar();
        $where  = ['1 = 1'];
        $params = [];

        if ($almacenId !== null && $almacenId > 0) {
            $where[]        = 'u.almacen_id = :alm';
            $params[':alm'] = $almacenId;
        }

        if (isset($f['estatus']) && $f['estatus'] !== '') {
            $where[]            = 'u.idestatus = :estatus';
            $params[':estatus'] = (int) $f['estatus'];
        } elseif ($soloActivas) {
            $where[] = 'u.idestatus = 1';
        }

        if (!empty($f['tipo'])) {
            $where[]        = 'u.idtipo_ubicacion = :tipo';
            $params[':tipo'] = (int) $f['tipo'];
        }

        if (!empty($f['q'])) {
            $where[]       = '(u.codigo LIKE :q1 OR u.nombre LIKE :q2 OR u.ruta LIKE :q3 OR u.ruta_nombre LIKE :q4)';
            $busqueda      = '%' . trim((string) $f['q']) . '%';
            $params[':q1'] = $busqueda;
            $params[':q2'] = $busqueda;
            $params[':q3'] = $busqueda;
            $params[':q4'] = $busqueda;
        }

        $whereSql = implode(' AND ', $where);
        $sql = "SELECT u.*, a.codigo AS almacen_codigo, a.nombre AS almacen,
                       t.nombre AS tipo_ubicacion, t.orden AS tipo_orden,
                       t.prefijo AS tipo_prefijo, t.descripcion AS tipo_descripcion,
                       p.codigo AS padre_codigo,
                       (SELECT COALESCE(SUM(i.cantidad), 0) FROM inventario i WHERE i.ubicacion_id = u.id) AS unidades,
                       (SELECT COUNT(DISTINCT i.producto_id) FROM inventario i WHERE i.ubicacion_id = u.id) AS productos_directos,
                       (SELECT COALESCE(SUM(i.cantidad), 0)
                          FROM inventario i
                          JOIN ubicaciones h ON h.id = i.ubicacion_id
                         WHERE h.almacen_id = u.almacen_id
                           AND (h.ruta = u.ruta OR LEFT(h.ruta, CHAR_LENGTH(u.ruta) + 1) = CONCAT(u.ruta, '/'))) AS unidades_subarbol,
                       (SELECT COUNT(DISTINCT i.producto_id)
                          FROM inventario i
                          JOIN ubicaciones h ON h.id = i.ubicacion_id
                         WHERE h.almacen_id = u.almacen_id
                           AND (h.ruta = u.ruta OR LEFT(h.ruta, CHAR_LENGTH(u.ruta) + 1) = CONCAT(u.ruta, '/'))) AS productos_subarbol,
                       (SELECT COUNT(*) FROM ubicaciones h2
                         WHERE h2.almacen_id = u.almacen_id
                           AND (h2.ruta = u.ruta OR LEFT(h2.ruta, CHAR_LENGTH(u.ruta) + 1) = CONCAT(u.ruta, '/'))) - 1 AS total_descendientes,
                       (SELECT COUNT(*) FROM ubicaciones h3 WHERE h3.padre_id = u.id) AS total_hijos,
                       (SELECT COUNT(*) FROM inventario i2 WHERE i2.ubicacion_id = u.id) AS total_inventario,
                       (SELECT COUNT(*) FROM producto_almacen pa WHERE pa.ubicacion_preferida_id = u.id) AS total_preferida,
                       (SELECT COUNT(*) FROM inventario i4
                          JOIN ubicaciones h4 ON h4.id = i4.ubicacion_id
                         WHERE h4.almacen_id = u.almacen_id
                           AND (h4.ruta = u.ruta OR LEFT(h4.ruta, CHAR_LENGTH(u.ruta) + 1) = CONCAT(u.ruta, '/'))
                           AND i4.cantidad <> 0) AS inventario_uso_subarbol,
                       (SELECT COUNT(*) FROM inventario i5
                          JOIN ubicaciones h5 ON h5.id = i5.ubicacion_id
                         WHERE h5.almacen_id = u.almacen_id
                           AND (h5.ruta = u.ruta OR LEFT(h5.ruta, CHAR_LENGTH(u.ruta) + 1) = CONCAT(u.ruta, '/'))
                           AND i5.cantidad = 0) AS inventario_cero_subarbol,
                       (SELECT COUNT(*) FROM producto_almacen pa2
                          JOIN ubicaciones h6 ON h6.id = pa2.ubicacion_preferida_id
                         WHERE h6.almacen_id = u.almacen_id
                           AND (h6.ruta = u.ruta OR LEFT(h6.ruta, CHAR_LENGTH(u.ruta) + 1) = CONCAT(u.ruta, '/'))) AS preferida_subarbol,
                       (SELECT COUNT(*) FROM ubicaciones h7
                         WHERE h7.almacen_id = u.almacen_id
                           AND (h7.ruta = u.ruta OR LEFT(h7.ruta, CHAR_LENGTH(u.ruta) + 1) = CONCAT(u.ruta, '/'))
                           AND h7.es_default = 1) AS default_subarbol
                FROM ubicaciones u
                JOIN almacenes a ON a.id = u.almacen_id
                JOIN tipos_ubicacion t ON t.id = u.idtipo_ubicacion
                LEFT JOIN ubicaciones p ON p.id = u.padre_id
                WHERE {$whereSql}
                ORDER BY a.nombre, u.ruta";

        $stmt = $db->prepare($sql);
        $stmt->execute($params);
        $filas = $stmt->fetchAll();

        foreach ($filas as &$fila) {
            $fila['total_hijos']        = (int) ($fila['total_hijos'] ?? 0);
            $fila['total_descendientes'] = max(0, (int) ($fila['total_descendientes'] ?? 0));
            $fila['total_inventario']   = (int) ($fila['total_inventario'] ?? 0);
            $fila['total_preferida']    = (int) ($fila['total_preferida'] ?? 0);
            $fila['inventario_uso_subarbol']  = (int) ($fila['inventario_uso_subarbol'] ?? 0);
            $fila['inventario_cero_subarbol'] = (int) ($fila['inventario_cero_subarbol'] ?? 0);
            $fila['preferida_subarbol'] = (int) ($fila['preferida_subarbol'] ?? 0);
            $fila['default_subarbol']   = (int) ($fila['default_subarbol'] ?? 0);
            $fila['es_default']         = (int) ($fila['es_default'] ?? 0);
            $fila['unidades']           = (int) ($fila['unidades'] ?? 0);
            $fila['unidades_subarbol']  = (int) ($fila['unidades_subarbol'] ?? 0);
            $fila['productos_directos'] = (int) ($fila['productos_directos'] ?? 0);
            $fila['productos_subarbol'] = (int) ($fila['productos_subarbol'] ?? 0);
            if (trim((string) ($fila['ruta_nombre'] ?? '')) === '') {
                $fila['ruta_nombre'] = $fila['ruta'];
            }
            // Una rama se puede eliminar si ninguna de sus ubicaciones tiene stock
            // ni es ubicacion preferida, y no incluye la General predeterminada.
            $fila['puede_eliminar'] = $fila['default_subarbol'] === 0
                                        && $fila['inventario_uso_subarbol'] === 0
                                        && $fila['preferida_subarbol'] === 0;
            $fila['puede_desactivar'] = $fila['es_default'] === 0
                                        && $fila['total_hijos'] === 0
                                        && $fila['total_inventario'] === 0
                                        && $fila['total_preferida'] === 0;
        }

        return $filas;
    }

    public static function obtenerPorId(int $id): ?array
    {
        $db = Database::conectar();
        $stmt = $db->prepare("SELECT * FROM ubicaciones WHERE id = :id LIMIT 1");
        $stmt->execute([':id' => $id]);
        $fila = $stmt->fetch();
        return $fila ?: null;
    }

    /** Tipos de ubicacion ordenados por la escala fisica sugerida. */
    public static function tipos(): array
    {
        $db = Database::conectar();
        return $db->query(
            "SELECT id, nombre, idestatus, orden, prefijo, descripcion
             FROM tipos_ubicacion
             WHERE idestatus = 1
             ORDER BY COALESCE(orden, 999), id"
        )->fetchAll();
    }

    public static function obtenerTipo(int $id): ?array
    {
        $db = Database::conectar();
        $stmt = $db->prepare("SELECT * FROM tipos_ubicacion WHERE id = :id LIMIT 1");
        $stmt->execute([':id' => $id]);
        $fila = $stmt->fetch();
        return $fila ?: null;
    }

    public static function crear(array $d): int
    {
        $db = Database::conectar();
        $almacenId = (int) ($d['almacen_id'] ?? 0);
        if ($almacenId <= 0) {
            throw new InvalidArgumentException('Debes indicar el almacen');
        }

        $tipo = self::obtenerTipo((int) ($d['idtipo_ubicacion'] ?? 0));
        if (!$tipo) {
            throw new InvalidArgumentException('El tipo de ubicacion no existe');
        }

        $padreId = !empty($d['padre_id']) ? (int) $d['padre_id'] : null;
        $padre = null;
        if ($padreId !== null) {
            $padre = self::obtenerPorId($padreId);
            if (!$padre) {
                throw new InvalidArgumentException('La ubicacion padre no existe');
            }
            if ((int) $padre['almacen_id'] !== $almacenId) {
                throw new InvalidArgumentException('La ubicacion padre pertenece a otro almacen');
            }
        }

        if (self::esGeneral($tipo) && $padreId !== null) {
            throw new InvalidArgumentException('El nivel General debe ser una ubicacion raiz, sin padre.');
        }
        if ($padre !== null && self::esGeneralUbicacion($padre)) {
            throw new RuntimeException('El nivel General no admite sububicaciones.');
        }
        if (self::esGeneral($tipo) && self::existeGeneral($almacenId)) {
            throw new RuntimeException('Ya existe una ubicacion General en este almacen.');
        }

        $codigo = self::normalizarCodigo((string) ($d['codigo'] ?? ''));
        if ($codigo === '') {
            $codigo = self::siguienteCodigo($almacenId, $tipo, $padreId);
        }
        self::verificarCodigoDisponible($almacenId, $codigo);

        $nombre = trim((string) ($d['nombre'] ?? ''));
        if ($nombre === '') {
            throw new InvalidArgumentException('El nombre de la ubicacion es obligatorio');
        }

        $ruta = $padre ? rtrim((string) $padre['ruta'], '/') . '/' . $codigo : $codigo;
        $profundidad = $padre ? ((int) $padre['profundidad'] + 1) : 0;
        $rutaNombre = self::componerRutaNombre($padre, $nombre);
        $esDefault = self::esGeneral($tipo) && !self::hayDefault($almacenId) ? 1 : 0;

        $stmt = $db->prepare(
            "INSERT INTO ubicaciones
                (almacen_id, padre_id, idtipo_ubicacion, codigo, nombre, ruta, ruta_nombre, profundidad, es_default, idestatus)
             VALUES (:almacen, :padre, :tipo, :codigo, :nombre, :ruta, :ruta_nombre, :prof, :es_default, 1)"
        );

        try {
            $stmt->execute([
                ':almacen'     => $almacenId,
                ':padre'       => $padreId,
                ':tipo'        => (int) $tipo['id'],
                ':codigo'      => $codigo,
                ':nombre'      => $nombre,
                ':ruta'        => $ruta,
                ':ruta_nombre' => $rutaNombre,
                ':prof'        => $profundidad,
                ':es_default'  => $esDefault,
            ]);
        } catch (PDOException $e) {
            if ($e->getCode() === '23000') {
                throw new RuntimeException("Ya existe una ubicacion con el codigo «{$codigo}» en este almacen.");
            }
            throw $e;
        }

        return (int) $db->lastInsertId();
    }

    public static function actualizar(int $id, array $d): bool
    {
        $db = Database::conectar();
        $actual = self::obtenerPorId($id);
        if (!$actual) {
            throw new InvalidArgumentException('Ubicacion no encontrada');
        }

        $almacenId = (int) $actual['almacen_id'];
        $padreId = !empty($d['padre_id']) ? (int) $d['padre_id'] : null;
        if ($padreId === $id) {
            throw new InvalidArgumentException('Una ubicacion no puede ser su propio padre');
        }

        $padre = null;
        if ($padreId !== null) {
            $padre = self::obtenerPorId($padreId);
            if (!$padre) {
                throw new InvalidArgumentException('La ubicacion padre no existe');
            }
            if ((int) $padre['almacen_id'] !== $almacenId) {
                throw new InvalidArgumentException('La ubicacion padre pertenece a otro almacen');
            }
            if (self::esDescendiente($padreId, $id)) {
                throw new InvalidArgumentException('No puedes mover una ubicacion dentro de si misma o de una de sus sububicaciones');
            }
        }

        $tipo = self::obtenerTipo((int) ($d['idtipo_ubicacion'] ?? $actual['idtipo_ubicacion']));
        if (!$tipo) {
            throw new InvalidArgumentException('El tipo de ubicacion no existe');
        }

        if (self::esGeneral($tipo) && $padreId !== null) {
            throw new InvalidArgumentException('El nivel General debe ser una ubicacion raiz, sin padre.');
        }
        if ($padre !== null && self::esGeneralUbicacion($padre)) {
            throw new RuntimeException('El nivel General no admite sububicaciones.');
        }

        $eraDefault = (int) ($actual['es_default'] ?? 0) === 1;
        if (self::esGeneral($tipo) && !$eraDefault && self::existeGeneral($almacenId, $id)) {
            throw new RuntimeException('Ya existe una ubicacion General en este almacen.');
        }

        $codigo = self::normalizarCodigo((string) ($d['codigo'] ?? $actual['codigo']));
        if ($codigo === '') $codigo = (string) $actual['codigo'];
        self::verificarCodigoDisponible($almacenId, $codigo, $id);

        $nombre = trim((string) ($d['nombre'] ?? $actual['nombre']));
        if ($nombre === '') {
            throw new InvalidArgumentException('El nombre de la ubicacion es obligatorio');
        }

        $idestatus = (int) ($d['idestatus'] ?? $actual['idestatus']);
        if ($eraDefault && self::esGeneral($tipo) && $idestatus !== 1) {
            throw new RuntimeException('La ubicacion General del almacen no se puede desactivar.');
        }

        $ruta = $padre ? rtrim((string) $padre['ruta'], '/') . '/' . $codigo : $codigo;
        $profundidad = $padre ? ((int) $padre['profundidad'] + 1) : 0;
        $rutaNombre = self::componerRutaNombre($padre, $nombre);
        $esDefault = 0;
        if (self::esGeneral($tipo)) {
            $esDefault = ($eraDefault || !self::hayDefault($almacenId, $id)) ? 1 : 0;
        }

        $stmt = $db->prepare(
            "UPDATE ubicaciones SET padre_id = :padre, idtipo_ubicacion = :tipo, codigo = :codigo,
                    nombre = :nombre, ruta = :ruta, ruta_nombre = :ruta_nombre,
                    profundidad = :prof, es_default = :es_default, idestatus = :estatus
             WHERE id = :id"
        );

        try {
            $ok = $stmt->execute([
                ':id'          => $id,
                ':padre'       => $padreId,
                ':tipo'        => (int) $tipo['id'],
                ':codigo'      => $codigo,
                ':nombre'      => $nombre,
                ':ruta'        => $ruta,
                ':ruta_nombre' => $rutaNombre,
                ':prof'        => $profundidad,
                ':es_default'  => $esDefault,
                ':estatus'     => $idestatus,
            ]);
        } catch (PDOException $e) {
            if ($e->getCode() === '23000') {
                throw new RuntimeException("Ya existe una ubicacion con el codigo «{$codigo}» en este almacen.");
            }
            throw $e;
        }

        // Recalcular rutas de los descendientes si cambio la ruta o el nombre.
        if ($ruta !== (string) $actual['ruta'] || $rutaNombre !== (string) ($actual['ruta_nombre'] ?? '')) {
            self::recalcularHijos($id, $ruta, $profundidad, $rutaNombre);
        }

        return $ok;
    }

    /**
     * Sugiere codigo y nombre para una nueva ubicacion.
     * Se usa en el formulario para que el usuario no tenga que inventarlos.
     */
    public static function sugerir(int $almacenId, int $tipoId, ?int $padreId = null): array
    {
        if ($almacenId <= 0) throw new InvalidArgumentException('Debes indicar el almacen');
        $tipo = self::obtenerTipo($tipoId);
        if (!$tipo) throw new InvalidArgumentException('El tipo de ubicacion no existe');

        $padre = null;
        if ($padreId !== null && $padreId > 0) {
            $padre = self::obtenerPorId($padreId);
            if (!$padre) throw new InvalidArgumentException('La ubicacion padre no existe');
            if ((int) $padre['almacen_id'] !== $almacenId) {
                throw new InvalidArgumentException('La ubicacion padre pertenece a otro almacen');
            }
            if (self::esGeneralUbicacion($padre)) {
                throw new InvalidArgumentException('El nivel General no admite sububicaciones.');
            }
        }

        $db = Database::conectar();
        $sql = "SELECT COUNT(*) FROM ubicaciones
                WHERE almacen_id = :a AND idtipo_ubicacion = :t AND "
             . ($padreId ? 'padre_id = :p' : 'padre_id IS NULL');
        $params = [':a' => $almacenId, ':t' => $tipoId];
        if ($padreId) $params[':p'] = $padreId;
        $stmt = $db->prepare($sql);
        $stmt->execute($params);
        $siguiente = (int) $stmt->fetchColumn() + 1;

        $nombre = (string) $tipo['nombre'];
        if (!self::esGeneral($tipo)) {
            $nombre .= ' ' . $siguiente;
            // Evita sugerir un nombre ya usado entre hermanos.
            $existe = $db->prepare(
                "SELECT 1 FROM ubicaciones WHERE almacen_id = :a AND padre_id " . ($padreId ? '= :p' : 'IS NULL') . " AND nombre = :n LIMIT 1"
            );
            $intentos = 0;
            while ($intentos < 200) {
                $paramsNombre = [':a' => $almacenId, ':n' => $nombre];
                if ($padreId) $paramsNombre[':p'] = $padreId;
                $existe->execute($paramsNombre);
                if (!$existe->fetchColumn()) break;
                $siguiente++;
                $nombre = (string) $tipo['nombre'] . ' ' . $siguiente;
                $intentos++;
            }
        }

        return [
            'codigo'      => self::siguienteCodigo($almacenId, $tipo, $padreId),
            'nombre'      => $nombre,
            'ruta_nombre' => self::componerRutaNombre($padre, $nombre),
        ];
    }

    private static function recalcularHijos(int $padreId, string $rutaPadre, int $profundidadPadre, string $rutaNombrePadre): void
    {
        $db = Database::conectar();
        $stmt = $db->prepare("SELECT id, codigo, nombre FROM ubicaciones WHERE padre_id = :p");
        $stmt->execute([':p' => $padreId]);
        $hijos = $stmt->fetchAll();

        $upd = $db->prepare(
            "UPDATE ubicaciones SET ruta = :ruta, ruta_nombre = :ruta_nombre, profundidad = :prof WHERE id = :id"
        );
        foreach ($hijos as $h) {
            $ruta = $rutaPadre . '/' . $h['codigo'];
            $prof = $profundidadPadre + 1;
            $rutaNombre = $rutaNombrePadre !== ''
                ? $rutaNombrePadre . self::SEPARADOR_RUTA . $h['nombre']
                : (string) $h['nombre'];
            $upd->execute([
                ':ruta'        => $ruta,
                ':ruta_nombre' => $rutaNombre,
                ':prof'        => $prof,
                ':id'          => (int) $h['id'],
            ]);
            self::recalcularHijos((int) $h['id'], $ruta, $prof, $rutaNombre);
        }
    }

    public static function eliminar(int $id): bool
    {
        $db = Database::conectar();
        $actual = self::obtenerPorId($id);
        if (!$actual) {
            throw new InvalidArgumentException('Ubicacion no encontrada');
        }
        if ((int) ($actual['es_default'] ?? 0) === 1) {
            throw new RuntimeException('La ubicacion General del almacen no se puede desactivar.');
        }

        $vinculos = self::vinculos($id);
        if ($vinculos['hijos'] > 0 || $vinculos['inventario'] > 0 || $vinculos['preferida'] > 0) {
            throw new RuntimeException(
                "No se puede desactivar la ubicacion: tiene {$vinculos['hijos']} sububicacion(es), "
                . "{$vinculos['inventario']} registro(s) de inventario y {$vinculos['preferida']} referencia(s) como ubicacion preferida."
            );
        }

        $stmt = $db->prepare("UPDATE ubicaciones SET idestatus = 2 WHERE id = :id");
        return $stmt->execute([':id' => $id]);
    }

    /** Borrado fisico de una rama completa que no esta en uso (sin stock ni referencias). */
    public static function eliminarFisico(int $id): array
    {
        $db = Database::conectar();
        $db->beginTransaction();

        try {
            $actual = self::obtenerPorId($id);
            if (!$actual) {
                $db->rollBack();
                return ['ok' => false, 'codigo' => 404, 'error' => "Ubicacion #{$id} no encontrada"];
            }
            if ((int) ($actual['es_default'] ?? 0) === 1) {
                $db->rollBack();
                return [
                    'ok'     => false,
                    'codigo' => 409,
                    'error'  => 'La ubicacion General del almacen no se puede eliminar.',
                ];
            }

            $ids = self::idsSubarbol($id);
            if (!$ids) {
                $db->rollBack();
                return ['ok' => false, 'codigo' => 404, 'error' => "Ubicacion #{$id} no encontrada"];
            }

            $marcas = implode(',', array_fill(0, count($ids), '?'));
            $stmtUso = $db->prepare(
                "SELECT
                    (SELECT COUNT(*) FROM inventario WHERE ubicacion_id IN ({$marcas}) AND cantidad <> 0) AS stock,
                    (SELECT COUNT(*) FROM inventario WHERE ubicacion_id IN ({$marcas}) AND cantidad = 0) AS cero,
                    (SELECT COUNT(*) FROM producto_almacen WHERE ubicacion_preferida_id IN ({$marcas})) AS preferidas,
                    (SELECT COUNT(*) FROM ubicaciones WHERE id IN ({$marcas}) AND es_default = 1) AS predeterminadas"
            );
            $stmtUso->execute(array_merge($ids, $ids, $ids, $ids));
            $uso = $stmtUso->fetch() ?: [];

            $stock          = (int) ($uso['stock'] ?? 0);
            $cero           = (int) ($uso['cero'] ?? 0);
            $preferidas     = (int) ($uso['preferidas'] ?? 0);
            $predeterminadas = (int) ($uso['predeterminadas'] ?? 0);

            if ($stock > 0 || $preferidas > 0 || $predeterminadas > 0) {
                $db->rollBack();
                $detalles = [];
                if ($stock > 0) $detalles[] = "{$stock} registro(s) con stock";
                if ($preferidas > 0) $detalles[] = "{$preferidas} referencia(s) como ubicacion preferida";
                if ($predeterminadas > 0) $detalles[] = 'la ubicacion General predeterminada';
                return [
                    'ok'     => false,
                    'codigo' => 409,
                    'error'  => 'No se puede eliminar la rama: incluye ' . implode(', ', $detalles) . '.',
                ];
            }

            // Los registros de inventario en cero no representan uso real: se limpian con la rama.
            if ($cero > 0) {
                $stmtCero = $db->prepare(
                    "DELETE FROM inventario WHERE ubicacion_id IN ({$marcas}) AND cantidad = 0"
                );
                $stmtCero->execute($ids);
            }

            // Se eliminan los hijos primero para respetar la llave foranea padre_id.
            $stmtDel = $db->prepare("DELETE FROM ubicaciones WHERE id = ?");
            foreach ($ids as $uid) {
                $stmtDel->execute([(int) $uid]);
            }

            $db->commit();

            return [
                'ok'              => true,
                'eliminadas'      => count($ids),
                'inventario_cero' => $cero,
            ];
        } catch (Throwable $e) {
            if ($db->inTransaction()) {
                $db->rollBack();
            }
            return [
                'ok'     => false,
                'codigo' => 409,
                'error'  => 'No se pudo eliminar la rama porque tiene registros vinculados.',
            ];
        }
    }

    /** IDs de la ubicacion y todos sus descendientes, ordenados de hijos a padres. */
    private static function idsSubarbol(int $id): array
    {
        $db = Database::conectar();
        $stmt = $db->prepare(
            "WITH RECURSIVE arbol AS (
                SELECT id, profundidad FROM ubicaciones WHERE id = :id
                UNION ALL
                SELECT u.id, u.profundidad
                FROM ubicaciones u
                JOIN arbol a ON u.padre_id = a.id
            )
            SELECT id FROM arbol ORDER BY profundidad DESC, id DESC"
        );
        $stmt->execute([':id' => $id]);
        return array_map('intval', $stmt->fetchAll(PDO::FETCH_COLUMN));
    }

    private static function vinculos(int $id): array
    {
        $db = Database::conectar();
        $stmt = $db->prepare(
            "SELECT
                (SELECT COUNT(*) FROM ubicaciones     WHERE padre_id = :u1) AS hijos,
                (SELECT COUNT(*) FROM inventario      WHERE ubicacion_id = :u2) AS inventario,
                (SELECT COUNT(*) FROM producto_almacen WHERE ubicacion_preferida_id = :u3) AS preferida"
        );
        $stmt->execute([':u1' => $id, ':u2' => $id, ':u3' => $id]);
        $v = $stmt->fetch() ?: [];
        return [
            'hijos'      => (int) ($v['hijos'] ?? 0),
            'inventario' => (int) ($v['inventario'] ?? 0),
            'preferida'  => (int) ($v['preferida'] ?? 0),
        ];
    }

    private static function esGeneral(array $tipo): bool
    {
        return strtoupper(trim((string) ($tipo['prefijo'] ?? ''))) === 'GEN'
            || strcasecmp(trim((string) ($tipo['nombre'] ?? '')), 'General') === 0;
    }

    /** Indica si una ubicacion concreta es del nivel General (nivel terminal). */
    private static function esGeneralUbicacion(array $ubicacion): bool
    {
        if ((int) ($ubicacion['es_default'] ?? 0) === 1) return true;
        $tipo = self::obtenerTipo((int) ($ubicacion['idtipo_ubicacion'] ?? 0));
        return $tipo !== null && self::esGeneral($tipo);
    }

    private static function existeGeneral(int $almacenId, ?int $excluirId = null): bool
    {
        $db = Database::conectar();
        $sql = "SELECT 1
                FROM ubicaciones u
                JOIN tipos_ubicacion t ON t.id = u.idtipo_ubicacion
                WHERE u.almacen_id = :a
                  AND (t.prefijo = 'GEN' OR t.nombre = 'General')";
        $params = [':a' => $almacenId];
        if ($excluirId !== null) {
            $sql .= " AND u.id <> :id";
            $params[':id'] = $excluirId;
        }
        $sql .= " LIMIT 1";
        $stmt = $db->prepare($sql);
        $stmt->execute($params);
        return (bool) $stmt->fetchColumn();
    }

    private static function hayDefault(int $almacenId, ?int $excluirId = null): bool
    {
        $db = Database::conectar();
        $sql = "SELECT 1 FROM ubicaciones WHERE almacen_id = :a AND es_default = 1";
        $params = [':a' => $almacenId];
        if ($excluirId !== null) {
            $sql .= " AND id <> :id";
            $params[':id'] = $excluirId;
        }
        $sql .= " LIMIT 1";
        $stmt = $db->prepare($sql);
        $stmt->execute($params);
        return (bool) $stmt->fetchColumn();
    }

    private static function esDescendiente(int $posibleDescendienteId, int $ancestroId): bool
    {
        $actual = self::obtenerPorId($posibleDescendienteId);
        $guard = 0;
        while ($actual && $guard < 100) {
            if ((int) $actual['id'] === $ancestroId) return true;
            if ($actual['padre_id'] === null) break;
            $actual = self::obtenerPorId((int) $actual['padre_id']);
            $guard++;
        }
        return false;
    }

    private static function componerRutaNombre(?array $padre, string $nombre): string
    {
        if (!$padre) return $nombre;
        $base = trim((string) ($padre['ruta_nombre'] ?? ''));
        if ($base === '') $base = (string) ($padre['ruta'] ?? '');
        return $base !== '' ? $base . self::SEPARADOR_RUTA . $nombre : $nombre;
    }

    private static function normalizarCodigo(string $codigo): string
    {
        $codigo = strtoupper(trim($codigo));
        $codigo = preg_replace('/\s+/', ' ', $codigo) ?? $codigo;
        return $codigo;
    }

    private static function verificarCodigoDisponible(int $almacenId, string $codigo, ?int $excluirId = null): void
    {
        $db = Database::conectar();
        $sql = "SELECT id FROM ubicaciones WHERE almacen_id = :a AND codigo = :c";
        $params = [':a' => $almacenId, ':c' => $codigo];
        if ($excluirId !== null) {
            $sql .= " AND id <> :id";
            $params[':id'] = $excluirId;
        }
        $sql .= " LIMIT 1";
        $stmt = $db->prepare($sql);
        $stmt->execute($params);
        if ($stmt->fetchColumn()) {
            throw new RuntimeException("Ya existe una ubicacion con el codigo «{$codigo}» en este almacen.");
        }
    }

    private static function siguienteCodigo(int $almacenId, array $tipo, ?int $padreId): string
    {
        $prefijo = strtoupper(trim((string) ($tipo['prefijo'] ?? '')));
        if ($prefijo === '') {
            $prefijo = strtoupper(preg_replace('/[^A-Za-z0-9]/', '', (string) ($tipo['nombre'] ?? '')) ?? '');
            $prefijo = substr($prefijo, 0, 3);
        }
        if ($prefijo === '') $prefijo = 'UBI';

        if (self::esGeneral($tipo)) {
            $base = 'GEN';
            if (!self::codigoExiste($almacenId, $base)) return $base;
            $prefijo = 'GEN';
        }

        $db = Database::conectar();
        $stmt = $db->prepare("SELECT codigo FROM ubicaciones WHERE almacen_id = :a AND codigo LIKE :p");
        $stmt->execute([':a' => $almacenId, ':p' => $prefijo . '%']);

        $max = 0;
        foreach ($stmt->fetchAll(PDO::FETCH_COLUMN) as $codigo) {
            if (preg_match('/^' . preg_quote($prefijo, '/') . '-(\d+)$/i', (string) $codigo, $m)) {
                $max = max($max, (int) $m[1]);
            }
        }

        $n = $max + 1;
        do {
            $candidato = $prefijo . '-' . str_pad((string) $n, 2, '0', STR_PAD_LEFT);
            $n++;
        } while (self::codigoExiste($almacenId, $candidato));

        return $candidato;
    }

    private static function codigoExiste(int $almacenId, string $codigo): bool
    {
        $db = Database::conectar();
        $stmt = $db->prepare("SELECT 1 FROM ubicaciones WHERE almacen_id = :a AND codigo = :c LIMIT 1");
        $stmt->execute([':a' => $almacenId, ':c' => $codigo]);
        return (bool) $stmt->fetchColumn();
    }
}
