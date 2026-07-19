import { Global, Module } from '@nestjs/common';
import { GithubService } from './github.service';
import { OctokitProvider } from './octokit.provider';
import { PROVIDER_FACTORY, type ProviderFactory } from './provider';

const octokitFactory: ProviderFactory = (token, baseUrl) => new OctokitProvider(token, baseUrl);

@Global()
@Module({
  providers: [GithubService, { provide: PROVIDER_FACTORY, useValue: octokitFactory }],
  exports: [GithubService, PROVIDER_FACTORY],
})
export class GithubModule {}
