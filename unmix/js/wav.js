// WAV encode (16-bit PCM with TPDF dither, or 32-bit float) and a small decoder (PCM 16/24/32, float 32).

export function encodeWav(channels, sampleRate, { float = false } = {}) {
  const C = channels.length, N = channels[0].length
  const bps = float ? 4 : 2
  const dataLen = N * C * bps
  const buf = new ArrayBuffer(44 + dataLen), v = new DataView(buf)
  const str = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)) }
  str(0, 'RIFF'); v.setUint32(4, 36 + dataLen, true); str(8, 'WAVE')
  str(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, float ? 3 : 1, true); v.setUint16(22, C, true)
  v.setUint32(24, sampleRate, true); v.setUint32(28, sampleRate * C * bps, true); v.setUint16(32, C * bps, true); v.setUint16(34, bps * 8, true)
  str(36, 'data'); v.setUint32(40, dataLen, true)
  if (float) {
    const f = new Float32Array(buf, 44, N * C)
    for (let i = 0, j = 0; i < N; i++) for (let c = 0; c < C; c++) f[j++] = channels[c][i]
  } else {
    const s = new Int16Array(buf, 44, N * C)
    // small deterministic PRNG for triangular dither (±1 LSB)
    let seed = 22222
    const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296 }
    for (let i = 0, j = 0; i < N; i++) for (let c = 0; c < C; c++) {
      let x = channels[c][i] * 32767 + (rnd() - rnd())
      x = x > 32767 ? 32767 : x < -32768 ? -32768 : x
      s[j++] = Math.round(x)
    }
  }
  return new Uint8Array(buf)
}

export function decodeWav(bytes) {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const tag = o => String.fromCharCode(v.getUint8(o), v.getUint8(o + 1), v.getUint8(o + 2), v.getUint8(o + 3))
  if (tag(0) !== 'RIFF' || tag(8) !== 'WAVE') throw new Error('not a WAV file')
  let o = 12, fmt = null, data = null
  while (o + 8 <= v.byteLength) {
    const id = tag(o), len = v.getUint32(o + 4, true)
    if (id === 'fmt ') fmt = { format: v.getUint16(o + 8, true), C: v.getUint16(o + 10, true), rate: v.getUint32(o + 12, true), bits: v.getUint16(o + 22, true) }
    if (id === 'data') { data = { off: o + 8, len: Math.min(len, v.byteLength - o - 8) }; break }
    o += 8 + len + (len & 1)
  }
  if (!fmt || !data) throw new Error('WAV without fmt or data')
  let format = fmt.format
  if (format === 0xfffe) format = fmt.bits === 32 ? 3 : 1 // WAVE_FORMAT_EXTENSIBLE: guess from bits
  const bps = fmt.bits / 8, N = Math.floor(data.len / (bps * fmt.C))
  const ch = Array.from({ length: fmt.C }, () => new Float32Array(N))
  for (let i = 0; i < N; i++) for (let c = 0; c < fmt.C; c++) {
    const p = data.off + (i * fmt.C + c) * bps
    let x
    if (format === 3 && bps === 4) x = v.getFloat32(p, true)
    else if (bps === 2) x = v.getInt16(p, true) / 32768
    else if (bps === 3) { let u = v.getUint8(p) | (v.getUint8(p + 1) << 8) | (v.getUint8(p + 2) << 16); if (u & 0x800000) u -= 0x1000000; x = u / 8388608 }
    else if (bps === 4) x = v.getInt32(p, true) / 2147483648
    else if (bps === 1) x = (v.getUint8(p) - 128) / 128
    else throw new Error('unsupported WAV sample size')
    ch[c][i] = x
  }
  return { channels: ch, sampleRate: fmt.rate }
}
