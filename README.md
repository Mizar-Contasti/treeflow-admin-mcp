# 🛠️ Treeflow Admin MCP

Conecta **Claude Desktop**, **Claude Code**, **Cursor** o cualquier cliente MCP al **Admin de tu Treeflow**: consulta y
administra la plataforma en lenguaje natural. Puedes ver workspaces y bots, revisar la instancia (licencia, versiones,
servidor, dominio), lanzar el diagnóstico, actualizar y aprobar copias a Prod.

Es aparte del [MCP de la app](https://github.com/Mizar-Contasti/tree-flow-mcp), que diseña y entrena bots dentro de un workspace.
Este trabaja a nivel de la plataforma, con una clave del **Admin**.

## ⚡ Conectarlo

### 1. Crea una clave en el Admin

En el Admin de Treeflow (`/admin-app`), entra a **Configuración › Claves de API** y crea una:

- **Sólo lectura**: consulta, pero no cambia nada. Es la recomendada para empezar.
- **Lectura y cambios**: también suspende workspaces, cambia planes, enciende o apaga bots, actualiza…

Copia la clave (`tfa_live_…`): se ve una sola vez. Caduca a los días que elijas (90 por defecto).

### 2. Pega la configuración en tu cliente

```json
{
  "mcpServers": {
    "treeflow-admin": {
      "command": "npx",
      "args": ["-y", "github:Mizar-Contasti/treeflow-admin-mcp"],
      "env": {
        "TREEFLOW_URL": "https://api.tree-flow.com",
        "TREEFLOW_ADMIN_API_KEY": "tfa_live_tu_clave"
      }
    }
  }
}
```

- **`TREEFLOW_URL`**: la dirección del backend. En app.tree-flow.com es `https://api.tree-flow.com`; en una instancia propia, `https://tu-dominio/backend`.
- **`TREEFLOW_ADMIN_SOLO_LECTURA`** (opcional, `1`): no ofrece ninguna herramienta que cambie algo, aunque la clave lo permita.

En Claude Code: `claude mcp add treeflow-admin -e TREEFLOW_URL=… -e TREEFLOW_ADMIN_API_KEY=… -- npx -y github:Mizar-Contasti/treeflow-admin-mcp`.

## 🧰 Herramientas

**Leer**

| Herramienta | Qué hace |
|---|---|
| `admin_resumen` | Cifras de la plataforma y si está el apagado general |
| `admin_workspaces` / `admin_workspace` | Los workspaces con su plan y estado, y el detalle de uno |
| `admin_bots` | Los bots con sus cifras de uso |
| `admin_bitacora` | Quién hizo qué en el Admin (también con claves) |
| `admin_logs` | Los logs del servidor en un rango (pide una clave de «Lectura y cambios»: traen líneas de todos los workspaces) |
| `admin_instancia` | Licencia, versión, versiones publicadas, actualización en curso o programada |
| `admin_servidor` / `admin_dominio` / `admin_correo` | Configuración › Servidor, Dominio y HTTPS, Correo (sin secretos) |
| `admin_diagnostico` | Qué llega y qué no, probado desde el servidor |
| `admin_publicaciones` / `admin_publicacion` | Las copias a Prod que esperan aprobación |

**Cambiar** (con una clave de «Lectura y cambios»)

| Herramienta | Qué hace |
|---|---|
| `admin_suspender_workspace` / `admin_reactivar_workspace` | Suspender o reactivar un cliente |
| `admin_cambiar_plan` | Cambiar el plan y sus límites (nunca borra nada) |
| `admin_apagar_bot` / `admin_encender_bot`, `…_bots_del_workspace` | Apagar o encender bots |
| `admin_comprobar_licencia` | Preguntar al Maestro ahora |
| `admin_actualizar`, `admin_programar_actualizacion`, `admin_cancelar_actualizacion_programada` | Actualizar la instancia |
| `admin_cambiar_servidor` | Las variables de Configuración › Servidor |
| `admin_aprobar_publicacion` / `admin_rechazar_publicacion` | Decidir una copia a Prod |

## 🔒 Lo que una clave nunca hace

Lo decide el servidor de Treeflow, no este MCP, así que tampoco se puede con otro cliente:

- El servidor sólo deja a una clave las rutas de esta lista; cualquier otra, también las que se añadan mañana, se rechaza.
- Nada de la **consola** del servidor, **Reparar instalación**, la **migración**, **Dominio y HTTPS** (cambiarlo), activar la
  licencia, las credenciales del **correo**, los ajustes básicos, los **pagos** ni el **apagado general** de los bots.
- No vuelve a una **versión anterior**.
- No **entra a un workspace** como si fuera alguien ni **borra** workspaces.
- No toca tu **cuenta** ni crea, lista o revoca **claves**: eso, sólo con tu sesión en el Admin.
- Con «Sólo lectura», nada que no sea leer.

Todo lo que se hace con una clave queda en la bitácora del Admin como `tu-correo (clave <nombre>)`. Revócala en
Configuración › Claves de API en cuanto no la uses.

## Desarrollo

```sh
npm install
npm test        # compila y prueba contra un Treeflow de mentira
```

Hace falta Treeflow 0.11.71 o posterior, que es el que tiene las claves de API del Admin.
