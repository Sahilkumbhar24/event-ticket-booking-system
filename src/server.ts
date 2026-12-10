import express from 'express'
import { resolve } from 'node:path'
import { app } from './app'

app.use(express.static(resolve('frontend/dist')))
const port = Number(process.env.PORT ?? 3000)
app.listen(port, '0.0.0.0', () => console.log(`Listening on port ${port}`))
