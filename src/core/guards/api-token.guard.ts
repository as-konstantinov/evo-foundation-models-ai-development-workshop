import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Request } from 'express';

interface RequestWithHeaders extends Request {
  headers: Request['headers'] & {
    'x-auth-token'?: string;
  };
}

/**
 * Guard that validates the X-Auth-Token header against the API_TOKEN environment variable.
 * This guard ensures that only requests with a valid API token can access protected endpoints.
 */
@Injectable()
export class ApiTokenGuard implements CanActivate {
  private readonly logger = new Logger(ApiTokenGuard.name);
  private readonly apiToken: string;

  constructor(private readonly configService: ConfigService) {
    this.apiToken = this.configService.get<string>('API_TOKEN') ?? '';
  }

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<RequestWithHeaders>();
    const authHeader = request.headers['x-auth-token'];

    if (!authHeader) {
      this.logger.warn('Request missing X-Auth-Token header');
      throw new UnauthorizedException('Missing authentication token');
    }

    if (authHeader !== this.apiToken) {
      this.logger.warn('Invalid authentication token provided');
      throw new UnauthorizedException('Invalid authentication token');
    }

    return true;
  }
}
