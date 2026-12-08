export type SentenceCompleteness = "complete" | "incomplete" | "uncertain";

export type SentenceStructureType =
  | "simple"
  | "imperative"
  | "compound"
  | "complex"
  | "question"
  | "fragment_missing_verb"
  | "dependent_clause_fragment"
  | "participle_fragment"
  | "fused_run_on"
  | "comma_splice_run_on"
  | "unknown";

export interface SentenceStructureAnalysis {
  completeness: SentenceCompleteness;
  structureType: SentenceStructureType;
  hasSubject: boolean;
  hasFiniteVerb: boolean;
  isImperative: boolean;
  wordCount: number;
  guidingQuestion: string | null;
}

const SUBORDINATING_CONJUNCTIONS = new Set<string>([
  "because",
  "although",
  "though",
  "while",
  "since",
  "unless",
  "when",
  "whenever",
  "if",
  "until",
  "whereas",
  "before",
  "after",
  "once",
]);

const COORDINATING_CONJUNCTIONS = new Set<string>([
  "and",
  "but",
  "or",
  "so",
  "yet",
  "nor",
  "for",
]);

const DETERMINERS = new Set<string>([
  "the",
  "a",
  "an",
  "this",
  "that",
  "these",
  "those",
  "my",
  "your",
  "his",
  "her",
  "its",
  "our",
  "their",
  "some",
  "many",
  "few",
  "several",
  "every",
  "each",
  "all",
  "most",
  "no",
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
]);

const PREPOSITIONS = new Set<string>([
  "in",
  "on",
  "at",
  "to",
  "for",
  "from",
  "with",
  "without",
  "through",
  "across",
  "along",
  "near",
  "under",
  "over",
  "between",
  "beside",
  "inside",
  "outside",
  "toward",
  "towards",
  "into",
  "onto",
  "during",
  "around",
  "about",
  "of",
  "by",
  "before",
  "after",
  "above",
  "below",
  "behind",
  "beneath",
  "beyond",
  "within",
  "against",
  "among",
]);

const SUBJECT_PRONOUNS = new Set<string>([
  "i",
  "you",
  "he",
  "she",
  "it",
  "we",
  "they",
  "who",
  "everyone",
  "someone",
  "nobody",
  "there",
  "here",
]);

const AUXILIARY_AND_MODALS = new Set<string>([
  "am",
  "is",
  "are",
  "was",
  "were",
  "be",
  "has",
  "have",
  "had",
  "do",
  "does",
  "did",
  "will",
  "would",
  "can",
  "could",
  "should",
  "shall",
  "may",
  "might",
  "must",
  "don't",
  "doesn't",
  "didn't",
  "won't",
  "wouldn't",
  "couldn't",
  "shouldn't",
  "can't",
  "isn't",
  "aren't",
  "wasn't",
  "weren't",
  "haven't",
  "hasn't",
  "hadn't",
  "i'm",
  "i've",
  "i'll",
  "i'd",
  "you're",
  "you've",
  "you'll",
  "you'd",
  "we're",
  "we've",
  "we'll",
  "we'd",
  "they're",
  "they've",
  "they'll",
  "they'd",
  "he's",
  "she's",
  "it's",
  "that's",
  "there's",
]);

/**
 * Common finite base/irregular/inflected English verbs (covers elementary,
 * narrative, and informational writing including short 2-word sentences).
 */
const COMMON_FINITE_VERBS = new Set<string>([
  // Irregular past & base verbs
  "go", "goes", "went",
  "come", "comes", "came",
  "run", "runs", "ran",
  "fly", "flies", "flew",
  "eat", "eats", "ate",
  "drink", "drinks", "drank",
  "see", "sees", "saw",
  "say", "says", "said",
  "make", "makes", "made",
  "take", "takes", "took",
  "give", "gives", "gave",
  "get", "gets", "got",
  "know", "knows", "knew",
  "think", "thinks", "thought",
  "feel", "feels", "felt",
  "find", "finds", "found",
  "tell", "tells", "told",
  "keep", "keeps", "kept",
  "leave", "leaves", "left",
  "begin", "begins", "began",
  "grow", "grows", "grew",
  "hear", "hears", "heard",
  "hold", "holds", "held",
  "stand", "stands", "stood",
  "sit", "sits", "sat",
  "sleep", "sleeps", "slept",
  "wake", "wakes", "woke",
  "speak", "speaks", "spoke",
  "write", "writes", "wrote",
  "read", "reads",
  "swim", "swims", "swam",
  "sing", "sings", "sang",
  "draw", "draws", "drew",
  "bring", "brings", "brought",
  "buy", "buys", "bought",
  "catch", "catches", "caught",
  "throw", "throws", "threw",
  "fall", "falls", "fell",
  "break", "breaks", "broke",
  "drive", "drives", "drove",
  "ride", "rides", "rode",
  "wear", "wears", "wore",
  "hide", "hides", "hid",
  "shine", "shines", "shone",
  "blow", "blows", "blew",
  "freeze", "freezes", "froze",
  "choose", "chooses", "chose",
  "ring", "rings", "rang",
  "teach", "teaches", "taught",
  "fight", "fights", "fought",
  "win", "wins", "won",
  "lose", "loses", "lost",
  "send", "sends", "sent",
  "spend", "spends", "spent",
  "build", "builds", "built",
  "weave", "weaves", "wove",
  "creep", "creeps", "crept",
  "leap", "leaps", "leapt",
  "sweep", "sweeps", "swept",
  "meet", "meets", "met",
  "put", "puts",
  "set", "sets",
  "cut", "cuts",
  "hit", "hits",
  "let", "lets",
  "become", "becomes", "became",
  "understand", "understands", "understood",
  "mean", "means", "meant",
  "pay", "pays", "paid",
  // Common regular base & present/3rd-person verbs
  "stop", "stops", "stopped",
  "wait", "waits", "waited",
  "look", "looks", "looked",
  "listen", "listens", "listened",
  "watch", "watches", "watched",
  "walk", "walks", "walked",
  "play", "plays", "played",
  "work", "works", "worked",
  "live", "lives", "lived",
  "love", "loves", "loved",
  "like", "likes", "liked",
  "want", "wants", "wanted",
  "need", "needs", "needed",
  "help", "helps", "helped",
  "try", "tries", "tried",
  "use", "uses", "used",
  "move", "moves", "moved",
  "stay", "stays", "stayed",
  "turn", "turns", "turned",
  "start", "starts", "started",
  "finish", "finishes", "finished",
  "continue", "continues", "continued",
  "change", "changes", "changed",
  "open", "opens", "opened",
  "close", "closes", "closed",
  "ask", "asks", "asked",
  "answer", "answers", "answered",
  "call", "calls", "called",
  "talk", "talks", "talked",
  "show", "shows", "showed",
  "seem", "seems", "seemed",
  "appear", "appears", "appeared",
  "believe", "believes", "believed",
  "remember", "remembers", "remembered",
  "learn", "learns", "learned",
  "study", "studies", "studied",
  "bark", "barks", "barked",
  "meow", "meows", "meowed",
  "chirp", "chirps", "chirped",
  "roar", "roars", "roared",
  "jump", "jumps", "jumped",
  "hop", "hops", "hopped",
  "climb", "climbs", "climbed",
  "crawl", "crawls", "crawled",
  "sprint", "sprints", "sprinted",
  "dash", "dashes", "dashed",
  "dart", "darts", "darted",
  "bolt", "bolts", "bolted",
  "race", "races", "raced",
  "gallop", "gallops", "galloped",
  "glide", "glides", "glided",
  "soar", "soars", "soared",
  "flutter", "flutters", "fluttered",
  "tiptoe", "tiptoes", "tiptoed",
  "march", "marches", "marched",
  "wander", "wanders", "wandered",
  "roam", "roams", "roamed",
  "paddle", "paddles", "paddled",
  "sail", "sails", "sailed",
  "travel", "travels", "traveled", "travelled",
  "arrive", "arrives", "arrived",
  "survive", "survives", "survived",
  "thrive", "thrives", "thrived",
  "flourish", "flourishes", "flourished",
  "farm", "farms", "farmed",
  "harvest", "harvests", "harvested",
  "hunt", "hunts", "hunted",
  "gather", "gathers", "gathered",
  "fish", "fishes", "fished",
  "trade", "trades", "traded",
  "share", "shares", "shared",
  "protect", "protects", "protected",
  "explore", "explores", "explored",
  "discover", "discovers", "discovered",
  "map", "maps", "mapped",
  "carve", "carves", "carved",
  "construct", "constructs", "constructed",
  "create", "creates", "created",
  "explain", "explains", "explained",
  "describe", "describes", "described",
  "compare", "compares", "compared",
  "prove", "proves", "proved",
  "cause", "causes", "caused",
  "reshape", "reshapes", "reshaped",
  "transform", "transforms", "transformed",
  "sustain", "sustains", "sustained",
  "smile", "smiles", "smiled",
  "grin", "grins", "grinned",
  "frown", "frowns", "frowned",
  "laugh", "laughs", "laughed",
  "cry", "cries", "cried",
  "sigh", "sighs", "sighed",
  "gasp", "gasps", "gasped",
  "tremble", "trembles", "trembled",
  "shiver", "shivers", "shivered",
  "fidget", "fidgets", "fidgeted",
  "sweat", "sweats", "sweated",
  "shake", "shakes", "shook",
  "burn", "burns", "burned",
  "glow", "glows", "glowed",
  "shimmer", "shimmers", "shimmered",
  "whisper", "whispers", "whispered",
  "shout", "shouts", "shouted",
  "crash", "crashes", "crashed",
  "cheer", "cheers", "cheered",
  "celebrate", "celebrates", "celebrated",
  "cook", "cooks", "cooked",
  "bake", "bakes", "baked",
  "paint", "paints", "painted",
  "clean", "cleans", "cleaned",
  "kick", "kicks", "kick", "kicked",
  "pull", "pulls", "pulled",
  "push", "pushes", "pushed",
  "carry", "carries", "carried",
  "drop", "drops", "dropped",
  "pick", "picks", "picked",
  "save", "saves", "saved",
  "follow", "follows", "followed",
  "lead", "leads", "led",
  "remain", "remains", "remained",
  "exist", "exists", "existed",
  "happen", "happens", "happened",
  "depend", "depends", "depended",
  "rely", "relies", "relied",
  "care", "cares", "cared",
  "breathe", "breathes", "breathed",
  "bloom", "blooms", "bloomed",
  "rain", "rains", "rained",
  "snow", "snows", "snowed",
  "pour", "pours", "poured",
  "receive", "receives", "received",
  "stretch", "stretches", "stretched",
  "feature", "features", "featured",
  "divide", "divides", "divided",
  "shape", "shapes", "shaped",
  "allow", "allows", "allowed",
  "conserve", "conserves", "conserved",
  "settle", "settles", "settled",
  "rise", "rises", "rose",
  "spin", "spins", "spun",
  "cover", "covers", "covered",
  "support", "supports", "supported",
  "connect", "connects", "connected",
  "contain", "contains", "contained",
  "include", "includes", "included",
  "provide", "provides", "provided",
  "herd", "herds", "herded",
  "guide", "guides", "guided",
  "drive", "drives", "drove",
  "face", "faces", "faced",
  "cross", "crosses", "crossed",
]);

const IMPERATIVE_BASE_VERBS = new Set<string>([
  "stop",
  "wait",
  "look",
  "listen",
  "run",
  "walk",
  "come",
  "go",
  "sit",
  "stand",
  "read",
  "write",
  "think",
  "check",
  "try",
  "open",
  "close",
  "turn",
  "hold",
  "take",
  "give",
  "put",
  "keep",
  "move",
  "stay",
  "watch",
  "help",
  "tell",
  "show",
  "find",
  "make",
  "use",
  "ask",
  "answer",
  "start",
  "finish",
  "remember",
  "notice",
  "imagine",
  "picture",
  "be",
  "do",
  "don't",
  "never",
  "always",
  "please",
  "hurry",
  "quiet",
  "breathe",
  "relax",
  "focus",
  "follow",
  "jump",
  "duck",
  "hide",
  "freeze",
  "speak",
  "smile",
  "play",
  "eat",
  "drink",
  "clean",
  "save",
  "protect",
  "share",
  "choose",
]);

const NON_VERB_ED_WORDS = new Set<string>([
  "red",
  "bed",
  "sled",
  "shed",
  "hundred",
  "sacred",
  "naked",
  "wicked",
  "crooked",
  "rugged",
  "jagged",
  "seed",
  "weed",
  "speed",
  "need",
  "reed",
  "deed",
]);

const ADJECTIVE_ONLY_ED_BEFORE_NOUN = new Set<string>([
  "tired",
  "excited",
  "scared",
  "frightened",
  "worried",
  "shaped",
  "skilled",
  "unspoiled",
  "untouched",
  "crowded",
  "painted",
  "woven",
  "dried",
  "frosted",
  "broken",
  "golden",
  "wooden",
  "spotted",
  "striped",
]);

const COMMON_NOUNS_ENDING_IN_S = new Set<string>([
  "texas",
  "birds",
  "dogs",
  "cats",
  "kids",
  "tribes",
  "explorers",
  "villages",
  "rivers",
  "plains",
  "forests",
  "mountains",
  "horses",
  "ships",
  "crops",
  "beans",
  "beads",
  "tools",
  "goods",
  "farmers",
  "hunters",
  "traders",
  "sailors",
  "hands",
  "eyes",
  "years",
  "days",
  "times",
  "words",
  "details",
  "ideas",
  "notes",
  "friends",
  "families",
  "animals",
  "flowers",
  "trees",
  "leaves",
  "clouds",
  "stars",
  "waves",
  "grass",
  "glass",
  "class",
  "bison",
  "news",
  "always",
  "sometimes",
  "perhaps",
  "across",
  "towards",
  "outside",
  "inside",
  "beside",
  "this",
  "his",
  "its",
  "ours",
  "theirs",
  "yours",
  "us",
  "as",
  "yes",
]);

function tokenizeLowerWords(text: string): string[] {
  return text.toLowerCase().match(/[a-z]+(?:['’][a-z]+)?/g) ?? [];
}

function isLikelyFiniteVerbAt(tokens: readonly string[], idx: number): boolean {
  const word = tokens[idx];
  const prev = idx > 0 ? tokens[idx - 1] : null;
  const next = idx + 1 < tokens.length ? tokens[idx + 1] : null;

  if (AUXILIARY_AND_MODALS.has(word)) {
    return true;
  }

  // Infinitive "to + verb" is non-finite ("to play", "to run")
  if (prev === "to") {
    return false;
  }

  // Preposition right before a word usually introduces a noun ("in the park", "with gold")
  if (prev && PREPOSITIONS.has(prev)) {
    return false;
  }

  // Determiner immediately before a word makes it a noun or adjective ("the walk", "a stop", "the painted mural")
  if (prev && DETERMINERS.has(prev)) {
    return false;
  }

  // "-ed" adjective modifying an immediately following noun ("the tired hiker", "a skilled farmer")
  if (
    ADJECTIVE_ONLY_ED_BEFORE_NOUN.has(word) &&
    next &&
    !PREPOSITIONS.has(next) &&
    !COORDINATING_CONJUNCTIONS.has(next) &&
    !SUBORDINATING_CONJUNCTIONS.has(next) &&
    !DETERMINERS.has(next)
  ) {
    return false;
  }

  if (COMMON_FINITE_VERBS.has(word)) {
    return true;
  }

  // Regular past-tense "-ed" verbs (not preceded by determiner/preposition)
  if (
    word.length >= 4 &&
    word.endsWith("ed") &&
    !NON_VERB_ED_WORDS.has(word) &&
    !word.endsWith("eed")
  ) {
    return true;
  }

  // Present 3rd-person singular "-es" / "-ies" / "-s" after a subject when not a known plural noun
  if (
    idx >= 1 &&
    word.length >= 4 &&
    (word.endsWith("ies") || word.endsWith("ches") || word.endsWith("shes") || word.endsWith("xes")) &&
    !COMMON_NOUNS_ENDING_IN_S.has(word)
  ) {
    return true;
  }

  return false;
}

function clauseHasFiniteVerb(tokens: readonly string[]): boolean {
  for (let i = 0; i < tokens.length; i += 1) {
    if (isLikelyFiniteVerbAt(tokens, i)) {
      return true;
    }
  }
  return false;
}

function clauseHasSubjectBeforeVerb(tokens: readonly string[]): boolean {
  for (let i = 0; i < tokens.length; i += 1) {
    if (isLikelyFiniteVerbAt(tokens, i)) {
      if (i > 0) return true;
      // Contracted subject+auxiliary like "I'm", "They're", "It's"
      if (tokens[i].includes("'") || tokens[i].includes("’")) {
        const prefix = tokens[i].split(/['’]/)[0];
        if (SUBJECT_PRONOUNS.has(prefix) || prefix === "that" || prefix === "there") {
          return true;
        }
      }
    }
  }
  return false;
}

function isImperativeSentence(tokens: readonly string[], rawTrimmed: string): boolean {
  if (tokens.length === 0) return false;
  if (rawTrimmed.endsWith("?")) return false;

  // Strip polite opener ("Please stop.", "Never give up.", "Always check your work.")
  let startIdx = 0;
  if (
    tokens[0] === "please" ||
    tokens[0] === "don't" ||
    tokens[0] === "do" ||
    tokens[0] === "never" ||
    tokens[0] === "always"
  ) {
    if (tokens.length >= 2) {
      startIdx = 1;
    } else if (tokens[0] === "don't") {
      return true;
    }
  }

  const head = tokens[startIdx];
  if (!head) return false;
  if (IMPERATIVE_BASE_VERBS.has(head)) {
    // Reject if a second token makes it a bare noun phrase? E.g., "Stop!" or "Listen carefully." or "Look at the map."
    return true;
  }
  return false;
}

/**
 * Detects two fused independent clauses with NO punctuation or conjunction between them
 * (e.g., "I went home I ate dinner.", "The dog barked the cat ran.").
 */
function hasFusedIndependentClauses(tokens: readonly string[]): boolean {
  if (tokens.length < 5) return false;

  // Find first finite verb position
  let firstVerbIdx = -1;
  for (let i = 0; i < tokens.length; i += 1) {
    if (isLikelyFiniteVerbAt(tokens, i)) {
      firstVerbIdx = i;
      break;
    }
  }
  if (firstVerbIdx < 1) return false;

  // Look after the first verb for a NEW subject starter (pronoun or determiner+noun)
  // that is NOT preceded by a conjunction, relative pronoun, or subordinator,
  // and IS followed by another finite verb!
  const relativeJoiners = new Set([
    "that",
    "which",
    "who",
    "whom",
    "whose",
    "where",
    "when",
    "why",
    "how",
  ]);

  for (let i = firstVerbIdx + 1; i < tokens.length - 1; i += 1) {
    const prev = tokens[i - 1];
    const curr = tokens[i];
    const next = tokens[i + 1];

    if (
      COORDINATING_CONJUNCTIONS.has(prev) ||
      SUBORDINATING_CONJUNCTIONS.has(prev) ||
      relativeJoiners.has(prev) ||
      PREPOSITIONS.has(prev) ||
      AUXILIARY_AND_MODALS.has(prev)
    ) {
      continue;
    }

    // Pattern A: Subject pronoun + finite verb right after an earlier clause
    // e.g. "I went home [I ate] dinner"
    if (
      SUBJECT_PRONOUNS.has(curr) &&
      curr !== "it" &&
      curr !== "there" &&
      isLikelyFiniteVerbAt(tokens, i + 1)
    ) {
      // Avoid false positive on "I know he ran" / "I think she left" / "She said they came"
      const reportingVerbs = new Set([
        "know", "knew", "think", "thought", "believe", "believed",
        "say", "said", "hope", "hoped", "wish", "wished", "see", "saw",
        "hear", "heard", "feel", "felt", "guess", "guessed", "realize", "realized",
        "notice", "noticed", "remember", "remembered", "told", "tell",
      ]);
      if (i === firstVerbIdx + 1 && reportingVerbs.has(tokens[firstVerbIdx])) {
        continue;
      }
      return true;
    }

    // Pattern B: Determiner + Noun + Finite Verb after a complete earlier clause
    // e.g. "The dog barked [the cat ran]" (need at least 1 word after firstVerb or prev is not a verb taking a direct object... wait: "The dog barked the cat ran" has i === firstVerbIdx + 1!)
    if (
      DETERMINERS.has(curr) &&
      i + 2 < tokens.length &&
      !PREPOSITIONS.has(next) &&
      isLikelyFiniteVerbAt(tokens, i + 2)
    ) {
      return true;
    }
  }

  return false;
}

/**
 * Analyzes a single sentence (or multi-sentence draft) for grammatical completeness:
 * - Recognizes short valid sentences ("Birds fly.", "The dog barked.") and imperatives ("Stop!").
 * - Detects noun-phrase fragments ("The beautiful garden.", "The boy quickly."),
 *   dependent-clause fragments ("Because it was raining."),
 *   bare participle fragments ("The dog running through the park."),
 *   fused run-ons ("I went home I ate dinner."), and comma splices ("I went home, I ate dinner.").
 * - Never rejects a sentence purely for having fewer than 3 words.
 */
export function analyzeSentenceStructure(
  draft: string,
): SentenceStructureAnalysis {
  const trimmed = draft.trim();
  const tokens = tokenizeLowerWords(trimmed);
  const wordCount = tokens.length;

  if (wordCount === 0) {
    return {
      completeness: "incomplete",
      structureType: "fragment_missing_verb",
      hasSubject: false,
      hasFiniteVerb: false,
      isImperative: false,
      wordCount: 0,
      guidingQuestion:
        "Who or what is your sentence about, and what action did or would they do?",
    };
  }

  // 1. Check imperative sentences first ("Stop!", "Listen carefully.", "Look at the map.")
  if (isImperativeSentence(tokens, trimmed)) {
    return {
      completeness: "complete",
      structureType: "imperative",
      hasSubject: true, // implied subject "you"
      hasFiniteVerb: true,
      isImperative: true,
      wordCount,
      guidingQuestion: null,
    };
  }

  // 2. Check questions ("Where did the Caddo live?", "Would Texas be different?")
  if (
    trimmed.endsWith("?") &&
    clauseHasFiniteVerb(tokens)
  ) {
    return {
      completeness: "complete",
      structureType: "question",
      hasSubject: wordCount >= 2,
      hasFiniteVerb: true,
      isImperative: false,
      wordCount,
      guidingQuestion: null,
    };
  }

  // 3. Check leading subordinating conjunction ("Because it was raining." vs "Although it was raining, we continued playing.")
  if (SUBORDINATING_CONJUNCTIONS.has(tokens[0])) {
    const commaIdx = trimmed.indexOf(",");
    if (commaIdx === -1) {
      return {
        completeness: "incomplete",
        structureType: "dependent_clause_fragment",
        hasSubject: clauseHasSubjectBeforeVerb(tokens.slice(1)),
        hasFiniteVerb: clauseHasFiniteVerb(tokens.slice(1)),
        isImperative: false,
        wordCount,
        guidingQuestion:
          "Your sentence begins with a joining word that leaves the reader waiting—what main event happened to finish the thought?",
      };
    }

    const mainClauseTokens = tokenizeLowerWords(trimmed.slice(commaIdx + 1));
    const mainHasFiniteVerb = clauseHasFiniteVerb(mainClauseTokens);
    const mainHasSubject =
      clauseHasSubjectBeforeVerb(mainClauseTokens) ||
      isImperativeSentence(mainClauseTokens, trimmed.slice(commaIdx + 1).trim());

    if (!mainHasFiniteVerb || !mainHasSubject) {
      return {
        completeness: "incomplete",
        structureType: "dependent_clause_fragment",
        hasSubject: mainHasSubject,
        hasFiniteVerb: mainHasFiniteVerb,
        isImperative: false,
        wordCount,
        guidingQuestion:
          "Look at the second half after the comma—what complete action finishes your thought?",
      };
    }

    return {
      completeness: "complete",
      structureType: "complex",
      hasSubject: true,
      hasFiniteVerb: true,
      isImperative: false,
      wordCount,
      guidingQuestion: null,
    };
  }

  // 4. Check comma splice ("I went home, I ate dinner.")
  const commaParts = trimmed
    .replace(/[.!?]["'”’]?$/, "")
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
  if (commaParts.length === 2) {
    const leftTokens = tokenizeLowerWords(commaParts[0]);
    const rightTokens = tokenizeLowerWords(commaParts[1]);
    const rightFirst = rightTokens[0] ?? "";
    const joinedWithConjunction =
      COORDINATING_CONJUNCTIONS.has(rightFirst) ||
      SUBORDINATING_CONJUNCTIONS.has(rightFirst);
    const leftIsIndependent =
      clauseHasSubjectBeforeVerb(leftTokens) && clauseHasFiniteVerb(leftTokens);
    const rightIsIndependent =
      !joinedWithConjunction &&
      clauseHasSubjectBeforeVerb(rightTokens) &&
      clauseHasFiniteVerb(rightTokens);

    if (leftIsIndependent && rightIsIndependent) {
      return {
        completeness: "incomplete",
        structureType: "comma_splice_run_on",
        hasSubject: true,
        hasFiniteVerb: true,
        isImperative: false,
        wordCount,
        guidingQuestion:
          "Two complete thoughts are joined with only a comma—could you add a joining word like 'and' or 'so', or separate them into two sentences?",
      };
    }
  }

  // 5. Check fused run-on ("I went home I ate dinner.") — only inside single unpunctuated sentences
  const hasInternalPeriod = /[.!?]\s+[A-Za-z]/.test(
    trimmed.replace(/[.!?]["'”’]?$/, ""),
  );
  if (!hasInternalPeriod && commaParts.length === 1 && hasFusedIndependentClauses(tokens)) {
    return {
      completeness: "incomplete",
      structureType: "fused_run_on",
      hasSubject: true,
      hasFiniteVerb: true,
      isImperative: false,
      wordCount,
      guidingQuestion:
        "It sounds like two complete thoughts are bumping right into each other—where could you add punctuation or a joining word like 'and' or 'then'?",
    };
  }

  // 6. Check finite verb presence
  const hasFiniteVerb = clauseHasFiniteVerb(tokens);
  const hasSubject = clauseHasSubjectBeforeVerb(tokens);

  if (!hasFiniteVerb) {
    // Check for bare participle fragment ("The dog running through the park.")
    const hasBareParticiple = tokens.some(
      (t) => t.length >= 5 && t.endsWith("ing") && t !== "thing" && t !== "morning" && t !== "evening" && t !== "spring" && t !== "during",
    );

    if (hasBareParticiple) {
      return {
        completeness: "incomplete",
        structureType: "participle_fragment",
        hasSubject: tokens.length >= 2,
        hasFiniteVerb: false,
        isImperative: false,
        wordCount,
        guidingQuestion:
          "An '-ing' word by itself leaves the action unfinished—what helping word (like 'was' or 'is') or completed action verb would finish your thought?",
      };
    }

    // Check clear noun-phrase / adverb-only fragments ("The beautiful garden.", "The boy quickly.")
    const startsWithDeterminerOrPrep =
      DETERMINERS.has(tokens[0]) || PREPOSITIONS.has(tokens[0]);
    const endsWithAdverb =
      tokens[tokens.length - 1].endsWith("ly") && wordCount <= 5;
    if (startsWithDeterminerOrPrep || endsWithAdverb || wordCount === 1) {
      return {
        completeness: "incomplete",
        structureType: "fragment_missing_verb",
        hasSubject: wordCount >= 2,
        hasFiniteVerb: false,
        isImperative: false,
        wordCount,
        guidingQuestion:
          "You painted a clear who or what, but what action did they do—which verb would make this a complete thought?",
      };
    }

    // Genuinely uncertain offline case (e.g., unusual verb not in finite lexicon)
    return {
      completeness: "uncertain",
      structureType: "unknown",
      hasSubject: wordCount >= 2,
      hasFiniteVerb: false,
      isImperative: false,
      wordCount,
      guidingQuestion:
        "Read your draft out loud—does it clearly tell both who/what it is about and the action they did?",
    };
  }

  if (!hasSubject) {
    return {
      completeness: "incomplete",
      structureType: "fragment_missing_verb",
      hasSubject: false,
      hasFiniteVerb: true,
      isImperative: false,
      wordCount,
      guidingQuestion:
        "You have an action word, but who or what is doing that action?",
    };
  }

  // Classify complete sentence structure
  const hasSubordinator = tokens.some((t) => SUBORDINATING_CONJUNCTIONS.has(t));
  const hasCoordinator = tokens.some((t) => COORDINATING_CONJUNCTIONS.has(t));

  return {
    completeness: "complete",
    structureType: hasSubordinator
      ? "complex"
      : hasCoordinator
        ? "compound"
        : "simple",
    hasSubject: true,
    hasFiniteVerb: true,
    isImperative: false,
    wordCount,
    guidingQuestion: null,
  };
}
