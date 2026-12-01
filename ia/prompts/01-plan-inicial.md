# Prompt 1: pedir un plan

**Prompt (desde una sugerencia del proyecto en Claude):**

> Ayúdame a elaborar un plan para este proyecto. Pregúntame qué intento lograr y con qué cuento. Luego redacta un plan corto de dos a cuatro pasos y espera mis cambios antes de empezar el primer paso.

**Contexto entregado a la IA:** el paquete del candidato (PDF, README, `data/productos.csv`, `docker-compose.yml`).

**Qué hizo la IA antes de responder:**
- Leyó el PDF completo y perfiló el CSV con un script. Encontró filas problemáticas (UPC duplicados, de 11 dígitos, en notación científica, con letra O, coma sin comillas, códigos vacíos, subcategoría de otra categoría, fecha no ISO, modificación anterior al alta, códigos en minúsculas).
- Señaló que varios requisitos del PDF son inseguros (ver `../decisiones.md`).

**Preguntas que me hizo:** tiempo disponible, si ya había repo, cómo tratar los requisitos inseguros y si escribía el código o me guiaba.
