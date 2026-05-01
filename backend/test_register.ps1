$body = @{
    name = "Test User"
    email = "testuser_verify@innoapp.com"
    password = "Test1234"
    bloodGroup = "O+"
    role = "donor"
    phone = "9876543210"
} | ConvertTo-Json

Write-Host "=== TESTING REGISTRATION ==="
try {
    $reg = Invoke-RestMethod -Method POST -Uri "http://localhost:5000/api/auth/register" -ContentType "application/json" -Body $body
    Write-Host "SUCCESS: User registered"
    Write-Host "Token: $($reg.token.Substring(0, 30))..."
    Write-Host "User: $($reg.user.name) | $($reg.user.email) | $($reg.user.role)"
    $token = $reg.token
} catch {
    $errorBody = $_.ErrorDetails.Message | ConvertFrom-Json
    Write-Host "REGISTER ERROR: $($errorBody.message)"
    exit 1
}

Write-Host ""
Write-Host "=== TESTING DUPLICATE EMAIL (should get 409) ==="
try {
    Invoke-RestMethod -Method POST -Uri "http://localhost:5000/api/auth/register" -ContentType "application/json" -Body $body
    Write-Host "ERROR: Expected 409 but got success"
} catch {
    $errorBody = $_.ErrorDetails.Message | ConvertFrom-Json
    Write-Host "CORRECT - Got: $($errorBody.message)"
}

Write-Host ""
Write-Host "=== TESTING LOGIN ==="
$loginBody = @{ email = "testuser_verify@innoapp.com"; password = "Test1234" } | ConvertTo-Json
try {
    $login = Invoke-RestMethod -Method POST -Uri "http://localhost:5000/api/auth/login" -ContentType "application/json" -Body $loginBody
    Write-Host "SUCCESS: Login passed"
    Write-Host "Token matches: $($login.token -eq $token)"
} catch {
    $errorBody = $_.ErrorDetails.Message | ConvertFrom-Json
    Write-Host "LOGIN ERROR: $($errorBody.message)"
}

Write-Host ""
Write-Host "=== TESTING MASTER ADMIN LOGIN ==="
$adminBody = @{ email = "admin@agon.com"; password = "demo1234" } | ConvertTo-Json
try {
    $admin = Invoke-RestMethod -Method POST -Uri "http://localhost:5000/api/auth/login" -ContentType "application/json" -Body $adminBody
    Write-Host "SUCCESS: Master Admin logged in"
    Write-Host "Name: $($admin.user.name) | Role: $($admin.user.role)"
} catch {
    $errorBody = $_.ErrorDetails.Message | ConvertFrom-Json
    Write-Host "ADMIN ERROR: $($errorBody.message)"
}

Write-Host ""
Write-Host "=== TESTING INVENTORY ==="
try {
    $inv = Invoke-RestMethod -Method GET -Uri "http://localhost:5000/api/inventory" -Headers @{ Authorization = "Bearer $token" }
    Write-Host "SUCCESS: Got $($inv.Count) inventory records"
    $inv | ForEach-Object { Write-Host "  $($_.bloodGroup): $($_.units) units" }
} catch {
    Write-Host "INVENTORY ERROR: $($_.Exception.Message)"
}

Write-Host ""
Write-Host "=== ALL VERIFICATION TESTS COMPLETE ==="
