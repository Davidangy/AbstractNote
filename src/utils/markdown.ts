import { HeadingItem, NoteStats } from '../types/note';

export function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');
}

export function extractWikiLinks(content: string): string[] {
  const matches = new Set<string>();
  const regex = /\[\[([^\]|]+)(?:\|[^\]]+)?\]\]/g;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(content)) !== null) {
    const target = m[1].trim();
    if (target) matches.add(target);
  }
  return Array.from(matches);
}

export function computeNoteStats(content: string): NoteStats {
  const cleanText = content
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/^\s*[-*]\s+\[[ xX]\]\s+/gm, ' ')
    .replace(/[#>*_`[\]()-]/g, ' ')
    .trim();
  const words = cleanText ? cleanText.split(/\s+/).filter(Boolean).length : 0;
  const chars = content.length;
  const readingMinutes = Math.max(1, Math.ceil(words / 210));

  const lines = content.split('\n');
  let tasksTotal = 0;
  let tasksDone = 0;
  const headings: HeadingItem[] = [];
  let inCodeBlock = false;

  lines.forEach((line, idx) => {
    if (line.trim().startsWith('```')) {
      inCodeBlock = !inCodeBlock;
      return;
    }
    if (inCodeBlock) return;

    const hMatch = /^(#{1,3})\s+(.+)$/.exec(line.trim());
    if (hMatch) {
      const level = hMatch[1].length as 1 | 2 | 3;
      const text = hMatch[2].replace(/[*_`]/g, '').trim();
      headings.push({
        id: `${slugifyHeading(text)}-${idx}`,
        level,
        text,
        line: idx,
      });
    }

    const taskMatch = /^\s*[-*]\s+\[([ xX])\]\s+/.exec(line);
    if (taskMatch) {
      tasksTotal += 1;
      if (taskMatch[1].toLowerCase() === 'x') {
        tasksDone += 1;
      }
    }
  });

  return {
    words,
    chars,
    readingMinutes,
    tasksTotal,
    tasksDone,
    wikiLinks: extractWikiLinks(content),
    headings,
  };
}

export function stripMarkdownPreview(content: string, maxLength = 155): string {
  const text = content
    .replace(/```[\s\S]*?```/g, '[código]')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^>\s*\[!\w+\]\s*/gm, '')
    .replace(/^>\s?/gm, '')
    .replace(/^\s*[-*]\s+\[[ xX]\]\s+/gm, '☐ ')
    .replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, a, b) => b || a)
    .replace(/[*_`~]/g, '')
    .replace(/\n+/g, ' ')
    .trim();
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength).trimEnd() + '…';
}

export function toggleChecklistLine(content: string, lineIndex: number): string {
  const lines = content.split('\n');
  if (lineIndex < 0 || lineIndex >= lines.length) return content;
  const line = lines[lineIndex];
  if (/^\s*[-*]\s+\[ \]/.test(line)) {
    lines[lineIndex] = line.replace(/\[ \]/, '[x]');
  } else if (/^\s*[-*]\s+\[[xX]\]/.test(line)) {
    lines[lineIndex] = line.replace(/\[[xX]\]/, '[ ]');
  }
  return lines.join('\n');
}

export function formatRelativeDate(timestamp: number): string {
  const diff = Date.now() - timestamp;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Ahora mismo';
  if (mins < 60) return `Hace ${mins} min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `Hace ${hours} h`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'Ayer';
  if (days < 7) return `Hace ${days} días`;
  return new Intl.DateTimeFormat('es-ES', {
    day: 'numeric',
    month: 'short',
  }).format(new Date(timestamp));
}

export function formatFullDate(timestamp: number): string {
  return new Intl.DateTimeFormat('es-ES', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(timestamp));
}

export function getTodayJournalTitle(): string {
  const now = new Date();
  const formatted = new Intl.DateTimeFormat('es-ES', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(now);
  return `Diario — ${formatted.charAt(0).toUpperCase() + formatted.slice(1)}`;
}
