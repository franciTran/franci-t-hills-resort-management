param([string]$Email, [string]$Name)

if (-not $Email) { $Email = Read-Host "Admin email" }
if (-not $Name) { $Name = Read-Host "Admin display name" }
if (-not $Email -or -not $Name) { throw "Admin email and display name are required." }
$passwordPointer = [IntPtr]::Zero
try {
  do {
    $adminPassword = Read-Host "New admin password (12-128 characters; input is hidden)" -AsSecureString
    $passwordPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($adminPassword)
    $plainPassword = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($passwordPointer)
    if ($plainPassword.Length -lt 12 -or $plainPassword.Length -gt 128) {
      Write-Host "Password must contain 12-128 characters. Please try again."
      [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($passwordPointer)
      $passwordPointer = [IntPtr]::Zero
    }
  } while ($plainPassword.Length -lt 12 -or $plainPassword.Length -gt 128)
  $env:ADMIN_EMAIL = $Email
  $env:ADMIN_NAME = $Name
  $env:ADMIN_PASSWORD = $plainPassword
  Push-Location $PSScriptRoot
  try { node createAdmin.js } finally { Pop-Location }
} finally {
  if ($passwordPointer -ne [IntPtr]::Zero) { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($passwordPointer) }
  Remove-Item @("Env:ADMIN_EMAIL", "Env:ADMIN_NAME", "Env:ADMIN_PASSWORD") -ErrorAction SilentlyContinue
}
