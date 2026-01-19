import { Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import { ScheduleModule } from '@nestjs/schedule'
import { CronService } from './jobs/cron.service'
import { QueueService } from './jobs/queue.service'
import { envSchema } from './config/env.validation'

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: (config) => envSchema.parse(config),
    }),
    ScheduleModule.forRoot(),
  ],
  providers: [CronService, QueueService],
})
export class AppModule {}
