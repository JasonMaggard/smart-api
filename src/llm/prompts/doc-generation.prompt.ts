export function buildDocPrompt(endpoint: { path: string; method: string; parameters?: Record<string, any>; responseType?: string }) {
  return `You are an expert API writer. Generate API documentation for this endpoint in JSON format only.

Path: ${endpoint.path}
Method: ${endpoint.method}
Parameters: ${JSON.stringify(endpoint.parameters || {})}
Response Type: ${endpoint.responseType || 'unknown'}

Provide the following JSON fields:
- description: concise description (2-3 sentences)
- parameters: object mapping parameter names to descriptions (optional)
- usageNotes: string (optional)
- exampleRequest: string (optional)
- exampleResponse: string (optional)

Return ONLY valid JSON and nothing else.`;
}
