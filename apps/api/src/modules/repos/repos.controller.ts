import { Body, Controller, Delete, Get, Param, Post } from '@nestjs/common';
import type { RepositoryDto } from '@reviewdeck/shared';
import { z } from 'zod';
import { parseDto } from '../../common/zod';
import { ReposService } from './repos.service';

const trackSchema = z
  .object({
    owner: z.string().min(1).optional(),
    name: z.string().min(1).optional(),
    url: z.string().min(1).optional(),
  })
  .refine((v) => (v.owner && v.name) || v.url, {
    message: 'Provide { owner, name } or { url }',
  });

@Controller('repos')
export class ReposController {
  constructor(private readonly service: ReposService) {}

  @Get()
  list(): Promise<RepositoryDto[]> {
    return this.service.list();
  }

  @Post()
  track(@Body() body: unknown): Promise<RepositoryDto> {
    return this.service.track(parseDto(trackSchema, body));
  }

  @Delete(':id')
  untrack(@Param('id') id: string): Promise<{ ok: true }> {
    return this.service.untrack(id);
  }
}
