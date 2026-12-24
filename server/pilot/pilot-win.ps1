# ID NAVY - pembantu Pilot untuk Windows (Windows PowerShell 5.1, tanpa pustaka tambahan).
# Dijalankan oleh server/lib/pilot.mjs. Membaca satu baris JSON per permintaan dari stdin, menjawab satu baris JSON. Semua aturan keamanan ada di pilot.mjs.
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = New-Object System.Text.UTF8Encoding $false
Add-Type -AssemblyName UIAutomationClient, UIAutomationTypes, System.Windows.Forms, System.Drawing
# aplikasi lama (Win32/WinForms) tanpa penerjemah ini hanya terbaca sebagai kotak tanpa nama
try { Add-Type -AssemblyName UIAutomationClientsideProviders; [System.Windows.Automation.ClientSettings]::RegisterClientSideProviderAssembly([UIAutomationClientsideProviders.UIAutomationClientSideProviders].Assembly.GetName()) } catch { }
Add-Type -Namespace IdNavy -Name W -MemberDefinition @'
[DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
[DllImport("user32.dll")] public static extern IntPtr GetWindow(IntPtr h, uint c);
[DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr h);
[DllImport("user32.dll")] public static extern bool IsIconic(IntPtr h);
[DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
[DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint p);
[DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern int GetWindowText(IntPtr h, System.Text.StringBuilder s, int n);
[DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y);
[DllImport("user32.dll")] public static extern void mouse_event(uint f, int x, int y, int d, IntPtr e);
[DllImport("user32.dll")] public static extern void keybd_event(byte k, byte s, uint f, IntPtr e);
[DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
[DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out RECT r);
[StructLayout(LayoutKind.Sequential)] public struct RECT { public int L; public int T; public int R; public int B; }
'@
[void][IdNavy.W]::SetProcessDPIAware()
$AE = [System.Windows.Automation.AutomationElement]
$CT = [System.Windows.Automation.ControlType]
$KIND = @{ 'ControlType.Button' = 'button'; 'ControlType.SplitButton' = 'button'; 'ControlType.Edit' = 'edit'; 'ControlType.Document' = 'edit'; 'ControlType.Hyperlink' = 'link'; 'ControlType.CheckBox' = 'check'; 'ControlType.RadioButton' = 'check'; 'ControlType.ComboBox' = 'combo'; 'ControlType.MenuItem' = 'menu'; 'ControlType.TabItem' = 'tab'; 'ControlType.ListItem' = 'list'; 'ControlType.TreeItem' = 'list'; 'ControlType.Text' = 'text' }

function Title($h) { $s = New-Object System.Text.StringBuilder 512; [void][IdNavy.W]::GetWindowText($h, $s, 512); $s.ToString() }
function Cursor1 { $p = [System.Windows.Forms.Cursor]::Position; @{ x = $p.X; y = $p.Y } }
# jendela terdepan yang bukan ID NAVY sendiri
function Front($skip) {
  $h = [IdNavy.W]::GetForegroundWindow()
  if ($skip -and (Title $h) -like ('*' + $skip + '*')) {
    $n = [IdNavy.W]::GetWindow($h, 2); $i = 0
    while ($n -ne [IntPtr]::Zero -and $i -lt 400) {
      $i++; $t = Title $n
      if ([IdNavy.W]::IsWindowVisible($n) -and -not [IdNavy.W]::IsIconic($n) -and $t -and $t -notlike ('*' + $skip + '*') -and $t -ne 'Program Manager') { [void][IdNavy.W]::SetForegroundWindow($n); Start-Sleep -Milliseconds 250; $h = $n; break }
      $n = [IdNavy.W]::GetWindow($n, 2)
    }
  }
  $h
}
function Info($h) {
  [uint32]$p = 0; [void][IdNavy.W]::GetWindowThreadProcessId($h, [ref]$p); $t = Title $h; $name = ''
  try { $name = (Get-Process -Id $p).ProcessName } catch { }
  if ($name -eq 'ApplicationFrameHost') { $name = $t }
  $pw = $false; try { $pw = [bool]$AE::FocusedElement.Current.IsPassword } catch { }
  @{ app = $name; title = $t; wid = [string]$h; pid = [int]$p; pw = $pw; cur = (Cursor1) }
}
function Screen1($q) {
  $h = Front $q.skip; $r = Info $h; $items = New-Object System.Collections.ArrayList
  $types = @($CT::Button, $CT::SplitButton, $CT::Edit, $CT::Document, $CT::Hyperlink, $CT::CheckBox, $CT::RadioButton, $CT::ComboBox, $CT::MenuItem, $CT::TabItem, $CT::ListItem, $CT::TreeItem, $CT::Text)
  [System.Windows.Automation.Condition[]]$cs = $types | ForEach-Object { New-Object System.Windows.Automation.PropertyCondition($AE::ControlTypeProperty, $_) }
  $any = New-Object System.Windows.Automation.OrCondition(, $cs)
  $vis = New-Object System.Windows.Automation.PropertyCondition($AE::IsOffscreenProperty, $false)
  $cond = New-Object System.Windows.Automation.AndCondition($vis, $any)
  $cr = New-Object System.Windows.Automation.CacheRequest
  foreach ($pp in @($AE::NameProperty, $AE::ControlTypeProperty, $AE::BoundingRectangleProperty, $AE::IsPasswordProperty, $AE::IsEnabledProperty)) { $cr.Add($pp) }
  $root = $AE::FromHandle($h); $a = $cr.Activate()
  try { $all = $root.FindAll([System.Windows.Automation.TreeScope]::Descendants, $cond) } finally { $a.Dispose() }
  foreach ($e in $all) {
    if ($items.Count -ge 220) { break }
    $c = $e.Cached; $b = $c.BoundingRectangle; if ($b.IsEmpty -or $b.Width -lt 2 -or -not $c.IsEnabled) { continue }
    $k = $KIND[$c.ControlType.ProgrammaticName]; if (-not $k) { $k = 'other' }; $v = ''
    if ($k -eq 'edit' -and -not $c.IsPassword) { $vp = $null; if ($e.TryGetCurrentPattern([System.Windows.Automation.ValuePattern]::Pattern, [ref]$vp)) { $v = [string]$vp.Current.Value; if ($v.Length -gt 300) { $v = $v.Substring(0, 300) } } }
    [void]$items.Add(@{ k = $k; name = [string]$c.Name; value = $v; pw = [bool]$c.IsPassword; x = [int]$b.X; y = [int]$b.Y; w = [int]$b.Width; h = [int]$b.Height })
  }
  $r.items = @($items); $r
}
function Click1($q) {
  [void][IdNavy.W]::SetCursorPos([int]$q.x, [int]$q.y); Start-Sleep -Milliseconds 120; $d = 2; $u = 4; if ($q.how -eq 'right') { $d = 8; $u = 16 }
  $n = 1; if ($q.how -eq 'double') { $n = 2 }
  for ($i = 0; $i -lt $n; $i++) { [IdNavy.W]::mouse_event($d, 0, 0, 0, [IntPtr]::Zero); Start-Sleep -Milliseconds 30; [IdNavy.W]::mouse_event($u, 0, 0, 0, [IntPtr]::Zero); Start-Sleep -Milliseconds 60 }
  Start-Sleep -Milliseconds 250; @{ ok = $true; cur = (Cursor1) }
}
function Type1($q) { $t = [regex]::Replace([string]$q.text, '[+^%~(){}\[\]]', '{$0}'); [System.Windows.Forms.SendKeys]::SendWait($t); Start-Sleep -Milliseconds 120; @{ ok = $true; cur = (Cursor1) } }
$SK = @{ enter = '{ENTER}'; escape = '{ESC}'; tab = '{TAB}'; space = ' '; backspace = '{BACKSPACE}'; delete = '{DELETE}'; up = '{UP}'; down = '{DOWN}'; left = '{LEFT}'; right = '{RIGHT}'; pageup = '{PGUP}'; pagedown = '{PGDN}'; home = '{HOME}'; end = '{END}' }
function Press1($q) {
  $p = ([string]$q.keys).Split('+'); $k = $p[$p.Length - 1]; $m = ''
  for ($i = 0; $i -lt $p.Length - 1; $i++) { switch ($p[$i]) { 'ctrl' { $m += '^' } 'cmd' { $m += '^' } 'shift' { $m += '+' } 'alt' { $m += '%' } } }
  if ($SK.ContainsKey($k)) { $s = $SK[$k] } elseif ($k -match '^f\d+$') { $s = '{' + $k.ToUpper() + '}' } else { $s = $k }
  [System.Windows.Forms.SendKeys]::SendWait($m + $s); Start-Sleep -Milliseconds 200; @{ ok = $true; cur = (Cursor1) }
}
function Scroll1($q) { $d = -480; if ($q.dir -eq 'up') { $d = 480 }; [IdNavy.W]::mouse_event(0x0800, 0, 0, $d, [IntPtr]::Zero); Start-Sleep -Milliseconds 250; @{ ok = $true; cur = (Cursor1) } }
function Open1($q) {
  $n = [string]$q.name; $a = @(Get-StartApps | Where-Object { $_.Name -eq $n }); if (-not $a.Count) { $a = @(Get-StartApps | Where-Object { $_.Name.IndexOf($n, [StringComparison]::OrdinalIgnoreCase) -ge 0 } | Sort-Object { $_.Name.Length }) }
  if ($a.Count) { Start-Process ('shell:AppsFolder\' + $a[0].AppID); return @{ ok = $true; name = $a[0].Name } }
  $s = @{ 'Calculator' = 'calc.exe'; 'Notepad' = 'notepad.exe'; 'File Explorer' = 'explorer.exe' }[$n]; if ($s) { Start-Process $s; return @{ ok = $true; name = $n } }
  @{ ok = $false }
}
$script:asTask = $null
function Await1($op, $t) { $m = $script:asTask.MakeGenericMethod($t); $k = $m.Invoke($null, @($op)); if (-not $k.Wait(20000)) { throw 'OCR terlalu lama' }; $k.Result }
function Ocr1($q) {
  $h = Front $q.skip; $r = New-Object IdNavy.W+RECT; [void][IdNavy.W]::GetWindowRect($h, [ref]$r); $sc = [System.Windows.Forms.SystemInformation]::VirtualScreen
  $x = [Math]::Max($r.L, $sc.X); $y = [Math]::Max($r.T, $sc.Y); $w = [Math]::Min($r.R, $sc.Right) - $x; $hh = [Math]::Min($r.B, $sc.Bottom) - $y; if ($w -lt 20 -or $hh -lt 20) { throw 'jendela terlalu kecil' }
  $f = Join-Path ([IO.Path]::GetTempPath()) ('idnavy-' + [Guid]::NewGuid().ToString('N') + '.png'); $bmp = New-Object System.Drawing.Bitmap $w, $hh; $g = [System.Drawing.Graphics]::FromImage($bmp)
  try {
    $g.CopyFromScreen($x, $y, 0, 0, $bmp.Size); $bmp.Save($f, [System.Drawing.Imaging.ImageFormat]::Png)
    if (-not $script:asTask) {
      Add-Type -AssemblyName System.Runtime.WindowsRuntime
      $null = [Windows.Storage.StorageFile, Windows.Storage, ContentType = WindowsRuntime]; $null = [Windows.Media.Ocr.OcrEngine, Windows.Foundation, ContentType = WindowsRuntime]; $null = [Windows.Graphics.Imaging.BitmapDecoder, Windows.Graphics, ContentType = WindowsRuntime]
      $script:asTask = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
    }
    $file = Await1 ([Windows.Storage.StorageFile]::GetFileFromPathAsync($f)) ([Windows.Storage.StorageFile]); $st = Await1 ($file.OpenAsync([Windows.Storage.FileAccessMode]::Read)) ([Windows.Storage.Streams.IRandomAccessStream])
    try {
      $dec = Await1 ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($st)) ([Windows.Graphics.Imaging.BitmapDecoder]); $sb = Await1 ($dec.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])
      $eng = [Windows.Media.Ocr.OcrEngine]::TryCreateFromUserProfileLanguages(); if (-not $eng) { throw 'Windows belum punya paket pembaca teks (OCR)' }
      $res = Await1 ($eng.RecognizeAsync($sb)) ([Windows.Media.Ocr.OcrResult]); 
      $boxes = New-Object System.Collections.ArrayList
      foreach ($ln in $res.Lines) {                                   # satu baris bisa memuat beberapa tombol berjajar: pecah pada celah lebar
        $cx = $null; foreach ($wd in $ln.Words) { $b = $wd.BoundingRect
          if ($cx -and ($b.X - ($cx.x + $cx.w)) -lt ($b.Height * 0.9)) { $cx.t += ' ' + $wd.Text; $cx.w = [int]($b.X + $b.Width) - $cx.x; $cx.h = [Math]::Max($cx.h, [int]$b.Height) }
          else { $cx = @{ t = [string]$wd.Text; x = [int]$b.X; y = [int]$b.Y; w = [int]$b.Width; h = [int]$b.Height }; [void]$boxes.Add($cx) } }
      }
      foreach ($c in $boxes) { $c.x += $x; $c.y += $y }
      @{ text = (($res.Lines | ForEach-Object { $_.Text }) -join "`n"); boxes = @($boxes) }
    } finally { $st.Dispose() }
  } finally { $g.Dispose(); $bmp.Dispose(); Remove-Item $f -ErrorAction SilentlyContinue }
}
while ($null -ne ($line = [Console]::In.ReadLine())) {
  if (-not $line.Trim()) { continue }; $id = 0
  try {
    $q = $line | ConvertFrom-Json; $id = $q.id
    $r = switch ($q.op) { 'front' { Info (Front $q.skip) } 'screen' { Screen1 $q } 'click' { Click1 $q } 'type' { Type1 $q } 'press' { Press1 $q } 'scroll' { Scroll1 $q } 'open' { Open1 $q } 'ocr' { Ocr1 $q } 'clip' { @{ text = [string](Get-Clipboard -Raw) } } default { @{ err = 'op tidak dikenal' } } }
  } catch { $r = @{ err = [string]$_.Exception.Message } }
  $r.id = $id; [Console]::Out.WriteLine((ConvertTo-Json $r -Compress -Depth 5)); [Console]::Out.Flush()
}
