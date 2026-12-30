import type { CoreLanguage, CustomCategory, CustomLanguageRecord, Language, PhotoCategory } from '../types';

export const CATEGORY_LABELS: Record<string, Record<CoreLanguage, string>> = {
  all: { fr: 'Tout', en: 'All' },
  interior: { fr: 'Intérieur', en: 'Interior' },
  exterior: { fr: 'Extérieur', en: 'Exterior' },
  editorial: { fr: 'Éditorial', en: 'Editorial' },
  fashion: { fr: 'Mode', en: 'Fashion' },
  professional: { fr: 'Photo professionnelle', en: 'Professional Photo' },
};

export function getCategoryLabel(
  category: PhotoCategory | 'all',
  lang: Language,
  customCategories: CustomCategory[] = []
): string {
  const core = CATEGORY_LABELS[category];
  if (core) return core[lang];
  const custom = customCategories.find((c) => c.id === category);
  if (custom) return lang === 'fr' ? custom.labelFr : custom.labelEn;
  return category;
}

export const UI_TEXT = {
  fr: {
    brandRole: 'Photographe · Intérieur, Extérieur, Éditorial & Mode',
    nav: {
      home: 'Accueil',
      about: 'À propos',
      services: 'Services',
      portfolio: 'Portfolio',
      experience: 'Parcours',
      testimonials: 'Témoignages',
      blog: 'Blog',
      client: 'Espace client',
      contact: 'Contact',
      admin: 'Admin',
      quote: 'Demander un devis',
    },
    hero: {
      location: 'Gonaïves, Haïti',
      lead: 'Photographie intérieure, extérieure, éditoriale et mode — une approche sobre et attentive de la lumière, du cadre et de la présence.',
      ctaPrimary: 'Demander un devis',
      ctaSecondary: 'Voir le portfolio',
      portraitSlotTitle: 'Portrait officiel à venir',
      portraitSlotDesc: 'Emplacement réservé au portrait de JeanBaptiste Mike Sam (ajout via l’administration).',
    },
    sections: {
      servicesTitle: 'Services',
      servicesSubtitle: 'Sept domaines d’intervention. Chaque projet fait l’objet d’un devis sur mesure, sans tarif générique.',
      viewAllServices: 'Découvrir les services',
      portfolioTitle: 'Portfolio',
      portfolioSubtitle:
        'Séries photographiques classées par discipline : intérieur, extérieur, éditorial, mode et photo professionnelle (CV, candidature, identité, passeport).',
      professionalNote:
        'Photo professionnelle : portraits conformes et soignés pour CV, dossier de candidature, pièce d’identité et passeport.',
      viewAllPortfolio: 'Explorer la galerie',
      emptyGalleryTitle: 'Galerie en cours de constitution',
      emptyGalleryDesc:
        'Aucune photographie n’a encore été publiée dans cette sélection. Les séries authentiques seront ajoutées via Cloudinary depuis l’administration.',
      emptyCategoryDesc:
        'Aucune photographie n’a encore été ajoutée dans la catégorie sélectionnée.',
      aboutTitle: 'À propos',
      aboutLead: 'Passer de l’autre côté de la caméra.',
      downloadCv: 'Télécharger le CV',
      experienceTitle: 'Parcours',
      experienceSubtitle:
        'Étapes issues de mon histoire personnelle et professionnelle. Aucun diplôme ni titre n’est affiché tant qu’il n’a pas été ajouté.',
      educationEmptyNote:
        'Formations et diplômes : emplacement vide — aucun titre inventé. Ajoutez-les depuis l’espace d’administration.',
      testimonialsTitle: 'Témoignages',
      testimonialsSubtitle: 'Retours vérifiés de clients et collaborateurs.',
      blogTitle: 'Blog',
      blogSubtitle: 'Notes de terrain, coulisses et réflexions autour de la photographie.',
      readArticle: 'Lire l’article',
      backToBlog: 'Retour au blog',
      contactTitle: 'Contact',
      contactSubtitle: 'Parlez-moi de votre projet, de votre date et du lieu. Réponse directe par e-mail ou téléphone.',
    },
    serviceCta: 'Demander un devis',
    contactForm: {
      nameLabel: 'Nom complet',
      namePlaceholder: 'Votre nom',
      emailLabel: 'Adresse e-mail',
      emailPlaceholder: 'vous@exemple.com',
      subjectLabel: 'Sujet',
      subjectPlaceholder: 'Ex. Demande de devis mariage',
      serviceLabel: 'Service concerné (optionnel)',
      serviceNone: 'Préciser plus tard',
      messageLabel: 'Message',
      messagePlaceholder: 'Décrivez votre projet, le lieu, la date envisagée...',
      submit: 'Envoyer le message',
      sending: 'Enregistrement en cours...',
      successTitle: 'Message enregistré',
      successBody:
        'Votre demande a bien été sauvegardée. Je vous répondrai dès que possible à l’adresse indiquée.',
      errorGeneric: 'Impossible d’enregistrer le message pour le moment. Vérifiez votre connexion et réessayez.',
      errorValidation: 'Veuillez vérifier les champs indiqués ci-dessous.',
      errorCooldown: 'Veuillez patienter quelques secondes avant de renvoyer un message.',
      errorTooFast: 'Envoi trop rapide détecté. Merci de réessayer.',
      directDetails: 'Coordonnées directes',
      emailLabelDirect: 'E-mail',
      phoneLabelDirect: 'Téléphone',
      locationLabelDirect: 'Ville',
      socialLabelDirect: 'Réseaux',
    },
    lightbox: {
      close: 'Fermer',
      prev: 'Photo précédente',
      next: 'Photo suivante',
    },
    portfolioDeck: {
      heading: 'Aperçu séquentiel',
      nextHint: 'Photo suivante',
      prevHint: 'Précédente',
      expand: 'Plein écran',
      clickToAdvance: 'Cliquer pour voir la suivante',
      upNext: 'À suivre',
    },
    audioBar: {
      toggle: 'Ambiance Coldplay',
      title: 'Coldplay',
      subtitle: 'Lecture officielle via Spotify',
      minimize: 'Réduire le lecteur',
      close: 'Fermer le lecteur',
      openExternal: 'Ouvrir sur Spotify',
    },
    footer: {
      rights: 'Tous droits réservés.',
      location: 'Gonaïves, Haïti',
      adminLink: 'Administration',
    },
    admin: {
      title: 'Administration du portfolio',
      subtitle: 'Accès strictement réservé au compte administrateur autorisé.',
      signInButton: 'Se connecter avec Google',
      signOut: 'Se déconnecter',
      unauthorizedTitle: 'Accès refusé',
      unauthorizedBody:
        'Ce compte Google n’est pas autorisé à administrer ce portfolio. Déconnectez-vous et utilisez le compte administrateur principal.',
      tabs: {
        photos: 'Photos',
        services: 'Services',
        experience: 'Parcours',
        testimonials: 'Témoignages',
        articles: 'Blog',
        profile: 'Portrait & CV',
        clientSpace: 'Espace client',
        notifications: 'Notifications',
        messages: 'Messages',
        settings: 'Paramètres',
        themeLang: 'Thème & Langues',
      },
      cloudinaryReady: 'Cloudinary connecté (envoi signé côté serveur actif).',
      cloudinaryMissing:
        'Variables Cloudinary manquantes côté serveur (CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET). Configurez-les dans l’environnement pour activer l’envoi direct.',
    },
  },
  en: {
    brandRole: 'Photographer · Interior, Exterior, Editorial & Fashion',
    nav: {
      home: 'Home',
      about: 'About',
      services: 'Services',
      portfolio: 'Portfolio',
      experience: 'Journey',
      testimonials: 'Testimonials',
      blog: 'Blog',
      client: 'Client Space',
      contact: 'Contact',
      admin: 'Admin',
      quote: 'Request a Quote',
    },
    hero: {
      location: 'Gonaïves, Haiti',
      lead: 'Interior, exterior, editorial, and fashion photography — a restrained, attentive approach to light, framing, and presence.',
      ctaPrimary: 'Request a Quote',
      ctaSecondary: 'View Portfolio',
      portraitSlotTitle: 'Official portrait forthcoming',
      portraitSlotDesc: 'Reserved frame for JeanBaptiste Mike Sam’s portrait (upload via Admin).',
    },
    sections: {
      servicesTitle: 'Services',
      servicesSubtitle: 'Seven disciplines. Every commission is quoted individually — no generic price list.',
      viewAllServices: 'Explore Services',
      portfolioTitle: 'Portfolio',
      portfolioSubtitle:
        'Photographic series organized by discipline: interior, exterior, editorial, fashion, and professional photos (CV, applications, ID, passport).',
      professionalNote:
        'Professional photos: clean, compliant portraits tailored for CVs, job applications, ID cards, and passports.',
      viewAllPortfolio: 'Open Gallery',
      emptyGalleryTitle: 'Gallery in preparation',
      emptyGalleryDesc:
        'No photographs have been published yet. Authentic work will be uploaded to Cloudinary through the admin dashboard.',
      emptyCategoryDesc: 'No photographs have been added to the selected category yet.',
      aboutTitle: 'About',
      aboutLead: 'Stepping behind the camera.',
      downloadCv: 'Download CV',
      experienceTitle: 'Journey',
      experienceSubtitle:
        'Milestones grounded in my personal and professional story. No diplomas or credentials appear unless explicitly added.',
      educationEmptyNote:
        'Education & diplomas: open slot — no invented credentials. Add them anytime from the admin dashboard.',
      testimonialsTitle: 'Testimonials',
      testimonialsSubtitle: 'Verified notes from clients and collaborators.',
      blogTitle: 'Blog',
      blogSubtitle: 'Field notes, behind-the-scenes stories, and reflections on photography.',
      readArticle: 'Read article',
      backToBlog: 'Back to blog',
      contactTitle: 'Contact',
      contactSubtitle: 'Share your project scope, target date, and location. Direct reply by email or phone.',
    },
    serviceCta: 'Request a Quote',
    contactForm: {
      nameLabel: 'Full name',
      namePlaceholder: 'Your name',
      emailLabel: 'Email address',
      emailPlaceholder: 'you@example.com',
      subjectLabel: 'Subject',
      subjectPlaceholder: 'E.g. Wedding quote inquiry',
      serviceLabel: 'Service (optional)',
      serviceNone: 'Decide later',
      messageLabel: 'Message',
      messagePlaceholder: 'Tell me about your project, location, and preferred date...',
      submit: 'Send Message',
      sending: 'Saving message...',
      successTitle: 'Message saved',
      successBody:
        'Your inquiry has been securely stored. I will reply as soon as possible at the address provided.',
      errorGeneric: 'Unable to save your message right now. Please check your connection and try again.',
      errorValidation: 'Please review the highlighted fields below.',
      errorCooldown: 'Please wait a few seconds before sending another message.',
      errorTooFast: 'Submission was too fast. Please try again.',
      directDetails: 'Direct contact',
      emailLabelDirect: 'Email',
      phoneLabelDirect: 'Phone',
      locationLabelDirect: 'Location',
      socialLabelDirect: 'Social',
    },
    lightbox: {
      close: 'Close',
      prev: 'Previous photo',
      next: 'Next photo',
    },
    portfolioDeck: {
      heading: 'Sequential preview',
      nextHint: 'Next photo',
      prevHint: 'Previous',
      expand: 'Full screen',
      clickToAdvance: 'Click to advance',
      upNext: 'Up next',
    },
    audioBar: {
      toggle: 'Coldplay Soundtrack',
      title: 'Coldplay',
      subtitle: 'Official stream via Spotify',
      minimize: 'Minimize player',
      close: 'Close player',
      openExternal: 'Open on Spotify',
    },
    footer: {
      rights: 'All rights reserved.',
      location: 'Gonaïves, Haiti',
      adminLink: 'Admin',
    },
    admin: {
      title: 'Portfolio Administration',
      subtitle: 'Access strictly restricted to the authorized administrator account.',
      signInButton: 'Sign in with Google',
      signOut: 'Sign out',
      unauthorizedTitle: 'Access denied',
      unauthorizedBody:
        'This Google account is not authorized to manage this portfolio. Please sign out and switch to the primary admin account.',
      tabs: {
        photos: 'Photos',
        services: 'Services',
        experience: 'Journey',
        testimonials: 'Testimonials',
        articles: 'Blog',
        profile: 'Portrait & CV',
        clientSpace: 'Client Space',
        notifications: 'Notifications',
        messages: 'Messages',
        settings: 'Settings',
        themeLang: 'Theme & Languages',
      },
      cloudinaryReady: 'Cloudinary connected (server-signed uploads active).',
      cloudinaryMissing:
        'Cloudinary environment variables are missing on the server (CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET). Configure them to enable direct uploads.',
    },
  },
} as const;

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export type UiTextShape = typeof UI_TEXT.fr;

function deepClonePlain(obj: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (FORBIDDEN_KEYS.has(k)) continue;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      out[k] = deepClonePlain(v as Record<string, unknown>);
    } else if (typeof v === 'string') {
      out[k] = v;
    }
  }
  return out;
}

/**
 * Produces a downloadable JSON template matching UI_TEXT keys so the admin can translate into any language.
 */
export function buildLanguageTemplate(baseLang: CoreLanguage): string {
  const payload = {
    code: 'ht',
    name: 'Kreyòl Ayisyen',
    baseLang,
    strings: deepClonePlain(UI_TEXT[baseLang] as unknown as Record<string, unknown>),
  };
  return JSON.stringify(payload, null, 2);
}

/**
 * Strictly validates and sanitizes an imported JSON translation object against UI_TEXT leaf keys.
 * Returns sanitized JSON string of overridden strings plus count of accepted keys.
 */
export function sanitizeLanguageOverrides(
  rawObj: unknown,
  baseLang: CoreLanguage
): { sanitized: Record<string, unknown>; keyCount: number } {
  const source =
    rawObj && typeof rawObj === 'object' && !Array.isArray(rawObj)
      ? ((rawObj as Record<string, unknown>).strings &&
        typeof (rawObj as Record<string, unknown>).strings === 'object' &&
        !Array.isArray((rawObj as Record<string, unknown>).strings)
          ? ((rawObj as Record<string, unknown>).strings as Record<string, unknown>)
          : (rawObj as Record<string, unknown>))
      : {};

  let keyCount = 0;

  function pickAllowed(
    templateNode: Record<string, unknown>,
    candidateNode: Record<string, unknown>
  ): Record<string, unknown> {
    const clean: Record<string, unknown> = {};
    for (const [k, tmplVal] of Object.entries(templateNode)) {
      if (FORBIDDEN_KEYS.has(k)) continue;
      if (!(k in candidateNode)) continue;
      const candVal = candidateNode[k];
      if (typeof tmplVal === 'string' && typeof candVal === 'string') {
        const trimmed = candVal.trim().slice(0, 400);
        if (trimmed) {
          clean[k] = trimmed;
          keyCount += 1;
        }
      } else if (
        tmplVal &&
        typeof tmplVal === 'object' &&
        !Array.isArray(tmplVal) &&
        candVal &&
        typeof candVal === 'object' &&
        !Array.isArray(candVal)
      ) {
        const nested = pickAllowed(
          tmplVal as Record<string, unknown>,
          candVal as Record<string, unknown>
        );
        if (Object.keys(nested).length > 0) {
          clean[k] = nested;
        }
      }
    }
    return clean;
  }

  const sanitized = pickAllowed(UI_TEXT[baseLang] as unknown as Record<string, unknown>, source);
  return { sanitized, keyCount };
}

export function resolveActiveUiOverrides(
  activeLangCode: string,
  customLanguages: CustomLanguageRecord[]
): { baseLang: CoreLanguage; navOverrides: Partial<Record<keyof UiTextShape['nav'], string>> } {
  if (activeLangCode === 'fr' || activeLangCode === 'en') {
    return { baseLang: activeLangCode, navOverrides: {} };
  }
  const found = customLanguages.find((l) => l.code === activeLangCode);
  if (!found) return { baseLang: 'fr', navOverrides: {} };
  try {
    const parsed = JSON.parse(found.translationsJson) as Record<string, unknown>;
    const navObj =
      parsed.nav && typeof parsed.nav === 'object' && !Array.isArray(parsed.nav)
        ? (parsed.nav as Partial<Record<keyof UiTextShape['nav'], string>>)
        : {};
    return { baseLang: found.baseLang, navOverrides: navObj };
  } catch {
    return { baseLang: found.baseLang, navOverrides: {} };
  }
}

export function getCustomTextValue(
  activeLangCode: string,
  customLanguages: CustomLanguageRecord[],
  section: 'nav' | 'hero' | 'sections' | 'footer',
  key: string,
  fallback: string
): string {
  if (activeLangCode === 'fr' || activeLangCode === 'en') return fallback;
  const found = customLanguages.find((l) => l.code === activeLangCode);
  if (!found) return fallback;
  try {
    const parsed = JSON.parse(found.translationsJson) as Record<string, unknown>;
    const sec = parsed[section];
    if (sec && typeof sec === 'object' && !Array.isArray(sec)) {
      const val = (sec as Record<string, unknown>)[key];
      if (typeof val === 'string' && val.trim()) return val;
    }
  } catch {
    // Ignore malformed JSON
  }
  return fallback;
}
