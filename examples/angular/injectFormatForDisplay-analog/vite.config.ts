import analog from '@analogjs/platform'
import angular from '@analogjs/vite-plugin-angular'
import nitro from '@analogjs/vite-plugin-nitro'
import { defineConfig } from 'vite'

export default defineConfig({
  build: {
    target: ['es2020'],
  },
  resolve: {
    mainFields: ['module'],
  },
  plugins: [
    analog({
      ssr: true,
      // Nx sets this to the monorepo root, which leaves Angular out of the
      // server bundle and fails every request.
      workspaceRoot: process.cwd(),
      // Render on every request, so labels use each user's platform. A
      // prerendered page has no request to read the platform from.
      prerender: { routes: [] },
    }),
    angular({ tsconfig: 'tsconfig.json' }),
    nitro(),
  ],
})
