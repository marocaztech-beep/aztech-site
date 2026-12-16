// Copies Font Awesome (CSS + fonts) into assets/vendor so no external CDN is needed.
const fs = require('fs');
const path = require('path');
const from = path.join(__dirname, '..', 'node_modules', '@fortawesome', 'fontawesome-free');
const to = path.join(__dirname, '..', 'assets', 'vendor', 'fontawesome');
for (const dir of ['css', 'webfonts']) {
  fs.mkdirSync(path.join(to, dir), { recursive: true });
}
fs.copyFileSync(path.join(from, 'css', 'all.min.css'), path.join(to, 'css', 'all.min.css'));
for (const file of fs.readdirSync(path.join(from, 'webfonts'))) {
  if (file.endsWith('.woff2')) fs.copyFileSync(path.join(from, 'webfonts', file), path.join(to, 'webfonts', file));
}
console.log('Font Awesome copied');

// Supabase client for the admin panel
const sbDir = path.join(__dirname, '..', 'assets', 'vendor', 'supabase');
fs.mkdirSync(sbDir, { recursive: true });
fs.copyFileSync(
  path.join(__dirname, '..', 'node_modules', '@supabase', 'supabase-js', 'dist', 'umd', 'supabase.js'),
  path.join(sbDir, 'supabase.js')
);
console.log('Supabase client copied');
