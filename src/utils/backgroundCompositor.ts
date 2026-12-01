export type BackgroundTabType = 'color' | 'gradient' | 'photos' | 'upload';

export type BackgroundFitMode = 'cover' | 'contain' | 'stretch';

export interface BackgroundTransform {
  scale: number; // 0.5 to 2.5 (default 1)
  offsetX: number; // -100 to 100 (% of canvas width, default 0)
  offsetY: number; // -100 to 100 (% of canvas height, default 0)
  fit: BackgroundFitMode;
}

export interface GradientConfig {
  id: string;
  name: string;
  style: 'linear' | 'radial';
  angle: number; // 0 to 360 degrees
  colors: string[]; // 2 or 3 hex stops
}

export type GalleryCategory =
  | 'All'
  | 'Nature'
  | 'Studio'
  | 'Office'
  | 'City'
  | 'Beach'
  | 'Luxury'
  | 'Wedding'
  | 'Birthday'
  | 'Product'
  | 'Abstract'
  | 'Gradient'
  | 'Passport and ID';

export const GALLERY_CATEGORIES: GalleryCategory[] = [
  'All',
  'Nature',
  'Studio',
  'Office',
  'City',
  'Beach',
  'Luxury',
  'Wedding',
  'Birthday',
  'Product',
  'Abstract',
  'Gradient',
  'Passport and ID',
];

export interface GalleryPhotoItem {
  id: string;
  title: string;
  category: Exclude<GalleryCategory, 'All'>;
  keywords: string[];
  recipe: {
    skyColors: string[];
    groundColor?: string;
    horizonY?: number; // 0..1
    bokehColors?: string[];
    bokehCount?: number;
    podiumColor?: string;
    archLighting?: boolean;
    gridLines?: boolean;
    confetti?: boolean;
    windowBlinds?: boolean;
    waves?: boolean;
  };
}

export interface EditorBackgroundState {
  mode: 'transparent' | 'color' | 'gradient' | 'photo' | 'upload';
  solidColor: string;
  gradient: GradientConfig;
  photoId: string | null;
  uploadedBgUrl: string | null;
  uploadedBgName: string | null;
  transform: BackgroundTransform;
}

export const DEFAULT_BG_TRANSFORM: BackgroundTransform = {
  scale: 1,
  offsetX: 0,
  offsetY: 0,
  fit: 'cover',
};

export interface SolidColorSwatch {
  name: string;
  hex: string;
  family: string;
}

/**
 * 56 Professional Solid Colors including White, Black, Red, Blue, Green, Yellow,
 * Pink, Purple, Orange, Gray, Brown, Beige and studio shades.
 */
export const SOLID_COLOR_PALETTE: SolidColorSwatch[] = [
  // Neutrals & Whites
  { name: 'Pure White', hex: '#FFFFFF', family: 'White' },
  { name: 'Studio Ivory', hex: '#FAF8F5', family: 'White' },
  { name: 'Alabaster', hex: '#F1F5F9', family: 'White' },
  { name: 'Cool Silver', hex: '#E2E8F0', family: 'Gray' },
  { name: 'Mist Gray', hex: '#CBD5E1', family: 'Gray' },
  { name: 'Neutral Gray', hex: '#94A3B8', family: 'Gray' },
  { name: 'Slate Gray', hex: '#64748B', family: 'Gray' },
  { name: 'Charcoal', hex: '#334155', family: 'Gray' },
  { name: 'Graphite', hex: '#1E293B', family: 'Black' },
  { name: 'Obsidian', hex: '#0F172A', family: 'Black' },
  { name: 'Pure Black', hex: '#000000', family: 'Black' },

  // Blues
  { name: 'Passport Ice Blue', hex: '#D6EAF8', family: 'Blue' },
  { name: 'Sky Blue', hex: '#BAE6FD', family: 'Blue' },
  { name: 'Azure Blue', hex: '#38BDF8', family: 'Blue' },
  { name: 'Electric Blue', hex: '#3B82F6', family: 'Blue' },
  { name: 'NM Royal Blue', hex: '#2563EB', family: 'Blue' },
  { name: 'Cobalt Blue', hex: '#1D4ED8', family: 'Blue' },
  { name: 'Deep Navy', hex: '#1E3A8A', family: 'Blue' },
  { name: 'Midnight Blue', hex: '#172554', family: 'Blue' },

  // Purples & Violets
  { name: 'Soft Lavender', hex: '#EDE9FE', family: 'Purple' },
  { name: 'Lilac Mist', hex: '#DDD6FE', family: 'Purple' },
  { name: 'Orchid Purple', hex: '#C084FC', family: 'Purple' },
  { name: 'Amethyst', hex: '#A855F7', family: 'Purple' },
  { name: 'NM Electric Purple', hex: '#7C3AED', family: 'Purple' },
  { name: 'Royal Violet', hex: '#6D28D9', family: 'Purple' },
  { name: 'Indigo Night', hex: '#4F46E5', family: 'Purple' },
  { name: 'Deep Plum', hex: '#3B0764', family: 'Purple' },

  // Pinks & Reds
  { name: 'Blush Pink', hex: '#FCE7F3', family: 'Pink' },
  { name: 'Pastel Pink', hex: '#FBCFE8', family: 'Pink' },
  { name: 'Rose Pink', hex: '#F472B6', family: 'Pink' },
  { name: 'Hot Pink', hex: '#EC4899', family: 'Pink' },
  { name: 'Magenta', hex: '#DB2777', family: 'Pink' },
  { name: 'Coral Red', hex: '#FB7185', family: 'Red' },
  { name: 'Classic Red', hex: '#EF4444', family: 'Red' },
  { name: 'Crimson Red', hex: '#DC2626', family: 'Red' },
  { name: 'Burgundy', hex: '#881337', family: 'Red' },

  // Oranges & Yellows
  { name: 'Soft Peach', hex: '#FFEDD5', family: 'Orange' },
  { name: 'Apricot', hex: '#FDBA74', family: 'Orange' },
  { name: 'Vibrant Orange', hex: '#F97316', family: 'Orange' },
  { name: 'Tangerine', hex: '#EA580C', family: 'Orange' },
  { name: 'Terracotta', hex: '#C2410C', family: 'Orange' },
  { name: 'Buttercream', hex: '#FEF9C3', family: 'Yellow' },
  { name: 'Canary Yellow', hex: '#FDE047', family: 'Yellow' },
  { name: 'Sunflower Yellow', hex: '#EAB308', family: 'Yellow' },
  { name: 'Warm Gold', hex: '#CA8A04', family: 'Yellow' },

  // Greens & Teals
  { name: 'Mint Cream', hex: '#DCFCE7', family: 'Green' },
  { name: 'Pistachio', hex: '#86EFAC', family: 'Green' },
  { name: 'Emerald Green', hex: '#10B981', family: 'Green' },
  { name: 'Kelly Green', hex: '#16A34A', family: 'Green' },
  { name: 'Forest Green', hex: '#14532D', family: 'Green' },
  { name: 'Sage Green', hex: '#84A98C', family: 'Green' },
  { name: 'Aqua Teal', hex: '#14B8A6', family: 'Green' },
  { name: 'Deep Teal', hex: '#0F766E', family: 'Green' },

  // Beige & Browns
  { name: 'Warm Beige', hex: '#F5ECE0', family: 'Beige' },
  { name: 'Sandstone Beige', hex: '#E6D5B8', family: 'Beige' },
  { name: 'Champagne Tan', hex: '#D6C0A1', family: 'Beige' },
  { name: 'Camel Brown', hex: '#B08968', family: 'Brown' },
  { name: 'Mocha Brown', hex: '#7F5539', family: 'Brown' },
  { name: 'Rich Espresso', hex: '#4A2C11', family: 'Brown' },
];

/**
 * 16 Curated Gradient Presets
 */
export const GRADIENT_PRESETS: GradientConfig[] = [
  {
    id: 'nm-brand-signature',
    name: 'NM Blue · Purple',
    style: 'linear',
    angle: 135,
    colors: ['#2563EB', '#4F46E5', '#7C3AED'],
  },
  {
    id: 'nm-royal-glow',
    name: 'Royal Cyber Glow',
    style: 'radial',
    angle: 135,
    colors: ['#3B82F6', '#6D28D9', '#1E1B4B'],
  },
  {
    id: 'soft-studio-cloud',
    name: 'Studio Daylight',
    style: 'radial',
    angle: 90,
    colors: ['#FFFFFF', '#F1F5F9', '#CBD5E1'],
  },
  {
    id: 'luxury-champagne',
    name: 'Luxury Champagne',
    style: 'linear',
    angle: 120,
    colors: ['#FDFCFB', '#E2D1C3', '#C8B29B'],
  },
  {
    id: 'sunset-horizon',
    name: 'Sunset Horizon',
    style: 'linear',
    angle: 135,
    colors: ['#F97316', '#EC4899', '#7C3AED'],
  },
  {
    id: 'ocean-breeze',
    name: 'Ocean Breeze',
    style: 'linear',
    angle: 150,
    colors: ['#06B6D4', '#2563EB', '#1E3A8A'],
  },
  {
    id: 'emerald-aurora',
    name: 'Emerald Aurora',
    style: 'linear',
    angle: 135,
    colors: ['#34D399', '#059669', '#064E3B'],
  },
  {
    id: 'wedding-blush',
    name: 'Wedding Rose Blush',
    style: 'radial',
    angle: 120,
    colors: ['#FFF1F2', '#FECDD3', '#FDA4AF'],
  },
  {
    id: 'golden-hour',
    name: 'Golden Hour',
    style: 'linear',
    angle: 135,
    colors: ['#FEF08A', '#F59E0B', '#B45309'],
  },
  {
    id: 'midnight-obsidian',
    name: 'Midnight Obsidian',
    style: 'radial',
    angle: 135,
    colors: ['#334155', '#0F172A', '#020617'],
  },
  {
    id: 'lavender-dream',
    name: 'Lavender Dream',
    style: 'linear',
    angle: 135,
    colors: ['#E0E7FF', '#C4B5FD', '#A78BFA'],
  },
  {
    id: 'coral-peach',
    name: 'Coral Peach',
    style: 'linear',
    angle: 120,
    colors: ['#FFEDD5', '#FB7185', '#E11D48'],
  },
  {
    id: 'nordic-frost',
    name: 'Nordic Frost',
    style: 'linear',
    angle: 160,
    colors: ['#F0F9FF', '#BAE6FD', '#7DD3FC'],
  },
  {
    id: 'espresso-velvet',
    name: 'Espresso Velvet',
    style: 'radial',
    angle: 135,
    colors: ['#A67C52', '#5C3A21', '#2B180A'],
  },
  {
    id: 'mint-fresh',
    name: 'Mint Fresh',
    style: 'linear',
    angle: 135,
    colors: ['#ECFDF5', '#6EE7B7', '#10B981'],
  },
  {
    id: 'violet-magenta',
    name: 'Electric Magenta',
    style: 'linear',
    angle: 135,
    colors: ['#6366F1', '#A855F7', '#EC4899'],
  },
];

/**
 * 24 Categorized Studio & Scene Backgrounds across all 12 required categories:
 * Nature, Studio, Office, City, Beach, Luxury, Wedding, Birthday, Product, Abstract, Gradient, Passport and ID
 */
export const PHOTO_GALLERY_ITEMS: GalleryPhotoItem[] = [
  // 1. Passport and ID
  {
    id: 'passport-biometric-white',
    title: 'Biometric Passport White',
    category: 'Passport and ID',
    keywords: ['passport', 'id', 'visa', 'white', 'official', 'biometric'],
    recipe: {
      skyColors: ['#FFFFFF', '#F8FAFC'],
    },
  },
  {
    id: 'passport-official-blue',
    title: 'Official ID Light Blue',
    category: 'Passport and ID',
    keywords: ['passport', 'id', 'blue', 'official', 'visa', 'badge'],
    recipe: {
      skyColors: ['#EBF5FB', '#D6EAF8', '#AED6F1'],
    },
  },
  {
    id: 'passport-neutral-gray',
    title: 'Standard ID Cool Gray',
    category: 'Passport and ID',
    keywords: ['passport', 'id', 'gray', 'neutral', 'corporate'],
    recipe: {
      skyColors: ['#F2F4F4', '#E5E7E9', '#D7DBDD'],
    },
  },

  // 2. Studio
  {
    id: 'studio-cyclorama-light',
    title: 'Daylight Cyclorama Wall',
    category: 'Studio',
    keywords: ['studio', 'white', 'cyclorama', 'portrait', 'clean'],
    recipe: {
      skyColors: ['#F8FAFC', '#E2E8F0'],
      groundColor: '#F1F5F9',
      horizonY: 0.72,
      archLighting: true,
    },
  },
  {
    id: 'studio-dramatic-slate',
    title: 'Dramatic Portrait Slate',
    category: 'Studio',
    keywords: ['studio', 'dark', 'slate', 'spotlight', 'editorial'],
    recipe: {
      skyColors: ['#334155', '#1E293B', '#0F172A'],
      groundColor: '#1E293B',
      horizonY: 0.75,
      archLighting: true,
    },
  },

  // 3. Product
  {
    id: 'product-travertine-podium',
    title: 'Travertine Stone Podium',
    category: 'Product',
    keywords: ['product', 'podium', 'stone', 'beige', 'ecommerce'],
    recipe: {
      skyColors: ['#F5ECE0', '#E6D5B8'],
      groundColor: '#D6C0A1',
      horizonY: 0.7,
      podiumColor: '#EFE5D8',
      archLighting: true,
    },
  },
  {
    id: 'product-cobalt-stage',
    title: 'NM Cobalt Product Stage',
    category: 'Product',
    keywords: ['product', 'blue', 'purple', 'podium', 'stage', 'tech'],
    recipe: {
      skyColors: ['#1E3A8A', '#312E81', '#1E1B4B'],
      groundColor: '#172554',
      horizonY: 0.72,
      podiumColor: '#2563EB',
      archLighting: true,
    },
  },

  // 4. Nature
  {
    id: 'nature-forest-bokeh',
    title: 'Sunlit Forest Canopy Bokeh',
    category: 'Nature',
    keywords: ['nature', 'forest', 'green', 'trees', 'bokeh', 'outdoor'],
    recipe: {
      skyColors: ['#14532D', '#166534', '#DCFCE7'],
      groundColor: '#15803D',
      horizonY: 0.78,
      bokehColors: ['#FEF08A', '#86EFAC', '#BBF7D0'],
      bokehCount: 28,
    },
  },
  {
    id: 'nature-alpine-meadow',
    title: 'Golden Alpine Meadow',
    category: 'Nature',
    keywords: ['nature', 'mountain', 'meadow', 'sunlight', 'landscape'],
    recipe: {
      skyColors: ['#BAE6FD', '#E0F2FE', '#FEF9C3'],
      groundColor: '#4ADE80',
      horizonY: 0.65,
      bokehColors: ['#FFFFFF', '#FEF08A'],
      bokehCount: 16,
    },
  },

  // 5. Office
  {
    id: 'office-modern-glass',
    title: 'Executive Glass Boardroom',
    category: 'Office',
    keywords: ['office', 'corporate', 'linkedin', 'headshot', 'business'],
    recipe: {
      skyColors: ['#E2E8F0', '#CBD5E1', '#94A3B8'],
      groundColor: '#64748B',
      horizonY: 0.76,
      windowBlinds: true,
      bokehColors: ['#FFFFFF', '#E0F2FE'],
      bokehCount: 12,
    },
  },
  {
    id: 'office-warm-library',
    title: 'Warm Architectural Loft',
    category: 'Office',
    keywords: ['office', 'warm', 'wood', 'desk', 'workspace'],
    recipe: {
      skyColors: ['#F5ECE0', '#D6C0A1', '#B08968'],
      groundColor: '#7F5539',
      horizonY: 0.76,
      windowBlinds: true,
    },
  },

  // 6. City
  {
    id: 'city-twilight-bokeh',
    title: 'Metropolitan Twilight Lights',
    category: 'City',
    keywords: ['city', 'night', 'bokeh', 'urban', 'lights', 'skyline'],
    recipe: {
      skyColors: ['#0F172A', '#1E1B4B', '#31104F'],
      groundColor: '#090D16',
      horizonY: 0.68,
      bokehColors: ['#F59E0B', '#38BDF8', '#EC4899', '#A855F7'],
      bokehCount: 34,
    },
  },
  {
    id: 'city-rooftop-daylight',
    title: 'Urban Rooftop Terrace',
    category: 'City',
    keywords: ['city', 'daylight', 'skyline', 'street', 'architecture'],
    recipe: {
      skyColors: ['#93C5FD', '#DBEAFE', '#F1F5F9'],
      groundColor: '#94A3B8',
      horizonY: 0.66,
      bokehColors: ['#FFFFFF'],
      bokehCount: 10,
    },
  },

  // 7. Beach
  {
    id: 'beach-tropical-lagoon',
    title: 'Tropical Turquoise Lagoon',
    category: 'Beach',
    keywords: ['beach', 'ocean', 'summer', 'sand', 'tropical', 'sea'],
    recipe: {
      skyColors: ['#38BDF8', '#7DD3FC', '#E0F2FE'],
      groundColor: '#FDE68A',
      horizonY: 0.62,
      waves: true,
    },
  },
  {
    id: 'beach-sunset-coast',
    title: 'Malibu Sunset Coastline',
    category: 'Beach',
    keywords: ['beach', 'sunset', 'warm', 'golden', 'ocean'],
    recipe: {
      skyColors: ['#7C3AED', '#EC4899', '#F97316', '#FDE047'],
      groundColor: '#D97706',
      horizonY: 0.64,
      waves: true,
    },
  },

  // 8. Luxury
  {
    id: 'luxury-gold-penthouse',
    title: 'Champagne Gold Showroom',
    category: 'Luxury',
    keywords: ['luxury', 'gold', 'vip', 'showroom', 'glamour', 'boutique'],
    recipe: {
      skyColors: ['#1C1917', '#292524', '#44403C'],
      groundColor: '#1C1917',
      horizonY: 0.74,
      podiumColor: '#CA8A04',
      bokehColors: ['#FDE047', '#F59E0B', '#FEF9C3'],
      bokehCount: 24,
    },
  },
  {
    id: 'luxury-carrara-salon',
    title: 'Carrara Marble Gallery',
    category: 'Luxury',
    keywords: ['luxury', 'marble', 'white', 'architectural', 'gallery'],
    recipe: {
      skyColors: ['#FAF8F5', '#E7E5E4', '#D6D3D1'],
      groundColor: '#E7E5E4',
      horizonY: 0.72,
      podiumColor: '#FFFFFF',
      archLighting: true,
    },
  },

  // 9. Wedding
  {
    id: 'wedding-floral-bokeh',
    title: 'Bridal Rose & Fairy Lights',
    category: 'Wedding',
    keywords: ['wedding', 'bridal', 'romantic', 'rose', 'lights', 'love'],
    recipe: {
      skyColors: ['#FFF1F2', '#FFE4E6', '#FECDD3'],
      groundColor: '#FFF1F2',
      horizonY: 0.78,
      bokehColors: ['#FFFFFF', '#FEF08A', '#FBCFE8'],
      bokehCount: 32,
      archLighting: true,
    },
  },
  {
    id: 'wedding-ivory-chapel',
    title: 'Ivory Garden Pavilion',
    category: 'Wedding',
    keywords: ['wedding', 'ivory', 'garden', 'ceremony', 'elegant'],
    recipe: {
      skyColors: ['#FAF8F5', '#F5ECE0', '#E6D5B8'],
      bokehColors: ['#FFFFFF', '#FEF9C3'],
      bokehCount: 26,
      archLighting: true,
    },
  },

  // 10. Birthday
  {
    id: 'birthday-confetti-celebration',
    title: 'Pastel Confetti Celebration',
    category: 'Birthday',
    keywords: ['birthday', 'party', 'confetti', 'celebration', 'festive'],
    recipe: {
      skyColors: ['#EFF6FF', '#F3E8FF', '#FCE7F3'],
      confetti: true,
      bokehColors: ['#60A5FA', '#C084FC', '#F472B6', '#FBBF24'],
      bokehCount: 20,
    },
  },
  {
    id: 'birthday-neon-gala',
    title: 'Electric Birthday Gala',
    category: 'Birthday',
    keywords: ['birthday', 'neon', 'night', 'party', 'blue', 'purple'],
    recipe: {
      skyColors: ['#1E1B4B', '#3B0764', '#701A75'],
      confetti: true,
      bokehColors: ['#38BDF8', '#A855F7', '#F472B6', '#FDE047'],
      bokehCount: 24,
    },
  },

  // 11. Abstract
  {
    id: 'abstract-silk-waves',
    title: 'Cobalt & Violet Silk Waves',
    category: 'Abstract',
    keywords: ['abstract', 'waves', 'silk', 'modern', 'art', 'blue'],
    recipe: {
      skyColors: ['#1D4ED8', '#4F46E5', '#7C3AED'],
      waves: true,
      archLighting: true,
    },
  },
  {
    id: 'abstract-prism-geometry',
    title: 'Architectural Prism Grid',
    category: 'Abstract',
    keywords: ['abstract', 'geometric', 'grid', 'minimal', 'futuristic'],
    recipe: {
      skyColors: ['#0F172A', '#1E293B', '#334155'],
      gridLines: true,
      bokehColors: ['#3B82F6', '#8B5CF6'],
      bokehCount: 12,
    },
  },

  // 12. Gradient
  {
    id: 'gallery-gradient-aurora',
    title: 'NM Aurora Mesh Backdrop',
    category: 'Gradient',
    keywords: ['gradient', 'mesh', 'aurora', 'purple', 'blue'],
    recipe: {
      skyColors: ['#2563EB', '#6D28D9', '#DB2777'],
      bokehColors: ['#60A5FA', '#C084FC'],
      bokehCount: 10,
    },
  },
];

/**
 * Deterministic pseudo-random generator for consistent bokeh/confetti placement per photo ID
 */
function seededRandom(seedStr: string): () => number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h += h << 13;
    h ^= h >>> 7;
    h += h << 3;
    h ^= h >>> 17;
    h += h << 5;
    return (h >>> 0) / 4294967296;
  };
}

/**
 * Renders any GalleryPhotoItem directly onto a target 2D canvas context at arbitrary resolution.
 * Guarantees 100% crisp, CORS-safe, zero-broken-image backgrounds on every device.
 */
export function drawGalleryPhotoScene(
  ctx: CanvasRenderingContext2D,
  item: GalleryPhotoItem,
  width: number,
  height: number
): void {
  const { recipe } = item;
  const rand = seededRandom(item.id);

  ctx.save();

  // 1. Base Sky / Wall Gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
  recipe.skyColors.forEach((col, idx) => {
    skyGrad.addColorStop(
      idx / Math.max(1, recipe.skyColors.length - 1),
      col
    );
  });
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, width, height);

  // 2. Architectural Arch / Studio Spotlight
  if (recipe.archLighting) {
    const radGrad = ctx.createRadialGradient(
      width * 0.5,
      height * 0.42,
      width * 0.05,
      width * 0.5,
      height * 0.42,
      width * 0.65
    );
    radGrad.addColorStop(0, 'rgba(255, 255, 255, 0.32)');
    radGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = radGrad;
    ctx.fillRect(0, 0, width, height);
  }

  // 3. Office Architectural Window Light Rays
  if (recipe.windowBlinds) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    const stripeCount = 6;
    for (let i = 0; i < stripeCount; i++) {
      const x = width * (0.12 + i * 0.14);
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + width * 0.08, 0);
      ctx.lineTo(x + width * 0.22, height);
      ctx.lineTo(x + width * 0.14, height);
      ctx.closePath();
      ctx.fill();
    }
  }

  // 4. Horizon / Floor Plane
  if (recipe.groundColor && typeof recipe.horizonY === 'number') {
    const hy = Math.round(height * recipe.horizonY);
    const floorGrad = ctx.createLinearGradient(0, hy, 0, height);
    floorGrad.addColorStop(0, recipe.groundColor);
    floorGrad.addColorStop(1, recipe.skyColors[recipe.skyColors.length - 1]);
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, hy, width, height - hy);

    // Subtle studio floor shadow crease
    ctx.fillStyle = 'rgba(15, 23, 42, 0.08)';
    ctx.fillRect(0, hy, width, Math.max(2, Math.round(height * 0.008)));
  }

  // 5. Waves (Beach / Abstract Silk)
  if (recipe.waves) {
    for (let w = 0; w < 3; w++) {
      ctx.beginPath();
      const baseY = height * (0.55 + w * 0.12);
      ctx.moveTo(0, baseY);
      ctx.bezierCurveTo(
        width * 0.3,
        baseY - height * 0.08,
        width * 0.7,
        baseY + height * 0.08,
        width,
        baseY - height * 0.03
      );
      ctx.lineTo(width, height);
      ctx.lineTo(0, height);
      ctx.closePath();
      ctx.fillStyle =
        w === 0
          ? 'rgba(56, 189, 248, 0.22)'
          : w === 1
          ? 'rgba(255, 255, 255, 0.18)'
          : 'rgba(253, 230, 138, 0.28)';
      ctx.fill();
    }
  }

  // 6. Grid Lines
  if (recipe.gridLines) {
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.lineWidth = Math.max(1, width * 0.0015);
    const step = Math.round(width / 12);
    for (let x = step; x < width; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = step; y < height; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
  }

  // 7. Soft Optical Bokeh Circles
  if (recipe.bokehColors && recipe.bokehCount) {
    for (let i = 0; i < recipe.bokehCount; i++) {
      const bx = rand() * width;
      const by = rand() * height * 0.85;
      const br = (0.025 + rand() * 0.07) * Math.min(width, height);
      const col =
        recipe.bokehColors[Math.floor(rand() * recipe.bokehColors.length)];

      const bGrad = ctx.createRadialGradient(bx, by, br * 0.1, bx, by, br);
      bGrad.addColorStop(0, `${col}55`);
      bGrad.addColorStop(0.7, `${col}22`);
      bGrad.addColorStop(1, `${col}00`);
      ctx.fillStyle = bGrad;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 8. Festive Confetti
  if (recipe.confetti && recipe.bokehColors) {
    for (let i = 0; i < 45; i++) {
      const cx = rand() * width;
      const cy = rand() * height;
      const cw = (0.008 + rand() * 0.014) * width;
      const ch = cw * 0.55;
      const angle = rand() * Math.PI * 2;
      const col =
        recipe.bokehColors[Math.floor(rand() * recipe.bokehColors.length)];

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);
      ctx.fillStyle = col;
      ctx.globalAlpha = 0.65;
      ctx.fillRect(-cw / 2, -ch / 2, cw, ch);
      ctx.restore();
    }
  }

  // 9. Studio Product Podium Pedestal
  if (recipe.podiumColor) {
    const pw = width * 0.54;
    const ph = height * 0.14;
    const px = (width - pw) / 2;
    const py = height * 0.72;

    // Podium cylinder body
    ctx.fillStyle = recipe.podiumColor;
    ctx.fillRect(px, py, pw, ph);

    // Podium top ellipse
    ctx.beginPath();
    ctx.ellipse(
      width / 2,
      py,
      pw / 2,
      height * 0.028,
      0,
      0,
      Math.PI * 2
    );
    ctx.fillStyle = '#FFFFFF';
    ctx.globalAlpha = 0.85;
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  ctx.restore();
}

const thumbnailCache = new Map<string, string>();

export function getGalleryPhotoThumbnailUrl(item: GalleryPhotoItem): string {
  const cached = thumbnailCache.get(item.id);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 240;
  canvas.height = 180;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    drawGalleryPhotoScene(ctx, item, canvas.width, canvas.height);
  }
  const url = canvas.toDataURL('image/jpeg', 0.88);
  thumbnailCache.set(item.id, url);
  return url;
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (e) => reject(e);
    img.src = src;
  });
}

function drawTransformedImage(
  ctx: CanvasRenderingContext2D,
  bgImg: HTMLImageElement,
  canvasW: number,
  canvasH: number,
  transform: BackgroundTransform
): void {
  const imgW = bgImg.naturalWidth || canvasW;
  const imgH = bgImg.naturalHeight || canvasH;

  let drawW = canvasW;
  let drawH = canvasH;

  if (transform.fit === 'cover') {
    const scale = Math.max(canvasW / imgW, canvasH / imgH) * transform.scale;
    drawW = imgW * scale;
    drawH = imgH * scale;
  } else if (transform.fit === 'contain') {
    const scale = Math.min(canvasW / imgW, canvasH / imgH) * transform.scale;
    drawW = imgW * scale;
    drawH = imgH * scale;
  } else {
    // stretch
    drawW = canvasW * transform.scale;
    drawH = canvasH * transform.scale;
  }

  const centerOffsetX = (transform.offsetX / 100) * canvasW;
  const centerOffsetY = (transform.offsetY / 100) * canvasH;

  const dx = (canvasW - drawW) / 2 + centerOffsetX;
  const dy = (canvasH - drawH) / 2 + centerOffsetY;

  ctx.drawImage(bgImg, dx, dy, drawW, drawH);
}

function drawGradientBackground(
  ctx: CanvasRenderingContext2D,
  gradient: GradientConfig,
  width: number,
  height: number
): void {
  const stops =
    gradient.colors.length >= 2 ? gradient.colors : ['#2563EB', '#7C3AED'];

  if (gradient.style === 'radial') {
    const radius = Math.max(width, height) * 0.72;
    const radGrad = ctx.createRadialGradient(
      width * 0.5,
      height * 0.45,
      width * 0.04,
      width * 0.5,
      height * 0.5,
      radius
    );
    stops.forEach((col, idx) => {
      radGrad.addColorStop(idx / Math.max(1, stops.length - 1), col);
    });
    ctx.fillStyle = radGrad;
    ctx.fillRect(0, 0, width, height);
  } else {
    const rad = ((gradient.angle - 90) * Math.PI) / 180;
    const cx = width / 2;
    const cy = height / 2;
    const halfLen =
      (Math.abs(width * Math.cos(rad)) + Math.abs(height * Math.sin(rad))) / 2;

    const x0 = cx - Math.cos(rad) * halfLen;
    const y0 = cy - Math.sin(rad) * halfLen;
    const x1 = cx + Math.cos(rad) * halfLen;
    const y1 = cy + Math.sin(rad) * halfLen;

    const linGrad = ctx.createLinearGradient(x0, y0, x1, y1);
    stops.forEach((col, idx) => {
      linGrad.addColorStop(idx / Math.max(1, stops.length - 1), col);
    });
    ctx.fillStyle = linGrad;
    ctx.fillRect(0, 0, width, height);
  }
}

/**
 * True HTML5 Canvas Image Compositor.
 * Composites the actual processed transparent PNG returned by Photoroom onto the chosen
 * color, gradient, gallery photo, or uploaded custom background image.
 * Preserves 100% of the subject's alpha mask, hair/clothing edges, face, and proportions.
 */
export async function compositeSubjectWithBackground(
  transparentSubjectPngUrl: string,
  state: EditorBackgroundState,
  exportFormat: 'png' | 'jpeg' = 'png',
  quality = 0.96
): Promise<{
  dataUrl: string;
  width: number;
  height: number;
}> {
  const subjectImg = await loadImageElement(transparentSubjectPngUrl);
  const width = subjectImg.naturalWidth || 1024;
  const height = subjectImg.naturalHeight || 1024;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable for image compositing.');
  }

  // Clear canvas to full transparency
  ctx.clearRect(0, 0, width, height);

  // If exporting to JPEG while mode is transparent, fill white base so JPEG doesn't turn transparent pixels black
  if (state.mode === 'transparent' && exportFormat === 'jpeg') {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
  } else if (state.mode === 'color') {
    ctx.fillStyle = state.solidColor || '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
  } else if (state.mode === 'gradient') {
    drawGradientBackground(ctx, state.gradient, width, height);
  } else if (state.mode === 'photo' && state.photoId) {
    const foundPhoto = PHOTO_GALLERY_ITEMS.find((p) => p.id === state.photoId);
    if (foundPhoto) {
      // Render high-res gallery backdrop onto offscreen canvas and apply user transform
      const bgCanvas = document.createElement('canvas');
      bgCanvas.width = width;
      bgCanvas.height = height;
      const bgCtx = bgCanvas.getContext('2d');
      if (bgCtx) {
        drawGalleryPhotoScene(bgCtx, foundPhoto, width, height);
        const tempImg = await loadImageElement(bgCanvas.toDataURL('image/png'));
        drawTransformedImage(ctx, tempImg, width, height, state.transform);
      }
    }
  } else if (state.mode === 'upload' && state.uploadedBgUrl) {
    const uploadedBgImg = await loadImageElement(state.uploadedBgUrl);
    drawTransformedImage(ctx, uploadedBgImg, width, height, state.transform);
  }

  // Composite the transparent subject cutout directly on top at exact 1:1 pixel dimensions
  ctx.drawImage(subjectImg, 0, 0, width, height);

  const mime = exportFormat === 'jpeg' ? 'image/jpeg' : 'image/png';
  const dataUrl =
    exportFormat === 'jpeg'
      ? canvas.toDataURL(mime, quality)
      : canvas.toDataURL(mime);

  return {
    dataUrl,
    width,
    height,
  };
}
