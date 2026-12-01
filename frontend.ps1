<<<<<<< HEAD
# Inicia la Tienda (Frontend) de Mia's Store (Vite en http://localhost:5174)
=======
<<<<<<< HEAD
# Inicia la Tienda (Frontend) de Mia's Store (Vite en http://localhost:5174)
=======
# Inicia el servicio WhatsApp Web (Baileys) de Mia's Store
>>>>>>> dbdc817ab224e91aa2e751d3ea147cea95030883
>>>>>>> 3d6692d0aba4fe922151610bb9ae8cb4c6176f14
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location (Join-Path $root 'frontend')
if (!(Test-Path 'node_modules')) {
  Write-Host 'Instalando dependencias para frontend (npm install)...'
  npm install
}
<<<<<<< HEAD
# Puerto fijo: el dashboard usa 5173. Con strictPort, Vite falla de forma
# visible si el puerto está ocupado en vez de saltar a otro puerto.
npm run dev -- --port 5174 --strictPort
=======
<<<<<<< HEAD
# Puerto fijo: el dashboard usa 5173. Con strictPort, Vite falla de forma
# visible si el puerto está ocupado en vez de saltar a otro puerto.
npm run dev -- --port 5174 --strictPort
=======
npm run dev
>>>>>>> dbdc817ab224e91aa2e751d3ea147cea95030883
>>>>>>> 3d6692d0aba4fe922151610bb9ae8cb4c6176f14
