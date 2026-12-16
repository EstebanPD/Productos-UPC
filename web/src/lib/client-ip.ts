import 'server-only';
import { headers } from 'next/headers';
import { INTERNAL_API_KEY } from './config';

/** Cabeceras para que la API cuente el límite de peticiones por persona y no por servidor. */
export async function clientIpHeaders(): Promise<Record<string, string>> {
  if (!INTERNAL_API_KEY) return {};
  const h = await headers();
  const ip = h.get('x-real-ip') ?? h.get('x-forwarded-for')?.split(',')[0]?.trim();
  return ip ? { 'X-Client-IP': ip, 'X-Internal-Key': INTERNAL_API_KEY } : {};
}
