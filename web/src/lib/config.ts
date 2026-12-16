import 'server-only';

/** URL interna de la API. Solo se usa en el servidor de Next: el navegador nunca la llama. */
export const API_URL = process.env.API_URL ?? 'http://localhost:3000';

export const SESSION_COOKIE = 'upc_session';

/** Clave compartida con la API para que confíe en la IP reenviada. Nunca llega al navegador. */
export const INTERNAL_API_KEY = process.env.INTERNAL_API_KEY ?? '';

/** En local por http se desactiva; en cualquier despliegue real debe ser true. */
export const COOKIE_SECURE = process.env.COOKIE_SECURE === 'true';
