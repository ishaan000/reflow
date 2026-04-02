import {
  prepareWithSegments,
  layoutWithLines,
  layoutNextLine,
  walkLineRanges,
  type PreparedTextWithSegments,
  type LayoutCursor,
} from '@chenglou/pretext'

// ============================================================
// PROSE
// ============================================================
const PROSE = `Who controls the past controls the future; who controls the present controls the past. Winston understood this not as slogan but as the architecture of his cage. Every day at the Ministry of Truth he rewrote newspaper articles, corrected forecasts that had already failed, and vaporized persons who had never existed — or who had existed too loudly. The memory hole consumed all evidence, its flame a quiet cremation of reality. Yet somewhere behind his eyes, fragments persisted: a green field, his mother's hand, a word in Oldspeak that Newspeak had no replacement for. These memories were contraband more dangerous than Goldstein's book, more subversive than any act of sabotage. The Thought Police did not need to catch you in the act — they needed only to detect the shadow of unorthodoxy in your expression, the micro-hesitation before a Two Minutes Hate. Crimestop was the protective stupidity that kept the mind from straying into forbidden territory, a reflex as automatic as blinking. But Winston could not stop thinking. He wrote in his diary with the furtiveness of a man defusing a bomb, each letter a declaration that objective truth existed and that two plus two made four. Julia understood resistance differently — not through ideology but through pleasure, through the stubborn insistence that the body belonged to itself. Together they rented a room above the antique shop, a pocket of the past that the Party had not yet flattened into uniformity. They knew it could not last. The Brotherhood might be real or it might be another invention of the Inner Party, a trap baited with hope. In Oceania, even rebellion had been designed by the architects of control.`

const WORDS = PROSE.split(/\s+/)

// ============================================================
// NAV
// ============================================================
type SceneId = 'liquid' | 'vortex' | 'ascii' | 'gravity' | 'wave'
let activeScene: SceneId = 'liquid'
let activeRaf: number | null = null

const nav = document.getElementById('nav')!
nav.addEventListener('click', (e) => {
  const btn = (e.target as HTMLElement).closest('button')
  if (!btn) return
  const scene = btn.dataset.scene as SceneId
  if (scene === activeScene) return
  switchScene(scene)
})

function switchScene(id: SceneId) {
  if (activeRaf !== null) { cancelAnimationFrame(activeRaf); activeRaf = null }
  document.querySelector('.scene.active')?.classList.remove('active')
  document.querySelector(`nav button.active`)?.classList.remove('active')
  document.getElementById(`scene-${id}`)!.classList.add('active')
  nav.querySelector(`[data-scene="${id}"]`)!.classList.add('active')
  activeScene = id
  scenes[id].start()
}

// ============================================================
// SCENE 1: LIQUID WRAP
// ============================================================
const liquidScene = (() => {
  const container = document.getElementById('liquid-container')!
  const cursorEl = document.getElementById('liquid-cursor')! as HTMLDivElement
  const attributionEl = document.getElementById('liquid-attribution')!
  const FONT = '18px "JetBrains Mono", monospace'
  const LINE_HEIGHT = 28
  const BLOB_RADIUS = 120
  const ATTRIBUTION = '— George Orwell'
  const GLITCH_CHARS = 'INGSOCBBWAR?!#%&*₩∞◉△▽⌐¬░▒▓'

  let mouseX = -500
  let mouseY = -500
  let blobX = -500
  let blobY = -500
  let lines: HTMLDivElement[] = []
  let prepared: PreparedTextWithSegments | null = null

  // Attribution glitch state
  const charStates: { target: string; current: string; glitched: boolean; timer: number }[] =
    ATTRIBUTION.split('').map(ch => ({ target: ch, current: ch, glitched: false, timer: 0 }))

  function updateAttribution() {
    const now = performance.now()
    for (const s of charStates) {
      if (!s.glitched && Math.random() < 0.002) {
        s.glitched = true
        s.timer = now + 600 + Math.random() * 800
        s.current = GLITCH_CHARS[Math.floor(Math.random() * GLITCH_CHARS.length)]!
      }
      if (s.glitched) {
        if (now > s.timer) {
          s.current = s.target
          s.glitched = false
        } else if (Math.random() < 0.08) {
          s.current = GLITCH_CHARS[Math.floor(Math.random() * GLITCH_CHARS.length)]!
        }
      }
    }
    attributionEl.innerHTML = charStates
      .map(s => {
        const color = s.glitched ? 'rgba(236,72,153,0.9)' : 'rgba(255,255,255,0.5)'
        return `<span style="color:${color}">${s.current === ' ' ? '&nbsp;' : s.current}</span>`
      })
      .join('')
  }

  function init() {
    prepared = prepareWithSegments(PROSE, FONT)
  }

  function onMouseMove(e: MouseEvent) {
    const rect = container.getBoundingClientRect()
    mouseX = e.clientX - rect.left
    mouseY = e.clientY - rect.top
    cursorEl.style.left = `${e.clientX}px`
    cursorEl.style.top = `${e.clientY}px`
    cursorEl.style.width = `${BLOB_RADIUS * 2}px`
    cursorEl.style.height = `${BLOB_RADIUS * 2}px`
  }

  function render() {
    if (!prepared) return
    updateAttribution()
    // smooth follow
    blobX += (mouseX - blobX) * 0.12
    blobY += (mouseY - blobY) * 0.12

    const pad = 40
    const containerW = container.clientWidth - pad * 2
    const containerH = container.clientHeight - pad * 2
    if (containerW <= 0) { activeRaf = requestAnimationFrame(render); return }

    // Layout line by line using layoutNextLine with variable widths
    const newLines: { text: string; x: number; y: number; width: number; hue: number }[] = []
    let cursor: LayoutCursor = { segmentIndex: 0, graphemeIndex: 0 }
    let lineTop = 0

    while (lineTop < containerH) {
      const bandTop = lineTop + pad
      const bandBottom = bandTop + LINE_HEIGHT

      // Compute how the blob intersects this line band
      const blobCenterY = blobY
      const blobTop = blobCenterY - BLOB_RADIUS
      const blobBottom = blobCenterY + BLOB_RADIUS

      let leftWidth = containerW
      let lineX = pad
      let gapStart = -1
      let gapEnd = -1

      if (bandBottom > blobTop && bandTop < blobBottom) {
        // Find horizontal intersection of circle with this band
        const closestY = Math.max(blobTop, Math.min(blobBottom, (bandTop + bandBottom) / 2))
        const dy = closestY - blobCenterY
        const halfChord = Math.sqrt(Math.max(0, BLOB_RADIUS * BLOB_RADIUS - dy * dy))
        gapStart = blobX - halfChord
        gapEnd = blobX + halfChord

        // Clamp to container
        gapStart = Math.max(pad, gapStart)
        gapEnd = Math.min(pad + containerW, gapEnd)

        if (gapEnd - gapStart > 20) {
          // Pick the wider side
          const leftSide = gapStart - pad
          const rightSide = (pad + containerW) - gapEnd

          if (leftSide >= rightSide && leftSide > 30) {
            leftWidth = leftSide
            lineX = pad
          } else if (rightSide > 30) {
            leftWidth = rightSide
            lineX = gapEnd
          } else {
            // Too narrow, skip line
            lineTop += LINE_HEIGHT
            continue
          }
        }
      }

      const line = layoutNextLine(prepared, cursor, leftWidth)
      if (!line) break

      // Distance from blob center for color
      const lineCenterY = bandTop + LINE_HEIGHT / 2
      const dist = Math.sqrt((lineX + leftWidth / 2 - blobX) ** 2 + (lineCenterY - blobY) ** 2)
      const hue = (dist * 0.5 + performance.now() * 0.02) % 360

      newLines.push({ text: line.text, x: lineX, y: lineTop + pad, width: leftWidth, hue })
      cursor = line.end
      lineTop += LINE_HEIGHT
    }

    // Sync DOM
    while (lines.length < newLines.length) {
      const div = document.createElement('div')
      div.className = 'liquid-line'
      container.appendChild(div)
      lines.push(div)
    }
    while (lines.length > newLines.length) {
      lines.pop()!.remove()
    }
    for (let i = 0; i < newLines.length; i++) {
      const l = newLines[i]!
      const el = lines[i]!
      el.textContent = l.text
      el.style.left = `${l.x}px`
      el.style.top = `${l.y}px`
      el.style.font = FONT
      el.style.lineHeight = `${LINE_HEIGHT}px`
      el.style.color = `hsl(${l.hue}, 70%, 78%)`
    }

    activeRaf = requestAnimationFrame(render)
  }

  function start() {
    if (!prepared) init()
    document.addEventListener('mousemove', onMouseMove)
    activeRaf = requestAnimationFrame(render)
  }

  return { start }
})()

// ============================================================
// SCENE 2: TEXT VORTEX (Canvas)
// ============================================================
const vortexScene = (() => {
  const canvas = document.getElementById('vortex-canvas') as HTMLCanvasElement
  const ctx = canvas.getContext('2d')!
  const FONT_SIZE = 16
  const FONT = `${FONT_SIZE}px "Inter", sans-serif`

  type VortexWord = {
    text: string
    width: number
    angle: number
    radius: number
    speed: number
    size: number
    hue: number
    opacity: number
  }

  let words: VortexWord[] = []
  let centerX = 0
  let centerY = 0
  let mouseX = 0
  let mouseY = 0
  let time = 0

  function init() {
    const shuffled = [...WORDS].sort(() => Math.random() - 0.5)
    words = shuffled.slice(0, 80).map((text, i) => {
      const font = `${FONT_SIZE + Math.random() * 18}px "Inter", sans-serif`
      const prepared = prepareWithSegments(text, font)
      let width = 0
      walkLineRanges(prepared, 10000, (line) => { width = line.width })
      return {
        text,
        width,
        angle: Math.random() * Math.PI * 2,
        radius: 60 + Math.random() * 300,
        speed: (0.2 + Math.random() * 0.8) * (Math.random() > 0.5 ? 1 : -1),
        size: FONT_SIZE + Math.random() * 18,
        hue: (i / 80) * 360,
        opacity: 0.3 + Math.random() * 0.7,
      }
    })
  }

  function onMouseMove(e: MouseEvent) {
    const rect = canvas.getBoundingClientRect()
    mouseX = e.clientX - rect.left
    mouseY = e.clientY - rect.top
  }

  function render() {
    const dpr = window.devicePixelRatio || 1
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    canvas.width = w * dpr
    canvas.height = h * dpr
    ctx.scale(dpr, dpr)

    centerX += (mouseX - centerX) * 0.03
    centerY += (mouseY - centerY) * 0.03
    if (centerX === 0 && centerY === 0) { centerX = w / 2; centerY = h / 2 }
    time += 0.016

    ctx.fillStyle = 'rgba(10, 10, 15, 0.15)'
    ctx.fillRect(0, 0, w, h)

    for (const word of words) {
      word.angle += word.speed * 0.008
      word.hue = (word.hue + 0.3) % 360

      // Breathing radius
      const breathe = Math.sin(time * 0.5 + word.angle) * 30
      const r = word.radius + breathe

      const x = centerX + Math.cos(word.angle) * r
      const y = centerY + Math.sin(word.angle) * r * 0.6

      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(word.angle + Math.PI / 2)
      ctx.font = `${word.size}px "Inter", sans-serif`
      ctx.fillStyle = `hsla(${word.hue}, 80%, 70%, ${word.opacity})`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(word.text, 0, 0)
      ctx.restore()
    }

    activeRaf = requestAnimationFrame(render)
  }

  function start() {
    if (words.length === 0) init()
    canvas.addEventListener('mousemove', onMouseMove)
    activeRaf = requestAnimationFrame(render)
  }

  return { start }
})()

// ============================================================
// SCENE 3: ASCII PARTICLES
// ============================================================
const asciiScene = (() => {
  const grid = document.getElementById('ascii-grid')!
  const COLS = 80
  const ROWS = 40
  const FONT_SIZE = 14
  const PROP_FAMILY = 'Georgia, "Palatino Linotype", serif'
  const CHARSET = ' .,:;!+-=*#@%&'
  const RAMP = ' .`-_:,;^=+/|)\\!?0oOQ#%@'

  type Particle = { x: number; y: number; vx: number; vy: number; life: number }

  let particles: Particle[] = []
  let field: Float32Array
  let rows: HTMLDivElement[] = []
  let mouseX = COLS / 2
  let mouseY = ROWS / 2
  let time = 0

  function init() {
    field = new Float32Array(COLS * ROWS)
    // Create initial particles
    for (let i = 0; i < 200; i++) {
      particles.push({
        x: Math.random() * COLS,
        y: Math.random() * ROWS,
        vx: (Math.random() - 0.5) * 2,
        vy: (Math.random() - 0.5) * 2,
        life: 0.5 + Math.random() * 0.5,
      })
    }

    // Build row elements
    grid.innerHTML = ''
    rows = []
    for (let r = 0; r < ROWS; r++) {
      const div = document.createElement('div')
      grid.appendChild(div)
      rows.push(div)
    }
  }

  function onMouseMove(e: MouseEvent) {
    const rect = grid.getBoundingClientRect()
    const charW = rect.width / COLS
    const charH = rect.height / ROWS
    mouseX = (e.clientX - rect.left) / charW
    mouseY = (e.clientY - rect.top) / charH
  }

  function render() {
    time += 0.016

    // Decay field
    for (let i = 0; i < field.length; i++) {
      field[i]! *= 0.88
    }

    // Spawn particles near attractors
    const a1x = COLS / 2 + Math.cos(time * 0.7) * COLS * 0.25
    const a1y = ROWS / 2 + Math.sin(time * 1.1) * ROWS * 0.3
    const a2x = mouseX
    const a2y = mouseY

    // Update particles
    for (const p of particles) {
      // Attract to moving attractors
      const d1x = a1x - p.x, d1y = a1y - p.y
      const d2x = a2x - p.x, d2y = a2y - p.y
      const dist1 = Math.sqrt(d1x * d1x + d1y * d1y) + 1
      const dist2 = Math.sqrt(d2x * d2x + d2y * d2y) + 1

      p.vx += (d1x / dist1) * 0.15 + (d2x / dist2) * 0.2
      p.vy += (d1y / dist1) * 0.15 + (d2y / dist2) * 0.2
      p.vx += (Math.random() - 0.5) * 0.3
      p.vy += (Math.random() - 0.5) * 0.3
      p.vx *= 0.96
      p.vy *= 0.96
      p.x += p.vx * 0.3
      p.y += p.vy * 0.3

      // Wrap
      if (p.x < 0) p.x += COLS
      if (p.x >= COLS) p.x -= COLS
      if (p.y < 0) p.y += ROWS
      if (p.y >= ROWS) p.y -= ROWS

      // Splat to field with gaussian-ish spread
      const gx = Math.floor(p.x)
      const gy = Math.floor(p.y)
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          const fx = gx + dx
          const fy = gy + dy
          if (fx < 0 || fx >= COLS || fy < 0 || fy >= ROWS) continue
          const dist = Math.sqrt(dx * dx + dy * dy)
          const intensity = Math.max(0, 1 - dist / 3) * p.life
          field[fy * COLS + fx] = Math.min(1, field[fy * COLS + fx]! + intensity * 0.4)
        }
      }
    }

    // Render to text
    for (let r = 0; r < ROWS; r++) {
      let rowText = ''
      for (let c = 0; c < COLS; c++) {
        const brightness = field[r * COLS + c]!
        const idx = Math.min(RAMP.length - 1, (brightness * RAMP.length) | 0)
        rowText += RAMP[idx]
      }
      rows[r]!.textContent = rowText
    }

    activeRaf = requestAnimationFrame(render)
  }

  function start() {
    if (rows.length === 0) init()
    document.addEventListener('mousemove', onMouseMove)
    activeRaf = requestAnimationFrame(render)
  }

  return { start }
})()

// ============================================================
// SCENE 4: GRAVITY WORDS
// ============================================================
const gravityScene = (() => {
  const canvas = document.getElementById('gravity-canvas') as HTMLCanvasElement
  const ctx = canvas.getContext('2d')!

  type FallingWord = {
    text: string
    x: number
    y: number
    vx: number
    vy: number
    width: number
    height: number
    rotation: number
    rotationSpeed: number
    hue: number
    fontSize: number
    settled: boolean
  }

  let fallingWords: FallingWord[] = []
  let lastSpawn = 0
  let ground = 0

  function spawnWord(x?: number, y?: number) {
    const text = WORDS[Math.floor(Math.random() * WORDS.length)]!
    const fontSize = 18 + Math.random() * 36
    const font = `${Math.random() > 0.5 ? '700' : '400'} ${fontSize}px "Inter", sans-serif`
    const prepared = prepareWithSegments(text, font)
    let width = 0
    walkLineRanges(prepared, 10000, (line) => { width = line.width })

    const w = canvas.clientWidth
    fallingWords.push({
      text,
      x: x ?? Math.random() * w,
      y: y ?? -50,
      vx: (Math.random() - 0.5) * 3,
      vy: Math.random() * 2,
      width,
      height: fontSize * 1.2,
      rotation: (Math.random() - 0.5) * 0.5,
      rotationSpeed: (Math.random() - 0.5) * 0.04,
      hue: Math.random() * 360,
      fontSize,
      settled: false,
    })
  }

  function onClick(e: MouseEvent) {
    const rect = canvas.getBoundingClientRect()
    for (let i = 0; i < 5; i++) {
      spawnWord(
        e.clientX - rect.left + (Math.random() - 0.5) * 100,
        e.clientY - rect.top
      )
    }
  }

  function render() {
    const dpr = window.devicePixelRatio || 1
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    canvas.width = w * dpr
    canvas.height = h * dpr
    ctx.scale(dpr, dpr)
    ground = h - 20

    const now = performance.now()
    if (now - lastSpawn > 400) {
      spawnWord()
      lastSpawn = now
    }

    ctx.fillStyle = '#0a0a0f'
    ctx.fillRect(0, 0, w, h)

    // Ground line
    ctx.strokeStyle = 'rgba(99, 102, 241, 0.3)'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(0, ground)
    ctx.lineTo(w, ground)
    ctx.stroke()

    for (const word of fallingWords) {
      if (!word.settled) {
        word.vy += 0.3 // gravity
        word.x += word.vx
        word.y += word.vy
        word.rotation += word.rotationSpeed

        // Ground collision
        if (word.y + word.height / 2 > ground) {
          word.y = ground - word.height / 2
          word.vy *= -0.4
          word.vx *= 0.8
          word.rotationSpeed *= 0.9
          if (Math.abs(word.vy) < 1) {
            word.settled = true
            word.rotation *= 0.5
          }
        }

        // Wall bounce
        if (word.x < 0 || word.x > w) word.vx *= -0.8
      }

      ctx.save()
      ctx.translate(word.x, word.y)
      ctx.rotate(word.rotation)
      ctx.font = `${word.fontSize}px "Inter", sans-serif`
      ctx.fillStyle = `hsla(${word.hue}, 75%, 65%, ${word.settled ? 0.6 : 0.9})`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(word.text, 0, 0)
      ctx.restore()
    }

    // Cull old settled words
    if (fallingWords.length > 150) {
      fallingWords = fallingWords.slice(-100)
    }

    activeRaf = requestAnimationFrame(render)
  }

  function start() {
    canvas.addEventListener('click', onClick)
    activeRaf = requestAnimationFrame(render)
  }

  return { start }
})()

// ============================================================
// SCENE 5: WAVE REFLOW
// ============================================================
const waveScene = (() => {
  const container = document.getElementById('wave-container')!
  const FONT_SIZE = 20
  const FONT = `${FONT_SIZE}px "Playfair Display", serif`
  const LINE_HEIGHT = 30
  const PADDING = 60

  let prepared: PreparedTextWithSegments | null = null
  let lineEls: HTMLDivElement[] = []
  let time = 0

  function init() {
    prepared = prepareWithSegments(PROSE + ' ' + PROSE, FONT)
  }

  function render() {
    if (!prepared) return
    time += 0.025

    const w = container.clientWidth
    const h = container.clientHeight
    const maxWidth = w - PADDING * 2
    if (maxWidth <= 0) { activeRaf = requestAnimationFrame(render); return }

    // Layout with wave-deformed widths per line
    const newLines: { text: string; x: number; y: number; hue: number }[] = []
    let cursor: LayoutCursor = { segmentIndex: 0, graphemeIndex: 0 }
    let lineTop = PADDING
    let lineIndex = 0

    while (lineTop + LINE_HEIGHT < h - 70) {
      // Sine wave determines line width and offset
      const wavePhase = time + lineIndex * 0.15
      const waveFactor = Math.sin(wavePhase) * 0.35 + 0.65 // 0.3 to 1.0
      const lineWidth = maxWidth * waveFactor
      const offsetX = (maxWidth - lineWidth) / 2 + PADDING

      // Secondary wave for color
      const hue = (Math.sin(wavePhase * 0.7) * 0.5 + 0.5) * 280 + 200

      const line = layoutNextLine(prepared, cursor, lineWidth)
      if (!line) break

      newLines.push({
        text: line.text,
        x: offsetX,
        y: lineTop,
        hue,
      })

      cursor = line.end
      lineTop += LINE_HEIGHT
      lineIndex++
    }

    // Sync DOM
    while (lineEls.length < newLines.length) {
      const div = document.createElement('div')
      div.className = 'wave-line'
      container.appendChild(div)
      lineEls.push(div)
    }
    while (lineEls.length > newLines.length) {
      lineEls.pop()!.remove()
    }
    for (let i = 0; i < newLines.length; i++) {
      const l = newLines[i]!
      const el = lineEls[i]!
      el.textContent = l.text
      el.style.left = `${l.x}px`
      el.style.top = `${l.y}px`
      el.style.font = FONT
      el.style.lineHeight = `${LINE_HEIGHT}px`
      el.style.color = `hsl(${l.hue}, 60%, 75%)`
    }

    activeRaf = requestAnimationFrame(render)
  }

  function start() {
    if (!prepared) init()
    activeRaf = requestAnimationFrame(render)
  }

  return { start }
})()

// ============================================================
// SCENE MAP & BOOT
// ============================================================
const scenes: Record<SceneId, { start: () => void }> = {
  liquid: liquidScene,
  vortex: vortexScene,
  ascii: asciiScene,
  gravity: gravityScene,
  wave: waveScene,
}

// Wait for fonts then start
document.fonts.ready.then(() => {
  scenes[activeScene].start()
})
