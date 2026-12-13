export interface ToolArgumentSchema {
  type?: 'string' | 'integer' | 'number' | 'boolean' | 'array' | 'object'; description?: string; default?: boolean;
  minLength?: number; maxLength?: number; minimum?: number; maximum?: number; enum?: readonly string[];
  [key: string]: unknown;
}
export interface AppToolDescriptor {
  namespace: string; name: string; description: string;
  annotations?: { destructiveHint?: boolean };
  inputSchema: { type: 'object'; properties: Record<string, ToolArgumentSchema>;
    required?: readonly string[]; additionalProperties: false };
}
