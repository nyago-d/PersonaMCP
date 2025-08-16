#!/usr/bin/env node

import { readFileSync, writeFileSync, readdirSync, statSync } from 'fs';
import { join, extname } from 'path';

function fixImportsInFile(filePath) {
  const content = readFileSync(filePath, 'utf8');
  
  // Fix relative imports to include .js extension
  const fixedContent = content.replace(
    /from\s+['"](\.[^'"]*?)(?<!\.js)['"];?/g,
    (match, importPath) => {
      // Don't add .js if it's already there or if it's a directory import
      if (importPath.endsWith('.js') || importPath.endsWith('/')) {
        return match;
      }
      return match.replace(importPath, importPath + '.js');
    }
  );
  
  if (content !== fixedContent) {
    writeFileSync(filePath, fixedContent);
    console.log(`Fixed imports in: ${filePath}`);
  }
}

function processDirectory(dirPath) {
  const entries = readdirSync(dirPath);
  
  for (const entry of entries) {
    const fullPath = join(dirPath, entry);
    const stat = statSync(fullPath);
    
    if (stat.isDirectory()) {
      processDirectory(fullPath);
    } else if (extname(entry) === '.js') {
      fixImportsInFile(fullPath);
    }
  }
}

console.log('Fixing ES module imports...');
processDirectory('./dist');
console.log('Import fixing completed!');