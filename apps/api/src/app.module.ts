import { Module } from '@nestjs/common';
import { PrismaModule } from './prisma/prisma.module';
import { CommentsModule } from './modules/comments/comments.module';
import { ConnectionModule } from './modules/connection/connection.module';
import { GithubModule } from './modules/github/github.module';
import { HealthModule } from './modules/health/health.module';
import { PublishModule } from './modules/publish/publish.module';
import { PullsModule } from './modules/pulls/pulls.module';
import { ReposModule } from './modules/repos/repos.module';
import { SessionsModule } from './modules/sessions/sessions.module';

@Module({
  imports: [
    PrismaModule,
    GithubModule,
    HealthModule,
    ConnectionModule,
    ReposModule,
    PullsModule,
    SessionsModule,
    CommentsModule,
    PublishModule,
  ],
})
export class AppModule {}
