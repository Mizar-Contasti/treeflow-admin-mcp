import { z } from 'zod';
import type { ClienteDelAdmin } from './cliente.js';
export interface Herramienta {
    nombre: string;
    descripcion: string;
    escribe: boolean;
    delicada?: boolean;
    conClaveDeCambios?: boolean;
    parametros: z.ZodRawShape;
    hacer: (c: ClienteDelAdmin, a: any) => Promise<unknown>;
}
export declare const HERRAMIENTAS: Herramienta[];
/** Las que se ofrecen: con TREEFLOW_ADMIN_SOLO_LECTURA, sólo las de leer. */
export declare const herramientasVisibles: (soloLectura: boolean) => Herramienta[];
