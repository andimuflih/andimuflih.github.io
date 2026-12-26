export interface CitablePublication {
  id: string;
  title: string;
  authors: string[];
  year: number;
  type:
    | 'journal-article'
    | 'conference-paper'
    | 'book'
    | 'chapter'
    | 'preprint'
    | 'thesis'
    | 'other';
  venue: string;
  volume?: string;
  issue?: string;
  pages?: string;
  doi?: string;
  url?: string;
  bibtex?: string;
}

export function isOwnerAuthor(authorName: string): boolean {
  return /muthaher/i.test(authorName);
}

export function getPublicationTypeLabel(type: CitablePublication['type']): string {
  const labels: Record<CitablePublication['type'], string> = {
    'journal-article': 'Journal Article',
    'conference-paper': 'Conference Paper',
    book: 'Book',
    chapter: 'Book Chapter',
    preprint: 'Preprint',
    thesis: 'Thesis',
    other: 'Publication',
  };
  return labels[type] ?? 'Publication';
}

function toApaAuthor(fullName: string): string {
  const cleaned = fullName.trim().replace(/\s+/g, ' ');
  if (!cleaned) return '';
  if (cleaned.includes(',')) {
    const [last, rest] = cleaned.split(',').map((s) => s.trim());
    const initials = rest
      .split(/\s+/)
      .filter(Boolean)
      .map((part) => `${part[0].toUpperCase()}.`)
      .join(' ');
    return initials ? `${last}, ${initials}` : last;
  }
  const parts = cleaned.split(' ');
  if (parts.length === 1) return parts[0];
  const last = parts[parts.length - 1];
  const initials = parts
    .slice(0, -1)
    .map((part) => `${part[0].toUpperCase()}.`)
    .join(' ');
  return `${last}, ${initials}`;
}

export function formatApaCitation(pub: CitablePublication): string {
  const formattedAuthors = pub.authors.map(toApaAuthor).filter(Boolean);
  let authorText = '';
  if (formattedAuthors.length === 1) {
    authorText = formattedAuthors[0];
  } else if (formattedAuthors.length === 2) {
    authorText = `${formattedAuthors[0]}, & ${formattedAuthors[1]}`;
  } else if (formattedAuthors.length > 2 && formattedAuthors.length <= 20) {
    authorText = `${formattedAuthors.slice(0, -1).join(', ')}, & ${formattedAuthors[formattedAuthors.length - 1]}`;
  } else if (formattedAuthors.length > 20) {
    authorText = `${formattedAuthors.slice(0, 19).join(', ')}, . . . ${formattedAuthors[formattedAuthors.length - 1]}`;
  } else {
    authorText = 'Muthaher, A. M. M.';
  }

  const venueParts: string[] = [];
  if (pub.venue) venueParts.push(pub.venue);
  if (pub.volume) {
    venueParts.push(pub.issue ? `${pub.volume}(${pub.issue})` : pub.volume);
  }
  let citation = `${authorText} (${pub.year}). ${pub.title.replace(/\.$/, '')}.`;
  if (venueParts.length) {
    citation += ` ${venueParts.join(', ')}`;
    if (pub.pages) citation += `, ${pub.pages}`;
    citation += '.';
  }
  if (pub.doi) {
    citation += ` https://doi.org/${pub.doi}`;
  } else if (pub.url) {
    citation += ` ${pub.url}`;
  }
  return citation;
}

function escapeBibtex(value: string): string {
  return value.replace(/[{}]/g, '').replace(/&/g, '\\&').trim();
}

export function buildCiteKey(pub: CitablePublication): string {
  const firstAuthor = (pub.authors[0] || 'muthaher').trim();
  const surnameSource = firstAuthor.includes(',')
    ? firstAuthor.split(',')[0]
    : firstAuthor.split(/\s+/).slice(-1)[0];
  const surname = surnameSource.toLowerCase().replace(/[^a-z0-9]/g, '') || 'author';
  const stopWords = new Set(['the', 'and', 'for', 'with', 'from', 'into', 'based', 'that', 'this', 'of', 'on', 'in', 'to', 'a', 'an']);
  const firstWord =
    pub.title
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .find((w) => w.length > 2 && !stopWords.has(w)) || 'paper';
  return `${surname}${pub.year}${firstWord}`;
}

export function formatBibtexCitation(pub: CitablePublication): string {
  if (pub.bibtex && pub.bibtex.trim()) return pub.bibtex.trim();

  const entryTypeMap: Record<CitablePublication['type'], string> = {
    'journal-article': 'article',
    'conference-paper': 'inproceedings',
    book: 'book',
    chapter: 'incollection',
    preprint: 'misc',
    thesis: 'mastersthesis',
    other: 'misc',
  };
  const entryType = entryTypeMap[pub.type] ?? 'misc';
  const key = buildCiteKey(pub);
  const fields: string[] = [
    `  author  = {${pub.authors.map(escapeBibtex).join(' and ')}}`,
    `  title   = {${escapeBibtex(pub.title)}}`,
    `  year    = {${pub.year}}`,
  ];

  if (pub.venue) {
    const fieldName = entryType === 'inproceedings' ? 'booktitle' : 'journal';
    fields.push(`  ${fieldName.padEnd(7)} = {${escapeBibtex(pub.venue)}}`);
  }
  if (pub.volume) fields.push(`  volume  = {${escapeBibtex(pub.volume)}}`);
  if (pub.issue) fields.push(`  number  = {${escapeBibtex(pub.issue)}}`);
  if (pub.pages) fields.push(`  pages   = {${escapeBibtex(pub.pages)}}`);
  if (pub.doi) {
    fields.push(`  doi     = {${pub.doi.trim()}}`);
    fields.push(`  url     = {https://doi.org/${pub.doi.trim()}}`);
  } else if (pub.url) {
    fields.push(`  url     = {${pub.url.trim()}}`);
  }

  return `@${entryType}{${key},\n${fields.join(',\n')}\n}`;
}
