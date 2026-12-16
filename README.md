# Catálogo de Productos UPC

Aplicación full stack para administrar un catálogo de productos identificados por código de barras UPC: inicio de sesión con roles, carga masiva desde CSV, búsqueda y filtros, y administración de productos, categorías y usuarios.

**[Ver la demo en vivo](https://productos.estebanpinilladev.com)**

| Rol | Usuario | Contraseña | Qué puede hacer |
|---|---|---|---|
| Administrador | `admin@demo.local` | `Admin123!` | Todo: productos, categorías y usuarios |
| Manager | `manager@demo.local` | `Manager123!` | Solo consultar |

Puedes crear, editar y eliminar con libertad: los datos de la demo se restauran cada noche.

![NestJS](https://img.shields.io/badge/NestJS-11-E0234E?logo=nestjs&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-15-000000?logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)

![Listado de productos con indicadores, búsqueda y filtros](docs/productos.png)

## Funcionalidades

- **Productos:** crear, consultar, editar y eliminar, con vista previa del código de barras UPC-A.
- **Búsqueda y filtros** por nombre, UPC, categoría, subcategoría y fecha. Los filtros quedan en la URL para compartir la vista.
- **Categorías y subcategorías** anidadas, protegidas contra el borrado si tienen contenido.
- **Dos roles:** `admin` administra todo y `manager` solo consulta. Los permisos se validan en la API, no solo en la interfaz.
- **Usuarios:** el administrador crea managers, cambia su contraseña o los elimina, y sus sesiones se cierran de inmediato.
- **Carga de CSV** con validación fila por fila y registro del motivo de cada rechazo.
- **Interfaz adaptable** a escritorio y celular, con navegación por teclado y fechas en la hora local del usuario.

| Detalle del producto | Formulario |
|---|---|
| ![Detalle de un producto con su código de barras](docs/detalle.png) | ![Formulario de nuevo producto](docs/formulario.png) |

<details>
<summary>Ver en celular</summary>

<img src="docs/movil.png" alt="Listado de productos en celular" width="300">

</details>

## Arquitectura

```mermaid
flowchart LR
  U[Navegador] -->|cookie httpOnly| W[Next.js<br/>Server Actions]
  W -->|Bearer JWT| A[API NestJS]
  A --> D[(PostgreSQL)]
  C[productos.csv] --> K[Worker de carga]
  K --> D
```

| Parte | Tecnologías |
|---|---|
| **API** (`api/`) | NestJS 11, TypeORM, PostgreSQL 16, Passport JWT, class-validator, Jest |
| **Worker** (`api/src/worker`) | Proceso NestJS sin HTTP: aplica las migraciones y carga el CSV |
| **Front** (`web/`) | Next.js 15 (App Router), React 19, TypeScript, CSS Modules |
| **Despliegue** | Vercel (front y API) y Supabase (PostgreSQL) |
| **Entorno local** | Docker Compose con *healthchecks*; la API y el front corren sin usuario root |

## Decisiones técnicas

- **El token nunca llega al JavaScript del navegador.** Viaja en una cookie `httpOnly` y `SameSite=Strict`, y es el servidor de Next quien llama a la API.
- **Sesiones que se pueden revocar.** En cada petición la API comprueba que el usuario exista y que el token sea posterior a su último cambio de contraseña.
- **Integridad en la base de datos.** UPC único, formato de 12 dígitos y relación entre categoría y subcategoría se garantizan con restricciones de PostgreSQL, también ante peticiones simultáneas.
- **UPC como texto, no como número,** para conservar los ceros a la izquierda.
- **Auditoría del lado del servidor.** Quién y cuándo modificó un producto sale del token y del reloj del servidor, nunca del cliente.
- **Errores sin fugas de información.** Ante un fallo inesperado, el cliente recibe un `errorId` y el detalle queda en el log.
- **Carga trazable y repetible.** Cada fila del CSV se guarda tal como llegó, con su estado y sus motivos. Volver a cargar no duplica productos ni revive los eliminados.
- **Límite de peticiones por persona.** El front reenvía la IP real a la API con una clave interna, así un ataque al login no bloquea a los demás usuarios.

## Cómo ejecutarlo

Necesitas Docker con Compose v2 y los puertos 3000, 3001 y 5432 libres.

```bash
git clone https://github.com/EstebanPD/Productos-UPC.git
cd Productos-UPC
docker compose up -d --build
```

Abre **http://localhost:3001** y entra con los mismos usuarios de la demo.

La API queda en http://localhost:3000 y su estado en `/health`. Para ver el resumen de la carga, usa `docker compose logs csv-worker`. Para empezar de cero, `docker compose down -v`.

<details>
<summary>Ejecutarlo sin Docker para la API y el front</summary>

Requiere Node.js 22.

```bash
docker compose up -d db      # solo la base de datos

cd api
npm ci
npm run load                 # compila, migra y carga el CSV
npm run start:dev            # http://localhost:3000
```

En otra terminal:

```bash
cd web
npm ci
npm run dev                  # http://localhost:3001
```

</details>

<details>
<summary>Variables de entorno</summary>

Los archivos `.env` incluidos solo tienen valores de desarrollo local. En cualquier otro ambiente, define variables reales y cambia `JWT_SECRET`, `INTERNAL_API_KEY` y las contraseñas iniciales.

| Variable | Servicio | Descripción |
|---|---|---|
| `DATABASE_URL` | API, worker | Conexión a PostgreSQL |
| `JWT_SECRET` | API | Secreto de firma, mínimo 32 caracteres |
| `JWT_EXPIRES_IN` | API | Duración de la sesión (`8h` por defecto) |
| `CORS_ORIGIN` | API | Orígenes permitidos, separados por coma |
| `INTERNAL_API_KEY` | API, front | Clave compartida para confiar en la IP que reenvía el front |
| `DB_POOL_MAX` | API, worker | Conexiones máximas a la base (`10` por defecto) |
| `CSV_PATH` | Worker | Archivo a cargar |
| `SEED_ADMIN_USERNAME`, `SEED_ADMIN_PASSWORD` | Worker | Administrador inicial |
| `SEED_MANAGER_USERNAME`, `SEED_MANAGER_PASSWORD` | Worker | Manager inicial |
| `API_URL` | Front | URL de la API vista desde el servidor de Next |
| `COOKIE_SECURE` | Front | `true` cuando se sirve por HTTPS |

</details>

## API

Todas las rutas piden `Authorization: Bearer <token>`, salvo el login y `/health`.

| Recurso | Rutas | Escritura |
|---|---|---|
| Sesión | `POST /auth/login` · `GET /auth/me` | — |
| Productos | `GET` `POST /products` · `GET` `PUT` `DELETE /products/:id` | admin |
| Categorías | `GET` `POST /categories` · `GET /categories/tree` (admin) · `PUT` `DELETE /categories/:code` | admin |
| Subcategorías | `GET` `POST /categories/:code/subcategories` · `GET` `PUT` `DELETE /subcategories/:code` | admin |
| Usuarios (solo admin) | `GET` `POST /users` · `PUT` `DELETE /users/:id` · `PUT /users/:id/password` | admin |
| Estado | `GET /health` | — |

La colección [`productos-upc.postman_collection.json`](productos-upc.postman_collection.json) trae 43 peticiones listas para importar en Postman.

## Pruebas

```bash
cd api
npm ci
npm test
```

55 pruebas unitarias cubren la validación del CSV, el login, los permisos por rol, el límite de peticiones y las reglas de productos, categorías y usuarios.

## Autor

**Esteban Pinilla**, desarrollador full stack · [github.com/EstebanPD](https://github.com/EstebanPD)
