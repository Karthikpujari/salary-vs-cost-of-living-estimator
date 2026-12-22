import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  base: '/salary-vs-cost-of-living-estimator/',
  plugins: [react()],
})
