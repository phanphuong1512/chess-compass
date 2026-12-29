/** Writes the opening guides and the sitemap into public/ (git-ignored). Runs before every `next build`. */
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { loadAllCourses } from '@/lib/chess/libraryCourses';
import { guideFiles } from '@/lib/seo/openingGuides';
import { GUIDE_ROOT } from '@/lib/seo/site';

async function main() {
  const out = path.join(process.cwd(), 'public');
  // A renamed guide must not leave its old page behind.
  for (const dir of Object.values(GUIDE_ROOT)) rmSync(path.join(out, dir), { recursive: true, force: true });
  const files = guideFiles(await loadAllCourses());
  for (const [name, body] of files) {
    const file = path.join(out, name);
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, body);
  }
  console.log(`seo: ${files.size} files`);
}

void main();
