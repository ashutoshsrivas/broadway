/**
 * Turns a line that has been typed, or pasted, in capitals into ordinary
 * prose.
 *
 * Brands supply their copy in capitals -- it is how the houses write for
 * their own lookbooks -- and it arrives in the catalogue that way. A
 * paragraph of capitals is markedly slower to read than the same words in
 * sentence case, because the eye reads word shapes and capitals have none:
 * every word is the same rectangle.
 *
 * This runs when the text is displayed rather than rewriting what the shop
 * typed. That matters twice over: the shop's own words are never altered in
 * the database, and the next description pasted in capitals is fixed too,
 * with nobody having to remember.
 *
 * It only acts on text that is overwhelmingly capitals. A heading in title
 * case, a name, a line with one shouted word in it -- all pass through
 * untouched, which is the point: this is for the paragraph that is entirely
 * capitals, not for policing the shop's writing.
 */

/** Acronyms and units that are capitals on purpose. */
const ALWAYS_CAPS = [
  "UV", "UVA", "UVB", "UVC", "AR", "CR", "TR", "GST", "LED", "OLED", "3D",
  "HD", "XL", "XXL", "USB", "USA", "UK", "UAE", "EU", "ID", "PD", "RX", "SPF",
];

/** Places and houses that keep their capital wherever they appear. */
const PROPER = [
  "India", "Italy", "Japan", "Germany", "France", "Austria", "Switzerland",
  "China", "Korea", "Vietnam", "Spain", "Portugal", "Belgium", "Netherlands",
  "Berlin", "Milan", "Paris", "London", "Tokyo", "New York", "Delhi",
  "Mussoorie", "Uttarakhand", "Himalayas", "Mall",
  "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday",
  "January", "February", "March", "April", "May", "June", "July", "August",
  "September", "October", "November", "December",
];

/** Is this text shouting? */
function isShouting(text: string): boolean {
  const letters = text.replace(/[^A-Za-z]/g, "");
  // Short strings are left alone. "XL", "UV400", a size, a code -- all of
  // these are legitimately capitals and all of them are short.
  if (letters.length < 16) return false;
  const caps = text.replace(/[^A-Z]/g, "").length;
  return caps / letters.length > 0.85;
}

/** Capitalise the first letter, leave the rest. */
function upFirst(word: string): string {
  return word.charAt(0).toUpperCase() + word.slice(1);
}

/**
 * @param text  what the shop stored
 * @param names proper nouns from the catalogue itself -- brand and category
 *              names -- so "KUBORAUM" comes back as "Kuboraum" rather than
 *              as "kuboraum" mid-sentence.
 */
export function sentenceCase(text: string, names: string[] = []): string {
  if (!text || !isShouting(text)) return text;

  let out = text.toLowerCase();

  // Capitals again at the start of the text and after . ! ? or a line break.
  // The lookbehind keeps the punctuation in place; replacing the whole match
  // would eat the space and run the sentences together.
  out = out.replace(/(^|[.!?]\s+|\n\s*)([a-z])/g, (_, lead, ch) => lead + ch.toUpperCase());

  // "i" on its own, which no amount of sentence logic will catch.
  out = out.replace(/\bi\b/g, "I");

  for (const word of ALWAYS_CAPS) {
    out = out.replace(new RegExp(`\\b${word}\\b`, "gi"), word);
  }

  // Longest first, so "New York" is matched before "York" could be, and a
  // house whose name contains another's is not half-replaced.
  for (const name of [...PROPER, ...names].sort((a, b) => b.length - a.length)) {
    const safe = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    out = out.replace(new RegExp(`\\b${safe}\\b`, "gi"), name);
  }

  // A name at the head of a sentence must still carry its capital even if it
  // is not in any list -- the lists cannot know every house.
  return out.replace(/(^|[.!?]\s+|\n\s*)([a-z])/g, (_, lead, ch) => lead + upFirst(ch));
}
