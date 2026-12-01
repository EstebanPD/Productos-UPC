# Uso de IA en esta prueba

## Herramientas
- **Claude (Claude Code, modelo Opus)**: planificación, análisis del CSV, generación de código y documentación. Trabajó en un hilo de proyecto; yo (el candidato) revisé cada commit antes de aceptarlo.
- Skills de front: `vercel-labs/agent-skills@web-design-guidelines` y `anthropics/skills@frontend-design`.

## Cómo la usé
1. Le pedí leer el PDF, el README y el CSV y proponer un plan de 2 a 4 pasos (ver `planes/plan-inicial.md`).
2. Revisé y ajusté el plan (TypeORM, un worker dedicado al CSV, Docker para todo, skills de diseño para el front, criterio OWASP).
3. La IA escribe el código en commits pequeños; yo reviso cada uno.

## Qué acepté, qué modifiqué y qué descarté
Ver `decisiones.md`.
