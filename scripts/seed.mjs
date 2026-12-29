import 'dotenv/config';
import { connectDatabase, disconnectDatabase } from '../backend/src/config/database.js';
import { registerUser } from '../backend/src/services/auth.service.js';
import { createFunction } from '../backend/src/services/function.service.js';
import { User } from '../backend/src/models/User.js';
import { Tenant } from '../backend/src/models/Tenant.js';

const DEMO_FUNCTIONS = [
  {
    name: 'Hello World',
    slug: 'hello-world',
    description: 'Returns a simple JSON greeting.',
    language: 'javascript',
    sourceCode: `export default function handler(request) {
  console.log("Hello World invoked");
  return {
    status: 200,
    body: { message: "Hello from IsoCloud!", timestamp: new Date().toISOString() }
  };
}`,
  },
  {
    name: 'Calculator',
    slug: 'calculator',
    description: 'Accepts two numeric inputs and performs an allowed arithmetic operation.',
    language: 'javascript',
    sourceCode: `export default function handler(request) {
  const { a = 0, b = 0, op = "add" } = request.body || {};
  const x = Number(a);
  const y = Number(b);
  if (!Number.isFinite(x) || !Number.isFinite(y)) {
    return { status: 400, body: { error: "Inputs a and b must be finite numbers" } };
  }
  const ops = {
    add: x + y,
    sub: x - y,
    mul: x * y,
    div: y === 0 ? null : x / y,
  };
  if (!(op in ops)) {
    return { status: 400, body: { error: "Unsupported operation" } };
  }
  return { status: 200, body: { a: x, b: y, op, result: ops[op] } };
}`,
  },
  {
    name: 'JSON Formatter',
    slug: 'json-formatter',
    description: 'Returns formatted JSON from request body.',
    language: 'javascript',
    sourceCode: `export default function handler(request) {
  return {
    status: 200,
    body: { formatted: JSON.stringify(request.body ?? {}, null, 2) }
  };
}`,
  },
  {
    name: 'Request Inspector',
    slug: 'request-inspector',
    description: 'Returns approved non-sensitive request information.',
    language: 'javascript',
    sourceCode: `export default function handler(request) {
  return {
    status: 200,
    body: {
      method: request.method || "GET",
      query: request.query || {},
      hasBody: request.body !== undefined && request.body !== null
    }
  };
}`,
  },
  {
    name: 'Fibonacci',
    slug: 'fibonacci',
    description: 'Calculates a bounded Fibonacci sequence for performance demonstration.',
    language: 'javascript',
    sourceCode: `export default function handler(request) {
  const n = Math.min(40, Math.max(0, Number(request.body?.n ?? 20)));
  let a = 0, b = 1;
  for (let i = 0; i < n; i++) {
    [a, b] = [b, a + b];
  }
  return { status: 200, body: { n, value: a } };
}`,
  },
  {
    name: 'Timestamp Generator',
    slug: 'timestamp-generator',
    description: 'Returns the current ISO and Unix timestamps.',
    language: 'javascript',
    sourceCode: `export default function handler() {
  const now = new Date();
  return {
    status: 200,
    body: { iso: now.toISOString(), unixMs: now.getTime() }
  };
}`,
  },
  {
    name: 'KV Counter',
    slug: 'kv-counter',
    description: 'Demonstrates tenant-scoped KV storage operations.',
    language: 'javascript',
    sourceCode: `export default function handler() {
  const current = Number(kv.get("demo_counter") || 0);
  const next = current + 1;
  kv.set("demo_counter", next);
  return { status: 200, body: { counter: next } };
}`,
  },
];

async function runSeed() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Seed script is strictly for development environments');
  }

  await connectDatabase();

  const email = 'demo@isocloud.local';
  let user = await User.findOne({ email });
  let tenant;

  if (!user) {
    const res = await registerUser({
      name: 'Demo Developer',
      email,
      password: 'DemoPassword123!',
    });
    user = res.user;
    tenant = res.tenant;
    console.log('[seed] Created demo user:', email);
  } else {
    tenant = await Tenant.findById(user.tenantId);
    console.log('[seed] Using existing demo user:', email);
  }

  for (const fnDef of DEMO_FUNCTIONS) {
    try {
      await createFunction(tenant, user._id, fnDef);
      console.log(`[seed] Created demo function: ${fnDef.name}`);
    } catch {
      console.log(`[seed] Skipped existing function: ${fnDef.name}`);
    }
  }

  await disconnectDatabase();
  console.log('[seed] Done.');
}

runSeed().catch((err) => {
  console.error('[seed] Failed:', err.message);
  process.exit(1);
});
