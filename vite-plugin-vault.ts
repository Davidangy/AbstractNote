import type { Plugin } from 'vite';
import fs from 'node:fs';
import path from 'node:path';

interface VaultNote {
  id: string;
  title: string;
  subtitle: string;
  content: string;
  notebookId: string;
  tags: string[];
  accent: string;
  coverStyle: string;
  coverSeed: number;
  icon?: string;
  locked?: boolean;
  pinned: boolean;
  favorite: boolean;
  trashed: boolean;
  createdAt: number;
  updatedAt: number;
}

function ensureDir(dir: string) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function slugifyFile(title: string): string {
  const slug = (title || 'sin-titulo')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return slug || 'nota';
}

function serializeNoteToMarkdown(note: VaultNote): string {
  const meta = {
    id: note.id,
    title: note.title,
    subtitle: note.subtitle,
    notebookId: note.notebookId,
    tags: note.tags,
    accent: note.accent,
    coverStyle: note.coverStyle,
    coverSeed: note.coverSeed,
    icon: note.icon || '',
    locked: Boolean(note.locked),
    pinned: note.pinned,
    favorite: note.favorite,
    trashed: note.trashed,
    createdAt: note.createdAt,
    updatedAt: note.updatedAt,
  };
  const lines = [
    '---',
    ...Object.entries(meta).map(([k, v]) => `${k}: ${JSON.stringify(v)}`),
    '---',
    '',
    note.content || '',
  ];
  return lines.join('\n');
}

function parseMarkdownToNote(raw: string): VaultNote | null {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(raw);
  if (!match) return null;

  const frontmatter = match[1];
  const body = match[2].replace(/^\r?\n/, '');
  const meta: Record<string, unknown> = {};

  for (const line of frontmatter.split(/\r?\n/)) {
    const sep = line.indexOf(':');
    if (sep === -1) continue;
    const key = line.slice(0, sep).trim();
    const rawVal = line.slice(sep + 1).trim();
    if (!key) continue;
    try {
      meta[key] = JSON.parse(rawVal);
    } catch {
      meta[key] = rawVal;
    }
  }

  if (typeof meta.id !== 'string') return null;

  return {
    id: meta.id,
    title: typeof meta.title === 'string' ? meta.title : '',
    subtitle: typeof meta.subtitle === 'string' ? meta.subtitle : '',
    content: body,
    notebookId: typeof meta.notebookId === 'string' ? meta.notebookId : 'nb-atelier',
    tags: Array.isArray(meta.tags) ? meta.tags.map(String) : [],
    accent: typeof meta.accent === 'string' ? meta.accent : 'terracotta',
    coverStyle: typeof meta.coverStyle === 'string' ? meta.coverStyle : 'bauhaus',
    coverSeed: typeof meta.coverSeed === 'number' ? meta.coverSeed : 42,
    icon: typeof meta.icon === 'string' && meta.icon ? meta.icon : undefined,
    locked: Boolean(meta.locked),
    pinned: Boolean(meta.pinned),
    favorite: Boolean(meta.favorite),
    trashed: Boolean(meta.trashed),
    createdAt: typeof meta.createdAt === 'number' ? meta.createdAt : Date.now(),
    updatedAt: typeof meta.updatedAt === 'number' ? meta.updatedAt : Date.now(),
  };
}

function readJsonBody(req: NodeJS.ReadableStream): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk) => chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)));
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

export function vaultPlugin(): Plugin {
  return {
    name: 'abstractnote-markdown-vault',
    configureServer(server) {
      const vaultRoot = path.resolve(server.config.root, 'vault');
      const notesDir = path.join(vaultRoot, 'notes');
      const assetsDir = path.join(vaultRoot, 'assets');
      const notebooksFile = path.join(vaultRoot, 'notebooks.json');
      const templatesFile = path.join(vaultRoot, 'templates.json');
      const snapshotsFile = path.join(vaultRoot, 'snapshots.json');

      server.middlewares.use(async (req, res, next) => {
        const urlPath = (req.url || '').split('?')[0];
        if (!urlPath.startsWith('/api/vault')) {
          return next();
        }

        try {
          if (req.method === 'GET' && urlPath === '/api/vault/status') {
            res.setHeader('Content-Type', 'application/json');
            res.end(
              JSON.stringify({
                active: true,
                vaultPath: vaultRoot,
              })
            );
            return;
          }

          if (req.method === 'GET' && urlPath === '/api/vault/load') {
            const initialized = fs.existsSync(notesDir) && fs.existsSync(notebooksFile);
            if (!initialized) {
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ initialized: false }));
              return;
            }

            const files = fs.readdirSync(notesDir).filter((f) => f.endsWith('.md'));
            const notes: VaultNote[] = [];
            for (const file of files) {
              const parsed = parseMarkdownToNote(
                fs.readFileSync(path.join(notesDir, file), 'utf8')
              );
              if (parsed) notes.push(parsed);
            }

            const notebooks = fs.existsSync(notebooksFile)
              ? JSON.parse(fs.readFileSync(notebooksFile, 'utf8'))
              : [];
            const templates = fs.existsSync(templatesFile)
              ? JSON.parse(fs.readFileSync(templatesFile, 'utf8'))
              : [];
            const snapshots = fs.existsSync(snapshotsFile)
              ? JSON.parse(fs.readFileSync(snapshotsFile, 'utf8'))
              : [];

            res.setHeader('Content-Type', 'application/json');
            res.end(
              JSON.stringify({
                initialized: true,
                notes,
                notebooks,
                templates,
                snapshots,
              })
            );
            return;
          }

          if (req.method === 'POST' && urlPath === '/api/vault/sync') {
            const raw = await readJsonBody(req);
            const payload = JSON.parse(raw) as {
              notes: VaultNote[];
              notebooks: unknown[];
              templates?: unknown[];
              snapshots?: unknown[];
            };

            ensureDir(notesDir);
            ensureDir(assetsDir);

            const expectedFiles = new Set<string>();
            for (const note of payload.notes || []) {
              const safeId = note.id.replace(/[^a-zA-Z0-9_-]/g, '');
              const filename = `${slugifyFile(note.title)}__${safeId}.md`;
              expectedFiles.add(filename);
              fs.writeFileSync(
                path.join(notesDir, filename),
                serializeNoteToMarkdown(note),
                'utf8'
              );
            }

            // Remove stale/renamed markdown files
            for (const existing of fs.readdirSync(notesDir)) {
              if (existing.endsWith('.md') && !expectedFiles.has(existing)) {
                fs.unlinkSync(path.join(notesDir, existing));
              }
            }

            fs.writeFileSync(
              notebooksFile,
              JSON.stringify(payload.notebooks || [], null, 2),
              'utf8'
            );
            if (payload.templates) {
              fs.writeFileSync(
                templatesFile,
                JSON.stringify(payload.templates, null, 2),
                'utf8'
              );
            }
            if (payload.snapshots) {
              fs.writeFileSync(
                snapshotsFile,
                JSON.stringify(payload.snapshots, null, 2),
                'utf8'
              );
            }

            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ ok: true, filesWritten: expectedFiles.size }));
            return;
          }

          if (req.method === 'POST' && urlPath === '/api/vault/asset') {
            const raw = await readJsonBody(req);
            const { dataUrl, prefix = 'boceto' } = JSON.parse(raw) as {
              dataUrl: string;
              prefix?: string;
            };
            const match = /^data:image\/(png|jpeg|webp);base64,(.+)$/.exec(dataUrl || '');
            if (!match) {
              res.statusCode = 400;
              res.end(JSON.stringify({ error: 'Invalid image data URL' }));
              return;
            }
            ensureDir(assetsDir);
            const ext = match[1] === 'jpeg' ? 'jpg' : match[1];
            const safePrefix = slugifyFile(prefix).slice(0, 24);
            const filename = `${safePrefix}-${Date.now()}.${ext}`;
            fs.writeFileSync(
              path.join(assetsDir, filename),
              Buffer.from(match[2], 'base64')
            );
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ url: `/api/vault/assets/${filename}`, filename }));
            return;
          }

          if (req.method === 'GET' && urlPath.startsWith('/api/vault/assets/')) {
            const filename = path.basename(urlPath.slice('/api/vault/assets/'.length));
            const fullPath = path.join(assetsDir, filename);
            if (!fs.existsSync(fullPath)) {
              res.statusCode = 404;
              res.end('Not found');
              return;
            }
            const ext = path.extname(filename).toLowerCase();
            res.setHeader(
              'Content-Type',
              ext === '.jpg' ? 'image/jpeg' : ext === '.webp' ? 'image/webp' : 'image/png'
            );
            res.setHeader('Cache-Control', 'public, max-age=31536000');
            res.end(fs.readFileSync(fullPath));
            return;
          }

          next();
        } catch (err) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: String(err) }));
        }
      });
    },
  };
}
