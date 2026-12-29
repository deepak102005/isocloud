import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

function ensureEnvFile(examplePath, targetPath, replacements = {}) {
  if (fs.existsSync(targetPath)) {
    console.log(`[setup-env] ${path.relative(rootDir, targetPath)} already exists; skipping.`);
    return;
  }

  let content = fs.readFileSync(examplePath, 'utf8');
  for (const [key, value] of Object.entries(replacements)) {
    const regex = new RegExp(`^${key}=.*$`, 'm');
    if (regex.test(content)) {
      content = content.replace(regex, `${key}=${value}`);
    } else {
      content += `\n${key}=${value}`;
    }
  }

  fs.writeFileSync(targetPath, content, 'utf8');
  console.log(`[setup-env] Created ${path.relative(rootDir, targetPath)}.`);
}

ensureEnvFile(
  path.join(rootDir, 'backend', '.env.example'),
  path.join(rootDir, 'backend', '.env'),
  {
    JWT_SECRET: crypto.randomBytes(48).toString('hex'),
    SECRET_ENCRYPTION_KEY: crypto.randomBytes(32).toString('hex'),
  }
);

ensureEnvFile(
  path.join(rootDir, 'frontend', '.env.example'),
  path.join(rootDir, 'frontend', '.env')
);
