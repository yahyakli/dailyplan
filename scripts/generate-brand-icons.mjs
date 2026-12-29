import { readFile, writeFile } from 'node:fs/promises'
import sharp from 'sharp'

// Keep the raster icons in sync with the SVG used by Next.js.
const svg = await readFile(new URL('../src/app/icon.svg', import.meta.url))
const render = size => sharp(svg).resize(size, size).png().toBuffer()
const sizes = [16, 32, 48]
const frames = await Promise.all(sizes.map(render))
const header = Buffer.alloc(6 + 16 * frames.length)
header.writeUInt16LE(1, 2)
header.writeUInt16LE(frames.length, 4)
let offset = header.length
frames.forEach((frame, i) => {
  const entry = 6 + i * 16
  header[entry] = sizes[i]
  header[entry + 1] = sizes[i]
  header.writeUInt16LE(1, entry + 4)
  header.writeUInt16LE(32, entry + 6)
  header.writeUInt32LE(frame.length, entry + 8)
  header.writeUInt32LE(offset, entry + 12)
  offset += frame.length
})
await writeFile(new URL('../src/app/favicon.ico', import.meta.url), Buffer.concat([header, ...frames]))
for (const size of [192, 512]) {
  await writeFile(new URL(`../public/dailyplan-${size}.png`, import.meta.url), await render(size))
}
await writeFile(new URL('../src/app/apple-icon.png', import.meta.url), await render(180))
