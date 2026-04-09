import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { HttpExceptionFilter } from './filters/http-exception.filter';
import { ApiTokenGuard } from './guards/api-token.guard';

@Module({
  providers: [
    {
      provide: APP_FILTER,
      useClass: HttpExceptionFilter,
    },
    ApiTokenGuard,
  ],
  exports: [ApiTokenGuard],
})
export class CoreModule {}
