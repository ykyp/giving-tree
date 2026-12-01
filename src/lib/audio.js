// Small Web Audio bell synth: a music-box bed plus chimes for each beat. Starts on the first tap.
//
// Phones only let a page make sound from inside a real tap, and they are strict about which events count: a finger
// going DOWN (pointerdown, touchstart) does not on iPhones, and a tap on the 3D canvas never reached this file at all.
// So every finished tap, anywhere on the page, wakes the sound: it creates the audio the first time, and resumes it
// whenever the phone has paused it (first load, coming back from another app, a call, the screen locking).
let ac = null, bed = null, enabled = true, armed = false
const running = () => ac && ac.state === 'running'
/** iPhones mute a page's generated sound when the ring switch is on silent unless the page says it is playing media. */
function asMedia() { try { if (navigator.audioSession) navigator.audioSession.type = 'playback' } catch (e) {} }
function wake() {
  if (!enabled) return
  if (!ac) { try { asMedia(); ac = new (window.AudioContext || window.webkitAudioContext)(); startBed() } catch (e) { ac = null; return } }
  if (!running()) { try { ac.resume?.()?.catch?.(() => {}) } catch (e) {} }
}
function arm() {
  if (armed || typeof window === 'undefined') return; armed = true
  for (const ev of ['pointerup', 'touchend', 'click', 'keydown']) window.addEventListener(ev, wake, { capture: true, passive: true })
  document.addEventListener('visibilitychange', () => { if (!document.hidden && ac) wake() })
}
arm()
export function setSound(on) { enabled = on; if (on) wake(); else { try { ac?.suspend?.() } catch (e) {} } }
export function ensure() { wake() }
function bell(f, t, g = .1, dur = 1.6) {
  const o = ac.createOscillator(), o2 = ac.createOscillator(), G = ac.createGain(), G2 = ac.createGain()
  o.type = o2.type = 'sine'; o.frequency.value = f; o2.frequency.value = f * 2.76; G2.gain.value = .16
  o2.connect(G2).connect(G); o.connect(G).connect(ac.destination)
  G.gain.setValueAtTime(0, t); G.gain.linearRampToValueAtTime(g, t + .008); G.gain.exponentialRampToValueAtTime(.0001, t + dur)
  o.start(t); o2.start(t); o.stop(t + dur); o2.stop(t + dur)
}
export function chime(fs, gap = .11, g = .1) { if (!enabled || !ac) return; const t = ac.currentTime; fs.forEach((f, i) => bell(f, t + i * gap, g)) }
export function whoosh() { if (!enabled || !ac) return; const n = ac.sampleRate * 1.2, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0)
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / n) * .25
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 600; s.buffer = b; s.connect(f).connect(ac.destination); s.start() }
function startBed() { clearInterval(bed); const sc = [523.25, 587.33, 659.25, 783.99, 880, 1046.5]; let i = 2
  bed = setInterval(() => { if (!enabled || !running() || document.hidden) return; // not while paused: the notes would pile up and all sound at once on waking
    i = Math.max(0, Math.min(sc.length - 1, i + [-1, 1, 1, -2, 2, 0][Math.floor(Math.random() * 6)])); bell(sc[i], ac.currentTime, .022, 2.2); if (Math.random() < .3) bell(sc[i] / 2, ac.currentTime + .01, .016, 2.4) }, 560) }
/** Church bells on Christmas morning: a descending peal, rung twice. */
export function bells() { if (!enabled || !ac) return; const peal = [659.25, 587.33, 523.25, 493.88, 440, 392], t = ac.currentTime
  for (let r = 0; r < 2; r++) peal.forEach((f, i) => { bell(f, t + r * 2.6 + i * .4, .11, 3.2); bell(f / 2, t + r * 2.6 + i * .4, .05, 3.6) }) }
/** A soft footstep in snow: a short burst of filtered noise. */
let lastCrunch = 0
export function crunch() { if (!enabled || !ac) return; const t = ac.currentTime; if (t - lastCrunch < .18) return; lastCrunch = t
  const n = Math.floor(ac.sampleRate * .09), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0)
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2) * (Math.random() < .3 ? 1 : .4)
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); f.type = 'highpass'; f.frequency.value = 900 + Math.random() * 600; g.gain.value = .12
  s.buffer = b; s.connect(f).connect(g).connect(ac.destination); s.start() }
