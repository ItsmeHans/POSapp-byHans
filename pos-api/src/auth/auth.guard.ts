import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common'
import { Request } from 'express'
import { firstValueFrom } from 'rxjs'
import { HttpService } from '@nestjs/axios'
import { ConfigService } from '@nestjs/config'

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService
  ) {}

  async canActivate(context: ExecutionContext) {
    const req = context.switchToHttp().getRequest<Request>()

    if (this.configService.get<boolean>('AUTH_BYPASS')) {
      return true
    }

    const token = this.extractToken(req)

    if (!token) {
      throw new UnauthorizedException('Missing token')
    }

    const authUrl = this.configService.get<string>('AUTH_SERVICE_URL')
    if (!authUrl) {
      throw new UnauthorizedException('Auth service URL missing')
    }

    try {
      const response = await firstValueFrom(
        this.httpService.get(`${authUrl}/api/auth/session`, {
          headers: { Authorization: `Bearer ${token}` },
        })
      )

      ;(req as Request & { user?: unknown }).user = response.data
      return true
    } catch (error) {
      throw new UnauthorizedException('Invalid session')
    }
  }

  private extractToken(req: Request) {
    const header = req.headers.authorization
    if (!header) return null
    const [, token] = header.split(' ')
    return token
  }
}
