import { NestFactory } from '@nestjs/core'
import { AppModule } from './app.module'

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { logger: ['log', 'error', 'warn'] })
  const port = process.env.PORT ? Number(process.env.PORT) : 4200
  await app.listen(port)
}
bootstrap()
