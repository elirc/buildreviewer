import { Body, Controller, Get, Param, Patch, Post, Query, Res } from '@nestjs/common';
import type { SessionDetailDto, SessionDto, SyncResultDto } from '@reviewdeck/shared';
import { SESSION_STATUSES, VERDICTS } from '@reviewdeck/shared';
import type { Response } from 'express';
import { z } from 'zod';
import { parseDto } from '../../common/zod';
import { SessionsService } from './sessions.service';

const createSchema = z.object({
  repositoryId: z.string().min(1),
  prNumber: z.number().int().positive(),
});

const patchSchema = z.object({
  summaryBody: z.string().max(65536).optional(),
  verdict: z.enum(VERDICTS).optional(),
  status: z.enum(SESSION_STATUSES).optional(),
});

const statusFilterSchema = z.enum(SESSION_STATUSES).optional();

@Controller('sessions')
export class SessionsController {
  constructor(private readonly service: SessionsService) {}

  @Post()
  async create(@Body() body: unknown, @Res({ passthrough: true }) res: Response): Promise<SessionDto> {
    const dto = parseDto(createSchema, body);
    const { session, existing } = await this.service.create(dto.repositoryId, dto.prNumber);
    if (existing) res.setHeader('X-Existing', 'true');
    return session;
  }

  @Get()
  list(@Query('status') status?: string): Promise<SessionDto[]> {
    return this.service.list(parseDto(statusFilterSchema, status || undefined));
  }

  @Get(':id')
  detail(@Param('id') id: string): Promise<SessionDetailDto> {
    return this.service.detail(id);
  }

  @Patch(':id')
  patch(@Param('id') id: string, @Body() body: unknown): Promise<SessionDto> {
    return this.service.patch(id, parseDto(patchSchema, body));
  }

  @Post(':id/sync')
  sync(@Param('id') id: string): Promise<SyncResultDto> {
    return this.service.sync(id);
  }
}
