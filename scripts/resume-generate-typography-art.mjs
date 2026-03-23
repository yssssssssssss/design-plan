#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const skillDir = path.resolve(__dirname, '..');

function usage(code = 0) {
  console.log('Usage: node skills/design-plan/scripts/resume-generate-typography-art.mjs --run-id <runId>');
  process.exit(code);
}
function parseArgs(argv) {
  const rest = argv.slice(2);
  const args = { runId: '' };
  for (let i = 0; i < rest.length; i++) {
    const a = rest[i];
    if (a === '--run-id') args.runId = String(rest[++i] || '');
    else if (a === '--help' || a === '-h') usage(0);
  }
  if (!args.runId) usage(1);
  return args;
}
function readSimpleEnvFile(filePath) {
  try {
    if (!fs.existsSync(filePath)) return {};
    const text = fs.readFileSync(filePath, 'utf8');
    const result = {};
    for (const rawLine of text.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#')) continue;
      const idx = line.indexOf('=');
      if (idx <= 0) continue;
      result[line.slice(0, idx).trim()] = line.slice(idx + 1).trim();
    }
    return result;
  } catch {
    return {};
  }
}
function readJson(p) { return JSON.parse(fs.readFileSync(p, 'utf8')); }
function writeJson(p, data) { fs.writeFileSync(p, JSON.stringify(data, null, 2), 'utf8'); }
function ensureDataUrl(imageData, mimeType = 'image/jpeg') {
  const trimmed = String(imageData || '').trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('data:')) return trimmed;
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) return trimmed;
  return `data:${mimeType};base64,${trimmed}`;
}
async function postJson(url, apiKey, body) {
  const response = await fetch(url, { method: 'POST', headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json', Accept: '*/*' }, body: JSON.stringify(body) });
  const text = await response.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = { raw: text }; }
  if (!response.ok) throw new Error(typeof data?.error?.message === 'string' ? data.error.message : text || `HTTP ${response.status}`);
  return data;
}
function extractGeminiImage(data) {
  if (Array.isArray(data?.candidates)) {
    for (const candidate of data.candidates) {
      for (const part of candidate?.content?.parts || []) {
        const inline = part?.inline_data || part?.inlineData;
        if (inline?.data) return ensureDataUrl(inline.data, inline.mime_type || inline.mimeType || 'image/jpeg');
      }
    }
  }
  if (Array.isArray(data?.data) && data.data[0]?.b64_json) return ensureDataUrl(data.data[0].b64_json, 'image/jpeg');
  return null;
}
function extractJimengImage(data) {
  if (Array.isArray(data?.data) && data.data[0]) {
    const item = data.data[0];
    if (item.b64_json) return ensureDataUrl(item.b64_json, 'image/jpeg');
    if (item.url) return item.url;
  }
  return null;
}
function buildPrompt(meta, brief) {
  const title = brief?.title || meta?.query || '节日海报';
  const query = meta?.query || brief?.title || '电商海报';
  const paletteIntent = brief?.palette?.designIntent || '';
  const typoHint = [brief?.typography?.pairing, brief?.strategy?.typographyLayout].filter(Boolean).join(' ');
  return `请基于用户需求“${query}”生成一张艺术化标题字型参考图。主标题文字为“${title}”。仅聚焦字体设计本身，不要生成完整海报，不要复杂场景，不要商品主体，不要人物，不要包装，不要装饰插画，不要额外文案。画面必须以单个主标题字型为唯一主体，居中构图，必须为纯白色背景（#FFFFFF），禁止渐变背景、纹理背景、场景背景、装饰背景，强调中文字体设计、花体、书写感、装饰性 display、高级感、节庆浪漫氛围，适合品牌海报 KV 与电商活动头图。输出应更像字体提案 / 标题字设计稿，而不是海报成品。补充语义：${paletteIntent} ${typoHint}`;
}

const args = parseArgs(process.argv);
const historyDir = path.join(skillDir, 'history', args.runId);
const meta = readJson(path.join(historyDir, 'meta.json'));
const brief = readJson(path.join(historyDir, 'brief.json'));
const env = readSimpleEnvFile(path.join(skillDir, 'env.local'));
const GEMINI_API_URL = env.VITE_GEMINI_IMAGE_API_URL || 'https://modelservice.jdcloud.com/v1/images/gemini_flash/generations';
const GEMINI_API_KEY = env.VITE_GEMINI_API_KEY || '';
const JIMENG_API_URL = env.VITE_JIMENG_IMAGE_API_URL || 'https://modelservice.jdcloud.com/v1/imageEdit/generations';
const JIMENG_API_KEY = env.VITE_JIMENG_API_KEY || GEMINI_API_KEY;
const prompt = buildPrompt(meta, brief);
const [geminiResult, doubaoResult] = await Promise.allSettled([
  GEMINI_API_KEY ? postJson(GEMINI_API_URL, GEMINI_API_KEY, { model: 'Gemini 3-Pro-Image-Preview', contents: { role: 'USER', parts: [{ text: prompt }] }, generation_config: { response_modalities: ['TEXT', 'IMAGE'] }, stream: false }) : Promise.reject(new Error('Gemini API key missing')),
  JIMENG_API_KEY ? postJson(JIMENG_API_URL, JIMENG_API_KEY, { model: 'doubao-seedream-4-5-251128', prompt, size: '2K', sequential_image_generation: 'disabled', response_format: 'b64_json', watermark: true }) : Promise.reject(new Error('Jimeng API key missing')),
]);
const payload = {
  prompt,
  generatedAt: new Date().toISOString(),
  title: brief?.title || meta?.query || '节日海报',
  query: meta?.query || '',
  models: [
    geminiResult.status === 'fulfilled' ? { model: 'gemini', label: 'Gemini', url: extractGeminiImage(geminiResult.value) || '', error: extractGeminiImage(geminiResult.value) ? null : 'No image data in response' } : { model: 'gemini', label: 'Gemini', url: '', error: String(geminiResult.reason?.message || geminiResult.reason || '生成失败') },
    doubaoResult.status === 'fulfilled' ? { model: 'doubao', label: 'Doubao', url: extractJimengImage(doubaoResult.value) || '', error: extractJimengImage(doubaoResult.value) ? null : 'No image data in response' } : { model: 'doubao', label: 'Doubao', url: '', error: String(doubaoResult.reason?.message || doubaoResult.reason || '生成失败') },
  ]
};
writeJson(path.join(historyDir, 'typography-art.json'), payload);
const publicHistory = path.join(skillDir, 'moodboard_2026', 'client', 'public', 'history', args.runId);
fs.mkdirSync(publicHistory, { recursive: true });
writeJson(path.join(publicHistory, 'typography-art.json'), payload);
console.log(`[resume-typography-art] wrote ${args.runId}`);
