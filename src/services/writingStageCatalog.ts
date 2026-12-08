import type {
  MicroLesson,
  StretchStageConfig,
  StretchStageId,
} from "@/domain/writing";

/**
 * Full 15-stage sentence-writing progression.
 * Steps 1–4 preserve the exact Milestone 3 foundation workflow; Steps 5–15
 * provide adaptive craft, expression, and proofreading dimensions.
 */
export const STRETCH_STAGE_CONFIGS: readonly StretchStageConfig[] = [
  {
    id: "core",
    stepNumber: 1,
    group: "foundation",
    isOptional: false,
    title: "Stage 1 — Core Sentence",
    shortTitle: "Core Sentence",
    focusQuestion:
      "Who or what is your sentence about, and what action happens?",
    teksFocus: "TEKS 4.11D(i) · Complete Simple Sentences",
    goalSummary:
      "Start with one clear, complete thought—short and punchy is great as long as it has a subject and verb (or a clear command), a capital letter, and ending punctuation.",
    inputPlaceholder:
      "Write one clear, complete baseline sentence (even a short one!)...",
  },
  {
    id: "adjective",
    stepNumber: 2,
    group: "foundation",
    isOptional: false,
    title: "Stage 2 — Add an Adjective",
    shortTitle: "Add Adjective",
    focusQuestion: "What kind? Which one? How many?",
    teksFocus: "TEKS 4.11D(iv) · Descriptive Adjectives",
    goalSummary:
      "Pick a noun (person, place, or thing) in your sentence and add a vivid describing word.",
    inputPlaceholder:
      "Revise your sentence above by adding a describing word for a noun...",
  },
  {
    id: "prepositional_phrase",
    stepNumber: 3,
    group: "foundation",
    isOptional: false,
    title: "Stage 3 — Add a Prepositional Phrase",
    shortTitle: "Where / When",
    focusQuestion: "Where did it happen, or when did it happen?",
    teksFocus: "TEKS 4.11D(vi) · Prepositional Phrases",
    goalSummary:
      "Ground your sentence in place or time with a phrase telling where or when.",
    inputPlaceholder:
      "Expand your sentence by adding a phrase telling where or when...",
  },
  {
    id: "adverb_or_clause",
    stepNumber: 4,
    group: "foundation",
    isOptional: false,
    title: "Stage 4 — Add an Adverb or Conjunction Clause",
    shortTitle: "How / Why",
    focusQuestion:
      "How did it happen, or why? (Try 'because', 'so', or 'although')",
    teksFocus: "TEKS 4.11D(v, viii) · Adverbs & Subordinating Conjunctions",
    goalSummary:
      "Make your sentence shine by telling how the action happened or explaining why with a joining word.",
    inputPlaceholder:
      "Stretch your sentence one more time by telling how or why...",
  },
  {
    id: "strong_verbs",
    stepNumber: 5,
    group: "craft",
    isOptional: true,
    title: "Step 5 — Strong Action Verbs",
    shortTitle: "Strong Verbs",
    focusQuestion:
      "Can you replace the action word with a more specific word that shows how it moved or acted?",
    teksFocus: "TEKS 4.11D(ii) · Vivid & Precise Action Verbs",
    goalSummary:
      "Swap a general verb (like 'ran' or 'went') for a precise action verb that paints movement or energy.",
    inputPlaceholder:
      "Try replacing a general action word with a more vivid verb...",
  },
  {
    id: "specific_nouns",
    stepNumber: 6,
    group: "craft",
    isOptional: true,
    title: "Step 6 — Specific Nouns",
    shortTitle: "Specific Nouns",
    focusQuestion:
      "Can you name exactly what kind of person, animal, place, or object you are writing about?",
    teksFocus: "TEKS 4.11B(ii) · Specific & Concrete Word Choice",
    goalSummary:
      "Replace a generic noun (like 'animal' or 'place') with a more exact noun when it sharpens the picture.",
    inputPlaceholder:
      "Make a general noun more specific (or skip if your nouns are already exact)...",
  },
  {
    id: "sensory_details",
    stepNumber: 7,
    group: "craft",
    isOptional: true,
    title: "Step 7 — Sensory Details",
    shortTitle: "Sensory Details",
    focusQuestion:
      "What relevant sight, sound, touch, smell, or taste helps the reader feel present in the scene?",
    teksFocus: "TEKS 4.10D · Descriptive & Sensory Language",
    goalSummary:
      "Weave in one fitting sensory detail—only using senses that naturally match your sentence.",
    inputPlaceholder:
      "Add one fitting detail you could see, hear, feel, smell, or taste...",
  },
  {
    id: "emotions",
    stepNumber: 8,
    group: "expression",
    isOptional: true,
    title: "Step 8 — Emotions",
    shortTitle: "Emotions",
    focusQuestion:
      "How did the character or people feel, and what made them feel that way?",
    teksFocus: "TEKS 4.8B · Character Feelings & Reactions",
    goalSummary:
      "Help your reader connect with the people or characters by expressing their feelings or reactions.",
    inputPlaceholder:
      "Add a clue about how the people or characters felt or reacted...",
  },
  {
    id: "show_dont_tell",
    stepNumber: 9,
    group: "expression",
    isOptional: true,
    title: "Step 9 — Show, Don't Tell",
    shortTitle: "Show, Don't Tell",
    focusQuestion:
      "What might the character do with their hands, face, or actions to help the reader feel that emotion?",
    teksFocus: "TEKS 4.10D · Showing Through Concrete Details",
    goalSummary:
      "Communicate a feeling through vivid actions, facial expressions, or body clues rather than just naming it.",
    inputPlaceholder:
      "Show the feeling through an action, expression, or concrete detail...",
  },
  {
    id: "figurative_language",
    stepNumber: 10,
    group: "expression",
    isOptional: true,
    title: "Step 10 — Figurative Language",
    shortTitle: "Figurative Lang.",
    focusQuestion:
      "Can you compare an object or action to something familiar using 'like' or 'as'?",
    teksFocus: "TEKS 4.10D · Similes, Metaphors & Personification",
    goalSummary:
      "Optional creative spark: add a simple simile ('like' or 'as'), metaphor, or personification if it fits naturally.",
    inputPlaceholder:
      "Optional: try a fresh comparison using 'like' or 'as' (or skip if literal fits better)...",
  },
  {
    id: "cause_and_effect",
    stepNumber: 11,
    group: "expression",
    isOptional: true,
    title: "Step 11 — Cause and Effect",
    shortTitle: "Cause & Effect",
    focusQuestion:
      "What happened because of this action, or what was the result?",
    teksFocus: "TEKS 4.9D(iii) · Cause-and-Effect Relationships",
    goalSummary:
      "Connect an action to its consequence or next outcome (without repeating a reason already in Step 4).",
    inputPlaceholder:
      "Connect what caused this moment or what happened as a result...",
  },
  {
    id: "sentence_combining",
    stepNumber: 12,
    group: "mastery",
    isOptional: true,
    title: "Step 12 — Sentence Combining",
    shortTitle: "Combining",
    focusQuestion:
      "How could you smoothly join two related ideas using a word like 'and', 'but', 'so', 'because', 'although', 'while', 'when', or 'if'?",
    teksFocus: "TEKS 4.11D(viii) · Compound & Complex Sentences",
    goalSummary:
      "Practice combining related ideas smoothly into a compound or complex sentence.",
    inputPlaceholder:
      "Combine related thoughts smoothly with a fitting joining word...",
  },
  {
    id: "sentence_variety",
    stepNumber: 13,
    group: "mastery",
    isOptional: true,
    title: "Step 13 — Sentence Variety",
    shortTitle: "Sentence Variety",
    focusQuestion:
      "Can you start your sentence differently (with time, location, an introductory phrase, clause, or adverb) while keeping the same meaning?",
    teksFocus: "TEKS 4.11C · Revising for Sentence Fluency & Variety",
    goalSummary:
      "Avoid repetitive sentence openings by moving a time, place, phrase, or adverb to the front.",
    inputPlaceholder:
      "Try a fresh opening while keeping your meaning clear...",
  },
  {
    id: "clarity_conciseness",
    stepNumber: 14,
    group: "mastery",
    isOptional: true,
    title: "Step 14 — Clarity and Conciseness",
    shortTitle: "Clarity & Trim",
    focusQuestion:
      "Can you trim any repeated or extra words—or split a very long sentence into two crisp sentences—without losing your best ideas?",
    teksFocus: "TEKS 4.11C · Revising for Coherence & Clarity",
    goalSummary:
      "Longer is not always better! Cut clutter, clarify pronouns, or split an overly long sentence into two clean ones.",
    inputPlaceholder:
      "Tighten repeated words, clarify meaning, or split into two crisp sentences...",
  },
  {
    id: "proofreading",
    stepNumber: 15,
    group: "mastery",
    isOptional: false,
    title: "Step 15 — Independent Proofreading",
    shortTitle: "Proofread",
    focusQuestion:
      "Read your sentence aloud slowly: have you checked spelling, capitals, punctuation, grammar, and meaning?",
    teksFocus: "TEKS 4.11D · Independent Editing & Conventions",
    goalSummary:
      "Be your own editor! Check every red/amber clue, verify meaning, and read your sentence aloud before finalizing.",
    inputPlaceholder:
      "Make any final spelling, punctuation, or clarity edits after reading aloud...",
  },
] as const;

/**
 * Kid-friendly grammar & craft micro-lessons for all 15 steps.
 * Every example uses COMPLETELY UNRELATED everyday topics (zero Texas / explorer terms)
 * to strictly preserve Socratic zero-answer-leakage pedagogy.
 */
export const MICRO_LESSONS: Record<StretchStageId, MicroLesson> = {
  core: {
    stageId: "core",
    title: "What makes a Complete Core Sentence?",
    grammarTarget: "Complete Sentence",
    definition:
      "A complete core sentence shares ONE clear thought. It has a subject (who or what it is about) and a verb (the action), starts with a capital letter, and finishes with an end mark like a period.",
    tip: "Keep your core sentence short and focused—save extra details for later steps so it does not turn into a run-on!",
    examples: [
      {
        before: "the puppy across the yard",
        after: "The puppy sprinted across the yard.",
        highlightedPart: "The puppy sprinted",
        explanation:
          "Starts with a capital letter, names who (the puppy) + what it did (sprinted), and ends with a period.",
      },
      {
        before:
          "maya painted a bright mural and she cleaned her brushes and she hung it up",
        after: "Maya painted a mural.",
        highlightedPart: "Maya painted a mural.",
        explanation:
          "Focuses on one clear action instead of gluing three sentences together with 'and'.",
      },
    ],
    tryItQuestion:
      "Look back at your draft: who or what is your one main thought about, and does it start with a capital letter and end with a period?",
  },
  adjective: {
    stageId: "adjective",
    title: "What is an Adjective?",
    grammarTarget: "Adjective (Describing Word)",
    definition:
      "An adjective describes a noun (a person, place, or thing). It helps your reader picture your idea by answering 'What kind?', 'Which one?', or 'How many?'",
    tip: "Spot one noun in your sentence and test a describing word right in front of it!",
    examples: [
      {
        before: "The kitten climbed the tree.",
        after: "The fuzzy kitten climbed the tall tree.",
        highlightedPart: "fuzzy / tall",
        explanation:
          "'Fuzzy' tells what kind of kitten, and 'tall' tells what kind of tree.",
      },
      {
        before: "Liam rode his bicycle.",
        after: "Liam rode his shiny red bicycle.",
        highlightedPart: "shiny red",
        explanation:
          "Adding describing words turns an ordinary bicycle into a picture you can see in your mind.",
      },
    ],
    tryItQuestion:
      "Which noun in your sentence could use a vivid describing word to help your reader picture it?",
  },
  prepositional_phrase: {
    stageId: "prepositional_phrase",
    title: "What is a Prepositional Phrase?",
    grammarTarget: "Prepositional Phrase (Where / When)",
    definition:
      "A prepositional phrase starts with a position or time word (like 'in', 'on', 'under', 'near', 'along', 'across', 'before', or 'after') and adds a noun to show WHERE or WHEN something happens.",
    tip: "Think of a preposition as a compass or a clock—it anchors your action in a real place or time!",
    examples: [
      {
        before: "A curious squirrel hid acorns.",
        after: "A curious squirrel hid acorns under the oak tree.",
        highlightedPart: "under the oak tree",
        explanation:
          "'Under the oak tree' tells the reader exactly WHERE the squirrel hid the acorns.",
      },
      {
        before: "The tired soccer players cheered.",
        after: "The tired soccer players cheered after the championship game.",
        highlightedPart: "after the championship game",
        explanation:
          "'After the championship game' tells the reader WHEN the players cheered.",
      },
    ],
    tryItQuestion:
      "Where or when would the action in your sentence take place, and what phrase could show that clearly?",
  },
  adverb_or_clause: {
    stageId: "adverb_or_clause",
    title: "What are Adverbs & Joining Clauses?",
    grammarTarget: "Adverb (How) or Conjunction Clause (Why)",
    definition:
      "An adverb describes HOW an action happens (many end in '-ly', like 'carefully' or 'quietly'). A conjunction clause uses a joining word like 'because', 'so', 'although', or 'while' to explain WHY or connect a second idea.",
    tip: "Choose whichever makes your sentence stronger: tell HOW it happened with an adverb, or tell WHY with a joining word!",
    examples: [
      {
        before: "The chef stirred the hot soup in the kitchen.",
        after: "The chef stirred the hot soup carefully in the kitchen.",
        highlightedPart: "carefully",
        explanation:
          "'Carefully' is an adverb showing HOW the chef stirred the soup.",
      },
      {
        before: "Our class stayed inside the gym during recess.",
        after:
          "Our class stayed inside the gym during recess because a thunderstorm rolled in.",
        highlightedPart: "because a thunderstorm rolled in",
        explanation:
          "'Because' introduces a joining clause explaining WHY the class stayed inside.",
      },
    ],
    tryItQuestion:
      "Would your sentence feel stronger if you described HOW the action happened, or explained WHY using 'because', 'so', or 'although'?",
  },
  strong_verbs: {
    stageId: "strong_verbs",
    title: "Why Use Strong Action Verbs?",
    grammarTarget: "Strong Action Verb",
    definition:
      "A strong action verb replaces a tired, everyday verb (like 'walked', 'went', or 'ran') with a precise action word that shows speed, energy, or mood in a single word.",
    tip: "Act out the verb in your mind—did the subject tiptoe, sprint, dash, glide, or stomp?",
    examples: [
      {
        before: "The small dog ran through the park.",
        after: "The small dog darted through the park.",
        highlightedPart: "darted",
        explanation:
          "'Darted' paints a quick, playful burst of movement much more vividly than 'ran'.",
      },
      {
        before: "The sleepy hiker walked up the trail.",
        after: "The sleepy hiker trudged up the trail.",
        highlightedPart: "trudged",
        explanation:
          "'Trudged' lets us feel how heavy and tired each step was!",
      },
    ],
    tryItQuestion:
      "Which action word in your sentence could be replaced with a more vivid verb that shows exactly how the action happened?",
  },
  specific_nouns: {
    stageId: "specific_nouns",
    title: "Choosing Specific Nouns",
    grammarTarget: "Specific Noun",
    definition:
      "A specific noun names the exact kind of person, animal, place, or object instead of a vague word like 'animal', 'food', or 'thing'.",
    tip: "Only swap a noun if a more exact word makes the picture sharper—never force a change if your noun is already specific!",
    examples: [
      {
        before: "A bird landed on the tree.",
        after: "A red-tailed hawk landed on the oak tree.",
        highlightedPart: "red-tailed hawk / oak tree",
        explanation:
          "Naming the exact kind of bird and tree creates an instant picture.",
      },
      {
        before: "Grandma baked food in the room.",
        after: "Grandma baked cinnamon bread in the kitchen.",
        highlightedPart: "cinnamon bread / kitchen",
        explanation:
          "Specific nouns replace fuzzy words with clear, concrete details.",
      },
    ],
    tryItQuestion:
      "Is there a general noun in your sentence that you could name more specifically to sharpen the picture?",
  },
  sensory_details: {
    stageId: "sensory_details",
    title: "Writing with Sensory Details",
    grammarTarget: "Five Senses (Sight, Sound, Touch, Smell, Taste)",
    definition:
      "Sensory details invite your reader into the moment by sharing one fitting detail you could see, hear, feel, smell, or taste.",
    tip: "Pick ONLY a sense that belongs in your scene—one crisp sensory detail beats five crowded ones!",
    examples: [
      {
        before: "Rain fell on the roof.",
        after: "Rain drummed loudly on the tin roof.",
        highlightedPart: "drummed loudly on the tin",
        explanation: "Uses sound to put the reader right inside the storm.",
      },
      {
        before: "We sat near the campfire.",
        after: "We warmed our cold hands near the smoky, crackling campfire.",
        highlightedPart: "cold / smoky, crackling",
        explanation:
          "Touch, smell, and sound make the campfire feel real.",
      },
    ],
    tryItQuestion:
      "Which single sight, sound, touch, smell, or taste naturally belongs in your sentence?",
  },
  emotions: {
    stageId: "emotions",
    title: "Sharing Character Emotions & Reactions",
    grammarTarget: "Emotions & Reactions",
    definition:
      "Emotions help readers care about the people or characters in your writing by revealing how they felt and why they reacted that way.",
    tip: "Ask yourself: if I were standing in this scene, how would I feel?",
    examples: [
      {
        before: "Elena opened the envelope.",
        after: "Eager and hopeful, Elena tore open the contest envelope.",
        highlightedPart: "Eager and hopeful",
        explanation: "Shows Elena's anticipation before we even know the news.",
      },
      {
        before: "The swimmer stepped onto the high diving board.",
        after:
          "Feeling a rush of nervousness, the swimmer stepped onto the high diving board.",
        highlightedPart: "rush of nervousness",
        explanation: "Connects the action to an honest emotional reaction.",
      },
    ],
    tryItQuestion:
      "How might the people or character in your sentence feel in this moment?",
  },
  show_dont_tell: {
    stageId: "show_dont_tell",
    title: "Show, Don't Tell",
    grammarTarget: "Showing Feelings Through Actions",
    definition:
      "Instead of simply telling the reader an emotion ('The boy was nervous'), 'Show, Don't Tell' uses actions, facial expressions, and physical clues so the reader figures out the feeling themselves!",
    tip: "Picture the character's hands, eyes, shoulders, or voice—what are they doing?",
    examples: [
      {
        before: "The boy was nervous before his piano recital.",
        after:
          "The boy tapped his trembling fingers on his knees and swallowed hard before his piano recital.",
        highlightedPart: "tapped his trembling fingers... swallowed hard",
        explanation:
          "We immediately feel his nerves without needing the word 'nervous'.",
      },
      {
        before: "Mia was excited about the snow day.",
        after:
          "Mia grinned from ear to ear and bounced toward the frosted window when she saw the snow.",
        highlightedPart: "grinned from ear to ear and bounced",
        explanation:
          "Concrete actions let the reader see her excitement.",
      },
    ],
    tryItQuestion:
      "What action, facial expression, or physical clue could show your reader how the character feels without just naming the emotion?",
  },
  figurative_language: {
    stageId: "figurative_language",
    title: "Similes, Metaphors & Personification",
    grammarTarget: "Figurative Language (Optional)",
    definition:
      "Figurative language creates a fresh image by comparing two different things—a simile uses 'like' or 'as', a metaphor says one thing IS another, and personification gives human actions to nature or objects.",
    tip: "Only add figurative language when it fits naturally—it is always optional!",
    examples: [
      {
        before: "The cheetah sprinted across the field.",
        after: "The cheetah sprinted across the field like a streak of lightning.",
        highlightedPart: "like a streak of lightning",
        explanation:
          "A simile using 'like' compares the cheetah's speed to lightning.",
      },
      {
        before: "The evening breeze moved through the leaves.",
        after: "The evening breeze whispered secrets through the maple leaves.",
        highlightedPart: "whispered secrets",
        explanation:
          "Personification gives the breeze a gentle human action.",
      },
    ],
    tryItQuestion:
      "If a comparison fits naturally here, what familiar thing could you compare an action or object to using 'like' or 'as'?",
  },
  cause_and_effect: {
    stageId: "cause_and_effect",
    title: "Connecting Cause and Effect",
    grammarTarget: "Cause & Effect",
    definition:
      "Cause and effect explains WHY something happened (the cause) or WHAT HAPPENED NEXT as a result (the effect).",
    tip: "If you already gave a reason in Step 4, try showing the RESULT or what happened next instead!",
    examples: [
      {
        before: "A heavy frost arrived overnight.",
        after:
          "A heavy frost arrived overnight, so the gardener covered the tomato plants with blankets.",
        highlightedPart: "so the gardener covered the tomato plants",
        explanation: "Shows the immediate result caused by the frost.",
      },
      {
        before: "The bridge flooded during the storm.",
        after:
          "Because the bridge flooded during the storm, the school bus took the hillside detour.",
        highlightedPart: "the school bus took the hillside detour",
        explanation: "Clearly links the event to its consequence.",
      },
    ],
    tryItQuestion:
      "What happened next or what result followed from the action in your sentence?",
  },
  sentence_combining: {
    stageId: "sentence_combining",
    title: "Combining Ideas Smoothly",
    grammarTarget: "Compound & Complex Sentences",
    definition:
      "Sentence combining joins two related thoughts with linking words like 'and', 'but', 'so', 'because', 'although', 'while', 'when', or 'if' so your writing flows smoothly instead of sounding choppy.",
    tip: "Pick the joining word that matches the relationship: 'but'/'although' for contrast, 'so'/'because' for cause, 'while'/'when' for time!",
    examples: [
      {
        before: "The hike was steep. We reached the summit before sunset.",
        after:
          "Although the hike was steep, we reached the summit before sunset.",
        highlightedPart: "Although",
        explanation:
          "'Although' smoothly combines the challenge with the success.",
      },
      {
        before: "Sam practiced juggling daily. He performed at the talent show.",
        after:
          "Sam practiced juggling daily, so he performed confidently at the talent show.",
        highlightedPart: ", so",
        explanation: "Joins practice and result into one flowing compound sentence.",
      },
    ],
    tryItQuestion:
      "Which joining word ('and', 'but', 'so', 'because', 'although', 'while', 'when', or 'if') could connect a second related idea naturally?",
  },
  sentence_variety: {
    stageId: "sentence_variety",
    title: "Creating Sentence Variety",
    grammarTarget: "Varied Sentence Openings",
    definition:
      "Great writers avoid starting every sentence the exact same way (like 'The... The... The...'). You can open with a time phrase, a location, an adverb, or an introductory clause while keeping the exact same meaning!",
    tip: "Remember to put a comma after an introductory phrase or clause at the beginning of a sentence!",
    examples: [
      {
        before: "The baker pulled warm loaves from the oven at dawn.",
        after: "At dawn, the baker pulled warm loaves from the oven.",
        highlightedPart: "At dawn,",
        explanation:
          "Moving the time phrase to the front creates a fresh rhythm.",
      },
      {
        before: "The owl glided silently across the moonlit barn.",
        after: "Silently, the owl glided across the moonlit barn.",
        highlightedPart: "Silently,",
        explanation:
          "Opening with an adverb spotlights how the owl moved.",
      },
    ],
    tryItQuestion:
      "Could you move a time phrase, location phrase, clause, or adverb to the start of your sentence while keeping the same meaning?",
  },
  clarity_conciseness: {
    stageId: "clarity_conciseness",
    title: "Clarity & Conciseness (Less Can Be More!)",
    grammarTarget: "Clear & Concise Revision",
    definition:
      "A longer sentence is NOT always a better sentence! Strong editors trim repeated words, remove stacked adjectives that say the same thing, clarify fuzzy pronouns, or split a giant sentence into two crisp ones.",
    tip: "Read your sentence in one breath—if you run out of air, trim extra clutter or split it cleanly into two sentences!",
    examples: [
      {
        before:
          "The big huge giant dog ran very fast quickly across the green grassy park.",
        after: "The giant dog sprinted across the grassy park.",
        highlightedPart: "giant dog sprinted... grassy park",
        explanation:
          "Cutting repeated meanings makes the sentence twice as punchy!",
      },
      {
        before:
          "The noisy rain poured down on the campsite and our tent leaked and we laughed while we packed our wet gear into the car.",
        after:
          "Heavy rain poured onto our campsite until the tent leaked. Laughing, we hurried to pack our soaked gear into the car.",
        highlightedPart: "split into two crisp sentences",
        explanation:
          "Splitting one crowded sentence into two makes every detail shine.",
      },
    ],
    tryItQuestion:
      "Are there any repeated or extra words you can trim—or would splitting this into two clear sentences make your meaning even stronger?",
  },
  proofreading: {
    stageId: "proofreading",
    title: "Independent Proofreading Checklist",
    grammarTarget: "Self-Editing & Read-Aloud",
    definition:
      "Before publishing any sentence, writers put on their editor hat to check spelling, capitalization, punctuation, grammar, completeness, and meaning—especially by reading aloud!",
    tip: "Your ears catch mistakes that your eyes skip over. Whisper-read your sentence from start to finish!",
    examples: [
      {
        before: "yesterday the puppy chase a yellow butterfly",
        after: "Yesterday, the puppy chased a yellow butterfly.",
        highlightedPart: "Yesterday, ... chased ... .",
        explanation:
          "Fixed starting capital, past verb tense ('chased'), and ending period.",
      },
      {
        before: "The bright kite soared above the beach",
        after: "The bright kite soared above the beach.",
        highlightedPart: "Ending period",
        explanation:
          "Reading aloud confirmed the meaning was clear and spotted the missing period.",
      },
    ],
    tryItQuestion:
      "After reading your sentence aloud slowly, does every word look spelled right, sound grammatically smooth, and express your exact meaning?",
  },
};
