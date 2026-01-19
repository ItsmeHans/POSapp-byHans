import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common'
import { Queue, Worker } from 'bullmq'
import { ConfigService } from '@nestjs/config'
import { createConnection } from '../redis'

@Injectable()
export class QueueService implements OnModuleInit, OnModuleDestroy {
  private queue: Queue
  private worker: Worker

  constructor(private readonly configService: ConfigService) {}

  onModuleInit() {
    const connection = createConnection(this.configService)
    const queueConnection = createConnection(this.configService)

    this.queue = new Queue('sync-jobs', { connection: queueConnection })
    this.worker = new Worker(
      'sync-jobs',
      async (job) => {
        console.log('[worker] processing', job.name, job.data)
      },
      { connection }
    )
  }

  async onModuleDestroy() {
    await this.worker?.close()
    await this.queue?.close()
  }

  async enqueueSync(payload: Record<string, unknown>) {
    await this.queue.add('sync', payload)
  }
}
