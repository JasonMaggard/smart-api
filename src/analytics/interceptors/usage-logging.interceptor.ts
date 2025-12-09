import { Injectable, NestInterceptor, ExecutionContext, CallHandler } from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { AnalyticsService } from '../analytics.service';
import { Request, Response } from 'express';

@Injectable()
export class UsageLoggingInterceptor implements NestInterceptor {
  constructor(private analyticsService: AnalyticsService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const req = context.switchToHttp().getRequest<Request>();
    const res = context.switchToHttp().getResponse<Response>();
    const startTime = Date.now();

    return next.handle().pipe(
      tap(() => {
        const responseTime = Date.now() - startTime;
        const method = req.method;
        const path = req.route?.path || req.path;

        // Log usage asynchronously
        this.analyticsService
          .logUsage({
            endpoint_path: path,
            http_method: method as any,
            response_time_ms: responseTime,
            status_code: res.statusCode,
            user_agent: req.headers['user-agent'],
            ip_address: req.ip || req.socket.remoteAddress,
          })
          .catch((err) => console.error('Failed to log usage:', err));
      }),
    );
  }
}
