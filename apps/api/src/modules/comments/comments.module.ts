import { Module } from '@nestjs/common';
import { SessionsModule } from '../sessions/sessions.module';
import { CommentsController } from './comments.controller';
import { CommentsService } from './comments.service';

@Module({
  imports: [SessionsModule],
  controllers: [CommentsController],
  providers: [CommentsService],
})
export class CommentsModule {}
