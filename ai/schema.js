// The JSON schema sent to the model. Built from the engine's own field list so the two cannot drift.
// Ranges and lengths are checked in check.js: the API does not accept minimum/maximum and does not enforce maxLength.
import { SCHEMA } from '../public/app/engine.js';

export const TURN_AWAY = ['none', 'nothing_tried', 'no_result', 'link_only', 'too_many_groups', 'one_person', 'over_time', 'too_few', 'other'];
export const PAPER_AWAY = ['none', 'nothing_tried', 'link_only', 'too_many_groups', 'too_few', 'over_time', 'not_stated', 'no_result', 'other'];
export const FOUND = ['as_claimed', 'no_difference', 'opposite', 'not_said'];
export const SIZES = ['not_said', 'small', 'medium', 'large', 'huge'];
export const WORDS = ['runners', 'people', 'thing', 'outcome'];
export const FIELDS = Object.keys(SCHEMA).filter(k => k !== 'rival'); // code runs every rival explanation itself
export const SOURCED = [...FIELDS, 'seen'];

const string = { type: 'string' }, integer = { type: 'integer' }, boolean = { type: 'boolean' };
const pick = values => ({ type: 'string', enum: values });
const object = properties => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });
const field = t => Array.isArray(t) ? pick(t) : t === 'bool' ? boolean : integer;

// Every field is required and none may be null: "not said" is an empty string, 'not_said' or 0.
const build = (away, extra, sourced) => object({
  can_run: boolean,
  turn_away: pick(away),
  words: object(Object.fromEntries(WORDS.map(w => [w, string]))),
  claims: { type: 'array', items: string },
  retelling: string,
  health: boolean,
  study: object(Object.fromEntries(FIELDS.map(k => [k, field(SCHEMA[k])]))),
  seen: object({ size: pick(SIZES), yes_percent: integer }),
  ...extra,
  from: object(Object.fromEntries(sourced.map(k => [k, string]))),
});
export const RIVALS = ['none', ...SCHEMA.rival];
// A sentence or two from a visitor: the same form, plus one other explanation for code to test.
const told = build(TURN_AWAY, { found: pick(FOUND), rival: object({ name: pick(RIVALS), because: string, say: string }) }, [...SOURCED, 'found']);
// Their words come before the values, so each value is read off the words and not the other way round.
const TELL_ORDER = ['can_run', 'turn_away', 'from', 'found', 'study', 'seen', 'rival', 'words', 'claims', 'retelling', 'health'];
export const TELL_SCHEMA = { ...told, required: TELL_ORDER, properties: Object.fromEntries(TELL_ORDER.map(k => [k, told.properties[k]])) };
export const READING_SCHEMA = build(TURN_AWAY, {}, SOURCED);
export const PAPER_SCHEMA = build(PAPER_AWAY, { found: pick(FOUND) }, [...SOURCED, 'found']);   // for a published study
