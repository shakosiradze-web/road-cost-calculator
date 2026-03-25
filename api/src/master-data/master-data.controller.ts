import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { MasterDataService } from './master-data.service';
import { RequirePermissions } from '../rbac/permissions.decorator';
import { PermissionCode } from '../rbac/permissions.constants';
import { CurrentUser } from '../auth/current-user.decorator';
import type { AuthUser } from '../auth/auth.service';
import { CreateSupplierDto } from './dto/create-supplier.dto';
import { UpdateSupplierDto } from './dto/update-supplier.dto';
import { CreateWarehouseDto } from './dto/create-warehouse.dto';
import { UpdateWarehouseDto } from './dto/update-warehouse.dto';
import { CreateRawMaterialDto } from './dto/create-raw-material.dto';
import { UpdateRawMaterialDto } from './dto/update-raw-material.dto';

@Controller('master-data')
export class MasterDataController {
  constructor(private readonly service: MasterDataService) {}

  @Get('suppliers')
  @RequirePermissions(PermissionCode.SUPPLIER_READ)
  listSuppliers() {
    return this.service.listSuppliers();
  }

  @Get('suppliers/:id')
  @RequirePermissions(PermissionCode.SUPPLIER_READ)
  getSupplier(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.getSupplier(id);
  }

  @Post('suppliers')
  @RequirePermissions(PermissionCode.SUPPLIER_WRITE)
  createSupplier(@Body() dto: CreateSupplierDto, @CurrentUser() user: AuthUser) {
    return this.service.createSupplier(dto, user);
  }

  @Patch('suppliers/:id')
  @RequirePermissions(PermissionCode.SUPPLIER_WRITE)
  updateSupplier(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateSupplierDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.service.updateSupplier(id, dto, user);
  }

  @Get('warehouses')
  @RequirePermissions(PermissionCode.WAREHOUSE_READ)
  listWarehouses() {
    return this.service.listWarehouses();
  }

  @Get('warehouses/:id')
  @RequirePermissions(PermissionCode.WAREHOUSE_READ)
  getWarehouse(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.getWarehouse(id);
  }

  @Post('warehouses')
  @RequirePermissions(PermissionCode.WAREHOUSE_WRITE)
  createWarehouse(@Body() dto: CreateWarehouseDto, @CurrentUser() user: AuthUser) {
    return this.service.createWarehouse(dto, user);
  }

  @Patch('warehouses/:id')
  @RequirePermissions(PermissionCode.WAREHOUSE_WRITE)
  updateWarehouse(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateWarehouseDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.service.updateWarehouse(id, dto, user);
  }

  @Get('raw-materials')
  @RequirePermissions(PermissionCode.RAW_MATERIAL_READ)
  listRawMaterials() {
    return this.service.listRawMaterials();
  }

  @Get('raw-materials/:id')
  @RequirePermissions(PermissionCode.RAW_MATERIAL_READ)
  getRawMaterial(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.getRawMaterial(id);
  }

  @Post('raw-materials')
  @RequirePermissions(PermissionCode.RAW_MATERIAL_WRITE)
  createRawMaterial(@Body() dto: CreateRawMaterialDto, @CurrentUser() user: AuthUser) {
    return this.service.createRawMaterial(dto, user);
  }

  @Patch('raw-materials/:id')
  @RequirePermissions(PermissionCode.RAW_MATERIAL_WRITE)
  updateRawMaterial(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateRawMaterialDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.service.updateRawMaterial(id, dto, user);
  }
}
