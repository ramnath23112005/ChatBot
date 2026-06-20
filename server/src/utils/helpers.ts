import { v4 as uuidv4 } from 'uuid';

export function generateId(): string {
  return uuidv4();
}

export function sanitizeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;');
}

export function trimMessage(content: string): string {
  return content.trim().slice(0, 4000);
}

export function isImageFile(mimeType: string): boolean {
  return ['image/jpeg', 'image/png', 'image/gif', 'image/webp'].includes(mimeType);
}

export function isAudioFile(mimeType: string): boolean {
  return ['audio/mpeg', 'audio/ogg', 'audio/wav', 'audio/webm'].includes(mimeType);
}
