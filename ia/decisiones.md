# Qué acepté, qué modifiqué y qué descarté

## Requisitos del enunciado que NO implementé tal cual (criterio OWASP)

| # | Requisito del PDF | Riesgo | Qué hice | Referencia |
|---|---|---|---|---|
| 1 | Login por `GET /auth/login?username=&password=` | La contraseña queda en logs de servidor y proxy, historial y cabecera Referer | `POST /auth/login` con body JSON. `GET /auth/login` responde **405** con el método correcto y no lee los parámetros | CWE-598, OWASP A07 |
| 2 | El Front manda `JWT_SECRET` en `X-Jwt-Secret` y la API firma/valida con el secreto recibido | Cualquiera puede firmar un token con rol admin usando su propio secreto: la autenticación deja de existir. Además, un `NEXT_PUBLIC_*` se publica en el JavaScript del navegador | El secreto solo vive en la API (`JWT_SECRET`, mínimo 32 caracteres). La API no acepta ese header (CORS no lo permite) | A02, A07 |
| 3 | Token que no expira | Un token robado sirve para siempre y no hay forma de revocarlo | Expira en 8 h (`JWT_EXPIRES_IN`); el Front lleva al login con un aviso | A07 |
| 4 | Contraseñas legibles desde la base "para soporte" | Una fuga de la base expone las contraseñas (que la gente reutiliza) | bcrypt con 12 rondas. Soporte restablece la contraseña; no la lee | A02 |
| 5 | Token en `localStorage` | Cualquier XSS lo roba | Cookie `httpOnly`, `SameSite=Strict`, `Secure` configurable. El servidor de Next adjunta el token al llamar a la API | A03/A07 |
| 6 | Token en el body para crear, editar y eliminar | Mezcla credenciales con datos, se registra en logs de body y obliga a dos mecanismos | `Authorization: Bearer` en todas las peticiones | — |
| 7 | Eliminar con `GET /products/:id/delete` | Prefetch, crawlers o un `<img src>` pueden borrar datos (CSRF) | `DELETE /products/:id` | A01 |
| 8 | 401 que distinga usuario inexistente y contraseña incorrecta | Permite enumerar usuarios válidos | Mensaje único, comparación bcrypt aun si el usuario no existe (mismo tiempo de respuesta) y límite de 5 intentos por minuto por IP | A07 |
| 9 | Error inesperado con el mensaje técnico completo | Expone versiones, SQL, rutas y datos internos | `500` con `errorId`; detalle completo en el log del servidor con ese id | A05, CWE-209 |
| 10 | CORS desde cualquier origen | Cualquier sitio puede llamar a la API desde el navegador | Solo `CORS_ORIGIN` (el Front). Con el BFF, el navegador ni siquiera llama a la API directo | A05 |
| 11 | El Front envía `DateAdded`, `AddedBy`, `UpdatedDate`, `ModifiedBy` | Un usuario puede falsificar la auditoría | Los pone el servidor (UTC + usuario del token). Si el cliente los envía, 400 | A08 |
| 12 | El Front descarga todo el listado para validar el UPC | Carrera entre dos usuarios y no escala | La API valida y responde 409; además hay `UNIQUE` en la base y se captura la violación | — |
| 13 | `UpcCode` como campo numérico | Pierde ceros a la izquierda: `010433218194` quedaría como `10433218194` | `char(12)` + `CHECK '^[0-9]{12}$'`. Ocupa 13 bytes contra 8 de un `bigint`: diferencia irrelevante frente a la integridad | — |
| 14 | `.env` versionado | Normaliza subir secretos al repositorio | Se versionan `api/.env` y `web/.env`, pero solo con valores de desarrollo que ya son públicos (los de `docker-compose.yml` y el enunciado). Así cada parte levanta por separado. En otro ambiente se usan variables de entorno reales y otro `JWT_SECRET` | A05 |
| 15 | `POST /load` sin token | Cualquiera puede lanzar una operación masiva | Worker que corre al levantar el stack (`csv-worker`), sin HTTP | A01 |
| 16 | Actualizar con `PUT / PATCH` | Dos verbos con el mismo comportamiento confunden: un PATCH que exige todos los campos no es parcial | Solo `PUT /products/:id`. La regla de negocio pide los tres códigos al editar, así que la edición es un reemplazo completo | — |

## Decisiones sobre el CSV

"Cargar todas las filas tal como vienen" choca con "UPC único", "campos obligatorios" y "la SubCategoría pertenece a la Categoría". Resolví el conflicto así:

- **Ninguna fila se pierde:** las 120 quedan en `import_rows` con la línea original, los campos, su estado y los motivos.
- **Al catálogo solo pasan filas válidas.** Las normalizaciones solo se hacen cuando no hay ambigüedad:
  - recortar espacios (Id 107);
  - pasar códigos a mayúsculas (Id 108: `lac` / `lac-yog`);
  - reparar la descripción con coma sin comillas (Id 118), solo si al unir las columnas el UPC queda en su lugar con 12 dígitos.
- **Se rechaza con motivo**, sin inventar datos:
  - UPC de 11 dígitos (Id 103): podría faltar un cero, pero completarlo sería adivinar;
  - UPC en notación científica (Id 104) o con la letra O (Id 105);
  - SubCategoría que no es de la Categoría (Id 112) y códigos vacíos (Ids 113 y 114);
  - fecha que no es ISO 8601 (Id 116): `15/03/2026` puede ser día/mes o mes/día según la región.
- **Duplicados:** la fila repetida idéntica (Id 2) se marca `duplicate`. El mismo UPC con otros datos (Ids 9 y 101) conserva el primero y rechaza el segundo.
- **Advertencias que no bloquean:** descripción vacía (Id 111) y modificación anterior al alta (Id 117).
- **Idempotencia:** `ON CONFLICT DO NOTHING` por UPC y por código; `import_rows` es único por (sha256 del archivo, línea). Un candado consultivo de Postgres evita dos cargas simultáneas.

## Administración de categorías (ampliación)

| Decisión | Por qué |
|---|---|
| Las categorías nuevas van a las mismas tablas `categories` y `subcategories` del CSV | Lo pidió el criterio de aceptación: así el formulario y los filtros de productos las ven sin cambios |
| Se agregó una columna `name` (opcional) con una migración nueva, sin tocar la inicial | Un CRUD necesita algo editable además del código. Es opcional porque el CSV solo trae códigos |
| El código no se puede editar | Es la llave de los productos y de la carga idempotente del CSV. Renombrarlo en cascada rompería el `CHECK` del prefijo y las recargas |
| El código de la subcategoría es `CATEGORIA-SUFIJO` y la pantalla fija el prefijo | Es la convención del CSV y la base ya la exige; así no se puede anidar mal |
| Solo se borra lo que está vacío (409 con el motivo) | Borrar en cascada eliminaría productos sin aviso. La base también lo impide con `ON DELETE RESTRICT` |
| Permisos en la API (`@Roles(admin)`) y no solo en el Front | El botón oculto no protege nada; un manager recibe 403 aunque llame a la API directo |

## Administración de usuarios (ampliación)

| Decisión | Por qué |
|---|---|
| El módulo solo crea, edita y borra usuarios **manager**; el rol no se recibe en la petición | Es lo que pide el criterio. Si el rol viniera del cliente, un error o un ataque podría crear otro admin (asignación masiva, A01/A08) |
| Los admin no se listan ni se tocan (404) | Un admin no puede borrarse a sí mismo ni a otro y dejar el sistema sin administración |
| Contraseña de 10 a 72 caracteres, sin reglas de composición, sin contener el usuario | OWASP ASVS 2.1: largo antes que complejidad. 72 es el límite real de bcrypt |
| Cambiar la contraseña va en su propio endpoint (`PUT /users/:id/password`) | Así `PUT /users/:id` sigue siendo un reemplazo completo de lo que edita (el correo), coherente con la decisión de no usar PATCH |
| La API valida en cada petición que el usuario exista y que el token sea posterior a `password_changed_at` | Con JWT puro, un manager eliminado seguiría entrando hasta 8 h. Cuesta una consulta por petición y corta la sesión al instante (A07) |
| El rol y el usuario de la sesión salen de la base y no del token | Si se cambia el correo, la auditoría de productos (`modifiedBy`) usa el valor vigente |

## Fechas en hora local (corrección)

Al principio la tabla y el filtro de fechas trabajaban en UTC. Un producto editado a las 7:41 p. m. del 1 de diciembre en Bogotá quedaba como "2 dic, 0:41 UTC" y no aparecía al filtrar el 1 de diciembre. Lo detecté comparando con la base, cuyo cliente muestra la hora local. Elegí mostrar y filtrar en la zona del navegador, con la zona siempre visible. La API y la base no cambian: siguen en UTC ISO 8601.

## Lo que acepté de la IA sin cambios
- Modelo de 3 tablas donde el producto solo referencia la SubCategoría (la Categoría se deriva), más un `CHECK` del prefijo del código.
- Server Actions de Next como BFF, en lugar de llamar a la API desde el navegador.
- El código de barras UPC-A real en el detalle como elemento visual distintivo.

## Lo que modifiqué
- Prisma pasó a **TypeORM** y la carga pasó de un script a un **worker** dedicado.
- Docker para todo el stack, no solo la base.
- Las versiones 12 de `@nestjs/typeorm`, `jwt`, `config`, `passport` y `terminus` son solo ESM y rompían Jest con Nest 11. Se fijaron las versiones 11 y TypeORM 0.3.

## Lo que descarté
- Implementar los requisitos inseguros "tal cual" con una advertencia: preferí la versión segura y documentar el porqué.
- Completar automáticamente el cero del UPC de 11 dígitos.
- Virtualizar la tabla (≈110 filas) y usar "Title Case" en la interfaz en español (sugerencias genéricas de la guía de diseño).
