import { Body, Controller, Delete, Param, Patch, Post } from '@nestjs/common';
import type { DraftCommentDto } from '@reviewdeck/shared';
import { SEVERITIES, SIDES } from '@reviewdeck/shared';
import { z } from 'zod';
import { parseDto } from '../../common/zod';
import { CommentsService } from './comments.service';

const createSchema = z.object({
  filePath: z.string().min(1),
  side: z.enum(SIDES),
  line: z.number().int().positive(),
  startLine: z.number().int().positive().nullish(),
  body: z.string().min(1, 'Comment body cannot be empty').max(65536),
  severity: z.enum(SEVERITIES),
});

const patchSchema = z.object({
  body: z.string().min(1).max(65536).optional(),
  severity: z.enum(SEVERITIES).optional(),
  filePath: z.string().min(1).optional(),
  side: z.enum(SIDES).optional(),
  line: z.number().int().positive().optional(),
  startLine: z.number().int().positive().nullable().optional(),
});

@Controller()
export class CommentsController {
  constructor(private readonly service: CommentsService) {}

  @Post('sessions/:id/comments')
  create(@Param('id') sessionId: string, @Body() body: unknown): Promise<DraftCommentDto> {
    return this.service.create(sessionId, parseDto(createSchema, body));
  }

  @Patch('comments/:id')
  patch(@Param('id') id: string, @Body() body: unknown): Promise<DraftCommentDto> {
    return this.service.patch(id, parseDto(patchSchema, body));
  }

  @Delete('comments/:id')
  remove(@Param('id') id: string): Promise<{ ok: true }> {
    return this.service.remove(id);
  }
}
