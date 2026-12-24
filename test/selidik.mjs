import { spawnSync } from 'node:child_process';
const sh = (f, a, i) => { const r = spawnSync(f, a, { encoding: 'utf8', input: i, timeout: 90000 }); return (r.stdout + (r.stderr ? '\nERR ' + r.stderr.slice(0, 1500) : '')).slice(0, 6000); };
if (process.platform === 'darwin') {
  sh('open', ['-a', 'Calculator']); await new Promise(r => setTimeout(r, 4000));
  console.log('ATTR', sh('osascript', ['-l', 'JavaScript', '-e', `var se=Application('System Events'),w=se.processes.byName('Calculator').windows[0]; var out=[]; function walk(e,d){ var k=e.uiElements(); for(var i=0;i<k.length;i++){ var r=k[i].role(); if(r==='AXButton'&&out.length<14){ var o={}; k[i].attributes().forEach(function(a){ try{ var v=a.value(); if(typeof v==='string'||typeof v==='number') o[a.name()]=v; }catch(x){} }); out.push(o); } if(d<9) walk(k[i],d+1); } } walk(w,0); JSON.stringify(out)`]));
}
if (process.platform === 'win32') {
  spawnSync('powershell.exe', ['-NoProfile', '-Command', 'Start-Process calc.exe; Start-Process notepad.exe; Start-Sleep 5']);
  console.log('DIAG', sh('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', `
Add-Type -AssemblyName UIAutomationClient, UIAutomationTypes
$AE=[System.Windows.Automation.AutomationElement]; $T=[System.Windows.Automation.TreeScope]; $C=[System.Windows.Automation.Condition]
foreach($n in 'win32calc','notepad','CalculatorApp','ApplicationFrameHost'){ $p=Get-Process $n -EA SilentlyContinue | ? {$_.MainWindowHandle -ne 0} | select -First 1; if(-not $p){"$n : tidak ada"; continue}
$r=$AE::FromHandle($p.MainWindowHandle); $a=$r.FindAll($T::Descendants,$C::TrueCondition); "$n semua: $($a.Count)"
$a | select -First 12 | % { "  "+$_.Current.ControlType.ProgrammaticName+" | "+$_.Current.Name+" | off="+$_.Current.IsOffscreen+" | en="+$_.Current.IsEnabled+" | "+$_.Current.BoundingRectangle }
$v=New-Object System.Windows.Automation.PropertyCondition($AE::IsOffscreenProperty,$false); "  tampak: "+$r.FindAll($T::Descendants,$v).Count
$b=New-Object System.Windows.Automation.PropertyCondition($AE::ControlTypeProperty,[System.Windows.Automation.ControlType]::Button); "  tombol: "+$r.FindAll($T::Descendants,$b).Count }
`]));
  const inp = '{"id":1,"op":"front"}\n{"id":2,"op":"screen"}\n'; console.log('HELPER', sh('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', 'server/pilot/pilot-win.ps1'], inp));
}
