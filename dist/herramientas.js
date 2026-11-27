// Las herramientas del MCP del Admin. Cada una es una ruta del Admin de Treeflow, con el mismo nombre que
// tiene en el panel. Las de cambiar llevan `escribe: true`: no se ofrecen con TREEFLOW_ADMIN_SOLO_LECTURA, y el
// servidor las rechaza igual con una clave de sólo lectura.
import { z } from 'zod';
const enc = encodeURIComponent;
const id = (que) => z.string().min(1).max(100).describe(que);
const MAX_LOGS = 20_000;
export const HERRAMIENTAS = [
    // ── Leer ────────────────────────────────────────────────────────────────────────────────────
    {
        nombre: 'admin_resumen', escribe: false, parametros: {},
        descripcion: 'Cifras de la plataforma (workspaces, bots, uso) y si está el apagado general de los bots. Empieza por aquí.',
        hacer: async (c) => ({ resumen: await c.get('/platform-admin/overview'), plataforma: await c.get('/platform-admin/platform') }),
    },
    {
        nombre: 'admin_workspaces', escribe: false,
        descripcion: 'Lista los workspaces (los clientes), con su plan y su estado. Filtros opcionales.',
        parametros: {
            buscar: z.string().max(100).optional().describe('Parte del nombre o del id'),
            plan: z.string().max(50).optional().describe('free, standard, premium, enterprise, internal, partner'),
            estado: z.string().max(30).optional().describe('activo o suspendido'),
        },
        hacer: (c, a) => c.get('/platform-admin/workspaces', { search: a.buscar, tier: a.plan, estado: a.estado }),
    },
    {
        nombre: 'admin_workspace', escribe: false, parametros: { workspace_id: id('El id del workspace') },
        descripcion: 'Todo de un workspace: plan, límites, usuarios, bots, facturación y suscripción.',
        hacer: (c, a) => c.get(`/platform-admin/workspaces/${enc(a.workspace_id)}`),
    },
    {
        nombre: 'admin_bots', escribe: false,
        descripcion: 'Los bots de la plataforma con sus cifras de uso. Filtra por nombre, por workspace o por estado.',
        parametros: {
            buscar: z.string().max(100).optional(),
            workspace_id: z.string().max(100).optional(),
            estado: z.enum(['activo', 'apagado']).optional(),
            limite: z.number().int().min(1).max(1000).optional().describe('Por defecto 200'),
        },
        hacer: (c, a) => c.get('/platform-admin/bots', { search: a.buscar, workspace_id: a.workspace_id, estado: a.estado, limit: a.limite ?? 200 }),
    },
    {
        nombre: 'admin_bitacora', escribe: false,
        descripcion: 'La bitácora del Admin: quién hizo qué y cuándo (también lo hecho con claves de API). Opcional: de un workspace o bot.',
        parametros: { target_id: z.string().max(100).optional(), limite: z.number().int().min(1).max(500).optional() },
        hacer: (c, a) => c.get('/platform-admin/audit', { target_id: a.target_id, limit: a.limite ?? 100 }),
    },
    {
        nombre: 'admin_logs', escribe: false,
        descripcion: `Los logs del servidor en un rango (por defecto, los últimos 5 minutos). Devuelve como mucho las últimas ${MAX_LOGS} letras.`,
        parametros: {
            desde: z.string().max(40).optional().describe('ISO, p. ej. 2026-11-26T20:00:00Z'),
            hasta: z.string().max(40).optional().describe('ISO'),
        },
        hacer: async (c, a) => {
            const r = await c.get('/platform-admin/logs', { since: a.desde, until: a.hasta });
            const logs = r.logs ?? '';
            return { lineas: r.lines_count, recortado: logs.length > MAX_LOGS, logs: logs.slice(-MAX_LOGS) };
        },
    },
    {
        nombre: 'admin_instancia', escribe: false, parametros: {},
        descripcion: 'La instancia: licencia (activa, bloqueada, por qué), versión instalada, versiones publicadas, actualización en curso o programada e historial.',
        hacer: async (c) => ({ licencia: await c.get('/api/licencia/detalle'), actualizacion: await c.get('/api/licencia/actualizacion') }),
    },
    {
        nombre: 'admin_servidor', escribe: false, parametros: {},
        descripcion: 'Configuración › Servidor: las variables del .env que se cambian desde el Admin, lo del sistema, y de los secretos sólo si están puestos.',
        hacer: (c) => c.get('/api/licencia/servidor'),
    },
    {
        nombre: 'admin_dominio', escribe: false, parametros: {},
        descripcion: 'Configuración › Dominio y HTTPS: la dirección pública, directo o túnel, el certificado y las direcciones extra.',
        hacer: (c) => c.get('/api/licencia/entrada'),
    },
    {
        nombre: 'admin_correo', escribe: false, parametros: {},
        descripcion: 'Cómo está configurado el correo de la plataforma (sin claves).',
        hacer: (c) => c.get('/api/correo'),
    },
    {
        nombre: 'admin_diagnostico', escribe: false, parametros: {},
        descripcion: 'Configuración › Diagnóstico: prueba desde el servidor si llegan la app, el backend, el endpoint de respuesta de los helpdesks, el Maestro y cada helpdesk de las transferencias, y explica qué falla. Tarda unos segundos.',
        hacer: (c) => c.get('/api/licencia/diagnostico', undefined, 90_000),
    },
    {
        nombre: 'admin_publicaciones', escribe: false,
        descripcion: 'Las copias a Prod que esperan aprobación (o las de otro estado).',
        parametros: { estado: z.enum(['pendiente', 'aprobada', 'rechazada', 'todas']).optional().describe('Por defecto pendiente') },
        hacer: (c, a) => c.get('/platform-admin/publicaciones', { estado: a.estado ?? 'pendiente' }),
    },
    {
        nombre: 'admin_publicacion', escribe: false, parametros: { publicacion_id: id('El id de la publicación') },
        descripcion: 'El detalle de una copia a Prod: qué bot, de qué ambiente, qué cambia.',
        hacer: (c, a) => c.get(`/platform-admin/publicaciones/${enc(a.publicacion_id)}`),
    },
    // ── Cambiar ─────────────────────────────────────────────────────────────────────────────────
    {
        nombre: 'admin_suspender_workspace', escribe: true, delicada: true,
        descripcion: 'Suspende un workspace: sus usuarios no entran y sus bots dejan de contestar. No borra nada; se revierte con admin_reactivar_workspace.',
        parametros: { workspace_id: id('El id del workspace'), motivo: z.string().max(500).optional() },
        hacer: (c, a) => c.post(`/platform-admin/workspaces/${enc(a.workspace_id)}/deactivate`, { reason: a.motivo ?? null }),
    },
    {
        nombre: 'admin_reactivar_workspace', escribe: true, parametros: { workspace_id: id('El id del workspace') },
        descripcion: 'Reactiva un workspace suspendido.',
        hacer: (c, a) => c.post(`/platform-admin/workspaces/${enc(a.workspace_id)}/activate`),
    },
    {
        nombre: 'admin_cambiar_plan', escribe: true, delicada: true,
        descripcion: 'Cambia el plan de un workspace (y con él sus límites). Nunca borra nada. Si paga con Stripe, hay que pedir cancelar su suscripción.',
        parametros: {
            workspace_id: id('El id del workspace'),
            plan: z.string().min(1).max(50).describe('free, standard, premium, enterprise, internal o partner'),
            cancelar_suscripcion: z.boolean().optional().describe('Sólo si paga con Stripe: la cancela antes'),
        },
        hacer: (c, a) => c.put(`/platform-admin/workspaces/${enc(a.workspace_id)}/tier`, { tier: a.plan, cancelar_suscripcion: a.cancelar_suscripcion ?? false }),
    },
    {
        nombre: 'admin_apagar_bot', escribe: true, parametros: { tree_id: id('El id del bot') },
        descripcion: 'Apaga un bot: contesta un aviso de servicio no disponible. Se enciende con admin_encender_bot.',
        hacer: (c, a) => c.post(`/platform-admin/trees/${enc(a.tree_id)}/deactivate`),
    },
    {
        nombre: 'admin_encender_bot', escribe: true, parametros: { tree_id: id('El id del bot') },
        descripcion: 'Enciende un bot apagado.',
        hacer: (c, a) => c.post(`/platform-admin/trees/${enc(a.tree_id)}/activate`),
    },
    {
        nombre: 'admin_apagar_bots_del_workspace', escribe: true, delicada: true, parametros: { workspace_id: id('El id del workspace') },
        descripcion: 'Apaga todos los bots de un workspace.',
        hacer: (c, a) => c.post(`/platform-admin/workspaces/${enc(a.workspace_id)}/bots/deactivate-all`),
    },
    {
        nombre: 'admin_encender_bots_del_workspace', escribe: true, parametros: { workspace_id: id('El id del workspace') },
        descripcion: 'Enciende todos los bots de un workspace.',
        hacer: (c, a) => c.post(`/platform-admin/workspaces/${enc(a.workspace_id)}/bots/activate-all`),
    },
    {
        nombre: 'admin_apagado_general', escribe: true, delicada: true,
        descripcion: 'APAGADO DE EMERGENCIA: apaga (o vuelve a encender) TODOS los bots de TODOS los clientes. Pide confirmar: true. Úsalo sólo si el usuario lo pide expresamente.',
        parametros: { apagados: z.boolean().describe('true apaga todos, false los enciende'), confirmar: z.boolean().describe('Tiene que ser true') },
        hacer: (c, a) => c.put('/platform-admin/platform/bots-apagados', { apagados: a.apagados, confirm: a.confirmar }),
    },
    {
        nombre: 'admin_comprobar_licencia', escribe: true, parametros: {},
        descripcion: 'Le pregunta al Maestro ahora por la licencia y las versiones publicadas (lo que hace solo cada 12 h).',
        hacer: (c) => c.post('/api/licencia/comprobar'),
    },
    {
        nombre: 'admin_actualizar', escribe: true, delicada: true,
        descripcion: 'Actualiza la instancia a una versión publicada: respalda la base, cambia y comprueba que arranca; si no, vuelve sola. Unos minutos sin servicio. Nunca a una anterior.',
        parametros: { version: z.string().regex(/^\d+\.\d+\.\d+$/).describe('p. ej. 0.11.70') },
        hacer: (c, a) => c.post('/api/licencia/actualizacion', { version: a.version }),
    },
    {
        nombre: 'admin_programar_actualizacion', escribe: true, delicada: true,
        descripcion: 'Programa la actualización a una versión para una hora (por ejemplo, de madrugada).',
        parametros: { version: z.string().regex(/^\d+\.\d+\.\d+$/), cuando: z.string().max(40).describe('Fecha y hora ISO con zona, p. ej. 2026-11-27T03:00:00-06:00') },
        hacer: (c, a) => {
            const cuando = Date.parse(a.cuando);
            if (Number.isNaN(cuando))
                throw new Error('«cuando» no es una fecha ISO.');
            return c.post('/api/licencia/actualizacion/programada', { version: a.version, cuando: Math.floor(cuando / 1000) });
        },
    },
    {
        nombre: 'admin_cancelar_actualizacion_programada', escribe: true, parametros: {},
        descripcion: 'Cancela la actualización programada.',
        hacer: (c) => c.delete('/api/licencia/actualizacion/programada'),
    },
    {
        nombre: 'admin_cambiar_servidor', escribe: true, delicada: true,
        descripcion: 'Cambia variables de Configuración › Servidor (WORKERS, BACKEND_MEM_LIMIT, RESPALDO_HORA, RESPALDO_CONSERVAR, TZ, TREEFLOW_ESPERA_SEGUNDOS, VOZ). Reinicia sólo lo que cambió; si no queda sano, vuelve solo.',
        parametros: { valores: z.record(z.union([z.string(), z.number(), z.boolean()])).describe('{"WORKERS": 4}') },
        hacer: (c, a) => c.put('/api/licencia/servidor', { valores: a.valores }),
    },
    {
        nombre: 'admin_aprobar_publicacion', escribe: true, delicada: true,
        descripcion: 'Aprueba una copia a Prod: el bot de Prod pasa a ser la copia.',
        parametros: { publicacion_id: id('El id de la publicación'), comentario: z.string().max(2000).optional() },
        hacer: (c, a) => c.post(`/platform-admin/publicaciones/${enc(a.publicacion_id)}/aprobar`, { comentario: a.comentario ?? null }),
    },
    {
        nombre: 'admin_rechazar_publicacion', escribe: true,
        descripcion: 'Rechaza una copia a Prod, con un comentario para quien la pidió.',
        parametros: { publicacion_id: id('El id de la publicación'), comentario: z.string().max(2000).optional() },
        hacer: (c, a) => c.post(`/platform-admin/publicaciones/${enc(a.publicacion_id)}/rechazar`, { comentario: a.comentario ?? null }),
    },
];
/** Las que se ofrecen: con TREEFLOW_ADMIN_SOLO_LECTURA, sólo las de leer. */
export const herramientasVisibles = (soloLectura) => HERRAMIENTAS.filter((h) => !soloLectura || !h.escribe);
//# sourceMappingURL=herramientas.js.map