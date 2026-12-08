declare module "nspell" {
  export interface NSpellDictionary {
    aff: Uint8Array | Buffer | string;
    dic: Uint8Array | Buffer | string;
  }

  export interface NSpellInstance {
    correct(word: string): boolean;
    suggest(word: string): string[];
    add(word: string, model?: string): NSpellInstance;
    remove(word: string): NSpellInstance;
    personal(dic: Uint8Array | Buffer | string): NSpellInstance;
  }

  export default function nspell(
    dictionary: NSpellDictionary | Uint8Array | Buffer | string,
    dic?: Uint8Array | Buffer | string,
  ): NSpellInstance;
}
