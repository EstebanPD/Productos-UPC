# Catálogo de Productos UPC

> **Nota sobre una versión rediseñada (opcional)**
>
> Después de la fecha de entrega se hizo un rediseño visual del frontend para mejorar la experiencia de uso del producto. Está en la rama [`redesign`](https://github.com/EstebanPD/Productos-UPC/tree/redesign) (commit `26a8431`, creada a partir de `development`) e incluye, entre otros cambios, una barra lateral colapsable, un estilo visual *Clean Light*, iconos Lucide y esqueletos de carga.
>
> La versión 1 entregada a tiempo en esta rama cumple con todos los requisitos de la prueba y es la que debe evaluarse. El rediseño se comparte únicamente como un plus opcional de revisión, por si resulta de interés.

Aplicación full-stack para administrar un catálogo de productos identificados por código UPC.

- **API:** NestJS 11 + TypeORM 0.3 + PostgreSQL 16 (`api/`)
- **Worker de carga:** proceso NestJS sin HTTP que procesa `data/productos.csv` (`api/src/worker`)
- **Front:** Next.js 15 (App Router) + React 19 (`web/`)
- **Uso de IA:** documentado en [`ia/`](ia/README.md)

## Levantar todo con Docker (recomendado)

Requisitos: Docker Desktop (o Docker Engine + Compose v2) y los puertos 5432, 3000 y 3001 libres.

```bash
docker compose up -d --build
docker compose ps
```

No hace falta crear ningún `.env`: `docker-compose.yml` trae valores por defecto para desarrollo local.

Orden de arranque:

1. `db`: PostgreSQL 16 (healthcheck con `pg_isready`).
2. `csv-worker`: aplica migraciones, carga el CSV, crea los usuarios, imprime el resumen y **termina** (estado `Exited (0)`).
3. `api`: arranca cuando el worker terminó bien; healthcheck con `GET /health`.
4. `web`: arranca cuando la API está *healthy*.

| Servicio | URL |
|---|---|
| Front | http://localhost:3001 |
| API | http://localhost:3000 |
| Salud de la API | http://localhost:3000/health |
| Adminer (opcional) | `docker compose --profile tools up -d` → http://localhost:8080 |

### Carga inicial

La carga la hace el worker al levantar el stack. Para ver el resumen o volver a ejecutarla:

```bash
docker compose logs csv-worker          # resumen de la última carga
docker compose run --rm csv-worker      # ejecutarla de nuevo (no duplica nada)
```

Resumen esperado con el CSV entregado:

```
Filas leídas:       120
  Nuevas:           111
  Ya cargadas:      0
  Duplicadas:       1
  Rechazadas:       8
  Con advertencias: 6
--- Totales en la base ---
Categorías:         5
SubCategorías:      17
Productos:          111
Usuarios:           2
```

En una segunda ejecución salen `Nuevas: 0` y `Ya cargadas: 111`. Las 120 filas del CSV quedan guardadas tal como vienen en la tabla `import_rows`, con su estado y el motivo de rechazo o advertencia:

```sql
SELECT line_number, status, errors, warnings, raw_line FROM import_rows WHERE status <> 'already_loaded' ORDER BY line_number;
```

### Reiniciar desde cero

```bash
docker compose down -v
```

## Credenciales de prueba

| Usuario | Contraseña | Rol | Permisos |
|---|---|---|---|
| `admin@prueba.local` | `Admin123!` | admin | Consultar, crear, editar y eliminar |
| `manager@prueba.local` | `Manager123!` | manager | Solo consultar |

Las contraseñas se guardan con **bcrypt**; no se pueden leer desde la base (ver [Supuestos y decisiones](#supuestos-y-decisiones)).

## Ejemplo de uso de la API

```bash
# Login (POST, credenciales en el body)
TOKEN=$(curl -s -X POST http://localhost:3000/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"username":"admin@prueba.local","password":"Admin123!"}' | jq -r .accessToken)

# Consultas: token en Authorization
curl -s http://localhost:3000/products -H "Authorization: Bearer $TOKEN"
curl -s http://localhost:3000/categories/LAC/subcategories -H "Authorization: Bearer $TOKEN"

# Crear (admin): la auditoría la pone el servidor
curl -s -X POST http://localhost:3000/products \
  -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"upcCode":"012345678905","upcDescription":"Leche Light 1L","categoryCode":"LAC","subCategoryCode":"LAC-LEC"}'

# Eliminar (admin)
curl -s -X DELETE http://localhost:3000/products/1 -H "Authorization: Bearer $TOKEN"
```

Respuesta del login:

```json
{ "accessToken": "eyJ…", "tokenType": "Bearer", "expiresAt": "2026-12-02T02:00:00Z",
  "user": { "username": "admin@prueba.local", "role": "admin" } }
```

### Endpoints

| Método | Ruta | Token | Rol | Respuestas |
|---|---|---|---|---|
| POST | `/auth/login` | No | — | 200, 400, 401, 429 |
| GET | `/auth/me` | Sí | admin, manager | 200, 401 |
| GET | `/products` | Sí | admin, manager | 200, 401 |
| GET | `/products/:id` | Sí | admin, manager | 200, 400, 401, 404 |
| POST | `/products` | Sí | admin | 201, 400, 401, 403, 409 |
| PUT | `/products/:id` | Sí | admin | 200, 400, 401, 403, 404, 409 |
| DELETE | `/products/:id` | Sí | admin | 204, 401, 403, 404 |
| GET | `/categories` | Sí | admin, manager | 200, 401 |
| GET | `/categories/tree` | Sí | admin | 200, 401, 403 (árbol con nombres y número de productos) |
| POST | `/categories` | Sí | admin | 201, 400, 401, 403, 409 |
| PUT | `/categories/:categoryCode` | Sí | admin | 200, 400, 401, 403, 404 (solo cambia el nombre) |
| DELETE | `/categories/:categoryCode` | Sí | admin | 204, 401, 403, 404, 409 (si tiene subcategorías) |
| GET | `/categories/:categoryCode/subcategories` | Sí | admin, manager | 200, 401, 404 |
| POST | `/categories/:categoryCode/subcategories` | Sí | admin | 201, 400, 401, 403, 404, 409 |
| GET | `/subcategories/:subcategoryCode` | Sí | admin, manager | 200, 401, 404 (su categoría y sus productos) |
| PUT | `/subcategories/:subcategoryCode` | Sí | admin | 200, 400, 401, 403, 404 (solo cambia el nombre) |
| DELETE | `/subcategories/:subcategoryCode` | Sí | admin | 204, 401, 403, 404, 409 (si tiene productos) |
| GET | `/users` | Sí | admin | 200, 401, 403 (solo usuarios manager, sin el hash) |
| POST | `/users` | Sí | admin | 201, 400, 401, 403, 409 (siempre crea con rol manager) |
| PUT | `/users/:id` | Sí | admin | 200, 400, 401, 403, 404, 409 (cambia el correo) |
| PUT | `/users/:id/password` | Sí | admin | 204, 400, 401, 403, 404 (cierra sus sesiones) |
| DELETE | `/users/:id` | Sí | admin | 204, 400, 401, 403, 404 |
| GET | `/health` | No | — | 200, 503 |

Formato de error:

```json
{ "statusCode": 400, "error": "Bad Request", "message": "Los datos enviados no son válidos",
  "errors": [{ "field": "upcCode", "messages": ["upcCode debe tener exactamente 12 dígitos"] }] }
```

Un error inesperado devuelve `500` con un `errorId`; el detalle técnico completo queda en el log de la API (`docker compose logs api`) junto a ese `errorId`.

## Colección de Postman

En la raíz está [`productos-upc.postman_collection.json`](productos-upc.postman_collection.json), con los 43 requests de la API agrupados por carpeta: Auth, Productos, Catálogo, Administración de categorías, Administración de usuarios, Monitoreo y Seguridad. Cada uno lleva su descripción y los casos de error esperados (400, 401, 403, 404, 405, 409).

**Postman**

1. Levanta el proyecto (con Docker o por separado) para que la API responda en `http://localhost:3000`.
2. En Postman: **Import** → elige el archivo.
3. Ejecuta **Auth → Login admin** y **Auth → Login manager**. Postman guarda los tokens solo en las variables `token` y `managerToken` de la colección.
4. Prueba cualquier request. Las carpetas de administración se pueden correr completas con el **Runner**: crean una categoría `HOG`, una subcategoría `HOG-LIM` y un manager de prueba, y al final los eliminan.

**Hoppscotch** (online): **Collections → Import → Postman collection**. Hoppscotch no ejecuta los scripts de Postman, así que después del login copia el `accessToken` a la variable `token` (o `managerToken`). Desde el navegador, la API solo acepta el origen del Front (`CORS_ORIGIN`): activa la extensión o el proxy de Hoppscotch, o levanta la API con `CORS_ORIGIN=http://localhost:3001,https://hoppscotch.io`.

**Línea de comandos** (opcional):

```bash
npx newman run productos-upc.postman_collection.json --folder Auth --folder "Administración de usuarios (admin)"
```

Las variables `baseUrl`, `productId`, `categoryCode`, `subcategoryCode`, `newCategoryCode`, `newSubcategoryCode` y `newUsername` se pueden cambiar en la pestaña **Variables** de la colección.

## Desarrollo sin Docker (API y Front)

```bash
docker compose up -d db                 # solo la base

cd api                                  # usa api/.env (incluido en el repo)
npm ci
npm run load                            # compila, migra y carga el CSV
npm run start:dev                       # http://localhost:3000

cd ../web                               # usa web/.env (incluido en el repo)
npm ci
npm run dev                             # http://localhost:3001
```

## Pruebas

```bash
cd api
npm test
```

49 pruebas unitarias (Jest) que cubren la validación del CSV, los campos obligatorios, el UPC único, el login, los permisos por rol y la administración de categorías y usuarios.

## Variables de entorno

`api/.env` y `web/.env` vienen en el repositorio para poder levantar cada parte por separado sin configurar nada. Solo contienen valores de **desarrollo** que ya están públicos en `docker-compose.yml` y en el enunciado (base local, usuarios de prueba, un `JWT_SECRET` de desarrollo). En cualquier otro ambiente se definen como variables de entorno reales, que tienen prioridad sobre el archivo, y el `JWT_SECRET` debe cambiarse.

| Variable | Servicio | Por defecto (solo desarrollo) | Descripción |
|---|---|---|---|
| `DATABASE_URL` | api, worker | `postgresql://prueba:prueba123@localhost:5432/productos_upc` | Conexión a PostgreSQL |
| `JWT_SECRET` | api | valor de desarrollo en `docker-compose.yml` | Secreto HS256, mínimo 32 caracteres. Solo vive en el servidor |
| `JWT_EXPIRES_IN` | api | `8h` | Duración del token |
| `CORS_ORIGIN` | api | `http://localhost:3001` | Orígenes permitidos (separados por coma) |
| `CSV_PATH` | worker | `../data/productos.csv` (`/data/productos.csv` en Docker) | Archivo a cargar |
| `SEED_*_USERNAME` / `SEED_*_PASSWORD` | worker | usuarios del enunciado | Usuarios iniciales (solo se crean si no existen) |
| `API_URL` | web | `http://localhost:3000` (`http://api:3000` en Docker) | URL de la API vista desde el servidor de Next |
| `COOKIE_SECURE` | web | `false` | `true` cuando se sirve por HTTPS |

## Modelo de datos

```
categories (code PK, name)
   └─< subcategories (code PK, name, category_code FK, CHECK code LIKE category_code || '-%')
          └─< products (id PK, upc_code char(12) UNIQUE CHECK 12 dígitos, subcategory_code FK,
                         upc_description, date_added, updated_date, added_by, modified_by, source_id)
users (id, username UNIQUE, password_hash bcrypt, role enum admin|manager)
import_runs (una fila por ejecución del worker, con su resumen en jsonb)
import_rows (cada fila del CSV tal como vino + estado + errores/advertencias)
```

El producto guarda solo su SubCategoría; la Categoría se obtiene a través de ella. Así es imposible, por diseño, que un producto quede con una Categoría y una SubCategoría que no se correspondan.

### Fechas y zona horaria

La API y la base trabajan solo en UTC ISO 8601 (`2026-12-02T00:41:00Z`), como pide el enunciado. El Front las muestra en la hora local de quien usa la app, con la zona visible (`1 dic 2026, 19:41 GMT-5`), y el valor UTC queda en el atributo `dateTime` y en el tooltip. El filtro "Modificado entre" usa días de esa misma zona: un producto editado a las 7:41 p. m. del 1 de diciembre en Bogotá aparece al filtrar el 1 de diciembre, aunque en UTC ya sea el 2. La zona sale del navegador y se guarda en la cookie `upc_tz` para que el servidor de Next renderice directamente en ella (sin cookie usa UTC).

### Administración de usuarios

El administrador entra desde **Usuarios** en el menú superior (a la izquierda, separado del botón "Cerrar sesión", que queda a la derecha). Ahí crea usuarios con rol manager, les cambia el correo o la contraseña y los elimina. Un manager no ve ese menú; si entra a `/users` por URL ve un aviso, y la API le responde 403.

- **Solo managers.** El rol no se recibe en la petición: todo usuario creado aquí es manager. Los administradores no aparecen ni se pueden editar o borrar desde este módulo (responden 404), así nadie se queda sin acceso de administrador por error.
- **Contraseñas** con bcrypt, entre 10 y 72 caracteres (OWASP ASVS 2.1), sin reglas de composición forzadas y sin contener el propio usuario. El hash nunca sale de la API.
- **Las sesiones se cortan al instante.** La API ya no confía solo en la firma del token: en cada petición comprueba que el usuario siga existiendo y que el token sea posterior al último cambio de contraseña (`password_changed_at`, migración `1764800000000`). Eliminar un manager o cambiarle la clave lo saca de la aplicación en su siguiente clic.
- Si se elimina `manager@prueba.local`, el worker lo vuelve a crear en la siguiente carga (es el usuario semilla del enunciado).
- Si la API arranca con migraciones pendientes, lo avisa en el log con el comando para aplicarlas.

### Administración de categorías

El administrador entra desde el botón **Administrar categorías** del listado (ruta `/categories`). Ahí crea categorías principales, anida subcategorías dentro de cada una, les pone o cambia el nombre y elimina las que estén vacías. Las nuevas se guardan en las mismas tablas `categories` y `subcategories` que llenó el CSV, así que aparecen de inmediato en el formulario y en los filtros de productos. Un manager que entre por URL ve un aviso de que su rol no lo permite, y la API responde 403.

- El **código no se edita**, solo el nombre: es la llave que usan los productos y la carga del CSV. Corregir un código es eliminar la subcategoría vacía y crearla de nuevo.
- El código de una subcategoría es el de su categoría más un sufijo (`HOG-LIM`). La pantalla fija el prefijo y la API y la base lo validan.
- Solo se elimina lo que está vacío: una categoría sin subcategorías y una subcategoría sin productos (409 en otro caso, y `ON DELETE RESTRICT` en la base).
- La columna `name` llega con una migración nueva (`1764700000000-CatalogNames`) que aplica el worker al levantar el stack. Las categorías del CSV quedan "Sin nombre" hasta que el administrador les ponga uno.

## Supuestos y decisiones

El enunciado pide varias cosas que contradicen prácticas básicas de seguridad (OWASP). Se implementó la alternativa segura y cada decisión está explicada en detalle en [`ia/decisiones.md`](ia/decisiones.md). En resumen:

| El enunciado pide | Se hizo | Por qué |
|---|---|---|
| `GET /auth/login?username=&password=` | `POST /auth/login` con body JSON; el GET responde 405 indicando el método correcto | Las URL quedan en logs, historial y proxies (CWE-598) |
| El Front envía `JWT_SECRET` en `X-Jwt-Secret` y la API firma con él | El secreto solo vive en la API; el header se ignora | Quien conoce el secreto puede fabricar tokens de admin (A02/A07) |
| Token sin expiración | Expira en 8 h; al vencer, el Front lleva al login | Un token robado sería válido para siempre |
| Contraseñas legibles desde la base | Hash bcrypt (12 rondas) | Guardar contraseñas recuperables es A02; soporte las restablece, no las lee |
| Token en `localStorage` | Cookie `httpOnly` + `SameSite=Strict`; el servidor de Next llama a la API | `localStorage` lo puede leer cualquier XSS |
| Token en el body para crear/editar/eliminar | `Authorization: Bearer` en todas las peticiones | Un solo mecanismo, sin tokens mezclados con datos |
| Eliminar con `GET /products/:id/delete` | `DELETE /products/:id` | Un GET no debe cambiar estado (prefetch, crawlers, CSRF) |
| 401 que diga si el usuario no existe o la clave es incorrecta | Mensaje único "Usuario o contraseña incorrectos" + límite de 5 intentos/min | Evita enumerar usuarios (A07) |
| Error 500 con el mensaje técnico completo | `errorId` al cliente, detalle en el log del servidor | No filtrar internals (A05, CWE-209) |
| CORS desde cualquier origen | Solo el origen del Front (`CORS_ORIGIN`) | Mínimo privilegio |
| El Front envía `DateAdded`, `AddedBy`, `UpdatedDate`, `ModifiedBy` | Los fija el servidor (hora UTC + usuario del token); el Front los muestra en solo lectura | La auditoría no debe poder falsificarse |
| El Front descarga todo el listado para validar el UPC | La API valida y responde 409; el Front muestra el error en el campo | Evita carreras y no escala; la base tiene la última palabra (UNIQUE) |
| `PUT / PATCH` para actualizar | Solo `PUT /products/:id` con el producto completo | La regla exige `upcCode`, `categoryCode` y `subCategoryCode` al editar: es un reemplazo, que es lo que significa PUT. Un PATCH que exige todos los campos sería engañoso |
| `UpcCode` como campo numérico | `char(12)` con `CHECK '^[0-9]{12}$'` | Un número pierde los ceros a la izquierda (el Id 102 es `010433218194`) |
| `.env` dentro del repositorio | `api/.env` y `web/.env` solo con valores de desarrollo, los mismos que ya están en `docker-compose.yml` y en el enunciado | Se puede levantar cada parte por separado sin configurar nada, y no se publica ningún secreto real |
| Endpoint `POST /load` sin token | Worker dedicado que corre al levantar el stack | No exponer una operación masiva sin autenticación |

Sobre el CSV ("cargar todas las filas tal como vienen"): las 120 filas se guardan intactas en `import_rows`, pero solo pasan al catálogo las que cumplen las reglas de negocio. Normalizaciones automáticas (sin adivinar): recortar espacios, pasar códigos a mayúsculas y reparar una descripción con una coma sin comillas cuando el resultado es inequívoco. Se rechaza (con motivo) lo que no se puede corregir sin inventar datos: UPC de 11 dígitos, en notación científica o con letras; Categoría o SubCategoría vacías o que no se corresponden; fechas que no son ISO 8601; y un UPC repetido con datos distintos (se conserva el primero).

## Estructura

```
api/            NestJS: auth, catalog, products, users, health, import (worker), database (migraciones)
web/            Next.js: app/(app)/products, categories y users, app/login, components, lib
data/           productos.csv entregado
ia/             uso de IA: prompts, planes y decisiones
docker-compose.yml
productos-upc.postman_collection.json   colección con todos los endpoints
```
