import { defineConfig, loadEnv } from 'vite'

export default defineConfig({
  plugins: [{
    name: 'api-local',
    apply: 'serve',
    configureServer(server) {
      const env = loadEnv(server.config.mode, process.cwd(), ['VITE_SUPABASE_', 'PIXABAY_API_KEY','SUPABASE_SECRET_KEY'])
      for (const key of ['VITE_SUPABASE_URL','VITE_SUPABASE_PUBLISHABLE_KEY','PIXABAY_API_KEY','SUPABASE_SECRET_KEY']) {
        if (env[key]) process.env[key] = env[key]
      }
      for (const nome of ['pixabay','midia-publicada']) server.middlewares.use('/api/' + nome, async (req, res) => {
        try {
          const api = await server.ssrLoadModule('/api/' + nome + '.ts')
          const request = new Request(new URL(req.url ?? '/', 'http://localhost'), {
            method:req.method, headers:{ Authorization:req.headers.authorization ?? '' },
          })
          const resposta: Response = await api.default.fetch(request)
          res.writeHead(resposta.status, Object.fromEntries(resposta.headers))
          res.end(Buffer.from(await resposta.arrayBuffer()))
        } catch {
          res.writeHead(502)
          res.end()
        }
      })
    },
  }],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          codemirror: ['@codemirror/state', '@codemirror/view', '@codemirror/commands'],
        },
      },
    },
  },
})
