import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    host: true,
  },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'vendor-react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
            { name: 'vendor-icons', test: /node_modules[\\/]lucide-react[\\/]/ },
            { name: 'data-curriculum', test: /src[\\/]data[\\/](lessons|curriculum)/ },
            { name: 'data-tcf', test: /src[\\/]data[\\/]tcfQuestions/ },
            { name: 'data-vocab', test: /src[\\/]data[\\/]vocabulary/ },
          ],
        },
      },
    },
  },
})
