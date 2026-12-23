import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';

@Catch()
export class HttpErrorFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse();
    const request = host.switchToHttp().getRequest();
    const isHttp = exception instanceof HttpException;
    if (!isHttp) Logger.error(exception instanceof Error ? exception.stack : exception);
    const status = isHttp ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;
    const raw = isHttp ? exception.getResponse() : 'Internal server error';
    const message = typeof raw === 'string' ? raw : ((raw as { message?: string | string[] }).message ?? 'Internal server error');
    response.status(status).json({ statusCode: status, message, path: request.url });
  }
}
