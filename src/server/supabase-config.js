export function getSupabaseConfig(env = process.env) {
  const url = env.SUPABASE_URL?.trim();
  const serviceRoleKey = env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!url || !serviceRoleKey) {
    throw new Error('Falta configurar SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY.');
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(url);
  } catch {
    throw new Error('SUPABASE_URL debe ser una URL HTTP o HTTPS válida.');
  }

  if (!['http:', 'https:'].includes(parsedUrl.protocol) || !parsedUrl.hostname) {
    throw new Error('SUPABASE_URL debe ser una URL HTTP o HTTPS válida.');
  }

  return { url, serviceRoleKey };
}
