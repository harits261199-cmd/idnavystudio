/* ID NAVY — tampilan.js
   Memasang humanoid hologram sebagai wajah aplikasi: layar utama, Obrolan, dan panel.
   Hanya tampilan. Otak AI, pengenal ucapan, mesin suara, memori, dan widget tidak diubah; berkas ini cuma
   (1) membungkus pabrik reaktor NK.makeOrb, (2) mendengarkan teks yang sedang diucapkan agar bibir mengikuti, dan
   (3) menambah gaya yang hanya berlaku selagi <html data-reaktor="holo">.
   Bila berkas ini atau modelnya gagal dimuat, reaktor klasik dipakai seperti semula. Cara memasang ulang: BACA.txt */
(function (NK) {
'use strict';
var klasik = NK.makeOrb; if (typeof klasik !== 'function' || !NK.humanoid || !document.currentScript) return;
var SRC = document.currentScript.src, BASE = SRC.replace(/[^/]*$/, ''), VER = (SRC.match(/\?v=\w+/) || [''])[0], KEY = 'idnavy.reaktor', root = document.documentElement;

/* ---------- teks (mengikuti bahasa antarmuka) ---------- */
var K = ['hSpek', 'hAlat', 'hBat', 'hIsi', 'hCpu', 'hInti', 'hDiam', 'hArah', 'hDengar', 'hSuara', 'hKetik', 'hCek', 'hReaktor', 'hKlasik', 'hHint', 'hTerang'];
var TX = {
  id: ['Spektrum suara', 'Perangkat ini', 'Baterai', 'mengisi', 'Prosesor', 'inti', 'gambar diam', 'Arah pandang', 'Pendengaran', 'Suara', 'Ketik pesan', 'Cek spek', 'Wajah asisten', 'Reaktor klasik', 'Hologram memakai GPU dan otomatis diringankan selama AI berpikir. Bila terasa berat atau ada gangguan gambar, pakai reaktor klasik.', 'Hologram hanya tampil di tema gelap. Sekarang dipakai reaktor klasik.'],
  en: ['Voice spectrum', 'This device', 'Battery', 'charging', 'Processor', 'cores', 'still image', 'Facing', 'Hearing', 'Voice', 'Type a message', 'Check specs', 'Assistant face', 'Classic reactor', 'The hologram uses the GPU and lightens itself while the AI is thinking. If it feels heavy or the picture glitches, use the classic reactor.', 'The hologram only shows in the dark theme. The classic reactor is in use.'],
  ja: ['音声スペクトル', 'このデバイス', 'バッテリー', '充電中', 'プロセッサ', 'コア', '静止画', '視線方向', '聴覚', '音声', 'メッセージを入力', 'スペック確認', 'アシスタントの顔', 'クラシックリアクター', 'ホログラムはGPUを使い、AIの思考中は自動で軽くなります。重い場合や表示が乱れる場合はクラシックリアクターを使ってください。', 'ホログラムはダークテーマでのみ表示されます。現在はクラシックリアクターです。'],
  zh: ['语音频谱', '本设备', '电池', '充电中', '处理器', '核', '静态图像', '朝向', '听觉', '语音', '输入消息', '查看配置', '助手外观', '经典反应堆', '全息影像使用GPU，AI思考时会自动减负。若感觉卡顿或画面异常，请使用经典反应堆。', '全息影像仅在深色主题下显示，当前使用经典反应堆。'],
  ar: ['طيف الصوت', 'هذا الجهاز', 'البطارية', 'قيد الشحن', 'المعالج', 'أنوية', 'صورة ثابتة', 'الاتجاه', 'السمع', 'الصوت', 'اكتب رسالة', 'فحص المواصفات', 'وجه المساعد', 'المفاعل الكلاسيكي', 'يستخدم الهولوغرام معالج الرسوميات ويخفّ تلقائيًا أثناء تفكير الذكاء. إذا كان ثقيلًا أو ظهر خلل في الصورة فاستخدم المفاعل الكلاسيكي.', 'يظهر الهولوغرام في السمة الداكنة فقط. المستخدم الآن هو المفاعل الكلاسيكي.'],
  es: ['Espectro de voz', 'Este dispositivo', 'Batería', 'cargando', 'Procesador', 'núcleos', 'imagen fija', 'Orientación', 'Audición', 'Voz', 'Escribir un mensaje', 'Ver especificaciones', 'Rostro del asistente', 'Reactor clásico', 'El holograma usa la GPU y se aligera solo mientras la IA piensa. Si va lento o la imagen falla, usa el reactor clásico.', 'El holograma solo aparece en el tema oscuro. Ahora se usa el reactor clásico.'],
  fr: ['Spectre vocal', 'Cet appareil', 'Batterie', 'en charge', 'Processeur', 'cœurs', 'image fixe', 'Orientation', 'Écoute', 'Voix', 'Écrire un message', 'Voir les specs', 'Visage de l’assistant', 'Réacteur classique', 'L’hologramme utilise le GPU et s’allège pendant que l’IA réfléchit. S’il est lent ou si l’image se dégrade, utilisez le réacteur classique.', 'L’hologramme n’apparaît qu’en thème sombre. Le réacteur classique est utilisé.'],
  de: ['Stimmspektrum', 'Dieses Gerät', 'Akku', 'lädt', 'Prozessor', 'Kerne', 'Standbild', 'Blickrichtung', 'Gehör', 'Stimme', 'Nachricht schreiben', 'Daten prüfen', 'Gesicht des Assistenten', 'Klassischer Reaktor', 'Das Hologramm nutzt die GPU und wird leichter, während die KI denkt. Wenn es ruckelt oder das Bild stört, den klassischen Reaktor verwenden.', 'Das Hologramm erscheint nur im dunklen Design. Derzeit läuft der klassische Reaktor.'],
  ko: ['음성 스펙트럼', '이 기기', '배터리', '충전 중', '프로세서', '코어', '정지 이미지', '시선 방향', '청각', '음성', '메시지 입력', '사양 확인', '비서 얼굴', '클래식 리액터', '홀로그램은 GPU를 사용하며 AI가 생각하는 동안 자동으로 가벼워집니다. 무겁거나 화면이 깨지면 클래식 리액터를 사용하세요.', '홀로그램은 어두운 테마에서만 표시됩니다. 지금은 클래식 리액터를 사용합니다.'],
  ru: ['Спектр голоса', 'Это устройство', 'Батарея', 'заряжается', 'Процессор', 'ядер', 'стоп-кадр', 'Направление', 'Слух', 'Голос', 'Написать сообщение', 'Проверить устройство', 'Лицо ассистента', 'Классический реактор', 'Голограмма использует GPU и облегчается, пока ИИ думает. Если она тормозит или картинка искажается, включите классический реактор.', 'Голограмма видна только в тёмной теме. Сейчас включён классический реактор.']
};
TX.ms = TX.id;
var KG0 = ['hGerak', 'hPenuh', 'hWajah', 'hTenang', 'hGerakH'], TG = { id: ['Ekspresi dan gerak tangan', 'Penuh', 'Wajah saja', 'Tenang', 'Wajah dan tangan mengikuti isi percakapan. Katakan “tunjukkan emosi gembira” atau “demo emosi” untuk mencobanya.'], en: ['Expressions and gestures', 'Full', 'Face only', 'Calm', 'Face and hands follow the conversation. In Indonesian, say “demo emosi” to see them all.'] };
if (NK.i18n && NK.i18n.DICT) Object.keys(NK.i18n.DICT).forEach(function (l) { var d = NK.i18n.DICT[l]; if (d) KG0.forEach(function (k, i) { if (!d[k]) d[k] = (TG[l] || (l === 'ms' ? TG.id : TG.en))[i]; }); });
if (NK.i18n && NK.i18n.DICT) Object.keys(TX).forEach(function (l) { var d = NK.i18n.DICT[l]; if (d) K.forEach(function (k, i) { if (!d[k]) d[k] = TX[l][i]; }); });
function T(k) { return NK.i18n ? NK.i18n.t(k) : TX.id[K.indexOf(k)] || k; }

/* ---------- gaya ---------- */
var CSS = [
/* huruf dan warna */
'&{--font:Saira,-apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif}',
'& body{--a1:#4dd6ff;--a2:#ffb34d;--a3:#c9f3ff;--fillA:#4dd6ff;--fillB:#35b9e6;--ink:#021018;--bg:#02060b;--bg2:#04101a;--sheet:#05111b;--surface:rgba(4,15,25,.8);--surface2:rgba(9,28,42,.86);--line:rgba(77,214,255,.2);--line2:rgba(77,214,255,.42);--text:#eaf8ff;--muted:#9cc3d6;--faint:#7ba3b7;--hc:77,214,255}',
'& body[data-persona=friday]{--a1:#ffb048;--a2:#60dcff;--a3:#ffe6bf;--fillA:#ffb95a;--fillB:#f59a2c;--ink:#1a0d00;--bg:#070502;--bg2:#120c05;--sheet:#130d06;--surface:rgba(20,13,5,.8);--surface2:rgba(38,25,10,.86);--line:rgba(255,176,72,.2);--line2:rgba(255,176,72,.42);--text:#fff6ea;--muted:#d8bd9b;--faint:#b79a76;--hc:255,176,72}',
'& #app{background:radial-gradient(70% 52% at 50% 36%,rgba(var(--hc),.13),transparent 75%),var(--bg)}',
'& #app::before{background-size:46px 46px;opacity:.28}& #app::after{display:none}',
/* lapisan hologram */
'.holo{display:none}& .holo{display:block;position:absolute;top:0;z-index:-1;pointer-events:none}',
'.holo canvas,.holo-s{position:absolute;inset:0;width:100%;height:100%;transition:opacity .45s}.holo.diam{mix-blend-mode:screen}.holo-s img{position:absolute;max-width:none;transform:translateX(-50%)}.holo-s img+img{opacity:0}',
'& #orb,& .orbbox::before{display:none}& .orbbox{touch-action:pan-y;width:100%;max-width:none;transition:none}',
/* label: huruf biasa, tanpa jarak lebar */
'& .hchip,& .statelbl,& .tele,& .tele b,& #tabs button,& .sec,& .sh-h h2,& .wd-h,& .schip,& .di-bar,& .brand b{font-family:var(--font)!important;letter-spacing:.03em!important;text-transform:none}',
'& .brand b{font-size:19px;letter-spacing:.05em!important;text-shadow:none}& .logo{animation:none;box-shadow:none;border-radius:0;border:0;background:var(--a1);-webkit-clip-path:polygon(50% 0,93% 25%,93% 75%,50% 100%,7% 75%,7% 25%);clip-path:polygon(50% 0,93% 25%,93% 75%,50% 100%,7% 75%,7% 25%)}& .logo::before,& .logo::after{border:0}& .logo i{width:14px;height:14px;border-radius:0;box-shadow:none;background:var(--bg);-webkit-clip-path:polygon(50% 0,62% 38%,100% 50%,62% 62%,50% 100%,38% 62%,0 50%,38% 38%);clip-path:polygon(50% 0,62% 38%,100% 50%,62% 62%,50% 100%,38% 62%,0 50%,38% 38%)}',
'& .hchip{font-size:14px;font-weight:600;min-height:40px;border-radius:0;border-color:transparent;background:linear-gradient(rgba(var(--hc),.13),rgba(var(--hc),.13)),var(--bg);-webkit-clip-path:polygon(8px 0,100% 0,100% calc(100% - 8px),calc(100% - 8px) 100%,0 100%,0 8px);clip-path:polygon(8px 0,100% 0,100% calc(100% - 8px),calc(100% - 8px) 100%,0 100%,0 8px)}& .hchip::before,& .hchip::after{display:none}& .hchip .k{font-size:13px;letter-spacing:0;text-transform:none;font-family:var(--font)}& .hchip b{text-shadow:none}& .pchip,& .pchip:hover{background:var(--a1);color:var(--ink)}',
'& .statelbl{font-size:15px;font-weight:600;bottom:4px;text-shadow:0 0 8px var(--bg),0 0 3px var(--bg)}& .statelbl::before,& .statelbl::after{width:16px}',
'& .tele{top:14%;transform:none;max-width:86px;gap:9px;text-shadow:0 0 6px var(--bg),0 0 2px var(--bg)}& .tele small{font-size:12px;letter-spacing:0;text-transform:none;color:var(--muted)}& .tele b{font-size:13.5px;color:var(--text)}',
'& .sec{font-size:14px}& .sec::before{content:none}& .sh-h h2{font-size:18px}& .wd-h{font-size:17px;color:var(--text)}& .hud{position:relative;z-index:1}',
/* tombol, panel, lembar: dua sudut dipotong */
'& #homeQuick .hq-btn,& #tabs button,& .dock,& .bar,& .sheet{-webkit-backdrop-filter:none;backdrop-filter:none}',
'& .hq-btn{border:0;border-radius:0;min-height:40px;padding:0 16px;font-size:14.5px;color:var(--text);background:linear-gradient(rgba(var(--hc),.14),rgba(var(--hc),.14)),var(--bg);-webkit-clip-path:polygon(8px 0,100% 0,100% calc(100% - 8px),calc(100% - 8px) 100%,0 100%,0 8px);clip-path:polygon(8px 0,100% 0,100% calc(100% - 8px),calc(100% - 8px) 100%,0 100%,0 8px)}& .hq-btn:hover{background:linear-gradient(rgba(var(--hc),.3),rgba(var(--hc),.3)),var(--bg)}',
'& #tabs{gap:0;background:var(--bg)}& #tabs button{border:0;border-top:1px solid var(--line2);border-radius:0;background:none;box-shadow:none;font-size:15px;font-weight:600;max-width:260px}& #tabs button.on{border-top:2px solid var(--a1);color:var(--text);background:linear-gradient(rgba(var(--hc),.22),transparent);box-shadow:none}',
'& .dock,& .sheet,& .cbox,& .lk-box{border-radius:0;--k:18px;box-shadow:none;-webkit-clip-path:polygon(var(--k) 0,100% 0,100% calc(100% - var(--k)),calc(100% - var(--k)) 100%,0 100%,0 var(--k));clip-path:polygon(var(--k) 0,100% 0,100% calc(100% - var(--k)),calc(100% - var(--k)) 100%,0 100%,0 var(--k));background:linear-gradient(135deg,transparent calc(var(--k)*.7071 - 1px),var(--line2) 0 calc(var(--k)*.7071 + .6px),transparent 0) left top/calc(var(--k) + 2px) calc(var(--k) + 2px) no-repeat border-box,linear-gradient(315deg,transparent calc(var(--k)*.7071 - 1px),var(--line2) 0 calc(var(--k)*.7071 + .6px),transparent 0) right bottom/calc(var(--k) + 2px) calc(var(--k) + 2px) no-repeat border-box,var(--sheet)}& .dock::before{display:none}& .wd-h{padding-left:22px}',
'@media(max-width:719px){& .sheet{-webkit-clip-path:polygon(var(--k) 0,100% 0,100% 100%,0 100%,0 var(--k));clip-path:polygon(var(--k) 0,100% 0,100% 100%,0 100%,0 var(--k));background:linear-gradient(135deg,transparent calc(var(--k)*.7071 - 1px),var(--line2) 0 calc(var(--k)*.7071 + .6px),transparent 0) left top/calc(var(--k) + 2px) calc(var(--k) + 2px) no-repeat border-box,var(--sheet)}& .sheet::before{display:none}}',
'& .btn,& .wd-btn,& .inp,& .seg,& .seg button,& .card,& .opt,& .toast,& .bub,& .chips button,& .wd-x,& .schip{border-radius:3px}& .btn.pri,& .wd-btn.pri,& .seg button[aria-pressed=true]{box-shadow:none}',
'& .msg.ai .bub{background:none;border-width:0 0 0 2px;border-radius:0;padding-left:13px}& .msg.user .bub{background:rgba(var(--hc),.18);border:0;border-radius:0;-webkit-clip-path:polygon(9px 0,100% 0,100% calc(100% - 9px),calc(100% - 9px) 100%,0 100%,0 9px);clip-path:polygon(9px 0,100% 0,100% calc(100% - 9px),calc(100% - 9px) 100%,0 100%,0 9px)}',
'& .bar{border-radius:4px;background:var(--sheet)}& .mic{background:var(--a1);box-shadow:none}& .send{border-radius:3px}',
/* subtitle di depan dada hologram */
'& .subtitle{border:0;background:radial-gradient(60% 70% at 50% 50%,var(--bg) 8%,transparent);-webkit-backdrop-filter:none;backdrop-filter:none;font-size:clamp(18px,5vw,25px);line-height:1.26;text-shadow:0 0 14px var(--bg),0 0 4px var(--bg);text-wrap:balance}& .subtitle:empty{background:none}& .subtitle.long{font-size:clamp(16px,4.2vw,20px);font-weight:500}',
/* tombol proyektor */
'.hl-row,.hl-side,.hl-pane,.hl-call{display:none}',
'& body[data-view=home]:not([data-dock]) .hl-row{order:3;display:flex;align-items:center;justify-content:center;gap:34px;flex:none;margin:10px 0 22px}',
'.hl-mic{width:74px;height:74px;border-radius:50%;border:0;display:grid;place-items:center;color:var(--ink);background:radial-gradient(circle at 50% 42%,#fff,var(--a1) 62%);box-shadow:0 0 0 5px var(--bg),0 0 0 6px var(--a1),0 0 24px rgba(var(--hc),.75);transition:transform .2s;position:relative}.hl-mic::after{content:"";position:absolute;inset:-34px;border-radius:50%;pointer-events:none;background:radial-gradient(closest-side,transparent 60%,rgba(var(--hc),.62) 61%,transparent);opacity:var(--hl,0);will-change:opacity}.hl-mic:active{transform:scale(.95)}.hl-mic svg{width:31px;height:31px}',
'.hl-b{width:52px;height:52px;border:0;display:grid;place-items:center;color:var(--text);background:linear-gradient(rgba(var(--hc),.14),rgba(var(--hc),.14)),var(--bg);-webkit-clip-path:polygon(11px 0,100% 0,100% calc(100% - 11px),calc(100% - 11px) 100%,0 100%,0 11px);clip-path:polygon(11px 0,100% 0,100% calc(100% - 11px),calc(100% - 11px) 100%,0 100%,0 11px)}.hl-b:hover{background:linear-gradient(rgba(var(--hc),.3),rgba(var(--hc),.3)),var(--bg)}.hl-b svg,.hl-mic svg{fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}.hl-b svg{width:23px;height:23px}',
/* layar utama, tegak */
'& #homeQuick{order:4}& #dock{order:5}',
'& body[data-view=home]:not([data-dock]) .orbbox{flex:1 1 0;height:auto;min-height:110px;margin:0}',
'& body[data-view=home]:not([data-dock]) .stage{padding-bottom:0}& body[data-view=home]:not([data-dock]) #subtitle{min-height:3.1em;margin:0 auto;padding:6px 18px}',
'@media(max-width:979px){& body[data-view=home]:not([data-dock]) #homeQuick{flex-wrap:nowrap;justify-content:flex-start;overflow-x:auto;scrollbar-width:none;width:100%;max-width:none;margin:0 0 6px;padding:0 14px}& #homeQuick::-webkit-scrollbar{display:none}& #homeQuick .hq-btn{flex:none}}',
'@media(max-height:700px) and (orientation:portrait){& body[data-view=home]:not([data-dock]) #subtitle{min-height:2.6em;font-size:17px}& .hl-row{margin:6px 0 14px!important}.hl-mic{width:62px;height:62px}}',
/* obrolan */
'& body[data-view=chat] .orbbox{height:clamp(130px,23dvh,220px);margin:0 0 6px}& .kb .orbbox{height:clamp(84px,calc(var(--vvh,470px)*.2),130px)!important;margin-bottom:4px!important}',
'& body[data-view=home][data-dock] .orbbox{margin-bottom:4px}& body[data-dock] .statelbl{bottom:0;font-size:13px}',
'@media(min-width:720px) and (min-height:521px) and (max-aspect-ratio:1/1){& body[data-view=home][data-dock] .orbbox{height:clamp(240px,44dvh,560px)}& body[data-view=home][data-dock] .tele{top:0}}',
/* iPhone miring */
'@media(orientation:landscape) and (max-height:520px){& #app .orbbox{height:auto!important;margin:0!important}& body[data-view=home]:not([data-dock]) .stage{grid-template-columns:minmax(200px,44%) minmax(0,1fr);grid-template-rows:auto auto minmax(0,1fr) auto}& body[data-view=home]:not([data-dock]) .hl-row{grid-column:2;grid-row:3;margin:0;align-self:center}& body[data-view=home]:not([data-dock]) #homeQuick{grid-column:2;grid-row:4;min-width:0}& .hl-mic{width:60px;height:60px}& body[data-view=home]:not([data-dock]) #subtitle{min-height:2.5em;padding:2px 10px;align-items:center}}',
/* laptop: tiga ruang, obrolan selalu terbuka */
'@media(min-width:980px) and (min-height:521px) and (min-aspect-ratio:1/1){',
'& #app{--pw:clamp(320px,27vw,460px);--lw:clamp(220px,21vw,340px);grid-template-rows:auto minmax(0,1fr)}& #tabs{display:none!important}& .top::after{display:none}& .top{padding:10px 20px 4px 28px}',
'& .transcript,& .composer,& .partial,& #dock{grid-area:auto!important}& .stage{position:static!important;display:flex!important;flex-direction:column;padding:0 calc(var(--pw) + 34px) 12px calc(var(--lw) + 44px)!important}& .hud{margin-top:-46px;padding:0!important;order:0}',
'& body[data-view] .orbbox{order:1;flex:1 1 0!important;height:auto!important;min-height:120px;margin:0!important;width:100%}& .tele{display:none!important}',
'& body[data-view] #subtitle{display:flex!important;order:2;min-height:2.6em;margin:0;padding:4px 10px;width:100%;font-size:clamp(19px,1.75vw,28px);max-height:none}& body[data-view]:not([data-dock]) .hl-row{display:flex;order:3;margin:8px 0 18px}& body[data-view]:not([data-dock]) #homeQuick{display:flex!important;order:4;margin:0;width:100%;max-width:none;gap:6px;padding:0}& #homeQuick .hq-btn{min-height:36px;font-size:14px;padding:0 13px}',
'& body[data-view] .transcript{display:flex!important;position:absolute;right:26px;top:112px;bottom:calc(var(--hcmp,150px) + 30px);width:calc(var(--pw) - 20px);max-width:none;margin:0;padding:4px 8px 12px;z-index:1}& body[data-view] .composer{display:block!important;position:absolute;right:26px;bottom:22px;width:calc(var(--pw) - 20px);max-width:none;margin:0;padding:0 2px 6px;z-index:2}& body[data-view] .partial:not(:empty){display:block!important;position:absolute;right:26px;bottom:calc(var(--hcmp,150px) + 26px);width:calc(var(--pw) - 20px);max-width:none;margin:0;padding:6px 10px;background:var(--sheet);z-index:2}',
'& .hl-pane{display:block;position:absolute;right:16px;top:64px;bottom:16px;width:var(--pw);--k:18px;padding:12px 22px;font-size:18px;font-weight:600;-webkit-clip-path:polygon(var(--k) 0,100% 0,100% calc(100% - var(--k)),calc(100% - var(--k)) 100%,0 100%,0 var(--k));clip-path:polygon(var(--k) 0,100% 0,100% calc(100% - var(--k)),calc(100% - var(--k)) 100%,0 100%,0 var(--k));border:1px solid var(--line2);background:linear-gradient(135deg,transparent calc(var(--k)*.7071 - 1px),var(--line2) 0 calc(var(--k)*.7071 + .6px),transparent 0) left top/calc(var(--k) + 2px) calc(var(--k) + 2px) no-repeat border-box,linear-gradient(315deg,transparent calc(var(--k)*.7071 - 1px),var(--line2) 0 calc(var(--k)*.7071 + .6px),transparent 0) right bottom/calc(var(--k) + 2px) calc(var(--k) + 2px) no-repeat border-box,var(--surface)}',
'& .hl-side{display:flex;flex-direction:column;gap:16px;position:absolute;left:28px;top:84px;bottom:22px;width:var(--lw);z-index:1}& .hl-call{display:block;position:absolute;inset:0;pointer-events:none;z-index:1}',
/* widget di laptop: hologram bergeser ke kiri, kolom ketik tetap ada di bawah widget */
'& body[data-dock] #app{--pw:clamp(430px,50vw,820px)}& body[data-dock] .hl-side,& body[data-dock] .hl-call,& body[data-dock] .hl-pane{display:none}& body[data-dock] .stage{padding-left:16px!important}& body[data-dock] .hud{display:none}& body[data-dock] .transcript{display:none!important}',
'& body[data-dock] #dock{display:flex!important;position:absolute;right:16px;top:64px;bottom:calc(var(--hcmp,150px) + 30px);width:var(--pw);max-width:none;margin:0;z-index:3}& body[data-dock] #subtitle{margin-bottom:26px}',
'}',
'@media(min-width:980px) and (min-height:521px) and (max-height:690px) and (min-aspect-ratio:1/1){& .hl-wave{display:none!important}& body[data-view]:not([data-dock]) .hl-row{margin:4px 0 24px}}',
'@media(max-width:1239px){& .hl-call{display:none!important}}',
'.hl-clk b{display:block;font-weight:500;font-size:clamp(46px,4.4vw,72px);line-height:.95;font-variant-numeric:tabular-nums}.hl-clk span{color:var(--muted);font-size:17px}',
'.hl-box{--k:16px;border:1px solid var(--line2);padding:13px 20px 15px;transform:perspective(1000px) rotateY(12deg);transform-origin:0 50%;-webkit-clip-path:polygon(var(--k) 0,100% 0,100% calc(100% - var(--k)),calc(100% - var(--k)) 100%,0 100%,0 var(--k));clip-path:polygon(var(--k) 0,100% 0,100% calc(100% - var(--k)),calc(100% - var(--k)) 100%,0 100%,0 var(--k));background:linear-gradient(135deg,transparent calc(var(--k)*.7071 - 1px),var(--line2) 0 calc(var(--k)*.7071 + .6px),transparent 0) left top/calc(var(--k) + 2px) calc(var(--k) + 2px) no-repeat border-box,linear-gradient(315deg,transparent calc(var(--k)*.7071 - 1px),var(--line2) 0 calc(var(--k)*.7071 + .6px),transparent 0) right bottom/calc(var(--k) + 2px) calc(var(--k) + 2px) no-repeat border-box,var(--surface)}.hl-box h2{margin:0 0 6px;font-size:16.5px;font-weight:600}',
'.hl-wave{flex:1 1 0;min-height:0;display:flex;flex-direction:column}.hl-wave canvas{display:block;width:100%;flex:1;height:0;min-height:0}.hl-box dl{margin:0}.hl-box dl div{display:flex;justify-content:space-between;gap:12px;padding:6px 0;border-top:1px solid var(--line);font-size:15px}.hl-box dt{color:var(--muted)}.hl-box dd{margin:0;font-weight:600;text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
'.hl-call{opacity:0;transition:opacity .3s}.hl-call svg{position:absolute;inset:0;width:100%;height:100%}.hl-call path{fill:none;stroke:rgba(var(--hc),.7)}.hl-call circle{fill:var(--a1)}.hl-call div{position:absolute;font-size:14px;line-height:1.2;color:var(--muted);white-space:nowrap}.hl-call div:first-of-type{text-align:right}.hl-call b{display:block;font-size:19px;font-weight:600;color:var(--text);font-variant-numeric:tabular-nums}',
/* iPhone, terpasang di layar utama: iOS memberi tinggi halaman kurang setinggi bilah status selama halamannya lebih pendek dari layar,
     sehingga tersisa ruang kosong di bawah tab. Halaman setinggi layar penuh membuat iOS memberikan semuanya. */
  '@supports (-webkit-touch-callout:none){@media (display-mode:standalone),(display-mode:fullscreen){&,& body{min-height:100vh}}}',
  /* jam tangan */
'@media(max-width:300px){& #app{grid-template-rows:minmax(0,1fr) auto}& .statelbl{font-size:12px;letter-spacing:0!important}& .statelbl::before,& .statelbl::after{display:none}& .hl-row,& .subtitle{display:none!important}& body[data-view=home]:not([data-dock]) .orbbox{flex:1 1 0}}'
].join('\n').replace(/&/g, 'html[data-reaktor=holo]');

function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; }     // html di sini selalu teks tetap dari berkas ini
var IC = { mic: '<path d="M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3z"/><path d="M19 11a7 7 0 0 1-14 0M12 18v3"/>', stop: '<rect x="7" y="7" width="10" height="10" rx="1.500" fill="currentColor"/>', kbd: '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M7 10h.01M11 10h.01M15 10h.01M8 14h8"/>', cpu: '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/>' };
function svg(n) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + IC[n] + '</svg>'; }
var WARNA = { jarvis: [[.30, .84, 1], [1, .70, .30]], friday: [[1, .69, .28], [.38, .86, 1]] };

var D = null, H = null, lama = null, S = { st: 'idle', lite: false, hidup: false, gagal: false, lvl: 0, m: null, mAt: 0 };
function mode() { var v = NK.kv && NK.kv.get(KEY); return v === 'klasik' ? 'klasik' : 'holo'; }
function gelap() { return root.dataset.theme !== 'light'; }
function persona() { return document.body.dataset.persona === 'friday' ? 'friday' : 'jarvis'; }

/* ---------- kerangka tambahan (sekali) ---------- */
function bangun(orb) {
  var app = document.getElementById('app'), box = orb.closest('.orbbox'), stage = orb.closest('.stage'); if (!app || !box || !stage) return null;
  var st = document.createElement('style'); st.id = 'holo-gaya'; st.textContent = CSS; document.head.append(st);
  var L = el('div', 'holo'), s = el('div', 'holo-s'), i0 = new Image(), i1 = new Image(); L.setAttribute('aria-hidden', 'true'); i0.alt = i1.alt = ''; s.append(i0, i1); L.append(s);
  var row = el('div', 'hl-row'), kb = el('button', 'hl-b', svg('kbd')), mic = el('button', 'hl-mic', svg('mic')), sp = el('button', 'hl-b', svg('cpu')); [kb, mic, sp].forEach(function (b) { b.type = 'button'; }); row.append(kb, mic, sp);
  var pane = el('div', 'hl-pane'), side = el('div', 'hl-side'), clk = el('div', 'hl-clk', '<b></b><span></span>'), wave = el('section', 'hl-box hl-wave', '<h2></h2><canvas></canvas>'), info = el('section', 'hl-box', '<h2></h2><dl></dl>'); side.append(clk, wave, info);
  var call = el('div', 'hl-call', '<svg><path/><path/><path/><circle r="3"/><circle r="3"/><circle r="3"/></svg><div><span></span><b></b></div><div><span></span><b></b></div><div><span></span><b></b></div>'); pane.setAttribute('aria-hidden', 'true'); call.setAttribute('aria-hidden', 'true');
  app.prepend(L); app.append(pane, side, call); stage.append(row);
  mic.addEventListener('click', function () { NK.ui.emit('orb'); });                                                    // sama persis dengan mengetuk reaktor
  kb.addEventListener('click', function () { if (!lebar() && NK.widgets) NK.widgets.setView('chat'); var i = document.getElementById('input'); if (i) i.focus(); });
  sp.addEventListener('click', function () { var b = document.querySelector('#homeQuick button'); if (b) b.click(); });
  box.addEventListener('click', function (e) { if (S.hidup && H && performance.now() - H.dragged < 350) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);      // baru saja memutar kepala, bukan mengetuk
  return { app: app, box: box, stage: stage, orb: orb, L: L, s: s, im: [i0, i1], row: row, kb: kb, mic: mic, sp: sp, pane: pane, side: side, clk: clk, wave: wave, wc: wave.querySelector('canvas'), info: info, call: call, cmp: app.querySelector('.composer'), rows: {} };
}
function lebar() { try { return matchMedia('(min-width:980px) and (min-height:521px) and (min-aspect-ratio:1/1)').matches; } catch (_) { return false; } }

/* ---------- letak: hologram berdiri di atas tombol mikrofon, atau di dasar kotaknya bila tombol itu tak tampil ---------- */
function ukur() {
  var a = D.app.getBoundingClientRect(), o = D.box.getBoundingClientRect(), m = D.mic.getBoundingClientRect(), cx = o.left + o.width / 2 - a.left, ada = m.height > 0 && Math.abs(m.left + m.width / 2 - a.left - cx) < 30;
  var half = Math.max(60, Math.min(cx, a.width - cx)), top = o.top - a.top, base = ada ? m.top + m.height / 2 - a.top : o.bottom - a.top - (o.height < 100 ? 3 : 16), x = Math.round(cx - half), w = Math.round(half * 2), h = Math.round(a.height);
  if (!S.m || S.m.x !== x || S.m.w !== w || S.m.h !== h) { D.L.style.left = x + 'px'; D.L.style.width = w + 'px'; D.L.style.height = h + 'px'; }
  S.m = { x: x, w: w, h: h, top: top, base: base, bw: o.width, ada: ada }; S.mAt = performance.now();
  if (!H || H.kind !== '3D') diam();
}
function frame(w, h) {
  if (!S.m || performance.now() - S.mAt > 180) ukur(); var m = S.m, pad = Math.min(26, (m.base - m.top) * .05), top = m.top + pad, foto = !H || H.kind !== '3D', kecil = m.base - m.top < 170, d = Math.max(kecil ? 34 : 50, m.base - top),
    atas = kecil ? (foto ? 21 : 25.5) : 14.8, bawah = foto ? 30 : m.ada ? 28.2 : 22.2;                                       // kotak kecil (panel terbuka): puncak gelang suara ikut dihitung, supaya tidak terpotong deretan tombol di atasnya
  var tangan = EM && !foto && H.engine && H.engine.tg && gerak() === 'penuh', k = Math.max(kecil ? .7 : 1.4, Math.min(d / (atas + bawah), m.bw / (tangan ? 45 : m.ada ? 28 : 20), h / 34)), sisa = d / k - atas - bawah;      // 45 cm: selebar kedua tangan yang terangkat, supaya tidak terpotong tepi layar HP
  if (tangan && sisa > 0) { atas += sisa * .62; bawah += sisa * .38; } var dasar = atas - d / k;
  return { span: h / k, cy: atas + top / k - h / k / 2, base: dasar, rk: kecil ? .84 : Math.max(.84, Math.min(1, w / 2 / k / 25)), fade: Math.min(30, -dasar - 3) };
}
function diam() { if (!S.m) return; var F = frame(S.m.w, S.m.h), k = S.m.h / F.span; D.im.forEach(function (i) { i.style.width = i.style.height = 60 * k + 'px'; i.style.left = '50%'; i.style.top = S.m.h / 2 + (F.cy - 22) * k + 'px'; }); }

/* ---------- panel data laptop ---------- */
function baris(id, label) { var r = D.rows[id]; if (!r) { r = el('div', '', '<dt></dt><dd></dd>'); D.info.lastChild.append(r); D.rows[id] = r; } if (r.firstChild.textContent !== label) r.firstChild.textContent = label; return r.lastChild; }
function isi(n, v) { if (n.textContent !== v) n.textContent = v; }
var bat = null; try { if (navigator.getBattery) navigator.getBattery().then(function (b) { bat = b; b.addEventListener('chargingchange', dayakan); dayakan(); }).catch(function () {}); } catch (_) {}
/* grafis terpadu yang lemah: hologram lebih hemat, dan lebih hemat lagi selama memakai baterai */
function dayakan() { var d = S.daya; if (H && H.setDaya) H.setDaya(d ? { mx: bat && !bat.charging ? d.mxBat : d.mx, q: d.q, fps: d.fps, pikir: d.pikir } : null); }
function detik() {
  if (!S.hidup || document.hidden || !D || !lebar()) return; var d = new Date(), loc = (NK.i18n && NK.i18n.current && NK.i18n.current()) || 'id', p2 = function (n) { return ('0' + n).slice(-2); };
  isi(D.clk.firstChild, p2(d.getHours()) + (loc === 'id' || loc === 'ms' ? '.' : ':') + p2(d.getMinutes())); try { isi(D.clk.lastChild, d.toLocaleDateString(loc, { weekday: 'long', day: 'numeric', month: 'long' })); } catch (_) {}
  [['tMic'], ['tVoice'], ['tNet'], ['tSync']].forEach(function (x) { var b = document.getElementById(x[0]), s = b && b.parentElement.querySelector('small'); if (b) isi(baris(x[0], s ? s.textContent : x[0]), b.textContent); });
  if (bat) isi(baris('bat', T('hBat')), Math.round(bat.level * 100) + '%' + (bat.charging ? ', ' + T('hIsi') : ''));
  if (navigator.hardwareConcurrency) isi(baris('cpu', T('hCpu')), navigator.hardwareConcurrency + ' ' + T('hInti'));
  isi(baris('holo', 'Hologram'), H && H.kind === '3D' ? H.fps + ' fps' : T('hDiam'));
}
function label() {
  if (!D) return; isi(D.wave.firstChild, T('hSpek')); isi(D.info.firstChild, T('hAlat')); isi(D.pane, NK.i18n ? NK.i18n.t('chat') : 'Obrolan');
  D.kb.setAttribute('aria-label', T('hKetik')); D.kb.title = T('hKetik'); D.sp.setAttribute('aria-label', T('hCek')); D.sp.title = T('hCek'); D.mic.setAttribute('aria-label', NK.i18n ? NK.i18n.t('tapListen') : 'Bicara');
  var c = D.call.querySelectorAll('span'); [T('hArah'), T('hDengar'), T('hSuara')].forEach(function (x, i) { isi(c[i], x); }); detik();
}
var riwayat = [];
function gelombang() {
  if (!S.hidup || document.hidden || !D || (S.sejuk && H && H.diam && S.hl === '0')) return; S.lvl *= .72; var hl = S.lvl < .02 ? '0' : S.lvl.toFixed(2); if (hl !== S.hl) { S.hl = hl; D.mic.style.setProperty('--hl', hl); } if (!lebar()) return;       // di tombolnya saja: memasangnya di #app memaksa seluruh halaman dihitung ulang 16 kali per detik
  var c = D.wc, w = c.clientWidth, h = c.clientHeight; if (!w || !h) return; var r = Math.min(2, window.devicePixelRatio || 1); if (c.width !== (w * r | 0) || c.height !== (h * r | 0)) { c.width = w * r | 0; c.height = h * r | 0; }
  var g = c.getContext('2d'), n = 46, b = c.width / n, col = getComputedStyle(document.body).getPropertyValue('--hc').trim() || '77,214,255'; riwayat.unshift(S.lvl); if (riwayat.length > n) riwayat.pop(); g.clearRect(0, 0, c.width, c.height);
  for (var i = 0; i < n; i++) { var y = Math.max(.02, (riwayat[i] || 0)) * c.height * .9; g.fillStyle = 'rgba(' + col + ',' + (1 - i / n * .8).toFixed(2) + ')'; g.fillRect(c.width - (i + 1) * b, (c.height - y) / 2, b * .5, y); }
}
/* garis keterangan yang menempel pada mata, telinga, dan mulut */
var nCall = 0;
function tiapBingkai(E, d) {
  if (EM) { var kt = EM.kini.id === 'tenang' ? .35 : 1; if (EM.kuat !== kt) EM.kuat = kt; }                           // tenang: raut mendengar, berpikir, dan berbicara bawaannya tetap terlihat
  if (++nCall % 2 || !lebar() || document.body.dataset.dock) return; var c = D.call, vis = d.build > 14; c.style.opacity = vis ? 1 : 0; if (!vis || !S.m) return;
  var m = S.m, k = m.h / d.span, p = c.querySelectorAll('path'), o = c.querySelectorAll('circle'), t = c.querySelectorAll('div'), mid = m.x + m.w / 2, lim = m.bw / 2;
  [[-3.6, 4.2, 10, -1, 20, 9], [9.2, 2.2, 1, 1, 20, 5], [2.6, -3.1, 10.6, 1, 19, -8]].forEach(function (a, i) {
    var q = E.project(a); if (!q) return; var x = m.x + q[0] * m.w, y = q[1] * m.h, X = mid + a[3] * Math.min(a[4] * k, lim - 96), Y = m.h / 2 - (a[5] - d.cy) * k;
    p[i].setAttribute('d', 'M' + x.toFixed(1) + ' ' + y.toFixed(1) + 'L' + (X - a[3] * 24).toFixed(1) + ' ' + Y.toFixed(1) + 'H' + X.toFixed(1)); o[i].setAttribute('cx', x.toFixed(1)); o[i].setAttribute('cy', y.toFixed(1)); t[i].style.top = (Y - 21).toFixed(0) + 'px'; if (a[3] < 0) t[i].style.right = (D.app.clientWidth - X + 8).toFixed(0) + 'px'; else t[i].style.left = (X + 8).toFixed(0) + 'px';
  });
  isi(t[0].lastChild, ('00' + ((Math.round(-d.head[1] * 57.3) + 360) % 360)).slice(-3) + '°'); var mk = document.getElementById('tMic'); isi(t[1].lastChild, mk ? mk.textContent : ''); isi(t[2].lastChild, Math.round(S.lvl * 100) + '%');
}

/* ---------- emosi dan tangan ----------
   Tiga sumber: (1) isi ucapan pengguna (NK.emosi.tebak), (2) kalimat yang sedang diucapkan asisten (gestur), (3) keadaan aplikasi (berpikir, alarm, baterai, larut malam).
   Urutannya: keadaan gawat dan duka mengalahkan semuanya, dan selama itu tidak ada gerak ceria. Sesudah beberapa detik selalu kembali tenang, jadi tangan muncul seperlunya, bukan terus-menerus. */
var EM = NK.emosi ? NK.emosi.buat() : null, R = { awal: 0, akhir: 0, id: 'tenang', gawat: 0, lalu: '', jeda: 0, tp: 0, diamAt: Date.now(), demo: 0 }, KG = 'idnavy.gerak';
function gerak() { var v = NK.kv && NK.kv.get(KG); return v === 'wajah' || v === 'tenang' ? v : 'penuh'; }
function terapkanGerak() { if (!H) return; H.tangan = gerak() === 'penuh'; }
var BERAT = /^(?:empati|siaga|sedih|marah|tegas|khawatir)$/;
function rasa(id, dtk, paksa) {
  if (!EM || !NK.emosi.PETA[id] || (gerak() === 'tenang' && !paksa)) return false; var n = Date.now(); if (!paksa && R.demo) return false;
  if (!paksa && id === R.id && n < R.akhir) { R.akhir = Math.max(R.akhir, n + 1200); return true; }
  dtk = dtk || 3.6; R.id = id; R.awal = n; R.akhir = n + dtk * 1000; EM.kuat = 1; EM.pakai(id, { lama: dtk }); return true;
}
function bebasRasa() { return Date.now() >= R.akhir; }
function rjp() { var k = document.body.dataset.dock || ''; return k === 'sg-rjp'; }
/* ucapan pengguna masuk */
function dengar(teks) {
  if (!EM || !S.hidup) return; R.diamAt = Date.now(); stopDemo(); R.gawat = 0; if (rjp()) { rasa('fokus', 5); return; }
  var t = NK.emosi.tebak(teks); if (!t || t.id === 'tenang') return; var g = BERAT.test(t.id) && /^(?:empati|siaga|sedih|marah)$/.test(t.id); if (g) R.gawat = Date.now() + 45000;
  rasa(t.id, g ? 9 : t.id === 'berpikir' || t.id === 'fokus' ? 6 : 4.2); R.jeda = R.akhir;
}
/* kalimat yang sedang diucapkan → satu gerak yang pantas, dengan jeda di antaranya */
var GESTUR = [
  ['siaga', /\b(?:darurat|kebakaran|peringatan dini|segera (?:cari|pakai|lapor)|emergency)\b/i], ['tegas', /\b(?:hati-hati|awas|bahaya|berbahaya|jangan)\b/i], ['khawatir', /\b(?:hujan (?:lebat|petir)|badai|petir|gelombang tinggi|baterai tinggal)\b/i],
  ['menyesal', /\b(?:maaf|belum bisa|tidak bisa|gagal|belum tersedia|tidak ditemukan|belum menemukan|sorry)\b/i], ['hormat', /\b(?:siap laksanakan|laporan selesai)\b/i],
  ['ramah', /^(?:selamat (?:pagi|siang|sore|malam|datang)|halo|hai|welcome|good (?:morning|afternoon|evening)|waalaikumsalam)|(?:bisa (?:saya|aku) bantu|perlu (?:saya|aku) bantu|sampai jumpa)/i], ['jenaka', /\b(?:hehe|haha|bercanda|rahasia)\b/i],
  ['yakin', /\b(?:selesai|berhasil|tersimpan|dipasang|sudah (?:saya|aku) (?:buka|catat|pasang|simpan)|(?:saya|aku) buka|dibuka|beres|done)\b/i], ['kagum', /\b(?:matahari ter(?:benam|bit)|rasi|bintang|galaksi|planet|indah)\b/i],
  ['fokus', /\d|\b(?:persen|derajat|kilometer|meter|pukul|rupiah|dikali|ditambah|sama dengan)\b/i], ['ide', /^(?:karena|jadi|artinya|sebab|caranya|pertama|kedua|ketiga|langkah|misalnya|contohnya|pilih|coba|kalau|bila|untuk)\b/i], ['penasaran', /\?\s*$/]
];
function ucap(teks) {
  if (!EM || !S.hidup || !teks) return; var n = Date.now(); R.diamAt = n; if (R.demo) return; if (rjp()) { rasa('fokus', 6); return; } if (n < R.gawat) { if (bebasRasa()) rasa('empati', 7); return; }
  if (n < R.akhir || n < R.jeda) return; var id = null; for (var i = 0; i < GESTUR.length; i++) if (GESTUR[i][1].test(teks)) { id = GESTUR[i][0]; break; }
  if (!id && teks.length > 60) id = ['ide', 'fokus', 'yakin'][Math.random() * 3 | 0]; if (!id || id === R.lalu && !BERAT.test(id)) { R.lalu = ''; return; }
  R.lalu = id; var l = id === 'ramah' ? 3.4 : id === 'fokus' ? 4.4 : 3.8; if (rasa(id, l)) R.jeda = n + l * 1000 + 1500 + Math.random() * 1700;
}
/* keadaan aplikasi */
function keadaan(st) {
  clearTimeout(R.tp); if (!EM || !S.hidup) return; if (st === 'thinking') R.tp = setTimeout(function () { if (S.st === 'thinking' && !R.demo && Date.now() > R.gawat) rasa('berpikir', 30); }, Math.max(700, R.akhir - Date.now()));
  else if (R.id === 'berpikir' && Date.now() < R.akhir) { R.akhir = 0; EM.pakai('tenang'); R.id = 'tenang'; }
}
/* lama tidak dipakai: sesekali ada tanda kehidupan kecil, dan jujur mengantuk saat larut atau lemah saat baterai menipis */
setInterval(function () {
  if (!EM || !S.hidup || document.hidden || S.st !== 'idle' || R.demo || !bebasRasa() || rjp() || document.body.dataset.dock) return; var n = Date.now(), d = n - R.diamAt, j = new Date().getHours(); if (d < 90000) return;
  if (bat && !bat.charging && bat.level <= .15) rasa('lelah', 8); else if ((j >= 23 || j < 4) && d > 300000) { if (Math.random() < .5) rasa('ngantuk', 8); } else if (d < 1800000 && Math.random() < .4) rasa(['ramah', 'penasaran', 'jenaka', 'yakin'][Math.random() * 4 | 0], 3.6);
}, 45000);
/* "tunjukkan emosi senang" dan "demo emosi": supaya pengguna bisa melihatnya kapan saja */
function stopDemo() { if (!R.demo) return; clearTimeout(R.demo); R.demo = 0; R.akhir = 0; EM.pakai('tenang'); }
function demo() { stopDemo(); var i = 0, L = NK.emosi.DAFTAR; (function maju() { if (i >= L.length || !S.hidup) { stopDemo(); return; } var e = L[i++]; R.demo = setTimeout(maju, 3300); rasa(e.id, 3.2, 1); if (NK.widgets) NK.widgets.subtitle(e.nama + ' (' + i + '/' + L.length + ')', { ms: 3200 }); })(); }
if (EM && NK.anjungan && NK.anjungan.match) (function () {
  var AJ = NK.anjungan, m0 = AJ.match, a0 = AJ.act, N = {}; NK.emosi.DAFTAR.forEach(function (e) { N[e.nama.toLowerCase()] = e; N[e.id] = e; }); N.melambai = N['lambaikan tangan'] = N.ramah; N['tepuk tangan'] = N['bertepuk tangan'] = N.senang; N.jempol = N['acungkan jempol'] = N.yakin; N['beri hormat'] = N.hormat;
  AJ.match = function (s) { var m = m0(s); if (m) return m; var q = String(s || '').toLowerCase().replace(/[^a-z ]+/g, ' ').replace(/\s+/g, ' ').trim(), r; if (/^(?:demo|tunjukkan semua|perlihatkan semua|coba semua) (?:emosi|ekspresi|gerakan)$/.test(q)) return { type: 'anjungan', rasa: '*' };
    if (/^(?:hentikan|stop) demo(?: emosi)?$/.test(q)) return { type: 'anjungan', rasa: '-' }; r = /^(?:coba |tolong )*(?:tunjukkan|perlihatkan|tampilkan|coba|beri|buat)? ?(?:emosi |ekspresi |wajah |gerakan )?(.+)$/.exec(q); return r && N[r[1]] && (q !== r[1] || /melambai|tepuk|jempol|lambaikan|beri hormat/.test(q)) ? { type: 'anjungan', rasa: N[r[1]].id } : null; };
  AJ.act = function (m) { if (!m.rasa) return a0(m); if (!S.hidup) return Promise.resolve({ shown: 'Wajah hologram sedang tidak dipakai. Nyalakan di Pengaturan › Umum › Wajah asisten.', spoken: 'Wajah hologram sedang tidak dipakai.', tag: 'Emosi' }); if (m.rasa === '-') { stopDemo(); return Promise.resolve({ shown: 'Baik.', spoken: '', tag: 'Emosi' }); }
    if (m.rasa === '*') { setTimeout(demo, 400); return Promise.resolve({ shown: 'Saya perlihatkan ' + NK.emosi.DAFTAR.length + ' emosi satu per satu. Katakan “hentikan demo” untuk berhenti.', spoken: '', tag: 'Emosi' }); }
    var e = NK.emosi.PETA[m.rasa]; setTimeout(function () { rasa(e.id, 6.5, 1); R.jeda = Date.now() + 6500; }, 60); var kata = persona() === 'friday' ? e.f : e.j; return Promise.resolve({ shown: kata, spoken: kata, tag: e.nama }); };
})();

/* ---------- hidup / mati ---------- */
function gambar() { var p = persona(); D.im.forEach(function (i, n) { var u = BASE + p + '_' + n + '.webp' + VER; if (i.src !== u) i.src = u; }); }
function nyala() {
  if (S.hidup || !D) return; S.hidup = true; root.dataset.reaktor = 'holo'; gambar(); label(); ukur();
  var cv = document.createElement('canvas'), p = persona(); D.L.append(cv); D.L.classList.add('diam'); D.cv = cv;
  H = NK.humanoid.create(cv, { box: D.L, hit: D.box, still: D.s, base: BASE, ver: VER, persona: p, hue: WARNA[p][0], hue2: WARNA[p][1], frame: frame, onframe: tiapBingkai, emosi: EM, emosiBase: BASE, ucapan: NK.voice && NK.voice.kini ? function () { return NK.voice.kini(.045); } : null, force: /holo-uji/.test(location.hash),
    mouth: function (m) { D.im[1].style.opacity = m > .3 ? 1 : 0; }, onkind: function (k, why) { D.L.classList.toggle('diam', k !== '3D'); if (k !== '3D') { D.call.style.opacity = 0; try { NK.log('info', 'hologram', 'gambar diam: ' + (why || '')); } catch (_) {} diam(); } detik(); },
    onmissing: function () { S.gagal = true; terapkan(); } });                                                               // berkas model tak ada: reaktor klasik
  H.setLite(S.lite); dayakan(); H.setSejuk(S.sejuk); H.set(S.st); terapkanGerak(); ikon();
}
function padam() {
  if (!S.hidup) return; S.hidup = false; delete root.dataset.reaktor; if (H) { H.destroy(); H = null; } if (D.cv) { D.cv.remove(); D.cv = null; }
}
function klasikan() { if (!lama) { lama = klasik(D ? D.orb : S.orb); lama.setLite && lama.setLite(S.lite); lama.setSejuk && lama.setSejuk(S.sejuk || null); } lama.recolor(); lama.set(S.st); }
function terapkan() { if (D && mode() === 'holo' && gelap() && !S.gagal) nyala(); else { padam(); klasikan(); } }
function ikon() { if (!D) return; var st = S.st === 'thinking' || S.st === 'speaking' ? 'stop' : 'mic'; if (D.ik !== st) { D.ik = st; D.mic.innerHTML = svg(st); } }

NK.makeOrb = function (canvas) {
  S.orb = canvas; try { D = bangun(canvas); } catch (e) { D = null; try { NK.log('warn', 'hologram', e && e.message); } catch (_) {} }
  if (!D) return klasik(canvas);
  try { [['500', 'f5'], ['600', 'f6']].forEach(function (f) { fetch(BASE + f[1] + '.woff2' + VER).then(function (r) { return r.ok ? r.arrayBuffer() : Promise.reject(); }).then(function (b) { return new FontFace('Saira', b, { weight: f[0] }).load(); }).then(function (x) { document.fonts.add(x); }).catch(function () {}); }); } catch (_) {}
  if (mode() === 'holo' && gelap()) root.dataset.reaktor = 'holo';                                                     // tata letaknya langsung benar sejak bingkai pertama
  setTimeout(function () {                                                                                             // sesudah aplikasi selesai menyiapkan tema, persona, dan widget
    S.siap = true; terapkan(); label(); setInterval(detik, 1000); setInterval(gelombang, 60);
    if (NK.i18n && NK.i18n.on) NK.i18n.on(function () { setTimeout(label, 80); });
    if (NK.voice && NK.voice.on) NK.voice.on('subtitle', function (e) { if (H && e && e.text && NK.voice.kind !== 'device') H.say(e.text, e.ms || 0); });       // versi mandiri: bibir memakai jam audionya langsung (NK.voice.kini)
    if (typeof ResizeObserver !== 'undefined') { var ro = new ResizeObserver(function () { if (!S.hidup) return; D.app.style.setProperty('--hcmp', Math.round(D.cmp.offsetHeight) + 'px'); ukur(); }); ro.observe(D.box); ro.observe(D.app); ro.observe(D.cmp); }
  }, 0);
  return {
    set: function (s) { var beda = S.st !== s; S.st = s; if (lama) lama.set(s); if (H) H.set(s); ikon(); if (beda) keadaan(s); },
    pulse: function (a) { a = a || .5; S.lvl = Math.max(S.lvl, Math.min(1, a * 3.2)); if (H) H.pulse(a); if (lama && !S.hidup) lama.pulse(a); },
    recolor: function () { if (!S.siap) return; if ((mode() === 'holo' && gelap() && !S.gagal) !== S.hidup) terapkan(); if (S.hidup && H) { var p = persona(); H.setPersona(p, WARNA[p][0], WARNA[p][1]); gambar(); } if (lama) lama.recolor(); },
    setDaya: function (d) { S.daya = d || null; dayakan(); },
    setSejuk: function (v) { S.sejuk = v || null; if (H) H.setSejuk(S.sejuk); if (lama && lama.setSejuk) lama.setSejuk(S.sejuk); },
    setLite: function (v) { S.lite = !!v; if (H) H.setLite(v); if (lama && lama.setLite) lama.setLite(v); },
    wake: function () { if (H) H.wake(); if (lama && lama.wake) lama.wake(); }, error: function () { if (H) H.error(); rasa('menyesal', 5); if (lama && lama.error) lama.error(); }, effort: function (l) { if (lama && lama.effort) lama.effort(l); },
    get state() { return S.st; }, get lite() { return S.lite; }, get kind() { return S.hidup ? (H ? H.kind : 'holo') : lama ? lama.kind : '2d'; }
  };
};
/* dipakai baris "Wajah asisten" di Pengaturan > Umum > Tampilan */
NK.holo = {
  get mode() { return mode(); }, get aktif() { return S.hidup; }, get mesin() { return H; },
  setMode: function (v) { if (NK.kv) NK.kv.set(KEY, v === 'klasik' ? 'klasik' : 'holo'); S.gagal = false; terapkan(); },
  /* emosi: rasa(id, detik) · dengar(teks pengguna) · ucap(kalimat yang diucapkan) · demo() */
  rasa: function (id, d) { return rasa(id, d); }, dengar: dengar, ucap: ucap, demo: demo, get emosi() { return R.id && !bebasRasa() ? R.id : 'tenang'; }, get gerak() { return gerak(); },
  setGerak: function (v) { if (NK.kv) NK.kv.set(KG, v); terapkanGerak(); if (EM && v === 'tenang') EM.pakai('tenang'); if (v !== 'tenang') rasa('ramah', 3.6, 1); },
  row: function (rerender) { var U = NK.ui, w = el('div'); w.style.display = 'contents'; w.append(NK.holo.barisWajah(rerender)); if (EM && mode() === 'holo') w.append(U.row(T('hGerak'), U.seg([['penuh', T('hPenuh')], ['wajah', T('hWajah')], ['tenang', T('hTenang')]], gerak(), function (v) { NK.holo.setGerak(v); rerender(); }, 'gerak'), T('hGerakH'))); return w; },
  barisWajah: function (rerender) { var U = NK.ui; return U.row(T('hReaktor'), U.seg([['holo', 'Hologram'], ['klasik', T('hKlasik')]], mode(), function (v) { NK.holo.setMode(v); rerender(); }, 'reaktor'), T(mode() === 'holo' && !gelap() ? 'hTerang' : 'hHint')); }
};
})(globalThis.NK = globalThis.NK || {});
