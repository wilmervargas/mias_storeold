<<<<<<< HEAD
# Inicia el backend PHP de Mia's Store (http://localhost:8000)
=======
# Inicia el servicio WhatsApp Web (Baileys) de Mia's Store
>>>>>>> dbdc817ab224e91aa2e751d3ea147cea95030883
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location (Join-Path $root 'backend')
php -S localhost:8000
