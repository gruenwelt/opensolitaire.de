// The same short, synthesized effects as Feedback.swift. No audio downloads.
const tones = {
  card:[[420,.075,.32,44]],
  draw:[[300,.085,.28,38]],
  foundation:[[660,.13,.28,30]],
  win:[[523.25,.14,.24,8],[659.25,.14,.24,8],[783.99,.14,.25,8],[1046.50,.55,.26,3.2]]
}
const buffers = new Map(), playing = new Map()
let audio

function synthesize(notes) {
  const rate = 44100
  const length = notes.reduce((n,[,duration])=>n+Math.floor(rate*duration),0)
  const buffer = audio.createBuffer(1,length,rate)
  const samples = buffer.getChannelData(0)
  let offset = 0
  for (const [frequency,duration,gain,decay] of notes) {
    for (let i=0; i<Math.floor(duration*rate); i++) {
      const t = i/rate, phase = 2*Math.PI*frequency*t
      const envelope = Math.min(1,t/.004) * Math.exp(-t*decay)
      const wave = Math.sin(phase) + .3*Math.sin(2*phase)*Math.exp(-1.5*t*decay)
      samples[offset++] = wave*envelope*gain
    }
  }
  return buffer
}

export function silence() {
  for (const source of playing.values()) source.stop()
  playing.clear()
}

export function playEffect(name) {
  if (document.hidden || !window.AudioContext) return
  try {
    // The first successful move is a user gesture, including on mobile Safari.
    audio ??= new AudioContext()
    if (audio.state !== 'running') audio.resume().catch(silence)
    if (!buffers.has(name)) buffers.set(name,synthesize(tones[name]))
    playing.get(name)?.stop()
    const source = audio.createBufferSource()
    source.buffer = buffers.get(name)
    source.connect(audio.destination)
    source.onended = () => {
      source.disconnect()
      if (playing.get(name) === source) playing.delete(name)
    }
    source.start()
    playing.set(name,source)
  } catch {
    // Audio may be unavailable or blocked. A legal move must still finish.
  }
}
