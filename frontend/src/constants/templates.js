export const DEFAULT_JS_FUNCTION = `export default function handler(request) {
  console.log("Function executed successfully");

  return {
    status: 200,
    body: {
      message: "Hello from IsoCloud!",
      timestamp: new Date().toISOString(),
      input: request.body ?? null
    }
  };
}`;

export const DEFAULT_TS_FUNCTION = `interface RequestContext {
  method?: string;
  query?: Record<string, string>;
  body?: Record<string, unknown>;
}

export default function handler(request: RequestContext) {
  console.log("TypeScript function executed");

  return {
    status: 200,
    body: {
      message: "Hello from IsoCloud (TypeScript)!",
      timestamp: new Date().toISOString(),
      input: request.body ?? null
    }
  };
}`;
