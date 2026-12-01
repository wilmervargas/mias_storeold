<<<<<<< HEAD
# Inicia el Dashboard administrativo de Mia's Store (Vite en http://localhost:5173)
=======
<<<<<<< HEAD
# Inicia el Dashboard administrativo de Mia's Store (Vite en http://localhost:5173)
=======
# Inicia el servicio WhatsApp Web (Baileys) de Mia's Store
>>>>>>> dbdc817ab224e91aa2e751d3ea147cea95030883
>>>>>>> 3d6692d0aba4fe922151610bb9ae8cb4c6176f14
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location (Join-Path $root 'dashboard')
if (!(Test-Path 'node_modules')) {
  Write-Host 'Instalando dependencias para dashboard (npm install)...'
  npm install
}
<<<<<<< HEAD
# Puerto fijo: la tienda (frontend) usa 5174 para que el panel de servicios
# pueda distinguir ambos servicios.
npm run dev -- --port 5173 --strictPort
=======
<<<<<<< HEAD
# Puerto fijo: la tienda (frontend) usa 5174 para que el panel de servicios
# pueda distinguir ambos servicios.
npm run dev -- --port 5173 --strictPort
=======
npm run dev
>>>>>>> dbdc817ab224e91aa2e751d3ea147cea95030883
>>>>>>> 3d6692d0aba4fe922151610bb9ae8cb4c6176f14
