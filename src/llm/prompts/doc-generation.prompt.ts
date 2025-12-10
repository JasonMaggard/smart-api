export function buildDocPrompt(endpoint: { path: string; method: string; parameters?: Record<string, any>; responseType?: string; handlerSource?: string }) {
  const sourceSection = endpoint.handlerSource
    ? `\n\nHandler Implementation:\n\`\`\`typescript\n${endpoint.handlerSource}\n\`\`\`\n\nUse the handler code to understand what the endpoint does and generate accurate documentation.`
    : '';

  return `You are an expert API writer. Generate API documentation for this endpoint in JSON format only.

Path: ${endpoint.path}
Method: ${endpoint.method}
Parameters: ${JSON.stringify(endpoint.parameters || {})}
Response Type: ${endpoint.responseType || 'unknown'}${sourceSection}

Provide the following JSON fields:
- description: concise description (2-3 sentences) based on what the handler code does
- parameters: object mapping parameter names to descriptions (optional)
- usageNotes: string (optional)
- exampleRequest: string (optional)
- exampleResponse: string (optional)
- exampleCurlCommand: string (optional)
- exampleJavaScript: string (optional)
- examplePython: string (optional)

Return ONLY valid JSON and nothing else.`;
}
