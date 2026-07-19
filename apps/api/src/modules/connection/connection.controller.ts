import { Body, Controller, Delete, Get, Put, Query } from '@nestjs/common';
import type { ConnectionDto } from '@reviewdeck/shared';
import { z } from 'zod';
import { parseDto } from '../../common/zod';
import { ConnectionService } from './connection.service';

const putSchema = z.object({ token: z.string().min(8, 'token looks too short') });

@Controller('connection')
export class ConnectionController {
  constructor(private readonly service: ConnectionService) {}

  @Get()
  get(): Promise<ConnectionDto> {
    return this.service.get();
  }

  @Put()
  put(@Body() body: unknown): Promise<ConnectionDto> {
    const { token } = parseDto(putSchema, body);
    return this.service.set(token);
  }

  @Delete()
  remove(@Query('confirm') confirm?: string): Promise<{ ok: true }> {
    return this.service.remove(confirm === 'true');
  }
}
