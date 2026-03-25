import { Global, Module } from '@nestjs/common';
import { DocumentStateService } from './document-state.service';

@Global()
@Module({
  providers: [DocumentStateService],
  exports: [DocumentStateService],
})
export class DocumentStateModule {}
