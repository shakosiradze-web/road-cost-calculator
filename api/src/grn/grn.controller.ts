import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { GrnService } from './grn.service';
import { CreateGrnDto } from './dto/create-grn.dto';
import { UpdateGrnDto } from './dto/update-grn.dto';
import { ListGrnQueryDto } from './dto/list-grn-query.dto';
import { CancelGrnDto } from './dto/cancel-grn.dto';
import { ReverseGrnDto } from './dto/reverse-grn.dto';
import { CurrentUser } from '../auth/current-user.decorator';
import type { AuthUser } from '../auth/auth.service';
import { RequirePermissions } from '../rbac/permissions.decorator';
import { PermissionCode } from '../rbac/permissions.constants';

@Controller('grn')
export class GrnController {
  constructor(private readonly grnService: GrnService) {}

  @Get()
  @RequirePermissions(PermissionCode.GRN_READ)
  list(@Query() query: ListGrnQueryDto) {
    return this.grnService.list({
      status: query.status,
      supplierId: query.supplierId,
      warehouseId: query.warehouseId,
      from: query.receiptDateFrom ? new Date(query.receiptDateFrom) : undefined,
      to: query.receiptDateTo ? new Date(query.receiptDateTo) : undefined,
      skip: query.skip,
      take: query.take,
    });
  }

  @Get(':id')
  @RequirePermissions(PermissionCode.GRN_READ)
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.grnService.findOne(id);
  }

  @Post()
  @RequirePermissions(PermissionCode.GRN_WRITE)
  create(@Body() dto: CreateGrnDto, @CurrentUser() user: AuthUser) {
    return this.grnService.create(dto, user);
  }

  @Patch(':id')
  @RequirePermissions(PermissionCode.GRN_WRITE)
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateGrnDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.grnService.update(id, dto, user);
  }

  @Post(':id/confirm')
  @RequirePermissions(PermissionCode.GRN_CONFIRM)
  confirm(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthUser) {
    return this.grnService.confirm(id, user);
  }

  @Post(':id/post')
  @RequirePermissions(PermissionCode.GRN_POST)
  post(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: AuthUser) {
    return this.grnService.post(id, user);
  }

  @Post(':id/cancel')
  cancel(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CancelGrnDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.grnService.cancel(id, user, dto.notes);
  }

  @Post(':id/reverse')
  @RequirePermissions(PermissionCode.GRN_REVERSE)
  reverse(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ReverseGrnDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.grnService.reverse(id, user, dto.reason);
  }
}
