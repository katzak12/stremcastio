// Regenerates the app icons in app/assets from the SVG design (run from app/: node ../scripts/make-icons.cjs assets).
// Uses the Playwright that is installed globally in the dev container.
const { chromium } = require('playwright')
const fs = require('fs')
const OUT = process.argv[2]
const content = (line, play, scale) => `
<g transform="translate(100 100) scale(${scale}) translate(-100 -100)">
<g fill="none" stroke="${line}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round">
<path d="M68 66 A48 48 0 0 0 68 134"/><path d="M132 66 A48 48 0 0 1 132 134"/>
<path d="M86 44 L100 56 L114 44"/><path d="M86 156 L100 144 L114 156"/></g>
<path d="M88 78 L88 122 L124 100 Z" fill="${play}" stroke="${play}" stroke-width="8" stroke-linejoin="round"/></g>`
const bg = `<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8B6CFF"/><stop offset="1" stop-color="#4C2BD9"/></linearGradient></defs><rect width="200" height="200" fill="url(#g)"/>`
const svg = (inner, size) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 200 200">${inner}</svg>`
const files = {
  'icon.png': [svg(bg + content('#D9CCFF', '#FFFFFF', 1), 1024), 1024, false],
  'android-icon-background.png': [svg(bg, 1024), 1024, false],
  'android-icon-foreground.png': [svg(content('#D9CCFF', '#FFFFFF', 0.8), 1024), 1024, true],
  'android-icon-monochrome.png': [svg(content('#FFFFFF', '#FFFFFF', 0.8), 1024), 1024, true],
  'splash-icon.png': [svg(`<g transform="translate(100 100) scale(0.62) translate(-100 -100)">${bg.replace('<rect width="200" height="200"','<rect width="200" height="200" rx="46"')}${content('#D9CCFF', '#FFFFFF', 1)}</g>`, 1024), 1024, true],
  'favicon.png': [svg(bg + content('#D9CCFF', '#FFFFFF', 1), 48), 48, false],
}
;(async () => {
  const b = await chromium.launch()
  for (const [name, [markup, size, transparent]] of Object.entries(files)) {
    const p = await b.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 })
    await p.setContent(`<html><body style="margin:0;background:transparent">${markup}</body></html>`)
    await p.screenshot({ path: `${OUT}/${name}`, omitBackground: transparent, clip: { x: 0, y: 0, width: size, height: size } })
    await p.close()
  }
  fs.writeFileSync(`${OUT}/icon.svg`, svg(bg + content('#D9CCFF', '#FFFFFF', 1), 1024))
  await b.close()
})()
