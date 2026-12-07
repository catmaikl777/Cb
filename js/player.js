import { compileProject, validateProject } from './compiler.js';
import { downloadText, safeFilename } from './util.js';

let runtimePromise = null;

export function getRuntimeSource() {
  if (!runtimePromise) {
    runtimePromise = (async () => {
      const urls = [
        new URL('../runtime.js', import.meta.url).href,
        new URL('runtime.js', document.baseURI).href,
      ];
      let lastError = null;
      for (const url of urls) {
        try {
          const res = await fetch(url, { cache: 'no-cache' });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const text = await res.text();
          if (!text.includes('BlockForgeRuntime')) throw new Error('Неверный runtime');
          return text;
        } catch (err) {
          lastError = err;
        }
      }
      throw new Error(`Не удалось загрузить runtime: ${lastError?.message || 'unknown'}`);
    })();
  }
  return runtimePromise;
}

function safeInlineScript(text) {
  return String(text).replace(/<\/script/gi, '<\\/script');
}

export async function buildGameHtml(project, { preview = false } = {}) {
  const errors = validateProject(project);
  if (errors.length) throw new Error(errors[0]);
  const data = compileProject(project);
  const runtime = await getRuntimeSource();
  const dataJson = JSON.stringify(data).replace(/</g, '\\u003c');
  const title = String(project.name || 'Игра').replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
  return `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover">
<meta name="theme-color" content="#000000">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<title>${title}</title>
<style>
  html, body { margin: 0; padding: 0; width: 100%; height: 100%; background: #000; overflow: hidden; }
  * { -webkit-tap-highlight-color: transparent; }
</style>
</head>
<body>
<script>${safeInlineScript(runtime)}</script>
<script>BlockForgeRuntime.boot(${dataJson});</script>
</body>
</html>`;
}

export async function exportGameHtml(project) {
  const html = await buildGameHtml(project);
  downloadText(`${safeFilename(project.name, 'game')}.html`, html, 'text/html');
}

export function exportProjectJson(project) {
  const json = JSON.stringify(project, null, 2);
  downloadText(`${safeFilename(project.name, 'project')}.blockforge.json`, json, 'application/json');
}

export function parseImportedProject(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('Файл не является корректным JSON');
  }
  if (!data || typeof data !== 'object') throw new Error('Пустой проект');
  if (!Array.isArray(data.scenes) || !Array.isArray(data.objectTypes)) {
    throw new Error('Это не проект BlockForge');
  }
  if (!data.settings || typeof data.settings !== 'object') data.settings = {};
  if (!data.assets) data.assets = { images: {}, sounds: {} };
  if (!data.assets.images) data.assets.images = {};
  if (!data.assets.sounds) data.assets.sounds = {};
  if (!Array.isArray(data.variables)) data.variables = [];
  if (!Array.isArray(data.gameScripts)) data.gameScripts = [];
  return data;
}
