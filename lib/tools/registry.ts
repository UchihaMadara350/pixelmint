/** Registry of standalone PixelMint tools — drives /tools, homepage, sitemap, footer. */
export interface ToolInfo {
  slug: string;
  title: string;
  short: string;
  description: string;
}

export const TOOLS: ToolInfo[] = [
  {
    slug: "exif-viewer",
    title: "EXIF Viewer & Metadata Remover",
    short: "See camera, date and GPS data hidden in a photo — and strip it losslessly.",
    description:
      "Free EXIF viewer and metadata remover. See camera model, settings, date and GPS location inside JPG/PNG photos, then remove EXIF metadata without re-encoding or losing quality. Runs in your browser — nothing is uploaded.",
  },
  {
    slug: "color-palette-extractor",
    title: "Color Palette Extractor",
    short: "Pull the dominant colors from any image as HEX, RGB and HSL codes.",
    description:
      "Extract a color palette from any image free online. Get dominant colors with HEX, RGB and HSL codes, copy them, or download the palette as CSS variables, JSON or a PNG swatch strip. Private — images never leave your device.",
  },
  {
    slug: "favicon-generator",
    title: "Favicon Generator",
    short: "Turn an image or letter into favicon.ico, PNG icons and a web manifest.",
    description:
      "Free favicon generator: create favicon.ico (16/32/48px), PNG icons up to 512px, apple-touch-icon and site.webmanifest from an image or a letter. Includes the HTML snippet to paste into your site. No signup, no uploads.",
  },
  {
    slug: "image-to-pdf",
    title: "Image to PDF Converter",
    short: "Combine JPG/PNG/WebP images into one PDF, A4, Letter or fit-to-image.",
    description:
      "Convert images to PDF free online: combine multiple JPG, PNG or WebP photos into a single PDF with A4, Letter or fit-to-image pages, margins and auto orientation. Everything runs in your browser — files are never uploaded.",
  },
  {
    slug: "svg-to-png",
    title: "SVG to PNG Converter",
    short: "Rasterize SVG files or pasted SVG code to PNG, JPG or WebP at any size.",
    description:
      "Convert SVG to PNG free online at any size with transparent, white or custom background. Upload an .svg file or paste SVG code, scale it up crisply, and download PNG, JPG or WebP. No uploads — conversion happens in your browser.",
  },
  {
    slug: "blur-image",
    title: "Blur & Pixelate Image",
    short: "Drag boxes over faces, plates or text and blur or pixelate just those areas.",
    description:
      "Blur or pixelate parts of a photo free online: drag boxes over faces, number plates, addresses or screenshots details and hide only those regions. Adjustable strength, multiple regions, undo. Private — your photo never leaves your device.",
  },
  {
    slug: "meme-maker",
    title: "Meme Maker",
    short: "Classic top-and-bottom meme text with the bold outlined Impact look.",
    description:
      "Free meme maker: add classic top and bottom text with bold white letters and black outline to any image. Auto-fitting text size, uppercase toggle, instant PNG/JPG download, no watermark and no signup.",
  },
  {
    slug: "avatar-cropper",
    title: "Avatar & Round Corner Cropper",
    short: "Circle, rounded-corner or square profile pictures with transparent corners.",
    description:
      "Crop a profile picture into a circle, rounded square or square avatar free online. Drag to position, zoom, pick 256/512/1024px output and download a PNG with transparent corners. Runs entirely in your browser.",
  },
];

export function toolBySlug(slug: string): ToolInfo {
  const t = TOOLS.find((x) => x.slug === slug);
  if (!t) throw new Error(`unknown tool ${slug}`);
  return t;
}
