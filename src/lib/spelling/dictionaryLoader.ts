import type { NSpellInstance } from "nspell";

/**
 * Texas ELAR / History curriculum proper nouns and domain vocabulary that are
 * valid even though they may not appear in a general US English dictionary.
 */
export const TEXAS_CURRICULUM_WORDS: readonly string[] = [
  "Caddo",
  "Karankawa",
  "Coahuiltecan",
  "Jumano",
  "Cabeza",
  "de",
  "Vaca",
  "Alvar",
  "Nunez",
  "Pineda",
  "Alonso",
  "Alvarez",
  "Narvaez",
  "Panfilo",
  "Coronado",
  "Francisco",
  "Vazquez",
  "Estevanico",
  "Galveston",
  "Palo",
  "Duro",
  "Relacion",
  "Texan",
  "Texans",
  "Panhandle",
  "TEKS",
  "ELAR",
  "Piney",
  "longhorn",
  "longhorns",
];

/**
 * Widely accepted British / Commonwealth spelling variants that students
 * should NOT be penalized for using.
 */
export const ACCEPTED_BRITISH_VARIANTS: readonly string[] = [
  "colour",
  "colours",
  "coloured",
  "colouring",
  "colourful",
  "favourite",
  "favourites",
  "favour",
  "favours",
  "favoured",
  "theatre",
  "theatres",
  "centre",
  "centres",
  "centred",
  "neighbour",
  "neighbours",
  "neighbourhood",
  "neighbourhoods",
  "honour",
  "honours",
  "honoured",
  "honourable",
  "flavour",
  "flavours",
  "flavoured",
  "flavourful",
  "humour",
  "humorous",
  "labour",
  "labours",
  "laboured",
  "harbour",
  "harbours",
  "travelled",
  "travelling",
  "traveller",
  "travellers",
  "cancelled",
  "cancelling",
  "labelled",
  "labelling",
  "modelled",
  "modelling",
  "organise",
  "organises",
  "organised",
  "organising",
  "organisation",
  "realise",
  "realises",
  "realised",
  "realising",
  "recognise",
  "recognises",
  "recognised",
  "recognising",
  "analyse",
  "analyses",
  "analysed",
  "analysing",
  "practise",
  "practises",
  "practised",
  "practising",
  "defence",
  "offence",
  "licence",
  "catalogue",
  "catalogues",
  "dialogue",
  "dialogues",
  "grey",
  "greys",
  "greyish",
  "plough",
  "ploughed",
  "programme",
  "programmes",
  "cheque",
  "cheques",
  "jewellery",
  "marvellous",
  "skilful",
  "fulfil",
  "fulfilled",
  "woollen",
  "pyjamas",
  "cosy",
  "apologise",
  "apologised",
  "apologising",
  "memorise",
  "memorised",
  "emphasise",
  "emphasised",
  "behaviour",
  "behaviours",
  "rumour",
  "rumours",
  "valour",
  "splendour",
  "odour",
  "vapour",
  "metre",
  "metres",
  "litre",
  "litres",
  "kilometre",
  "kilometres",
];

let cachedSpellCheckerPromise: Promise<NSpellInstance> | null = null;

/**
 * Loads `nspell` + `dictionary-en` ONCE per server/test runtime and caches the
 * initialized instance as a singleton so dictionary parsing NEVER happens on
 * every keystroke or request and adds 0 KB to the browser client bundle.
 */
export async function getEnglishSpellChecker(): Promise<NSpellInstance> {
  if (!cachedSpellCheckerPromise) {
    cachedSpellCheckerPromise = (async () => {
      const [{ default: dictionaryEn }, { default: nspell }] = await Promise.all([
        import("dictionary-en"),
        import("nspell"),
      ]);
      const checker = nspell(dictionaryEn);

      for (const word of TEXAS_CURRICULUM_WORDS) {
        checker.add(word);
        checker.add(word.toLowerCase());
      }
      for (const variant of ACCEPTED_BRITISH_VARIANTS) {
        checker.add(variant);
      }

      return checker;
    })();
  }
  return cachedSpellCheckerPromise;
}
