#!/usr/bin/env node

import { execSync } from 'child_process';
import { copyFileSync, mkdirSync, readdirSync, statSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const projectRoot = join(__dirname, '..');

function copyDirectory(src, dest) {
  if (!existsSync(dest)) {
    mkdirSync(dest, { recursive: true });
  }

  const entries = readdirSync(src);
  
  for (const entry of entries) {
    const srcPath = join(src, entry);
    const destPath = join(dest, entry);
    
    if (statSync(srcPath).isDirectory()) {
      copyDirectory(srcPath, destPath);
    } else {
      copyFileSync(srcPath, destPath);
    }
  }
}

console.log('🧹 Cleaning dist directory...');
try {
  execSync('rimraf dist', { cwd: projectRoot, stdio: 'inherit' });
} catch (error) {
  console.warn('Warning: Could not clean dist directory');
}

console.log('🔨 Building TypeScript...');
execSync('tsc -p tsconfig.build.json', { cwd: projectRoot, stdio: 'inherit' });

console.log('🔧 Fixing ES module imports...');
execSync('node scripts/fix-imports.js', { cwd: projectRoot, stdio: 'inherit' });

console.log('📁 Copying personas directory...');
const personasSource = join(projectRoot, 'personas');
const personasDest = join(projectRoot, 'dist', 'personas');

if (existsSync(personasSource)) {
  copyDirectory(personasSource, personasDest);
  console.log('✅ Personas copied successfully');
} else {
  console.warn('Warning: personas directory not found');
}

console.log('🎉 Build completed successfully!');