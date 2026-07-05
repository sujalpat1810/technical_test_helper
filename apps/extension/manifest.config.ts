import { defineManifest } from '@crxjs/vite-plugin';

/**
 * Manifest V3.
 *
 * Deliberately minimal permissions:
 *  - `sidePanel`  — the assistant lives in a visible side panel, not an overlay.
 *  - `storage`    — remember the user's last mode/language locally.
 *  - host_permissions is limited to the LOCAL gateway. We do NOT request broad
 *    host access, and there is no content script injecting into arbitrary pages.
 *    This is intentional: see docs/INTEGRITY.md — the tool is for authorized
 *    practice and must not interfere with proctored/assessment sites.
 */
export default defineManifest({
  manifest_version: 3,
  name: 'Technical Test Helper',
  version: '0.1.0',
  description:
    'AI coding & interview learning assistant — hints, explanations, debugging, complexity, and code review. For authorized practice only.',
  action: {
    default_title: 'Open Technical Test Helper (Ctrl+Shift+Y)',
  },
  commands: {
    _execute_action: {
      suggested_key: { default: 'Ctrl+Shift+Y', mac: 'Command+Shift+Y' },
      description: 'Open Technical Test Helper side panel',
    },
  },
  background: {
    service_worker: 'src/background.ts',
    type: 'module',
  },
  side_panel: {
    default_path: 'index.html',
  },
  permissions: ['sidePanel', 'storage'],
  host_permissions: ['http://localhost:8787/*'],
});
