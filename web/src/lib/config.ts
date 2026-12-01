import 'server-only';

/** URL interna de la API. Solo se usa en el servidor de Next: el navegador nunca la llama. */
export const API_URL = process.env.API_URL ?? 'http://localhost:3000';

export const SESSION_COOKIE = 'upc_session';

/** En local por http se desactiva; en cualquier despliegue real debe ser true. */
export const COOKIE_SECURE = process.env.COOKIE_SECURE === 'true';
