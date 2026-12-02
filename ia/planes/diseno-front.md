# Plan de diseño del Front (skill `frontend-design`)

**Tema:** herramienta interna para administrar un catálogo de productos identificados por código UPC. Audiencia: personal de catálogo (admin) y gerencia (consulta). Trabajo principal: encontrar un producto rápido y mantenerlo correcto.

**Idea visual:** la etiqueta de góndola. El UPC es lo que identifica a un producto en el anaquel, así que es el único elemento con color fuerte.

| Token | Valor | Uso |
|---|---|---|
| paper | `#eef1f4` | fondo frío, metal de estantería |
| surface | `#ffffff` | tablas y formularios |
| ink | `#17212c` | texto y barra superior |
| shelf | `#f6c623` | amarillo del borde del anaquel: códigos UPC, franja del detalle |
| danger | `#b42318` | eliminar |
| ok | `#0f6e4f` | confirmaciones |

**Tipografía:** una sola familia, Archivo (tiene eje de ancho; los títulos usan `font-stretch` ancho como rótulos de pasillo), con cifras tabulares para los códigos.

**Momento memorable:** el detalle del producto se ve como etiqueta de anaquel, con franja amarilla y el código de barras UPC-A real del producto dibujado en SVG a partir de sus 12 dígitos. El resto de la app es sobrio y denso.

**Revisión contra el brief:** descarté un tema oscuro con acento neón y las tarjetas con sombra (lecturas genéricas). La tabla es densa porque es una herramienta de trabajo.

# Revisión con la skill `web-design-guidelines`

Corregido tras la revisión:
- Enlace "Saltar al contenido" y `main` enfocable.
- Filtros del listado sincronizados con la URL (`?q=&category=&subcategory=&from=&to=`, en inglés por convención web).
- `translate="no"` en códigos UPC y de categoría.
- Aviso de cambios sin guardar en el formulario (`beforeunload`).
- `overscroll-behavior: contain` en el diálogo de eliminar; `-webkit-tap-highlight-color` explícito.
- Sin fechas calculadas en el cliente en el formulario nuevo (evita desajuste de hidratación).

Descartado a propósito:
- "Title Case" en botones: la interfaz está en español, que usa mayúscula inicial.
- Virtualizar la tabla: son ~110 filas; no lo justifica.
- `autoFocus` en el login se mantiene: es la única entrada principal de la página.
