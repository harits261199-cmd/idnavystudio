// ID NAVY — pembantu Pilot untuk macOS (JavaScript for Automation, dijalankan lewat osascript; tanpa pustaka tambahan).
// Dipanggil server/lib/pilot.mjs dengan satu argumen JSON, menjawab satu baris JSON. Semua aturan keamanan ada di pilot.mjs. Butuh izin Aksesibilitas; "ocr" butuh Perekaman Layar.
ObjC.import('Cocoa'); ObjC.import('CoreGraphics'); ObjC.import('ApplicationServices');
var SE = Application('System Events');
var KIND = { AXButton: 'button', AXPopUpButton: 'combo', AXMenuButton: 'button', AXTextField: 'edit', AXTextArea: 'edit', AXSearchField: 'edit', AXComboBox: 'combo', AXLink: 'link', AXCheckBox: 'check', AXRadioButton: 'check', AXMenuItem: 'menu', AXMenuBarItem: 'menu', AXStaticText: 'text', AXHeading: 'text', AXTab: 'tab' };
var BOX = /^AX(?:Group|ScrollArea|SplitGroup|Toolbar|WebArea|List|Outline|TabGroup|Row|Cell|Table|LayoutArea|Sheet|Browser|Column|RadioGroup|GenericElement|Unknown|Window)$/;
function sleep(ms) { $.NSThread.sleepForTimeInterval(ms / 1000); }
function cur() { var p = $.CGEventGetLocation($.CGEventCreate($())); return { x: Math.round(p.x), y: Math.round(p.y) }; }
function windows() { try { return ObjC.deepUnwrap(ObjC.castRefToObject($.CGWindowListCopyWindowInfo($.kCGWindowListOptionOnScreenOnly | $.kCGWindowListExcludeDesktopElements, $.kCGNullWindowID))) || []; } catch (e) { return []; } }
function proc(pid) { return SE.processes.whose({ unixId: pid })[0]; }
function titleOf(p) { try { return String(p.windows[0].name() || ''); } catch (e) { return ''; } }
// aplikasi terdepan yang jendelanya bukan ID NAVY sendiri
function front(skip) {
  if (!$.AXIsProcessTrusted()) { var er = new Error('tanpa izin Aksesibilitas'); er.kode = 'no_access'; throw er; }
  var app = $.NSWorkspace.sharedWorkspace.frontmostApplication, pid = app.processIdentifier, name = ObjC.unwrap(app.localizedName) || '', p = proc(pid), t = titleOf(p);
  if (skip && t.indexOf(skip) >= 0) {
    var ws = windows().filter(function (w) { return w.kCGWindowLayer === 0 && w.kCGWindowOwnerPID !== pid && w.kCGWindowBounds && w.kCGWindowBounds.Height > 80; });
    if (ws.length) { var a2 = $.NSRunningApplication.runningApplicationWithProcessIdentifier(ws[0].kCGWindowOwnerPID); a2.activateWithOptions(2); sleep(400); pid = ws[0].kCGWindowOwnerPID; name = ObjC.unwrap(a2.localizedName) || ws[0].kCGWindowOwnerName || ''; p = proc(pid); t = titleOf(p); }
  }
  return { p: p, pid: pid, app: name, title: t };
}
function info(f) { var pw = false; try { pw = f.p.attributes.byName('AXFocusedUIElement').value().subrole() === 'AXSecureTextField'; } catch (e) {} return { app: f.app, title: f.title, pid: f.pid, wid: f.pid + '|' + f.title, pw: pw, cur: cur() }; }
function all(els, k) { try { return els[k](); } catch (e) { return []; } }
function screen1(q) {
  var f = front(q.skip), r = info(f), items = [], t0 = Date.now(), queue = [], win; try { win = f.p.windows[0]; win.role(); queue.push(win); } catch (e) { r.items = []; return r; }
  while (queue.length && items.length < 200 && Date.now() - t0 < 7000) {
    var c = queue.shift(), els = c.uiElements, roles = all(els, 'role'); if (!roles.length) continue;
    var names = all(els, 'name'), desc = all(els, 'description'), vals = all(els, 'value'), pos = all(els, 'position'), sz = all(els, 'size'), sub = all(els, 'subrole'), en = all(els, 'enabled');
    for (var i = 0; i < roles.length; i++) {
      if (BOX.test(roles[i])) queue.push(els[i]); var k = KIND[roles[i]]; if (!k || !pos[i] || !sz[i] || en[i] === false) continue;
      var pw = sub[i] === 'AXSecureTextField', nm = names[i] || desc[i] || '', v = pw || vals[i] == null ? '' : String(vals[i]).slice(0, 300); if (k === 'text') { nm = v || nm; v = ''; }
      items.push({ k: k, name: String(nm).slice(0, 200), value: k === 'edit' || k === 'combo' ? v : '', pw: pw, x: Math.round(pos[i][0]), y: Math.round(pos[i][1]), w: Math.round(sz[i][0]), h: Math.round(sz[i][1]) });
    }
  }
  r.items = items; return r;
}
function mouse(type, x, y, btn, clicks) { var e = $.CGEventCreateMouseEvent($(), type, { x: x, y: y }, btn); if (clicks) $.CGEventSetIntegerValueField(e, $.kCGMouseEventClickState, clicks); $.CGEventPost($.kCGHIDEventTap, e); }
function click1(q) {
  var R = q.how === 'right', dn = R ? $.kCGEventRightMouseDown : $.kCGEventLeftMouseDown, up = R ? $.kCGEventRightMouseUp : $.kCGEventLeftMouseUp, b = R ? $.kCGMouseButtonRight : $.kCGMouseButtonLeft, n = q.how === 'double' ? 2 : 1;
  mouse($.kCGEventMouseMoved, q.x, q.y, b); sleep(120); for (var i = 1; i <= n; i++) { mouse(dn, q.x, q.y, b, i); sleep(30); mouse(up, q.x, q.y, b, i); sleep(60); } sleep(250); return { ok: true, cur: cur() };
}
var CODE = { enter: 36, tab: 48, space: 49, backspace: 51, escape: 53, 'delete': 117, home: 115, end: 119, pageup: 116, pagedown: 121, left: 123, right: 124, down: 125, up: 126, f1: 122, f2: 120, f3: 99, f4: 118, f5: 96, f6: 97, f7: 98, f8: 100, f9: 101, f10: 109, f11: 103, f12: 111 };
var MOD = { ctrl: 'control down', cmd: 'command down', alt: 'option down', shift: 'shift down' };
function press1(q) { var p = String(q.keys).split('+'), k = p.pop(), u = p.map(function (m) { return MOD[m]; }).filter(Boolean), o = u.length ? { using: u } : {}; if (CODE[k] != null) SE.keyCode(CODE[k], o); else SE.keystroke(k, o); sleep(200); return { ok: true, cur: cur() }; }
function scroll1(q) { var e = $.CGEventCreateScrollWheelEvent($(), $.kCGScrollEventUnitLine, 1, q.dir === 'up' ? 12 : -12); $.CGEventPost($.kCGHIDEventTap, e); sleep(250); return { ok: true, cur: cur() }; }
function shell(path, args) { var t = $.NSTask.alloc.init; t.launchPath = path; t.arguments = $(args); t.standardError = $.NSPipe.pipe; t.launch; t.waitUntilExit; return t.terminationStatus; }
function ocr1(q) {
  ObjC.import('Vision'); var f = front(q.skip), w = windows().filter(function (x) { return x.kCGWindowOwnerPID === f.pid && x.kCGWindowLayer === 0 && x.kCGWindowBounds.Height > 80; })[0], p = ObjC.unwrap($.NSTemporaryDirectory()) + 'idnavy-' + Date.now() + '.png';
  if (!w) throw new Error('jendela tidak ditemukan');
  try {
    if (shell('/usr/sbin/screencapture', ['-x', '-o', '-l' + w.kCGWindowNumber, p]) !== 0 || !$.NSFileManager.defaultManager.fileExistsAtPath(p)) { var er = new Error('tanpa izin Perekaman Layar'); er.kode = 'no_access'; throw er; }
    var rq = $.VNRecognizeTextRequest.alloc.init, h = $.VNImageRequestHandler.alloc.initWithURLOptions($.NSURL.fileURLWithPath(p), $({})); h.performRequestsError($([rq]), null);
    var o = rq.results, L = [], B = [], b = w.kCGWindowBounds; for (var i = 0; i < Number(o.count); i++) { var ob = o.objectAtIndex(i), s = ObjC.unwrap(ob.topCandidates(1).objectAtIndex(0).string), r = ob.boundingBox; L.push(s); B.push({ t: s, x: Math.round(b.X + r.origin.x * b.Width), y: Math.round(b.Y + (1 - r.origin.y - r.size.height) * b.Height), w: Math.round(r.size.width * b.Width), h: Math.round(r.size.height * b.Height) }); } return { text: L.join('\n'), boxes: B };
  } finally { $.NSFileManager.defaultManager.removeItemAtPathError(p, null); }
}
function clip1() { var s = $.NSPasteboard.generalPasteboard.stringForType($.NSPasteboardTypeString); return { text: ObjC.unwrap(s) || '' }; }
function run(argv) {
  var r; try {
    var q = JSON.parse(argv[0]);
    r = q.op === 'front' ? info(front(q.skip)) : q.op === 'screen' ? screen1(q) : q.op === 'click' ? click1(q) : q.op === 'type' ? (SE.keystroke(String(q.text)), sleep(120), { ok: true, cur: cur() }) : q.op === 'press' ? press1(q) : q.op === 'scroll' ? scroll1(q)
      : q.op === 'open' ? { ok: shell('/usr/bin/open', ['-a', String(q.name)]) === 0 } : q.op === 'ocr' ? ocr1(q) : q.op === 'clip' ? clip1() : { err: 'op tidak dikenal' };
  } catch (e) { r = { err: String((e && e.message) || e), code: e && (e.kode || (/-1719|-25211|-1743|assistive|not allowed/i.test(String(e.errorNumber) + e.message) ? 'no_access' : '')) || '' }; }
  return JSON.stringify(r);
}
