import React, { useState } from 'react';
import {
  UploadCloud,
  Sparkles,
  Download,
  FileCheck2,
  Shield,
  Sliders,
  Layers,
  ChevronDown,
  Lock,
  EyeOff,
  Server,
  Check,
  X,
  Mail,
} from 'lucide-react';
import { NMLogoMark } from './NMLogo';

export type FooterDialogType = 'about' | 'contact' | 'privacy' | 'terms' | null;

/* -------------------------------------------------------------------------- */
/* 1. HOW IT WORKS (3 STEPS)                                                  */
/* -------------------------------------------------------------------------- */
export const HowItWorksSection: React.FC = () => {
  const steps = [
    {
      number: '01.',
      title: 'Upload, Paste, or Link Image',
      description:
        'Select a JPG, JPEG, PNG, or WebP file from your device, drag and drop onto the card, paste from your clipboard (Ctrl+V), or enter a direct image URL.',
      icon: UploadCloud,
      accent: 'text-blue-600 bg-blue-50 border-blue-200',
    },
    {
      number: '02.',
      title: 'Instant Validation & AI Pipeline',
      description:
        'NM BG Remover verifies file integrity, format, and pixel dimensions immediately in your browser and prepares the asset for neural background segmentation.',
      icon: Sparkles,
      accent: 'text-indigo-600 bg-indigo-50 border-indigo-200',
    },
    {
      number: '03.',
      title: 'Edit, Composite & Download',
      description:
        'Open the Image Editor to inspect full-resolution edges, preview studio backdrops, and export crisp transparent PNG or WebP assets.',
      icon: Download,
      accent: 'text-purple-600 bg-purple-50 border-purple-200',
    },
  ];

  return (
    <section className="py-16 bg-slate-50/70 border-t border-slate-200/80">
      <div className="max-w-[1280px] mx-auto px-6 space-y-10">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-semibold text-blue-600">
            Streamlined 3-Step Workflow
          </p>
          <h2
            style={{ textWrap: 'balance' }}
            className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight"
          >
            How NM BG Remover Works
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Built for fast, reliable image preparation across desktop and mobile devices without complex desktop software.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {steps.map((step) => {
            const IconComponent = step.icon;
            return (
              <div
                key={step.number}
                className="bg-white rounded-2xl border border-slate-200/90 p-7 shadow-xs flex flex-col justify-between space-y-5"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-sm font-bold text-blue-600">
                      {step.number}
                    </span>
                    <div
                      className={`w-10 h-10 rounded-xl border flex items-center justify-center ${step.accent}`}
                    >
                      <IconComponent className="w-5 h-5" />
                    </div>
                  </div>
                  <h3 className="text-lg font-bold text-slate-900">
                    {step.title}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {step.description}
                  </p>
                </div>
                <div className="pt-4 border-t border-slate-100 text-xs text-slate-400">
                  NM BG Remover · Step {step.number.replace('.', '')} of 03
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

/* -------------------------------------------------------------------------- */
/* 2. MAIN FEATURES SECTION                                                   */
/* -------------------------------------------------------------------------- */
export const MainFeaturesSection: React.FC = () => {
  return (
    <section id="features" className="py-16 border-t border-slate-200/80">
      <div className="max-w-[1280px] mx-auto px-6 space-y-10">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-semibold text-purple-600">
            Core Platform Capabilities
          </p>
          <h2
            style={{ textWrap: 'balance' }}
            className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight"
          >
            Main Features Engineered for Precision
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Every tool in NM BG Remover is designed to make image preparation, validation, and background editing effortless.
          </p>
        </div>

        {/* Asymmetric Bento Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Card 1: Span 2 */}
          <div className="md:col-span-2 bg-white rounded-2xl border border-slate-200 p-7 shadow-xs flex flex-col justify-between space-y-6">
            <div className="space-y-3">
              <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 text-blue-600 flex items-center justify-center">
                <FileCheck2 className="w-5 h-5" />
              </div>
              <h3 className="text-xl font-bold text-slate-900">
                01. Multi-Input Image Loader & Strict Format Validation
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed max-w-2xl">
                Upload files via device picker, drag and drop directly from your desktop, paste screenshots from your clipboard, or load remote image URLs. Automatic validation checks MIME headers, file extensions (JPG, JPEG, PNG, WebP), pixel resolution, and configurable file size limits before processing.
              </p>
            </div>
            <div className="grid grid-cols-3 gap-4 pt-4 border-t border-slate-100 font-mono tabular-nums text-xs">
              <div>
                <span className="block text-base font-bold text-slate-900">4 Formats</span>
                <span className="text-slate-500 font-sans">JPG · JPEG · PNG · WebP</span>
              </div>
              <div>
                <span className="block text-base font-bold text-slate-900">4 Input Modes</span>
                <span className="text-slate-500 font-sans">Picker · Drop · Paste · URL</span>
              </div>
              <div>
                <span className="block text-base font-bold text-slate-900">Configurable</span>
                <span className="text-slate-500 font-sans">5 MB – 25 MB size cap</span>
              </div>
            </div>
          </div>

          {/* Card 2: Span 1 */}
          <div className="bg-white rounded-2xl border border-slate-200 p-7 shadow-xs flex flex-col justify-between space-y-6">
            <div className="space-y-3">
              <div className="w-10 h-10 rounded-xl bg-purple-50 border border-purple-200 text-purple-600 flex items-center justify-center">
                <Sliders className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">
                02. Interactive Pre-Flight Image Inspector
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Verify exact pixel dimensions, aspect ratios, file weight, and zoom/rotation alignment before dispatching images to the AI segmentation pipeline.
              </p>
            </div>
            <div className="pt-4 border-t border-slate-100 text-xs text-slate-500">
              Zero false transparency or mock outputs
            </div>
          </div>

          {/* Card 3: Span 1 */}
          <div className="bg-white rounded-2xl border border-slate-200 p-7 shadow-xs flex flex-col justify-between space-y-6">
            <div className="space-y-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-600 flex items-center justify-center">
                <Layers className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">
                03. Studio Backdrop & Alpha Preview Sandbox
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Includes an optional client-side canvas chroma sandbox for testing solid-background studio cutouts, brush refinement, and custom brand backdrops.
              </p>
            </div>
            <div className="pt-4 border-t border-slate-100 text-xs text-slate-500">
              Built-in before/after split curtain & brush tool
            </div>
          </div>

          {/* Card 4: Span 2 */}
          <div className="md:col-span-2 bg-gradient-to-br from-blue-600 via-indigo-600 to-purple-700 text-white rounded-2xl p-7 shadow-md flex flex-col justify-between space-y-6">
            <div className="space-y-3">
              <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/25 text-white flex items-center justify-center">
                <Shield className="w-5 h-5" />
              </div>
              <h3 className="text-xl font-bold">
                04. Modular API-Ready Architecture for Production Deployment
              </h3>
              <p className="text-sm text-blue-100 leading-relaxed max-w-2xl">
                NM BG Remover separates client-side file validation and metadata extraction from server-side neural inference. When your backend AI service is connected, validated images stream directly to the segmentation endpoint with full error recovery.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-white/15 text-xs text-blue-100">
              <span>Responsive across Desktop, Tablet, and Mobile viewports</span>
              <span className="font-mono">AI Background Remover by NM</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

/* -------------------------------------------------------------------------- */
/* 3. PRICING SECTION                                                         */
/* -------------------------------------------------------------------------- */
export const PricingSection: React.FC<{ onSelectPlan: (planName: string) => void }> = ({
  onSelectPlan,
}) => {
  const plans = [
    {
      name: 'Free Starter',
      audience: 'For individual creators testing image workflows',
      price: '$0',
      period: 'forever',
      limit: 'Up to 15 MB per image · Local preview & validation',
      features: [
        'JPG, JPEG, PNG & WebP upload validation',
        'Drag-and-drop, Clipboard Paste & URL loading',
        'Instant pixel dimension & metadata inspector',
        'Interactive sample Before & After explorer',
      ],
      cta: 'Start Free on Page',
      highlighted: false,
    },
    {
      name: 'Pro Studio',
      audience: 'For e-commerce sellers & creative designers',
      price: '$19',
      period: 'per month',
      limit: 'Up to 25 MB per image · 500 AI cutouts / month (API)',
      features: [
        'Full-resolution neural AI background removal (via API)',
        'High-res transparent PNG & WebP batch export',
        'Custom brand gradient & solid studio backdrops',
        'Priority edge decontamination & brush refinement',
      ],
      cta: 'Reserve Pro Studio',
      highlighted: true,
    },
    {
      name: 'Enterprise API',
      audience: 'For high-volume catalogs & automated pipelines',
      price: '$79',
      period: 'per month',
      limit: 'Unlimited file size · Dedicated REST API key',
      features: [
        'Dedicated /api/v1/remove-background endpoint',
        'Automated multi-asset batch queue processing',
        'Zero data retention & dedicated SLA support',
        'Custom webhook & cloud bucket integrations',
      ],
      cta: 'Contact Enterprise Team',
      highlighted: false,
    },
  ];

  return (
    <section id="pricing" className="py-16 bg-slate-50/70 border-t border-slate-200/80">
      <div className="max-w-[1280px] mx-auto px-6 space-y-10">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-semibold text-blue-600">
            Transparent Plans & Quotas
          </p>
          <h2
            style={{ textWrap: 'balance' }}
            className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight"
          >
            Simple Pricing for Every Volume
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Test image uploads and inspection free in your browser, or connect a Pro/Enterprise API key for high-volume neural background removal.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {plans.map((plan) => (
            <div
              key={plan.name}
              className={`rounded-2xl p-7 flex flex-col justify-between space-y-6 ${
                plan.highlighted
                  ? 'bg-white border-2 border-[#2563EB] shadow-lg shadow-blue-950/5'
                  : 'bg-white border border-slate-200 shadow-xs'
              }`}
            >
              <div className="space-y-4">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    {plan.name}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {plan.audience}
                  </p>
                </div>

                <div className="flex items-baseline gap-1.5 font-mono tabular-nums">
                  <span className="text-3xl font-extrabold text-slate-900">
                    {plan.price}
                  </span>
                  <span className="text-xs text-slate-500 font-sans">
                    / {plan.period}
                  </span>
                </div>

                <p className="text-xs font-medium text-blue-700 bg-blue-50 px-3 py-2 rounded-lg">
                  {plan.limit}
                </p>

                <ul className="space-y-2.5 pt-2 text-xs text-slate-600">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => onSelectPlan(plan.name)}
                className={`w-full py-3 px-4 text-xs font-semibold rounded-xl transition-all cursor-pointer ${
                  plan.highlighted
                    ? 'text-white bg-gradient-to-r from-[#2563EB] to-[#7C3AED] hover:from-[#1D4ED8] hover:to-[#6D28D9] shadow-sm'
                    : 'text-slate-800 bg-slate-100 hover:bg-slate-200'
                }`}
              >
                {plan.cta}
              </button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

/* -------------------------------------------------------------------------- */
/* 4. PRIVACY SECTION                                                         */
/* -------------------------------------------------------------------------- */
export const PrivacySection: React.FC = () => {
  const pillars = [
    {
      icon: Lock,
      title: '100% Local Browser Validation',
      description:
        'When you select, drag, or paste an image into NM BG Remover, format checking, dimension decoding, and thumbnail generation execute strictly inside your browser memory.',
    },
    {
      icon: EyeOff,
      title: 'No Unauthorized Model Training',
      description:
        'Your personal portraits, commercial product photography, and brand assets are never harvested, sold, or used to train public machine learning models.',
    },
    {
      icon: Server,
      title: 'Ephemeral API Processing Policy',
      description:
        'Once connected to the backend segmentation API, images are transmitted over encrypted TLS and automatically purged from processing memory immediately after cutout delivery.',
    },
  ];

  return (
    <section id="privacy" className="py-16 border-t border-slate-200/80">
      <div className="max-w-[1280px] mx-auto px-6">
        <div className="bg-gradient-to-br from-slate-900 via-[#111832] to-[#1E143B] text-white rounded-3xl p-8 sm:p-12 space-y-10 shadow-xl">
          <div className="max-w-2xl space-y-2.5">
            <p className="text-xs font-semibold text-blue-400">
              Security & Data Governance
            </p>
            <h2
              style={{ textWrap: 'balance' }}
              className="text-2xl sm:text-3xl font-extrabold tracking-tight"
            >
              Your Images Remain Private and Under Your Control
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              NM BG Remover is built with a privacy-first architecture so individuals and creative teams can prepare sensitive photography with confidence.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {pillars.map((item) => {
              const IconComponent = item.icon;
              return (
                <div
                  key={item.title}
                  className="p-6 rounded-2xl bg-white/5 border border-white/10 space-y-3"
                >
                  <div className="w-10 h-10 rounded-xl bg-blue-500/20 border border-blue-400/30 text-blue-300 flex items-center justify-center">
                    <IconComponent className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-bold text-white">
                    {item.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    {item.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};

/* -------------------------------------------------------------------------- */
/* 5. FAQ SECTION                                                             */
/* -------------------------------------------------------------------------- */
export const FaqSection: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const faqs = [
    {
      question: 'Which image file formats and sizes does NM BG Remover support?',
      answer:
        'NM BG Remover supports JPG, JPEG, PNG, and WebP images. By default, the maximum file size is configured to 15 MB per image, and you can adjust the configurable limit between 5 MB and 25 MB directly inside the upload card.',
    },
    {
      question: 'Can I paste an image from my clipboard or load an image URL?',
      answer:
        'Yes. You can click the "Paste Image" button or press Ctrl+V (⌘+V on Mac) anywhere on the homepage to load a copied image from your clipboard, or click "Image URL" to load a direct link.',
    },
    {
      question: 'Does the uploader show fake AI background removal results before the backend API is connected?',
      answer:
        'No. NM BG Remover performs real client-side file validation, dimension decoding, and unaltered source previewing. It clearly indicates when the backend AI segmentation API (/api/v1/remove-background) is awaiting connection rather than pretending an AI cutout has occurred.',
    },
    {
      question: 'How do I replace or remove an uploaded image?',
      answer:
        'As soon as a valid image is selected, the upload card displays "Replace Image" (which opens the file picker to swap the image) and "Remove Image" (which clears the current selection and resets the dropzone), alongside the "Edit Image" button.',
    },
    {
      question: 'Does NM BG Remover work on both desktop and mobile devices?',
      answer:
        'Yes. The interface is fully responsive across desktop, tablet, and mobile browsers, supporting touch file selection on iOS and Android as well as drag-and-drop and keyboard shortcuts on desktop.',
    },
  ];

  return (
    <section id="faq" className="py-16 bg-slate-50/70 border-t border-slate-200/80">
      <div className="max-w-4xl mx-auto px-6 space-y-8">
        <div className="text-center space-y-2">
          <p className="text-xs font-semibold text-blue-600">
            Frequently Asked Questions
          </p>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Everything You Need to Know About NM BG Remover
          </h2>
        </div>

        <div className="space-y-3">
          {faqs.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={item.question}
                className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-2xs"
              >
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className="w-full flex items-center justify-between gap-4 px-6 py-4 text-left text-sm font-bold text-slate-900 hover:text-blue-600 transition-colors cursor-pointer"
                  aria-expanded={isOpen}
                >
                  <span>{item.question}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-slate-500 shrink-0 transition-transform duration-150 ${
                      isOpen ? 'rotate-180 text-blue-600' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-6 pb-5 text-xs sm:text-sm text-slate-600 leading-relaxed border-t border-slate-100 pt-3">
                    {item.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

/* -------------------------------------------------------------------------- */
/* 6. FOOTER WITH ABOUT, CONTACT, PRIVACY POLICY & TERMS                      */
/* -------------------------------------------------------------------------- */
export const FooterSection: React.FC<{
  onOpenDialog: (type: FooterDialogType) => void;
}> = ({ onOpenDialog }) => {
  return (
    <footer className="bg-white border-t border-slate-200">
      <div className="max-w-[1280px] mx-auto px-6 py-12 space-y-8">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          {/* Brand Logo + Tagline */}
          <div className="space-y-2">
            <a
              href="#home"
              className="inline-flex items-center gap-2.5 text-lg font-bold tracking-tight text-slate-900 font-display"
            >
              <NMLogoMark className="w-8 h-8 shrink-0" />
              <span>NM BG Remover</span>
            </a>
            <p className="text-xs font-medium text-slate-500">
              AI Background Remover by NM — Precision image preparation & background isolation platform.
            </p>
          </div>

          {/* Required Footer Navigation Links */}
          <div className="flex flex-wrap items-center gap-6 text-xs sm:text-sm font-medium text-slate-600">
            <button
              type="button"
              onClick={() => onOpenDialog('about')}
              className="hover:text-blue-600 transition-colors cursor-pointer"
            >
              About
            </button>
            <button
              type="button"
              onClick={() => onOpenDialog('contact')}
              className="hover:text-blue-600 transition-colors cursor-pointer"
            >
              Contact
            </button>
            <button
              type="button"
              onClick={() => onOpenDialog('privacy')}
              className="hover:text-blue-600 transition-colors cursor-pointer"
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => onOpenDialog('terms')}
              className="hover:text-blue-600 transition-colors cursor-pointer"
            >
              Terms
            </button>
          </div>
        </div>

        <div className="pt-6 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <span>
            © {new Date().getFullYear()} NM BG Remover · AI Background Remover by NM. All rights reserved.
          </span>
          <span>
            Supported Formats: JPG, JPEG, PNG, WebP
          </span>
        </div>
      </div>
    </footer>
  );
};

/* -------------------------------------------------------------------------- */
/* 7. FOOTER INFO / LEGAL / CONTACT MODAL & LOGIN MODAL                       */
/* -------------------------------------------------------------------------- */
export const FooterInfoModal: React.FC<{
  type: FooterDialogType;
  onClose: () => void;
}> = ({ type, onClose }) => {
  const [contactEmail, setContactEmail] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  if (!type) return null;

  const titles: Record<Exclude<FooterDialogType, null>, string> = {
    about: 'About NM BG Remover',
    contact: 'Contact NM BG Remover Support',
    privacy: 'NM BG Remover — Privacy Policy',
    terms: 'NM BG Remover — Terms of Service',
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
    >
      <div className="w-full max-w-lg bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-2">
            <NMLogoMark className="w-6 h-6" />
            <h3 className="text-sm font-bold text-slate-900">{titles[type]}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 text-xs sm:text-sm text-slate-600 space-y-4 leading-relaxed">
          {type === 'about' && (
            <>
              <p className="font-semibold text-slate-900">
                NM BG Remover — AI Background Remover by NM
              </p>
              <p>
                NM BG Remover is a modern web platform engineered for creators, photographers, and e-commerce teams to validate, preview, and isolate subjects from JPG, JPEG, PNG, and WebP images.
              </p>
              <p>
                Our frontend workspace provides instant client-side image dimension verification and pre-flight editing, designed to pair seamlessly with dedicated neural segmentation APIs.
              </p>
            </>
          )}

          {type === 'privacy' && (
            <>
              <p className="font-semibold text-slate-900">
                1. Local Client-Side Selection & Preview
              </p>
              <p>
                Images selected via the file picker, drag-and-drop, or clipboard paste are decoded locally inside your browser using the FileReader and HTMLImageElement APIs.
              </p>
              <p className="font-semibold text-slate-900">
                2. Zero Unauthorized Storage
              </p>
              <p>
                NM BG Remover does not store, sell, or index your uploaded images. When a backend segmentation API is connected, files are processed ephemerally over HTTPS and deleted upon request completion.
              </p>
            </>
          )}

          {type === 'terms' && (
            <>
              <p className="font-semibold text-slate-900">
                1. Permitted Usage
              </p>
              <p>
                You retain full ownership and copyright of all images you select, preview, or process inside NM BG Remover. You agree only to upload images that you own or have permission to edit.
              </p>
              <p className="font-semibold text-slate-900">
                2. File Specifications
              </p>
              <p>
                Supported file types are JPG, JPEG, PNG, and WebP within the configured maximum file size limit.
              </p>
            </>
          )}

          {type === 'contact' && (
            <>
              {submitted ? (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 space-y-1">
                  <p className="font-bold">Message Received</p>
                  <p className="text-xs">
                    Thank you for reaching out to NM BG Remover. Our team will respond to {contactEmail} shortly.
                  </p>
                </div>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (contactEmail.includes('@') && contactMessage.trim()) {
                      setSubmitted(true);
                    }
                  }}
                  className="space-y-3"
                >
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Your Email Address
                    </label>
                    <input
                      type="email"
                      required
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                      placeholder="you@company.com"
                      className="w-full px-3.5 py-2 text-xs text-slate-900 bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:border-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      How can we help?
                    </label>
                    <textarea
                      required
                      rows={3}
                      value={contactMessage}
                      onChange={(e) => setContactMessage(e.target.value)}
                      placeholder="Ask about API integration, enterprise plans, or feedback..."
                      className="w-full px-3.5 py-2 text-xs text-slate-900 bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:border-blue-600"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-semibold text-white bg-gradient-to-r from-[#2563EB] to-[#7C3AED] rounded-xl cursor-pointer"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>Send Message to NM Team</span>
                  </button>
                </form>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export const LoginModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
}> = ({ isOpen, onClose }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
    >
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-2">
            <NMLogoMark className="w-6 h-6" />
            <h3 className="text-sm font-bold text-slate-900">
              Sign In to NM BG Remover
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            setNotice(
              'Account authentication requires connecting the backend auth service. You can use all client-side upload, validation, and preview features without an account.'
            );
          }}
          className="p-6 space-y-4 text-xs"
        >
          <p className="text-slate-500">
            AI Background Remover by NM — Access your saved presets and API keys.
          </p>

          {notice && (
            <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-blue-900 leading-relaxed">
              {notice}
            </div>
          )}

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="creator@example.com"
              className="w-full px-3.5 py-2.5 text-slate-900 bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:border-blue-600"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3.5 py-2.5 text-slate-900 bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:border-blue-600"
            />
          </div>

          <button
            type="submit"
            className="w-full py-3 px-4 font-semibold text-white bg-gradient-to-r from-[#2563EB] to-[#7C3AED] hover:from-[#1D4ED8] hover:to-[#6D28D9] rounded-xl shadow-sm transition-all cursor-pointer"
          >
            Sign In
          </button>
        </form>
      </div>
    </div>
  );
};
