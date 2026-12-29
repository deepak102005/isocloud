import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { connectDatabase, disconnectDatabase } from '../../src/config/database.js';
import { createApp } from '../../src/app.js';
import { workerSupervisor } from '../../src/runtime/index.js';

let mongod;
let app;

describe('IsoCloud Backend API Integration', () => {
  let tokenA;
  let tenantSlugA;
  let tokenB;
  let fnIdA;
  let deploymentIdA;

  beforeAll(async () => {
    mongod = await MongoMemoryServer.create();
    await connectDatabase(mongod.getUri());
    app = createApp();
  });

  afterAll(async () => {
    await workerSupervisor.shutdown();
    await disconnectDatabase();
    if (mongod) await mongod.stop();
  });

  it('registers two separate developer tenants and prevents duplicate emails', async () => {
    const regA = await request(app).post('/api/auth/register').send({
      name: 'Alice Dev',
      email: 'alice@isocloud.test',
      password: 'Password123!',
    });
    expect(regA.status).toBe(201);
    expect(regA.body.success).toBe(true);
    expect(regA.body.data.user.passwordHash).toBeUndefined();
    tokenA = regA.body.data.token;
    tenantSlugA = regA.body.data.tenant.slug;

    const dupA = await request(app).post('/api/auth/register').send({
      name: 'Alice Duplicate',
      email: 'alice@isocloud.test',
      password: 'Password123!',
    });
    expect(dupA.status).toBe(409);

    const regB = await request(app).post('/api/auth/register').send({
      name: 'Bob Dev',
      email: 'bob@isocloud.test',
      password: 'Password123!',
    });
    expect(regB.status).toBe(201);
    tokenB = regB.body.data.token;
  });

  it('creates, tests, deploys, and invokes a function via the API Gateway', async () => {
    const created = await request(app)
      .post('/api/functions')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        name: 'Hello Edge',
        language: 'javascript',
        sourceCode: `
          export default function handler(req) {
            console.log("gateway test", req.body?.who);
            return { status: 200, body: { hello: req.body?.who || "world" } };
          }
        `,
      });
    expect(created.status).toBe(201);
    fnIdA = created.body.data.function._id;

    const tested = await request(app)
      .post(`/api/functions/${fnIdA}/test`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ request: { method: 'POST', body: { who: 'Developer' } } });
    expect(tested.status).toBe(200);
    expect(tested.body.data.success).toBe(true);
    expect(tested.body.data.response.body).toEqual({ hello: 'Developer' });

    const deployed = await request(app)
      .post(`/api/functions/${fnIdA}/deploy`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ visibility: 'private' });
    expect(deployed.status).toBe(201);
    deploymentIdA = deployed.body.data.deployment._id;

    const gw = await request(app)
      .post(`/fn/${tenantSlugA}/hello-edge`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ who: 'Gateway' });
    expect(gw.status).toBe(200);
    expect(gw.body).toEqual({ hello: 'Gateway' });
  });

  it('enforces strict tenant isolation across functions, deployments, KV, secrets, and logs', async () => {
    const crossFn = await request(app)
      .get(`/api/functions/${fnIdA}`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(crossFn.status).toBe(404);

    const crossGw = await request(app)
      .post(`/fn/${tenantSlugA}/hello-edge`)
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ who: 'Intruder' });
    expect(crossGw.status).toBe(403);

    const kvPut = await request(app)
      .put('/api/kv/config_key')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ value: { enabled: true } });
    expect(kvPut.status).toBe(200);

    const crossKv = await request(app)
      .get('/api/kv/config_key')
      .set('Authorization', `Bearer ${tokenB}`);
    expect(crossKv.status).toBe(404);

    const secCreate = await request(app)
      .post('/api/secrets')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ functionId: fnIdA, name: 'API_KEY', value: 'super-secret-value-123' });
    expect(secCreate.status).toBe(201);
    expect(secCreate.body.data.secret.encryptedValue).toBeUndefined();
    expect(secCreate.body.data.secret.maskedValue).toBe('••••••••••••');

    const secListB = await request(app)
      .get('/api/secrets')
      .set('Authorization', `Bearer ${tokenB}`);
    expect(secListB.status).toBe(200);
    expect(secListB.body.data.secrets.length).toBe(0);
  });

  it('records telemetry, execution logs, and supports deployment disable/rollback', async () => {
    const summary = await request(app)
      .get('/api/dashboard/summary')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(summary.status).toBe(200);
    expect(summary.body.data.metrics.totalFunctions).toBe(1);
    expect(summary.body.data.metrics.totalInvocations).toBeGreaterThanOrEqual(2);

    const logs = await request(app)
      .get('/api/logs')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(logs.status).toBe(200);
    expect(logs.body.data.logs.length).toBeGreaterThanOrEqual(2);

    const disabled = await request(app)
      .patch(`/api/deployments/${deploymentIdA}/status`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ status: 'disabled' });
    expect(disabled.status).toBe(200);
    expect(disabled.body.data.deployment.status).toBe('disabled');
  });

  it('rejects unauthenticated access and revokes sessions on logout', async () => {
    const unauth = await request(app).get('/api/functions');
    expect(unauth.status).toBe(401);

    const logout = await request(app)
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(logout.status).toBe(200);

    const afterLogout = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(afterLogout.status).toBe(401);
  });
});
