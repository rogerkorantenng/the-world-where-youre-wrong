// The JSON schema sent to the model. Built from the engine's own field list so the two cannot drift.
// Ranges and lengths are checked in check.js: the API does not accept minimum/maximum and does not enforce maxLength.
import { SCHEMA } from '../public/app/engine.js';

export const TURN_AWAY = ['none', 'nothing_tried', 'no_result', 'link_only', 'too_many_groups', 'one_person', 'over_time', 'too_few', 'other'];
export const SIZES = ['not_said', 'small', 'medium', 'large', 'huge'];
export const WORDS = ['runners', 'people', 'thing', 'outcome'];
export const FIELDS = Object.keys(SCHEMA).filter(k => k !== 'rival'); // code runs every rival explanation itself
export const SOURCED = [...FIELDS, 'seen'];

const string = { type: 'string' }, integer = { type: 'integer' }, boolean = { type: 'boolean' };
const pick = values => ({ type: 'string', enum: values });
const object = properties => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });
const field = t => Array.isArray(t) ? pick(t) : t === 'bool' ? boolean : integer;

// Every field is required and none may be null: "not said" is an empty string, 'not_said' or 0.
export const READING_SCHEMA = object({
  can_run: boolean,
  turn_away: pick(TURN_AWAY),
  words: object(Object.fromEntries(WORDS.map(w => [w, string]))),
  claims: { type: 'array', items: string },
  retelling: string,
  health: boolean,
  study: object(Object.fromEntries(FIELDS.map(k => [k, field(SCHEMA[k])]))),
  seen: object({ size: pick(SIZES), yes_percent: integer }),
  from: object(Object.fromEntries(SOURCED.map(k => [k, string]))),
});
