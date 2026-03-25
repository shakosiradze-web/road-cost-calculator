/* eslint-disable @typescript-eslint/no-require-imports */
require('dotenv/config');
const { PrismaClient } = require('@prisma/client');
const { PrismaPg } = require('@prisma/adapter-pg');
const bcrypt = require('bcrypt');

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

const PERMISSIONS = [
  { code: 'admin.all', name: 'Full admin', description: 'All permissions' },
  { code: 'grn.read', name: 'GRN read', description: 'View GRN' },
  { code: 'grn.write', name: 'GRN write', description: 'Create/edit draft GRN' },
  { code: 'grn.confirm', name: 'GRN confirm', description: 'Confirm GRN' },
  { code: 'grn.post', name: 'GRN post', description: 'Post GRN' },
  { code: 'grn.reverse', name: 'GRN reverse', description: 'Reverse posted GRN' },
  { code: 'supplier.read', name: 'Supplier read', description: 'View suppliers' },
  { code: 'supplier.write', name: 'Supplier write', description: 'Create/edit suppliers' },
  { code: 'warehouse.read', name: 'Warehouse read', description: 'View warehouses' },
  { code: 'warehouse.write', name: 'Warehouse write', description: 'Create/edit warehouses' },
  { code: 'raw_material.read', name: 'Raw material read', description: 'View raw materials' },
  { code: 'raw_material.write', name: 'Raw material write', description: 'Create/edit raw materials' },
];

const ROLES = [
  {
    code: 'OWNER',
    name: 'Owner',
    permissionCodes: ['admin.all'],
  },
  {
    code: 'WAREHOUSE',
    name: 'Warehouse',
    permissionCodes: [
      'grn.read',
      'grn.write',
      'grn.confirm',
      'supplier.read',
      'warehouse.read',
      'warehouse.write',
      'raw_material.read',
    ],
  },
  {
    code: 'ACCOUNTANT',
    name: 'Accountant',
    permissionCodes: [
      'grn.read',
      'grn.post',
      'grn.reverse',
      'supplier.read',
      'supplier.write',
      'warehouse.read',
      'raw_material.read',
      'raw_material.write',
    ],
  },
];

async function main() {
  for (const p of PERMISSIONS) {
    await prisma.permission.upsert({
      where: { code: p.code },
      create: p,
      update: { name: p.name, description: p.description ?? null },
    });
  }

  for (const r of ROLES) {
    const role = await prisma.role.upsert({
      where: { code: r.code },
      create: { code: r.code, name: r.name },
      update: { name: r.name },
    });

    const perms = await prisma.permission.findMany({
      where: { code: { in: r.permissionCodes } },
    });

    for (const perm of perms) {
      await prisma.rolePermission.upsert({
        where: {
          roleId_permissionId: { roleId: role.id, permissionId: perm.id },
        },
        create: { roleId: role.id, permissionId: perm.id },
        update: {},
      });
    }
  }

  const ownerRole = await prisma.role.findUniqueOrThrow({ where: { code: 'OWNER' } });
  const email = 'owner@plant.local';
  const password = process.env.SEED_OWNER_PASSWORD || 'ChangeMe123!';
  const passwordHash = await bcrypt.hash(password, 12);

  const user = await prisma.user.upsert({
    where: { email },
    create: {
      email,
      passwordHash,
      displayName: 'Plant Owner',
      status: 'ACTIVE',
    },
    update: {
      passwordHash,
      displayName: 'Plant Owner',
      status: 'ACTIVE',
    },
  });

  await prisma.userRole.upsert({
    where: { userId_roleId: { userId: user.id, roleId: ownerRole.id } },
    create: { userId: user.id, roleId: ownerRole.id },
    update: {},
  });

  console.log('Seed OK:', { ownerEmail: email, passwordHint: 'ChangeMe123! unless SEED_OWNER_PASSWORD set' });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
