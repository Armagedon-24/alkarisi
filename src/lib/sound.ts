'use client'

/**
 * WebAudio ile sentezlenen korku efektleri + global mute (localStorage).
 * İstisna: cadı kahkahası gerçek bir kayıttan çalar (/sounds/witch-laugh.mp3);
 * crack, chime, fail, whoosh, scream ve drone sentezdir.
 */

let ctx: AudioContext | null = null
let master: GainNode | null = null
let muted = false
const listeners = new Set<(m: boolean) => void>()

if (typeof window !== 'undefined') {
  muted = window.localStorage.getItem('kb_muted') === '1'
}

function ensureCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AC) return null
    ctx = new AC()
    master = ctx.createGain()
    master.gain.value = muted ? 0 : 0.9
    master.connect(ctx.destination)
  }
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

export function isMuted() {
  return muted
}

export function setMuted(m: boolean) {
  muted = m
  if (typeof window !== 'undefined') {
    window.localStorage.setItem('kb_muted', m ? '1' : '0')
  }
  if (master && ctx) {
    master.gain.setTargetAtTime(m ? 0 : 0.9, ctx.currentTime, 0.05)
  }
  listeners.forEach((l) => l(m))
}

export function onMuteChange(cb: (m: boolean) => void) {
  listeners.add(cb)
  return () => listeners.delete(cb)
}

/** Sessiz moddayken bile context'in hazır olması için ilk etkileşimde çağrılır */
export function primeAudio() {
  ensureCtx()
}

function noiseBuffer(c: AudioContext, seconds: number) {
  const buf = c.createBuffer(1, c.sampleRate * seconds, c.sampleRate)
  const data = buf.getChannelData(0)
  let last = 0
  for (let i = 0; i < data.length; i++) {
    const white = Math.random() * 2 - 1
    last = (last + 0.02 * white) / 1.02 // brown noise
    data[i] = last * 3.5
  }
  return buf
}

/* -------------------- CADI KAHKAHASI — GERÇEK SES KAYDI -------------------- */

const CACKLE_URL = '/sounds/witch-laugh.mp3'
let cackleBuf: AudioBuffer | null = null
let cackleFetch: Promise<AudioBuffer | null> | null = null
let echoIR: AudioBuffer | null = null

/** Sentetik salon yankısı — üstel sönümlü stereo gürültü dürtüsü; konak koridorunda
 * yankılanan hissi verir. Bir kez üretilip önbelleğe alınır. */
function echoImpulse(c: AudioContext): AudioBuffer {
  if (echoIR) return echoIR
  const sec = 1.9
  const len = Math.floor(c.sampleRate * sec)
  echoIR = c.createBuffer(2, len, c.sampleRate)
  for (let ch = 0; ch < 2; ch++) {
    const d = echoIR.getChannelData(ch)
    const fade = Math.floor(c.sampleRate * 0.012) // 12ms yumuşak giriş
    for (let i = 0; i < len; i++) {
      const t = i / len
      const attack = i < fade ? i / fade : 1
      d[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, 2.7) * attack
    }
  }
  return echoIR
}

function loadCackle(c: AudioContext): Promise<AudioBuffer | null> {
  if (!cackleFetch) {
    cackleFetch = fetch(CACKLE_URL)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
      .then((ab) => c.decodeAudioData(ab))
      .then((buf) => {
        cackleBuf = buf
        return buf
      })
      .catch(() => {
        cackleFetch = null // indirme/çözme başarısızsa sonraki uçuşta yeniden dene
        return null
      })
  }
  return cackleFetch
}

/** Kahkaha kaydını uçuş öncesinde arka planda indirip çözer — ilk çalmada gecikme olmasın */
export function preloadCackle() {
  const c = ensureCtx()
  if (c) void loadCackle(c)
}

/** Cadı kahkahası — "evil witch laugh" kaydı (3 sn); kısık seviyede, boş konak
 * koridorunda yankılanarak çalar. Mute'a saygılı: master gain üzerinden gider. */
export function playCackle() {
  const c = ensureCtx()
  const m = master
  if (!c || !m) return

  const start = (buf: AudioBuffer) => {
    const src = c.createBufferSource()
    src.buffer = buf
    // kısık seviye — kahkaha ziyaretçiyi ürkütmesin, fısıltı gibi duyulsun
    const g = c.createGain()
    g.gain.value = 0.48
    src.connect(g)

    // kuru yol — varlığın kendisi
    const dry = c.createGain()
    dry.gain.value = 0.72
    g.connect(dry).connect(m)

    // ekolu yol — koridor yankısı
    const conv = c.createConvolver()
    conv.buffer = echoImpulse(c)
    const wet = c.createGain()
    wet.gain.value = 0.5
    g.connect(conv).connect(wet).connect(m)

    src.start()
  }

  if (cackleBuf) {
    start(cackleBuf)
    return
  }
  void loadCackle(c).then((buf) => {
    if (buf) start(buf) // ilk uçuşta indirme henüz bitmediyse hazır olunca çal
  })
}

/** Cam çatlama — kısa patlama + cam tıngırtıları + dip vuruş */
export function playCrack() {
  const c = ensureCtx()
  if (!c || !master) return
  const t0 = c.currentTime

  // patlama
  const burst = c.createBufferSource()
  burst.buffer = noiseBuffer(c, 0.25)
  const hp = c.createBiquadFilter()
  hp.type = 'highpass'
  hp.frequency.value = 900
  const bg = c.createGain()
  bg.gain.setValueAtTime(0.9, t0)
  bg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.22)
  burst.connect(hp).connect(bg).connect(master)
  burst.start(t0)

  // cam tıngırtısı
  const pings = 5 + Math.floor(Math.random() * 3)
  for (let i = 0; i < pings; i++) {
    const osc = c.createOscillator()
    osc.type = 'sine'
    const f = 1800 + Math.random() * 4200
    osc.frequency.setValueAtTime(f, t0)
    osc.frequency.exponentialRampToValueAtTime(f * 0.85, t0 + 0.3)
    const g = c.createGain()
    const st = t0 + Math.random() * 0.18
    g.gain.setValueAtTime(0.0001, st)
    g.gain.exponentialRampToValueAtTime(0.09, st + 0.012)
    g.gain.exponentialRampToValueAtTime(0.0001, st + 0.3)
    osc.connect(g).connect(master)
    osc.start(st)
    osc.stop(st + 0.32)
  }

  // dip vuruş
  const thump = c.createOscillator()
  thump.type = 'sine'
  thump.frequency.setValueAtTime(120, t0)
  thump.frequency.exponentialRampToValueAtTime(38, t0 + 0.3)
  const tg = c.createGain()
  tg.gain.setValueAtTime(0.5, t0)
  tg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.34)
  thump.connect(tg).connect(master)
  thump.start(t0)
  thump.stop(t0 + 0.36)
}

/** Başarı çınlaması */
export function playChime() {
  const c = ensureCtx()
  if (!c || !master) return
  const t0 = c.currentTime
  const notes = [440, 554.4, 659.3]
  notes.forEach((f, i) => {
    const osc = c.createOscillator()
    osc.type = 'triangle'
    osc.frequency.value = f
    const g = c.createGain()
    const st = t0 + i * 0.09
    g.gain.setValueAtTime(0.0001, st)
    g.gain.exponentialRampToValueAtTime(0.16, st + 0.02)
    g.gain.exponentialRampToValueAtTime(0.0001, st + 0.5)
    osc.connect(g).connect(master!)
    osc.start(st)
    osc.stop(st + 0.55)
  })
}

/** Hata sesi — düşük uğultu */
export function playFail() {
  const c = ensureCtx()
  if (!c || !master) return
  const t0 = c.currentTime
  const osc = c.createOscillator()
  osc.type = 'sawtooth'
  osc.frequency.setValueAtTime(170, t0)
  osc.frequency.exponentialRampToValueAtTime(82, t0 + 0.32)
  const lp = c.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.value = 700
  const g = c.createGain()
  g.gain.setValueAtTime(0.22, t0)
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.35)
  osc.connect(lp).connect(g).connect(master)
  osc.start(t0)
  osc.stop(t0 + 0.37)
}

/** Rüzgar / geçiş sesi */
export function playWhoosh() {
  const c = ensureCtx()
  if (!c || !master) return
  const t0 = c.currentTime
  const src = c.createBufferSource()
  src.buffer = noiseBuffer(c, 0.7)
  const bp = c.createBiquadFilter()
  bp.type = 'bandpass'
  bp.Q.value = 1.4
  bp.frequency.setValueAtTime(280, t0)
  bp.frequency.exponentialRampToValueAtTime(1400, t0 + 0.28)
  bp.frequency.exponentialRampToValueAtTime(240, t0 + 0.62)
  const g = c.createGain()
  g.gain.setValueAtTime(0.0001, t0)
  g.gain.exponentialRampToValueAtTime(0.3, t0 + 0.12)
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.65)
  src.connect(bp).connect(g).connect(master)
  src.start(t0)
  src.stop(t0 + 0.7)
}

/** Mistik parıltı — tılsım / fal reveal */
export function playMystic() {
  const c = ensureCtx()
  if (!c || !master) return
  const t0 = c.currentTime
  const notes = [523.25, 622.25, 784, 932.3]
  notes.forEach((f, i) => {
    const osc = c.createOscillator()
    osc.type = 'sine'
    osc.frequency.value = f
    const g = c.createGain()
    const st = t0 + i * 0.14
    g.gain.setValueAtTime(0.0001, st)
    g.gain.exponentialRampToValueAtTime(0.11, st + 0.04)
    g.gain.exponentialRampToValueAtTime(0.0001, st + 0.9)
    osc.connect(g).connect(master!)
    osc.start(st)
    osc.stop(st + 1)
  })
}

/** Jumpscare çığlığı — yayındaki sitedeki sentezin birebir kopyası.
 * 3 distorsiyonlu osilatör + bant geçişli nefes gürültüsü + göğüs dip vuruşu. */
export function playScream() {
  const c = ensureCtx()
  if (!c || !master) return
  const t0 = c.currentTime

  // ana zincir: çıkış zarfı (0 → 0.5 hızlı yükseliş → 0.95s'de söner)
  const out = c.createGain()
  out.gain.setValueAtTime(0, t0)
  out.gain.linearRampToValueAtTime(0.5, t0 + 0.025)
  out.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.95)
  out.connect(master)

  // tanh distortion — bağırışın boğuk, rahatsız edici tınısı
  const shaper = c.createWaveShaper()
  const curve = new Float32Array(256)
  for (let i = 0; i < 256; i++) {
    const x = (i / 255) * 2 - 1
    curve[i] = Math.tanh(3.2 * x)
  }
  shaper.curve = curve
  shaper.connect(out)

  // üç osilatör — çığlık çekirdeği (hızla düşen perde + detune kalabalığı)
  const oscs: [OscillatorType, number, number, number][] = [
    ['sawtooth', 1650, 210, -18],
    ['square', 2230, 290, 14],
    ['sawtooth', 820, 130, 6],
  ]
  for (const [type, f0, f1, detune] of oscs) {
    const osc = c.createOscillator()
    osc.type = type
    osc.detune.value = detune
    osc.frequency.setValueAtTime(f0, t0)
    osc.frequency.exponentialRampToValueAtTime(f1, t0 + 0.85)
    const g = c.createGain()
    g.gain.value = 0.5
    osc.connect(g).connect(shaper)
    osc.start(t0)
    osc.stop(t0 + 1)
  }

  // bant geçişli beyaz gürültü — nefes / hırıltı süpürmesi
  const nlen = Math.floor(0.9 * c.sampleRate)
  const nbuf = c.createBuffer(1, nlen, c.sampleRate)
  const nd = nbuf.getChannelData(0)
  for (let i = 0; i < nlen; i++) nd[i] = Math.random() * 2 - 1
  const noise = c.createBufferSource()
  noise.buffer = nbuf
  const bp = c.createBiquadFilter()
  bp.type = 'bandpass'
  bp.Q.value = 1.4
  bp.frequency.setValueAtTime(3400, t0)
  bp.frequency.exponentialRampToValueAtTime(380, t0 + 0.8)
  const ng = c.createGain()
  ng.gain.value = 0.55
  noise.connect(bp).connect(ng).connect(shaper)
  noise.start(t0)
  noise.stop(t0 + 0.95)

  // dip vuruş — göğüste hissedilen sub
  const sub = c.createOscillator()
  sub.type = 'sine'
  sub.frequency.setValueAtTime(72, t0)
  sub.frequency.exponentialRampToValueAtTime(28, t0 + 0.5)
  const sg = c.createGain()
  sg.gain.setValueAtTime(0.9, t0)
  sg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.6)
  sub.connect(sg).connect(master)
  sub.start(t0)
  sub.stop(t0 + 0.65)
}

/** Kalp atışı — lanetli davetiye karanlığında göğüste çift vuruş (lub-dub).
 * Bileşen kendi ritmiyle tekrar çağırır; tek çağrı tek çift vuruştur. */
export function playHeartbeat() {
  const c = ensureCtx()
  if (!c || !master) return
  const t0 = c.currentTime
  // lub — dolu vuruş
  for (const [at, f0, amp] of [
    [0, 62, 0.5],
    [0.28, 52, 0.36], // dub — geri vuruş daha kısık
  ] as const) {
    const osc = c.createOscillator()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(f0, t0 + at)
    osc.frequency.exponentialRampToValueAtTime(f0 * 0.55, t0 + at + 0.22)
    const g = c.createGain()
    g.gain.setValueAtTime(0.0001, t0 + at)
    g.gain.exponentialRampToValueAtTime(amp, t0 + at + 0.025)
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + 0.26)
    osc.connect(g).connect(master)
    osc.start(t0 + at)
    osc.stop(t0 + at + 0.3)
  }
}

/** Ouija harf tıkı — planşet bir harfe varınca duyulan hafif ahşap dokunuş + mistik titreşim */
export function playOuijaTick() {
  const c = ensureCtx()
  if (!c || !master) return
  const t0 = c.currentTime
  // ahşap dokunuş — kısa alçalan tık
  const osc = c.createOscillator()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(720, t0)
  osc.frequency.exponentialRampToValueAtTime(430, t0 + 0.09)
  const g = c.createGain()
  g.gain.setValueAtTime(0.0001, t0)
  g.gain.exponentialRampToValueAtTime(0.12, t0 + 0.008)
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.14)
  osc.connect(g).connect(master)
  osc.start(t0)
  osc.stop(t0 + 0.16)
  // mistik saçılma — çok kısık yüksek tizler
  for (let i = 0; i < 2; i++) {
    const o = c.createOscillator()
    o.type = 'triangle'
    o.frequency.value = 2400 + Math.random() * 1400
    const og = c.createGain()
    const st = t0 + 0.01 + i * 0.03
    og.gain.setValueAtTime(0.0001, st)
    og.gain.exponentialRampToValueAtTime(0.028, st + 0.01)
    og.gain.exponentialRampToValueAtTime(0.0001, st + 0.22)
    o.connect(og).connect(master)
    o.start(st)
    o.stop(st + 0.25)
  }
}

/** 03:33 sting'i — dissonant pes kord yükselişi; gölge geçerken zemin titrer */
export function playSting() {
  const c = ensureCtx()
  if (!c || !master) return
  const t0 = c.currentTime
  const lp = c.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.value = 260
  const out = c.createGain()
  out.gain.setValueAtTime(0.0001, t0)
  out.gain.linearRampToValueAtTime(0.16, t0 + 1.1)
  out.gain.exponentialRampToValueAtTime(0.0001, t0 + 3.2)
  lp.connect(out).connect(master)
  // vuruşlu çift pes osilatör + triton — huzursuzluk
  for (const [type, f, d] of [
    ['sine', 55, 0],
    ['sine', 55.6, 0],
    ['triangle', 78, 4], // fa — triton gerilimi
  ] as const) {
    const o = c.createOscillator()
    o.type = type as OscillatorType
    o.frequency.value = f
    o.detune.value = d
    const og = c.createGain()
    og.gain.value = 0.5
    o.connect(og).connect(lp)
    o.start(t0)
    o.stop(t0 + 3.4)
  }
}

/* -------------------- KARANLIK ATMOSFER — SÜREKLİ DRONE -------------------- */

let droneNodes: { stops: AudioScheduledSourceNode[]; gain: GainNode } | null = null
let droneOn = false

export function isDroneOn() {
  return droneOn
}

/** Karanlık ambiyans drone'unu açar/kapatır. Yeni durumu döndürür. */
export function toggleDrone(): boolean {
  const c = ensureCtx()
  if (!c || !master) return false

  if (droneOn && droneNodes) {
    const { stops, gain } = droneNodes
    gain.gain.setTargetAtTime(0.0001, c.currentTime, 0.35)
    setTimeout(() => {
      stops.forEach((s) => {
        try {
          s.stop()
        } catch {
          /* zaten durmuş */
        }
      })
    }, 1500)
    droneNodes = null
    droneOn = false
    return false
  }

  const g = c.createGain()
  g.gain.setValueAtTime(0.0001, c.currentTime)
  g.gain.setTargetAtTime(0.05, c.currentTime, 0.9) // yumuşak giriş

  const lp = c.createBiquadFilter()
  lp.type = 'lowpass'
  lp.frequency.value = 240
  lp.Q.value = 0.7
  lp.connect(g)
  g.connect(master)

  const stops: AudioScheduledSourceNode[] = []

  // yavaş "nefes" LFO'su — filtre frekansını süpürür
  const lfo = c.createOscillator()
  lfo.frequency.value = 0.07
  const lfoGain = c.createGain()
  lfoGain.gain.value = 90
  lfo.connect(lfoGain)
  lfoGain.connect(lp.frequency)
  lfo.start()
  stops.push(lfo)

  // çifte düşük osilatör — vuruş (beating) hissi
  for (const [type, freq] of [
    ['sine', 55],
    ['sine', 55.7],
    ['triangle', 82.4],
  ] as const) {
    const o = c.createOscillator()
    o.type = type
    o.frequency.value = freq
    const og = c.createGain()
    og.gain.value = 0.5
    o.connect(og)
    og.connect(lp)
    o.start()
    stops.push(o)
  }

  // dolaşan rüzgâr gürültüsü
  const noise = c.createBufferSource()
  noise.buffer = noiseBuffer(c, 4)
  noise.loop = true
  const nlp = createFilterSafely(c)
  const ng = c.createGain()
  ng.gain.value = 0.22
  noise.connect(nlp)
  nlp.connect(ng)
  ng.connect(g)
  noise.start()
  stops.push(noise)

  droneNodes = { stops, gain: g }
  droneOn = true
  return true
}

function createFilterSafely(c: AudioContext) {
  const nlp = c.createBiquadFilter()
  nlp.type = 'lowpass'
  nlp.frequency.value = 320
  return nlp
}
