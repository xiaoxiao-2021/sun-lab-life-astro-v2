import { readFile, writeFile, readdir, mkdir, lstat, access } from 'node:fs/promises';
import { resolve, join, relative, extname, basename } from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
const hash = value => createHash('sha256').update(value).digest('hex');
const exists = async path => { try { await access(path); return true; } catch { return false; } };
const json = async (path, fallback) => { try { return JSON.parse(await readFile(path, 'utf8')); } catch (e) { if (e.code === 'ENOENT') return fallback; throw e; } };
async function writeChanged(path, value) {
  const text = JSON.stringify(value, null, 2) + '\n';
  if (await exists(path) && await readFile(path, 'utf8') === text) return;
  await mkdir(resolve(path, '..'), { recursive: true });
  await writeFile(path, text);
}
export async function syncPhotos(root) {
  const inbox = join(root, 'photo-inbox');
  const manifestPath = join(root, 'src/data/generated/albums.json');
  const output = join(root, 'public/images/photography');
  const state = await json(manifestPath, { version: 1, albums: [] });
  if (state.version !== 1) throw new Error('Unsupported photo manifest version');
  await mkdir(inbox, { recursive: true });
  await mkdir(output, { recursive: true });
  if ((await lstat(inbox)).isSymbolicLink()) throw new Error('photo-inbox cannot be a link');
  const stats = { processed: 0, skipped: 0, duplicates: 0 };
  const assets = new Map(state.albums.flatMap(a => a.photos.filter(p => p.hash).map(p => [p.hash, { ...p }])));
  async function visit(directory) {
    const entries = (await readdir(directory, { withFileTypes: true })).sort((a,b) => a.name.localeCompare(b.name, 'en'));
    const files = entries.filter(e => e.isFile() && /\.(jpe?g|png|webp|avif|tiff?)$/i.test(e.name));
    if (files.length || entries.some(e => e.isFile() && e.name === 'album.json')) {
      const folder = relative(inbox, directory).split('\\').join('/');
      const id = folder ? `place-${hash(folder).slice(0, 16)}` : 'inbox';
      const metadataPath = join(directory, 'album.json');
      if (await exists(metadataPath) && (await lstat(metadataPath)).isSymbolicLink()) throw new Error('album.json cannot be a link');
      const meta = await json(metadataPath, {});
      let album = state.albums.find(a => a.id === id);
      if (!album) { album = { id, folder, name: basename(directory), description: '', coordinates: null, photos: [] }; state.albums.push(album); }
      album.name = typeof meta.name === 'string' ? meta.name : (folder ? basename(directory) : '日常片刻');
      album.description = typeof meta.description === 'string' ? meta.description : '';
      if (meta.coordinates != null && (!Array.isArray(meta.coordinates) || meta.coordinates.length !== 2 || !meta.coordinates.every(Number.isFinite) || Math.abs(meta.coordinates[0]) > 180 || Math.abs(meta.coordinates[1]) > 90)) throw new Error(`Invalid coordinates: ${folder}`);
      album.coordinates = meta.coordinates ?? null;
      const currentHashes = new Set();
      for (const file of files) {
        const source = folder ? `${folder}/${file.name}` : file.name;
        const bytes = await readFile(join(directory, file.name));
        const digest = hash(Buffer.concat([Buffer.from('webp-v1-900-2400-srgb:'), bytes]));
        let asset = assets.get(digest);
        if (asset && await exists(join(output, asset.thumb)) && await exists(join(output, asset.large))) stats.skipped++;
        else {
          const thumb = `${digest}-thumb.webp`, large = `${digest}-large.webp`;
          const pipeline = sharp(bytes, { limitInputPixels: 100000000 }).rotate().toColourspace('srgb');
          const result = await pipeline.clone().resize({ width: 900, height: 900, fit: 'inside', withoutEnlargement: true }).webp({ quality: 82 }).toFile(join(output, thumb));
          await pipeline.clone().resize({ width: 2400, height: 2400, fit: 'inside', withoutEnlargement: true }).webp({ quality: 88 }).toFile(join(output, large));
          asset = { hash: digest, thumb, large, width: result.width, height: result.height };
          assets.set(digest, asset); stats.processed++;
        }
        if (currentHashes.has(digest)) {
          const duplicate = album.photos.find(p => p.hash === digest);
          duplicate.sources = [...new Set([...(duplicate.sources || [duplicate.source]), source].filter(Boolean))];
          stats.duplicates++; continue;
        }
        currentHashes.add(digest);
        const existing = album.photos.find(p => p.hash === digest) || album.photos.find(p => p.source === source || p.sources?.includes(source));
        const title = basename(file.name, extname(file.name));
        const detail = meta.photos?.[file.name] || {};
        const photo = { hash: digest, thumb: asset.thumb, large: asset.large, width: asset.width, height: asset.height, source, title: detail.title || existing?.title || title, alt: detail.alt || existing?.alt || `${album.name} · ${title}` };
        if (typeof detail.note === 'string') photo.note = detail.note.trim();
        photo.sources = [...new Set([...(existing?.sources || [existing?.source]), source].filter(Boolean))];
        if (existing) Object.assign(existing, photo); else album.photos.push(photo);
      }
      // Missing source files remain published. Identical files within an album appear once.
      album.photos = album.photos.filter((p, i, all) => all.findIndex(x => x.hash === p.hash) === i);
      album.cover = album.photos.find(p => basename(p.source || '') === meta.cover)?.thumb || album.photos[0]?.thumb;
    }
    for (const entry of entries) {
      // Never follow links or junctions into another location.
      if (entry.isDirectory() && !entry.isSymbolicLink() && !entry.name.startsWith('.')) await visit(join(directory, entry.name));
    }
  }
  await visit(inbox);
  await writeChanged(manifestPath, state);
  console.log(`Photos: ${stats.processed} processed, ${stats.skipped} unchanged, ${stats.duplicates} duplicates skipped. Missing originals retained.`);
  return { stats, state };
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await syncPhotos(resolve(fileURLToPath(new URL('..', import.meta.url))));
}
