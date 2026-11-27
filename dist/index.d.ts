#!/usr/bin/env node
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { ClienteDelAdmin } from './cliente.js';
export declare function crearServidor(cliente: ClienteDelAdmin, soloLectura: boolean): McpServer;
