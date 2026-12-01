<<<<<<< HEAD
# Inicia el backend PHP de Mia's Store (http://localhost:8000)
=======
<<<<<<< HEAD
# Inicia el backend PHP de Mia's Store (http://localhost:8000)
=======
# Inicia el servicio WhatsApp Web (Baileys) de Mia's Store
>>>>>>> dbdc817ab224e91aa2e751d3ea147cea95030883
>>>>>>> 3d6692d0aba4fe922151610bb9ae8cb4c6176f14
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location (Join-Path $root 'backend')
php -S localhost:8000
