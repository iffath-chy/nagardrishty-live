// Values must match the backend (docs/API_CONTRACT.md).
export const CATEGORIES = [
  'Road Damage',
  'Waste Management',
  'Streetlight',
  'Waterlogging',
  'Drainage',
  'Public Safety',
  'Footpath & Accessibility',
  'Other',
];

export const STATUSES = ['submitted', 'under_review', 'in_progress', 'resolved', 'rejected'];

export const STATUS_LABELS = {
  submitted: 'Reported',
  under_review: 'Under review',
  in_progress: 'In progress',
  resolved: 'Resolved',
  rejected: 'Rejected',
};

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

// Default map centre (Sylhet, as used on the landing page)
export const DEFAULT_CENTER = [24.8949, 91.8687];

export function validateImage(file) {
  if (!file) return '';
  if (!IMAGE_TYPES.includes(file.type)) return 'Only JPEG, PNG and WEBP images are allowed.';
  if (file.size > MAX_IMAGE_BYTES) return 'Image must be 5 MB or smaller.';
  return '';
}

export function formatDate(value) {
  if (!value) return '';
  return new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}
