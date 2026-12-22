// ID NAVY — AudioWorklet mikrofon: berjalan di utas audio (tidak ikut macet saat halaman sibuk). Mengirim bingkai 20 ms (Float32) ke halaman, sudah diturunkan ke 16 kHz dengan penapis sinc berjendela.
// Dimuat dari berkas yang sama-asal (CSP script-src 'self'). Bila AudioWorklet tidak ada, 73-ears.js memakai ScriptProcessor sebagai cadangan.
class IdNavyMic extends AudioWorkletProcessor {
  constructor(o) {
    super(); const p = (o && o.processorOptions) || {}; this.to = p.to || 16000; this.from = sampleRate; this.ratio = this.from / this.to; this.frame = Math.round(this.to * 0.02);
    this.half = Math.max(6, Math.ceil(5 * Math.max(1, this.ratio))); this.fc = Math.min(1, 1 / this.ratio) * 0.94; this.tail = new Float32Array(0); this.pos = 0; this.out = new Float32Array(this.frame); this.n = 0; this.frames = 0; this.peak = 0; this.alive = true;
    this.port.onmessage = e => { if (e.data === 'stop') this.alive = false; };
  }
  process(inputs) {
    const ch = inputs[0] && inputs[0][0]; if (!this.alive) return false; if (!ch || !ch.length) { this.port.postMessage({ t: 'idle' }); return true; }
    const x = new Float32Array(this.tail.length + ch.length); x.set(this.tail); x.set(ch, this.tail.length); const h = this.half;
    for (;;) {
      const c = this.pos; if (c + h + 1 >= x.length) break; const i0 = Math.floor(c); let acc = 0, ws = 0;
      for (let k = i0 - h + 1; k <= i0 + h; k++) { if (k < 0) continue; const d = (k - c) * this.fc, s = d === 0 ? 1 : Math.sin(Math.PI * d) / (Math.PI * d), w = 0.5 + 0.5 * Math.cos(Math.PI * (k - c) / h); acc += x[k] * s * w; ws += s * w; }
      const v = ws ? acc / ws : 0; this.out[this.n++] = v; if (Math.abs(v) > this.peak) this.peak = Math.abs(v);
      if (this.n === this.frame) { this.port.postMessage({ t: 'f', d: this.out }, [this.out.buffer]); this.out = new Float32Array(this.frame); this.n = 0; this.frames++; }
      this.pos += this.ratio;
    }
    const keep = Math.max(0, Math.floor(this.pos) - h); this.tail = x.slice(keep); this.pos -= keep; return true;
  }
}
registerProcessor('idnavy-mic', IdNavyMic);
