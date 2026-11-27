export interface Configuracion {
    url: string;
    clave: string;
    soloLectura: boolean;
}
export declare function configuracion(env?: NodeJS.ProcessEnv): Configuracion;
export declare class ErrorDelAdmin extends Error {
    estado: number;
    constructor(estado: number, mensaje: string);
}
export declare class ClienteDelAdmin {
    private conf;
    private buscar;
    constructor(conf: Configuracion, buscar?: typeof fetch);
    pedir(metodo: string, ruta: string, opciones?: {
        consulta?: Record<string, unknown>;
        cuerpo?: unknown;
        tiempo?: number;
    }): Promise<unknown>;
    get: (ruta: string, consulta?: Record<string, unknown>, tiempo?: number) => Promise<unknown>;
    post: (ruta: string, cuerpo?: unknown) => Promise<unknown>;
    put: (ruta: string, cuerpo: unknown) => Promise<unknown>;
    delete: (ruta: string) => Promise<unknown>;
}
