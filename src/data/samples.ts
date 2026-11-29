import { ProcessingOptions } from '../utils/bgRemover';

export interface SampleAsset {
  id: string;
  title: string;
  category: 'Portrait' | 'Footwear' | 'Hardware' | 'Apparel';
  resolutionLabel: string;
  src: string;
  recommendedOptions: ProcessingOptions;
}

export const STUDIO_SAMPLES: SampleAsset[] = [
  {
    id: 'portrait-director',
    title: 'Editorial Studio Portrait',
    category: 'Portrait',
    resolutionLabel: '1024 × 1365 px',
    src: '/src/assets/images/sample_portrait_studio_1795949659332.jpg',
    recommendedOptions: {
      tolerance: 36,
      featherRadius: 2,
      decontaminate: 70,
      preserveInterior: true,
      addDropShadow: false,
    },
  },
  {
    id: 'product-sneaker',
    title: 'Cobalt · Violet Runner',
    category: 'Footwear',
    resolutionLabel: '1365 × 1024 px',
    src: '/src/assets/images/sample_product_sneaker_1795949659035.jpg',
    recommendedOptions: {
      tolerance: 34,
      featherRadius: 1,
      decontaminate: 65,
      preserveInterior: true,
      addDropShadow: true,
    },
  },
  {
    id: 'hardware-headphones',
    title: 'Sapphire Wireless Audio',
    category: 'Hardware',
    resolutionLabel: '1365 × 1024 px',
    src: '/src/assets/images/sample_ecommerce_headphones_1795949660649.jpg',
    recommendedOptions: {
      tolerance: 32,
      featherRadius: 1,
      decontaminate: 60,
      preserveInterior: true,
      addDropShadow: true,
    },
  },
  {
    id: 'apparel-technical',
    title: 'Technical Shell Lookbook',
    category: 'Apparel',
    resolutionLabel: '1024 × 1365 px',
    src: '/src/assets/images/sample_apparel_jacket_1795949661244.jpg',
    recommendedOptions: {
      tolerance: 38,
      featherRadius: 2,
      decontaminate: 72,
      preserveInterior: true,
      addDropShadow: false,
    },
  },
];
