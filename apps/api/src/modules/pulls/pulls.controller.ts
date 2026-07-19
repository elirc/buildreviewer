import { Controller, Get, Param } from '@nestjs/common';
import type { PullDetailDto, PullSummaryDto } from '@reviewdeck/shared';
import { z } from 'zod';
import { parseDto } from '../../common/zod';
import { PullsService } from './pulls.service';

const numberSchema = z.coerce.number().int().positive();

@Controller('repos/:id/pulls')
export class PullsController {
  constructor(private readonly service: PullsService) {}

  @Get()
  list(@Param('id') id: string): Promise<PullSummaryDto[]> {
    return this.service.listOpen(id);
  }

  @Get(':number')
  detail(@Param('id') id: string, @Param('number') number: string): Promise<PullDetailDto> {
    return this.service.detail(id, parseDto(numberSchema, number));
  }
}
