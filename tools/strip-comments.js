import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createRequire } from 'module';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const require = createRequire(path.join(rootDir, 'client', 'package.json'));
const parser = require('@babel/parser');

const targetDirs = [
  path.join(rootDir, 'server', 'src'),
  path.join(rootDir, 'server', 'tests'),
  path.join(rootDir, 'client', 'src'),
  path.join(rootDir, 'database'),
];

function getAllFiles(dir, extensions = ['.js', '.jsx', '.css', '.sql']) {
  let results = [];
  if (!fs.existsSync(dir)) return results;
  const list = fs.readdirSync(dir);
  for (const file of list) {
    if (file === 'node_modules' || file === 'dist' || file === '.git' || file === 'evaluation') continue;
    const fullPath = path.join(dir, file);
    const stat = fs.statSync(fullPath);
    if (stat && stat.isDirectory()) {
      results = results.concat(getAllFiles(fullPath, extensions));
    } else {
      const ext = path.extname(file);
      if (extensions.includes(ext)) {
        results.push(fullPath);
      }
    }
  }
  return results;
}

function stripJsComments(content, filePath) {
  try {
    const ast = parser.parse(content, {
      sourceType: 'module',
      plugins: [
        'jsx',
        'asyncGenerators',
        'bigInt',
        'classProperties',
        'classPrivateProperties',
        'classPrivateMethods',
        'dynamicImport',
        'exportDefaultFrom',
        'exportNamespaceFrom',
        'nullishCoalescingOperator',
        'numericSeparator',
        'objectRestSpread',
        'optionalCatchBinding',
        'optionalChaining',
        'topLevelAwait',
      ],
      tokens: true,
    });

    const comments = ast.comments || [];
    if (comments.length === 0) return { modified: false, content };

    const preservePatterns = [
      /@vite-ignore/,
      /eslint-disable/,
      /eslint-enable/,
      /@ts-ignore/,
      /@ts-expect-error/,
    ];

    const toRemove = comments.filter((c) => {
      return !preservePatterns.some((pattern) => pattern.test(c.value));
    });

    if (toRemove.length === 0) return { modified: false, content };

    toRemove.sort((a, b) => b.start - a.start);

    let result = content;
    for (const comment of toRemove) {
      let start = comment.start;
      let end = comment.end;

      if (comment.type === 'CommentLine') {
        const lineStart = result.lastIndexOf('\n', start - 1);
        const prefix = result.slice(lineStart === -1 ? 0 : lineStart + 1, start);
        if (prefix.trim() === '') {
          start = lineStart === -1 ? 0 : lineStart + 1;
          if (result[end] === '\r') end++;
          if (result[end] === '\n') end++;
        }
      } else if (comment.type === 'CommentBlock') {
        const lineStart = result.lastIndexOf('\n', start - 1);
        const prefix = result.slice(lineStart === -1 ? 0 : lineStart + 1, start);
        const lineEnd = result.indexOf('\n', end);
        const suffix = lineEnd === -1 ? result.slice(end) : result.slice(end, lineEnd);
        if (prefix.trim() === '' && suffix.trim() === '') {
          start = lineStart === -1 ? 0 : lineStart + 1;
          end = lineEnd === -1 ? result.length : lineEnd + 1;
        }
      }

      result = result.slice(0, start) + result.slice(end);
    }

    result = result.replace(/\n{3,}/g, '\n\n');

    return { modified: true, count: toRemove.length, content: result };
  } catch (err) {
    console.warn(`Could not parse ${filePath}: ${err.message}`);
    return { modified: false, content };
  }
}

function stripSqlComments(content) {
  const lines = content.split('\n');
  let removed = 0;
  const filtered = lines.filter((line) => {
    const trimmed = line.trim();
    if (trimmed.startsWith('--')) {
      removed++;
      return false;
    }
    return true;
  });
  const result = filtered.join('\n').replace(/\n{3,}/g, '\n\n');
  return { modified: removed > 0, count: removed, content: result };
}

function stripCssComments(content) {
  let count = 0;
  const result = content.replace(/\/\*[\s\S]*?\*\//g, (match) => {
    count++;
    return '';
  }).replace(/\n{3,}/g, '\n\n');
  return { modified: count > 0, count, content: result };
}

function run() {
  let totalFiles = 0;
  let totalComments = 0;

  for (const dir of targetDirs) {
    const files = getAllFiles(dir);
    for (const file of files) {
      if (file.includes('strip-comments.js')) continue;

      const content = fs.readFileSync(file, 'utf8');
      const ext = path.extname(file);
      let outcome = { modified: false, count: 0, content };

      if (ext === '.js' || ext === '.jsx') {
        outcome = stripJsComments(content, file);
      } else if (ext === '.sql') {
        outcome = stripSqlComments(content);
      } else if (ext === '.css') {
        outcome = stripCssComments(content);
      }

      if (outcome.modified) {
        fs.writeFileSync(file, outcome.content, 'utf8');
        totalFiles++;
        totalComments += outcome.count;
        console.log(`Cleaned (${outcome.count} comments): ${path.relative(rootDir, file)}`);
      }
    }
  }

  console.log(`\nDone. Cleaned ${totalComments} comments across ${totalFiles} files.`);
}

run();
