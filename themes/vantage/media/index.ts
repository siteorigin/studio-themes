/**
 * Vantage's sample pictures: original, fictional, AI-generated photographs in the public domain (see NOTICE.md), shown
 * by its site kits, layouts and patterns through `sampleImage('<id>')`.
 */
import { fileURLToPath } from 'node:url';
import type { PackMediaSource } from '@catalogue/pack';

/** Public domain (NOTICE.md): the only licence Studio accepts for a first-party theme's sample picture. */
const LICENSE = 'CC0-1.0';
const photo = (id: string, name: string, alt: string, extension: 'jpg' | 'webp' = 'jpg'): PackMediaSource => ({ id, src: fileURLToPath(new URL(`./${id}.${extension}`, import.meta.url)), name, alt, license: LICENSE });

export const VANTAGE_MEDIA: PackMediaSource[] = [
  // Foldwell Press: printers and bookbinders
  photo('foldwell-horizon', 'Books on the bench', 'A sewn book block, thread and a bone folder at the front of a workshop bench, a row of cloth-bound books in muted colours behind'),
  photo('foldwell-proofs', 'Comparing the inner margins', 'A sewn book opens flat above a glued book whose pages curve into the spine. The blue lines in the lower book come closer to the fold.'),
  photo('foldwell-spine', 'Sewn spine', 'Close up of the kettle stitches sewn across the spine of a book block'),
  photo('foldwell-letterpress', 'Platen press', 'A small cast-iron letterpress platen beside a stack of freshly printed cream cards'),
  photo('foldwell-sewing', 'Sewing a book', 'Hands sewing folded sections onto tapes on a bookbinder’s sewing frame'),
  photo('foldwell-large-format', 'Large format', 'A wide-format printer feeding out a large blue and grey poster print'),
  // Kestrel Event Hire: staging, sound and lighting
  photo('kestrel-horizon', 'Setting up a stage', 'Crew setting up a low stage under a lighting rig in a warehouse, flight cases on the floor'),
  photo('kestrel-lamp', 'Lamp on the truss', 'A gloved hand tightening the clamp of a stage lamp glowing amber on a silver lighting truss'),
  photo('kestrel-faders', 'Faders', 'A finger resting on one fader of a mixing desk, its level meters lit'),
  photo('kestrel-staging', 'Truss in a field', 'Two crew members carrying a length of aluminium truss across a field beside a marquee at sunset'),
  photo('kestrel-hall', 'Hall dressed for a reception', 'A village hall with long dressed tables, festoon lights and two speakers on stands at dusk'),
  // Morrow Cycle Co.: bikes, workshop and rides
  photo('morrow-horizon', 'The shop', 'Bicycles hanging in a row along a white brick wall, a bike on a repair stand by a workbench'),
  photo('morrow-town', 'Town bikes', 'Blue step-through town bike with fenders and a rear rack', 'webp'),
  photo('morrow-touring', 'Touring bikes', 'Steel touring bike with a rear pannier', 'webp'),
  photo('morrow-gravel', 'Gravel bikes', 'Green gravel bike with drop bars and wide tires', 'webp'),
  photo('morrow-hub', 'Hub', 'Close up of a polished wheel hub with its spokes laced around it'),
  photo('morrow-truing', 'Truing a wheel on the stand', 'A hand turning a red spoke key on a spoke nipple at the rim of a wheel held in a blue repair stand'),
  photo('morrow-workshop', 'Truing a wheel', 'A mechanic in a canvas apron truing a wheel in a truing stand'),
  photo('morrow-river-ride', 'River ride', 'Cyclists riding single file along a river in the Pacific Northwest.', 'webp'),
  photo('morrow-ride', 'Saturday ride', 'Five cyclists riding single file along a quiet country lane between hedgerows'),
  // The Saturday School: adult short courses
  photo('saturday-eve', 'Eve Ford', 'Eve Ford at the pottery wheel with a freshly thrown bowl', 'webp'),
  photo('saturday-ben', 'Ben Carter', 'Ben Carter beside a raised bed of salad greens at St Anne’s Hall', 'webp'),
  photo('saturday-nora', 'Nora Bell', 'Nora Bell beside a watercolour landscape on her studio easel', 'webp'),
  photo('saturday-horizon', 'Saturday class', 'Children and adults making pots and painting around a long table in a bright art room'),
  photo('saturday-thumbprint', 'Pinch pot', 'A small unglazed clay pinch pot with thumbprints pressed into its rim'),
  photo('saturday-bowl', 'Wheel-thrown bowl', 'A small amber bowl with throwing rings visible under the glaze and a low trimmed foot'),
  photo('saturday-pinch', 'Making a pinch pot', 'Two hands pressing a thumb into the wall of a small grey clay pinch pot'),
  photo('saturday-painting', 'Evening watercolour', 'Adults painting watercolour landscapes at easels under warm lamps'),
  photo('saturday-garden', 'School garden', 'Raised vegetable beds with watering cans and trowels in a school garden')
];
