import { ConfigService } from '@nestjs/config'
import { Redis } from 'ioredis'
import type { ConnectionOptions } from 'bullmq'

export function createClient(configService: ConfigService) {
  const host = configService.get<string>('REDIS_HOST', 'localhost')
  const port = Number(configService.get('REDIS_PORT', 6379))
  const password = configService.get<string>('REDIS_PASSWORD')

  return new Redis({
    host,
    port,
    password: password || undefined,
    maxRetriesPerRequest: null,
  })
}

export function createConnection(configService: ConfigService): ConnectionOptions {
  const host = configService.get<string>('REDIS_HOST', 'localhost')
  const port = Number(configService.get('REDIS_PORT', 6379))
  const password = configService.get<string>('REDIS_PASSWORD')

  return {
    host,
    port,
    password: password || undefined,
  }
}
