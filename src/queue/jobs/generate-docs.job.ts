export interface GenerateDocsJob {
  endpointId: string;
  metadata: {
    path: string;
    fullPath: string;
    method: string;
    parameters?: Record<string, any>;
    responseType?: string;
    decorators?: Record<string, any>;
    handlerSource?: string;
  };
}
