import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

const apiRoutes = {
  '/api/account/sessions': '/api/account/sessions.js',
  '/api/admin/orders': '/api/admin/orders.js',
  '/api/admin/products': '/api/admin/products.js',
  '/api/orders': '/api/orders.js',
  '/api/products': '/api/products.js',
}

function localApiPlugin() {
  return {
    name: 'local-api-functions',
    apply: 'serve',
    configureServer(server) {
      const env = loadEnv(server.config.mode, server.config.envDir, '')
      for (const [key, value] of Object.entries(env)) {
        if (process.env[key] === undefined) process.env[key] = value
      }

      server.middlewares.use(async (req, res, next) => {
        const pathname = new URL(req.url, 'http://localhost').pathname.replace(/\/+$/, '') || '/'
        const route = apiRoutes[pathname]
        if (!pathname.startsWith('/api/')) return next()
        if (!route) {
          res.statusCode = 404
          res.setHeader('Content-Type', 'application/json; charset=utf-8')
          res.end(JSON.stringify({ error: 'API route not found.' }))
          return
        }

        try {
          let body
          if (!['GET', 'HEAD'].includes(req.method)) {
            const chunks = []
            let size = 0
            for await (const chunk of req) {
              size += chunk.length
              if (size > 1024 * 1024) {
                res.statusCode = 413
                res.setHeader('Content-Type', 'application/json; charset=utf-8')
                res.end(JSON.stringify({ error: 'Request body is too large.' }))
                return
              }
              chunks.push(chunk)
            }
            if (size > 0) {
              try {
                body = JSON.parse(Buffer.concat(chunks).toString('utf8'))
              } catch {
                res.statusCode = 400
                res.setHeader('Content-Type', 'application/json; charset=utf-8')
                res.end(JSON.stringify({ error: 'Request body must be valid JSON.' }))
                return
              }
            }
          }

          const { default: handler } = await server.ssrLoadModule(route)
          let statusCode = 200
          const response = {
            status(code) {
              statusCode = code
              return this
            },
            setHeader(name, value) {
              res.setHeader(name, value)
              return this
            },
            json(payload) {
              if (!res.writableEnded) {
                res.statusCode = statusCode
                res.setHeader('Content-Type', 'application/json; charset=utf-8')
                res.end(JSON.stringify(payload))
              }
              return this
            },
          }

          await handler({
            method: req.method,
            headers: req.headers,
            url: req.url,
            body,
          }, response)
          if (!res.writableEnded) {
            response.status(500).json({ error: 'API handler completed without a response.' })
          }
        } catch (error) {
          server.config.logger.error(error)
          if (!res.writableEnded) {
            res.statusCode = 500
            res.setHeader('Content-Type', 'application/json; charset=utf-8')
            res.end(JSON.stringify({ error: 'The local API request could not be completed.' }))
          }
        }
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), localApiPlugin()],
  optimizeDeps: {
    entries: ['index.html'],
  },
})
