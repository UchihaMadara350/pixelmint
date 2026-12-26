# PixelMint — Free Online Photo Editor & Image Tools (No Uploads)

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

Free online photo editor — "Photoshop-lite" that runs entirely in the visitor's
browser. Crop, rotate, flip, resize, live adjustments (brightness, contrast,
saturation, grayscale, sepia, blur, hue-rotate), one-tap filter presets, draggable
text overlays, 20-step undo/redo, and PNG/JPG export. No signup, no uploads —
photos never leave the device.

**Live:** https://pixelmint-tools.vercel.app

Plus 8 standalone tools: avatar cropper, blur image, color palette extractor,
EXIF viewer, favicon generator, image-to-PDF, meme maker and SVG-to-PNG.

Sister site to ToolMint, PDFMint and ClipMint. Same AdSense plumbing.

## Run it

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # must pass with zero TypeScript errors
npm start
```

## How the editor works

- `app/editor/page.tsx` — the whole editor UI (client component).
- `lib/editor.ts` — adjustment types, defaults, filter presets, `filterString()` builder.
- One source-of-truth canvas (`baseRef`, offscreen). Adjustments are **non-destructive**:
  applied via `ctx.filter` on the preview canvas and re-applied at export so the
  download matches the preview exactly.
- Crop / rotate / flip / resize / text-stamp are **destructive** ops on the base
  canvas, each pushing a PNG data-URL snapshot onto a history stack (capped at 20)
  for undo/redo.
- Images are downscaled to max 2048px on load to keep memory sane.

## AdSense launch checklist

1. Deploy to Vercel (project `pixelmint`, production URL
   `https://pixelmint-tools.vercel.app` — already in `lib/site.ts`).
2. Create a Google AdSense account and add the site.
3. Set `NEXT_PUBLIC_ADSENSE_CLIENT` (e.g. `ca-pub-XXXXXXXXXXXXXXXX`) in Vercel
   environment variables and redeploy.
4. Replace the placeholder `slotId`s in `AdSlot` usages with real ad-unit IDs.
5. Confirm `/ads.txt` serves the verification line.
6. Wait for AdSense approval — policy pages (`/privacy`, `/about`, `/contact`),
   sitemap and robots are included. Realistic expectation: Indian traffic RPM is
   roughly ₹100–200 per 1k views; traffic (SEO/sharing) is the real work.

## Environment

See `.env.example`:

- `NEXT_PUBLIC_ADSENSE_CLIENT` — AdSense publisher ID (`ca-pub-…`)
- `NEXT_PUBLIC_GSC_VERIFICATION` — Google Search Console verification token

## More free tools (Mint family)

- [ToolMint](https://toolmint-tools.vercel.app) — [GitHub](https://github.com/UchihaMadara350/toolmint)
- [PDFMint](https://pdfmint-tools.vercel.app) — [GitHub](https://github.com/UchihaMadara350/pdfmint)
- [ClipMint](https://clipmint-tools.vercel.app) — [GitHub](https://github.com/UchihaMadara350/clipmint)

## Author

Built by [Rishi Bapna](https://my-portfolio-nine-eta-65.vercel.app).

---

⭐ **Star this repo if it helped you** — it helps others find free, private, no-signup tools.

## License

MIT © 2026 Rishi Bapna — see [LICENSE](LICENSE).
