# Guía única del módulo de Ubicaciones

> Documento de referencia del módulo. Reúne y ordena todas las decisiones tomadas:
> modelo de datos, escala de niveles, reglas de jerarquía, General, rutas, stock,
> operaciones, interfaz, reportes y API. Si algo contradice este documento, el
> código debe corregirse para volver a estos criterios.

---

## 1. Idea central

Una **ubicación** es un lugar físico dentro de un **almacén**. Las ubicaciones se
organizan en un **bosque de árboles**: cada almacén puede tener varias raíces y
cada raíz puede tener subniveles.

El **General** es una ubicación raíz especial, única y protegida por almacén. **No
es la raíz de todas las demás ubicaciones**: es una raíz independiente que sirve
como cajón por defecto para recibir stock cuando no se elige otra ubicación.

```
Almacén ALM02
├── General (GEN)                    raíz protegida, sin hijos
└── Zona A (ZONA-A)                  raíz normal
    └── Pasillo 1 (PAS-01)
        └── Estante 1 (EST-01)
            └── Nivel 1 (NIV-01)
                └── Posicion 1 (POS-01)
```

---

## 2. Glosario

| Término | Significado |
|---|---|
| **Almacén** | Depósito físico. Agrupa ubicaciones, inventario y productos por almacén. |
| **Nivel / tipo de ubicación** | Categoría física: General, Área, Zona, Sector, Pasillo, Estante, Nivel, Posición, Caja, Vitrina. |
| **Ubicación** | Registro concreto dentro de un almacén. Tiene padre, tipo, código, nombre y ruta. |
| **General** | Ubicación raíz única y protegida de cada almacén. Recibe el stock por defecto. |
| **Ruta técnica** | Códigos unidos por `/`. Ejemplo: `ZONA-A/PAS-01/EST-01`. |
| **Ruta legible** | Nombres unidos por ` › `. Ejemplo: `Zona A › Pasillo 1 › Estante 1`. |
| **Stock directo** | Unidades registradas exactamente en esa ubicación. |
| **Stock de subárbol** | Unidades de la ubicación más las de todos sus descendientes. |

---

## 3. Modelo de datos

### 3.1 `tipos_ubicacion`

Catálogo de niveles físicos.

| Campo | Uso |
|---|---|
| `id` | Identificador del nivel. |
| `nombre` | Nombre visible: General, Area, Zona, etc. |
| `idestatus` | 1 = activo, 2 = inactivo. |
| `orden` | Posición en la escala sugerida. General = 0. |
| `prefijo` | Prefijo para códigos automáticos: `GEN`, `ARE`, `ZON`, etc. |
| `descripcion` | Texto de ayuda en el formulario. |

### 3.2 `ubicaciones`

| Campo | Uso |
|---|---|
| `id` | Identificador de la ubicación. |
| `almacen_id` | Almacén al que pertenece. No se cambia al editar. |
| `padre_id` | Ubicación padre. `NULL` = raíz. |
| `idtipo_ubicacion` | Nivel físico. |
| `codigo` | Código único dentro del almacén. |
| `nombre` | Nombre visible. |
| `ruta` | Ruta técnica de códigos. Se recalcula al mover o renombrar. |
| `ruta_nombre` | Ruta legible de nombres. Se recalcula al mover o renombrar. |
| `profundidad` | 0 = raíz, 1 = hijo, 2 = nieto, etc. |
| `es_default` | 1 = General predeterminada del almacén. |
| `idestatus` | 1 = activa, 2 = inactiva. |

**Restricciones de base de datos**

- `UNIQUE (almacen_id, codigo)`: no se repite un código dentro del mismo almacén.
- `padre_id` referencia a `ubicaciones.id` con `ON DELETE RESTRICT`.
- `almacen_id` referencia a `almacenes.id` con `ON DELETE CASCADE`.

---

## 4. Escala de 10 niveles

El `orden` sugiere la secuencia física, pero **no se exige**. Puedes usar solo los
niveles que necesites y en el orden que necesites. La única excepción es General.

| Orden | Nivel | Prefijo | Descripción | ¿Terminal? |
|---:|---|---|---|---|
| 0 | **General** | `GEN` | Cajón por defecto del almacén | **Sí** |
| 1 | Área | `ARE` | Área o departamento | No |
| 2 | Zona | `ZON` | Zona dentro del área | No |
| 3 | Sector | `SEC` | Subdivisión de la zona | No |
| 4 | Pasillo | `PAS` | Pasillo de circulación | No |
| 5 | Estante | `EST` | Estantería o mueble | No |
| 6 | Nivel | `NIV` | Nivel o repisa | No |
| 7 | Posición | `POS` | Posición exacta | No |
| 8 | Caja | `CAJ` | Caja o contenedor | No |
| 9 | Vitrina | `VIT` | Vitrina o exhibición | No |

La escala se muestra siempre en ese orden, con **General primero**.

---

## 5. Reglas de jerarquía (unificadas)

### 5.1 Regla general: el orden se sugiere, no se bloquea

- Cualquier nivel puede ser raíz (`padre_id = NULL`).
- Cualquier nivel puede tener hijos, sin importar que su `orden` sea mayor o menor.
- No se exige que un Estante esté dentro de un Pasillo, ni que un Pasillo esté
  dentro de una Zona. La secuencia es una recomendación visual.
- Sí se impide crear ciclos: una ubicación no puede ser padre de sí misma ni de
  uno de sus ancestros.
- Sí se impide mezclar almacenes: el padre debe pertenecer al mismo almacén.

### 5.2 Regla especial: General es terminal y protegida

General es la excepción a la regla general. Mientras una ubicación sea General:

1. **Existe exactamente una por almacén.** Se crea automáticamente al crear el
   almacén.
2. **Siempre es raíz.** No puede tener `padre_id`.
3. **No admite subniveles.** Ninguna ubicación puede tener a General como padre.
4. **No se puede desactivar.**
5. **No se puede eliminar** (ni lógica ni físicamente).
6. **Tiene `es_default = 1`.**
7. **Aparece primero** en la escala y en el selector de niveles.
8. **Por defecto, código `GEN` y nombre `General`.**

La unicidad de General se valida en la aplicación (no hay un índice único de base
de datos sobre `es_default`).

La protección se aplica en el backend y en la interfaz:

- Crear una segunda General → `409 Ya existe una ubicacion General en este almacen.`
- Crear o mover un hijo dentro de General → `409 El nivel General no admite sububicaciones.`
- Poner padre a General → `400 El nivel General debe ser una ubicacion raiz, sin padre.`
- Desactivar o eliminar General → `409`.
- En el formulario, General aparece primero y queda deshabilitada como
  `General (ya existe)` al crear, si el almacén ya la tiene.
- El botón **Agregar dentro** queda deshabilitado en la fila General.
- Al elegir General, el campo **Ubicación padre** se deshabilita y se limpia.

### 5.3 Excepción controlada: convertir General en otro nivel

General puede **cambiar de nivel** mediante edición. Al hacerlo:

- Deja de ser General, por lo que `es_default` pasa a `0`.
- Deja de estar protegida: puede tener padre y puede tener hijos.
- Su stock y sus vínculos se conservan (el inventario apunta al `id`, no al tipo).
- El almacén queda sin General y se puede crear una nueva General.
- La interfaz muestra una advertencia antes de guardar.

Esto es el único mecanismo para "liberar" el cupo de General de un almacén.

### 5.4 Mover una ubicación o una rama

- Se puede cambiar el padre, el nivel, el código y el nombre.
- Al mover o renombrar, se recalculan `ruta`, `ruta_nombre` y `profundidad` de
  todos los descendientes.
- No se puede mover una ubicación dentro de sí misma ni de un descendiente.
- No se puede mover una ubicación a otro almacén.
- No se puede mover nada dentro de General.
- General no se puede mover dentro de otra ubicación.

---

## 6. Rutas

### 6.1 Ruta técnica (`ruta`)

- Se construye con los **códigos** unidos por `/`.
- No incluye el código del almacén; el almacén ya está en `almacen_id`.
- Ejemplo: `ZONA-A/PAS-01/EST-01`.
- Es única por almacén gracias a la unicidad del código.

### 6.2 Ruta legible (`ruta_nombre`)

- Se construye con los **nombres** unidos por ` › ` (U+203A).
- Ejemplo: `Zona A › Pasillo 1 › Estante 1`.
- Si `ruta_nombre` está vacío, la interfaz muestra `ruta` como respaldo.
- Es la ruta que se usa en tablas, selectores, movimientos y reportes.

### 6.3 Recalculación

Si cambia el código, el nombre o el padre de una ubicación, sus descendientes
actualizan automáticamente `ruta`, `ruta_nombre` y `profundidad`. No hay que
moverlos uno por uno.

---

## 7. Código y nombre automáticos

### 7.1 Código

- Se genera con el **prefijo del nivel** y un consecutivo: `PAS-01`, `EST-02`.
- General usa `GEN` sin consecutivo si está disponible.
- Es único por almacén.
- El usuario puede editarlo; el botón **Auto** vuelve a generarlo.

### 7.2 Nombre

- Se sugiere con el **nombre del nivel** y un consecutivo entre hermanos:
  `Pasillo 1`, `Pasillo 2`.
- General se sugiere como `General`.
- El sugeridor evita repetir nombres entre hermanos.
- El nombre **no** tiene restricción única en base de datos: el usuario puede
  repetirlo manualmente si lo necesita. El código sí es obligatorio y único.
- El usuario puede editarlo; el botón **Auto** vuelve a sugerirlo.

---

## 8. Stock e inventario

### 8.1 Dónde vive el stock

El stock real vive en `inventario`, por producto y por ubicación:

```
inventario (producto_id, ubicacion_id, cantidad, lote, fecha_vencimiento)
```

Las filas padre **no** almacenan stock agregado. La tabla de ubicaciones calcula:

- **Stock directo:** suma de `inventario.cantidad` de esa ubicación.
- **Stock de subárbol:** suma de la ubicación más todos sus descendientes.
- **Productos:** cantidad de productos distintos en el subárbol.

El subárbol se identifica por prefijo de `ruta`, respetando el almacén.

### 8.2 Filtro de inventario por ubicación

Cuando el usuario elige una ubicación en el módulo de inventario, el filtro
incluye **esa ubicación y todo su subárbol**. Así, elegir `Zona A` muestra el
stock de `Zona A`, `Pasillo 1`, `Estante 1`, etc.

### 8.3 Ubicación por defecto

Para recibir stock sin ubicación explícita se usa, en este orden:

1. La ubicación con `es_default = 1` (General).
2. La primera General activa.
3. La ubicación activa de menor profundidad.
4. La de menor `id`.

`Inventario::ubicacionDefault()` implementa esa prioridad.

### 8.4 Stock total del producto

`productos.stock` se mantiene como total cacheado y lo actualizan triggers a
partir de `inventario`. No se edita a mano desde ubicaciones.

---

## 9. Operaciones

### 9.1 Crear

- **Nueva Ubicación:** crea una raíz. El nivel inicial sugerido es el primero
  distinto de General (Área).
- **Agregar dentro:** crea un hijo de la fila seleccionada y sugiere el
  siguiente nivel por `orden`.
- El formulario pide almacén, nivel, padre (opcional), código y nombre.
- El almacén se elige al crear y no se puede cambiar después.
- Si el nivel es General, el padre se fuerza a `NULL`.
- Si el almacén ya tiene General, no se puede crear otra.

### 9.2 Editar / mover

- Se puede cambiar nivel, padre, código y nombre.
- El almacén no se cambia.
- Si se convierte la General en otro nivel, se muestra advertencia y deja de ser
  predeterminada.
- Si se intenta convertir otra ubicación en General y ya existe una, se rechaza.
- Los descendientes recalculan rutas y profundidad.

### 9.3 Desactivar / reactivar

**Desactivar** es un borrado lógico (`idestatus = 2`). Solo se permite si:

- No es General.
- No tiene subniveles.
- No tiene registros de inventario (aunque estén en cero).
- No es ubicación preferida de ningún producto.

**Reactivar** vuelve a `idestatus = 1`. Las ubicaciones inactivas se ocultan por
defecto; se ven con el filtro de estado o con `todos=1`.

### 9.4 Eliminar definitivamente (rama completa)

Es un borrado físico. Elimina la ubicación seleccionada **y todos sus
descendientes** en una sola transacción. Solo se permite si, en toda la rama:

- No hay stock distinto de cero.
- No hay referencias como ubicación preferida.
- No está incluida la General predeterminada.

Detalles:

- Los registros de inventario con **cantidad 0** no bloquean; se limpian junto
  con la rama y se informa cuántos se limpiaron.
- La General nunca se puede eliminar.
- El diálogo indica cuántas ubicaciones se eliminarán y distingue
  **Eliminar rama** de **Eliminar ubicación**.
- La tabla muestra cuántos subniveles tiene cada rama.
- Los movimientos históricos no bloquean el borrado; sus referencias de
  ubicación quedan en `NULL` por la llave foránea (`SET NULL`).

---

## 10. Interfaz

### 10.1 Escala y tabla

- La escala muestra los 10 niveles en orden, con General primero y resaltada.
- Texto de ayuda: *"General es el nivel base y no admite subniveles. Los demás
  niveles se sugieren, no se bloquean."*
- La tabla está indentada por `profundidad` y muestra:
  nombre, ruta legible, tipo, código, almacén, stock directo, stock de subárbol,
  productos, estado y acciones.
- Cada fila indica cuántos subniveles tiene.
- General se marca como **Predeterminada**.

### 10.2 Formulario

- **Nivel:** General primero; deshabilitada como `General (ya existe)` al crear
  si el almacén ya la tiene. Al editar se permite seleccionarla.
- **Ubicación padre:** se deshabilita y limpia si el nivel es General. No lista
  ubicaciones General.
- **Vista previa:** muestra `Almacén › ruta del padre › nombre`.
- **Código y nombre:** sugeridos automáticamente, editables, con botón **Auto**.
- **Advertencia:** al convertir una General en otro nivel.

### 10.3 Selector reutilizable

`SelectorUbicacion` se usa en inventario, productos y presentaciones:

- Ordena por ruta.
- Indenta con `— ` repetido según `profundidad`.
- Muestra la ruta legible.
- Opcionalmente muestra el stock.

---

## 11. Reportes y exportaciones

- **Reporte de Ubicaciones** (módulo Ubicaciones → Excel/PDF).
- **Stock por Ubicación** (Panel de Reportes → Excel/PDF).
- Ambos muestran la jerarquía con la misma indentación del selector:
  `— — — Ubicación`.
- El orden es jerárquico por ruta, así que padres e hijos quedan agrupados.
- En pantalla, la tabla de Stock por Ubicación también usa esa indentación.

---

## 12. API

| Método | Ruta | Descripción |
|---|---|---|
| `GET` | `?url=ubicaciones` | Lista. Parámetros: `almacen`, `q`, `tipo`, `estatus`, `todos=1`. |
| `GET` | `?url=ubicaciones/tipos` | Niveles ordenados por `orden`. |
| `GET` | `?url=ubicaciones/sugerir` | Sugiere código y nombre. Parámetros: `almacen`, `tipo`, `padre` (opcional). |
| `GET` | `?url=ubicaciones/{id}` | Detalle. |
| `POST` | `?url=ubicaciones` | Crea. |
| `PUT` | `?url=ubicaciones/{id}` | Actualiza / mueve / convierte. |
| `DELETE` | `?url=ubicaciones/{id}` | Desactiva (borrado lógico). |
| `DELETE` | `?url=ubicaciones/{id}&fisico=1` | Elimina la rama completa (borrado físico). |

**Códigos de error**

- `400`: datos inválidos, padre inexistente, General con padre, sugerencia con
  padre General.
- `404`: ubicación no encontrada.
- `409`: conflicto de negocio (General duplicada, subnivel dentro de General,
  código repetido, rama con stock o referencias, desactivación no permitida).
- `500`: error inesperado.

---

## 13. Invariantes (checklist)

- [ ] Cada almacén tiene como máximo una General.
- [ ] General siempre es raíz.
- [ ] General nunca tiene hijos.
- [ ] General no se desactiva ni se elimina.
- [ ] Ninguna ubicación tiene a General como padre.
- [ ] No hay ciclos en el árbol.
- [ ] El padre pertenece al mismo almacén.
- [ ] El código es único por almacén.
- [ ] `ruta` y `ruta_nombre` de los descendientes se recalculan al mover o
      renombrar.
- [ ] El stock real vive en `inventario`, no en las filas padre.
- [ ] El filtro de inventario por ubicación incluye su subárbol.
- [ ] El borrado físico de una rama solo ocurre si no hay stock ni referencias.
- [ ] Los reportes y selectores muestran la jerarquía indentada.

---

## 14. Qué NO hace el módulo

Para evitar confusiones:

- **No** exige una secuencia estricta de niveles. El `orden` es una sugerencia.
- **No** guarda stock agregado en las ubicaciones padre.
- **No** permite más de una General por almacén.
- **No** permite subniveles dentro de General.
- **No** permite eliminar ubicaciones con stock real o referencias en uso.
- **No** permite cambiar una ubicación de almacén al editarla.
- **No** convierte a General en la raíz de todas las demás ubicaciones: es una
  raíz independiente.

---

## 15. Flujo recomendado

1. Crear el almacén. Se crea automáticamente su General protegida.
2. Crear las raíces normales necesarias (por ejemplo, Zona A, Zona B).
3. Usar **Agregar dentro** para construir los subniveles.
4. Asignar productos e inventario a las ubicaciones hoja.
5. Revisar el **Stock por Ubicación** para ver directos y subárboles.
6. Cuando una rama ya no se use, eliminarla con **Eliminar rama**.
7. Si se necesita reutilizar el cupo de General, convertir la General actual en
   otro nivel y crear una nueva General.

---

## 16. Resumen de decisiones unificadas

| Tema | Decisión |
|---|---|
| Modelo | Árbol de ubicaciones por almacén, con `padre_id`, `ruta`, `ruta_nombre`, `profundidad`. |
| Escala | 10 niveles ordenados; el orden se sugiere, no se impone. |
| General | Una por almacén, raíz, terminal, protegida, `es_default = 1`. |
| General y jerarquía | No es la raíz global; es una raíz independiente sin hijos. |
| Conversión | General puede pasar a otro nivel; entonces deja de estar protegida. |
| Códigos | Prefijo + consecutivo (`PAS-01`); único por almacén. |
| Nombres | Sugeridos por nivel y consecutivo; editables; no únicos por BD. |
| Rutas | Técnica con `/`; legible con ` › `; se recalculan en cascada. |
| Stock | Vive en `inventario`; se muestra directo y de subárbol. |
| Filtro de inventario | Incluye la ubicación y todo su subárbol. |
| Desactivar | Lógico; solo hojas sin inventario ni referencias; General nunca. |
| Eliminar | Físico de rama completa; solo sin stock real ni referencias; limpia ceros. |
| Reportes | Indentación con `— ` según `profundidad`, igual que el selector. |
| Interfaz | General primero; padre deshabilitado para General; “Agregar dentro” bloqueado en General. |
