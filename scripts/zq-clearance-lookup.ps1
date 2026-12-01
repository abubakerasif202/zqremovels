<#
ZQ Property Clearance: private enquiry lookup for authorised operators.
Works in Windows PowerShell 5.1 and PowerShell 7. Needs no Node or database access.

  First time:  .\zq-clearance-lookup.ps1 -SetToken
  Each time:   .\zq-clearance-lookup.ps1 <enquiry reference>
  Sign out:    .\zq-clearance-lookup.ps1 -RemoveToken

The token is stored encrypted for your Windows account only. Customer details are
shown on screen and not saved. Do not paste them into chat or shared tools.
#>
[CmdletBinding()]
param(
    [Parameter(Position = 0)][string]$Reference,
    [switch]$SetToken,
    [switch]$RemoveToken
)

$ErrorActionPreference = 'Stop'
$endpoint = 'https://zqremovalsadelaide.com.au/api/clearance-lookup/'
$folder = Join-Path $env:LOCALAPPDATA 'ZQClearance'
$tokenPath = Join-Path $folder 'operator-token.xml'

if ($RemoveToken) {
    if (Test-Path $tokenPath) { Remove-Item $tokenPath }
    Write-Host 'The stored token has been removed from this computer.'
    return
}

if ($SetToken) {
    $secure = Read-Host 'Paste your operator token' -AsSecureString
    if (-not (Test-Path $folder)) { New-Item -ItemType Directory -Path $folder | Out-Null }
    $secure | Export-Clixml -Path $tokenPath
    Write-Host 'Token saved for this Windows account.'
    return
}

if ($Reference -notmatch '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$') {
    Write-Host 'Enter the full enquiry reference from the staff email.'
    exit 1
}
if (-not (Test-Path $tokenPath)) {
    Write-Host 'No token stored yet. Run: .\zq-clearance-lookup.ps1 -SetToken'
    exit 1
}

[Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
$token = [Net.NetworkCredential]::new('', (Import-Clixml -Path $tokenPath)).Password.Trim()
try {
    $result = Invoke-RestMethod -Uri $endpoint -Method Post -ContentType 'application/json' `
        -Headers @{ Authorization = "Bearer $token" } -Body (@{ reference = $Reference } | ConvertTo-Json -Compress) `
        -MaximumRedirection 0 -TimeoutSec 20
} catch {
    $code = 0
    if ($_.Exception.Response) { $code = [int]$_.Exception.Response.StatusCode }
    switch ($code) {
        401 { Write-Host 'Access refused. Your token is wrong or has been revoked.' }
        404 { Write-Host 'No enquiry has that reference. Records are removed after the retention period.' }
        400 { Write-Host 'That reference is not valid.' }
        default { Write-Host "The lookup service is unavailable (status $code). Try again shortly." }
    }
    exit 1
} finally {
    $token = $null
}
if (-not $result.enquiry) {
    Write-Host 'The lookup service is unavailable (unexpected response). Try again shortly.'
    exit 1
}

# Enquiry text is untrusted: strip control characters before it reaches the console.
function Format-EnquiryValue($value) {
    $text = (@($value) -join ', ') -replace '\r\n|\r|\n|\t', ' '
    # ASCII escapes only: Windows PowerShell 5.1 misreads non-ASCII literals in this file.
    return $text -replace '[\x00-\x1F\x7F-\x9F\u061C\u200B-\u200F\u2028-\u202E\u2060-\u2069\uFEFF]', ''
}

$labels = [ordered]@{
    reference = 'Reference'; notificationStatus = 'Notification status'; receivedAt = 'Received (UTC)'
    name = 'Customer name'; phone = 'Telephone'; email = 'Email'; preferredContact = 'Preferred contact'
    suburb = 'Property suburb'; postcode = 'Postcode'; service = 'Clearance type'; partnerRole = 'Referrer role'
    propertyType = 'Property type'; propertySize = 'Property size'; requiredDate = 'Requested completion date'
    notes = 'Requirements'; retain = 'Items to keep'; items = 'Item types'; bedrooms = 'Bedrooms'; levels = 'Levels'
    stairs = 'Stairs'; lift = 'Lift'; parking = 'Parking'; garage = 'Garage'; volume = 'Volume'
    itemCount = 'Item count'; sorting = 'Sorting'; donation = 'Donation'; cleaning = 'Cleaning'
}
$meaning = @{
    pending = 'emails not sent yet'; sent = 'accepted by the email provider'
    retrying = 'delivery failing, retrying'; review = 'automatic delivery stopped: contact the customer directly'
}
Write-Host ''
foreach ($key in $labels.Keys) {
    $property = $result.enquiry.PSObject.Properties[$key]
    if (-not $property) { continue }
    $value = $property.Value
    if ($value -is [datetime]) { $value = $value.ToUniversalTime().ToString('yyyy-MM-dd HH:mm') }
    $text = Format-EnquiryValue $value
    if ($key -eq 'notificationStatus' -and $meaning.ContainsKey($text)) { $text = "$text ($($meaning[$text]))" }
    Write-Host ('{0,-26} {1}' -f ($labels[$key] + ':'), $text)
}
Write-Host ''
