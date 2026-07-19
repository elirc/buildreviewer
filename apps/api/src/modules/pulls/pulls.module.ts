import { Module } from '@nestjs/common';
import { ReposModule } from '../repos/repos.module';
import { PullsController } from './pulls.controller';
import { PullsService } from './pulls.service';

@Module({
  imports: [ReposModule],
  controllers: [PullsController],
  providers: [PullsService],
  exports: [PullsService],
})
export class PullsModule {}
