import type { Timestamp } from 'firebase/firestore';

export type Language = 'fr' | 'en';

export type PageRoute =
  | 'home'
  | 'about'
  | 'services'
  | 'portfolio'
  | 'experience'
  | 'testimonials'
  | 'blog'
  | 'contact'
  | 'admin';

export type PhotoCategory = 'interior' | 'exterior' | 'editorial' | 'fashion' | 'professional';
export type ServiceIconName = 'heart' | 'user' | 'sparkles' | 'package' | 'calendar' | 'video' | 'camera' | 'idcard';
export type ExperienceKind = 'experience' | 'milestone' | 'education';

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
