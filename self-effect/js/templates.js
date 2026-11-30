import { BASE } from './templates-base.js';
import { PHOTO } from './templates-photo.js';
import { PAPER } from './templates-paper.js';

export const CATEGORIES = [
  { id: 'all', name: '전체' },
  { id: 'elegant', name: '우아한' },
  { id: 'modern', name: '모던' },
  { id: 'film', name: '필름·레트로' },
  { id: 'unique', name: '유니크' },
];
const ORDER = ['classic', 'whiteline', 'signature', 'arch', 'romantic', 'botanical', 'invitation', 'orbit', 'nightsky',
  'modern', 'gallery', 'magazine', 'editorial', 'calendar', 'split', 'marquee', 'sunset',
  'film', 'movie', 'polaroid', 'filmstrip', 'photobooth', 'vinyl', 'vhs',
  'ticket', 'newspaper', 'postcard', 'scrap', 'hanji', 'deco'];
const all = Object.fromEntries([...BASE, ...PHOTO, ...PAPER].map((t) => [t.id, t]));
export const TEMPLATES = Object.fromEntries(ORDER.filter((id) => all[id]).map((id) => [id, all[id]]));
