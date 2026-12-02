# Prompt 04: administrar usuarios y roles

## Lo que pedí

> ahora falta el ultimo modulo, hay que agregar la administracion de usuarios y roles desde el front, como solo tenemos dos roles confirmados que son admin y manager, este modulo solo debe ser para el rol admin y debe permitir un CRUD de usuarios con rol manager. Esta opcion puede estar alojada en el top menu pero que no se confunda con el cerrar sesion

## Lo que propuso e hizo la IA

- API `/users` solo para admin: listar, crear, cambiar correo, cambiar contraseña (endpoint aparte) y eliminar. Siempre con rol manager; los admin no se tocan.
- Endurecimiento del JWT: en cada petición se comprueba que el usuario exista y que el token sea posterior al último cambio de contraseña. Eliminar o cambiar la clave corta la sesión al instante.
- Aviso en el log de la API si arranca con migraciones pendientes (lo pedí después de un error por una migración sin aplicar).
- Front: menú superior con Productos, Categorías y Usuarios a la izquierda (solo admin), separado de "Cerrar sesión" a la derecha. Página `/users` con alta, cambio de correo, cambio de contraseña con botón "Mostrar" y eliminación con confirmación.

## Revisión

Pruebas unitarias del servicio, curl (403 para manager, 400 si se envía `role`, 404 al intentar tocar al admin, 409 por duplicado, 401 con el token viejo tras cambiar la clave o eliminar) y Playwright con dos navegadores: el admin elimina a un manager con sesión abierta y ese manager termina en el login al recargar.

Razones de cada decisión: [`../decisiones.md`](../decisiones.md#administración-de-usuarios-ampliación).
