/**
 * GRN happy-path API test (no frontend).
 *
 * Prerequisites:
 * - Postgres running and reachable at `DATABASE_URL` (see `test/load-test-env.ts`; non-`postgresql:` URLs from `.env` fall back to local).
 * - Schema applied: `npx prisma migrate deploy` (or your usual migrate workflow) against that database.
 */

import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { App } from 'supertest/types';
import { DocumentState, PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { AppModule } from '../src/app.module';
import { seedE2eGrnActor } from './e2e-seed';

describe('GRN happy path (e2e)', () => {
  let app: INestApplication<App>;
  let accessToken: string;

  beforeAll(async () => {
    const actor = await seedE2eGrnActor();

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();

    const loginRes = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: actor.email, password: actor.password })
      .expect(200);

    accessToken = loginRes.body.accessToken as string;
    expect(accessToken).toBeTruthy();
  }, 120_000);

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  it('creates master data, GRN draft, then confirms with doc number', async () => {
    const suffix = randomUUID().slice(0, 8);
    const authHeader = { Authorization: `Bearer ${accessToken}` };

    const supplierRes = await request(app.getHttpServer())
      .post('/api/master-data/suppliers')
      .set(authHeader)
      .send({ code: `S-${suffix}`, name: `Supplier ${suffix}` })
      .expect(200);
    const supplierId = supplierRes.body.id as string;

    const whRes = await request(app.getHttpServer())
      .post('/api/master-data/warehouses')
      .set(authHeader)
      .send({ code: `W-${suffix}`, name: `Warehouse ${suffix}`, siteCode: 'TBL' })
      .expect(200);
    const warehouseId = whRes.body.id as string;

    const matRes = await request(app.getHttpServer())
      .post('/api/master-data/raw-materials')
      .set(authHeader)
      .send({ code: `M-${suffix}`, name: `Cement ${suffix}`, unit: 't' })
      .expect(200);
    const rawMaterialId = matRes.body.id as string;

    const receiptDate = new Date().toISOString();
    const grnCreate = await request(app.getHttpServer())
      .post('/api/grn')
      .set(authHeader)
      .send({
        supplierId,
        warehouseId,
        receiptDate,
        currency: 'GEL',
        items: [
          {
            rawMaterialId,
            quantity: 2.5,
            unit: 't',
            unitPriceExVat: 100,
            vatRatePercent: 18,
          },
        ],
      })
      .expect(200);

    expect(grnCreate.body.status).toBe(DocumentState.DRAFT);
    expect(grnCreate.body.docNo).toBeNull();
    const grnId = grnCreate.body.id as string;

    const grnConfirm = await request(app.getHttpServer())
      .post(`/api/grn/${grnId}/confirm`)
      .set(authHeader)
      .send({})
      .expect(200);

    expect(grnConfirm.body.status).toBe(DocumentState.CONFIRMED);
    expect(grnConfirm.body.docNo).toMatch(/^GRN\/TBL\/\d{4}\/\d{2}\/\d{4}$/);

    const prisma = new PrismaClient({
      adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }),
    });
    try {
      const row = await prisma.grn.findUnique({ where: { id: grnId } });
      expect(row?.docNo).toBe(grnConfirm.body.docNo);
    } finally {
      await prisma.$disconnect();
    }
  }, 60_000);
});
