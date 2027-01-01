// 🔧 v289.144: گرهٔ AudioWorklet برای برداشت بلوک‌های صدای خام از ترک زندهٔ ضبط
// بدون افت فریم روی رشتهٔ اصلی. بلوک‌های ۲۰۴۸ نمونه‌ای (حدود ۴۳ms در ۴۸kHz)
// را به رشتهٔ اصلی می‌فرستد تا به ۱۶kHz تک‌کاناله تبدیل و به Worker محلی Whisper داده شود.
class YadavarSttTap extends AudioWorkletProcessor {
  constructor() {
    super();
    this._buf = new Float32Array(2048);
    this._n = 0;
  }
  process(inputs) {
    const ch = inputs[0] && inputs[0][0];
    if (!ch || !ch.length) return true;
    let i = 0;
    while (i < ch.length) {
      const room = this._buf.length - this._n;
      const take = Math.min(room, ch.length - i);
      this._buf.set(ch.subarray(i, i + take), this._n);
      this._n += take;
      i += take;
      if (this._n >= this._buf.length) {
        const out = this._buf;
        this.port.postMessage(out, [out.buffer]);
        this._buf = new Float32Array(2048);
        this._n = 0;
      }
    }
    return true;
  }
}
registerProcessor('yadavar-stt-tap', YadavarSttTap);
