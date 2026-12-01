import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
  css: {
    postcss: {},
  },
<<<<<<< HEAD
=======
<<<<<<< HEAD
>>>>>>> 3d6692d0aba4fe922151610bb9ae8cb4c6176f14
  // Puerto fijo para el dashboard: la tienda (frontend) usa 5174.
  // strictPort evita que Vite cambie de puerto en silencio y rompa el
  // detector de servicios del panel (EstadoServicios.jsx).
  server: {
    port: 5173,
    strictPort: true,
  },
  preview: {
    port: 4173,
    strictPort: true,
  },
<<<<<<< HEAD
=======
=======
>>>>>>> dbdc817ab224e91aa2e751d3ea147cea95030883
>>>>>>> 3d6692d0aba4fe922151610bb9ae8cb4c6176f14
})
