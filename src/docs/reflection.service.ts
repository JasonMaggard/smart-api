import { Injectable, OnModuleInit } from '@nestjs/common';
import { DiscoveryService, Reflector } from '@nestjs/core';
import { PATH_METADATA, METHOD_METADATA } from '@nestjs/common/constants';
import { RequestMethod } from '@nestjs/common';
import { getMetadataStorage } from 'class-validator';

export interface EndpointMetadata {
  controller: string;
  handler: string;
  path: string;
  parameters?: Record<string, any> | null;
  method: string;
  fullPath: string;
  paramTypes: string[];
  bodySchema?: Record<string, any> | null;
  returnType?: string;
  rawMetadata?: Record<string, any>;
  handlerSource?: string;
}

@Injectable()
export class ReflectionService implements OnModuleInit {
  private endpoints: EndpointMetadata[] = [];

  constructor(private readonly discovery: DiscoveryService, private readonly reflector: Reflector) {}

  onModuleInit() {
    // Discover endpoints at startup
    this.refresh().catch((err) => console.error('Reflection refresh failed at startup:', err));
  }

  /**
   * Public accessor for discovered endpoint metadata.
   */
  extractEndpointMetadata(): EndpointMetadata[] {
    return this.endpoints;
  }

  /**
   * Re-scan application controllers and rebuild the metadata cache.
   */
  async refresh(): Promise<EndpointMetadata[]> {
    const controllers = this.discovery.getControllers();
    const endpoints: EndpointMetadata[] = [];

    for (const wrapper of controllers) {
      const instance = wrapper.instance as Record<string, any> | undefined;
      const metatype = wrapper.metatype as any;
      if (!instance || !metatype) continue;

      const controllerPath: string = this.reflector.get(PATH_METADATA, metatype) || '';
      const proto = Object.getPrototypeOf(instance);

      for (const key of Object.getOwnPropertyNames(proto)) {
        if (key === 'constructor') continue;
        const handler = proto[key];
        if (typeof handler !== 'function') continue;

        const routePath = this.reflector.get(PATH_METADATA, handler) ?? '';
        const methodMeta = this.reflector.get(METHOD_METADATA, handler) as unknown;
        if (methodMeta === undefined || methodMeta === null) continue; // not an HTTP handler

        // METHOD_METADATA may be a RequestMethod enum (number) or a string. Normalize to uppercase string.
        let method: string;
        if (typeof methodMeta === 'string') {
          method = methodMeta.toUpperCase();
        } else if (typeof methodMeta === 'number') {
          // Map enum numeric value back to its name (e.g., RequestMethod.GET -> 'GET')
          method = (RequestMethod[methodMeta] && String(RequestMethod[methodMeta]).toUpperCase()) || String(methodMeta);
        } else {
          method = String(methodMeta).toUpperCase();
        }

        const paramTypes: any[] = Reflect.getMetadata('design:paramtypes', proto, key) || [];
        const returnType: any = Reflect.getMetadata('design:returntype', proto, key);

        // Build simple param type names
        const paramTypeNames = paramTypes.map((p) => (p && p.name) || 'unknown');

        // Attempt to find a body DTO among params (non-primitive, non-request/response)
        const bodyDto = paramTypes.find((p) => p && typeof p === 'function' && !['Object', 'String', 'Number', 'Boolean', 'Array'].includes(p.name));
        const bodySchema = bodyDto ? this.buildSchemaFromDto(bodyDto) : null;

        // Collect raw metadata keys & values for the handler (useful for ApiOperation / ApiResponse)
        const rawKeys = Reflect.getMetadataKeys(handler) as any[];
        const rawMetadata: Record<string, any> = {};
        for (const mk of rawKeys) {
          try {
            rawMetadata[String(mk)] = Reflect.getMetadata(mk, handler);
          } catch (e) {
            rawMetadata[String(mk)] = '<unserializable metadata>';
          }
        }

        // Normalize full path
        const routePart = Array.isArray(routePath) ? routePath[0] : routePath || '';
        const fullPath = `/${controllerPath}/${routePart}`.replace(/\/+/g, '/').replace(/(?!^)\/$/, '');

        // Extract handler source code
        let handlerSource: string | undefined;
        try {
          handlerSource = handler.toString();
        } catch (e) {
          handlerSource = undefined;
        }

        console.log(`Endpoint: ${fullPath}, method: ${method}`);

        endpoints.push({
          controller: metatype.name,
          handler: key,
          path: routePart,
          method: method.toUpperCase(),
          fullPath,
          paramTypes: paramTypeNames,
          bodySchema,
          parameters: bodySchema || null,
          returnType: (returnType && returnType.name) || 'unknown',
          rawMetadata,
          handlerSource,
        });
      }
    }

    this.endpoints = endpoints;
    console.log(`ReflectionService: discovered ${endpoints.length} endpoint(s)`);
    return endpoints;
  }

  /**
   * Build a naive schema from a DTO class using class-validator metadata where available.
   * This is intentionally lightweight — for production consider using class-transformer/class-validator
   * metadata to JSON Schema libraries.
   */
  private buildSchemaFromDto(dto: Function): Record<string, any> {
    try {
      const meta = getMetadataStorage();
      const validationMetas = meta.getTargetValidationMetadatas(dto as any, dto.name, false, false);
      const grouped: Record<string, any> = {};
      for (const m of validationMetas) {
        const prop = m.propertyName;
        grouped[prop] = grouped[prop] || { property: prop, validators: [] };
        grouped[prop].validators.push({ type: m.type, constraints: m.constraints || [] });
      }

      // Get design:type for properties where possible
      const prototype = (dto as any).prototype || {};
      for (const prop of Object.keys(grouped)) {
        const type = Reflect.getMetadata('design:type', prototype, prop);
        grouped[prop].type = (type && type.name) || 'unknown';
      }

      return grouped;
    } catch (err) {
      console.warn('buildSchemaFromDto: failed to build schema for DTO', dto && dto.name, err.message || err);
      return {};
    }
  }
}
