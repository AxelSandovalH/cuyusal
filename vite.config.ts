import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // Solo esta computadora. Con 127.0.0.1 abren tanto esa dirección como
    // localhost; para el celular está `npm run dev:celular`.
    host: '127.0.0.1',
    port: 5173,
    // Si el puerto está ocupado, avisa en vez de abrir en otro.
    strictPort: true,
    // El navegador habla con Supabase por la misma dirección de la app,
    // así el celular no necesita configuración adicional.
    proxy: {
      '/rest': 'http://127.0.0.1:55321',
    },
  },
  preview: { port: 4173, proxy: { '/rest': 'http://127.0.0.1:55321' } },
})
