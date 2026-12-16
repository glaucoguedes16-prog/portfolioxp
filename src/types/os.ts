export type Language = 'pt-BR' | 'en';

export type WindowId =
  | 'profile'
  | 'projects'
  | 'experience'
  | 'technologies'
  | 'education'
  | 'certifications'
  | 'techlab'
  | 'guestbook'
  | 'music'
  | 'calendar'
  | 'contact'
  | 'computer'
  | 'recycle';

export type WallpaperId = 'royal-horizon' | 'cyber-circuit' | 'silver-graphite';

export interface WindowState {
  id: WindowId;
  isOpen: boolean;
  isMinimized: boolean;
  isMaximized: boolean;
  zIndex: number;
  position: { x: number; y: number };
  size: { width: number; height: number };
}

export interface DesktopShortcut {
  id: WindowId;
  labelPt: string;
  labelEn: string;
  subtitlePt: string;
  subtitleEn: string;
}

export interface ExperienceItem {
  id: string;
  company: string;
  rolePt: string;
  roleEn: string;
  periodPt: string;
  periodEn: string;
  location: string;
  modalityPt: string;
  modalityEn: string;
  highlightTagPt: string;
  highlightTagEn: string;
  bulletsPt: string[];
  bulletsEn: string[];
}

export interface ProjectItem {
  id: string;
  title: string;
  categoryPt: string;
  categoryEn: string;
  statusPt: string;
  statusEn: string;
  summaryPt: string;
  summaryEn: string;
  detailsPt: string[];
  detailsEn: string[];
  technologies: string[];
  accentType: 'itsm' | 'portfolio' | 'knn' | 'cnn' | 'nlp' | 'regression';
  publicUrl?: string;
}

export interface TechCategory {
  id: string;
  titlePt: string;
  titleEn: string;
  descriptionPt: string;
  descriptionEn: string;
  items: string[];
}

export interface EducationItem {
  id: string;
  degreePt: string;
  degreeEn: string;
  institution: string;
  periodPt: string;
  periodEn: string;
  focusPt?: string;
  focusEn?: string;
}

export interface CertificationItem {
  number: number;
  institution: string;
  title: string;
  credential: string;
  domain: 'aws-cloud' | 'devops-containers' | 'infra-linux-sec' | 'programming-data' | 'ai';
}

export interface CourseItem {
  number: number;
  titleEn: string;
  titlePt: string;
}

export interface GuestbookEntry {
  id: string;
  author_name: string;
  message: string;
  status?: 'pending' | 'approved' | 'rejected';
  created_at: string;
  moderated_at?: string | null;
  ip_hash_prefix?: string | null;
  user_agent?: string | null;
}

export interface GuestbookStats {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
}

export type CuratedBand = 'Arctic Monkeys' | 'The Strokes' | 'Slipknot' | 'Queen';

export interface CuratedTrack {
  id: string;
  title: string;
  artist: CuratedBand;
  album: string;
  year: number;
  durationLabel: string;
  accentColor: string;
  spotifySearchUrl: string;
  appleMusicSearchUrl: string;
}

export interface SynthTrack {
  id: string;
  title: string;
  artist: string;
  album: string;
  durationSec: number;
  bpm: number;
  preset: 'warm-pad' | 'cyber-arp' | 'crystal-bell';
  descriptionPt: string;
  descriptionEn: string;
  notes: number[];
}
