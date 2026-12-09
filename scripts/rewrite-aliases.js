const fs = require('fs');
const path = require('path');

const distSrcDir = path.resolve(__dirname, '..', 'dist', 'src');

function walk(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...walk(fullPath));
    } else if (entry.isFile() && entry.name.endsWith('.js')) {
      files.push(fullPath);
    }
  }
  return files;
}

if (!fs.existsSync(distSrcDir)) {
  console.error(`Build output directory not found: ${distSrcDir}`);
  process.exit(1);
}

const aliasRegex = /require\((['"])@\/([^'"]+)\1\)/g;
let rewrittenCount = 0;

for (const filePath of walk(distSrcDir)) {
  const original = fs.readFileSync(filePath, 'utf8');
  const updated = original.replace(aliasRegex, (_match, quote, target) => {
    const targetPath = path.join(distSrcDir, target);
    let relativePath = path
      .relative(path.dirname(filePath), targetPath)
      .replace(/\\/g, '/');
    if (!relativePath.startsWith('.')) {
      relativePath = `./${relativePath}`;
    }
    return `require(${quote}${relativePath}${quote})`;
  });

  if (updated !== original) {
    fs.writeFileSync(filePath, updated, 'utf8');
    rewrittenCount += 1;
  }
}

console.log(`Rewrote @/ path aliases in ${rewrittenCount} file(s).`);
