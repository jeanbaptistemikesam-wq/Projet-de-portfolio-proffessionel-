import type { AppSettings, ExperienceItem, PhotoCategory, PhotoItem, ServiceItem, SiteTheme } from '../types';

export const DEFAULT_APP_SETTINGS: AppSettings = {
  puzzleEnabled: true,
  puzzleDiscountPercent: 10,
  puzzleTimeLimitMinutes: 3,
  puzzleGridSize: 4,
  clientSpaceEnabled: true,
  defaultAllowDownload: true,
  promoNoteFr: 'Mentionnez votre code lors de votre demande de devis pour appliquer la réduction.',
  promoNoteEn: 'Include your code in your quote request to apply the discount.',
};

export const DEFAULT_SITE_THEME: SiteTheme = {
  presetId: 'emerald-dark',
  bg: '#0A0A0A',
  surface: '#051F20',
  surfaceAlt: '#0B2B26',
  border: '#163832',
  accent: '#235347',
  muted: '#8EB69B',
  text: '#DAF1DE',
};

export interface ThemePreset extends Omit<SiteTheme, 'updatedAt'> {
  labelFr: string;
  labelEn: string;
}

export const THEME_PRESETS: ThemePreset[] = [
  {
    ...DEFAULT_SITE_THEME,
    labelFr: 'Émeraude sombre (original)',
    labelEn: 'Dark Emerald (original)',
  },
  {
    presetId: 'obsidian-gold',
    labelFr: 'Noir & Or',
    labelEn: 'Obsidian & Gold',
    bg: '#0B0B0C',
    surface: '#151412',
    surfaceAlt: '#1E1B16',
    border: '#2E2920',
    accent: '#8A6A2F',
    muted: '#C8B282',
    text: '#F6EFE0',
  },
  {
    presetId: 'midnight-blue',
    labelFr: 'Bleu nuit',
    labelEn: 'Midnight Blue',
    bg: '#070B12',
    surface: '#0D1524',
    surfaceAlt: '#121E33',
    border: '#1E2F4A',
    accent: '#2B4C7E',
    muted: '#93B4DC',
    text: '#E4EEF9',
  },
  {
    presetId: 'warm-slate',
    labelFr: 'Ardoise & Terracotta',
    labelEn: 'Slate & Terracotta',
    bg: '#100E0D',
    surface: '#191513',
    surfaceAlt: '#241D1A',
    border: '#352A25',
    accent: '#8B4A32',
    muted: '#CFA795',
    text: '#F4EAE5',
  },
  {
    presetId: 'charcoal-silver',
    labelFr: 'Charbon & Argent',
    labelEn: 'Charcoal & Silver',
    bg: '#0C0C0D',
    surface: '#161618',
    surfaceAlt: '#1F1F22',
    border: '#2F2F35',
    accent: '#4B4B55',
    muted: '#A8A8B3',
    text: '#EFEFF2',
  },
];

export const IDENTITY = {
  fullName: 'JeanBaptiste Mike Sam',
  shortName: 'Mike Sam',
  email: 'Jeanbaptistemikesam@gmail.com',
  phoneDisplay: '+509 5571 9878',
  phoneHref: 'tel:+50955719878',
  locationFr: 'Gonaïves, Haïti',
  locationEn: 'Gonaïves, Haiti',
  instagramHandle: '@Mike.MJ05',
  instagramUrl: 'https://www.instagram.com/Mike.MJ05',
  facebookName: 'Mike JeanBaptiste',
  facebookUrl: 'https://www.facebook.com/search/top?q=Mike%20JeanBaptiste',
  bioFr:
    "J'ai grandi en regardant mon père exercer ce métier fascinant. Modèle et mannequin, j'ai ensuite développé une véritable obsession : passer de l'autre côté de la caméra. D'abord autodidacte, j'ai acquis de l'expérience comme assistant de photographes reconnus. Depuis deux ans, je travaille à mon compte.",
  bioEn:
    'I grew up watching my father practice this fascinating craft. Having worked as a model, I soon developed a genuine obsession with stepping behind the camera. First self-taught, I gained field experience assisting recognized photographers. For the past two years, I have been working independently.',
};

export const PHOTO_CATEGORIES: PhotoCategory[] = [
  'interior',
  'exterior',
  'editorial',
  'fashion',
  'professional',
];

export const OFFICIAL_PORTRAIT_URL = '/assets/aistudio/IMG_20261221_153032_8952fb7c.jpg';

// Real photographs provided directly by JeanBaptiste Mike Sam (no invented client credits, dates, or EXIF)
export const DEFAULT_PHOTOS: PhotoItem[] = [
  {
    id: 'photo-01-editorial',
    titleFr: 'Image 01 — Éditorial',
    titleEn: 'Image 01 — Editorial',
    category: 'editorial',
    descriptionFr: 'Portrait éditorial en studio, éclairage latéral chaud et contraste marqué.',
    descriptionEn: 'Studio editorial portrait with warm side lighting and sculpted contrast.',
    locationFr: '',
    locationEn: '',
    year: '',
    imageUrl: '/assets/aistudio/IMG_20261130_151344_22399e3f.jpg',
    publicId: '',
    width: 0,
    height: 0,
    cameraMeta: '',
    featured: true,
    sortOrder: 1,
  },
  {
    id: 'photo-02-interior',
    titleFr: 'Image 02 — Intérieur',
    titleEn: 'Image 02 — Interior',
    category: 'interior',
    descriptionFr: 'Portrait réalisé en intérieur dans une atmosphère douce et lumineuse.',
    descriptionEn: 'Indoor portrait captured in soft, warm ambient light.',
    locationFr: '',
    locationEn: '',
    year: '',
    imageUrl: '/assets/aistudio/IMG_20261223_223923_9b055f4e.jpg',
    publicId: '',
    width: 0,
    height: 0,
    cameraMeta: '',
    featured: true,
    sortOrder: 2,
  },
  {
    id: 'photo-03-fashion',
    titleFr: 'Image 03 — Mode',
    titleEn: 'Image 03 — Fashion',
    category: 'fashion',
    descriptionFr: 'Série mode minimaliste en studio sur fond clair.',
    descriptionEn: 'Minimalist studio fashion portrait against a clean light backdrop.',
    locationFr: '',
    locationEn: '',
    year: '',
    imageUrl: '/assets/aistudio/jpeg_image_180ac802.jpg',
    publicId: '',
    width: 0,
    height: 0,
    cameraMeta: '',
    featured: true,
    sortOrder: 3,
  },
  {
    id: 'photo-04-exterior',
    titleFr: 'Image 04 — Extérieur',
    titleEn: 'Image 04 — Exterior',
    category: 'exterior',
    descriptionFr: 'Portrait en extérieur dans un cadre végétal lumineux.',
    descriptionEn: 'Outdoor portrait set against vibrant tropical greenery.',
    locationFr: '',
    locationEn: '',
    year: '',
    imageUrl: '/assets/aistudio/miss_photo_10_9d9a768a.jpg',
    publicId: '',
    width: 0,
    height: 0,
    cameraMeta: '',
    featured: true,
    sortOrder: 4,
  },
  {
    id: 'photo-05-exterior',
    titleFr: 'Image 05 — Extérieur',
    titleEn: 'Image 05 — Exterior',
    category: 'exterior',
    descriptionFr: 'Portrait en extérieur, lumière naturelle douce et feuillage tropical.',
    descriptionEn: 'Outdoor portrait with soft natural light and lush tropical foliage.',
    locationFr: '',
    locationEn: '',
    year: '',
    imageUrl: '/assets/aistudio/miss_photo_8_51d31cf2.jpg',
    publicId: '',
    width: 0,
    height: 0,
    cameraMeta: '',
    featured: true,
    sortOrder: 5,
  },
  {
    id: 'photo-06-exterior',
    titleFr: 'Image 06 — Extérieur',
    titleEn: 'Image 06 — Exterior',
    category: 'exterior',
    descriptionFr: 'Portrait de graduation en extérieur en lumière naturelle.',
    descriptionEn: 'Outdoor graduation portrait captured in natural daylight.',
    locationFr: '',
    locationEn: '',
    year: '',
    imageUrl: '/assets/aistudio/miss_photo_1_1d38d0a0.jpg',
    publicId: '',
    width: 0,
    height: 0,
    cameraMeta: '',
    featured: true,
    sortOrder: 6,
  },
  {
    id: 'photo-07-interior',
    titleFr: 'Image 07 — Intérieur',
    titleEn: 'Image 07 — Interior',
    category: 'interior',
    descriptionFr: 'Portrait en intérieur, lumière naturelle douce et tons chauds.',
    descriptionEn: 'Indoor portrait in soft natural light with warm tones.',
    locationFr: '',
    locationEn: '',
    year: '',
    imageUrl: '/assets/aistudio/IMG_20261223_225059_a8f24f27.jpg',
    publicId: '',
    width: 0,
    height: 0,
    cameraMeta: '',
    featured: false,
    sortOrder: 7,
  },
  {
    id: 'photo-08-interior',
    titleFr: 'Image 08 — Intérieur',
    titleEn: 'Image 08 — Interior',
    category: 'interior',
    descriptionFr: 'Portrait en pied réalisé en intérieur avec éclairage ambiant indirect.',
    descriptionEn: 'Full-length indoor portrait lit by soft indirect ambient lighting.',
    locationFr: '',
    locationEn: '',
    year: '',
    imageUrl: '/assets/aistudio/IMG_20261224_144656_57a567bc.jpg',
    publicId: '',
    width: 0,
    height: 0,
    cameraMeta: '',
    featured: false,
    sortOrder: 8,
  },
];

// Strictly factual default services matching the brief (zero invented prices or packages)
export const DEFAULT_SERVICES: Omit<ServiceItem, 'createdAt' | 'updatedAt'>[] = [
  {
    id: 'default-wedding',
    icon: 'heart',
    titleFr: 'Mariage',
    titleEn: 'Wedding',
    descriptionFr:
      'Reportage attentif des préparatifs, de la cérémonie et des moments partagés, dans une esthétique sobre et intemporelle.',
    descriptionEn:
      'Attentive coverage of preparations, ceremony, and shared moments with a restrained and timeless aesthetic.',
    deliverablesFr: 'Devis établi selon la durée et le lieu.',
    deliverablesEn: 'Quote tailored to duration and location.',
    sortOrder: 1,
  },
  {
    id: 'default-portrait',
    icon: 'user',
    titleFr: 'Portrait',
    titleEn: 'Portrait',
    descriptionFr:
      'Séances individuelles ou artistiques en intérieur comme en extérieur, centrées sur la lumière naturelle et la présence du sujet.',
    descriptionEn:
      'Individual or artistic sessions indoors or outdoors, focused on natural light and subject presence.',
    deliverablesFr: 'Devis établi selon le nombre de tenues et le lieu.',
    deliverablesEn: 'Quote tailored to looks and location.',
    sortOrder: 2,
  },
  {
    id: 'default-fashion-editorial',
    icon: 'sparkles',
    titleFr: 'Mode et éditorial',
    titleEn: 'Fashion & Editorial',
    descriptionFr:
      'Direction visuelle, lookbooks et séries éditoriales pour créateurs, magazines et talents, nourris par mon parcours de mannequin.',
    descriptionEn:
      'Visual direction, lookbooks, and editorial series for designers, magazines, and talent, informed by my modeling background.',
    deliverablesFr: 'Devis établi selon la production et l’équipe.',
    deliverablesEn: 'Quote tailored to production scope and crew.',
    sortOrder: 3,
  },
  {
    id: 'default-product',
    icon: 'package',
    titleFr: 'Produit',
    titleEn: 'Product',
    descriptionFr:
      'Mises en scène précises et soignées pour valoriser les textures, les volumes et l’identité de vos créations commerciales.',
    descriptionEn:
      'Clean, deliberate staging designed to highlight the textures, form, and identity of your commercial products.',
    deliverablesFr: 'Devis établi selon le volume de références.',
    deliverablesEn: 'Quote tailored to the number of items.',
    sortOrder: 4,
  },
  {
    id: 'default-event',
    icon: 'calendar',
    titleFr: 'Événement',
    titleEn: 'Event',
    descriptionFr:
      'Couverture discrète d’événements culturels, professionnels ou privés afin de restituer l’atmosphère et les temps forts.',
    descriptionEn:
      'Discreet coverage of cultural, corporate, or private events capturing atmosphere and defining moments.',
    deliverablesFr: 'Devis établi selon la durée et les besoins de livraison.',
    deliverablesEn: 'Quote tailored to duration and delivery needs.',
    sortOrder: 5,
  },
  {
    id: 'default-video',
    icon: 'video',
    titleFr: 'Vidéo',
    titleEn: 'Video',
    descriptionFr:
      'Capsules visuelles, portraits filmés et contenus éditoriaux en mouvement réalisés avec le même soin porté au cadre et à la lumière.',
    descriptionEn:
      'Visual reels, filmed portraits, and editorial motion content crafted with the same discipline for framing and light.',
    deliverablesFr: 'Devis établi selon le format et le montage.',
    deliverablesEn: 'Quote tailored to format and editing scope.',
    sortOrder: 6,
  },
  {
    id: 'default-professional-photo',
    icon: 'idcard',
    titleFr: 'Photo professionnelle',
    titleEn: 'Professional Photo',
    descriptionFr:
      'Portraits nets, éclairés et conformes pour CV, dossiers de candidature, pièces d’identité et passeports.',
    descriptionEn:
      'Clean, well-lit, compliant portraits designed for CVs, job applications, ID cards, and passports.',
    deliverablesFr: 'CV, candidature, identité et passeport — devis selon le format.',
    deliverablesEn: 'CV, applications, ID & passport — quote tailored to format.',
    sortOrder: 7,
  },
];

// Strictly derived from the user's biography — zero invented schools, diplomas, or dates
export const DEFAULT_EXPERIENCE: Omit<ExperienceItem, 'createdAt' | 'updatedAt'>[] = [
  {
    id: 'bio-independent',
    periodFr: 'Depuis deux ans',
    periodEn: 'Past two years',
    titleFr: 'Photographe indépendant',
    titleEn: 'Independent Photographer',
    organizationFr: 'Gonaïves, Haïti',
    organizationEn: 'Gonaïves, Haiti',
    descriptionFr:
      'Activité à mon compte couvrant la photographie intérieure, extérieure, éditoriale et mode, ainsi que les commandes de portrait, mariage, produit, événement et vidéo.',
    descriptionEn:
      'Independent practice spanning interior, exterior, editorial, and fashion photography alongside wedding, portrait, product, event, and video commissions.',
    kind: 'experience',
    sortOrder: 1,
  },
  {
    id: 'bio-assistant',
    periodFr: 'Expérience de terrain',
    periodEn: 'Field Experience',
    titleFr: 'Assistant de photographes reconnus',
    titleEn: 'Assistant to Recognized Photographers',
    organizationFr: 'Productions photographiques',
    organizationEn: 'Photography Productions',
    descriptionFr:
      'Apprentissage pratique sur le terrain aux côtés de photographes établis : maîtrise de la lumière, rythme des séances et rigueur de plateau.',
    descriptionEn:
      'Hands-on training alongside established photographers, refining lighting control, session pacing, and on-set discipline.',
    kind: 'experience',
    sortOrder: 2,
  },
  {
    id: 'bio-autodidact',
    periodFr: 'Débuts derrière l’objectif',
    periodEn: 'Early Years Behind the Lens',
    titleFr: 'Apprentissage autodidacte',
    titleEn: 'Self-Taught Practice',
    organizationFr: 'Démarche personnelle',
    organizationEn: 'Independent Study',
    descriptionFr:
      'Transition progressive de l’autre côté de la caméra par l’observation, l’expérimentation technique et la recherche d’un regard personnel.',
    descriptionEn:
      'Deliberate transition behind the camera through observation, technical experimentation, and the development of a personal visual language.',
    kind: 'milestone',
    sortOrder: 3,
  },
  {
    id: 'bio-model',
    periodFr: 'Parcours initial',
    periodEn: 'Earlier Background',
    titleFr: 'Modèle & mannequin',
    titleEn: 'Model',
    organizationFr: 'Mode & image',
    organizationEn: 'Fashion & Image',
    descriptionFr:
      'Expérience devant l’objectif ayant façonné ma compréhension des postures, de la direction de modèle et de la lumière sur le visage.',
    descriptionEn:
      'Experience in front of the camera that shaped my understanding of posing, subject direction, and light across facial structure.',
    kind: 'milestone',
    sortOrder: 4,
  },
  {
    id: 'bio-heritage',
    periodFr: 'Origines',
    periodEn: 'Origins',
    titleFr: 'Sensibilisation familiale à la photographie',
    titleEn: 'Family Introduction to Photography',
    organizationFr: 'Transmission paternelle',
    organizationEn: 'Following My Father’s Craft',
    descriptionFr:
      "J'ai grandi en regardant mon père exercer le métier de photographe, ce qui a fait naître un intérêt durable pour l'image.",
    descriptionEn:
      'Growing up watching my father work as a photographer sparked a lasting devotion to image-making.',
    kind: 'milestone',
    sortOrder: 5,
  },
];
