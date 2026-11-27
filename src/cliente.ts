// El cliente HTTP del Admin de Treeflow: una clave de API del Admin (tfa_live_…) por cabecera.
//
// La clave se crea en el Admin de Treeflow, Configuración › Claves de API. Actúa como el administrador
// que la creó; con «Sólo lectura» el servidor rechaza todo lo que no sea leer, y ninguna clave llega a la
// consola, la migración, la entrada, entrar a un workspace ni a crear otras claves (lo decide el servidor:
// backend/core/platform_admin_auth.py de Treeflow, no este MCP).

export interface Configuracion {
  url: string;
  clave: string;
  soloLectura: boolean;
}

export function configuracion(env: NodeJS.ProcessEnv = process.env): Configuracion {
  const url = (env.TREEFLOW_URL || '').trim().replace(/\/+$/, '');
  const clave = (env.TREEFLOW_ADMIN_API_KEY || '').trim();
  if (!url) {
    throw new Error('Falta TREEFLOW_URL: la dirección del backend (https://api.tree-flow.com, o https://tu-dominio/backend en una instancia).');
  }
  if (!clave.startsWith('tfa_live_')) {
    throw new Error('Falta TREEFLOW_ADMIN_API_KEY (tfa_live_…): créala en el Admin de Treeflow, Configuración › Claves de API.');
  }
  return { url, clave, soloLectura: ['1', 'si', 'sí', 'true'].includes((env.TREEFLOW_ADMIN_SOLO_LECTURA || '').toLowerCase()) };
}

export class ErrorDelAdmin extends Error {
  constructor(public estado: number, mensaje: string) {
    super(mensaje);
  }
}

/** El `detail` de FastAPI en texto: una cadena, o la lista de errores de validación (422). */
function detalle(cuerpo: unknown): string {
  const d = (cuerpo as { detail?: unknown } | null)?.detail;
  if (typeof d === 'string') return d;
  if (Array.isArray(d)) return d.map((e) => `${(e?.loc ?? []).join('.')}: ${e?.msg ?? e}`).join('; ');
  return '';
}

export class ClienteDelAdmin {
  constructor(private conf: Configuracion, private buscar: typeof fetch = fetch) {}

  async pedir(metodo: string, ruta: string, opciones: { consulta?: Record<string, unknown>; cuerpo?: unknown; tiempo?: number } = {}) {
    const url = new URL(this.conf.url + ruta);
    for (const [k, v] of Object.entries(opciones.consulta ?? {})) {
      if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, String(v));
    }
    const respuesta = await this.buscar(url, {
      method: metodo,
      headers: {
        Authorization: `Bearer ${this.conf.clave}`,
        Accept: 'application/json',
        ...(opciones.cuerpo !== undefined ? { 'Content-Type': 'application/json' } : {}),
      },
      body: opciones.cuerpo !== undefined ? JSON.stringify(opciones.cuerpo) : undefined,
      signal: AbortSignal.timeout(opciones.tiempo ?? 60_000),
    });
    const texto = await respuesta.text();
    let cuerpo: unknown = texto;
    try {
      cuerpo = texto ? JSON.parse(texto) : null;
    } catch { /* no es JSON */ }
    if (!respuesta.ok) {
      const porque = detalle(cuerpo) || (typeof cuerpo === 'string' ? cuerpo.slice(0, 300) : '');
      throw new ErrorDelAdmin(respuesta.status, `Treeflow contestó ${respuesta.status}${porque ? `: ${porque}` : ''}`);
    }
    return cuerpo;
  }

  get = (ruta: string, consulta?: Record<string, unknown>, tiempo?: number) => this.pedir('GET', ruta, { consulta, tiempo });
  post = (ruta: string, cuerpo: unknown = {}) => this.pedir('POST', ruta, { cuerpo });
  put = (ruta: string, cuerpo: unknown) => this.pedir('PUT', ruta, { cuerpo });
  delete = (ruta: string) => this.pedir('DELETE', ruta);
}
