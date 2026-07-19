import { Body, Controller, Param, Post } from '@nestjs/common';
import type { SessionDto } from '@reviewdeck/shared';
import { z } from 'zod';
import { parseDto } from '../../common/zod';
import { PublishService } from './publish.service';

const publishSchema = z.object({ confirmHeadSha: z.string().min(7) });

@Controller('sessions/:id/publish')
export class PublishController {
  constructor(private readonly service: PublishService) {}

  @Post()
  publish(@Param('id') id: string, @Body() body: unknown): Promise<SessionDto> {
    const { confirmHeadSha } = parseDto(publishSchema, body);
    return this.service.publish(id, confirmHeadSha);
  }
}
