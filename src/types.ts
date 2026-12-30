import type { Timestamp } from 'firebase/firestore';

export type CoreLanguage = 'fr' | 'en';
export type Language = CoreLanguage;

export type PageRoute =
  | 'home'
  | 'about'
  | 'services'
  | 'portfolio'
  | 'experience'
  | 'testimonials'
  | 'blog'
  | 'client'
  | 'contact'
  | 'admin';

export type CorePhotoCategory = 'interior' | 'exterior' | 'editorial' | 'fashion' | 'professional';
export type PhotoCategory = CorePhotoCategory | (string & {});
export type ServiceIconName = 'heart' | 'user' | 'sparkles' | 'package' | 'calendar' | 'video' | 'camera' | 'idcard';
export type ExperienceKind = 'experience' | 'milestone' | 'education';
export type PublicConsent = 'pending' | 'yes' | 'no';
export type NotificationKind =
  | 'photo_download'
  | 'consent_update'
  | 'promo_won'
  | 'photo_comment'
  | 'client_review';

export interface SiteProfile {
  portraitUrl: string;
  portraitPublicId: string;
  cvUrl: string;
  cvPublicId: string;
  cvFileName: string;
  bioFr: string;
  bioEn: string;
  availabilityFr: string;
  availabilityEn: string;
  updatedAt?: Timestamp | null;
}

export interface PhotoItem {
  id: string;
  titleFr: string;
  titleEn: string;
  category: PhotoCategory;
  descriptionFr: string;
  descriptionEn: string;
  locationFr: string;
  locationEn: string;
  year: string;
  imageUrl: string;
  publicId: string;
  width: number;
  height: number;
  cameraMeta: string;
  featured: boolean;
  sortOrder: number;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface ServiceItem {
  id: string;
  icon: ServiceIconName;
  titleFr: string;
  titleEn: string;
  descriptionFr: string;
  descriptionEn: string;
  deliverablesFr: string;
  deliverablesEn: string;
  sortOrder: number;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface ExperienceItem {
  id: string;
  periodFr: string;
  periodEn: string;
  titleFr: string;
  titleEn: string;
  organizationFr: string;
  organizationEn: string;
  descriptionFr: string;
  descriptionEn: string;
  kind: ExperienceKind;
  sortOrder: number;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface TestimonialItem {
  id: string;
  authorName: string;
  roleFr: string;
  roleEn: string;
  quoteFr: string;
  quoteEn: string;
  projectRef: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface ArticleItem {
  id: string;
  slug: string;
  titleFr: string;
  titleEn: string;
  excerptFr: string;
  excerptEn: string;
  contentFr: string;
  contentEn: string;
  coverUrl: string;
  coverPublicId: string;
  published: boolean;
  publishedAt?: Timestamp | null;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  serviceName: string;
  body: string;
  language: Language;
  isRead: boolean;
  createdAt?: Timestamp | null;
}

export interface AppSettings {
  puzzleEnabled: boolean;
  puzzleDiscountPercent: number;
  puzzleTimeLimitMinutes: number;
  puzzleGridSize: 3 | 4;
  clientSpaceEnabled: boolean;
  defaultAllowDownload: boolean;
  promoNoteFr: string;
  promoNoteEn: string;
  updatedAt?: Timestamp | null;
}

export interface PromoCodeRecord {
  id: string;
  code: string;
  discountPercent: number;
  elapsedSeconds: number;
  photoId: string;
  photoTitle: string;
  promoStatus: 'earned' | 'redeemed';
  createdAt?: Timestamp | null;
}

export interface ClientGallery {
  galleryId: string;
  clientName: string;
  titleFr: string;
  titleEn: string;
  messageFr: string;
  messageEn: string;
  active: boolean;
  allowDownload: boolean;
  publicConsent: PublicConsent;
  clientFeedback: string;
  consentUpdatedAt?: Timestamp | null;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface ClientGalleryAdminMeta {
  id: string;
  codeHash: string;
  accessCode: string;
  clientName: string;
  titleFr: string;
  titleEn: string;
  active: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface ClientPhotoItem {
  id: string;
  title: string;
  fileName: string;
  imageUrl: string;
  publicId: string;
  downloadCount: number;
  publicConsent: PublicConsent;
  sortOrder: number;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface AdminNotification {
  id: string;
  kind: NotificationKind;
  galleryId: string;
  clientName: string;
  photoTitle: string;
  detail: string;
  consentValue: '' | PublicConsent;
  isRead: boolean;
  createdAt?: Timestamp | null;
}

export interface ClientReviewItem {
  id: string;
  authorName: string;
  projectRef: string;
  rating: number;
  comment: string;
  language: Language;
  approved: boolean;
  createdAt?: Timestamp | null;
}

export interface PhotoCommentItem {
  id: string;
  photoId: string;
  authorName: string;
  rating: number;
  comment: string;
  createdAt?: Timestamp | null;
}

export interface ClientLockedPhoto {
  id: string;
  title: string;
  clientName: string;
  fileName: string;
  active: boolean;
  allowDownload: boolean;
  downloadCount: number;
  publicConsent: PublicConsent;
  sortOrder: number;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface ClientPhotoUnlock {
  photoId: string;
  title: string;
  clientName: string;
  fileName: string;
  imageUrl: string;
  publicId: string;
  active: boolean;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface ClientPhotoAdminRecord {
  id: string;
  codeHash: string;
  accessCode: string;
  title: string;
  clientName: string;
  fileName: string;
  imageUrl: string;
  publicId: string;
  active: boolean;
  allowDownload: boolean;
  downloadCount: number;
  publicConsent: PublicConsent;
  sortOrder: number;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface MessageReply {
  id: string;
  subject: string;
  body: string;
  sentAt?: Timestamp | null;
}

export interface SiteTheme {
  presetId: string;
  bg: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  accent: string;
  muted: string;
  text: string;
  updatedAt?: Timestamp | null;
}

export interface CustomCategory {
  id: string;
  labelFr: string;
  labelEn: string;
  sortOrder: number;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface CustomLanguageRecord {
  code: string;
  name: string;
  baseLang: CoreLanguage;
  translationsJson: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

