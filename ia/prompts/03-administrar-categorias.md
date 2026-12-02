# Prompt 03: administrar categorías y subcategorías

## Lo que pedí

> ahora vamos a crear el CRUD para las categorias y subcategorias, criterios de aceptacion:
>
> * modulo solo para el rol administrador
> * al lado del boton "nuevo producto" crear el boton "administrar categorias"
> * dentro de la ruta /categories se pueden crear categorias principales y crear/anidar subcategorias
> * las nuevas categorias y subcategorias deben vivir en la misma tabla de las ya existentes, de esta manera cuando se gestione un producto la informacion mantiene actualizada

## Lo que propuso e hizo la IA

- API: `POST/PUT/DELETE` sobre `/categories` y `/subcategories`, más `GET /categories/tree` para la pantalla. Todo con `@Roles(admin)`.
- Migración nueva que agrega `name` a las dos tablas existentes. No se crearon tablas nuevas.
- El código queda fijo y lo que se edita es el nombre. Solo se elimina lo que está vacío.
- Front: botón "Administrar categorías" junto a "Nuevo producto" (solo admin) y página `/categories` con alta de categoría, alta de subcategoría con el prefijo fijo, renombrar y eliminar con confirmación. El manager ve un aviso si entra por URL.
- Las listas del formulario y de los filtros muestran ahora `CÓDIGO · Nombre`.

## Revisión

Probado con pruebas unitarias del servicio, curl contra la API (403 para manager, 409 al duplicar o al borrar algo en uso) y Playwright: crear `HOG`, anidar `HOG-LIM`, registrar un producto en ella, intentar borrarla con el producto (bloqueado) y luego borrar todo.

Las razones de cada decisión están en [`../decisiones.md`](../decisiones.md#administración-de-categorías-ampliación).
