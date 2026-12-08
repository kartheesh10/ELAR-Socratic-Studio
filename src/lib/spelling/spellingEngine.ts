import type { ClientSpellingIssue, SpellingIssue } from "@/domain/writing";

export interface KnownMisspellingEntry {
  accepted: string[];
  syllableHint: string;
  rootHint: string;
  patternHint: string;
  ruleExample: string;
  explicitRule: string;
}

/**
 * High-confidence elementary misspelling bank with rich 5-level progressive
 * pedagogical hints. Never revealed upfront — surfaced step by step only when
 * the student asks or tries again.
 */
export const KNOWN_MISSPELLINGS: Record<string, KnownMisspellingEntry> = {
  beautifull: {
    accepted: ["beautiful"],
    syllableHint: "Clap the 3 syllables: beau · ti · ful.",
    rootHint: "Think of the root 'beauty' (y changes to i) + the suffix '-ful'.",
    patternHint: "b e a u t _ f u _",
    ruleExample: "Words ending in '-ful' only use ONE 'l' at the end, just like 'wonderful' and 'playful'.",
    explicitRule: "Spell 'beautiful' with b-e-a-u-t-i-f-u-l (one 'l' at the end).",
  },
  quikly: {
    accepted: ["quickly"],
    syllableHint: "Say it slowly in 2 syllables: quick · ly.",
    rootHint: "Start with the root word 'quick' (uses 'ck' after a short vowel) + '-ly'.",
    patternHint: "q u i _ _ l y",
    ruleExample: "After a short vowel sound, use 'ck'—just like in 'sticky' or 'luckily'.",
    explicitRule: "Spell 'quickly' with q-u-i-c-k-l-y ('ck' before '-ly').",
  },
  becuase: {
    accepted: ["because"],
    syllableHint: "Break it into 2 chunks: be · cause.",
    rootHint: "Think of the two smaller parts: 'be' + 'cause' (starts with 'a' before 'u').",
    patternHint: "b e c _ _ s e",
    ruleExample: "Just like 'pause' and 'applause', the 'au' vowel team comes before 'se'.",
    explicitRule: "Spell 'because' with b-e-c-a-u-s-e.",
  },
  becuz: {
    accepted: ["because"],
    syllableHint: "Clap the 2 syllables: be · cause.",
    rootHint: "Combine 'be' + 'cause' using standard spelling instead of a shortcut.",
    patternHint: "b e c _ _ s e",
    ruleExample: "Like 'pause' and 'clause', use '-ause' at the end.",
    explicitRule: "Spell 'because' with b-e-c-a-u-s-e.",
  },
  freind: {
    accepted: ["friend"],
    syllableHint: "Say it slowly—it is 1 syllable with a silent 'i' right before 'e'.",
    rootHint: "Remember the saying: a fri-END stays with you to the end!",
    patternHint: "f r _ _ n d",
    ruleExample: "The 'ie' team appears in words like 'field' and 'shield'.",
    explicitRule: "Spell 'friend' with f-r-i-e-n-d.",
  },
  thier: {
    accepted: ["their"],
    syllableHint: "1 syllable—listen to the start: it begins like 'the' + 'ir'.",
    rootHint: "Possessive 'their' starts with 'the' before 'ir'.",
    patternHint: "t h _ _ r",
    ruleExample: "Compare 'the' → 'their' (belongs to them).",
    explicitRule: "Spell 'their' with t-h-e-i-r.",
  },
  recieve: {
    accepted: ["receive"],
    syllableHint: "2 syllables: re · ceive.",
    rootHint: "Remember 'i before e, except after c'!",
    patternHint: "r e c _ _ v e",
    ruleExample: "Just like 'ceiling', put 'e' before 'i' right after 'c'.",
    explicitRule: "Spell 'receive' with r-e-c-e-i-v-e.",
  },
  definately: {
    accepted: ["definitely"],
    syllableHint: "4 syllables: def · i · nite · ly.",
    rootHint: "Look for the hidden word 'finite' inside it—no 'a'!",
    patternHint: "d e f _ n _ t e l y",
    ruleExample: "Just like 'infinite' uses 'i-t-e', add '-ly' to 'definite'.",
    explicitRule: "Spell 'definitely' with d-e-f-i-n-i-t-e-l-y.",
  },
  seperate: {
    accepted: ["separate"],
    syllableHint: "3 syllables: sep · a · rate.",
    rootHint: "Remember there is 'a rat' hiding in the middle!",
    patternHint: "s e p _ r a t e",
    ruleExample: "Compare 'parade' and 'prepare'—listen carefully to the middle vowel.",
    explicitRule: "Spell 'separate' with s-e-p-a-r-a-t-e.",
  },
  untill: {
    accepted: ["until"],
    syllableHint: "2 syllables: un · til.",
    rootHint: "Even though 'till' has two l's, 'until' drops one 'l'!",
    patternHint: "u n t _ _",
    ruleExample: "Just like 'full' drops an 'l' in 'helpful', 'until' ends with one 'l'.",
    explicitRule: "Spell 'until' with u-n-t-i-l (one 'l').",
  },
  realy: {
    accepted: ["really"],
    syllableHint: "2 syllables: real · ly.",
    rootHint: "Keep the whole root word 'real' and then add '-ly' so there are two l's.",
    patternHint: "r e a _ _ y",
    ruleExample: "Just like 'final' + 'ly' = 'finally', 'real' + 'ly' keeps both l's.",
    explicitRule: "Spell 'really' with r-e-a-l-l-y.",
  },
  diffrent: {
    accepted: ["different"],
    syllableHint: "Clap all 3 syllables slowly: dif · fer · ent.",
    rootHint: "Start with the root 'differ' and add '-ent'.",
    patternHint: "d i f f _ r _ n t",
    ruleExample: "Like 'offer' + 'ed' = 'offered', keep the 'er' in the middle.",
    explicitRule: "Spell 'different' with d-i-f-f-e-r-e-n-t.",
  },
  peopel: {
    accepted: ["people"],
    syllableHint: "2 syllables: peo · ple.",
    rootHint: "Ends with the '-le' syllable pattern, not '-el'.",
    patternHint: "p e o p _ _",
    ruleExample: "Words like 'apple' and 'purple' end in '-ple'.",
    explicitRule: "Spell 'people' with p-e-o-p-l-e.",
  },
  villiges: {
    accepted: ["villages"],
    syllableHint: "3 syllables: vil · la · ges.",
    rootHint: "Start with the root 'village' (ends in '-age') + 's'.",
    patternHint: "v i l l _ g e s",
    ruleExample: "Just like 'cottages' and 'packages', use '-ages'.",
    explicitRule: "Spell 'villages' with v-i-l-l-a-g-e-s.",
  },
  histroy: {
    accepted: ["history"],
    syllableHint: "3 syllables: his · to · ry.",
    rootHint: "Look for the word 'story' at the end after 'hi'!",
    patternHint: "h i s t _ _ y",
    ruleExample: "Think 'hi' + 'story'—the 'o' comes right before the 'r'.",
    explicitRule: "Spell 'history' with h-i-s-t-o-r-y.",
  },
  journy: {
    accepted: ["journey"],
    syllableHint: "2 syllables: jour · ney.",
    rootHint: "Ends with the '-ey' vowel team, not just 'y'.",
    patternHint: "j o u r n _ _",
    ruleExample: "Just like 'valley' and 'chimney', use '-ey' at the end.",
    explicitRule: "Spell 'journey' with j-o-u-r-n-e-y.",
  },
  explorors: {
    accepted: ["explorers"],
    syllableHint: "3 syllables: ex · plor · ers.",
    rootHint: "Start with 'explore' + '-er' + 's' (drop the silent 'e' before adding '-ers').",
    patternHint: "e x p l o r _ r s",
    ruleExample: "Just like 'bake' → 'bakers' and 'hike' → 'hikers', use '-ers'.",
    explicitRule: "Spell 'explorers' with e-x-p-l-o-r-e-r-s.",
  },
  peacful: {
    accepted: ["peaceful"],
    syllableHint: "2 syllables: peace · ful.",
    rootHint: "Keep the whole silent-e root word 'peace' before adding '-ful'!",
    patternHint: "p e a c _ f u l",
    ruleExample: "Just like 'hope' + 'ful' = 'hopeful', keep the silent 'e' before '-ful'.",
    explicitRule: "Spell 'peaceful' with p-e-a-c-e-f-u-l.",
  },
  nativ: {
    accepted: ["native"],
    syllableHint: "2 syllables: na · tive.",
    rootHint: "English words almost never end with plain 'v'—add a silent 'e'!",
    patternHint: "n a t i _ _",
    ruleExample: "Just like 'active' and 'creative', add a silent 'e' after 'v'.",
    explicitRule: "Spell 'native' with n-a-t-i-v-e.",
  },
  runing: {
    accepted: ["running"],
    syllableHint: "2 syllables: run · ning.",
    rootHint: "1-1-1 doubling rule: 'run' has 1 syllable, 1 short vowel, 1 final consonant—double the 'n' before '-ing'!",
    patternHint: "r u _ _ i n g",
    ruleExample: "Just like 'hop' → 'hopping' and 'swim' → 'swimming', double the final consonant.",
    explicitRule: "Spell 'running' with r-u-n-n-i-n-g (double 'n').",
  },
  stoped: {
    accepted: ["stopped"],
    syllableHint: "1 syllable, built from 'stop' + '-ed'.",
    rootHint: "1-1-1 doubling rule: 'stop' ends in short vowel + single 'p', so double the 'p' before '-ed'!",
    patternHint: "s t o _ _ e d",
    ruleExample: "Just like 'clapped' and 'dropped', double the 'p' before '-ed'.",
    explicitRule: "Spell 'stopped' with s-t-o-p-p-e-d (double 'p').",
  },
  writting: {
    accepted: ["writing"],
    syllableHint: "2 syllables: wri · ting.",
    rootHint: "'Write' has a long 'i' vowel sound—drop the silent 'e' and keep just ONE 't' before '-ing'!",
    patternHint: "w r i _ i n g",
    ruleExample: "Just like 'bike' → 'biking' and 'smile' → 'smiling', do not double the consonant after a long vowel.",
    explicitRule: "Spell 'writing' with w-r-i-t-i-n-g (one 't').",
  },
  happyly: {
    accepted: ["happily"],
    syllableHint: "3 syllables: hap · pi · ly.",
    rootHint: "When a word ends in consonant + 'y' (happy), change the 'y' to 'i' before adding '-ly'!",
    patternHint: "h a p p _ l y",
    ruleExample: "Just like 'easy' → 'easily' and 'lucky' → 'luckily', change 'y' to 'i'.",
    explicitRule: "Spell 'happily' with h-a-p-p-i-l-y.",
  },
  togehter: {
    accepted: ["together"],
    syllableHint: "3 syllables: to · geth · er.",
    rootHint: "Break it into 3 friendly words: 'to' + 'get' + 'her'!",
    patternHint: "t o g e _ _ e r",
    ruleExample: "Notice the 'th' digraph in 'weather' and 'feather'—'t' comes before 'h'.",
    explicitRule: "Spell 'together' with t-o-g-e-t-h-e-r.",
  },
  animels: {
    accepted: ["animals"],
    syllableHint: "3 syllables: an · i · mals.",
    rootHint: "Ends with '-als', not '-els'.",
    patternHint: "a n i m _ l s",
    ruleExample: "Just like 'mammals' and 'festivals', use '-als' at the end.",
    explicitRule: "Spell 'animals' with a-n-i-m-a-l-s.",
  },
  forrest: {
    accepted: ["forest"],
    syllableHint: "2 syllables: for · est.",
    rootHint: "The woodland word uses just ONE 'r'!",
    patternHint: "f o _ e s t",
    ruleExample: "Think of 'for' + 'est' (only one 'r').",
    explicitRule: "Spell 'forest' with f-o-r-e-s-t.",
  },
  mountians: {
    accepted: ["mountains"],
    syllableHint: "2 syllables: moun · tains.",
    rootHint: "Ends with the '-ain' pattern + 's'.",
    patternHint: "m o u n t _ _ n s",
    ruleExample: "Just like 'fountains' and 'curtains', put 'a' before 'i' in '-ains'.",
    explicitRule: "Spell 'mountains' with m-o-u-n-t-a-i-n-s.",
  },
  alot: {
    accepted: ["a lot"],
    syllableHint: "Say it slowly—it is actually TWO separate words: a · lot.",
    rootHint: "'A lot' is always written with a space between 'a' and 'lot'!",
    patternHint: "a   l _ t",
    ruleExample: "Just like 'a little' or 'a bunch', keep a space after 'a'.",
    explicitRule: "Spell 'a lot' as two words: a l-o-t.",
  },
  shipwreked: {
    accepted: ["shipwrecked"],
    syllableHint: "2 syllables: ship · wrecked.",
    rootHint: "Combine 'ship' + 'wrecked' (uses 'ck' after the short 'e').",
    patternHint: "s h i p w r e _ _ e d",
    ruleExample: "Like 'checked' and 'decked', use 'ck' after a short vowel.",
    explicitRule: "Spell 'shipwrecked' with s-h-i-p-w-r-e-c-k-e-d.",
  },
  exited: {
    accepted: ["excited"],
    syllableHint: "3 syllables: ex · ci · ted.",
    rootHint: "To mean 'full of excitement', include the silent 'c' after 'ex-'!",
    patternHint: "e x _ i t e d",
    ruleExample: "Just like 'excellent', put 'c' right after 'ex'.",
    explicitRule: "Spell 'excited' with e-x-c-i-t-e-d.",
  },
  nervus: {
    accepted: ["nervous"],
    syllableHint: "2 syllables: ner · vous.",
    rootHint: "Adjectives describing feelings often end in '-ous'!",
    patternHint: "n e r v _ _ s",
    ruleExample: "Just like 'curious' and 'famous', use '-ous' at the end.",
    explicitRule: "Spell 'nervous' with n-e-r-v-o-u-s.",
  },
  scard: {
    accepted: ["scared"],
    syllableHint: "1 syllable, built from 'scare' + '-d'.",
    rootHint: "Keep the silent 'e' before 'd' so the 'a' says its long name!",
    patternHint: "s c a r _ d",
    ruleExample: "Just like 'cared' and 'shared', use '-ed' after the 'r'.",
    explicitRule: "Spell 'scared' with s-c-a-r-e-d.",
  },
  gratefull: {
    accepted: ["grateful"],
    syllableHint: "2 syllables: grate · ful.",
    rootHint: "Words ending in '-ful' only take ONE 'l'!",
    patternHint: "g r a t e f u _",
    ruleExample: "Just like 'thankful' and 'helpful', use a single 'l'.",
    explicitRule: "Spell 'grateful' with g-r-a-t-e-f-u-l.",
  },
  speach: {
    accepted: ["speech"],
    syllableHint: "1 syllable with a long 'e' sound.",
    rootHint: "Uses the 'ee' vowel team instead of 'ea'.",
    patternHint: "s p _ _ c h",
    ruleExample: "Just like 'green' and 'sweet', use 'ee'.",
    explicitRule: "Spell 'speech' with s-p-e-e-c-h.",
  },
  wuld: {
    accepted: ["would"],
    syllableHint: "1 syllable with a silent 'l'.",
    rootHint: "Belongs to the '-ould' family (could, should, would)!",
    patternHint: "w o _ _ d",
    ruleExample: "Rhyme it with 'could' and 'should'—all three end in '-ould'.",
    explicitRule: "Spell 'would' with w-o-u-l-d.",
  },
  becos: {
    accepted: ["because"],
    syllableHint: "2 syllables: be · cause.",
    rootHint: "Combine 'be' + 'cause'.",
    patternHint: "b e c _ _ s e",
    ruleExample: "Just like 'pause', use '-ause'.",
    explicitRule: "Spell 'because' with b-e-c-a-u-s-e.",
  },
  teh: {
    accepted: ["the"],
    syllableHint: "1 short word—say it slowly: 'th' + 'e'.",
    rootHint: "Two letters got swapped at the end—check the order of the last two letters!",
    patternHint: "t _ e",
    ruleExample: "Words like 'this' and 'that' always put 't' and 'h' right next to each other.",
    explicitRule: "Spell 'the' with t-h-e.",
  },
  wuz: {
    accepted: ["was"],
    syllableHint: "1 short sight word—listen carefully, it does not use a 'u' or 'z'.",
    rootHint: "Even though it sounds like 'uh-z', it is spelled with an 'a' and an 's'.",
    patternHint: "w _ s",
    ruleExample: "Just like 'has' and 'as', the final /z/ sound is spelled with 's'.",
    explicitRule: "Spell 'was' with w-a-s.",
  },
  thay: {
    accepted: ["they"],
    syllableHint: "1 short sight word—it starts like 'the' and ends with 'y'.",
    rootHint: "Even though it sounds like a long 'a', this sight word uses 'ey' instead of 'ay'.",
    patternHint: "t h _ y",
    ruleExample: "Just like 'obey' and 'grey', the long 'a' sound here uses 'ey'.",
    explicitRule: "Spell 'they' with t-h-e-y.",
  },
  sed: {
    accepted: ["said"],
    syllableHint: "1 short sight word—past tense of 'say'.",
    rootHint: "Think of 'say' changing to 'ai' before the 'd'.",
    patternHint: "s _ _ d",
    ruleExample: "Like 'paid' and 'laid', the middle uses the 'ai' vowel team.",
    explicitRule: "Spell 'said' with s-a-i-d.",
  },
  frend: {
    accepted: ["friend"],
    syllableHint: "1 syllable with a silent letter hiding before the 'e'.",
    rootHint: "Remember the saying: a fri-END stays with you to the end!",
    patternHint: "f r _ _ n d",
    ruleExample: "The 'ie' vowel team also appears in 'field' and 'shield'.",
    explicitRule: "Spell 'friend' with f-r-i-e-n-d.",
  },
  skool: {
    accepted: ["school"],
    syllableHint: "1 syllable—the /k/ sound right after 's' uses two letters together.",
    rootHint: "It starts with 'sch-' rather than 'sk-'!",
    patternHint: "s _ _ o o l",
    ruleExample: "Just like 'schedule' and 'scholar', 'ch' can make a hard /k/ sound.",
    explicitRule: "Spell 'school' with s-c-h-o-o-l.",
  },
  enviroment: {
    accepted: ["environment"],
    syllableHint: "Clap all 4 syllables: en · vi · ron · ment.",
    rootHint: "There is a quiet 'n' right before the 'm'—look for the word 'iron' inside it!",
    patternHint: "e n v i r _ _ m e n t",
    ruleExample: "Just like 'government' keeps its 'n' before '-ment', keep the 'n' here too.",
    explicitRule: "Spell 'environment' with e-n-v-i-r-o-n-m-e-n-t.",
  },
  tommorow: {
    accepted: ["tomorrow"],
    syllableHint: "Clap 3 syllables: to · mor · row.",
    rootHint: "It has ONE 'm' and TWO 'r's!",
    patternHint: "t o _ o _ _ o w",
    ruleExample: "Think of 'to' + 'morrow' (just one 'm', doubled 'r').",
    explicitRule: "Spell 'tomorrow' with t-o-m-o-r-r-o-w.",
  },
};

/**
 * Valid American English + accepted alternative spellings + Texas ELAR / History
 * vocabulary + contractions + common irregulars so valid words are NEVER flagged.
 */
const CORE_VALID_WORDS = new Set<string>([
  // Common function & high-frequency words
  "a","about","above","across","after","again","against","ago","all","almost","alone","along","already","also","although","always","am","among","an","and","another","any","anyone","anything","anywhere","are","around","as","at","away",
  "back","be","because","become","becomes","became","been","before","began","begin","behind","being","believe","below","beneath","beside","best","better","between","beyond","big","both","but","by",
  "came","can","cannot","come","comes","could","day","days","did","different","do","does","done","down","during",
  "each","early","earth","east","easy","either","else","end","enough","even","ever","every","everyone","everything","everywhere",
  "far","fast","feel","feels","felt","few","find","finds","first","five","for","found","four","free","from","full",
  "gave","get","gets","give","gives","go","goes","going","gone","good","got","great","grew","grow","grows","grown",
  "had","has","have","having","he","hear","heard","help","helped","her","here","hers","herself","high","him","himself","his","home","homes","how","however","hundred","hundreds",
  "i","if","important","in","inside","instead","into","is","it","its","itself",
  "just","keep","keeps","kept","kind","knew","know","known","knows",
  "land","lands","large","last","later","learn","learned","left","less","let","life","light","like","likely","little","live","lived","lives","living","long","look","looked","looks","lot","lots",
  "made","make","makes","making","man","many","may","me","mean","means","men","met","might","more","morning","most","much","must","my","myself",
  "name","named","names","near","nearby","nearly","need","needed","needs","never","new","next","night","no","nobody","none","north","not","nothing","now","nowhere",
  "of","off","often","oh","old","older","on","once","one","ones","only","onto","open","or","other","others","our","ours","ourselves","out","outside","over","own",
  "part","parts","past","people","perhaps","place","places","play","played","put",
  "quite","rather","read","really","right","run","ran","running","runs",
  "said","same","saw","say","says","see","seem","seemed","seems","seen","several","she","short","should","show","showed","shown","shows","side","since","six","small","so","some","someone","something","sometimes","somewhere","soon","south","still","stood","story","stories","strong","such","sure",
  "take","taken","takes","tell","tells","ten","than","that","the","their","theirs","them","themselves","then","there","these","they","thing","things","think","thinks","this","those","though","thought","three","through","throughout","time","times","to","today","together","told","too","took","top","toward","towards","try","tried","turn","turned","two",
  "under","understand","until","up","upon","us","use","used","uses","using","usually",
  "very","want","wanted","wants","was","water","way","ways","we","well","went","were","west","what","whatever","when","whenever","where","whereas","whether","which","while","who","whole","whom","whose","why","wide","will","with","within","without","woman","women","word","words","work","worked","working","world","would","write","writes","writing","written","wrote",
  "year","years","yes","yesterday","yet","you","young","your","yours","yourself",
  // Texas History, ELAR, Nature, Craft, Sensory, Emotion & Figurative vocabulary
  "texas","texan","texans","native","indigenous","american","americans","tribe","tribes","community","communities","village","villages","caddo","karankawa","coahuiltecan","jumano","apache","comanche","plains","coast","coastal","gulf","mexico","galveston","island","panhandle","canyon","canyons","palo","duro","river","rivers","bay","bays","forest","forests","woods","piney","prairie","prairies","desert","deserts","grassland","grasslands","hill","hills","mountain","mountains","trail","trails","shore","shores","beach","sand","sandy",
  "spanish","spain","european","europeans","explorer","explorers","exploration","expedition","expeditions","journey","journeys","voyage","ship","ships","shipwreck","shipwrecked","sail","sailed","sailing","sailor","sailors","map","mapped","coastline","storm","storms","stormy","survivor","survivors","survive","survived","survival","alvar","nunez","cabeza","de","vaca","pineda","alonso","alvarez","narvaez","panfilo","coronado","francisco","vazquez","estevanico","relacion","journal","journals","record","records","historical","history","historian","historians","account","accounts","oral","archaeological","culture","cultures","cultural","custom","customs","tradition","traditions","traditional","language","languages",
  "farm","farmed","farmer","farmers","farming","crop","crops","corn","bean","beans","squash","prickly","pear","fruit","bison","buffalo","deer","fish","fished","fishing","hunt","hunted","hunter","hunters","hunting","gather","gathered","gatherer","gatherers","canoe","canoes","dugout","dome","shaped","sturdy","shelter","shelters","food","meat","hide","hides","turquoise","bead","beads","glass","metal","knife","knives","tool","tools","cloth","woven","horse","horses","livestock","gold","golden","city","cities","legend","legendary","trade","traded","trader","traders","trading","healer","goods","exchange","exchanges","disease","diseases","hardship","hardships","competition","contact","arrival","arrivals","arrived","arrive","reshape","reshaped","transform","transformed","sustain","sustained","thrive","thrived","thriving","flourish","flourished","flourishing","independent","independently","peace","peaceful","peacefully","freely","freedom","safe","safely","safety",
  // Vivid verbs, nouns, adjectives, sensory words, emotions, show-don't-tell & everyday words
  "sprint","sprinted","sprinting","dash","dashed","dashing","bolt","bolted","race","raced","racing","leap","leaped","leapt","bound","bounded","dart","darted","gallop","galloped","glide","glided","soar","soared","flutter","fluttered","fluttering","creep","crept","tiptoe","tiptoed","march","marched","wander","wandered","roam","roamed","paddle","paddled","carve","carved","weave","wove","harvest","harvested","build","built","construct","constructed","protect","protected","share","shared","discover","discovered","explore","explored","spark","sparked","whisper","whispered","shout","shouted","roar","roared","crash","crashed","crackle","crackled","rustle","rustled","shimmer","shimmered","glow","glowed","gleam","gleamed","tremble","trembled","trembling","shiver","shivered","frown","frowned","grin","grinned","smile","smiled","gasp","gasped","sigh","sighed","clench","clenched","fidget","fidgeted","sweat","sweaty","pace","paced","stomp","stomped","cheered","cheer","celebrate","celebrated","hug","hugged","laugh","laughed","cry","cried","weep","wept",
  "dog","dogs","puppy","puppies","retriever","beagle","hound","cat","cats","kitten","kittens","butterfly","butterflies","bird","birds","hawk","eagle","owl","squirrel","acorn","acorns","wolf","wolves","fox","bear","rabbit","deer","turtle","frog","snake","coyote","jackrabbit","armadillo","longhorn","mustang","mustangs","park","parks","school","schools","classroom","teacher","student","students","friend","friends","family","families","boy","girl","child","children","kid","kids","mother","father","parent","parents","brother","sister","neighbor","chef","team","player","players","soccer","game","championship","bicycle","bike","tree","trees","oak","pine","flower","flowers","grass","leaf","leaves","mud","rain","thunder","thunderstorm","wind","breeze","sun","sunlight","sunshine","cloud","clouds","sky","star","stars","moon","fire","campfire","smoke","soup","bread","apple","apples","water","waves","ocean","lake","pond","stream","creek",
  "beautiful","bright","brilliant","calm","calmly","careful","carefully","clear","clearly","clever","cold","colorful","cool","cozy","crisp","curious","dark","deep","deeply","delicious","dense","dry","dusty","eager","empty","endless","enormous","excited","exciting","fierce","flat","fluffy","fragile","fragrant","fresh","friendly","frightened","fuzzy","gentle","gently","giant","glad","glossy","grateful","gray","grey","green","blue","red","yellow","orange","purple","brown","black","white","silver","happy","happily","hardy","harsh","healthy","heavy","hot","huge","hungry","icy","joyful","kindly","lively","lonely","loud","loudly","lovely","massive","mighty","muddy","mysterious","natural","naturally","nervous","nervously","noisy","open","orange","pale","patient","patiently","playful","powerful","proud","proudly","quick","quickly","quiet","quietly","rapid","rapidly","rich","rough","round","sad","sadly","salty","scared","sharp","shiny","silent","silently","silly","skilled","sleepy","slick","slow","slowly","smooth","smoothly","soft","softly","sour","sparkling","spicy","steep","sticky","still","strange","sudden","suddenly","sunny","sweet","swift","swiftly","tall","tangled","tender","terrified","thankful","thick","thin","thirsty","thoughtful","tiny","tired","towering","tremendous","turbulent","uneasy","unique","unspoiled","untouched","vast","vibrant","vivid","warm","warmly","weak","wet","wild","wildly","wise","wisely","wonderful","wooden","worried",
  "hands","hand","face","eyes","eye","heart","chest","stomach","shoulders","knees","feet","foot","fingers","palms","cheeks","lips","teeth","voice","breath","tears","sweat","smile","frown","brow",
  "lightning","arrow","rocket","blanket","mirror","ribbon","drum","drums","carpet","jewel","jewels","gold","diamond","diamonds","feather","feathers","shadow","shadows","giant","giants","whisper","whispers",
  // Valid British/alternative spellings accepted cleanly
  "colour","colours","favourite","favourites","theatre","travelled","travelling","practise","neighbour","neighbours","centre","honour","flavour","flavours",
  // Common contractions & additional everyday irregulars/nouns
  "flew","fly","flies","stop","stopped","tail","tails","wag","wagging","fur","furred","visit","visited","notebook","book","books","pen","pencil","paper","desk","chair","room","house","door","window","floor","wall","roof","yard","street","road","car","bus","train","boat","plane","swim","swam","jump","jumped","hop","hopped","skip","climb","climbed","sit","sat","stand","sleep","slept","wake","woke","eat","ate","drink","drank","sing","sang","draw","drew","paint","painted","bake","baked","cook","cooked","clean","cleaned","wash","washed","catch","caught","throw","threw","kick","kicked","pull","pulled","push","pushed","carry","carried","hold","held","drop","dropped","pick","picked","start","started","finish","finished","change","changed","move","moved","stay","stayed","wait","waited","listen","listened","watch","watched","talk","talked","ask","asked","answer","answered","call","called","bring","brought","buy","bought","send","sent","spend","spent","win","won","lose","lost","fall","fell","break","broke","drive","drove","ride","rode","wear","wore","hide","hid","hidden","shine","shone","blow","blew","freeze","froze","choose","chose","speak","spoke","ring","rang","teach","taught","fight","fought","state","states","country","nation","sea","field","fields","garden","camp","campsite","tent","bridge","recital","piano","music","song","sound","noise","color","shape","size","heat","snow","ice","frost","dawn","sunset","noon","evening","summer","winter","spring","autumn","season","month","week","hour","minute","speech","kindness","courage","freedom","nature","moment","moments","detail","details","scene","scenes","idea","ideas","reason","reasons","result","results","bark","barked","barking","continued","continue","raining","dinner","lunch","breakfast","environment","tomorrow",
  "don't","doesn't","didn't","won't","wouldn't","couldn't","shouldn't","can't","isn't","aren't","wasn't","weren't","haven't","hasn't","hadn't","i'm","i've","i'll","i'd","you're","you've","you'll","you'd","we're","we've","we'll","we'd","they're","they've","they'll","they'd","it's","that's","there's","here's","what's","who's","let's","he's","she's","he'd","she'd","he'll","she'll",
]);

export function normalizeToken(raw: string): string {
  return raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[’‘]/g, "'")
    .toLowerCase();
}

function isKnownValidWord(rawWord: string): boolean {
  const lower = normalizeToken(rawWord);
  if (lower.length <= 1) return true;
  if (/^\d+(?:s|st|nd|rd|th)?$/.test(lower)) return true;
  if (KNOWN_MISSPELLINGS[lower]) return false;
  if (CORE_VALID_WORDS.has(lower)) return true;

  // Possessives: "dog's", "Cabeza's", "tribes'"
  if (lower.endsWith("'s") || lower.endsWith("'")) {
    const stem = lower.replace(/'s?$/, "");
    if (stem.length >= 2 && (CORE_VALID_WORDS.has(stem) || /^[A-Z]/.test(rawWord))) {
      return true;
    }
  }

  // Hyphenated compound words: valid if every segment is valid
  if (lower.includes("-")) {
    const parts = lower.split("-").filter(Boolean);
    if (parts.length >= 2 && parts.every((part) => isKnownValidWord(part))) {
      return true;
    }
  }

  // Regular morphological inflections (-s, -es, -ed, -ing, -er, -est, -ly, -ness, -ful, -less)
  const suffixRules: Array<[string, string[]]> = [
    ["ies", ["y"]],
    ["ied", ["y"]],
    ["ier", ["y"]],
    ["iest", ["y"]],
    ["ily", ["y"]],
    ["es", ["", "e"]],
    ["s", [""]],
    ["ed", ["", "e"]],
    ["ing", ["", "e"]],
    ["er", ["", "e"]],
    ["est", ["", "e"]],
    ["ly", ["", "e"]],
    ["ness", ["", "y"]],
    ["ful", [""]],
    ["less", [""]],
  ];

  for (const [suffix, replacements] of suffixRules) {
    if (lower.length > suffix.length + 2 && lower.endsWith(suffix)) {
      const stem = lower.slice(0, -suffix.length);
      for (const rep of replacements) {
        if (CORE_VALID_WORDS.has(stem + rep)) {
          return true;
        }
      }
      // Doubled consonant before -ed / -ing / -er / -est (e.g., "hopped", "running")
      if (
        (suffix === "ed" || suffix === "ing" || suffix === "er" || suffix === "est") &&
        stem.length >= 3 &&
        stem[stem.length - 1] === stem[stem.length - 2] &&
        CORE_VALID_WORDS.has(stem.slice(0, -1))
      ) {
        return true;
      }
    }
  }

  return false;
}

export function damerauLevenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (Math.abs(m - n) > 3) return Math.abs(m - n);
  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    Array<number>(n + 1).fill(0),
  );
  for (let i = 0; i <= m; i += 1) dp[i][0] = i;
  for (let j = 0; j <= n; j += 1) dp[0][j] = j;

  for (let i = 1; i <= m; i += 1) {
    for (let j = 1; j <= n; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost,
      );
      if (
        i > 1 &&
        j > 1 &&
        a[i - 1] === b[j - 2] &&
        a[i - 2] === b[j - 1]
      ) {
        dp[i][j] = Math.min(dp[i][j], dp[i - 2][j - 2] + 1);
      }
    }
  }
  return dp[m][n];
}

function levenshtein(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 2) return 3;
  const dp: number[] = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const temp = dp[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
      prev = temp;
    }
  }
  return dp[b.length];
}

export function buildPartialPattern(word: string): string {
  const chars = word.split("");
  if (chars.length <= 2) {
    return chars.map((ch, idx) => (idx === 0 ? ch : "_")).join(" ");
  }
  if (chars.length === 3) {
    return `${chars[0]} _ ${chars[2]}`;
  }
  return chars
    .map((ch, idx) => {
      if (ch === " " || ch === "-" || ch === "'") return ch;
      if (idx === 0 || idx === chars.length - 1) return ch;
      return idx % 2 === 1 ? "_" : ch;
    })
    .join(" ");
}

/**
 * Strips private target spellings and explicit rules so initial detection
 * payloads sent to the UI NEVER expose the correct spelling.
 */
export function toClientSpellingIssue(issue: SpellingIssue): ClientSpellingIssue {
  return {
    id: issue.id,
    word: issue.word,
    normalizedKey: issue.normalizedKey,
    startOffset: issue.startOffset,
    endOffset: issue.endOffset,
    confidence: issue.confidence,
  };
}

function findCloseDictionaryCandidates(normalized: string): string[] {
  // Only run fuzzy distance-1 suggestions on longer unknown words (6+ chars)
  // so valid short words or uncommon names are never falsely flagged.
  if (normalized.length < 6) return [];
  const matches: Array<{ word: string; dist: number }> = [];
  for (const candidate of CORE_VALID_WORDS) {
    if (candidate.includes("'") || candidate.length < 5) continue;
    if (candidate[0] !== normalized[0]) continue;
    const dist = levenshtein(normalized, candidate);
    if (dist === 1) {
      matches.push({ word: candidate, dist });
    }
  }
  matches.sort((a, b) => a.dist - b.dist || a.word.length - b.word.length);
  return matches.slice(0, 3).map((m) => m.word);
}

/**
 * Scans a student sentence for potentially misspelled words without ever
 * modifying the text or immediately revealing the correct spelling.
 * Respects proper nouns/names, contractions, compound words, and dismissed words.
 */
export function detectSpellingIssues(
  sentence: string,
  dismissedWords: readonly string[] = [],
): SpellingIssue[] {
  const dismissedSet = new Set(dismissedWords.map((w) => normalizeToken(w)));
  const issues: SpellingIssue[] = [];
  const wordRegex = /[A-Za-zÀ-ÖØ-öø-ÿ]+(?:['’-][A-Za-zÀ-ÖØ-öø-ÿ]+)*/g;

  let match: RegExpExecArray | null;
  while ((match = wordRegex.exec(sentence)) !== null) {
    const rawWord = match[0];
    const startOffset = match.index;
    const endOffset = startOffset + rawWord.length;
    const normalized = normalizeToken(rawWord);

    if (dismissedSet.has(normalized)) {
      continue;
    }

    // 1. High-confidence known misspellings (checked even if capitalized at sentence start)
    const known = KNOWN_MISSPELLINGS[normalized];
    if (known) {
      issues.push({
        id: `spell-${startOffset}-${normalized}`,
        word: rawWord,
        normalizedKey: normalized,
        startOffset,
        endOffset,
        acceptedSpellings: known.accepted,
        confidence: "high",
        syllableHint: known.syllableHint,
        rootHint: known.rootHint,
        patternHint: known.patternHint,
        ruleExample: known.ruleExample,
        explicitRule: known.explicitRule,
      });
      continue;
    }

    if (isKnownValidWord(rawWord)) {
      continue;
    }

    // 2. Protect mid-sentence proper nouns and unfamiliar names (e.g., "Mateo", "Brazos")
    const isSentenceStart =
      startOffset === 0 || /[.!?]\s+$/.test(sentence.slice(0, startOffset));
    const isCapitalized = /^[A-ZÀ-Ö]/.test(rawWord);
    if (isCapitalized && !isSentenceStart) {
      continue;
    }

    // 3. Fuzzy check against core dictionary (distance 1-2) for typos like "swfitly" or "villge"
    const candidates = findCloseDictionaryCandidates(normalized);
    if (candidates.length > 0) {
      const best = candidates[0];
      issues.push({
        id: `spell-${startOffset}-${normalized}`,
        word: rawWord,
        normalizedKey: normalized,
        startOffset,
        endOffset,
        acceptedSpellings: candidates,
        confidence: levenshtein(normalized, best) === 1 ? "high" : "uncertain",
        syllableHint: `Say "${rawWord}" slowly out loud and clap each syllable—does every sound have the right letter?`,
        rootHint: `Look closely at the middle and ending letters of "${rawWord}"—is a letter swapped, doubled, or missing?`,
        patternHint: buildPartialPattern(best),
        ruleExample: `Sound out each part slowly and compare it with familiar words that share the same pattern.`,
        explicitRule: `Try spelling it like "${best}"—look closely at each letter, then type it yourself from memory.`,
      });
    }
  }

  return issues;
}

export interface SpellingValidationResult {
  correct: boolean;
  matchedSpelling?: string;
  hintLevel: number;
  feedbackTitle: string;
  feedbackMessage: string;
  showsExplicitInstruction: boolean;
}

/**
 * Validates a student's spelling attempt for a flagged word and produces
 * 5-level progressive Socratic hints (plus explicit instruction + recall on attempt 6+).
 */
export function validateSpellingAttempt(
  issue: SpellingIssue,
  studentAttempt: string,
  attemptNumber: number,
): SpellingValidationResult {
  const cleaned = normalizeToken(studentAttempt.trim());

  const acceptedMatch = issue.acceptedSpellings.find(
    (target) => normalizeToken(target) === cleaned,
  );
  const alsoValidGeneralWord =
    cleaned.length >= 2 &&
    cleaned !== issue.normalizedKey &&
    isKnownValidWord(studentAttempt.trim()) &&
    issue.acceptedSpellings.some((t) => levenshtein(cleaned, normalizeToken(t)) <= 1);

  if (acceptedMatch || alsoValidGeneralWord) {
    return {
      correct: true,
      matchedSpelling: studentAttempt.trim(),
      hintLevel: attemptNumber,
      feedbackTitle: "You nailed the spelling!",
      feedbackMessage: `Awesome job spelling “${studentAttempt.trim()}”! Now go back up to your sentence and manually fix “${issue.word}” yourself.`,
      showsExplicitInstruction: false,
    };
  }

  if (attemptNumber <= 1) {
    return {
      correct: false,
      hintLevel: 1,
      feedbackTitle: "Hint 1 — Look Closely",
      feedbackMessage: `Almost there! Look carefully at every letter in “${issue.word}”—which part looks or sounds slightly off?`,
      showsExplicitInstruction: false,
    };
  }

  if (attemptNumber === 2) {
    return {
      correct: false,
      hintLevel: 2,
      feedbackTitle: "Hint 2 — Say It Slowly & Clap Syllables",
      feedbackMessage: issue.syllableHint,
      showsExplicitInstruction: false,
    };
  }

  if (attemptNumber === 3) {
    return {
      correct: false,
      hintLevel: 3,
      feedbackTitle: "Hint 3 — Root Word & Pattern Clue",
      feedbackMessage: issue.rootHint,
      showsExplicitInstruction: false,
    };
  }

  if (attemptNumber === 4) {
    return {
      correct: false,
      hintLevel: 4,
      feedbackTitle: "Hint 4 — Partial Letter Pattern",
      feedbackMessage: `Here is a letter frame to guide you: ${issue.patternHint}. Can you fill in the missing letters?`,
      showsExplicitInstruction: false,
    };
  }

  if (attemptNumber === 5) {
    return {
      correct: false,
      hintLevel: 5,
      feedbackTitle: "Hint 5 — Spelling Rule with Another Example",
      feedbackMessage: issue.ruleExample,
      showsExplicitInstruction: false,
    };
  }

  return {
    correct: false,
    hintLevel: 6,
    feedbackTitle: "Spelling Rule Coaching — Study & Recall",
    feedbackMessage: `${issue.explicitRule} Take a quick look, then type the word yourself from memory below!`,
    showsExplicitInstruction: true,
  };
}

/**
 * Client-safe async spellcheck detection via `POST /api/spellcheck`
 * (powered by cached server-side `nspell` + `dictionary-en`), with graceful
 * offline fallback to local curated detection.
 * NEVER returns expected correct spellings on initial detection.
 */
export async function requestSpellCheckDetect(
  sentence: string,
  dismissedWords: readonly string[] = [],
  signal?: AbortSignal,
): Promise<ClientSpellingIssue[]> {
  if (!sentence.trim()) return [];
  try {
    const res = await fetch("/api/spellcheck", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal,
      body: JSON.stringify({
        action: "detect",
        sentence,
        dismissedWords,
      }),
    });
    if (!res.ok) {
      return detectSpellingIssues(sentence, dismissedWords).map(
        toClientSpellingIssue,
      );
    }
    const data = (await res.json()) as { issues?: ClientSpellingIssue[] };
    if (!Array.isArray(data.issues)) {
      return detectSpellingIssues(sentence, dismissedWords).map(
        toClientSpellingIssue,
      );
    }
    return data.issues;
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw error;
    }
    return detectSpellingIssues(sentence, dismissedWords).map(
      toClientSpellingIssue,
    );
  }
}

/**
 * Client-safe async validation of a student's manual spelling attempt via
 * `POST /api/spellcheck`, returning ONLY the appropriate progressive hint for
 * `attemptNumber` (never exposing the target spelling upfront).
 */
export async function requestSpellCheckValidate(
  word: string,
  studentAttempt: string,
  attemptNumber: number,
  fallbackIssue?: SpellingIssue,
): Promise<SpellingValidationResult> {
  try {
    const res = await fetch("/api/spellcheck", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "validate",
        word,
        studentAttempt,
        attemptNumber,
      }),
    });
    if (res.ok) {
      const data = (await res.json()) as { result?: SpellingValidationResult };
      if (data.result && typeof data.result.correct === "boolean") {
        return data.result;
      }
    }
  } catch {
    // Fall through to local curated validator
  }

  if (fallbackIssue) {
    return validateSpellingAttempt(fallbackIssue, studentAttempt, attemptNumber);
  }

  const localIssues = detectSpellingIssues(word);
  if (localIssues.length > 0) {
    return validateSpellingAttempt(localIssues[0], studentAttempt, attemptNumber);
  }

  return {
    correct: false,
    hintLevel: attemptNumber,
    feedbackTitle: `Hint ${Math.min(attemptNumber, 5)} — Sound It Out`,
    feedbackMessage: `Say “${word}” slowly and listen to each syllable—try another spelling!`,
    showsExplicitInstruction: false,
  };
}
