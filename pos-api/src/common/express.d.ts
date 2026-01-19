import 'express'

declare module 'express-serve-static-core' {
  interface Request {
    user?: unknown
    transactionMeta?: {
      transactionId?: string
    }
  }
}

export {}
