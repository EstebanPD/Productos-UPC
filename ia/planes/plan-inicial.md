# Plan de trabajo

## Borrador propuesto por la IA

1. **Base y carga (HU-01).** Monorepo con `api/` (NestJS + Prisma o TypeORM), `web/` (Next.js) e `ia/`. Migraciones Categoría → SubCategoría → Producto, más la carga idempotente con resumen y los dos usuarios.
2. **API (HU-02 a HU-04).** Login JWT, guards de rol, CRUD de productos, categorías y subcategorías, validación (400/404/409) y un filtro global de errores.
3. **Front.** Login y logout, tabla, detalle, formulario con selects dependientes (HU-E3) y botones ocultos para el manager.
4. **Cierre.** Tests con Jest (HU-E1), `/health` (HU-E2), README con `.env` y la carpeta `ia/` completa.

Propuesta adicional para el CSV: tabla de staging con todas las filas y reporte de rechazadas.

## Cambios que hice

| Paso | Cambio |
|---|---|
| 1 | ORM: **TypeORM**. La carga va en un **worker** dedicado solo al procesamiento del CSV. |
| 2 | Aprobado tal cual. |
| 3 | Usar las skills `frontend-design` (diseño) y `web-design-guidelines` (revisión). |
| 4 | Agregar **Docker** para todo el stack, partiendo del `docker-compose.yml` entregado. |
| Global | Criterio **OWASP**: no exponer información sensible ni implementar los requisitos inseguros. |

## Plan final ejecutado

1. Repo, modelo con migración TypeORM, worker de carga idempotente con staging (`import_rows`), servicio `csv-worker` en Docker.
2. API: auth JWT (POST, expiración, secreto solo en servidor), guards de rol, CRUD, catálogo de solo lectura, errores sin filtrar detalles.
3. Front Next.js con sesión en cookie httpOnly y llamadas a la API desde el servidor (Server Actions), diseño con `frontend-design`, revisión con `web-design-guidelines`.
4. Pruebas Jest, `/health` como healthcheck, stack completo en docker-compose (`db` → `csv-worker` → `api` → `web`), README y esta carpeta.
