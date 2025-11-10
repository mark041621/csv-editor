import { defineConfig } from 'vitest/config'
import path from 'path'

export default defineConfig({
  test: {
    environment: 'node',
    include: ['test/**/*.ts'],
  },
  resolve: {
    alias: [
      // If some imports include .js extension (ESM), rewrite to .ts during test bundling
      { find: /^(.*)\.js$/, replacement: '$1' },
      { find: '~', replacement: path.resolve(__dirname, 'src') }
    ]
  }
})
