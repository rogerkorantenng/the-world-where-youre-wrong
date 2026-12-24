// Saved readings: real model answers to fixed texts. Used only when the visitor's text is that same text.
import files from './saved/index.js';

const key = text => text.trim().replace(/\s+/g, ' ').toLowerCase();
// A picked claim counts as the same request only if it is the claim that saved reading was made for.
export function findSaved(text, claim, saved = files) {
  return saved.find(f => key(f.text) === key(text) && (claim ? key(f.reading.claims[0] ?? '') === key(claim) : !f.claim)) ?? null;
}
