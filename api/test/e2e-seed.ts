import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import * as bcrypt from 'bcrypt';

const E2E_ROLE_CODE = 'E2E_GRN_RUNNER';
const E2E_EMAIL = 'e2e-grn@plant.local';
const E2E_PASSWORD = 'E2E_TestPass123!';

/** Permissions required for master-data + GRN draft + confirm happy path. */
const E2E_PERMISSION_CODES = [
  'supplier.read',
  'supplier.write',
  'warehouse.read',
  'warehouse.write',
  'raw_material.read',
  'raw_material.write',
  'grn.read',
  'grn.write',
  'grn.confirm',
] as const;

export type E2eActor = {
  email: string;
  password: string;
};

/**
 * Ensures DB has an active user with RBAC for GRN e2e flow.
 * Safe to call repeatedly (idempotent upserts).
 */
export async function seedE2eGrnActor(): Promise<E2eActor> {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is required for e2e seed');

  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: url }),
  });

  try {
    for (const code of E2E_PERMISSION_CODES) {
      await prisma.permission.upsert({
        where: { code },
        create: {
          code,
          name: code.replace(/\./g, ' '),
          description: 'E2E',
        },
        update: { name: code.replace(/\./g, ' ') },
      });
    }

    const role = await prisma.role.upsert({
      where: { code: E2E_ROLE_CODE },
      create: { code: E2E_ROLE_CODE, name: 'E2E GRN runner', description: 'Automated API tests' },
      update: { name: 'E2E GRN runner' },
    });

    const perms = await prisma.permission.findMany({
      where: { code: { in: [...E2E_PERMISSION_CODES] } },
    });

    for (const p of perms) {
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: role.id, permissionId: p.id } },
        create: { roleId: role.id, permissionId: p.id },
        update: {},
      });
    }

    const passwordHash = await bcrypt.hash(E2E_PASSWORD, 10);
    const user = await prisma.user.upsert({
      where: { email: E2E_EMAIL },
      create: {
        email: E2E_EMAIL,
        passwordHash,
        displayName: 'E2E GRN',
        status: 'ACTIVE',
      },
      update: { passwordHash, status: 'ACTIVE', displayName: 'E2E GRN' },
    });

    await prisma.userRole.upsert({
      where: { userId_roleId: { userId: user.id, roleId: role.id } },
      create: { userId: user.id, roleId: role.id },
      update: {},
    });

    return { email: E2E_EMAIL, password: E2E_PASSWORD };
  } finally {
    await prisma.$disconnect();
  }
}
