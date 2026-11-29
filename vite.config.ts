import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// 網站放在 GitHub Pages：https://chanchunnamwork-gif.github.io/working-desk/
export default defineConfig({
  base: '/working-desk/',
  plugins: [react()],
})
