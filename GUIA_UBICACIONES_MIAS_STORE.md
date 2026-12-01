# Guía única del módulo de Ubicaciones

<<<<<<< HEAD
=======
<<<<<<< HEAD
>>>>>>> 3d6692d0aba4fe922151610bb9ae8cb4c6176f14
> Documento de referencia del módulo. Reúne las decisiones vigentes sobre modelo
> de datos, niveles, General, rutas, stock, operaciones, interfaz, reportes, API
> y migración. Si algo contradice este documento, el código debe corregirse para
> volver a estos criterios.
<<<<<<< HEAD
=======
=======
> Documento de referencia del módulo. Reúne y ordena todas las decisiones tomadas:
> modelo de datos, escala de niveles, reglas de jerarquía, General, rutas, stock,
> operaciones, interfaz, reportes y API. Si algo contradice este documento, el
> código debe corregirse para volver a estos criterios.
>>>>>>> dbdc817ab224e91aa2e751d3ea147cea95030883
>>>>>>> 3d6692d0aba4fe922151610bb9ae8cb4c6176f14

---

## 1. Idea central

<<<<<<< HEAD
=======
<<<<<<< HEAD
>>>>>>> 3d6692d0aba4fe922151610bb9ae8cb4c6176f14
Una **ubicación** es una dirección física completa dentro de un **almacén**.

Cada fila de `ubicaciones` representa **una sola ubicación** y guarda un campo
independiente por cada nivel:

```
general · area · zona · sector · pasillo · estante · nivel · posicion · caja · vitrina
```

**No hay árbol, ni `padre_id`, ni subniveles.** Una ubicación no contiene a otra:
las ubicaciones más específicas son filas independientes que comparten un prefijo
de ruta.

```
Almacén ALM02
├── General                       (fila con general = "General")
├── Zona A                        (fila con area = "Zona A")
├── Zona A / Pasillo 1            (fila con area = "Zona A", zona = "Pasillo 1")
└── Zona A / Pasillo 1 / Estante 1
```

La **General** es un nivel terminal y exclusivo: sirve como cajón por defecto para
recibir stock cuando no se elige otra ubicación. No es la raíz de las demás.

<<<<<<< HEAD
=======
=======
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

>>>>>>> dbdc817ab224e91aa2e751d3ea147cea95030883
>>>>>>> 3d6692d0aba4fe922151610bb9ae8cb4c6176f14
---

## 2. Glosario

| Término | Significado |
|---|---|
<<<<<<< HEAD
=======
<<<<<<< HEAD
>>>>>>> 3d6692d0aba4fe922151610bb9ae8cb4c6176f14
| **Almacén** | Depósito físico. Agrupa ubicaciones, inventario y productos. |
| **Nivel** | Campo físico: General, Área, Zona, Sector, Pasillo, Estante, Nivel, Posición, Caja, Vitrina. |
| **Ubicación** | Fila concreta con sus campos de nivel, código, nombre, ruta y tipo. |
| **General** | Ubicación única y protegida de cada almacén. Nivel terminal. |
| **Ruta** | Valores de los niveles llenos unidos por `/`. Ejemplo: `Zona A/Pasillo 1/Estante 1`. |
| **Ruta legible** | Los mismos valores unidos por ` › `. Ejemplo: `Zona A › Pasillo 1 › Estante 1`. |
| **Stock directo** | Unidades registradas exactamente en esa ubicación. |
| **Stock acumulado** | Unidades de esa ruta más las de todas las rutas más específicas que empiezan por ella. |
<<<<<<< HEAD
=======
=======
| **Almacén** | Depósito físico. Agrupa ubicaciones, inventario y productos por almacén. |
| **Nivel / tipo de ubicación** | Categoría física: General, Área, Zona, Sector, Pasillo, Estante, Nivel, Posición, Caja, Vitrina. |
| **Ubicación** | Registro concreto dentro de un almacén. Tiene padre, tipo, código, nombre y ruta. |
| **General** | Ubicación raíz única y protegida de cada almacén. Recibe el stock por defecto. |
| **Ruta técnica** | Códigos unidos por `/`. Ejemplo: `ZONA-A/PAS-01/EST-01`. |
| **Ruta legible** | Nombres unidos por ` › `. Ejemplo: `Zona A › Pasillo 1 › Estante 1`. |
| **Stock directo** | Unidades registradas exactamente en esa ubicación. |
| **Stock de subárbol** | Unidades de la ubicación más las de todos sus descendientes. |
>>>>>>> dbdc817ab224e91aa2e751d3ea147cea95030883
>>>>>>> 3d6692d0aba4fe922151610bb9ae8cb4c6176f14

---

## 3. Modelo de datos

### 3.1 `tipos_ubicacion`

Catálogo de niveles físicos.

| Campo | Uso |
|---|---|
| `id` | Identificador del nivel. |
| `nombre` | Nombre visible: General, Area, Zona, etc. |
| `idestatus` | 1 = activo, 2 = inactivo. |
<<<<<<< HEAD
=======
<<<<<<< HEAD
>>>>>>> 3d6692d0aba4fe922151610bb9ae8cb4c6176f14
| `orden` | Posición en la escala. General = 0. |
| `prefijo` | Prefijo de códigos: `GEN`, `ARE`, `ZON`, etc. |
| `descripcion` | Texto de ayuda en el formulario. |

`Ubicacion::tipos()` agrega el campo `campo`, que indica la columna plana que le
corresponde a cada tipo (`general`, `area`, `zona`, …).

<<<<<<< HEAD
=======
=======
| `orden` | Posición en la escala sugerida. General = 0. |
| `prefijo` | Prefijo para códigos automáticos: `GEN`, `ARE`, `ZON`, etc. |
| `descripcion` | Texto de ayuda en el formulario. |

>>>>>>> dbdc817ab224e91aa2e751d3ea147cea95030883
>>>>>>> 3d6692d0aba4fe922151610bb9ae8cb4c6176f14
### 3.2 `ubicaciones`

| Campo | Uso |
|---|---|
<<<<<<< HEAD
=======
<<<<<<< HEAD
>>>>>>> 3d6692d0aba4fe922151610bb9ae8cb4c6176f14
| `id` | Identificador de la ubicación. El inventario y las referencias apuntan aquí. |
| `almacen_id` | Almacén al que pertenece. No se cambia al editar. |
| `general` | Valor del nivel General. Si no está vacío, los demás niveles deben estar vacíos. |
| `area` | Valor del nivel Área. Primer nivel de una ubicación normal. |
| `zona` | Valor del nivel Zona. |
| `sector` | Valor del nivel Sector. |
| `pasillo` | Valor del nivel Pasillo. |
| `estante` | Valor del nivel Estante. |
| `nivel` | Valor del nivel Nivel. |
| `posicion` | Valor del nivel Posición. |
| `caja` | Valor del nivel Caja. |
| `vitrina` | Valor del nivel Vitrina. |
| `idtipo_ubicacion` | Tipo del nivel más profundo lleno. |
| `codigo` | Código único dentro del almacén. |
| `nombre` | Valor del nivel más profundo lleno. |
| `ruta` | Valores llenos unidos por `/`. |
| `ruta_nombre` | Valores llenos unidos por ` › `. |
| `profundidad` | 0 = General, 1 = Área, 2 = Zona, … 9 = Vitrina. |
<<<<<<< HEAD
=======
=======
| `id` | Identificador de la ubicación. |
| `almacen_id` | Almacén al que pertenece. No se cambia al editar. |
| `padre_id` | Ubicación padre. `NULL` = raíz. |
| `idtipo_ubicacion` | Nivel físico. |
| `codigo` | Código único dentro del almacén. |
| `nombre` | Nombre visible. |
| `ruta` | Ruta técnica de códigos. Se recalcula al mover o renombrar. |
| `ruta_nombre` | Ruta legible de nombres. Se recalcula al mover o renombrar. |
| `profundidad` | 0 = raíz, 1 = hijo, 2 = nieto, etc. |
>>>>>>> dbdc817ab224e91aa2e751d3ea147cea95030883
>>>>>>> 3d6692d0aba4fe922151610bb9ae8cb4c6176f14
| `es_default` | 1 = General predeterminada del almacén. |
| `idestatus` | 1 = activa, 2 = inactiva. |

**Restricciones de base de datos**

<<<<<<< HEAD
=======
<<<<<<< HEAD
>>>>>>> 3d6692d0aba4fe922151610bb9ae8cb4c6176f14
- `UNIQUE (almacen_id, codigo)`: no se repite un código dentro del almacén.
- `UNIQUE (almacen_id, general, area, zona, sector, pasillo, estante, nivel, posicion, caja, vitrina)`:
  no se repite una ruta dentro del almacén.
- `almacen_id` referencia a `almacenes.id` con `ON DELETE CASCADE`.
- `ruta` y `ruta_nombre` son `varchar(600)` porque una ruta puede combinar hasta
  9 niveles de 60 caracteres.

La unicidad de ruta también se valida en PHP antes de insertar o actualizar.
<<<<<<< HEAD
=======
=======
- `UNIQUE (almacen_id, codigo)`: no se repite un código dentro del mismo almacén.
- `padre_id` referencia a `ubicaciones.id` con `ON DELETE RESTRICT`.
- `almacen_id` referencia a `almacenes.id` con `ON DELETE CASCADE`.
>>>>>>> dbdc817ab224e91aa2e751d3ea147cea95030883
>>>>>>> 3d6692d0aba4fe922151610bb9ae8cb4c6176f14

---

## 4. Escala de 10 niveles

<<<<<<< HEAD
=======
<<<<<<< HEAD
>>>>>>> 3d6692d0aba4fe922151610bb9ae8cb4c6176f14
| Orden | Nivel | Campo | Prefijo | ¿Terminal? |
|---:|---|---|---|---|
| 0 | **General** | `general` | `GEN` | **Sí, exclusivo** |
| 1 | Área | `area` | `ARE` | No |
| 2 | Zona | `zona` | `ZON` | No |
| 3 | Sector | `sector` | `SEC` | No |
| 4 | Pasillo | `pasillo` | `PAS` | No |
| 5 | Estante | `estante` | `EST` | No |
| 6 | Nivel | `nivel` | `NIV` | No |
| 7 | Posición | `posicion` | `POS` | No |
| 8 | Caja | `caja` | `CAJ` | No |
| 9 | Vitrina | `vitrina` | `VIT` | No |
<<<<<<< HEAD
=======
=======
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
>>>>>>> dbdc817ab224e91aa2e751d3ea147cea95030883
>>>>>>> 3d6692d0aba4fe922151610bb9ae8cb4c6176f14

La escala se muestra siempre en ese orden, con **General primero**.

---

<<<<<<< HEAD
=======
<<<<<<< HEAD
>>>>>>> 3d6692d0aba4fe922151610bb9ae8cb4c6176f14
## 5. Reglas de niveles

### 5.1 General es terminal y exclusivo

Mientras una ubicación tenga `general <> ''`:

1. **Existe como máximo una por almacén.**
2. **No puede combinarse con otros niveles.** Todos los demás campos deben estar vacíos.
3. **No se puede desactivar.**
4. **No se puede eliminar** (ni lógica ni físicamente).
5. **No puede convertirse en otro nivel.** Una vez creada, la General del almacén permanece como General.
6. **Tiene `es_default = 1` y `profundidad = 0`.**
7. **Aparece primero** en la escala y en el selector de niveles.
<<<<<<< HEAD
=======
=======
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
>>>>>>> dbdc817ab224e91aa2e751d3ea147cea95030883
>>>>>>> 3d6692d0aba4fe922151610bb9ae8cb4c6176f14

La protección se aplica en el backend y en la interfaz:

- Crear una segunda General → `409 Ya existe una ubicacion General en este almacen.`
<<<<<<< HEAD
=======
<<<<<<< HEAD
>>>>>>> 3d6692d0aba4fe922151610bb9ae8cb4c6176f14
- Enviar General junto con otro nivel → `400 El nivel General no puede combinarse con otros niveles.`
- Desactivar o eliminar General → `409`.
- En el asistente, la opción **General** aparece deshabilitada como
  `General (ya existe)` cuando el almacén ya la tiene.
- El botón **“+”** queda deshabilitado en la fila General.

### 5.2 Niveles normales: en orden y sin huecos

Los niveles normales se llenan **en orden desde Área** hasta el nivel final elegido:

- Si hay Zona, debe haber Área.
- Si hay Sector, debe haber Área y Zona.
- Y así sucesivamente hasta Vitrina.

El backend rechaza huecos con:

```
400 Completa los niveles en orden: falta <Nivel>.
```

Una ubicación normal debe tener al menos `area`.

### 5.3 Derivados

A partir de los campos llenos se calculan:

| Derivado | Regla |
|---|---|
| `nombre` | Valor del nivel más profundo lleno. |
| `idtipo_ubicacion` | Tipo correspondiente a ese nivel más profundo. |
| `profundidad` | 0 General; 1 Área; 2 Zona; … 9 Vitrina. |
| `ruta` | Valores llenos en orden, unidos por `/`. |
| `ruta_nombre` | Valores llenos en orden, unidos por ` › `. |
| `es_default` | 1 solo si es General. |

Los valores se limpian: se recortan, se colapsan espacios y se reemplazan `/` y
`›` internos por `-` para no romper la ruta. Cada valor admite hasta 60 caracteres.

### 5.4 Editar la estructura

Al editar se puede:

- Cambiar el nivel final (agregar o quitar niveles), salvo en una General.
- Cambiar cualquier valor de nivel.
- Cambiar el código.

Una **General no puede cambiar de nivel**: el asistente omite el paso de nivel y
solo permite editar su valor, su código y su estado. Así el almacén nunca queda
sin General.

El inventario y las referencias siguen ligados al `id`, por lo que **editar la
ruta no mueve stock**. Si se cambia el nivel final, se recalculan nombre, tipo,
profundidad y rutas.
<<<<<<< HEAD
=======
=======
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
>>>>>>> dbdc817ab224e91aa2e751d3ea147cea95030883
>>>>>>> 3d6692d0aba4fe922151610bb9ae8cb4c6176f14

---

## 6. Rutas

<<<<<<< HEAD
=======
<<<<<<< HEAD
>>>>>>> 3d6692d0aba4fe922151610bb9ae8cb4c6176f14
### 6.1 Ruta (`ruta`)

- Se construye con los **valores** de los niveles llenos, unidos por `/`.
- No incluye el almacén; el almacén ya está en `almacen_id`.
- Ejemplo: `Zona A/Pasillo 1/Estante 1`.

### 6.2 Ruta legible (`ruta_nombre`)

- Se construye con los **mismos valores**, unidos por ` › ` (U+203A).
<<<<<<< HEAD
=======
=======
### 6.1 Ruta técnica (`ruta`)

- Se construye con los **códigos** unidos por `/`.
- No incluye el código del almacén; el almacén ya está en `almacen_id`.
- Ejemplo: `ZONA-A/PAS-01/EST-01`.
- Es única por almacén gracias a la unicidad del código.

### 6.2 Ruta legible (`ruta_nombre`)

- Se construye con los **nombres** unidos por ` › ` (U+203A).
>>>>>>> dbdc817ab224e91aa2e751d3ea147cea95030883
>>>>>>> 3d6692d0aba4fe922151610bb9ae8cb4c6176f14
- Ejemplo: `Zona A › Pasillo 1 › Estante 1`.
- Si `ruta_nombre` está vacío, la interfaz muestra `ruta` como respaldo.
- Es la ruta que se usa en tablas, selectores, movimientos y reportes.

<<<<<<< HEAD
=======
<<<<<<< HEAD
>>>>>>> 3d6692d0aba4fe922151610bb9ae8cb4c6176f14
### 6.3 Relación entre rutas

Una ruta es **más específica** que otra cuando sus valores llenos coinciden en los
primeros niveles y agrega al menos un nivel más:

```
Zona A
Zona A/Pasillo 1
Zona A/Pasillo 1/Estante 1
```

Son ubicaciones independientes: no existe una relación padre/hijo en la base de
datos.

---

## 7. Código y nombre

### 7.1 Código

- Se genera con el **prefijo del nivel final** y un consecutivo: `PAS-01`, `EST-02`.
- General usa `GEN` si está disponible; si no, `GEN-02`, `GEN-03`, etc.
<<<<<<< HEAD
=======
=======
### 6.3 Recalculación

Si cambia el código, el nombre o el padre de una ubicación, sus descendientes
actualizan automáticamente `ruta`, `ruta_nombre` y `profundidad`. No hay que
moverlos uno por uno.

---

## 7. Código y nombre automáticos

### 7.1 Código

- Se genera con el **prefijo del nivel** y un consecutivo: `PAS-01`, `EST-02`.
- General usa `GEN` sin consecutivo si está disponible.
>>>>>>> dbdc817ab224e91aa2e751d3ea147cea95030883
>>>>>>> 3d6692d0aba4fe922151610bb9ae8cb4c6176f14
- Es único por almacén.
- El usuario puede editarlo; el botón **Auto** vuelve a generarlo.

### 7.2 Nombre

<<<<<<< HEAD
- **No se sugiere**: cada nivel lo escribe el usuario.
- El `nombre` de la ubicación es el valor del nivel más profundo.
- No tiene restricción única; el código sí es obligatorio y único.
=======
<<<<<<< HEAD
- **No se sugiere**: cada nivel lo escribe el usuario.
- El `nombre` de la ubicación es el valor del nivel más profundo.
- No tiene restricción única; el código sí es obligatorio y único.
=======
- Se sugiere con el **nombre del nivel** y un consecutivo entre hermanos:
  `Pasillo 1`, `Pasillo 2`.
- General se sugiere como `General`.
- El sugeridor evita repetir nombres entre hermanos.
- El nombre **no** tiene restricción única en base de datos: el usuario puede
  repetirlo manualmente si lo necesita. El código sí es obligatorio y único.
- El usuario puede editarlo; el botón **Auto** vuelve a sugerirlo.
>>>>>>> dbdc817ab224e91aa2e751d3ea147cea95030883
>>>>>>> 3d6692d0aba4fe922151610bb9ae8cb4c6176f14

---

## 8. Stock e inventario

### 8.1 Dónde vive el stock

El stock real vive en `inventario`, por producto y por ubicación:

```
inventario (producto_id, ubicacion_id, cantidad, lote, fecha_vencimiento)
```

<<<<<<< HEAD
=======
<<<<<<< HEAD
>>>>>>> 3d6692d0aba4fe922151610bb9ae8cb4c6176f14
Las ubicaciones no almacenan stock agregado. El listado calcula:

- **Stock directo:** suma de `inventario.cantidad` de esa ubicación.
- **Stock acumulado:** suma de las ubicaciones cuya ruta coincide con el prefijo
  de esta (incluyéndola).
- **Productos acumulados:** productos distintos en ese conjunto.

El conjunto se identifica comparando los campos de nivel: para cada campo lleno en
la ubicación consultada, la otra ubicación debe tener el mismo valor; los campos
vacíos de la consultada funcionan como comodín.
<<<<<<< HEAD
=======
=======
Las filas padre **no** almacenan stock agregado. La tabla de ubicaciones calcula:

- **Stock directo:** suma de `inventario.cantidad` de esa ubicación.
- **Stock de subárbol:** suma de la ubicación más todos sus descendientes.
- **Productos:** cantidad de productos distintos en el subárbol.

El subárbol se identifica por prefijo de `ruta`, respetando el almacén.
>>>>>>> dbdc817ab224e91aa2e751d3ea147cea95030883
>>>>>>> 3d6692d0aba4fe922151610bb9ae8cb4c6176f14

### 8.2 Filtro de inventario por ubicación

Cuando el usuario elige una ubicación en el módulo de inventario, el filtro
<<<<<<< HEAD
incluye **esa ubicación y las rutas más específicas que empiezan por ella**. Así,
elegir `Zona A` muestra el stock de `Zona A`, `Zona A/Pasillo 1`,
`Zona A/Pasillo 1/Estante 1`, etc.
=======
<<<<<<< HEAD
incluye **esa ubicación y las rutas más específicas que empiezan por ella**. Así,
elegir `Zona A` muestra el stock de `Zona A`, `Zona A/Pasillo 1`,
`Zona A/Pasillo 1/Estante 1`, etc.
=======
incluye **esa ubicación y todo su subárbol**. Así, elegir `Zona A` muestra el
stock de `Zona A`, `Pasillo 1`, `Estante 1`, etc.
>>>>>>> dbdc817ab224e91aa2e751d3ea147cea95030883
>>>>>>> 3d6692d0aba4fe922151610bb9ae8cb4c6176f14

### 8.3 Ubicación por defecto

Para recibir stock sin ubicación explícita se usa, en este orden:

1. La ubicación con `es_default = 1` (General).
2. La primera General activa.
<<<<<<< HEAD
3. La ubicación activa de menor `profundidad`.
=======
<<<<<<< HEAD
3. La ubicación activa de menor `profundidad`.
=======
3. La ubicación activa de menor profundidad.
>>>>>>> dbdc817ab224e91aa2e751d3ea147cea95030883
>>>>>>> 3d6692d0aba4fe922151610bb9ae8cb4c6176f14
4. La de menor `id`.

`Inventario::ubicacionDefault()` implementa esa prioridad.

### 8.4 Stock total del producto

`productos.stock` se mantiene como total cacheado y lo actualizan triggers a
partir de `inventario`. No se edita a mano desde ubicaciones.

---

## 9. Operaciones

<<<<<<< HEAD
=======
<<<<<<< HEAD
>>>>>>> 3d6692d0aba4fe922151610bb9ae8cb4c6176f14
### 9.1 Crear con el asistente

El botón **Nueva Ubicación** abre un asistente por pasos:

1. **Almacén** (solo al crear).
2. **Nivel final**: ¿hasta qué nivel llega la ubicación?
3. **Un dato por nivel**, desde Área hasta el nivel final elegido. Si el nivel
   final es General, solo se pide el valor de General.
4. **Código y resumen**: código sugerido, ruta completa y chips por nivel.

Reglas del asistente:

- No deja avanzar si falta el dato del paso actual.
- Al cambiar el nivel final, limpia los niveles que ya no corresponden.
- Muestra una vista previa de la ruta en cada paso.
- General aparece deshabilitada si el almacén ya tiene una.

### 9.2 Crear una ubicación más específica

El botón **“+”** de una fila **no crea un subnivel**. Abre el asistente con la
ruta de esa fila precargada y propone el siguiente nivel, para crear una ubicación
**independiente** más específica.

- No aparece habilitado en General.
- No aparece habilitado si la fila ya está en Vitrina (`profundidad = 9`).

### 9.3 Editar

- Se puede cambiar el nivel final, los valores, el código y el estado.
- El almacén no se cambia.
- Una General no puede cambiar de nivel; solo se edita su valor, su código y su estado.
- Si se convierte una ubicación normal en General y ya existe una, se rechaza.
- Editar la ruta no mueve inventario: los vínculos apuntan al `id`.

### 9.4 Desactivar / reactivar
<<<<<<< HEAD
=======
=======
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
>>>>>>> dbdc817ab224e91aa2e751d3ea147cea95030883
>>>>>>> 3d6692d0aba4fe922151610bb9ae8cb4c6176f14

**Desactivar** es un borrado lógico (`idestatus = 2`). Solo se permite si:

- No es General.
<<<<<<< HEAD
- No tiene registros de inventario.
=======
<<<<<<< HEAD
- No tiene registros de inventario.
=======
- No tiene subniveles.
- No tiene registros de inventario (aunque estén en cero).
>>>>>>> dbdc817ab224e91aa2e751d3ea147cea95030883
>>>>>>> 3d6692d0aba4fe922151610bb9ae8cb4c6176f14
- No es ubicación preferida de ningún producto.

**Reactivar** vuelve a `idestatus = 1`. Las ubicaciones inactivas se ocultan por
defecto; se ven con el filtro de estado o con `todos=1`.

<<<<<<< HEAD
=======
<<<<<<< HEAD
>>>>>>> 3d6692d0aba4fe922151610bb9ae8cb4c6176f14
### 9.5 Eliminar definitivamente

Es un borrado físico de **una sola fila**. Solo se permite si:

- No es General.
- No tiene stock distinto de cero.
- No es ubicación preferida de ningún producto.
<<<<<<< HEAD
=======
=======
### 9.4 Eliminar definitivamente (rama completa)

Es un borrado físico. Elimina la ubicación seleccionada **y todos sus
descendientes** en una sola transacción. Solo se permite si, en toda la rama:

- No hay stock distinto de cero.
- No hay referencias como ubicación preferida.
- No está incluida la General predeterminada.
>>>>>>> dbdc817ab224e91aa2e751d3ea147cea95030883
>>>>>>> 3d6692d0aba4fe922151610bb9ae8cb4c6176f14

Detalles:

- Los registros de inventario con **cantidad 0** no bloquean; se limpian junto
<<<<<<< HEAD
  con la ubicación y se informa cuántos se limpiaron.
- No elimina otras ubicaciones que compartan el prefijo de ruta.
=======
<<<<<<< HEAD
  con la ubicación y se informa cuántos se limpiaron.
- No elimina otras ubicaciones que compartan el prefijo de ruta.
=======
  con la rama y se informa cuántos se limpiaron.
- La General nunca se puede eliminar.
- El diálogo indica cuántas ubicaciones se eliminarán y distingue
  **Eliminar rama** de **Eliminar ubicación**.
- La tabla muestra cuántos subniveles tiene cada rama.
>>>>>>> dbdc817ab224e91aa2e751d3ea147cea95030883
>>>>>>> 3d6692d0aba4fe922151610bb9ae8cb4c6176f14
- Los movimientos históricos no bloquean el borrado; sus referencias de
  ubicación quedan en `NULL` por la llave foránea (`SET NULL`).

---

## 10. Interfaz

### 10.1 Escala y tabla

- La escala muestra los 10 niveles en orden, con General primero y resaltada.
<<<<<<< HEAD
=======
<<<<<<< HEAD
>>>>>>> 3d6692d0aba4fe922151610bb9ae8cb4c6176f14
- Texto de ayuda: *“General es un nivel terminal: solo llena su campo. Los demás
  niveles se llenan en orden desde Área.”*
- La tabla **no se indenta**: cada fila es una ubicación completa e independiente.
- Columnas: ubicación (ruta legible + chips de niveles), nivel, código, almacén,
  stock directo, stock acumulado, productos, estado y acciones.
- General se marca como **Predeterminada**.
- El listado entrega `es_general`, `puede_crear_dentro`, `puede_desactivar` y
  `puede_eliminar` ya calculados, para que la interfaz no duplique las reglas.

### 10.2 Formulario

- **Almacén:** solo al crear; no se puede cambiar después.
- **Nivel final:** define cuántos datos se pedirán.
- **Datos por nivel:** un campo por nivel, con vista previa de la ruta.
- **Código:** sugerido automáticamente, editable, con botón **Auto**.
- **Resumen:** ruta completa, chips por nivel y tipo final.
- **Advertencia:** al editar se avisa que cambiar el nivel recalcula la ruta, pero
  el inventario y las referencias se mantienen ligados a la ubicación.
<<<<<<< HEAD
=======
=======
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
>>>>>>> dbdc817ab224e91aa2e751d3ea147cea95030883
>>>>>>> 3d6692d0aba4fe922151610bb9ae8cb4c6176f14

### 10.3 Selector reutilizable

`SelectorUbicacion` se usa en inventario, productos y presentaciones:

- Ordena por ruta.
<<<<<<< HEAD
- Muestra la ruta legible completa (sin indentación).
=======
<<<<<<< HEAD
- Muestra la ruta legible completa (sin indentación).
=======
- Indenta con `— ` repetido según `profundidad`.
- Muestra la ruta legible.
>>>>>>> dbdc817ab224e91aa2e751d3ea147cea95030883
>>>>>>> 3d6692d0aba4fe922151610bb9ae8cb4c6176f14
- Opcionalmente muestra el stock.

---

## 11. Reportes y exportaciones

- **Reporte de Ubicaciones** (módulo Ubicaciones → Excel/PDF).
- **Stock por Ubicación** (Panel de Reportes → Excel/PDF).
<<<<<<< HEAD
- Ambos muestran la ruta legible completa, sin indentación por profundidad.
- El orden es por ruta, así que las rutas relacionadas quedan agrupadas.
=======
<<<<<<< HEAD
- Ambos muestran la ruta legible completa, sin indentación por profundidad.
- El orden es por ruta, así que las rutas relacionadas quedan agrupadas.
=======
- Ambos muestran la jerarquía con la misma indentación del selector:
  `— — — Ubicación`.
- El orden es jerárquico por ruta, así que padres e hijos quedan agrupados.
- En pantalla, la tabla de Stock por Ubicación también usa esa indentación.
>>>>>>> dbdc817ab224e91aa2e751d3ea147cea95030883
>>>>>>> 3d6692d0aba4fe922151610bb9ae8cb4c6176f14

---

## 12. API

| Método | Ruta | Descripción |
|---|---|---|
| `GET` | `?url=ubicaciones` | Lista. Parámetros: `almacen`, `q`, `tipo`, `estatus`, `todos=1`. |
<<<<<<< HEAD
=======
<<<<<<< HEAD
>>>>>>> 3d6692d0aba4fe922151610bb9ae8cb4c6176f14
| `GET` | `?url=ubicaciones/tipos` | Niveles ordenados, con su campo plano. |
| `GET` | `?url=ubicaciones/sugerir` | Sugiere código. Parámetros: `almacen`, `tipo`. |
| `GET` | `?url=ubicaciones/{id}` | Detalle. |
| `POST` | `?url=ubicaciones` | Crea. |
| `PUT` | `?url=ubicaciones/{id}` | Actualiza / reestructura. |
| `DELETE` | `?url=ubicaciones/{id}` | Desactiva (borrado lógico). |
| `DELETE` | `?url=ubicaciones/{id}&fisico=1` | Elimina la fila (borrado físico). |

**Payload de creación/edición**

```json
{
  "almacen_id": 1,
  "general": "",
  "area": "Zona A",
  "zona": "Pasillo 1",
  "sector": "",
  "pasillo": "",
  "estante": "",
  "nivel": "",
  "posicion": "",
  "caja": "",
  "vitrina": "",
  "codigo": "PAS-01"
}
```

El backend deriva `nombre`, `idtipo_ubicacion`, `ruta`, `ruta_nombre`,
`profundidad` y `es_default`. `almacen_id` es obligatorio y debe existir al menos
un nivel.

**Códigos de error**

- `400`: datos inválidos, General combinada con otros niveles, hueco de niveles,
  falta de almacén o de niveles.
- `404`: ubicación no encontrada.
- `409`: conflicto de negocio (General duplicada, ruta o código repetido,
  desactivación/eliminación no permitida, ubicación en uso).
<<<<<<< HEAD
=======
=======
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
>>>>>>> dbdc817ab224e91aa2e751d3ea147cea95030883
>>>>>>> 3d6692d0aba4fe922151610bb9ae8cb4c6176f14
- `500`: error inesperado.

---

<<<<<<< HEAD
=======
<<<<<<< HEAD
>>>>>>> 3d6692d0aba4fe922151610bb9ae8cb4c6176f14
## 13. Migración desde el modelo de árbol

El módulo anterior usaba `padre_id` y una jerarquía de subniveles. La migración
convierte cada fila del árbol en una fila plana:

1. Agrega las columnas `general` … `vitrina` y amplía `ruta`/`ruta_nombre` a 600.
2. Recorre la cadena de ancestros de cada fila.
3. Si la fila es General, llena solo `general`.
4. Si no, toma los ancestros **no generales** desde la raíz hasta la fila y los
   asigna en orden a `area`, `zona`, `sector`, … para no dejar huecos.
5. Recalcula `nombre`, tipo, `ruta`, `ruta_nombre` y `profundidad`.
6. Garantiza una General por almacén.
7. Crea el índice único de ruta.
8. Elimina `padre_id`.

La migración es idempotente y se ejecuta automáticamente en la primera conexión
mediante `DbBootstrap::asegurarUbicaciones`. También está disponible el script
manual:

```
mysql -u root mias_store < database/migracion_ubicaciones_niveles.sql
```

---

## 14. Invariantes (checklist)

- [ ] Cada almacén tiene exactamente una General.
- [ ] General llena solo `general`; los demás niveles están vacíos.
- [ ] General no se desactiva ni se elimina.
- [ ] Toda ubicación normal tiene al menos `area`.
- [ ] Los niveles normales están llenos en orden, sin huecos.
- [ ] `nombre` es el valor del nivel más profundo.
- [ ] `idtipo_ubicacion` corresponde a ese nivel.
- [ ] `profundidad` es 0 para General y 1..9 para los niveles normales.
- [ ] `ruta` usa `/`; `ruta_nombre` usa ` › `.
- [ ] No hay dos rutas iguales en el mismo almacén.
- [ ] El código es único por almacén.
- [ ] El stock real vive en `inventario`, no en las ubicaciones.
- [ ] Editar la ruta no mueve stock.
- [ ] El filtro de inventario por ubicación incluye las rutas más específicas.
- [ ] El borrado físico solo ocurre si no hay stock ni referencias.
- [ ] Selectores y reportes muestran la ruta completa sin indentación.

---

## 15. Qué NO hace el módulo

- **No** usa `padre_id` ni subniveles.
- **No** permite huecos entre niveles.
- **No** permite combinar General con otros niveles.
- **No** guarda stock agregado en las ubicaciones.
- **No** permite más de una General por almacén.
- **No** permite eliminar ubicaciones con stock real o referencias en uso.
- **No** permite cambiar una ubicación de almacén al editarla.
- **No** mueve inventario al editar la ruta.
- **No** elimina otras ubicaciones al eliminar una fila.

---

## 16. Flujo recomendado

1. Crear el almacén. Se crea automáticamente su General protegida.
2. Crear las ubicaciones necesarias con **Nueva Ubicación**.
3. Usar el asistente para elegir el nivel final y escribir un dato por nivel.
4. Para una dirección más específica, usar **“+”** en la fila de partida: abre el
   asistente con la ruta precargada y crea una ubicación independiente.
5. Asignar productos e inventario a las ubicaciones correspondientes.
6. Revisar **Stock por Ubicación** para ver stock directo y acumulado.
7. Si una ubicación deja de usarse, desactivarla o eliminarla según sus vínculos.

---

## 17. Resumen de decisiones

| Tema | Decisión |
|---|---|
| Modelo | Una fila por ubicación, con 10 campos planos y sin `padre_id`. |
| Escala | 10 niveles; General terminal; los demás en orden desde Área. |
| General | Una por almacén, exclusiva, protegida, `es_default = 1`. |
| Creación | Asistente: Almacén → Nivel final → un dato por nivel → Código/resumen. |
| “+” | Precarga la ruta y crea una ubicación más específica e independiente. |
| Edición | Permite reestructurar; el stock sigue ligado al `id`. |
| Códigos | Prefijo del nivel final + consecutivo; único por almacén. |
| Nombres | Los escribe el usuario; `nombre` = nivel más profundo. |
| Rutas | `ruta` con `/`; `ruta_nombre` con ` › `. |
| Unicidad | `(almacen_id + 10 niveles)` y `codigo` por almacén. |
| Stock | Vive en `inventario`; se muestra directo y acumulado. |
| Filtro de inventario | Incluye la ubicación y las rutas más específicas. |
| Desactivar | Lógico; solo sin inventario ni referencias; General nunca. |
| Eliminar | Físico de una fila; solo sin stock real ni referencias; limpia ceros. |
| Reportes | Ruta completa, sin indentación. |
<<<<<<< HEAD
=======
=======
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
>>>>>>> dbdc817ab224e91aa2e751d3ea147cea95030883
>>>>>>> 3d6692d0aba4fe922151610bb9ae8cb4c6176f14
