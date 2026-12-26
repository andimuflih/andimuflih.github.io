#!/usr/bin/env node
/**
 * Multi-source academic publications sync script.
 * Sources (official, zero-scraping):
 *   1. ORCID Public API v3.0 (0009-0002-0341-886X)
 *   2. OpenAlex API (Author A5116971769 — citations + OA PDFs + abstracts)
 *   3. Local BibTeX exports in src/data/imports/*.bib (e.g. Google Scholar export)
 *   4. CrossRef API metadata enrichment for DOI entries (volume/issue/pages/authors)
 *
 * Usage:
 *   node scripts/sync-publications.mjs
 *   node scripts/sync-publications.mjs --dry-run
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PUBS_DIR = path.join(ROOT, 'src', 'content', 'publications');
const IMPORTS_DIR = path.join(ROOT, 'src', 'data', 'imports');
const META_FILE = path.join(ROOT, 'src', 'data', 'sync-meta.json');

const ORCID_ID = process.env.ORCID_ID || '0009-0002-0341-886X';
const OPENALEX_AUTHOR_ID = process.env.OPENALEX_AUTHOR_ID || 'A5116971769';
const OPENALEX_API_KEY = process.env.OPENALEX_API_KEY || '';
const CONTACT_EMAIL = process.env.CONTACT_EMAIL || 'andimuflih@lecturer.undip.ac.id';
const USER_AGENT = `andimuflih-profile-sync/1.0 (mailto:${CONTACT_EMAIL})`;
const DRY_RUN = process.argv.includes('--dry-run');

function normalizeDoi(raw) {
  if (!raw) return '';
  return String(raw)
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\/(dx\.)?doi\.org\//, '')
    .replace(/^doi:\s*/, '')
    .trim();
}

function normalizeTitle(raw) {
  return String(raw || '')
    .toLowerCase()
    .replace(/<[^>]+>/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function normalizePages(raw) {
  if (!raw) return undefined;
  const text = String(raw).replace(/--/g, '-').trim();
  const m = /^([a-z0-9]+)-([a-z0-9]+)$/i.exec(text);
  if (m && m[1].toLowerCase() === m[2].toLowerCase()) return m[1];
  return text || undefined;
}

function cleanAuthorName(raw) {
  const cleaned = cleanText(raw);
  if (!cleaned) return '';
  // Fix doubled CrossRef names like "First Last First Last"
  const tokens = cleaned.split(/\s+/);
  if (tokens.length >= 4 && tokens.length % 2 === 0) {
    const half = tokens.length / 2;
    const firstHalf = tokens.slice(0, half).join(' ').toLowerCase();
    const secondHalf = tokens.slice(half).join(' ').toLowerCase();
    if (firstHalf === secondHalf) return tokens.slice(0, half).join(' ');
  }
  return cleaned;
}

function isLikelyInstitution(name) {
  return /^(universitas|university|institut|institute|politeknik|polytechnic|department of|faculty of)\b/i.test(name.trim());
}

function sanitizeAuthors(list) {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  const out = [];
  for (const item of list) {
    const cleaned = cleanAuthorName(item);
    if (!cleaned || isLikelyInstitution(cleaned)) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(cleaned);
  }
  return out;
}

function stripXml(raw) {
  if (!raw) return '';
  return String(raw)
    .replace(/<\/?(?:sub|sup|i|b|em|strong|italic|bold|scp)\b[^>]*>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeUrl(raw) {
  if (!raw) return undefined;
  return String(raw)
    .trim()
    .replace(/^http:\/\/(dx\.)?doi\.org\//i, 'https://doi.org/')
    .replace(/^https:\/\/dx\.doi\.org\//i, 'https://doi.org/') || undefined;
}

function normalizeVenue(raw) {
  const venue = cleanText(raw);
  if (!venue) return '';
  if (/^iop conference series:? earth and environmental science$/i.test(venue)) {
    return 'IOP Conference Series: Earth and Environmental Science';
  }
  return venue;
}

const TITLE_STOP_WORDS = new Set([
  'a', 'an', 'and', 'as', 'at', 'by', 'for', 'in', 'of', 'on', 'or', 'the', 'to', 'via',
  'with', 'dan', 'di', 'ke', 'dari', 'pada', 'yang', 'untuk', 'terhadap', 'dengan', 'dalam',
]);

const TITLE_ACRONYMS = new Map([
  ['atp', 'ATP'],
  ['wtp', 'WTP'],
  ['abaqus', 'ABAQUS'],
  ['lca', 'LCA'],
  ['lcc', 'LCC'],
  ['iri', 'IRI'],
  ['ncat', 'NCAT'],
  ['prisma', 'PRISMA'],
  ['mbr', 'MBR'],
  ['pupr', 'PUPR'],
  ['iop', 'IOP'],
  ['e3s', 'E3S'],
  ['fe', 'FE'],
  ['des', 'DES'],
  ['pg', 'PG'],
  ['ac-wc', 'AC-WC'],
  ['ac-bc', 'AC-BC'],
  ['ns', 'NS'],
  ['pa-c', 'PA-C'],
  ['pa-ns', 'PA-NS'],
  ['pa-nscr', 'PA-NSCR'],
  ['co2', 'CO2'],
  ['sio2', 'SiO2'],
  ['tio2', 'TiO2'],
  ['nano-sio2', 'Nano-SiO2'],
]);

function normalizeAllCapsTitle(raw) {
  const title = cleanText(raw);
  if (!title) return '';
  const letters = title.match(/[a-zA-Z]/g) || [];
  const upper = title.match(/[A-Z]/g) || [];
  if (letters.length < 10 || upper.length / letters.length <= 0.9) return title;

  const words = title.split(/\s+/);
  return words
    .map((word, idx) => {
      const m = /^([^a-zA-Z0-9-]*)([a-zA-Z0-9-]+)([^a-zA-Z0-9-]*)$/.exec(word);
      if (!m) return word;
      const [, prefix, core, suffix] = m;
      const lower = core.toLowerCase();
      if (TITLE_ACRONYMS.has(lower)) return `${prefix}${TITLE_ACRONYMS.get(lower)}${suffix}`;
      const afterColon = idx > 0 && /:$/.test(words[idx - 1]);
      if (idx > 0 && !afterColon && TITLE_STOP_WORDS.has(lower)) {
        return `${prefix}${lower}${suffix}`;
      }
      if (core.includes('-')) {
        const mapped = core
          .split('-')
          .map((part) => {
            const pl = part.toLowerCase();
            if (TITLE_ACRONYMS.has(pl)) return TITLE_ACRONYMS.get(pl);
            return pl ? pl[0].toUpperCase() + pl.slice(1) : '';
          })
          .join('-');
        return `${prefix}${mapped}${suffix}`;
      }
      return `${prefix}${lower[0].toUpperCase()}${lower.slice(1)}${suffix}`;
    })
    .join(' ');
}

function cleanText(raw) {
  if (!raw) return '';
  return stripXml(String(raw))
    .replace(/\u00a0/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function slugify(title, year) {
  const words = normalizeTitle(title)
    .split(' ')
    .filter((w) => w.length > 0 && !['the', 'and', 'for', 'of', 'in', 'on', 'to', 'a', 'an'].includes(w))
    .slice(0, 7);
  const slug = words.join('-') || 'publication';
  return `${year}-${slug}`.slice(0, 72);
}

function mapType(rawType, venue = '') {
  const t = String(rawType || '').toLowerCase();
  const v = String(venue || '').toLowerCase();
  if (t.includes('conference') || t.includes('proceedings') || v.includes('conference series') || v.includes('web of conferences')) {
    return 'conference-paper';
  }
  if (t.includes('journal') || t === 'article') return 'journal-article';
  if (t === 'book-chapter' || t === 'chapter') return 'chapter';
  if (t === 'book' || t === 'monograph') return 'book';
  if (t.includes('preprint') || t.includes('posted-content')) return 'preprint';
  if (t.includes('thesis') || t.includes('dissertation')) return 'thesis';
  return 'other';
}

function reconstructAbstract(invertedIndex) {
  if (!invertedIndex || typeof invertedIndex !== 'object') return '';
  const words = [];
  for (const [token, positions] of Object.entries(invertedIndex)) {
    if (!Array.isArray(positions)) continue;
    for (const pos of positions) {
      words[pos] = token;
    }
  }
  return cleanText(words.filter(Boolean).join(' '));
}

function inferTopics(title, venue = '') {
  const hay = `${title} ${venue}`.toLowerCase();
  const topics = [];
  const rules = [
    ['Pavement Engineering', /pavement|perkerasan|rutting|fatigue|roughness|superpave|asphalt|aspal/],
    ['Sustainable Materials', /nano[- ]?sio|nano[- ]?silica|crumb rubber|porous asphalt|life cycle|heat reflective|cool pavement|sustainability|environmental/],
    ['Life Cycle Analysis', /life cycle|lca\b|lcc\b|preservation/],
    ['Transportation Economics', /toll|jalan tol|willingness to pay|wtp\b|ability to pay|atp\b/],
    ['Housing & Urban Planning', /housing|perumahan|daya beli|pemukiman/],
    ['Structural Analysis', /finite element|elemen hingga|fullbond|frictionless|layer interaction|horizontal loads|strain/],
    ['Construction Simulation', /simulation|simulasi|equipment|alat berat|highway construction|pemindahan tanah/],
  ];
  for (const [label, regex] of rules) {
    if (regex.test(hay)) topics.push(label);
  }
  return topics.length ? topics : ['Civil Engineering'];
}

async function fetchJson(url, headers = {}, timeoutMs = 20000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT, Accept: 'application/json', ...headers },
      signal: controller.signal,
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} for ${url}`);
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

async function fetchOrcidWorks() {
  const url = `https://pub.orcid.org/v3.0/${encodeURIComponent(ORCID_ID)}/works`;
  const data = await fetchJson(url);
  const groups = data.group || [];
  const records = [];
  for (const group of groups) {
    const summary = group['work-summary']?.[0];
    if (!summary) continue;
    const extIds = summary['external-ids']?.['external-id'] || [];
    const doiObj = extIds.find((e) => e['external-id-type'] === 'doi');
    const doi = normalizeDoi(doiObj?.['external-id-value'] || '');
    const title = cleanText(summary.title?.title?.value);
    const year = Number(summary['publication-date']?.year?.value) || 0;
    const venue = normalizeVenue(summary['journal-title']?.value);
    const rawUrl = normalizeUrl(summary.url?.value || (doi ? `https://doi.org/${doi}` : ''));
    if (!title || !year) continue;
    records.push({
      title,
      authors: [],
      year,
      type: mapType(summary.type, venue),
      venue,
      doi,
      url: rawUrl || undefined,
      source: 'orcid',
    });
  }
  return records;
}

async function fetchOpenAlexWorks() {
  const perPage = 100;
  const works = [];
  for (let page = 1; page < 20; page++) {
    const params = new URLSearchParams({
      filter: `author.id:${OPENALEX_AUTHOR_ID}`,
      'per-page': String(perPage),
      page: String(page),
      select: 'id,doi,title,publication_year,type,cited_by_count,primary_location,open_access,authorships,biblio,abstract_inverted_index',
    });
    if (OPENALEX_API_KEY) params.set('api_key', OPENALEX_API_KEY);
    const url = `https://api.openalex.org/works?${params.toString()}`;
    const data = await fetchJson(url);
    const results = data.results || [];
    works.push(...results);
    if (results.length < perPage) break;
  }
  return works
    .map((w) => {
      const title = cleanText(w.title);
      const year = Number(w.publication_year) || 0;
      if (!title || !year) return null;
      const doi = normalizeDoi(w.doi || '');
      const venue = normalizeVenue(w.primary_location?.source?.display_name || '');
      const authors = sanitizeAuthors((w.authorships || []).map((a) => a.author?.display_name));
      const pages = normalizePages(
        w.biblio?.first_page && w.biblio?.last_page
          ? `${w.biblio.first_page}-${w.biblio.last_page}`
          : w.biblio?.first_page || undefined,
      );
      const rawOaUrl = w.open_access?.oa_url || '';
      const pdfUrl =
        rawOaUrl && !/^https?:\/\/(dx\.)?doi\.org\//i.test(rawOaUrl)
          ? rawOaUrl
          : undefined;
      return {
        title,
        authors,
        year,
        type: mapType(w.type, venue),
        venue,
        volume: w.biblio?.volume ? String(w.biblio.volume) : undefined,
        issue: w.biblio?.issue ? String(w.biblio.issue) : undefined,
        pages: pages ? String(pages) : undefined,
        doi,
        url: doi ? `https://doi.org/${doi}` : normalizeUrl(w.primary_location?.landing_page_url),
        pdfUrl,
        citedBy: Number.isInteger(w.cited_by_count) ? w.cited_by_count : undefined,
        abstract: reconstructAbstract(w.abstract_inverted_index) || undefined,
        source: 'openalex',
      };
    })
    .filter(Boolean);
}

function parseBibtexEntries(content) {
  const entries = [];
  const entryRegex = /@(\w+)\s*\{\s*([^,\s]+)\s*,([\s\S]*?)(?=\n@|\s*$)/g;
  let match;
  while ((match = entryRegex.exec(content)) !== null) {
    const [, rawType, , body] = match;
    if (['comment', 'preamble', 'string'].includes(rawType.toLowerCase())) continue;

    const fields = {};
    let idx = 0;
    while (idx < body.length) {
      while (idx < body.length && /[\s,]/.test(body[idx])) idx++;
      if (idx >= body.length || body[idx] === '}') break;

      const keyMatch = /^([a-zA-Z0-9_-]+)\s*=\s*/.exec(body.slice(idx));
      if (!keyMatch) {
        idx++;
        continue;
      }
      const key = keyMatch[1].toLowerCase();
      idx += keyMatch[0].length;
      while (idx < body.length && /\s/.test(body[idx])) idx++;

      let val = '';
      if (body[idx] === '{') {
        let depth = 0;
        const start = idx + 1;
        while (idx < body.length) {
          if (body[idx] === '{') depth++;
          else if (body[idx] === '}') {
            depth--;
            if (depth === 0) {
              val = body.slice(start, idx);
              idx++;
              break;
            }
          }
          idx++;
        }
      } else if (body[idx] === '"') {
        idx++;
        const start = idx;
        while (idx < body.length) {
          if (body[idx] === '"' && body[idx - 1] !== '\\') {
            val = body.slice(start, idx);
            idx++;
            break;
          }
          idx++;
        }
      } else {
        const start = idx;
        while (idx < body.length && body[idx] !== ',' && body[idx] !== '}' && body[idx] !== '\n') idx++;
        val = body.slice(start, idx);
      }
      fields[key] = cleanText(val.replace(/[{}]/g, ''));
    }

    const title = fields.title || '';
    const year = Number((fields.year || '').slice(0, 4)) || 0;
    if (!title || !year) continue;
    const authors = sanitizeAuthors((fields.author || '').split(/\s+and\s+/i));
    const doi = normalizeDoi(fields.doi || '');
    const venue = normalizeVenue(fields.journal || fields.booktitle || fields.publisher || '');
    entries.push({
      title,
      authors,
      year,
      type: mapType(rawType, venue),
      venue,
      volume: fields.volume || undefined,
      issue: fields.number || undefined,
      pages: normalizePages(fields.pages),
      publisher: fields.publisher || undefined,
      doi,
      url: normalizeUrl(fields.url || (doi ? `https://doi.org/${doi}` : '')),
      abstract: fields.abstract || undefined,
      source: 'scholar-bib',
    });
  }
  return entries;
}

function readLocalBibImports() {
  if (!fs.existsSync(IMPORTS_DIR)) return [];
  const bibFiles = fs.readdirSync(IMPORTS_DIR).filter((f) => f.toLowerCase().endsWith('.bib'));
  const all = [];
  for (const file of bibFiles) {
    const content = fs.readFileSync(path.join(IMPORTS_DIR, file), 'utf8').replace(/^\uFEFF/, '');
    all.push(...parseBibtexEntries(content));
  }
  return all;
}

async function enrichWithCrossRef(doi) {
  if (!doi) return null;
  try {
    const data = await fetchJson(
      `https://api.crossref.org/works/${encodeURIComponent(doi)}?mailto=${encodeURIComponent(CONTACT_EMAIL)}`,
      {},
      15000,
    );
    const msg = data.message;
    if (!msg) return null;
    const authors = sanitizeAuthors(
      (msg.author || []).map((a) => [a.given, a.family].filter(Boolean).join(' ') || a.name || ''),
    );
    const venue = normalizeVenue(msg['container-title']?.[0] || '');
    const dateParts =
      msg['published-print']?.['date-parts']?.[0] ||
      msg['published-online']?.['date-parts']?.[0] ||
      msg.issued?.['date-parts']?.[0] ||
      msg.created?.['date-parts']?.[0];
    const year = Number(dateParts?.[0]) || 0;
    const title = cleanText(msg.title?.[0] || '');
    return {
      title: title || undefined,
      authors: authors.length ? authors : undefined,
      year: year || undefined,
      type: mapType(msg.type, venue),
      venue: venue || undefined,
      volume: msg.volume ? String(msg.volume) : undefined,
      issue: msg.issue ? String(msg.issue) : undefined,
      pages: normalizePages(msg.page),
      publisher: cleanText(msg.publisher || '') || undefined,
      abstract: cleanText(msg.abstract || '') || undefined,
      url: `https://doi.org/${doi}`,
    };
  } catch (err) {
    console.warn(`  [crossref] skipped ${doi}: ${err.message}`);
    return null;
  }
}

function loadExistingPublications() {
  const mapById = new Map();
  if (!fs.existsSync(PUBS_DIR)) return mapById;
  for (const file of fs.readdirSync(PUBS_DIR).filter((f) => f.endsWith('.json'))) {
    const fullPath = path.join(PUBS_DIR, file);
    const id = path.basename(file, '.json');
    try {
      const data = JSON.parse(fs.readFileSync(fullPath, 'utf8').replace(/^\uFEFF/, ''));
      mapById.set(id, data);
    } catch (err) {
      console.warn(`  [existing] failed to parse ${file}: ${err.message}`);
    }
  }
  return mapById;
}

function mergeRecord(base, incoming) {
  const sources = new Set([...(base.sources || []), ...(incoming.source ? [incoming.source] : [])]);
  if (Array.isArray(incoming.sources)) {
    for (const s of incoming.sources) sources.add(s);
  }
  const merged = { ...base };
  if (!merged.title && incoming.title) merged.title = incoming.title;
  // Prefer richer author list unless manually locked
  const incomingAuthors = sanitizeAuthors(incoming.authors || []);
  const currentAuthors = sanitizeAuthors(merged.authors || []);
  if (!merged.lockAuthors) {
    if (incomingAuthors.length > currentAuthors.length) {
      merged.authors = incomingAuthors;
    } else if (currentAuthors.length > 0) {
      merged.authors = currentAuthors;
    }
  }
  if (!merged.year && incoming.year) merged.year = incoming.year;
  if ((!merged.type || merged.type === 'other') && incoming.type && incoming.type !== 'other') {
    merged.type = incoming.type;
  }
  if (!merged.venue && incoming.venue) merged.venue = incoming.venue;
  if (!merged.volume && incoming.volume) merged.volume = incoming.volume;
  if (!merged.issue && incoming.issue) merged.issue = incoming.issue;
  if (!merged.pages && incoming.pages) merged.pages = normalizePages(incoming.pages);
  if (!merged.publisher && incoming.publisher) merged.publisher = incoming.publisher;
  if (!merged.doi && incoming.doi) merged.doi = incoming.doi;
  if (!merged.url && incoming.url) merged.url = incoming.url;
  if (!merged.pdfUrl && incoming.pdfUrl) merged.pdfUrl = incoming.pdfUrl;
  if (!merged.abstract && incoming.abstract) merged.abstract = incoming.abstract;
  if (typeof incoming.citedBy === 'number') {
    merged.citedBy = Math.max(merged.citedBy ?? 0, incoming.citedBy);
  }
  merged.sources = [...sources].sort();
  return merged;
}

function stripEmpty(obj) {
  const clean = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null || v === '') continue;
    clean[k] = v;
  }
  return clean;
}

async function main() {
  console.log(`Syncing publications${DRY_RUN ? ' (DRY RUN)' : ''}...`);
  const existing = loadExistingPublications();
  const doiToId = new Map();
  const titleYearToId = new Map();

  for (const [id, item] of existing.entries()) {
    const doi = normalizeDoi(item.doi);
    if (doi) doiToId.set(doi, id);
    titleYearToId.set(`${normalizeTitle(item.title)}::${item.year}`, id);
  }

  const incomingAll = [];
  const sourceCounts = { orcid: 0, openalex: 0, 'scholar-bib': 0, crossref: 0 };

  try {
    const orcid = await fetchOrcidWorks();
    sourceCounts.orcid = orcid.length;
    console.log(`  [orcid]    fetched ${orcid.length} works`);
    incomingAll.push(...orcid);
  } catch (err) {
    console.warn(`  [orcid]    failed: ${err.message}`);
  }

  try {
    const openalex = await fetchOpenAlexWorks();
    sourceCounts.openalex = openalex.length;
    console.log(`  [openalex] fetched ${openalex.length} works`);
    incomingAll.push(...openalex);
  } catch (err) {
    console.warn(`  [openalex] failed: ${err.message}`);
  }

  const bib = readLocalBibImports();
  sourceCounts['scholar-bib'] = bib.length;
  if (bib.length) {
    console.log(`  [bib]      parsed ${bib.length} local BibTeX entries`);
    incomingAll.push(...bib);
  }

  // Group & merge incoming works against existing records
  const working = new Map();
  for (const [id, item] of existing.entries()) {
    working.set(id, { ...item, sources: [...(item.sources || [])] });
  }

  for (const rec of incomingAll) {
    const doi = normalizeDoi(rec.doi);
    const tyKey = `${normalizeTitle(rec.title)}::${rec.year}`;
    let id = (doi && doiToId.get(doi)) || titleYearToId.get(tyKey);
    if (!id) {
      id = slugify(rec.title, rec.year);
      let suffix = 2;
      while (working.has(id)) {
        id = `${slugify(rec.title, rec.year)}-${suffix++}`;
      }
      working.set(id, {
        title: normalizeAllCapsTitle(rec.title),
        authors: rec.authors || [],
        year: rec.year,
        type: rec.type || 'other',
        venue: normalizeVenue(rec.venue || ''),
        doi: doi || undefined,
        topics: inferTopics(rec.title, rec.venue),
        sources: [],
      });
    }
    if (doi) doiToId.set(doi, id);
    titleYearToId.set(tyKey, id);
    const merged = mergeRecord(working.get(id), { ...rec, doi: doi || undefined });
    working.set(id, merged);
  }

  // Enrich DOI entries via CrossRef (respecting existing manual overrides)
  const usedDois = new Set();
  for (const [id, rec] of working.entries()) {
    const doi = normalizeDoi(rec.doi);
    if (!doi || usedDois.has(doi)) continue;
    usedDois.add(doi);
    const cr = await enrichWithCrossRef(doi);
    if (!cr) continue;
    sourceCounts.crossref++;
    const enriched = { ...rec };
    // CrossRef supplies official full author list, volume, issue, pages, publisher (unless locked)
    const crAuthors = sanitizeAuthors(cr.authors || []);
    if (!enriched.lockAuthors && crAuthors.length && (!enriched.authors?.length || crAuthors.length >= enriched.authors.length)) {
      enriched.authors = crAuthors;
    }
    if (!enriched.venue && cr.venue) enriched.venue = cr.venue;
    if (!enriched.volume && cr.volume) enriched.volume = cr.volume;
    if (!enriched.issue && cr.issue) enriched.issue = cr.issue;
    if (!enriched.pages && cr.pages) enriched.pages = normalizePages(cr.pages);
    if (!enriched.publisher && cr.publisher) enriched.publisher = cr.publisher;
    if (!enriched.abstract && cr.abstract) enriched.abstract = cr.abstract;
    if ((!enriched.type || enriched.type === 'other') && cr.type && cr.type !== 'other') {
      enriched.type = cr.type;
    }
    if (!enriched.url && cr.url) enriched.url = cr.url;
    if (!enriched.topics || enriched.topics.length === 0) {
      enriched.topics = inferTopics(enriched.title, enriched.venue);
    }
    enriched.sources = [...new Set([...(enriched.sources || []), 'crossref'])].sort();
    working.set(id, enriched);
    await new Promise((r) => setTimeout(r, 120));
  }

  // Write changes
  let added = 0;
  let updated = 0;
  let unchanged = 0;

  if (!DRY_RUN) {
    fs.mkdirSync(PUBS_DIR, { recursive: true });
    fs.mkdirSync(path.dirname(META_FILE), { recursive: true });
  }

  for (const [id, raw] of [...working.entries()].sort((a, b) => b[1].year - a[1].year || a[0].localeCompare(b[0]))) {
    const clean = stripEmpty({
      title: raw.title,
      authors: raw.authors || [],
      year: raw.year,
      type: raw.type || 'other',
      venue: normalizeVenue(raw.venue || ''),
      volume: raw.volume,
      issue: raw.issue,
      pages: raw.pages,
      publisher: raw.publisher,
      doi: raw.doi,
      url: normalizeUrl(raw.url),
      pdfUrl: raw.pdfUrl,
      citedBy: raw.citedBy,
      topics: raw.topics?.length ? raw.topics : inferTopics(raw.title, raw.venue),
      abstract: raw.abstract,
      takeaways: raw.takeaways,
      bibtex: raw.bibtex,
      featured: raw.featured,
      lockAuthors: raw.lockAuthors,
      sources: [...new Set(raw.sources || [])].sort(),
    });

    const nextJson = JSON.stringify(clean, null, 2) + '\n';
    const prev = existing.get(id);
    if (!prev) {
      added++;
      console.log(`  [+] ${id} (${clean.year}) ${clean.title.slice(0, 70)}`);
    } else if (JSON.stringify(prev, null, 2) + '\n' !== nextJson) {
      updated++;
      console.log(`  [~] ${id} (${clean.year}) ${clean.title.slice(0, 70)}`);
    } else {
      unchanged++;
    }

    if (!DRY_RUN) {
      fs.writeFileSync(path.join(PUBS_DIR, `${id}.json`), nextJson, 'utf8');
    }
  }

  const allValues = [...working.values()];
  const totalCitations = allValues.reduce((sum, w) => sum + (w.citedBy || 0), 0);
  const meta = {
    lastSyncedAt: new Date().toISOString().slice(0, 10),
    totalWorks: allValues.length,
    totalCitations,
    sourceCounts,
    identifiers: {
      orcid: ORCID_ID,
      openAlexAuthorId: OPENALEX_AUTHOR_ID,
    },
  };

  if (!DRY_RUN) {
    fs.writeFileSync(META_FILE, JSON.stringify(meta, null, 2) + '\n', 'utf8');
  }

  console.log(`\nDone! total=${allValues.length}, added=${added}, updated=${updated}, unchanged=${unchanged}, citations=${totalCitations}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
