'use strict';
// Fails if the manifest points at a file that does not exist or asks for more than it should.
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const m = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'));
const problems = [];
const need = [m.action.default_popup, ...Object.values(m.icons), 'lib/md.js', 'content.js', 'popup.js', 'popup.css'];
for (const f of need) if (!fs.existsSync(path.join(root, f))) problems.push('missing file: ' + f);
if (m.manifest_version !== 3) problems.push('manifest_version must be 3');
const allowed = new Set(['activeTab', 'scripting']);
for (const p of m.permissions || []) if (!allowed.has(p)) problems.push('unexpected permission: ' + p);
if (m.host_permissions) problems.push('host_permissions must stay empty');
if (m.version !== require('../package.json').version) problems.push('manifest and package versions differ');
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
console.log('manifest ok: v' + m.version + ', permissions: ' + (m.permissions || []).join(', '));
