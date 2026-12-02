# Uso de IA en esta prueba

## Herramientas
- **Claude (Claude Code, en un proyecto de Claude):** análisis del enunciado y del CSV, plan, código, pruebas y documentación. Ejecutó y probó todo en un contenedor: Postgres y la API con `curl`, el Front con Playwright y el stack completo con `docker compose`.
- **Skills:** `anthropics/skills@frontend-design` para la dirección visual y `vercel-labs/agent-skills@web-design-guidelines` para revisar accesibilidad y UX.

## Cómo la usé
1. Le pedí un plan corto con preguntas previas: [`prompts/01-plan-inicial.md`](prompts/01-plan-inicial.md).
2. Respondí y ajusté el plan (TypeORM, worker, Docker, skills, OWASP): [`prompts/02-respuestas-y-ajustes.md`](prompts/02-respuestas-y-ajustes.md) y [`planes/plan-inicial.md`](planes/plan-inicial.md).
3. La IA escribió el código en commits pequeños (Conventional Commits). Yo revisé cada commit.
4. Diseño del Front y revisión de guías: [`planes/diseno-front.md`](planes/diseno-front.md).
5. Ampliación con el módulo de administración de categorías: [`prompts/03-administrar-categorias.md`](prompts/03-administrar-categorias.md).
6. Ampliación con la administración de usuarios manager: [`prompts/04-administrar-usuarios.md`](prompts/04-administrar-usuarios.md).

## Qué acepté, qué modifiqué y qué descarté
Ver [`decisiones.md`](decisiones.md). Lo más importante: **no implementé los requisitos inseguros del enunciado** (secreto JWT enviado por el Front, token sin expiración, contraseñas legibles, credenciales en la URL, borrado por GET, errores con detalle técnico). Cada uno tiene su alternativa y su justificación.

## Cómo verifiqué lo generado
- Cada endpoint probado con `curl` (401, 403, 404, 400, 409, 429, 405 y los casos felices).
- El flujo del Front probado en un navegador headless: login inválido y válido, validaciones, UPC duplicado, selección dependiente, crear, editar, eliminar con confirmación, 404, logout y vista del manager.
- El stack completo levantado desde cero con `docker compose down -v && docker compose up -d`, más una segunda carga para comprobar la idempotencia.
- 49 pruebas unitarias con Jest.
