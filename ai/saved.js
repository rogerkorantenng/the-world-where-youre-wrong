// Saved readings: real model answers to fixed texts. Used only when the visitor's text is that same text.
import files from './saved/index.js';

const key = text => text.trim().replace(/\s+/g, ' ').toLowerCase();
export function findSaved(text, saved = files) {
  const k = key(text); return saved.find(f => key(f.text) === k) ?? null;
}
