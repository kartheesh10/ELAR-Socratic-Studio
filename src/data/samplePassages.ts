import type { GradeBandConfig, Passage } from "@/domain/reading";

/**
 * Declarative grade-band configurations driving the adaptive Note-Taking Canvas.
 * Keeps 4th-grade defaults decoupled from shared UI layout components so
 * elementary, middle, and high school modes share the exact same captured notes.
 */
export const GRADE_BAND_CONFIGS: readonly GradeBandConfig[] = [
  {
    id: "elementary",
    label: "Elementary (4th Grade)",
    shortLabel: "4th Grade",
    gradeLabel: "Grade 4 · Texas TEKS ELAR",
    canvasTitle: "Visual Color-Coded Blocks",
    canvasSubtitle:
      "Sort clues from the passage into Main Ideas, Supporting Evidence, and Questions you wonder about.",
    layoutMode: "visual_blocks",
    summaryPrompt:
      "In your own words, what is the biggest idea you want to remember from this reading?",
    notePlaceholder: "Write your own thought or connection here...",
  },
  {
    id: "middle",
    label: "Middle School (7th Grade)",
    shortLabel: "7th Grade",
    gradeLabel: "Grade 7 · Texas TEKS ELAR",
    canvasTitle: "Cornell Notes",
    canvasSubtitle:
      "Pair key Main Ideas and Questions in the Cues column with Text Evidence on the right, then synthesize in your Summary.",
    layoutMode: "cornell_notes",
    summaryPrompt:
      "Synthesize your notes in 2–3 sentences of your own words: what key takeaway connects the evidence you gathered?",
    notePlaceholder: "Add a brief note explaining why this detail matters...",
  },
  {
    id: "high",
    label: "High School (10th Grade)",
    shortLabel: "10th Grade",
    gradeLabel: "Grade 10 · Texas TEKS ELAR",
    canvasTitle: "Dialectic Journal",
    canvasSubtitle:
      "Place verbatim textual evidence on the left and develop your analytical commentary or inquiry on the right.",
    layoutMode: "dialectic_journal",
    summaryPrompt:
      "What broader historical or informational argument emerges across the evidence you selected?",
    notePlaceholder:
      "Analyze the significance, author's craft, or perspective shown in this excerpt...",
  },
] as const;

/**
 * Modular sample passages aligned with Texas TEKS ELAR & Grade 4 Texas History / Geography.
 * Designed behind CurriculumService so Phase 3 can swap in a RAG-backed catalog cleanly.
 */
export const SAMPLE_PASSAGES: readonly Passage[] = [
  {
    id: "texas-explorers",
    legacyIds: ["tx-4-european-explorers"],
    title: "European Explorers in Texas",
    subtitle:
      "First Encounters, Trade, and Early Written Records on the Texas Frontier",
    subject: "Texas History · Informational Text",
    topic: "Texas History",
    genre: "Informational Text",
    gradeLevelLabel: "4th Grade (TEKS ELAR §110.6)",
    estimatedMinutes: 4,
    teksCodes: ["4.9D(i)", "4.6B", "4.7C"],
    teksStandards: [
      {
        code: "TEKS 4.9D(i)",
        label: "Central Idea & Evidence",
        description:
          "Recognize the central idea with supporting evidence in informational texts.",
      },
      {
        code: "TEKS 4.6B",
        label: "Generate Questions",
        description:
          "Generate questions about text before, during, and after reading to deepen understanding.",
      },
      {
        code: "TEKS 4.7C",
        label: "Text Evidence",
        description:
          "Use text evidence to support an appropriate response.",
      },
    ],
    suggestedWritingPrompt:
      "How would Texas be different if European explorers never made their journey there?",
    suggestedWritingGenre: "text_dependent",
    readingCoachTip:
      "Highlight any sentence or phrase, then right-click (or use the popup menu) to organize it as a Main Idea, Supporting Evidence, or Question.",
    paragraphs: [
      {
        id: "p1",
        index: 1,
        text: "Long before European ships ever reached the Gulf Coast, diverse Native American communities already thrived across every region of Texas. In the piney woods of East Texas, the Caddo built sturdy dome-shaped homes and farmed rich fields of corn, beans, and squash. Along the sandy Gulf Coast, the Karankawa fished in shallow bays with dugout canoes, while Coahuiltecan families in South Texas gathered prickly pear fruit and hunted small game. Far to the west, Jumano traders carried dried bison meat, hides, and turquoise across long desert trails connecting villages.",
      },
      {
        id: "p2",
        index: 2,
        text: "Spanish exploration of Texas began in 1519 when explorer Alonso Álvarez de Pineda sailed along the Gulf of Mexico and drew the first European map of the Texas coastline. Less than ten years later, a dramatic storm changed Texas history forever. In 1528, a Spanish expedition led by Pánfilo de Narváez shipwrecked near what is today Galveston Island, stranding explorer Álvar Núñez Cabeza de Vaca and a small group of survivors on an unfamiliar shore.",
      },
      {
        id: "p3",
        index: 3,
        text: "Cabeza de Vaca survived for nearly eight years in Texas only because Indigenous peoples shared food, shelter, and deep knowledge of the land. As Cabeza de Vaca traveled inland with fellow survivor Estevanico, he worked as a trader and healer between different Native groups. Contact between Europeans and Indigenous Texans sparked powerful exchanges of goods: European glass beads, metal knives, woven cloth, and later Spanish horses transformed daily travel and trade across the plains. At the same time, European arrivals brought painful hardships, including unfamiliar diseases and growing competition over land.",
      },
      {
        id: "p4",
        index: 4,
        text: "Stories of Cabeza de Vaca's journey inspired new Spanish expeditions eager to find legendary cities of gold. In 1541, Francisco Vázquez de Coronado marched hundreds of soldiers and livestock across the wide, flat plains of the Texas Panhandle. Coronado never discovered golden cities, yet his expedition witnessed sweeping grasslands, steep canyons like Palo Duro, and vast herds of American bison that sustained Plains communities for generations.",
      },
      {
        id: "p5",
        index: 5,
        text: "After returning to Spain, Cabeza de Vaca published his remarkable account, La Relación, in 1542. Because he described Texas rivers, plants, wildlife, and Native American customs in vivid detail, his book became the earliest written European historical record of Texas. Today, historians read early Spanish journals alongside Indigenous oral histories and archaeological clues to piece together a fuller picture of how different cultures met and reshaped the land.",
      },
    ],
  },
  {
    id: "texas-natural-regions",
    title: "The Four Natural Regions of Texas",
    subtitle:
      "From Piney Woods and Gulf Bays to High Plains and Desert Mountain Peaks",
    subject: "Texas Geography · Informational Text",
    topic: "Texas Geography",
    genre: "Informational Text",
    gradeLevelLabel: "4th Grade (TEKS ELAR §110.6)",
    estimatedMinutes: 4,
    teksCodes: ["4.9D(i)", "4.9D(iii)", "4.7C", "4.6B"],
    teksStandards: [
      {
        code: "TEKS 4.9D(i)",
        label: "Central Idea & Evidence",
        description:
          "Recognize the central idea with supporting evidence in informational texts.",
      },
      {
        code: "TEKS 4.9D(iii)",
        label: "Text Structure",
        description:
          "Recognize organizational patterns such as compare and contrast and cause and effect.",
      },
      {
        code: "TEKS 4.7C",
        label: "Text Evidence",
        description:
          "Use text evidence to support an appropriate response.",
      },
      {
        code: "TEKS 4.6B",
        label: "Generate Questions",
        description:
          "Generate questions about text before, during, and after reading to deepen understanding.",
      },
    ],
    suggestedWritingPrompt:
      "How do the landforms and climate of a Texas region shape how people and wildlife live there?",
    suggestedWritingGenre: "informational",
    readingCoachTip:
      "Notice how each paragraph compares a different Texas region—tag Main Ideas, Supporting Evidence, or Questions as you read.",
    paragraphs: [
      {
        id: "r1",
        index: 1,
        text: "Texas is so vast that geographers divide the state into four major natural regions, each with its own landforms, rainfall, plants, and wildlife. Because the elevation rises slowly from sea level in the east to rugged mountain peaks in the far west, travelers crossing Texas pass through forests, rolling prairies, dramatic canyons, and rocky deserts all within a single state.",
      },
      {
        id: "r2",
        index: 2,
        text: "The Coastal Plains stretch across the eastern and southern parts of Texas and receive the most rainfall. Tall pine forests grow in the Piney Woods of East Texas, while wide sandy beaches, wetlands, and shallow bays line the Gulf of Mexico. Rich soil and mild winters help farmers grow citrus fruit, rice, and vegetables, and major ports like Houston and Corpus Christi connect Texas to global trade.",
      },
      {
        id: "r3",
        index: 3,
        text: "Moving inland, the North Central Plains feature rolling hills, oak groves, and grassy valleys suited for ranching and farming. Farther west, the Great Plains rise into a wide, breezy plateau known as the Texas Panhandle. Although the Great Plains receive less rain than the coast, deep underground aquifers allow farmers to irrigate cotton and wheat fields, and wind turbines spin across the open sky beside landmarks like Palo Duro Canyon.",
      },
      {
        id: "r4",
        index: 4,
        text: "In far West Texas lies the Mountains and Basins region, the driest and highest part of the state. Here, Guadalupe Peak climbs more than 8,700 feet above the Chihuahuan Desert floor, where hardy cacti, yucca plants, roadrunners, and mule deer conserve scarce water. Cities such as El Paso grew along mountain passes near the Rio Grande, proving how geography shapes where communities settle and how they thrive.",
      },
    ],
  },
  {
    id: "texas-cattle-trails",
    title: "Longhorns and Legends: The Great Texas Cattle Trails",
    subtitle:
      "How Diverse Trail Riders Built a Booming Ranching Industry Across the Open Range",
    subject: "Texas History · Historical Informational",
    topic: "Texas History",
    genre: "Historical Informational",
    gradeLevelLabel: "4th Grade (TEKS ELAR §110.6)",
    estimatedMinutes: 4,
    teksCodes: ["4.9D(i)", "4.9D(iii)", "4.7C", "4.6E"],
    teksStandards: [
      {
        code: "TEKS 4.9D(i)",
        label: "Central Idea & Evidence",
        description:
          "Recognize the central idea with supporting evidence in informational texts.",
      },
      {
        code: "TEKS 4.9D(iii)",
        label: "Cause & Effect",
        description:
          "Recognize organizational patterns such as cause and effect in historical texts.",
      },
      {
        code: "TEKS 4.7C",
        label: "Text Evidence",
        description:
          "Use text evidence to support an appropriate response.",
      },
      {
        code: "TEKS 4.6E",
        label: "Make Connections",
        description:
          "Make connections to personal experiences, ideas in other texts, and society.",
      },
    ],
    suggestedWritingPrompt:
      "Why were the Texas cattle drives so important to Texas after the Civil War, and what caused them to eventually end?",
    suggestedWritingGenre: "text_dependent",
    readingCoachTip:
      "Look for cause-and-effect clues showing why cattle drives began and why they ended—highlight sentences to save them as notes.",
    paragraphs: [
      {
        id: "c1",
        index: 1,
        text: "After the Civil War ended in 1865, millions of hardy Texas longhorn cattle roamed wild across the unfenced grasslands of South and Central Texas. Because beef was plentiful in Texas, a single longhorn sold for only a few dollars locally, yet hungry cities in the North and East were willing to pay ten times as much. Texas ranchers realized that moving their herds north to railroad towns in Kansas could rebuild the struggling Texas economy.",
      },
      {
        id: "c2",
        index: 2,
        text: "Between 1866 and the mid-1880s, skilled crews drove massive herds along famous routes such as the Chisholm Trail and the Goodnight-Loving Trail. Trail crews reflected the rich diversity of Texas: Tejano vaqueros, formerly enslaved African American cowboys, Native American horsemen, and frontier settlers worked side by side. Many everyday cowboy words and tools—including lasso, rodeo, chaps, and wide-brimmed sombreros—came directly from Mexican vaquero traditions.",
      },
      {
        id: "c3",
        index: 3,
        text: "Life on a cattle drive demanded teamwork, endurance, and calm thinking during sudden hazards. Riding ten to fifteen miles a day, wranglers guarded spare horses while the chuck wagon cook prepared hot beans and biscuits ahead of the herd. A sudden lightning storm or coyote howl could spark a dangerous stampede, forcing night riders to circle the frightened longhorns gently until the herd settled down.",
      },
      {
        id: "c4",
        index: 4,
        text: "By the late 1880s, two new inventions brought the era of long cattle drives to a close. Barbed wire fences divided the open prairie into enclosed ranches, cutting off the old grazing trails, while new railroad lines reached directly into Texas towns so ranchers could ship cattle by train instead of walking them for months. Even though the open-range drives lasted barely twenty years, the courage and traditions of Texas trail riders still shape Texas culture today.",
      },
    ],
  },
] as const;
