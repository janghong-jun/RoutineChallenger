# Routine Challenger 런처 PNG (구형 Android / mipmap 밀도별)
# 벡터 리소스와 동일: 링 #D5D9E0, 진행 호 #0D9668, 체크 #101418, 배경 #F5F6F8

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$resRoot = Join-Path $PSScriptRoot '..\apps\capacitor\android\app\src\main\res'
$sizes = @{
  'mipmap-mdpi'    = 48
  'mipmap-hdpi'    = 72
  'mipmap-xhdpi'   = 96
  'mipmap-xxhdpi'  = 144
  'mipmap-xxxhdpi' = 192
}

function New-RcLauncherBitmap([int]$size) {
  $bmp = New-Object System.Drawing.Bitmap $size, $size
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.Clear([System.Drawing.Color]::FromArgb(255, 245, 246, 248))

  $scale = $size / 24.0
  $cx = $size / 2.0
  $cy = $size / 2.0
  $r = 9.0 * $scale

  $penRing = New-Object System.Drawing.Pen ([System.Drawing.Color]::FromArgb(255, 213, 217, 224)), (2.0 * $scale)
  $penArc = New-Object System.Drawing.Pen ([System.Drawing.Color]::FromArgb(255, 13, 150, 104)), (2.4 * $scale)
  $penCheck = New-Object System.Drawing.Pen ([System.Drawing.Color]::FromArgb(255, 16, 20, 24)), (2.0 * $scale)
  $penArc.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
  $penArc.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
  $penCheck.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
  $penCheck.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
  $penCheck.LineJoin = [System.Drawing.Drawing2D.LineJoin]::Round

  $rect = New-Object System.Drawing.RectangleF ($cx - $r), ($cy - $r), (2 * $r), (2 * $r)
  $g.DrawEllipse($penRing, $rect)

  $startX = $cx
  $startY = $cy - $r
  $endX = $cx + $r
  $endY = $cy
  $g.DrawArc($penArc, ($cx - $r), ($cy - $r), (2 * $r), (2 * $r), -90, 90)

  $x1 = $cx + (-3.5 * $scale)
  $y1 = $cy + (0.5 * $scale)
  $x2 = $cx + (-1.1 * $scale)
  $y2 = $cy + (2.9 * $scale)
  $x3 = $cx + (3.5 * $scale)
  $y3 = $cy + (-2.1 * $scale)
  $g.DrawLine($penCheck, $x1, $y1, $x2, $y2)
  $g.DrawLine($penCheck, $x2, $y2, $x3, $y3)

  $penRing.Dispose()
  $penArc.Dispose()
  $penCheck.Dispose()
  $g.Dispose()
  return $bmp
}

foreach ($folder in $sizes.Keys) {
  $px = $sizes[$folder]
  $dir = Join-Path $resRoot $folder
  if (-not (Test-Path $dir)) { New-Item -ItemType Directory -Path $dir -Force | Out-Null }
  $bmp = New-RcLauncherBitmap $px
  $paths = @(
    (Join-Path $dir 'ic_launcher.png'),
    (Join-Path $dir 'ic_launcher_round.png')
  )
  foreach ($path in $paths) {
    $bmp.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
  }
  $bmp.Dispose()
  Write-Host "Wrote $folder ($px px)"
}

# Capacitor 기본 스플래시 PNG 제거 대상은 수동 정리. splash_screen.xml 사용.

Write-Host 'Done.'