/** Permission codes seeded in DB; expand per module in later steps. */
export const PermissionCode = {
  ADMIN_ALL: 'admin.all',
  GRN_READ: 'grn.read',
  GRN_WRITE: 'grn.write',
  GRN_CONFIRM: 'grn.confirm',
  GRN_POST: 'grn.post',
  GRN_REVERSE: 'grn.reverse',
  SUPPLIER_READ: 'supplier.read',
  SUPPLIER_WRITE: 'supplier.write',
  WAREHOUSE_READ: 'warehouse.read',
  WAREHOUSE_WRITE: 'warehouse.write',
  RAW_MATERIAL_READ: 'raw_material.read',
  RAW_MATERIAL_WRITE: 'raw_material.write',
} as const;

export type PermissionCodeType = (typeof PermissionCode)[keyof typeof PermissionCode];
