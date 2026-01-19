import 'dotenv/config'
import express from 'express'
import { toNodeHandler } from 'better-auth/node'
import { auth } from './auth.js'

const app = express()
const port = process.env.PORT ? Number(process.env.PORT) : 4100

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' })
})

app.all('/api/auth/*', toNodeHandler(auth))

app.listen(port, () => {
  console.log(`Auth service listening on ${port}`)
})
