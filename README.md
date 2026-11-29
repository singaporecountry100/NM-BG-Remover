# NM BG Remover — AI Background Remover by NM

Official repository for **NM BG Remover** (*AI Background Remover by NM*), a responsive web application and image preparation studio built with React 19, TypeScript, Tailwind CSS v4, Vite, Express, and Cloudflare Pages Functions.

- **Target GitHub Repository**: [`singaporecountry100/NM-BG-Remover`](https://github.com/singaporecountry100/NM-BG-Remover)
- **Website Name**: NM BG Remover
- **Tagline**: AI Background Remover by NM

---

## Features & Architecture

1. **Multi-Input Client-Side Image Uploader (`src/components/ImageUploaderCard.tsx`)**
   - Device file picker (`Upload Image`)
   - Drag-and-drop dropzone with visual active state
   - Clipboard image paste (`Paste Image` button & global `Ctrl+V` / `⌘+V` shortcut)
   - Direct `Image URL` loader
   - Format validation (`JPG`, `JPEG`, `PNG`, `WebP`) and configurable file size limit (`5 MB` – `25 MB`, default `15 MB`)
   - Unaltered client-side image preview, thumbnail, filename, and pixel dimension (`width × height px`) inspector
   - `Replace Image`, `Remove Image`, and `Edit Image` controls

2. **Pre-Flight Image Editor & Local Chroma Sandbox (`src/components/ImageEditorModal.tsx` & `src/utils/bgRemover.ts`)**
   - **Source Image Inspector**: Zoom, rotate, inspect technical metadata, and trigger the backend `/api/v1/remove-background` endpoint.
   - **Honest API Status Reporting**: Never shows fake AI background removal results when the backend API key is unconfigured.
   - **Local Canvas Chroma Sandbox**: Optional client-side perimeter flood-fill and edge-decontamination canvas tool with split comparison slider and manual brush refinement.

3. **Backend API Routes (Cloudflare Pages Functions & Node/Express)**
   - `GET /api/health`: Checks backend availability and reports whether `REMOVE_BG_API_KEY` is configured (`aiProviderConfigured: boolean`).
   - `POST /api/v1/remove-background`: Server-side proxy endpoint that accepts `imageBase64`, `imageUrl`, or `multipart/form-data` and forwards requests to the configured segmentation provider using server-side secrets.

---

## Project Structure

```text
├── .env.example                           # Environment variable template (no secrets)
├── .gitignore                             # Git ignore rules
├── README.md                              # Project and Cloudflare deployment documentation
├── index.html                             # Entry HTML with NM BG Remover metadata & fonts
├── metadata.json                          # Application metadata
├── package.json                           # Scripts and dependencies
├── bun.lock                               # Dependency lockfile
├── server.ts                              # Node.js / Express full-stack server (port 3000)
├── tsconfig.json                          # TypeScript configuration
├── vite.config.ts                         # Vite build and asset bundler configuration
├── wrangler.toml                          # Cloudflare Pages / Workers configuration
├── public/
│   ├── _headers                           # Cloudflare Pages security headers
│   └── _redirects                         # Cloudflare Pages SPA routing rules
├── functions/
│   └── api/
│       ├── health.ts                      # Cloudflare Pages Function: GET /api/health
│       └── v1/
│           └── remove-background.ts       # Cloudflare Pages Function: POST /api/v1/remove-background
└── src/
    ├── App.tsx                            # Main NM BG Remover homepage & modal orchestration
    ├── index.css                          # Tailwind CSS v4 & alpha checkerboard utilities
    ├── main.tsx                           # React DOM mount
    ├── assets/images/                     # Calibrated studio sample images
    ├── components/
    │   ├── BeforeAfterSection.tsx         # Sample Before & After comparison showcase
    │   ├── Header.tsx                     # Responsive navigation header
    │   ├── HomepageSections.tsx           # How It Works, Features, Pricing, Privacy, FAQ, Footer
    │   ├── ImageEditorModal.tsx           # Source image inspector & local chroma sandbox modal
    │   ├── ImageUploaderCard.tsx          # Multi-input uploader with validation & preview
    │   ├── NMLogo.tsx                     # Custom blue-and-purple geometric NM logo mark
    │   └── StudioViewport.tsx             # Split slider, alpha matte, and refine brush viewport
    ├── config/
    │   └── uploadConfig.ts                # Upload limits, MIME whitelist, and metadata helpers
    ├── data/
    │   └── samples.ts                     # Studio sample presets
    └── utils/
        └── bgRemover.ts                   # Client-side canvas chroma & edge matting engine
```

---

## Local Development

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment variables**:
   Copy `.env.example` to `.env` and optionally provide your server-side segmentation API key:
   ```bash
   cp .env.example .env
   ```

3. **Start the development server (Port 3000)**:
   ```bash
   npm run dev
   ```

4. **Type-check and build for production**:
   ```bash
   npm run lint
   npm run build
   ```

---

## Deploying to Cloudflare Pages

This project is pre-configured for **Cloudflare Pages** with **Pages Functions** (`wrangler.toml`, `functions/api/*`, `public/_redirects`, `public/_headers`).

### Option 1: GitHub Integration (Recommended)

1. Push this repository to [`https://github.com/singaporecountry100/NM-BG-Remover`](https://github.com/singaporecountry100/NM-BG-Remover):
   ```bash
   git init
   git branch -M main
   git add .
   git commit -m "Initial release: NM BG Remover (AI Background Remover by NM)"
   git remote add origin https://github.com/singaporecountry100/NM-BG-Remover.git
   git push -u origin main
   ```
2. In the **Cloudflare Dashboard**, go to **Workers & Pages → Create → Pages → Connect to Git** and select `singaporecountry100/NM-BG-Remover`.
3. Configure the build settings:
   - **Framework preset**: `Vite`
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
4. Under **Settings → Environment variables**, add your secret (encrypted):
   - `REMOVE_BG_API_KEY` = `<your-api-key>`
   - (Optional) `REMOVE_BG_UPSTREAM_URL` = `https://api.remove.bg/v1.0/removebg`

### Option 2: Direct Wrangler CLI Deployment

```bash
npm run build
npx wrangler pages deploy dist --project-name=nm-bg-remover
npx wrangler pages secret put REMOVE_BG_API_KEY --project-name=nm-bg-remover
```

---

## Security & Privacy Notes

- **Zero Exposed Secrets**: No API keys or credentials are hardcoded in any frontend or backend source file.
- **Server-Side Isolation**: All upstream AI segmentation requests are proxied through `/api/v1/remove-background` so `REMOVE_BG_API_KEY` never leaves the server or Cloudflare Worker runtime.
