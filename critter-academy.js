(function () {
'use strict';

const SAVE_KEY = 'critteros_academy_v1';
const IGGY_SAVE_KEY = 'critteros_iggy_adventure_v1';

// Core 8 trails (titles and DOM card count preserved for full backwards compatibility)
const TRACKS = [
    { id: 'math', title: 'Maths Mountain', icon: '🔢', color: '#2563eb', badge: '6 lessons + lab', tags: ['PEMDAS', 'Fractions', 'Binary Lab', 'Geometry'], desc: 'Worked math lessons, visual fractions, interactive 8-bit Binary Lab & adaptive arithmetic.', obj: 'Master order of operations, fractions/percents, geometry, and binary computing math.' },
    { id: 'reading', title: 'Reading & Spelling', icon: '📚', color: '#7c3aed', badge: '4 modes', tags: ['Story', 'SIFT Lab', '24 Words', 'Prefixes'], desc: 'Moonpetal story, SIFT fact-checking lab, Greek/Latin roots & spelling trainer.', obj: 'Use context clues, evaluate online claims with SIFT, and decode STEM vocabulary.' },
    { id: 'science', title: 'Science Safari', icon: '🔬', color: '#059669', badge: '2 SVG labs', tags: ['Water Cycle', 'Ohm’s Law', 'Planets', 'CPU/RAM'], desc: 'Animated Water Cycle & SVG Circuit labs, planetary data table & 18-Q quiz.', obj: 'Test scientific models, read physics equations, and understand how computers work.' },
    { id: 'geography', title: 'World Explorer', icon: '🌍', color: '#0891b2', badge: 'Atlas + 16 Qs', tags: ['7 Continents', '5 Oceans', 'Tropics', 'Dossiers'], desc: 'Detailed illustrated World Atlas, latitude/longitude grid, ocean cables & continent dossiers.', obj: 'Identify continents, oceans, climate lines, and global network geography.' },
    { id: 'history', title: 'History Time Machine', icon: '⌛', color: '#d97706', badge: '12-era explorer', tags: ['Timeline', 'Pioneers', 'Crypto', 'ARPANET'], desc: 'Chronology puzzle, 12-milestone Era Explorer from Giza to the Web & 16-Q quiz.', obj: 'Trace how ancient inventions, printing, and ciphers built modern computing.' },
    { id: 'brain', title: 'Memory Meadow', icon: '🧠', color: '#db2777', badge: '2 match modes', tags: ['Pictures', 'Cyber Terms', 'Chunking', 'SRS'], desc: 'Picture pairs, Cyber/STEM term-matching game & evidence-based study strategies.', obj: 'Practice chunking, active recall, dual coding, and spaced repetition.' },
    { id: 'creative', title: 'Creative Studio', icon: '🎨', color: '#ea580c', badge: 'Grid + palettes', tags: ['60/30/10', 'Thirds Grid', 'SVG vs PNG', 'Stamps'], desc: 'Drawing canvas with Rule-of-Thirds overlay, curated palettes & Pixel vs Vector guide.', obj: 'Apply contrast, layout composition, and color harmony in digital art.' },
    { id: 'typing', title: 'Typing Trail', icon: '⌨️', color: '#0d9488', badge: '18 drills', tags: ['Finger Map', 'Live Diff', 'WPM', 'Posture'], desc: 'Color-coded finger-zone keyboard, live diff feedback & 18 STEM/cyber drills.', obj: 'Build accurate, ergonomic touch-typing muscle memory before chasing speed.' }
];

// Deep, worked-example lessons across ALL 8 Core Trails
const CORE_LESSONS = {
    math: [
        { id: 'lm1', title: 'Order of Operations (PEMDAS)', concept: 'Follow a strict priority order so everyone gets the exact same answer: Parentheses → Exponents → Multiply/Divide (left→right) → Add/Subtract (left→right).', example: '12 − 2 × (3 + 1)² ÷ 4 = 12 − 2 × 16 ÷ 4 = 12 − 8 = 4', tip: 'Multiply and Divide share EQUAL rank — always evaluate whichever appears first from left to right!' },
        { id: 'lm2', title: 'Fractions ↔ Decimals ↔ Percents', concept: 'A fraction is division (top ÷ bottom). Multiply a decimal by 100 to turn it into a percent (“per hundred”).', example: '1/2 = 0.50 = 50% · 3/4 = 0.75 = 75% · 3/5 = 0.60 = 60% · 1/8 = 0.125 = 12.5%', tip: 'Quick mental math: 10% moves the decimal left one spot; 15% = 10% + half of 10%.' },
        { id: 'lm3', title: 'Mental Multiplication Shortcuts', concept: 'Use the distributive law to split big products into friendly tens, doubles, and halves.', example: '14 × 6 = (10 × 6) + (4 × 6) = 84 · 25 × 12 = (100 ÷ 4) × 12 = 300', tip: 'For ×9 (up to 9×10): multiply by 10, then subtract the original number. Digits always sum to 9!' },
        { id: 'lm4', title: 'Binary (Base 2) & Hex (Base 16)', concept: 'Every transistor is OFF (0) or ON (1). Eight bits make 1 byte (0–255). Grouping 4 bits yields 1 Hex digit (0–9, A–F).', example: '10110010₂ = 128 + 32 + 16 + 2 = 178₁₀ = 0xB2', tip: 'Each extra bit DOUBLES possibilities: 8 bits = 256, 16 bits = 65,536, 128 bits = AES strength!' },
        { id: 'lm5', title: 'Area, Perimeter & Volume', concept: 'Perimeter measures the border length (units). Area measures flat surface (units²). Volume fills 3D space (units³).', example: 'Rect 8×5: P = 2(8+5) = 26 · A = 40 · Triangle (b=8,h=5): A = ½×8×5 = 20', tip: 'Double every side of a square → Perimeter ×2, Area ×4, Cube Volume ×8!' },
        { id: 'lm6', title: 'Ratios, Probability & Growth', concept: 'Probability = favorable outcomes ÷ total possible outcomes. Linear adds a constant; exponential multiplies repeatedly.', example: 'Rolling >4 on a die: {5,6} = 2/6 = 1/3 ≈ 33%. Folding paper doubles thickness: 2ⁿ!', tip: 'Password crack times grow exponentially — adding just 2 random characters helps hugely!' }
    ],
    reading: [
        { id: 'lr1', title: '4 Types of Context Clues', concept: 'Spot unknown words by checking neighbors for: (1) Definition, (2) Synonym, (3) Antonym/contrast, or (4) Real-world examples.', example: '“Unlike the brittle dry twig, the green willow bent easily.” → brittle = snaps easily.', tip: 'Re-read the whole sentence plugging your guess in to confirm tone and grammar match.' },
        { id: 'lr2', title: 'SIFT Fact-Checking Method', concept: 'Before believing, quoting, or sharing a shocking post online: Stop · Investigate the source · Find better coverage · Trace claims to the original.', example: 'A screenshot of a headline isn’t proof — open a trusted original report and check the date!', tip: 'Emotional outrage (“SHARE NOW BEFORE DELETED!”) is a classic manipulation red flag.' },
        { id: 'lr3', title: 'Greek & Latin STEM Roots', concept: 'Breaking long tech and science terms into prefix + root + suffix unlocks their meaning instantly.', example: 'poly- (many) + gon (angle) · tele- (far) + scope (see) · pseudo- (fake) + nym (name)', tip: 'Cybersecurity words use these constantly: multi-factor, anti-virus, un-encrypted, crypt-ography.' },
        { id: 'lr4', title: 'Strong Sentences & Parts of Speech', concept: 'Clear writing pairs concrete Nouns with active Verbs. Adjectives clarify nouns; Adverbs modify verbs/adjectives.', example: 'Weak: “Iggy ran very fast to the bad bug.” → Strong: “Iggy bolted toward the armored bug.”', tip: 'Read your paragraph aloud — awkward run-on sentences and missing commas jump right out!' }
    ],
    science: [
        { id: 'ls1', title: 'States of Matter & Phase Energy', concept: 'Matter shifts states when thermal energy changes particle speed: Solid (locked lattice) → Liquid (sliding) → Gas (fast free) → Plasma (ionized gas).', example: 'Water: melts 0 °C · boils 100 °C at sea level. Dry ice sublimates solid CO₂ straight to gas!', tip: 'Evaporation cools your skin because the fastest, hottest water molecules escape first.' },
        { id: 'ls2', title: 'Solar System Facts & Scale', concept: '4 dense rocky inner worlds (Mercury, Venus, Earth, Mars) + asteroid belt + 4 giant outer worlds (Jupiter, Saturn, Uranus, Neptune).', example: 'Earth = 1 AU (~150M km) from Sun; light takes 8m 20s. Neptune = 30 AU (~4 hrs 10m)!', tip: 'Venus is hotter than Mercury (~465 °C) due to a thick runaway CO₂ greenhouse atmosphere.' },
        { id: 'ls3', title: 'Newton’s 3 Laws of Motion', concept: '1st (Inertia): Objects keep moving or resting unless pushed. 2nd: F = m × a. 3rd: Forces always come in equal, opposite pairs.', example: 'A 2 kg sled accelerating at 3 m/s² needs F = 2 × 3 = 6 Newtons of net force.', tip: 'Seatbelts stop YOU safely when a car brakes abruptly — fighting your forward inertia!' },
        { id: 'ls4', title: 'Photosynthesis & Cellular Energy', concept: 'Plants convert sunlight, water, and CO₂ into glucose sugar + oxygen inside chloroplasts. Animals reverse it to power cells.', example: '6 CO₂ + 6 H₂O + Light → C₆H₁₂O₆ (glucose) + 6 O₂', tip: 'Phytoplankton in Earth’s oceans actually produce roughly half of the oxygen we breathe!' },
        { id: 'ls5', title: 'Electricity, Ohm’s Law & Power', concept: 'Voltage (V) pushes charge; Resistance (Ω) opposes it; Current (A) measures flow. Power (Watts) = V × I.', example: '9V ÷ 3Ω = 3A → Power = 9V × 3A = 27 Watts. Double resistance → current halves!', tip: 'Fiber-optic cables replace copper wires over long distances using fast laser light pulses.' },
        { id: 'ls6', title: 'Inside a Modern Computer', concept: 'CPU executes instructions (ALU + control unit); GPU crunches parallel math; RAM holds active volatile workspace; SSD saves files permanently.', example: 'Cache (ns) → RAM (~100 ns) → NVMe SSD (~100 µs) → Network (~10–100 ms)!', tip: 'Every step farther from the CPU trades ultra-fast speed for much larger storage capacity.' }
    ],
    geography: [
        { id: 'lg1', title: 'Latitude, Longitude & Time Zones', concept: 'Latitude lines run East–West measuring 0° (Equator) to ±90° (Poles). Longitude runs North–South from the Prime Meridian (0° Greenwich) to ±180°.', example: 'Earth spins 360° in 24 hrs → every 15° of longitude equals ~1 hour of UTC solar time.', tip: '“Lat is flat” (horizontal rungs of a ladder); Longitude lines are “long” pole-to-pole arcs.' },
        { id: 'lg2', title: 'Earth’s 5 Oceans & Subsea Cables', concept: 'Pacific (largest, deepest — Mariana Trench ~10.9 km), Atlantic, Indian, Southern (around Antarctica), and Arctic (smallest, shallowest).', example: 'Over 98% of international internet data travels through armored undersea fiber cables — not satellites!', tip: 'Deep-sea cable maps follow the exact ocean basins you see on the World Explorer Atlas.' },
        { id: 'lg3', title: 'Tropics, Polar Circles & Biomes', concept: 'Earth’s 23.5° axial tilt creates seasons and climate belts: Tropical (between ±23.5°), Temperate, and Polar (±66.5° to ±90°).', example: 'When the Northern Hemisphere tilts toward the Sun (June), the South experiences winter!', tip: 'Altitude cools air ~6.5 °C per 1,000 m — snow sits on Kilimanjaro right near the Equator.' },
        { id: 'lg4', title: 'Map Projections & Scale Bars', concept: 'Flattening a curved sphere always distorts area, shape, or distance. Mercator keeps compass angles accurate but makes Greenland look gigantic!', example: 'In reality, Africa (~30.3M km²) is about 14× larger than Greenland (~2.16M km²)!', tip: 'Always check a map’s legend, compass rose, and scale bar before comparing sizes.' }
    ],
    history: [
        { id: 'lh1', title: 'River Valley Civilizations', concept: 'The Nile, Tigris–Euphrates, Indus, and Yellow rivers supplied fertile silt for farming, unlocking writing, cities, astronomy, and trade.', example: 'Giza Pyramids (~2560 BCE) used ramps, sledges, water-leveled foundations, and massive logistics.', tip: 'Written records began with accounting tablets tracking grain, trade, and taxes.' },
        { id: 'lh2', title: 'Silk Road & Global Knowledge', concept: 'Overland & maritime routes linked East Asia, India, Persia, Africa, and Europe for 1,500+ years, moving paper, algebra, compasses, and silk.', example: 'The word “algorithm” honors mathematician Al-Khwarizmi (c. 820 CE, House of Wisdom).', tip: 'Global networks always accelerate innovation — and spread new risks along the same paths.' },
        { id: 'lh3', title: 'Printing Press Revolution (~1440)', concept: 'Movable metal type (building on earlier East Asian printing) dropped book costs dramatically and ignited science and public literacy.', example: 'Europe went from ~30,000 manuscripts in 1450 to millions of printed books by 1500.', tip: 'Information revolutions (press → radio → web → AI) make critical fact-checking essential.' },
        { id: 'lh4', title: 'Classical to Modern Cryptography', concept: 'Julius Caesar shifted letters (~50 BCE). WWII Enigma used mechanical rotors broken at Bletchley Park. Today AES-256 & RSA protect banking.', example: 'Modern ciphers rely on math hardness and secret keys — never hiding how the algorithm works!', tip: 'Never invent your own crypto for real apps; use audited standards like AES-GCM & Ed25519.' },
        { id: 'lh5', title: 'Computing Pioneers', concept: 'Ada Lovelace (1843 algorithm), Alan Turing (1936 universal machine & Enigma), Grace Hopper (compilers & debugging), Katherine Johnson (Apollo math).', example: 'Apollo 11 landed on the Moon in 1969 using just ~72 KB of read-only guidance memory!', tip: 'Diverse thinkers in math, logic, and engineering built every layer of modern computing.' },
        { id: 'lh6', title: 'ARPANET (1969) → Modern Web', concept: 'Packet switching split messages into small resilient chunks. TCP/IP standardized networking (1983); Tim Berners-Lee created HTTP & HTML (1989).', example: 'Early web ran plaintext HTTP — today HTTPS/TLS, HSTS, and Zero Trust harden every link.', tip: 'Understanding how old protocols grew explains why legacy ports (21, 23) lack encryption.' }
    ],
    brain: [
        { id: 'lb1', title: 'Chunking & Working Memory', concept: 'Short-term working memory holds ~4–7 pieces at once. Grouping details into meaningful chunks multiplies recall instantly.', example: '443802253 → 443 · 80 · 22 · 53 (HTTPS, HTTP, SSH, DNS — 4 chunks instead of 9 digits!)', tip: 'The exact brain hack behind unforgettable multi-word Diceware passphrases.' },
        { id: 'lb2', title: 'Active Recall Beats Highlighting', concept: 'Pulling an answer OUT of memory strengthens neural pathways far better than passively re-reading notes.', example: 'After studying a card, look away, recite 1 key idea aloud, then check accuracy.', tip: 'Making a mistake during low-stakes practice primes your brain to lock in the correction.' },
        { id: 'lb3', title: 'Spaced Repetition Schedule', concept: 'Memory fades fast unless refreshed right before you forget. Expand gaps each time you nail a concept!', example: 'Review rhythm: Day 1 → Day 3 → Day 7 → Day 21 → Day 60.', tip: 'Short daily 10-minute sessions dramatically outperform marathon cramming before a test.' },
        { id: 'lb4', title: 'Dual Coding & Story Hooks', concept: 'Combining words WITH a crisp picture, diagram, or mini-story creates two memory paths back to the same fact.', example: 'Picture a padlock tunnel for TLS or a giant phonebook for DNS — instant visual recall!', tip: 'Sketching tiny doodle icons beside your notes doubles retention.' }
    ],
    creative: [
        { id: 'lc1', title: '60 / 30 / 10 Color Harmony', concept: 'Balance every screen or poster: 60% calm background, 30% structural shape, 10% vivid accent so eyes rest comfortably.', example: 'Dark slate backdrop (60%) + teal cards (30%) + bright amber action button (10%).', tip: 'Opposites on the color wheel (blue/orange, cyan/coral) pop energetically when paired.' },
        { id: 'lc2', title: 'Rule of Thirds Composition', concept: 'Divide your canvas with two horizontal and two vertical lines (3×3 grid). Place focal subjects on intersections, not dead-center!', example: 'Toggle the Thirds Grid button on the canvas above to compose balanced scenes.', tip: 'Leave extra open “lead room” in the direction a character or arrow is pointing.' },
        { id: 'lc3', title: 'Raster PNG vs Vector SVG', concept: 'Raster images store fixed pixel grids (blurry if zoomed way in). Vectors store math curves/lines (razor-sharp at ANY size!).', example: 'Use PNG/WebP for paintings & photos; use SVG for icons, logos, maps & diagrams.', tip: 'Every continent on the World Explorer Atlas above is a scalable vector SVG path!' },
        { id: 'lc4', title: 'Value Contrast & Accessibility', concept: 'Value means how light or dark a color is (separate from hue). High contrast ensures text and icons stay readable for everyone.', example: 'Aim for WCAG AA contrast (4.5:1+ for body text). Test by squinting or viewing in grayscale!', tip: 'Never rely on color alone (red/green) — pair color with an icon, label, or shape.' }
    ],
    typing: [
        { id: 'lt1', title: 'Home Row Anchor (ASDF · JKL;)', concept: 'Rest left fingers on A-S-D-F, right fingers on J-K-L-;, thumbs hovering over Space. Index fingers feel the raised bars on F & J.', example: 'Reach smoothly up/down to a key, then immediately glide back to your Home Row anchor.', tip: 'Use the color-coded finger map right below the typing box to assign each key its finger.' },
        { id: 'lt2', title: 'Eyes Up, Screen Focus', concept: 'Staring at the keyboard traps speed. Watching the live green/red diff bar trains automatic finger-to-letter muscle memory.', example: 'It feels slower for 2 days, then suddenly leaps past hunt-and-peck forever!', tip: 'If you forget a key, peek with a glance or check the diagram — keep posture steady.' },
        { id: 'lt3', title: 'Accuracy First, Speed Second', concept: 'Fixing one typo costs 3× more time than typing accurately at a calm, even rhythm.', example: 'Targets: Steady Starter (20 WPM) → Fluent (35–45 WPM) → Pro Coder (60+ WPM at 96%+ acc).', tip: 'Keep wrists neutral/floating (don’t crush them into the desk edge) and shoulders relaxed.' }
    ]
};

const ROOT_WORDS = [
    ['crypt-', 'hidden / secret', 'encrypt, cryptography, cryptic'],
    ['cyber-', 'control / digital', 'cybersecurity, cyberspace'],
    ['multi-', 'many', 'multi-factor, multimedia'],
    ['pseudo-', 'false / pretend', 'pseudonym, pseudocode'],
    ['tele-', 'distant / far', 'telemetry, telescope, telegraph'],
    ['bio-', 'life', 'biome, biology, biometrics'],
    ['geo-', 'Earth', 'geography, geometry, geology'],
    ['chron-', 'time', 'chronology, synchronize'],
    ['anti-', 'against / opposite', 'antivirus, antonym'],
    ['auto-', 'self', 'automation, authenticate']
];

const SIFT_CASES = [
    {
        headline: '“BREAKING: Free Quantum Batteries Charge Phones Forever — Share Before Deleted!”',
        source: 'viral-deals-daily.buzz (no author, no citations)',
        verdict: 'verify',
        why: 'Shocking claim, urgency pressure (“share before deleted”), anonymous `.buzz` site with zero scientific citations. Apply SIFT: STOP and search trusted science outlets.'
    },
    {
        headline: '“NOAA Reports El Niño Pattern Shift Expected Across Pacific Basin”',
        source: 'noaa.gov (dated press release, links raw buoy data)',
        verdict: 'credible',
        why: 'Primary official `.gov` scientific agency, calm factual headline, dated report, and links directly to verifiable measurements.'
    },
    {
        headline: '“Screenshot from 2019 Tweet claims School Closed Tomorrow!”',
        source: 'Forwarded group-chat image (cropped timestamp)',
        verdict: 'verify',
        why: 'Cropped screenshots strip dates and context! TRACE the claim straight to the school’s official website or announcement feed.'
    },
    {
        headline: '“Library Extends Evening Study Hours Until 8 PM During Finals Week”',
        source: 'library.school.edu (verified campus calendar)',
        verdict: 'credible',
        why: 'Expected practical update from an authoritative `.edu` source matching the official calendar.'
    }
];

const EXTRA_QUIZ_BANKS = {
    fractions: [
        { q: 'What is 1/2 as a percentage?', a: ['50%', '25%', '20%', '75%'], correct: 0, why: '1 ÷ 2 = 0.50 = 50%.' },
        { q: 'What is 3/4 as a decimal?', a: ['0.75', '0.34', '0.25', '0.80'], correct: 0, why: '3 ÷ 4 = 0.75.' },
        { q: 'What is 10% of 140?', a: ['14', '1.4', '28', '70'], correct: 0, why: 'Slide the decimal one place left: 140 → 14.' },
        { q: 'Solve using PEMDAS: 3 + 4 × 5', a: ['23', '35', '27', '19'], correct: 0, why: 'Multiply first (4 × 5 = 20), then add 3 = 23.' },
        { q: 'What is binary 1010 in decimal?', a: ['10', '8', '12', '5'], correct: 0, why: '8 + 0 + 2 + 0 = 10.' },
        { q: 'Which fraction equals 20%?', a: ['1/5', '1/4', '1/2', '2/5'], correct: 0, why: '20/100 simplifies to 1/5.' },
        { q: 'What is 25% of 80?', a: ['20', '16', '25', '40'], correct: 0, why: '25% = 1/4, and 80 ÷ 4 = 20.' },
        { q: 'What is hex 0xFF in decimal?', a: ['255', '128', '16', '100'], correct: 0, why: '15×16 + 15 = 255 (one full byte).' },
        { q: 'What is the area of a triangle with base 10 and height 6?', a: ['30', '60', '16', '20'], correct: 0, why: 'Area = ½ × base × height = ½ × 10 × 6 = 30.' },
        { q: 'Solve: 16 ÷ 4 × 2 (left to right!)', a: ['8', '2', '4', '16'], correct: 0, why: '÷ and × have equal priority: (16 ÷ 4) × 2 = 4 × 2 = 8.' },
        { q: 'What is the probability of rolling an even number on a 6-sided die?', a: ['1/2 (50%)', '1/6 (17%)', '1/3 (33%)', '2/3 (67%)'], correct: 0, why: 'Three even outcomes {2, 4, 6} out of 6 = 3/6 = 1/2.' },
        { q: 'How many distinct values can 1 byte (8 bits) represent?', a: ['256 (0–255)', '8', '64', '128'], correct: 0, why: '2⁸ = 256 possible bit patterns (0 through 255).' }
    ],
    grammar: [
        { q: 'Which word is a VERB in “Iggy quickly solved the cipher”?', a: ['solved', 'Iggy', 'quickly', 'cipher'], correct: 0, why: '“solved” names the action.' },
        { q: 'What does the prefix “crypt-” mean in encrypt?', a: ['hidden / secret', 'fast', 'broken', 'loud'], correct: 0, why: 'Cryptography means “hidden writing”.' },
        { q: 'Which statement is a FACT (not an opinion)?', a: ['Water boils at 100 °C at sea level', 'Blue is the best color', 'Puzzles are boring', 'Winter is better than summer'], correct: 0, why: 'A fact can be measured and verified consistently.' },
        { q: 'In SIFT fact-checking, what does “S” stand for?', a: ['Stop', 'Share', 'Scroll', 'Send'], correct: 0, why: 'Stop before reacting or forwarding a startling claim.' },
        { q: 'Which word is an ADJECTIVE in “the steady stones crossed the creek”?', a: ['steady', 'stones', 'crossed', 'creek'], correct: 0, why: '“steady” describes the noun “stones”.' },
        { q: 'From context, what does “verify” mean in “verify the sender before replying”?', a: ['check carefully if it is real', 'delete instantly', 'ignore completely', 'shout loudly'], correct: 0, why: 'Verification confirms authenticity.' },
        { q: 'What does the root “chron-” mean in chronological?', a: ['time', 'sound', 'map', 'water'], correct: 0, why: 'Chronological means arranged in order of time.' },
        { q: 'Why is a cropped screenshot of a headline risky evidence?', a: ['It hides the date, author, and surrounding context', 'It uses too much RAM', 'It improves contrast', 'It always proves truth'], correct: 0, why: 'Always trace screenshots back to the original dated source.' },
        { q: 'Which word is an ADVERB in “Iggy calmly analyzed the message”?', a: ['calmly', 'Iggy', 'analyzed', 'message'], correct: 0, why: '“calmly” describes HOW Iggy analyzed the message.' },
        { q: 'What does the prefix “pseudo-” mean in pseudonym?', a: ['false / pretend', 'ancient', 'tiny', 'double'], correct: 0, why: 'A pseudonym is a fake or pen name.' }
    ]
};

const SOLAR_PLANETS = [
    ['Mercury', 'Rocky', '0.39 AU', '88 days', '0', 'Smallest; huge day/night swings (−180 to +430 °C)'],
    ['Venus', 'Rocky', '0.72 AU', '225 days', '0', 'Hottest planet (~465 °C) from runaway CO₂'],
    ['Earth', 'Rocky', '1.00 AU', '365 days', '1', 'Liquid surface water & protective magnetic field'],
    ['Mars', 'Rocky', '1.52 AU', '687 days', '2', 'Red iron-oxide dust & Olympus Mons volcano'],
    ['Jupiter', 'Gas Giant', '5.20 AU', '11.9 yrs', '95', 'Largest planet; fits 1,300+ Earths inside'],
    ['Saturn', 'Gas Giant', '9.58 AU', '29.4 yrs', '146', 'Bright icy rings; less dense than water!'],
    ['Uranus', 'Ice Giant', '19.2 AU', '84 yrs', '28', 'Tilted 98° — rolls sideways around the Sun'],
    ['Neptune', 'Ice Giant', '30.1 AU', '165 yrs', '16', 'Fastest supersonic winds (~2,100 km/h)']
];

const ERA_EXPLORER = [
    { era: 'Ancient', date: 'c. 3200 BCE', title: 'Writing & Cuneiform Tablets', detail: 'Mesopotamian clay tablets recorded grain, trade, and math — humanity’s first persistent database.' },
    { era: 'Ancient', date: 'c. 2560 BCE', title: 'Great Pyramid at Giza', detail: 'Monumental engineering aligning ~2.3M limestone blocks with astronomical precision.' },
    { era: 'Ancient', date: 'c. 50 BCE', title: 'Caesar Substitution Cipher', detail: 'Early military encryption shifting letters — cracked today in seconds with frequency analysis.' },
    { era: 'Ancient', date: 'c. 820 CE', title: 'Algebra & Algorithms', detail: 'Al-Khwarizmi formalized systematic problem-solving steps (“algorithm” comes from his name!).' },
    { era: 'Print & Science', date: 'c. 1440 CE', title: 'Movable-Type Printing Press', detail: 'Sparked mass literacy, peer-reviewed science, and cheaper books across Europe.' },
    { era: 'Print & Science', date: '1843 CE', title: 'Ada Lovelace’s Algorithm', detail: 'Wrote the first published computer program for Babbage’s Analytical Engine.' },
    { era: 'Print & Science', date: '1903 CE', title: 'First Powered Flight', detail: 'Wright brothers demonstrated controlled flight at Kitty Hawk using a wind tunnel they built.' },
    { era: 'Computing & Web', date: '1936–45', title: 'Alan Turing & Enigma', detail: 'Founded theoretical computer science and helped decrypt wartime Enigma radio traffic.' },
    { era: 'Computing & Web', date: '1947–52', title: 'Compilers & “Debugging”', detail: 'Grace Hopper invented early compilers so humans didn’t have to code in raw binary!' },
    { era: 'Computing & Web', date: '1969', title: 'ARPANET & Apollo 11', detail: 'Packet switching linked universities the same year Apollo 11 landed on the Moon.' },
    { era: 'Computing & Web', date: '1989', title: 'Tim Berners-Lee & the Web', detail: 'Created HTTP, HTML, and URLs at CERN, launching the modern World Wide Web.' },
    { era: 'Computing & Web', date: '2020s', title: 'Passkeys & Zero Trust', detail: 'Origin-bound cryptographic sign-ins replace phishable passwords worldwide.' }
];

const CYBER_MATCH_PAIRS = [
    ['DNS', 'Domain → IP phonebook'],
    ['RAM', 'Fast active memory'],
    ['MFA', 'Second sign-in lock'],
    ['SSH', 'Encrypted shell (p.22)'],
    ['TLS', 'HTTPS padlock tunnel'],
    ['CPU', 'Logic instruction brain']
];

const CYBER_TRACKS = [
    { id: 'cyber_basics', title: 'Cyber Basics & CIA', icon: '🛡️', color: '#38bdf8', desc: 'CIA Triad, malware, Zero Trust, patching & backups.', obj: 'Explain Confidentiality, Integrity, Availability, and core defenses.' },
    { id: 'phishing', title: 'Phish & Scam Lab', icon: '🎣', color: '#f43f5e', desc: '8 live scam drills + header inspection, smishing & BEC.', obj: 'Spot spoofed domains, urgency lures, and email header failures.' },
    { id: 'passwords', title: 'Passwords & Auth', icon: '🔑', color: '#10b981', desc: 'Live Passphrase Lab, passkeys, MFA, entropy & hashing.', obj: 'Build high-entropy secrets and upgrade accounts to MFA/passkeys.' },
    { id: 'network', title: 'Networks & Ports', icon: '🌐', color: '#f59e0b', desc: 'OSI, TCP/UDP, DNS, TLS, firewalls & key ports.', obj: 'Understand how traffic travels and which ports must stay locked.' },
    { id: 'privacy', title: 'Privacy & Safety', icon: '🕵️', color: '#a855f7', desc: 'Real-world decision sims, Wi-Fi safety & trackers.', obj: 'Protect personal data and resist social engineering in daily life.' },
    { id: 'linux', title: 'Linux & SOC CLI', icon: '💻', color: '#22d3ee', desc: 'Essential commands, chmod, logs & PICERL IR.', obj: 'Read permissions, inspect sockets, and respond calmly to incidents.' }
];

const ALL_TRACK_IDS = TRACKS.concat(CYBER_TRACKS).map((t) => t.id);

// Detailed, recognizable World Atlas continents (viewBox 0 0 960 500) + rich geography dossiers!
const CONTINENTS = [
    {
        id: 'north-america', name: 'North America',
        area: '24.7M km²', pop: '~600M', countries: '23', largest: 'Canada', peak: 'Denali (6,190 m)', river: 'Missouri–Mississippi',
        climate: 'Arctic tundra → temperate forests → deserts → tropical coastlines',
        fact: 'North America includes Canada, the United States, Mexico, Central America, and the Caribbean.',
        techFact: 'Major trans-Atlantic & trans-Pacific fiber cables land along Nova Scotia, Virginia, and Oregon!',
        labelPos: [215, 165],
        path: 'M74 96 L94 74 L126 68 L168 60 L204 52 L248 56 L278 68 L294 82 L274 98 L256 96 L246 112 L272 118 L296 106 L318 118 L328 136 L306 148 L292 162 L286 176 L276 196 L264 210 L254 224 L250 242 L240 244 L236 226 L228 214 L214 212 L206 224 L216 238 L234 252 L246 266 L264 274 L274 282 L262 288 L244 276 L226 260 L204 244 L184 226 L168 202 L156 182 L148 164 L138 148 L126 132 L114 118 L92 116 L76 108 Z M312 42 L362 32 L404 42 L396 68 L372 86 L342 96 L326 84 L318 62 Z M264 244 L286 248 L292 256 L268 254 Z'
    },
    {
        id: 'south-america', name: 'South America',
        area: '17.8M km²', pop: '~440M', countries: '12', largest: 'Brazil', peak: 'Aconcagua (6,961 m)', river: 'Amazon River',
        climate: 'Tropical rainforests, high Andes alpine peaks, arid Atacama, subpolar tip',
        fact: 'South America spans from the Equator south toward Antarctica and contains the world’s largest rainforest.',
        techFact: 'The Andes hold giant astronomical observatories because the Atacama sky is bone-dry and razor clear.',
        labelPos: [305, 342],
        path: 'M274 282 L292 274 L314 278 L334 288 L354 300 L374 316 L380 332 L368 354 L356 372 L344 392 L328 410 L314 428 L302 446 L296 458 L286 454 L284 434 L280 412 L274 392 L268 368 L260 342 L252 322 L256 302 L264 290 Z'
    },
    {
        id: 'europe', name: 'Europe',
        area: '10.2M km²', pop: '~745M', countries: '44', largest: 'Russia (Eur. share)', peak: 'Mt. Elbrus (5,642 m)', river: 'Volga & Danube',
        climate: 'Oceanic west, Mediterranean south, continental east, Arctic north',
        fact: 'Europe sits north of Africa and shares the Eurasian landmass with Asia east of the Ural Mountains.',
        techFact: 'CERN on the Franco–Swiss border is where Tim Berners-Lee invented the World Wide Web in 1989!',
        labelPos: [515, 134],
        path: 'M436 168 L442 152 L456 142 L472 134 L484 126 L494 114 L488 94 L504 78 L528 70 L552 72 L572 80 L584 96 L582 118 L572 136 L568 152 L554 162 L538 164 L526 176 L516 172 L506 160 L492 162 L486 174 L478 168 L468 162 L456 172 L444 176 Z M454 116 L464 106 L470 116 L466 130 L452 132 Z M440 120 L446 116 L448 126 L440 126 Z M414 78 L430 74 L434 82 L416 84 Z'
    },
    {
        id: 'africa', name: 'Africa',
        area: '30.3M km²', pop: '~1.45B', countries: '54', largest: 'Algeria', peak: 'Kilimanjaro (5,895 m)', river: 'Nile River',
        climate: 'Sahara hot desert, lush Congo Basin, savannas, temperate southern tip',
        fact: 'Africa is the second-largest continent and the only one crossed by BOTH Tropics and the Equator!',
        techFact: 'Coastal subsea cables circle the entire continent, powering fast growth in mobile banking and tech hubs.',
        labelPos: [524, 290],
        path: 'M442 192 L462 184 L488 182 L516 186 L544 192 L560 212 L574 236 L588 250 L602 258 L594 276 L582 296 L572 320 L566 346 L554 370 L536 392 L518 402 L504 394 L496 368 L490 340 L482 314 L468 298 L448 288 L432 270 L424 244 L428 216 Z M588 338 L598 332 L602 356 L592 368 L586 356 Z'
    },
    {
        id: 'asia', name: 'Asia',
        area: '44.6M km²', pop: '~4.7B', countries: '48', largest: 'Russia / China', peak: 'Mt. Everest (8,849 m)', river: 'Yangtze River',
        climate: 'Siberian taiga, Gobi desert, Himalayan peaks, monsoon tropical south',
        fact: 'Asia is the largest and most populous continent, stretching from the Mediterranean to the Pacific Ocean.',
        techFact: 'East Asia designs and manufactures the vast majority of the world’s microchips and memory wafers.',
        labelPos: [686, 178],
        path: 'M572 80 L606 66 L648 60 L692 64 L738 68 L786 78 L828 88 L852 102 L836 122 L810 132 L794 148 L786 168 L774 188 L762 206 L744 218 L732 232 L722 250 L710 242 L704 226 L690 216 L678 228 L668 252 L658 242 L646 218 L632 212 L614 226 L598 242 L584 232 L572 206 L556 186 L562 162 L574 144 L582 118 Z M792 178 L802 168 L808 184 L800 198 L792 194 Z M724 268 L754 274 L762 284 L728 282 Z M768 254 L782 260 L784 278 L770 274 Z'
    },
    {
        id: 'oceania', name: 'Oceania',
        area: '8.6M km²', pop: '~45M', countries: '14', largest: 'Australia', peak: 'Puncak Jaya (4,884 m)', river: 'Murray–Darling',
        climate: 'Outback arid center, Great Barrier Reef tropics, temperate coasts & NZ alps',
        fact: 'Oceania includes Australia, New Zealand, Papua New Guinea, and thousands of Pacific islands.',
        techFact: 'Long-haul trans-Pacific fiber cables connect Sydney and Auckland directly to California and Japan.',
        labelPos: [806, 358],
        path: 'M750 330 L772 316 L802 312 L832 322 L852 338 L858 362 L846 382 L826 392 L800 388 L776 386 L754 378 L742 360 L744 342 Z M836 400 L846 400 L842 410 L834 408 Z M886 386 L898 378 L904 388 L892 398 Z M874 404 L886 396 L890 408 L874 416 Z'
    },
    {
        id: 'antarctica', name: 'Antarctica',
        area: '14.2M km²', pop: '~1k–5k (research)', countries: '0 (treaty)', largest: 'International Treaty', peak: 'Vinson Massif (4,892 m)', river: 'Subglacial lakes',
        climate: 'Earth’s coldest, driest, windiest continent — polar desert ice sheet',
        fact: 'Antarctica surrounds the South Pole and holds roughly 70% of Earth’s fresh water locked in ice.',
        techFact: 'Protected by the 1959 Antarctic Treaty for peaceful science, climate research, and astronomy.',
        labelPos: [480, 466],
        path: 'M172 478 L210 462 L254 456 L300 460 L348 450 L404 454 L456 446 L508 452 L562 448 L620 456 L678 452 L736 462 L792 474 L768 488 L680 492 L560 490 L430 492 L300 490 L210 488 Z'
    }
];

const MAP_OCEANS = [
    [104, 294, 'PACIFIC'],
    [104, 307, 'OCEAN'],
    [892, 294, 'PACIFIC'],
    [892, 307, 'OCEAN'],
    [360, 212, 'ATLANTIC'],
    [360, 225, 'OCEAN'],
    [658, 318, 'INDIAN OCEAN'],
    [412, 34, 'ARCTIC OCEAN'],
    [480, 434, 'SOUTHERN OCEAN']
];

const HISTORY_EVENTS = [
    { id: 'pyramids', year: -2560, date: 'Around 2560 BCE', name: 'The Great Pyramid is built at Giza', detail: 'Ancient Egyptian builders created a monumental stone pyramid aligned with the stars.' },
    { id: 'pompeii', year: 79, date: '79 CE', name: 'Mount Vesuvius erupts near Pompeii', detail: 'Volcanic ash buried Pompeii, preserving rare evidence of everyday Roman life.' },
    { id: 'printing', year: 1440, date: 'Around 1440 CE', name: 'Movable-type printing spreads in Europe', detail: 'Printing multiplied book output, fueling science, literacy, and global ideas.' },
    { id: 'flight', year: 1903, date: '1903 CE', name: 'The Wright brothers make a powered flight', detail: 'Orville & Wilbur Wright flew under control at Kitty Hawk, North Carolina.' },
    { id: 'moon', year: 1969, date: '1969 CE', name: 'Apollo 11 lands people on the Moon', detail: 'Landed with just 72 KB of guidance ROM — proving brilliant engineering wins!' }
];

const QUIZZES = {
    science: [
        { q: 'Which part of a plant takes in most of its water?', a: ['Roots', 'Flowers', 'Leaves', 'Seeds'], correct: 0, why: 'Roots absorb water and minerals from the soil.' },
        { q: 'What do bees carry from flower to flower to help plants make seeds?', a: ['Pollen', 'Pebbles', 'Sand', 'Snow'], correct: 0, why: 'Bees move pollen between flowers, helping many plants reproduce.' },
        { q: 'Which planet is famous for its rings?', a: ['Saturn', 'Mercury', 'Earth', 'Mars'], correct: 0, why: 'Saturn has a bright system of rings made mostly of ice and rock.' },
        { q: 'What do we call water changing into a gas?', a: ['Evaporation', 'Freezing', 'Melting', 'Condensation'], correct: 0, why: 'Evaporation happens when liquid water gains heat and becomes water vapor.' },
        { q: 'Which animal is a mammal?', a: ['Dolphin', 'Trout', 'Frog', 'Ant'], correct: 0, why: 'Dolphins are mammals: they breathe air and feed milk to their young.' },
        { q: 'What force pulls things toward Earth?', a: ['Gravity', 'Magnetism', 'Friction', 'Sound'], correct: 0, why: 'Gravity attracts objects with mass and keeps us on the ground.' },
        { q: 'Which material is attracted to an ordinary magnet?', a: ['Iron', 'Paper', 'Glass', 'Wood'], correct: 0, why: 'Iron is magnetic; paper, glass, and wood are not.' },
        { q: 'What gas do plants take in from the air during photosynthesis?', a: ['Carbon dioxide', 'Oxygen', 'Helium', 'Hydrogen'], correct: 0, why: 'Plants use carbon dioxide, water, and light to make sugars.' },
        { q: 'What is the center of an atom called?', a: ['Nucleus', 'Orbit', 'Cell wall', 'Photon'], correct: 0, why: 'Protons and neutrons sit inside the nucleus.' },
        { q: 'Which planet is the hottest in our Solar System?', a: ['Venus', 'Mercury', 'Mars', 'Jupiter'], correct: 0, why: 'Venus’s thick CO₂ atmosphere traps heat (~465 °C), hotter than Mercury!' },
        { q: 'What travels faster: light or sound?', a: ['Light', 'Sound', 'They are equal', 'Wind'], correct: 0, why: 'Light moves ~300,000 km/s — that’s why lightning precedes thunder.' },
        { q: 'Which part of a computer acts as short-term working memory?', a: ['RAM', 'SSD', 'Power supply', 'Monitor'], correct: 0, why: 'RAM holds active apps temporarily and clears when powered off.' },
        { q: 'In Ohm’s Law (I = V ÷ R), what happens if you double resistance?', a: ['Current halves', 'Current doubles', 'Voltage drops', 'Power triples'], correct: 0, why: 'Higher resistance opposes flow, cutting current in half.' },
        { q: 'What number system do computers use at the hardware level?', a: ['Binary (0 and 1)', 'Roman numerals', 'Base 60', 'Tally marks'], correct: 0, why: 'Transistors switch between off (0) and on (1).' },
        { q: 'Which simple machine is a ramp?', a: ['Inclined plane', 'Pulley', 'Lever', 'Wedge'], correct: 0, why: 'An inclined plane trades longer distance for less lifting force.' },
        { q: 'What do red blood cells carry throughout the body?', a: ['Oxygen', 'Calcium', 'Cholesterol', 'Electricity'], correct: 0, why: 'Hemoglobin binds and delivers oxygen to tissues.' },
        { q: 'What atmospheric layer blocks most harmful UV light?', a: ['Ozone layer', 'Crust', 'Mantle', 'Hydrosphere'], correct: 0, why: 'Stratospheric ozone absorbs most ultraviolet radiation.' },
        { q: 'What happens when light bounces off a mirror?', a: ['Reflection', 'Refraction', 'Evaporation', 'Conduction'], correct: 0, why: 'Reflection redirects light waves away from shiny surfaces.' }
    ],
    geography: [
        { q: 'Which is the largest ocean on Earth?', a: ['Pacific', 'Atlantic', 'Indian', 'Arctic'], correct: 0, why: 'The Pacific Ocean is the largest and deepest ocean.' },
        { q: 'Which continent is Egypt in?', a: ['Africa', 'Europe', 'Asia', 'South America'], correct: 0, why: 'Egypt sits in northeastern Africa (Sinai reaches into Asia).' },
        { q: 'What is the capital city of Japan?', a: ['Tokyo', 'Kyoto', 'Seoul', 'Beijing'], correct: 0, why: 'Tokyo is the capital of Japan.' },
        { q: 'Which imaginary line divides Earth into Northern and Southern halves?', a: ['Equator', 'Prime Meridian', 'Tropic of Cancer', 'Date Line'], correct: 0, why: 'The Equator circles Earth at 0° latitude.' },
        { q: 'Which is the smallest continent by land area?', a: ['Australia / Oceania', 'Europe', 'Antarctica', 'South America'], correct: 0, why: 'Australia/Oceania is the smallest continent by land area.' },
        { q: 'The Andes Mountains are mainly in which continent?', a: ['South America', 'Africa', 'Asia', 'Europe'], correct: 0, why: 'The Andes run along the western edge of South America.' },
        { q: 'How does MOST international internet traffic cross oceans?', a: ['Undersea fiber-optic cables', 'Satellites only', 'Radio towers', 'Wi-Fi repeaters'], correct: 0, why: 'Over 98% of global data runs through armored fiber cables on the ocean floor!' },
        { q: 'What do map symbols explain in a map key/legend?', a: ['What each symbol represents', 'The weather', 'The map’s age', 'GPS speed'], correct: 0, why: 'A legend decodes symbols, colors, and lines.' },
        { q: 'Which river flows northward through Egypt into the Mediterranean Sea?', a: ['Nile', 'Amazon', 'Danube', 'Thames'], correct: 0, why: 'The Nile is one of Earth’s longest rivers.' },
        { q: 'Which ocean lies between North America and Europe?', a: ['Atlantic', 'Pacific', 'Indian', 'Southern'], correct: 0, why: 'Dense Atlantic fiber trunks link North America & Europe.' },
        { q: 'What is land surrounded by water on three sides called?', a: ['Peninsula', 'Island', 'Isthmus', 'Plateau'], correct: 0, why: 'Florida, Italy, and Korea are famous peninsulas.' },
        { q: 'Which mountain range traditionally separates Europe and Asia?', a: ['Ural Mountains', 'Alps', 'Rockies', 'Appalachians'], correct: 0, why: 'The Urals mark the traditional Europe/Asia divide.' },
        { q: 'What imaginary line marks 0° longitude?', a: ['Prime Meridian', 'Equator', 'Tropic of Capricorn', 'Arctic Circle'], correct: 0, why: 'Runs through Greenwich, England, anchoring UTC time.' },
        { q: 'Which desert is the largest hot desert on Earth?', a: ['Sahara', 'Gobi', 'Atacama', 'Sonoran'], correct: 0, why: 'Antarctica is the largest polar desert; Sahara is largest hot desert.' },
        { q: 'Which country contains ~60% of the Amazon Rainforest?', a: ['Brazil', 'Chile', 'Mexico', 'Argentina'], correct: 0, why: 'Most of the Amazon basin lies in Brazil.' },
        { q: 'What do lines of latitude measure?', a: ['Distance N/S of the Equator', 'Distance E/W', 'Elevation', 'Ocean depth'], correct: 0, why: 'Latitude runs flat east–west and measures degrees N/S.' }
    ],
    history: [
        { q: 'Which ancient civilization built the pyramids at Giza?', a: ['Ancient Egyptians', 'Ancient Romans', 'Vikings', 'Aztecs'], correct: 0, why: 'Built as monumental royal tombs ~2560 BCE.' },
        { q: 'What invention made printing books fast and affordable?', a: ['Printing press', 'Compass', 'Telescope', 'Steam engine'], correct: 0, why: 'Movable type multiplied literacy and scientific sharing.' },
        { q: 'Which people were known for longships and voyages from Scandinavia?', a: ['Vikings', 'Maya', 'Inca', 'Phoenicians'], correct: 0, why: 'Vikings sailed across northern Europe and even reached Newfoundland.' },
        { q: 'What did people use before paper money to trade directly?', a: ['Barter', 'Email', 'Telegraph', 'Photography'], correct: 0, why: 'Barter exchanges goods or services directly.' },
        { q: 'Who made the first controlled powered airplane flight in 1903?', a: ['The Wright brothers', 'The Montgolfier brothers', 'The Lumière brothers', 'The Grimm brothers'], correct: 0, why: 'At Kitty Hawk, North Carolina.' },
        { q: 'Which ancient city was buried by Mount Vesuvius in 79 CE?', a: ['Pompeii', 'Athens', 'Carthage', 'Troy'], correct: 0, why: 'Ash preserved Roman streets, art, and daily artifacts.' },
        { q: 'Who is honored by the origin of the word “algorithm”?', a: ['Al-Khwarizmi', 'Julius Caesar', 'Isaac Newton', 'Aristotle'], correct: 0, why: 'His 9th-century texts introduced systematic calculation procedures.' },
        { q: 'Which ancient civilization built Machu Picchu?', a: ['Inca', 'Roman', 'Egyptian', 'Minoan'], correct: 0, why: 'Built high in the Andes Mountains.' },
        { q: 'Who wrote the first published computer algorithm in 1843?', a: ['Ada Lovelace', 'Isaac Newton', 'Galileo', 'Thomas Edison'], correct: 0, why: 'Notes on Babbage’s Analytical Engine.' },
        { q: 'Which pioneer helped break the Enigma cipher during WWII?', a: ['Alan Turing', 'Johannes Gutenberg', 'Alexander Bell', 'Leonardo da Vinci'], correct: 0, why: 'Worked at Bletchley Park designing electromechanical breakers.' },
        { q: 'What 1969 network was the early ancestor of the internet?', a: ['ARPANET', 'Bluetooth', 'Wi-Fi 6', 'Ethernet 2'], correct: 0, why: 'Pioneered resilient packet switching.' },
        { q: 'Who invented the World Wide Web in 1989?', a: ['Tim Berners-Lee', 'Grace Hopper', 'Linus Torvalds', 'Steve Wozniak'], correct: 0, why: 'Built HTTP, HTML, and URLs at CERN.' },
        { q: 'Which ancient cipher shifts every letter by a fixed number?', a: ['Caesar cipher', 'AES-256', 'RSA', 'SHA-256'], correct: 0, why: 'Easily broken today by trying all 25 shifts.' },
        { q: 'Who popularized “debugging” and built early compilers?', a: ['Grace Hopper', 'Marie Curie', 'Katherine Johnson', 'Nikola Tesla'], correct: 0, why: 'Rear Admiral Hopper also helped create COBOL.' },
        { q: 'What trade network linked East Asia, India, Persia, and Europe?', a: ['Silk Road', 'Panama Canal', 'Pony Express', 'Oregon Trail'], correct: 0, why: 'Moved silk, paper, math, spices, and astronomy.' },
        { q: 'How much guidance memory did Apollo 11’s computer use in 1969?', a: ['~72 KB read-only memory', '64 GB RAM', '1 TB SSD', '16 MB cache'], correct: 0, why: 'Astonishing engineering efficiency!' }
    ],
    cyber_basics: [
        { q: 'What do the three letters of the CIA Triad stand for?', a: ['Confidentiality, Integrity, Availability', 'Control, Internet, Access', 'Cyber, Identity, Audit', 'Code, Input, Auth'], correct: 0, why: 'Security protects secrecy (C), accuracy (I), and uptime (A).' },
        { q: 'Which malware locks files and demands money to unlock them?', a: ['Ransomware', 'Adware', 'Cookie', 'Cache'], correct: 0, why: 'Offline 3-2-1 backups are your best recovery defense.' },
        { q: 'What is the 3-2-1 backup rule?', a: ['3 copies, 2 media types, 1 offsite/offline', '3 passwords, 2 emails, 1 device', '3 firewalls, 2 routers, 1 switch', '3 updates, 2 scans, 1 reboot'], correct: 0, why: 'Keeps backups safe even if ransomware hits live disks.' },
        { q: 'What does “Least Privilege” mean?', a: ['Give only the minimum access needed', 'Give everyone admin rights', 'Share one team password', 'Disable all permissions'], correct: 0, why: 'Shrinks the blast radius if any account is compromised.' },
        { q: 'Why are security updates (patches) urgent?', a: ['They fix known flaws attackers exploit', 'They only change button colors', 'They delete all saved files', 'They turn off Wi-Fi'], correct: 0, why: 'Unpatched flaws are a top entry vector.' },
        { q: 'What separates encryption from hashing?', a: ['Encryption is reversible with a key; hashing is one-way', 'Hashing is always weaker', 'Encryption cannot protect files', 'They are identical'], correct: 0, why: 'Hash passwords with Argon2; encrypt files you need back.' },
        { q: 'What does “Defense in Depth” mean?', a: ['Layering multiple security controls', 'Relying only on antivirus', 'Hiding the router', 'Blocking all websites'], correct: 0, why: 'Multiple layers catch what one layer misses.' },
        { q: 'What is a “Zero-Day” vulnerability?', a: ['A flaw exploited before a patch exists', 'A virus that deletes zero files', 'A firewall rule set to zero', 'An expired certificate'], correct: 0, why: 'Detection & isolation protect while waiting for a fix.' },
        { q: 'What core idea drives “Zero Trust”?', a: ['Never trust implicitly — verify every request', 'Trust every device on office Wi-Fi', 'Remove passwords indoors', 'Disable encryption internally'], correct: 0, why: 'Checks identity, device health, and least privilege continuously.' },
        { q: 'What stops SQL Injection permanently?', a: ['Parameterized queries / prepared statements', 'Renaming buttons', 'Using bigger monitors', 'Base64 encoding'], correct: 0, why: 'Separates SQL code from untrusted user input.' },
        { q: 'What prevents Cross-Site Scripting (XSS)?', a: ['textContent, escaping & strict CSP headers', 'Disabling CSS', 'Shorter passwords', 'Removing HTTPS'], correct: 0, why: 'Stops injected scripts from executing in user browsers.' },
        { q: 'What is the goal of a DDoS attack?', a: ['Overwhelm a service to break Availability', 'Guess a PIN', 'Decrypt an email', 'Print secret files'], correct: 0, why: 'Floods servers with traffic to knock them offline.' }
    ],
    phishing: [
        { q: 'Which email address is most likely spoofing PayPal?', a: ['security@paypal-verify-now.xyz', 'service@paypal.com', 'help@paypal.com', 'noreply@paypal.com'], correct: 0, why: 'Read the TRUE domain right before the first slash!' },
        { q: 'What is “smishing”?', a: ['Phishing sent through SMS texts', 'Password hashing', 'Bluetooth pairing', 'Server patching'], correct: 0, why: 'Fake parcel delivery or bank texts are common smishing lures.' },
        { q: 'What is “vishing”?', a: ['Scams carried out over voice calls', 'Visual coding', 'VPN tunneling', 'Video compression'], correct: 0, why: 'Hang up and call back using an official number.' },
        { q: 'What does “SPF: FAIL” indicate?', a: ['Sender server wasn’t authorized by the domain', 'Fast Wi-Fi', 'Free gift card', 'Strong password'], correct: 0, why: 'SPF, DKIM & DMARC verify email authenticity.' },
        { q: 'What is Business Email Compromise (BEC)?', a: ['Impersonating a boss/vendor to divert payments', 'Free newsletter', 'Backup sync', 'TLS renewal'], correct: 0, why: 'Always confirm urgent wire/gift-card asks by phone.' },
        { q: 'Why are random QR codes stuck on meters risky?', a: ['They can silently redirect to fake login/payment sites', 'They drain battery', 'They crack lenses', 'They reset passwords'], correct: 0, why: 'Preview the decoded URL first!' },
        { q: 'What emotion do most phishing emails exploit?', a: ['Urgency, fear, or curiosity', 'Patience and calm', 'Offline reading', 'Double checking'], correct: 0, why: 'Rushing pushes people past critical checks.' },
        { q: 'Safest way to verify a suspicious bank email?', a: ['Open the official app/site directly', 'Click its link to check', 'Reply with your password', 'Forward to friends'], correct: 0, why: 'Avoid deceptive lookalike links.' },
        { q: 'What does a Punycode domain (xn--...) exploit?', a: ['Visually identical characters from other alphabets', 'Slow drives', 'Router firmware', 'Broken keyboards'], correct: 0, why: 'Cyrillic “а” disguises itself as Latin “a”.' },
        { q: 'What does the HTTPS padlock guarantee?', a: ['Encrypted traffic — NOT that the site is honest!', 'Zero scams possible', 'No malware', 'Verified brand'], correct: 0, why: 'Attackers get free TLS certs too — check the domain!' }
    ],
    passwords: [
        { q: 'Strongest everyday sign-in protection?', a: ['Passkey / Hardware FIDO2 key', '6-digit PIN only', 'SMS code alone', 'Same password everywhere'], correct: 0, why: 'Passkeys bind cryptographically to the real domain.' },
        { q: 'What attack tries leaked pairs across many websites?', a: ['Credential stuffing', 'Port scanning', 'DNS poisoning', 'Buffer overflow'], correct: 0, why: 'Unique passwords neutralize credential stuffing.' },
        { q: 'Why is “moss-planet-lantern-otter-42!” strong?', a: ['High length & randomness (entropy)', 'Short dictionary word', 'Zero symbols', 'Easy to guess'], correct: 0, why: 'Length multiplies crack time exponentially.' },
        { q: 'Why add a random “salt” before hashing passwords?', a: ['Stops identical passwords from sharing a hash', 'Makes passwords shorter', 'Sends over HTTP', 'Shows plaintext'], correct: 0, why: 'Defeats precomputed rainbow tables.' },
        { q: 'Which algorithm is built for password hashing?', a: ['Argon2 / bcrypt', 'MD5', 'SHA-1', 'Base64'], correct: 0, why: 'Intentionally slow to defeat GPU brute-force.' },
        { q: 'Is Base64 encryption?', a: ['No — reversible encoding with NO key', 'Yes, military-grade', 'Yes, 256-bit', 'Only on Linux'], correct: 0, why: 'Anyone can decode Base64 in one second.' },
        { q: 'Why prefer TOTP apps/passkeys over SMS 2FA?', a: ['SMS can be hijacked via SIM-swapping', 'SMS is too slow', 'Apps avoid phones', 'SMS needs keys'], correct: 0, why: 'TOTP generates codes offline locally.' },
        { q: 'What are MFA recovery codes for?', a: ['Recovering access if you lose your phone/key', 'Sharing publicly', 'Higher FPS', 'Disabling antivirus'], correct: 0, why: 'Keep them stored safely offline.' },
        { q: 'What is “MFA Fatigue” (push bombing)?', a: ['Spamming login prompts until someone taps Approve', 'Forgetting usernames', 'Low battery', 'Locked USB'], correct: 0, why: 'Never approve prompts you did not start.' },
        { q: '#1 rule for password managers?', a: ['Long unique master passphrase + strong MFA', 'Tape it to your screen', 'Email CSV to yourself', 'Turn off screen lock'], correct: 0, why: 'One strong vault secures every unique login.' }
    ],
    network: [
        { q: 'Which port is standard for HTTPS?', a: ['443', '80', '21', '23'], correct: 0, why: '443 is TLS-encrypted HTTP; 80 is plaintext.' },
        { q: 'What job does DNS perform?', a: ['Translates domain names into IP addresses', 'Encrypts drives', 'Blocks popups', 'Manages RAM'], correct: 0, why: 'DNS is the phonebook of the internet.' },
        { q: 'Why retire Telnet (port 23)?', a: ['Sends credentials in cleartext', 'IPv6 only', 'Uses too much RAM', 'Needs passkeys'], correct: 0, why: 'Use encrypted SSH (port 22).' },
        { q: 'Which port is risky Windows SMB file sharing?', a: ['445', '53', '587', '993'], correct: 0, why: 'Exposed SMB fueled worms like WannaCry.' },
        { q: 'Main difference between TCP and UDP?', a: ['TCP guarantees reliable delivery; UDP is fast/connectionless', 'UDP encrypts all', 'TCP is video only', 'Identical'], correct: 0, why: 'Web/SSH use TCP; DNS & live games often use UDP.' },
        { q: 'Usable hosts in a /24 IPv4 subnet?', a: ['254', '256', '128', '512'], correct: 0, why: '256 minus Network ID (.0) and Broadcast (.255).' },
        { q: 'What does a Firewall do?', a: ['Filters traffic by allow/deny rules', 'Brightens screen', 'Zips files', 'Charges battery'], correct: 0, why: 'Blocks unwanted ports automatically.' },
        { q: 'Which DNS record routes incoming email?', a: ['MX', 'A', 'AAAA', 'PTR'], correct: 0, why: 'MX = Mail Exchanger.' },
        { q: 'Primary value of a VPN on café Wi-Fi?', a: ['Encrypts tunnel to VPN server', 'Total anonymity forever', 'Replaces antivirus', 'Removes passwords'], correct: 0, why: 'Protects against local snooping.' },
        { q: 'How many layers in the OSI model?', a: ['7', '3', '5', '12'], correct: 0, why: 'Physical → Application.' },
        { q: 'Which HTTP code means “Rate limited”?', a: ['429', '200', '301', '404'], correct: 0, why: 'Throttles brute-force bursts.' },
        { q: 'Which unauthenticated cache port is risky online?', a: ['6379 (Redis)', '443 (HTTPS)', '587 (SMTP/TLS)', '993 (IMAPS)'], correct: 0, why: 'Constant automated botnet target.' }
    ],
    privacy: [
        { q: 'What is “social engineering”?', a: ['Manipulating people into granting access or info', 'Building social sites', 'Making cables', 'Sorting sheets'], correct: 0, why: 'Targets human trust, urgency, or curiosity.' },
        { q: 'What is “tailgating” physically?', a: ['Following an authorized person through a locked door', 'Junk email', 'Wi-Fi cracking', 'Cookies'], correct: 0, why: 'Politely ask visitors to badge in themselves.' },
        { q: 'Why skip plugging in unknown found USB drives?', a: ['Can run malware or emulate a rogue keyboard', 'Dims colors', 'Breaks Wi-Fi', 'Always safe'], correct: 0, why: 'Turn found USB sticks in to IT.' },
        { q: 'Flashlight app asks for Contacts + Mic + Location?', a: ['Excessive permissions / data harvesting', 'Better battery', 'Brighter LED', 'Certified safe'], correct: 0, why: 'Follow least privilege for app permissions.' },
        { q: 'What do third-party trackers & fingerprinting do?', a: ['Build cross-site behavioral/ad profiles', 'Encrypt drives', 'Patch browsers', 'Stop phish'], correct: 0, why: 'Keep tracking protection enabled.' },
        { q: 'Why avoid posting boarding passes or badges?', a: ['Barcodes leak private IDs and travel info', 'Lowers quality', 'Bans barcodes', 'Stops Wi-Fi'], correct: 0, why: 'Scan photo backgrounds before sharing.' },
        { q: 'Best practice on public café Wi-Fi?', a: ['Verify real SSID, use HTTPS/VPN, keep firewall on', 'Join any open hotspot', 'Disable firewall', 'Share folders'], correct: 0, why: 'Guards against Evil Twin hotspots.' },
        { q: 'What does Incognito/Private mode hide?', a: ['Local history/cookies — NOT from ISP or sites', 'Everything worldwide', 'Malware', 'Your IP'], correct: 0, why: 'Only hides local browsing trace.' },
        { q: 'What is “pretexting”?', a: ['Inventing a believable story to steal info', 'Warming laptops', 'HTML tags', 'Deleting cache'], correct: 0, why: 'Verify via official independent channels.' },
        { q: 'Quick habit when walking away from your PC?', a: ['Lock the screen (Win+L / Ctrl+Cmd+Q)', 'Dim screen', 'Close one tab', 'Unplug mouse'], correct: 0, why: 'Blocks physical tampering in seconds.' }
    ],
    linux: [
        { q: 'Command listing ALL files including dotfiles?', a: ['ls -la', 'cd ..', 'mkdir', 'echo hi'], correct: 0, why: '-a reveals dotfiles; -l shows permissions.' },
        { q: 'What does `chmod 600 id_ed25519` enforce?', a: ['Owner read/write only; zero group/other access', 'Everyone runs it', 'Public write', 'Deletes key'], correct: 0, why: 'SSH requires strict key permissions.' },
        { q: 'Numeric mode for `rwxr-xr-x`?', a: ['755', '644', '777', '600'], correct: 0, why: 'r=4 w=2 x=1 → 7, 5, 5.' },
        { q: 'Why avoid `chmod 777`?', a: ['Anyone can read, edit, or execute the file', 'Encrypts disk', 'Disables SSH', 'Zero space'], correct: 0, why: 'Apply least privilege (644/755).' },
        { q: 'Command to search inside files for text?', a: ['grep -rn', 'rm -rf', 'ping', 'uptime'], correct: 0, why: 'Essential for hunting logs & errors.' },
        { q: 'Modern command showing listening ports?', a: ['ss -tulnp', 'cat /tmp', 'touch port', 'cp -r'], correct: 0, why: 'Reveals unexpected open services.' },
        { q: 'Command computing a file’s SHA-256 checksum?', a: ['sha256sum file', 'ls file', 'mv file', 'nano file'], correct: 0, why: 'Proves downloaded file integrity.' },
        { q: '6 steps of PICERL Incident Response?', a: ['Preparation, Identification, Containment, Eradication, Recovery, Lessons Learned', 'Ping, Install, Copy, Erase, Reboot, Leave', 'Patch, Ignore, Close, Email, Run, Log', 'Plan, Input, Code, Edit, Read, Link'], correct: 0, why: 'Structured calm incident handling.' },
        { q: 'Where are local Linux user accounts stored?', a: ['/etc/passwd', '/etc/hostname', '/boot/efi', '/tmp/users'], correct: 0, why: 'Hashed passwords sit protected in /etc/shadow.' },
        { q: 'What does `curl -I https://example.com` return?', a: ['HTTP response headers only', 'Full video', 'BIOS', 'SSH key'], correct: 0, why: 'Fast audit for HSTS and CSP headers.' }
    ]
};

const WORDS = [
    { word: 'curious', clue: 'Wanting to learn or know more about something.' },
    { word: 'journey', clue: 'A trip from one place to another.' },
    { word: 'whisper', clue: 'To speak very softly.' },
    { word: 'brave', clue: 'Ready to face something difficult or scary.' },
    { word: 'ancient', clue: 'Very old; from a long time ago.' },
    { word: 'gentle', clue: 'Kind, careful, and not rough.' },
    { word: 'protect', clue: 'To keep someone or something safe.' },
    { word: 'discover', clue: 'To find or learn something for the first time.' },
    { word: 'encrypt', clue: 'Turn readable data into secret code using a key.' },
    { word: 'privacy', clue: 'Keeping personal information under your control.' },
    { word: 'circuit', clue: 'A closed path that electric current travels around.' },
    { word: 'compass', clue: 'A tool whose needle points toward magnetic north.' },
    { word: 'verify', clue: 'Check carefully to prove something is true or real.' },
    { word: 'network', clue: 'Computers and devices connected to share data.' },
    { word: 'cipher', clue: 'A secret system for encoding and decoding messages.' },
    { word: 'fossil', clue: 'Preserved trace or remains of ancient life in rock.' },
    { word: 'galaxy', clue: 'A massive system of stars, gas, and dust in space.' },
    { word: 'backup', clue: 'An extra safe copy of important files.' },
    { word: 'signal', clue: 'A pulse, wave, or sign that carries information.' },
    { word: 'horizon', clue: 'The line where Earth’s surface meets the sky.' },
    { word: 'patch', clue: 'A software update that fixes a bug or security flaw.' },
    { word: 'journal', clue: 'A daily notebook for ideas, notes, or observations.' },
    { word: 'planet', clue: 'A large world orbiting a star like our Sun.' },
    { word: 'shield', clue: 'Defense or armor that guards against harm.' }
];

const PHRASES = [
    'Kind critters help each other explore.',
    'Iggy follows the moonlit forest trail.',
    'Curiosity turns little questions into big discoveries.',
    'Pack a map and a snack for the next adventure.',
    'Long unique passphrases protect every digital paw.',
    'Check the real domain before clicking any link.',
    'Backups save the day when ransomware strikes.',
    'Updates close the doors attackers love to test.',
    'Layer your defenses with MFA and least privilege.',
    'Encryption protects secrets; hashing checks passwords.',
    'Lock your screen every time you step away.',
    'Verify urgent payment messages by phone first.',
    'Subsea fiber cables connect every continent online.',
    'One full byte equals eight bits or two hex digits.',
    'Ada Lovelace wrote the first computer algorithm.',
    'Active recall and chunking strengthen real memory.',
    'Vector SVGs stay crisp at every zoom level.',
    'Always stop and trace shocking claims before sharing.'
];

const READING_STORY = [
    { title: 'The Bell by the Creek', text: 'At the edge of Moonpetal Forest, Iggy hears a soft ringing near the creek. A young otter is looking for a small brass bell that fell from her blue backpack. Iggy spots it beside a patch of reeds.', question: 'Where did Iggy spot the bell?', choices: ['Beside the reeds', 'Inside a tall pine', 'On the mountain trail'], answer: 'Beside the reeds', why: 'The last sentence says Iggy spotted the bell beside the reeds.' },
    { title: 'A Careful Crossing', text: 'The otter thanks Iggy, but the path back is muddy. Iggy sees broad, steady stones crossing the shallow part of the creek. They decide to take their time and step across together.', question: 'Which detail shows they chose a careful plan?', choices: ['They ran through the mud', 'They stepped across steady stones together', 'They left the bell behind'], answer: 'They stepped across steady stones together', why: 'The story says they chose steady stones and crossed together.' },
    { title: 'Back to the Trail', text: 'The bell is safe in the backpack. At the forest library, the otter ties a little note to a branch: “Thanks for helping me find my way.” Iggy smiles and follows the moonlit trail home.', question: 'What is the story mostly about?', choices: ['Iggy helping a friend and finding a safe way home', 'Iggy building a new library', 'The otter learning to swim'], answer: 'Iggy helping a friend and finding a safe way home', why: 'Iggy helps the otter recover the bell and they travel safely together.' }
];

const PHISH_DRILLS = [
    { from: 'security@paypa1-alerts.xyz', spf: 'FAIL', dkim: 'FAIL', subj: 'URGENT: Account locked in 1 hour!', body: 'Click http://paypa1-alerts.xyz/verify and enter your password + SSN.', phish: true, why: 'Lookalike digit “1” in domain, .xyz TLD, SPF/DKIM FAIL, urgency threat, and asks for SSN.' },
    { from: 'newsletter@cybercritters.net', spf: 'PASS', dkim: 'PASS', subj: 'Weekly Tip: Turn on Passkeys', body: 'Read our latest guide directly at cybercritters.net/articles — no login needed.', phish: false, why: 'SPF & DKIM PASS, real matching domain, calm educational tone, zero sensitive requests.' },
    { from: 'ceo-personal99@gmail.com', spf: 'NONE', dkim: 'NONE', subj: 'In a meeting — quick favor?', body: 'Buy 5 Apple gift cards ASAP and email me the codes. Don’t call me.', phish: true, why: 'Classic BEC impersonation: free email address, secrecy (“don’t call”), gift cards!' },
    { from: 'USPS-Track@parcel-fee.top', spf: 'FAIL', dkim: 'FAIL', subj: 'Redelivery fee $1.99 due now', body: 'Tap bit.ly/3xParcelFee within 2 hours or parcel returns to sender.', phish: true, why: 'Classic smishing lure: fake domain, shortened link, tiny payment trick to steal card info.' },
    { from: 'billing@fourthwall.com', spf: 'PASS', dkim: 'PASS', subj: 'Order Receipt #4821', body: 'Thanks for supporting CyberCritters! View status in your account anytime.', phish: false, why: 'SPF/DKIM PASS, authentic domain, receipt info without urgent credential harvesting.' },
    { from: 'it-desk@xn--pple-43d.com', spf: 'FAIL', dkim: 'NONE', subj: 'Mailbox full — keep messages', body: 'Sign in right now using your corporate password to unlock 50 GB.', phish: true, why: 'Punycode homograph spoof (`xn--`), SPF FAIL, and mailbox-full scare tactic.' },
    { from: 'library@school.edu', spf: 'PASS', dkim: 'PASS', subj: 'Reminder: Book due Friday', body: 'Please bring back “Intro to Astronomy” at the front desk by Friday 4 PM.', phish: false, why: 'Expected reminder from valid .edu sender with no sketchy links or secret requests.' },
    { from: 'helpdesk@secure-login-mfa.click', spf: 'FAIL', dkim: 'FAIL', subj: 'Approve pending login push', body: 'We sent 8 prompts to your phone — tap APPROVE so we can fix your Wi-Fi.', phish: true, why: 'MFA fatigue attack! Never approve login prompts you did not start yourself.' }
];

const SCENARIOS = [
    { id: 'sc1', title: 'Unexpected MFA Push Bomb', track: 'passwords', prompt: 'You are watching a movie at 10 PM when your phone suddenly buzzes with 6 sign-in approval notifications you did NOT trigger.', options: [
        { text: 'Tap “Approve” just to make the buzzing stop.', ok: false, why: 'In an MFA Fatigue attack, approving hands the attacker instant access!' },
        { text: 'Tap “Deny”, change your password right away, and report the event.', ok: true, why: 'Denying stops entry; rotating your password locks out whoever knows the old one.' },
        { text: 'Turn off MFA in settings so it stops buzzing.', ok: false, why: 'Disabling MFA removes your protection while the attacker still holds your password!' }
    ]},
    { id: 'sc2', title: 'Free Prize DM in a Game', track: 'phishing', prompt: 'A stranger messages: “You won 10,000 free coins! Log in with email & password at game-bonus-claim.top.”', options: [
        { text: 'Log in quickly before it expires.', ok: false, why: 'Real games never ask for logins on external `.top` lookalike sites.' },
        { text: 'Ignore/report and check official in-game news.', ok: true, why: 'Verifying inside the official app keeps your account safe.' },
        { text: 'Send only your username.', ok: false, why: 'Replying still invites follow-up phishing and reset tricks.' }
    ]},
    { id: 'sc3', title: 'Mystery USB Drive', track: 'privacy', prompt: 'You find an unlabeled USB stick on a library bench labeled “EXAM ANSWERS”.', options: [
        { text: 'Plug it into your laptop to see who owns it.', ok: false, why: 'USB baiting drives can auto-install malware or mimic a keyboard typing commands!' },
        { text: 'Hand it to library staff or IT without plugging it in.', ok: true, why: 'Staff can inspect unknown media safely on isolated tools.' },
        { text: 'Plug it into a school computer instead.', ok: false, why: 'A compromised shared machine puts the whole network at risk.' }
    ]},
    { id: 'sc4', title: 'Open Café Wi-Fi Portal', track: 'network', prompt: 'You see “CornerCafe_Guest” (listed on the menu board) and “CornerCafe_FREE_5G” (unlocked, stronger signal).', options: [
        { text: 'Join the stronger unlocked signal.', ok: false, why: 'Attackers run “Evil Twin” hotspots with stronger signals to snoop traffic.' },
        { text: 'Use the exact posted SSID, stay on HTTPS, and enable VPN if available.', ok: true, why: 'Confirming the real network + encryption defeats local Wi-Fi eavesdroppers.' },
        { text: 'Turn off your firewall so it connects faster.', ok: false, why: 'Keep your firewall ON — public Wi-Fi is when you need it most!' }
    ]},
    { id: 'sc5', title: 'Urgent “IT Support” Phone Call', track: 'cyber_basics', prompt: 'A caller claiming to be “Windows Support” says your PC has viruses and asks you to install remote-control software.', options: [
        { text: 'Install it so they can scan your PC.', ok: false, why: 'Remote tools let scammers lock files, steal data, or demand fake fees.' },
        { text: 'Hang up and call back through your official help number.', ok: true, why: 'Legitimate tech teams never cold-call demanding urgent remote access.' },
        { text: 'Read them your IP address and login.', ok: false, why: 'Never share account details with an unverified caller.' }
    ]}
];

const FIELD_GUIDE = [
    { id: 'c1', cat: 'Cybersecurity', title: 'CIA Triad', summary: 'Confidentiality (keep secret), Integrity (keep unaltered), Availability (keep reachable).' },
    { id: 'c2', cat: 'Cybersecurity', title: 'Zero Trust', summary: 'Never trust implicitly by location. Verify identity, device health, and least privilege on every request.' },
    { id: 'c3', cat: 'Cybersecurity', title: 'Least Privilege', summary: 'Grant only the minimum permissions required — dramatically shrinks breach impact.' },
    { id: 'c4', cat: 'Cybersecurity', title: 'Defense in Depth', summary: 'Layer independent defenses (filter → awareness → MFA → EDR → firewall → offline backups).' },
    { id: 'c5', cat: 'Cybersecurity', title: '3-2-1 Backup Rule', summary: '3 copies, 2 media types, 1 offline/offsite copy to survive ransomware.' },
    { id: 'c6', cat: 'Cybersecurity', title: 'Encryption vs Hashing', summary: 'Encryption (AES-256) unlocks with a key; Hashing (SHA-256, Argon2) is one-way.' },
    { id: 'c7', cat: 'Cybersecurity', title: 'Encoding ≠ Encryption', summary: 'Base64 and Hex use NO key — anyone can decode them instantly.' },
    { id: 'c8', cat: 'Cybersecurity', title: 'Symmetric vs Asymmetric', summary: 'Symmetric uses 1 shared key (fast); Asymmetric uses public/private keypairs.' },
    { id: 'c9', cat: 'Cybersecurity', title: 'Salted Password Hashing', summary: 'Random per-account salt before Argon2/bcrypt stops rainbow table attacks.' },
    { id: 'c10', cat: 'Cybersecurity', title: 'Passkeys & FIDO2', summary: 'Origin-bound cryptographic logins that cannot be phished or replayed.' },
    { id: 'c11', cat: 'Cybersecurity', title: 'Ransomware', summary: 'Malware encrypting files for extortion; defend with patches, MFA & offline backups.' },
    { id: 'c12', cat: 'Cybersecurity', title: 'SQL Injection (SQLi)', summary: 'Raw input alters DB queries; stop permanently with parameterized queries.' },
    { id: 'c13', cat: 'Cybersecurity', title: 'Cross-Site Scripting (XSS)', summary: 'Injected scripts in web pages; stop with textContent, escaping & CSP.' },
    { id: 'c14', cat: 'Cybersecurity', title: 'CSRF', summary: 'Unwanted cross-site browser requests; stop with SameSite cookies & anti-CSRF tokens.' },
    { id: 'c15', cat: 'Cybersecurity', title: 'Zero-Day Flaw', summary: 'Flaw exploited before a vendor patch exists — monitor and isolate!' },
    { id: 'c16', cat: 'Cybersecurity', title: 'SPF / DKIM / DMARC', summary: 'DNS mail standards verifying authorized senders, signatures, and blocking rules.' },
    { id: 'c17', cat: 'Cybersecurity', title: 'PICERL Incident Response', summary: 'Preparation → Identification → Containment → Eradication → Recovery → Lessons Learned.' },
    { id: 'c18', cat: 'Cybersecurity', title: 'chmod Cheat Sheet', summary: 'r=4 w=2 x=1. 600 = SSH keys, 644 = web files, 755 = scripts/dirs. Avoid 777!' },
    { id: 'n1', cat: 'Networking', title: 'OSI 7 Layers', summary: 'Physical, Data Link, Network, Transport, Session, Presentation, Application.' },
    { id: 'n2', cat: 'Networking', title: 'TCP vs UDP', summary: 'TCP confirms delivery (HTTP, SSH); UDP skips handshakes for speed (DNS, games).' },
    { id: 'n3', cat: 'Networking', title: 'Ports 21 / 22 / 23', summary: '21 FTP (cleartext), 22 SSH/SFTP (encrypted), 23 Telnet (retire immediately!).' },
    { id: 'n4', cat: 'Networking', title: 'Ports 80 / 443', summary: '80 plaintext HTTP; 443 TLS-encrypted HTTPS.' },
    { id: 'n5', cat: 'Networking', title: 'Ports 445 / 3389 / 6379', summary: 'SMB (445), RDP (3389), Redis (6379) — keep behind VPN/MFA!' },
    { id: 'n6', cat: 'Networking', title: 'Mail Ports 587 / 993', summary: '587 encrypted SMTP submit; 993 IMAPS encrypted inbox.' },
    { id: 'n7', cat: 'Networking', title: 'DNS Records', summary: 'A (IPv4), AAAA (IPv6), CNAME (alias), MX (mail), NS (nameserver), TXT (SPF/DMARC).' },
    { id: 'n8', cat: 'Networking', title: 'Subnetting /24 vs /26', summary: '/24 = 254 usable hosts. /26 = 62 usable. /30 = 2 usable.' },
    { id: 'n9', cat: 'Networking', title: 'HTTP Status Codes', summary: '2xx OK · 3xx Redirect · 401 Auth · 403 Forbidden · 404 Not Found · 429 Rate Limit · 5xx Server.' },
    { id: 'n10', cat: 'Networking', title: 'Security Headers', summary: 'HSTS forces HTTPS; CSP blocks injected scripts; X-Frame-Options stops clickjacking.' },
    { id: 'n11', cat: 'Networking', title: 'NAT & Firewalls', summary: 'NAT shares public IPs across private LANs; firewalls allow only approved traffic.' },
    { id: 'n12', cat: 'Networking', title: 'TLS Handshake', summary: 'Verifies server cert, negotiates cipher suite, exchanges ephemeral keys, encrypts traffic.' },
    { id: 'm1', cat: 'Math & Logic', title: 'Order of Ops (PEMDAS)', summary: 'Parentheses → Exponents → Multiply/Divide (L→R) → Add/Subtract (L→R).' },
    { id: 'm2', cat: 'Math & Logic', title: 'Fractions ↔ Percents', summary: '1/2 = 50% · 1/4 = 25% · 1/5 = 20% · 3/4 = 75% · 1/8 = 12.5%.' },
    { id: 'm3', cat: 'Math & Logic', title: 'Prime Numbers', summary: 'Integers >1 divisible only by 1 and themselves — huge primes power RSA!' },
    { id: 'm4', cat: 'Math & Logic', title: 'Area & Perimeter', summary: 'Rect area = w×h, perimeter = 2(w+h). Triangle area = ½×b×h.' },
    { id: 'm5', cat: 'Math & Logic', title: 'Binary Place Values', summary: '8 bits = 1 byte: 128 · 64 · 32 · 16 · 8 · 4 · 2 · 1. Max 255.' },
    { id: 'm6', cat: 'Math & Logic', title: 'Hexadecimal (Base 16)', summary: '0–9 & A–F. 1 hex digit = 4 bits; 0xFF = 255.' },
    { id: 'm7', cat: 'Math & Logic', title: 'AND / OR / NOT Gates', summary: 'AND=both 1; OR=either 1; NOT flips bit.' },
    { id: 'm8', cat: 'Math & Logic', title: 'XOR Gate', summary: 'Outputs 1 when inputs differ — key in stream ciphers & RAID parity.' },
    { id: 'm9', cat: 'Math & Logic', title: 'Entropy Formula', summary: 'Bits ≈ length × log₂(poolSize). Every +1 bit doubles brute-force guesses.' },
    { id: 'm10', cat: 'Math & Logic', title: 'Logarithm Intuition', summary: 'log₂(N) = how many doublings of 1 reach N. log₂(256) = 8 bits.' },
    { id: 's1', cat: 'Science', title: 'Water Cycle', summary: 'Evaporation → Condensation → Precipitation → Collection.' },
    { id: 's2', cat: 'Science', title: 'Photosynthesis', summary: '6CO₂ + 6H₂O + Light → Glucose + 6O₂.' },
    { id: 's3', cat: 'Science', title: 'Solar System Order', summary: 'Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus, Neptune.' },
    { id: 's4', cat: 'Science', title: 'Newton’s 3 Laws', summary: 'Inertia · F = m×a · Equal & opposite action/reaction.' },
    { id: 's5', cat: 'Science', title: 'Speed of Light', summary: '~300,000 km/s in vacuum — guides laser pulses in global fiber.' },
    { id: 's6', cat: 'Science', title: 'Atom Basics', summary: 'Protons (+) & Neutrons (0) in nucleus; Electrons (−) orbiting outside.' },
    { id: 's7', cat: 'Science', title: 'States of Matter', summary: 'Solid, Liquid, Gas, and ionized Plasma in stars.' },
    { id: 's8', cat: 'Science', title: 'Ohm’s Law: V = I × R', summary: 'Voltage = Current × Resistance. Power P = V × I.' },
    { id: 's9', cat: 'Science', title: 'Simple Machines', summary: 'Lever, inclined plane, wedge, screw, wheel & axle, pulley.' },
    { id: 's10', cat: 'Science', title: 'CPU vs RAM vs SSD', summary: 'CPU executes; RAM holds active workspace; SSD persists long-term.' },
    { id: 'h1', cat: 'History & Tech', title: 'Giza Pyramids (~2560 BCE)', summary: 'Monumental stone tombs engineered with astronomical alignment.' },
    { id: 'h2', cat: 'History & Tech', title: 'Printing Press (~1440)', summary: 'Movable type ignited literacy and rapid scientific progress.' },
    { id: 'h3', cat: 'History & Tech', title: 'Ada Lovelace (1843)', summary: 'First published computer algorithm for Babbage’s Engine.' },
    { id: 'h4', cat: 'History & Tech', title: 'Alan Turing (1936–45)', summary: 'Computing foundations and wartime Enigma decryption.' },
    { id: 'h5', cat: 'History & Tech', title: 'Grace Hopper (1947+)', summary: 'Compilers and popularizing “debugging”.' },
    { id: 'h6', cat: 'History & Tech', title: 'ARPANET (1969)', summary: 'Packet-switched network ancestor of the internet.' },
    { id: 'h7', cat: 'History & Tech', title: 'Apollo 11 (1969)', summary: 'Moon landing powered by ~72 KB of guidance ROM.' },
    { id: 'h8', cat: 'History & Tech', title: 'World Wide Web (1989)', summary: 'Tim Berners-Lee created HTTP, HTML & URLs at CERN.' },
    { id: 'r1', cat: 'Reading', title: 'SIFT Method', summary: 'Stop · Investigate source · Find better coverage · Trace quote.' },
    { id: 'r2', cat: 'Reading', title: 'Fact vs Opinion', summary: 'Facts are verifiable with evidence; opinions express personal taste/belief.' },
    { id: 'r3', cat: 'Reading', title: 'Main Idea + Details', summary: 'Central takeaway backed by concrete textual evidence.' },
    { id: 'r4', cat: 'Reading', title: 'Common Cyber Prefixes', summary: 'crypt-, multi-, pseudo-, anti-, tele-, chron-.' },
    { id: 'r5', cat: 'Reading', title: 'Parts of Speech', summary: 'Noun, Verb, Adjective, Adverb.' },
    { id: 'r6', cat: 'Reading', title: 'Context Clues', summary: 'Definition, synonym, contrast, or example hints nearby.' }
];

const GUIDE_CATS = ['All', 'Cybersecurity', 'Networking', 'Math & Logic', 'Science', 'History & Tech', 'Reading'];
const DICE_WORDS = ['moss', 'planet', 'lantern', 'otter', 'creek', 'cipher', 'pine', 'beacon', 'quartz', 'comet', 'maple', 'harbor', 'shield', 'orbit', 'meadow', 'ridge'];

const BADGES = [
    { id: 'first_win', icon: '🌟', title: 'First Spark', desc: 'Complete any quiz, lab, or drill', check: (s) => totalTrackWins(s) >= 1 },
    { id: 'scholar_5', icon: '📘', title: 'Card Collector', desc: 'Study 5 Field Guide cards or lessons', check: (s) => s.mastered.length >= 5 },
    { id: 'cyber_ready', icon: '🛡️', title: 'Cyber Cadet', desc: 'Earn progress in 3 Cyber tracks', check: (s) => CYBER_TRACKS.filter((t) => (s.tracks[t.id] || 0) > 0).length >= 3 },
    { id: 'phish_hunter', icon: '🎣', title: 'Phish Hunter', desc: 'Score 3+ wins in Phish & Scam Lab', check: (s) => (s.tracks.phishing || 0) >= 3 },
    { id: 'stem_explorer', icon: '🔬', title: 'STEM Explorer', desc: 'Try 4 different Core Trails', check: (s) => TRACKS.filter((t) => (s.tracks[t.id] || 0) > 0).length >= 4 },
    { id: 'vault_keeper', icon: '🔑', title: 'Vault Keeper', desc: 'Complete Passwords & Auth lab/quiz', check: (s) => (s.tracks.passwords || 0) >= 1 },
    { id: 'xp_50', icon: '🏆', title: 'Academy Champion', desc: 'Reach 50+ total Academy XP', check: (s) => s.points >= 50 },
    { id: 'mastery_1', icon: '💎', title: 'Mastery Crown', desc: 'Master any track (5+ wins)', check: (s) => Object.values(s.tracks).some((v) => v >= 5) }
];

const RANKS = [
    { min: 0, title: 'Novice Explorer', next: 25 },
    { min: 25, title: 'Cyber Scout', next: 60 },
    { min: 60, title: 'Digital Guardian', next: 120 },
    { min: 120, title: 'Academy Sentinel', next: 220 },
    { min: 220, title: 'Apex Architect', next: 220 }
];

const totalTrackWins = (s) => ALL_TRACK_IDS.reduce((n, id) => n + ((s.tracks && s.tracks[id]) || 0), 0);
const getMasteryStatus = (state, trackId) => {
    const wins = (state.tracks && state.tracks[trackId]) || 0;
    const missed = (state.reviewTracks && state.reviewTracks[trackId]) || 0;
    if (wins >= 5 && missed === 0) return { key: 'mastered', label: 'Mastered' };
    if (missed > 0 && wins < 5) return { key: 'review', label: 'Needs review' };
    if (wins >= 3) return { key: 'completed', label: 'Completed' };
    if (wins >= 1) return { key: 'progress', label: 'In progress' };
    return { key: 'none', label: 'Not started' };
};

const readIggyStats = () => {
    try {
        const g = JSON.parse(localStorage.getItem(IGGY_SAVE_KEY) || '{}');
        return {
            crystals: Number.isInteger(g.crystals) ? g.crystals : 0,
            chapter: Number.isInteger(g.chapter) ? g.chapter : 0,
            relics: Array.isArray(g.relics) ? g.relics : []
        };
    } catch (e) { return { crystals: 0, chapter: 0, relics: [] }; }
};

const readProgress = () => {
    try {
        const p = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}');
        const tracks = {};
        ALL_TRACK_IDS.forEach((id) => { tracks[id] = Number.isFinite(p.tracks && p.tracks[id]) ? Math.max(0, p.tracks[id]) : 0; });
        const mastered = Array.isArray(p.mastered) ? p.mastered.filter((x) => typeof x === 'string') : [];
        const reviewTracks = (p.reviewTracks && typeof p.reviewTracks === 'object') ? p.reviewTracks : {};
        return {
            points: Number.isFinite(p.points) ? Math.max(0, p.points) : 0,
            tracks, mastered, reviewTracks,
            lastTrack: ALL_TRACK_IDS.includes(p.lastTrack) ? p.lastTrack : 'geography'
        };
    } catch (e) {
        const tracks = {}; ALL_TRACK_IDS.forEach((id) => { tracks[id] = 0; });
        return { points: 0, tracks, mastered: [], reviewTracks: {}, lastTrack: 'geography' };
    }
};

const make = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
};
const svgEl = (tag, attrs) => {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    if (attrs) Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, String(v)));
    return el;
};
const shuffle = (items) => {
    const out = items.slice();
    for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
};
let currentWindow = null;

function open(PC) {
    if (currentWindow && currentWindow.el.isConnected) {
        if (PC.WM.focus) PC.WM.focus(currentWindow);
        return currentWindow;
    }
    const root = make('section', 'pc-academy pc-academy-compact');
    root.setAttribute('aria-label', 'CyberCritter Academy learning platform');

    // Use <div> with role="banner" so crib.css's global `header { background: dark !important }` NEVER breaks contrast!
    const head = make('div', 'pc-academy-header');
    head.setAttribute('role', 'banner');
    const brand = make('div', 'pc-academy-brand');
    brand.append(make('span', 'pc-academy-mascot', '🐾'));
    const name = make('div');
    name.append(make('strong', '', 'CyberCritter Academy'), make('span', '', '14 learning pathways · Illustrated World Atlas · Interactive STEM & Cyber labs'));
    brand.append(name);
    const rankChip = make('div', 'pc-academy-rank-chip');
    head.append(brand, rankChip);

    const state = readProgress();
    const stats = make('div', 'pc-academy-stats');
    const content = make('div', 'pc-academy-content');
    root.append(head, stats, content);

    let active = null, homeTab = 'all', round = 0, quizQuestion = null, answered = false;
    let timerStart = 0, typingPhrase = '', memory = null, drawEngine = null;
    const clearMemoryTimer = () => { if (memory && memory.timer) clearTimeout(memory.timer); memory = null; };
    const getTrack = (id) => TRACKS.find((t) => t.id === id) || CYBER_TRACKS.find((t) => t.id === id) || TRACKS[0];
    const saveState = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (e) {} };
    const getRank = (pts) => { let cur = RANKS[0]; for (const r of RANKS) if (pts >= r.min) cur = r; return cur; };

    const sync = () => {
        stats.innerHTML = '';
        const coreDone = TRACKS.reduce((n, t) => n + (state.tracks[t.id] > 0 ? 1 : 0), 0);
        const cyberDone = CYBER_TRACKS.reduce((n, t) => n + (state.tracks[t.id] > 0 ? 1 : 0), 0);
        const masteredCnt = state.mastered.length;
        const rank = getRank(state.points);
        const badgeCount = BADGES.filter((b) => b.check(state)).length;
        rankChip.textContent = '🎖️ ' + rank.title + ' · ' + state.points + ' XP';
        [
            ['⭐', state.points + ' XP'],
            ['🎓', coreDone + '/8 core'],
            ['🛡️', cyberDone + '/6 cyber'],
            ['🏅', badgeCount + '/' + BADGES.length + ' badges'],
            ['📘', masteredCnt + '/' + FIELD_GUIDE.length + ' cards']
        ].forEach((item) => stats.appendChild(make('span', 'pc-academy-stat', item[0] + ' ' + item[1])));

        const xpWrap = make('div', 'pc-academy-xp');
        xpWrap.setAttribute('role', 'progressbar');
        xpWrap.setAttribute('aria-label', 'Progress toward next Academy rank');
        const pct = rank.next > rank.min ? Math.min(100, Math.round(((state.points - rank.min) / (rank.next - rank.min)) * 100)) : 100;
        xpWrap.setAttribute('aria-valuenow', String(pct));
        xpWrap.setAttribute('aria-valuemin', '0'); xpWrap.setAttribute('aria-valuemax', '100');
        const xpFill = document.createElement('i'); xpFill.style.width = pct + '%';
        xpWrap.appendChild(xpFill);
        stats.appendChild(xpWrap);
        saveState();
    };

    const addReward = (track) => {
        state.tracks[track] = (state.tracks[track] || 0) + 1;
        state.points += 5;
        state.lastTrack = track;
        if (state.reviewTracks && state.reviewTracks[track] > 0) state.reviewTracks[track] = Math.max(0, state.reviewTracks[track] - 1);
        sync();
    };
    const markReview = (track) => {
        if (!state.reviewTracks) state.reviewTracks = {};
        state.reviewTracks[track] = (state.reviewTracks[track] || 0) + 1;
        state.lastTrack = track;
        saveState();
    };
    const button = (label, fn, cls) => { const b = make('button', cls || 'pc-academy-btn', label); b.type = 'button'; b.addEventListener('click', fn); return b; };
    const showFeedback = (box, correct, text) => { box.className = 'pc-academy-feedback ' + (correct ? 'is-correct' : 'is-try'); box.textContent = text; };

    const buildContinentDossier = (c) => {
        const box = make('div', 'pc-academy-dossier');
        box.append(make('strong', 'pc-academy-dossier-title', '🌍 ' + c.name + ' — Fact Dossier'));
        const grid = make('div', 'pc-academy-dossier-grid');
        [['Area', c.area], ['Population', c.pop], ['Countries', c.countries], ['Largest', c.largest], ['Highest Peak', c.peak], ['Major River', c.river]].forEach(([k, v]) => {
            const cell = make('div', 'pc-academy-dossier-cell');
            cell.append(make('small', '', k), make('span', '', v));
            grid.appendChild(cell);
        });
        box.append(grid, make('p', 'pc-academy-dossier-line', '🌦️ Climate & Biomes: ' + c.climate), make('p', 'pc-academy-dossier-line', '🔌 Global Tech Note: ' + c.techFact));
        return box;
    };

    const buildWorldMapSvg = (opts) => {
        const svg = svgEl('svg', { class: 'pc-academy-map', viewBox: '0 0 960 500', role: 'group', 'aria-label': opts.ariaLabel });
        const defs = svgEl('defs');
        const grad = svgEl('linearGradient', { id: 'ccOceanGrad', x1: '0', y1: '0', x2: '0', y2: '1' });
        grad.append(svgEl('stop', { offset: '0%', 'stop-color': '#cbeaf6' }), svgEl('stop', { offset: '50%', 'stop-color': '#bfe3f3' }), svgEl('stop', { offset: '100%', 'stop-color': '#d7eef8' }));
        defs.appendChild(grad);
        svg.appendChild(defs);
        svg.appendChild(svgEl('rect', { class: 'pc-academy-map-ocean', x: 0, y: 0, width: 960, height: 500, rx: 16, fill: 'url(#ccOceanGrad)' }));

        // Latitude / Longitude graticule + labeled climate lines
        [[80, '60°N', false], [176, '23.5°N Tropic of Cancer', true], [250, '0° Equator', true], [324, '23.5°S Tropic of Capricorn', true], [420, '60°S', false]].forEach(([y, lbl, key]) => {
            svg.appendChild(svgEl('line', { x1: 0, x2: 960, y1: y, y2: y, stroke: key ? 'rgba(14,116,144,0.34)' : 'rgba(14,116,144,0.14)', 'stroke-width': y === 250 ? 1.5 : 1, 'stroke-dasharray': y === 250 ? '8 4' : '4 6' }));
            const t = svgEl('text', { x: 10, y: y - 4, fill: 'rgba(12,74,110,0.78)', stroke: 'rgba(220,242,251,0.9)', 'stroke-width': 3, 'paint-order': 'stroke', 'font-size': 9.5, 'font-weight': 700 });
            t.textContent = lbl; svg.appendChild(t);
        });
        [120, 240, 360, 480, 600, 720, 840].forEach((x) => {
            svg.appendChild(svgEl('line', { y1: 0, y2: 500, x1: x, x2: x, stroke: x === 480 ? 'rgba(14,116,144,0.34)' : 'rgba(14,116,144,0.12)', 'stroke-dasharray': x === 480 ? '8 4' : '3 6' }));
        });
        const pm = svgEl('text', { x: 486, y: 16, fill: 'rgba(12,74,110,0.82)', stroke: 'rgba(220,242,251,0.9)', 'stroke-width': 3, 'paint-order': 'stroke', 'font-size': 9.5, 'font-weight': 700 }); pm.textContent = '0° Prime Meridian'; svg.appendChild(pm);

        // Ocean Labels
        MAP_OCEANS.forEach(([x, y, txt]) => {
            const t = svgEl('text', { x, y, 'text-anchor': 'middle', fill: 'rgba(3,105,161,0.48)', 'font-size': 11, 'font-weight': 800, 'letter-spacing': '0.14em' });
            t.textContent = txt; svg.appendChild(t);
        });

        // Detailed Continents
        CONTINENTS.forEach((continent) => {
            const region = svgEl('g', { class: 'pc-academy-map-region', role: 'button', tabindex: '0', 'aria-label': continent.name + ' map region', 'data-continent': continent.id });
            region.appendChild(svgEl('path', { d: continent.path }));
            if (opts.showLabels) {
                const lbl = svgEl('text', { x: continent.labelPos[0], y: continent.labelPos[1], 'text-anchor': 'middle', fill: '#0f172a', stroke: '#f8fafc', 'stroke-width': 3, 'paint-order': 'stroke', 'font-size': 11, 'font-weight': 800, 'pointer-events': 'none' });
                lbl.textContent = continent.name; region.appendChild(lbl);
            }
            const pick = () => opts.onSelect(continent, region, svg);
            region.addEventListener('click', pick);
            region.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
            svg.appendChild(region);
        });

        // Compass Rose
        const cr = svgEl('g', { transform: 'translate(908, 56)' });
        cr.appendChild(svgEl('circle', { cx: 0, cy: 0, r: 22, fill: 'rgba(255,255,255,0.75)', stroke: '#0e7490', 'stroke-width': 1.5 }));
        cr.appendChild(svgEl('polygon', { points: '0,-16 4,0 -4,0', fill: '#0e7490' }));
        cr.appendChild(svgEl('polygon', { points: '0,16 4,0 -4,0', fill: '#94a3b8' }));
        const nt = svgEl('text', { x: 0, y: -25, 'text-anchor': 'middle', fill: '#0c4a6e', 'font-size': 10, 'font-weight': 900 }); nt.textContent = 'N'; cr.appendChild(nt);
        svg.appendChild(cr);

        return svg;
    };

    const renderFieldGuideInline = (host, presetCat, compactMode) => {
        let selCat = presetCat || 'All', query = '';
        const wrap = make('div', 'pc-academy-guide');
        const bar = make('div', 'pc-academy-guide-bar');
        const search = document.createElement('input');
        search.className = 'pc-in pc-academy-guide-search'; search.setAttribute('aria-label', 'Search study cards');
        search.placeholder = 'Search ' + FIELD_GUIDE.length + ' cyber, net, math, science & history cards…';
        bar.appendChild(search);
        const pills = make('div', 'pc-academy-guide-pills');
        const list = make('div', 'pc-academy-guide-grid');
        wrap.append(bar, pills, list);
        const paint = () => {
            const q = query.trim().toLowerCase();
            const items = FIELD_GUIDE.filter((g) => {
                if (selCat === 'To Review') return !state.mastered.includes(g.id);
                if (selCat !== 'All' && g.cat !== selCat) return false;
                return !q || (g.title + ' ' + g.summary + ' ' + g.cat).toLowerCase().includes(q);
            });
            pills.querySelectorAll('button').forEach((b) => { const on = b.dataset.cat === selCat; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
            list.replaceChildren();
            if (!items.length) { list.appendChild(make('p', 'pc-academy-small', 'No matching study cards.')); return; }
            (compactMode ? items.slice(0, 6) : items).forEach((item) => {
                const isDone = state.mastered.includes(item.id);
                const card = make('article', 'pc-academy-gcard' + (isDone ? ' is-done' : ''));
                const top = make('div', 'pc-academy-gcard-top');
                top.append(make('strong', '', item.title), make('span', 'pc-academy-gtag', item.cat));
                const foot = make('div', 'pc-academy-gcard-foot');
                const mark = button(isDone ? '✓ Mastered' : 'Mark studied', () => {
                    if (!state.mastered.includes(item.id)) {
                        state.mastered.push(item.id);
                        if (state.mastered.length % 4 === 0) state.points += 5;
                        sync(); paint();
                    }
                }, 'pc-academy-gbtn');
                mark.disabled = isDone; foot.appendChild(mark);
                card.append(top, make('p', '', item.summary), foot);
                list.appendChild(card);
            });
        };
        GUIDE_CATS.concat(['To Review']).forEach((c) => { const b = button(c, () => { selCat = c; paint(); }, 'pc-academy-tab'); b.dataset.cat = c; pills.appendChild(b); });
        search.addEventListener('input', () => { query = search.value; paint(); });
        paint(); host.appendChild(wrap);
    };

    const renderCoreLessons = (host, trackId) => {
        const list = CORE_LESSONS[trackId] || [];
        if (!list.length) return;
        const tr = getTrack(trackId);
        const sec = make('div', 'pc-academy-lessons'); sec.style.setProperty('--track-color', tr.color);
        const doneCount = list.filter((l) => state.mastered.includes(l.id)).length;
        const hd = make('div', 'pc-academy-lessons-head');
        hd.append(make('span', '', '📘 DETAILED LESSONS & WORKED EXAMPLES (' + doneCount + '/' + list.length + ')'));
        const grid = make('div', 'pc-academy-lesson-grid');
        list.forEach((l) => {
            const done = state.mastered.includes(l.id);
            const card = make('article', 'pc-academy-lesson' + (done ? ' is-done' : ''));
            card.append(make('strong', '', l.title), make('p', '', l.concept), make('div', 'pc-academy-lesson-ex', l.example), make('div', 'pc-academy-lesson-tip', '💡 ' + l.tip));
            const foot = make('div', 'pc-academy-gcard-foot');
            const b = button(done ? '✓ Learned' : 'Mark learned (+XP)', () => {
                if (!state.mastered.includes(l.id)) {
                    state.mastered.push(l.id);
                    if (state.mastered.filter((x) => x.startsWith('l')).length % 2 === 0) state.points += 5;
                    sync();
                    sec.replaceWith((() => { const h = document.createElement('div'); renderCoreLessons(h, trackId); return h.firstElementChild; })());
                }
            }, 'pc-academy-gbtn');
            b.disabled = done; foot.appendChild(b); card.appendChild(foot); grid.appendChild(card);
        });
        sec.append(hd, grid);
        if (trackId === 'science') {
            const tblWrap = make('div', 'pc-academy-table-wrap');
            tblWrap.appendChild(make('div', 'pc-academy-lessons-head', '🪐 SOLAR SYSTEM REFERENCE DATA'));
            const tbl = make('table', 'pc-academy-table');
            tbl.innerHTML = '<thead><tr><th>Planet</th><th>Type</th><th>Distance</th><th>Year</th><th>Moons</th><th>Key Trait</th></tr></thead>';
            const tb = document.createElement('tbody');
            SOLAR_PLANETS.forEach((r) => {
                const trEl = document.createElement('tr');
                r.forEach((cell) => trEl.appendChild(make('td', '', cell)));
                tb.appendChild(trEl);
            });
            tbl.appendChild(tb); tblWrap.appendChild(tbl); sec.appendChild(tblWrap);
        }
        if (trackId === 'reading') {
            const tblWrap = make('div', 'pc-academy-table-wrap');
            tblWrap.appendChild(make('div', 'pc-academy-lessons-head', '🧬 GREEK & LATIN STEM ROOTS CHEAT SHEET'));
            const tbl = make('table', 'pc-academy-table');
            tbl.innerHTML = '<thead><tr><th>Root / Prefix</th><th>Meaning</th><th>Examples</th></tr></thead>';
            const tb = document.createElement('tbody');
            ROOT_WORDS.forEach((r) => {
                const trEl = document.createElement('tr');
                r.forEach((cell) => trEl.appendChild(make('td', '', cell)));
                tb.appendChild(trEl);
            });
            tbl.appendChild(tb); tblWrap.appendChild(tbl); sec.appendChild(tblWrap);
        }
        if (trackId === 'math') {
            const fracBox = make('div', 'pc-academy-frac-box');
            fracBox.appendChild(make('div', 'pc-academy-lessons-head', '📊 VISUAL FRACTION ↔ PERCENT BAR'));
            const svg = svgEl('svg', { viewBox: '0 0 600 92', class: 'pc-academy-frac-svg', role: 'img', 'aria-label': 'Visual bars comparing 1/2, 1/4, 3/4, and 1/5' });
            [['1/2 = 0.50 = 50%', 0.5, '#2563eb', 4], ['3/4 = 0.75 = 75%', 0.75, '#0891b2', 26], ['1/5 = 0.20 = 20%', 0.2, '#7c3aed', 48], ['1/8 = 0.125 = 12.5%', 0.125, '#059669', 70]].forEach(([lbl, f, col, y]) => {
                svg.appendChild(svgEl('rect', { x: 0, y, width: 420, height: 16, rx: 5, fill: '#e2e8f0' }));
                svg.appendChild(svgEl('rect', { x: 0, y, width: Math.round(420 * f), height: 16, rx: 5, fill: col }));
                const t = svgEl('text', { x: 432, y: y + 12, fill: '#0f172a', 'font-size': 11, 'font-weight': 700 }); t.textContent = lbl; svg.appendChild(t);
            });
            fracBox.appendChild(svg); sec.appendChild(fracBox);
        }
        host.appendChild(sec);
    };

    // Interactive 8-bit Binary / Hex / ASCII Converter Lab!
    const startBinaryLab = () => {
        const track = getTrack('math');
        const bits = [0, 1, 0, 0, 0, 0, 0, 1]; // 'A' = 65!
        const weights = [128, 64, 32, 16, 8, 4, 2, 1];
        let awarded = false;
        const stage = make('section', 'pc-academy-activity');
        stage.append(make('span', 'pc-academy-eyebrow', 'INTERACTIVE BIT LAB · 1 BYTE = 8 BITS'), make('h2', 'pc-academy-question', 'Toggle bits to build Decimal, Hex & ASCII values!'));
        const row = make('div', 'pc-academy-bit-row');
        const out = make('div', 'pc-academy-bit-out'); out.setAttribute('aria-live', 'polite');
        const fb = make('div', 'pc-academy-feedback'); fb.setAttribute('aria-live', 'polite');
        const render = () => {
            const dec = bits.reduce((sum, b, i) => sum + b * weights[i], 0);
            const hex = '0x' + dec.toString(16).toUpperCase().padStart(2, '0');
            const ch = dec >= 32 && dec <= 126 ? String.fromCharCode(dec) : '(control char)';
            row.replaceChildren();
            bits.forEach((b, i) => {
                const cell = make('div', 'pc-academy-bit-cell');
                const btn = button(String(b), () => {
                    bits[i] = bits[i] ? 0 : 1;
                    if (!awarded && dec !== 65) { awarded = true; addReward('math'); }
                    render();
                }, 'pc-academy-bit-btn' + (b ? ' on' : ''));
                btn.setAttribute('aria-label', 'Toggle bit ' + weights[i]);
                cell.append(make('small', '', String(weights[i])), btn);
                row.appendChild(cell);
            });
            out.textContent = 'Binary: ' + bits.join('') + ' · Decimal: ' + dec + ' · Hex: ' + hex + ' · ASCII: ' + ch;
            showFeedback(fb, true, 'Formula: add every weight where the bit is 1! Try building 255 (all 1s = 0xFF) or 42 (0x2A = "*").');
        };
        stage.append(row, out, fb); renderCoreLessons(stage, 'math');
        content.replaceChildren(); backBar(track); content.appendChild(stage); render();
    };

    // Interactive SIFT Fact-Check Studio
    const startSiftLab = () => {
        const track = getTrack('reading');
        let idx = 0, locked = false;
        const stage = make('section', 'pc-academy-activity');
        const render = () => {
            locked = false;
            const c = SIFT_CASES[idx % SIFT_CASES.length];
            stage.replaceChildren(
                make('span', 'pc-academy-eyebrow', 'SIFT MEDIA LITERACY LAB · CASE ' + (idx + 1) + '/' + SIFT_CASES.length),
                make('h2', 'pc-academy-question', 'Trust it or Stop & Verify?')
            );
            const mail = make('div', 'pc-academy-mail');
            mail.append(make('strong', 'pc-academy-mail-subj', c.headline), make('p', '', 'Source: ' + c.source));
            const fb = make('div', 'pc-academy-feedback'); fb.setAttribute('aria-live', 'polite');
            const nxt = button('Next claim →', () => { idx++; render(); }, 'pc-academy-btn pc-academy-next'); nxt.hidden = true;
            const btns = make('div', 'pc-academy-reading-options');
            const pick = (v) => {
                if (locked) return; locked = true;
                const ok = v === c.verdict;
                if (ok) addReward('reading'); else markReview('reading');
                showFeedback(fb, ok, (ok ? 'Sharp thinking! ' : 'Double-check! ') + c.why);
                btns.querySelectorAll('button').forEach((b) => { b.disabled = true; });
                nxt.hidden = false;
            };
            btns.append(button('✓ Looks Credible', () => pick('credible'), 'pc-academy-btn'), button('✋ Stop & Verify First', () => pick('verify'), 'pc-academy-btn'));
            stage.append(mail, btns, fb, nxt);
            content.replaceChildren(); backBar(track); content.appendChild(stage);
        };
        render();
    };

    // 12-Milestone Era Explorer for History Time Machine
    const startEraExplorer = () => {
        const track = getTrack('history');
        const stage = make('section', 'pc-academy-activity');
        stage.append(make('span', 'pc-academy-eyebrow', 'ILLUSTRATED ERA EXPLORER · 12 MILESTONES'), make('h2', 'pc-academy-question', 'From Clay Tablets to Passkeys'));
        const list = make('div', 'pc-academy-era-list');
        ERA_EXPLORER.forEach((ev) => {
            const card = make('article', 'pc-academy-era-card');
            card.append(make('span', 'pc-academy-gtag', ev.era + ' · ' + ev.date), make('strong', '', ev.title), make('p', '', ev.detail));
            list.appendChild(card);
        });
        stage.append(list); renderCoreLessons(stage, 'history');
        content.replaceChildren(); backBar(track); content.appendChild(stage);
    };

    // Password Strength & MFA Explorer
    const startPasswordLab = () => {
        const track = getTrack('passwords');
        let awarded = false;
        const stage = make('section', 'pc-academy-activity pc-academy-pw-lab');
        stage.append(
            make('span', 'pc-academy-eyebrow', 'INTERACTIVE SANDBOX · 100% LOCAL & PRIVATE'),
            make('h2', 'pc-academy-question', '🔑 Password Strength & MFA Explorer'),
            make('p', 'pc-academy-reading-intro', 'Never type a real password! Test pretend passwords or generate a random passphrase to see how length, character pools, and MFA protect accounts.')
        );
        const input = document.createElement('input');
        input.className = 'pc-in pc-academy-pw-input'; input.type = 'text';
        input.placeholder = 'Try typing e.g. dog123 or moss-planet-lantern-otter-42!';
        input.setAttribute('aria-label', 'Test password phrase');
        const meter = make('div', 'pc-academy-pw-meter'); const fill = document.createElement('i'); meter.appendChild(fill);
        const readout = make('div', 'pc-academy-pw-stats'); readout.setAttribute('aria-live', 'polite');
        const checks = make('ul', 'pc-academy-pw-checks');
        const mfaBox = make('div', 'pc-academy-mfa-row');
        const mfaSelect = document.createElement('select'); mfaSelect.className = 'pc-in'; mfaSelect.setAttribute('aria-label', 'Choose sign-in factor');
        [['none', 'Password only (vulnerable to leaks)'], ['sms', 'Password + SMS 2FA (better, SIM-swap risk)'], ['totp', 'Password + Authenticator TOTP (strong!)'], ['passkey', 'Passkey / Hardware FIDO2 (phishing-resistant!)']].forEach(([v, lbl]) => {
            const o = document.createElement('option'); o.value = v; o.textContent = lbl; mfaSelect.appendChild(o);
        });
        mfaSelect.value = 'totp';
        mfaBox.append(make('strong', '', '2FA / Sign-in layer: '), mfaSelect);
        const fb = make('div', 'pc-academy-feedback'); fb.setAttribute('aria-live', 'polite');
        const evaluate = () => {
            const val = input.value; let pool = 0;
            if (/[a-z]/.test(val)) pool += 26; if (/[A-Z]/.test(val)) pool += 26; if (/\d/.test(val)) pool += 10; if (/[^a-zA-Z0-9]/.test(val)) pool += 32;
            const bits = val.length && pool ? Math.round(val.length * Math.log2(pool)) : 0;
            const common = /^(123|password|qwerty|abc|letmein|admin|dog|cat)/i.test(val);
            const effBits = common ? Math.min(bits, 22) : bits;
            fill.style.width = Math.min(100, Math.round((effBits / 90) * 100)) + '%';
            fill.style.background = effBits >= 72 ? '#10b981' : effBits >= 48 ? '#f59e0b' : '#ef4444';
            const secs = Math.pow(2, Math.min(effBits, 100)) / 1e10;
            const crack = !val ? '—' : secs < 1 ? 'Instant!' : secs < 60 ? Math.round(secs) + ' sec' : secs < 3600 ? Math.round(secs / 60) + ' min' : secs < 86400 ? Math.round(secs / 3600) + ' hrs' : secs < 31536000 ? Math.round(secs / 86400) + ' days' : secs < 3.15e10 ? Math.round(secs / 31536000) + ' yrs' : 'Centuries+';
            readout.textContent = 'Length: ' + val.length + ' · Pool: ' + pool + ' chars · Entropy: ~' + effBits + ' bits · Offline crack estimate: ' + crack;
            checks.replaceChildren(
                make('li', val.length >= 14 ? 'ok' : '', (val.length >= 14 ? '✓ ' : '○ ') + '14+ characters (length multiplies crack time!)'),
                make('li', pool >= 52 ? 'ok' : '', (pool >= 52 ? '✓ ' : '○ ') + 'Mixed character types (upper/lower/digits/symbols)'),
                make('li', !common && val.length > 0 ? 'ok' : '', (!common && val.length > 0 ? '✓ ' : '○ ') + 'Avoids common starter words like “password” or “123”'),
                make('li', mfaSelect.value === 'passkey' || mfaSelect.value === 'totp' ? 'ok' : '', (mfaSelect.value === 'passkey' || mfaSelect.value === 'totp' ? '✓ ' : '○ ') + 'Strong phishing-resistant MFA enabled')
            );
            if (effBits >= 68 && (mfaSelect.value === 'totp' || mfaSelect.value === 'passkey')) {
                if (!awarded) { awarded = true; addReward('passwords'); }
                showFeedback(fb, true, 'Awesome defense! High-entropy passphrase + strong MFA blocks both brute-force AND stolen-password replay.');
            } else if (val.length > 0) showFeedback(fb, false, 'Tip: Aim for 14+ characters (4+ random words) and pick TOTP or Passkey MFA above.');
        };
        const genBtn = button('🎲 Generate Random Passphrase', () => {
            input.value = shuffle(DICE_WORDS).slice(0, 4).join('-') + '-' + (10 + Math.floor(Math.random() * 89)) + '!';
            evaluate();
        }, 'pc-academy-btn');
        input.addEventListener('input', evaluate); mfaSelect.addEventListener('change', evaluate);
        stage.append(input, meter, readout, mfaBox, checks, genBtn, fb); evaluate();
        content.replaceChildren(); backBar(track); content.appendChild(stage);
    };

    const startScenarioLab = (trackId) => {
        const track = getTrack(trackId || 'privacy');
        let idx = 0, locked = false;
        const stage = make('section', 'pc-academy-activity');
        const render = () => {
            locked = false;
            const sc = SCENARIOS[idx % SCENARIOS.length];
            stage.replaceChildren(make('span', 'pc-academy-eyebrow', 'REAL-WORLD DECISION MISSION · ' + (idx + 1) + '/' + SCENARIOS.length), make('h2', 'pc-academy-question', sc.title), make('p', 'pc-academy-story-text', sc.prompt));
            const ch = make('div', 'pc-academy-choices'); const fb = make('div', 'pc-academy-feedback'); fb.setAttribute('aria-live', 'polite');
            const next = button(idx + 1 < SCENARIOS.length ? 'Next scenario →' : 'Play again →', () => { idx = (idx + 1) % SCENARIOS.length; render(); }, 'pc-academy-btn pc-academy-next'); next.hidden = true;
            shuffle(sc.options).forEach((opt) => {
                ch.appendChild(button(opt.text, () => {
                    if (locked) return; locked = true;
                    if (opt.ok) addReward(sc.track); else markReview(sc.track);
                    showFeedback(fb, opt.ok, (opt.ok ? 'Smart call! ' : 'Risky choice! ') + opt.why);
                    ch.querySelectorAll('button').forEach((b) => { b.disabled = true; });
                    next.hidden = false;
                }, 'pc-academy-choice'));
            });
            stage.append(ch, fb, next); content.replaceChildren(); backBar(track); content.appendChild(stage);
        };
        render();
    };

    const runMiniQuiz = (trackId, bankKey, heading) => {
        const track = getTrack(trackId), bank = EXTRA_QUIZ_BANKS[bankKey] || [];
        let qi = 0, locked = false;
        const stage = make('section', 'pc-academy-activity');
        const render = () => {
            locked = false;
            const orig = bank[qi % bank.length], ans = shuffle(orig.a), correctIdx = ans.indexOf(orig.a[orig.correct]);
            stage.replaceChildren(make('span', 'pc-academy-eyebrow', heading + ' · ' + ((qi % bank.length) + 1) + '/' + bank.length), make('h2', 'pc-academy-question', orig.q));
            const ch = make('div', 'pc-academy-choices'); const fb = make('div', 'pc-academy-feedback'); fb.setAttribute('aria-live', 'polite');
            const nxt = button('Next question →', () => { qi++; render(); }, 'pc-academy-btn pc-academy-next'); nxt.hidden = true;
            ans.forEach((opt, i) => {
                ch.appendChild(button(opt, () => {
                    if (locked) return; locked = true;
                    const ok = i === correctIdx;
                    if (ok) addReward(trackId); else markReview(trackId);
                    showFeedback(fb, ok, (ok ? 'That’s right! ' : 'Good try! ') + orig.why);
                    ch.querySelectorAll('button').forEach((x) => { x.disabled = true; }); nxt.hidden = false;
                }, 'pc-academy-choice'));
            });
            stage.append(ch, fb, nxt); content.replaceChildren(); backBar(track); content.appendChild(stage);
        };
        render();
    };

    // Illustrated SVG Ohm's Law Circuit Lab!
    const startCircuitLab = () => {
        const track = getTrack('science');
        let volts = 9, ohms = 3, earned = false;
        const stage = make('section', 'pc-academy-activity');
        stage.append(make('span', 'pc-academy-eyebrow', 'OHM’S LAW INTERACTIVE CIRCUIT LAB'), make('h2', 'pc-academy-question', 'Experiment with Voltage, Resistance & Current (I = V ÷ R)'), make('p', 'pc-academy-reading-intro', 'Adjust battery voltage and resistor ohms to light the LED safely without burning it out!'));
        const diagram = svgEl('svg', { viewBox: '0 0 560 150', class: 'pc-academy-circuit-svg', role: 'img', 'aria-label': 'Interactive circuit schematic with battery, resistor, and LED' });
        diagram.append(
            svgEl('rect', { x: 6, y: 6, width: 548, height: 138, rx: 12, fill: '#0f172a' }),
            svgEl('path', { d: 'M80 110 L80 38 L220 38 M320 38 L465 38 L465 110 L80 110', stroke: '#38bdf8', 'stroke-width': 4, fill: 'none' }),
            svgEl('rect', { x: 220, y: 24, width: 100, height: 28, rx: 6, fill: '#1e293b', stroke: '#f59e0b', 'stroke-width': 2.5 }),
            svgEl('rect', { x: 54, y: 60, width: 52, height: 34, rx: 5, fill: '#1e293b', stroke: '#10b981', 'stroke-width': 2.5 })
        );
        const batTxt = svgEl('text', { x: 80, y: 81, 'text-anchor': 'middle', fill: '#a7f3d0', 'font-size': 12, 'font-weight': 800 });
        const resTxt = svgEl('text', { x: 270, y: 42, 'text-anchor': 'middle', fill: '#fde68a', 'font-size': 12, 'font-weight': 800 });
        const ledGlow = svgEl('circle', { cx: 465, cy: 76, r: 28, fill: '#fef08a', opacity: 0.35 });
        const ledBulb = svgEl('circle', { cx: 465, cy: 76, r: 16, fill: '#fef08a', stroke: '#fff', 'stroke-width': 2 });
        const ledTxt = svgEl('text', { x: 280, y: 130, 'text-anchor': 'middle', fill: '#e0f2fe', 'font-size': 12, 'font-weight': 700 });
        diagram.append(batTxt, resTxt, ledGlow, ledBulb, ledTxt);

        const box = make('div', 'pc-academy-circuit');
        const vLbl = make('label', '', 'Voltage: 9 V'), rLbl = make('label', '', 'Resistance: 3 Ω');
        const vIn = document.createElement('input'); vIn.type = 'range'; vIn.min = 1; vIn.max = 12; vIn.value = 9;
        const rIn = document.createElement('input'); rIn.type = 'range'; rIn.min = 1; rIn.max = 12; rIn.value = 3;
        vLbl.appendChild(document.createElement('br')); vLbl.appendChild(vIn);
        rLbl.appendChild(document.createElement('br')); rLbl.appendChild(rIn);
        const bulb = make('div', 'pc-academy-bulb', '');
        box.append(vLbl, rLbl, bulb);
        const fb = make('div', 'pc-academy-feedback'); fb.setAttribute('aria-live', 'polite');
        const upd = () => {
            volts = Number(vIn.value); ohms = Number(rIn.value);
            const amps = volts / ohms, watts = volts * amps;
            vLbl.firstChild.textContent = 'Voltage: ' + volts + ' V';
            rLbl.firstChild.textContent = 'Resistance: ' + ohms + ' Ω';
            batTxt.textContent = volts + ' V'; resTxt.textContent = ohms + ' Ω';
            ledGlow.setAttribute('opacity', String(Math.min(0.95, amps / 3.5)));
            ledBulb.setAttribute('fill', amps > 4 ? '#fb7185' : amps >= 1.2 ? '#fef08a' : '#94a3b8');
            ledTxt.textContent = 'Current I = ' + volts + 'V ÷ ' + ohms + 'Ω = ' + amps.toFixed(2) + ' A  ·  Power P = ' + watts.toFixed(1) + ' W';
            bulb.textContent = (amps > 4 ? '⚠️ HOT!' : amps >= 1 ? '💡 BRIGHT' : '🕯️ DIM') + ' · ' + amps.toFixed(2) + ' A';
            if (amps >= 1.5 && amps <= 3.5) { if (!earned) { earned = true; addReward('science'); } showFeedback(fb, true, 'Sweet spot! ' + volts + 'V ÷ ' + ohms + 'Ω = ' + amps.toFixed(2) + 'A lights the LED brightly and safely.'); }
            else if (amps > 4) showFeedback(fb, false, 'Too much current (' + amps.toFixed(2) + 'A)! Raise resistance or lower voltage.');
            else showFeedback(fb, false, 'Low current (' + amps.toFixed(2) + 'A). Try increasing voltage or lowering resistance.');
        };
        vIn.oninput = upd; rIn.oninput = upd; upd();
        stage.append(diagram, box, fb); renderCoreLessons(stage, 'science');
        content.replaceChildren(); backBar(track); content.appendChild(stage);
    };

    const showHome = (tab) => {
        clearMemoryTimer(); if (tab) homeTab = tab; active = null; round = 0; content.replaceChildren();
        const welcome = make('div', 'pc-academy-welcome');
        const tabs = make('div', 'pc-academy-tabs'); tabs.setAttribute('role', 'tablist'); tabs.setAttribute('aria-label', 'Academy navigation');
        [['all', '🏠 Dashboard'], ['core', '🎓 Core (8)'], ['cyber', '🛡️ Cyber (6)'], ['labs', '⚡ Labs & Missions'], ['guide', '📘 Guide (' + FIELD_GUIDE.length + ')'], ['progress', '🏅 Progress & Badges']].forEach(([id, lbl]) => {
            const tb = button(lbl, () => showHome(id), 'pc-academy-tab' + (homeTab === id ? ' on' : ''));
            tb.setAttribute('role', 'tab'); tb.setAttribute('aria-selected', String(homeTab === id)); tabs.appendChild(tb);
        });
        welcome.appendChild(tabs);

        if (homeTab === 'guide') {
            welcome.append(make('span', 'pc-academy-eyebrow', 'SEARCHABLE MICRO-LESSONS & SPACED REVIEW'), make('h2', '', 'Cyber & STEM Field Guide'));
            renderFieldGuideInline(welcome, 'All', false); content.appendChild(welcome); sync(); return;
        }
        if (homeTab === 'labs') {
            welcome.append(make('span', 'pc-academy-eyebrow', 'HANDS-ON SIMULATIONS & INTERACTIVE MISSIONS'), make('h2', '', 'Learn by Doing'));
            const labGrid = make('div', 'pc-academy-lab-grid');
            [
                ['🌍', 'World Atlas Explorer', 'Click any continent on the detailed map for full dossiers.', startAtlasExplore, '#0891b2'],
                ['🔢', '8-Bit Binary & Hex Lab', 'Flip bits live to inspect decimal, hex & ASCII values.', startBinaryLab, '#2563eb'],
                ['🎣', 'Phish & Scam Inbox Lab', 'Inspect SPF/DKIM headers across 8 realistic cases.', startPhishDrill, '#f43f5e'],
                ['🔑', 'Password & MFA Lab', 'Measure real entropy, crack times & test Passkeys live.', startPasswordLab, '#10b981'],
                ['💧', 'Animated Water Cycle Lab', 'Illustrated diagram modeling heat, clouds & rainfall.', startWaterCycleLab, '#0284c7'],
                ['⚡', 'SVG Ohm’s Law Circuit Lab', 'Tune voltage & resistance on a live schematic.', startCircuitLab, '#f59e0b'],
                ['📰', 'SIFT Fact-Check Studio', 'Evaluate headlines, screenshots & sources like a pro.', startSiftLab, '#7c3aed'],
                ['🧠', 'Digital Safety Scenarios', 'Practice 5 real-world social engineering decisions.', () => startScenarioLab('privacy'), '#a855f7'],
                ['⌛', '12-Era History Explorer', 'Trace computing from Giza clay tablets to Passkeys.', startEraExplorer, '#d97706']
            ].forEach(([icon, title, desc, fn, col]) => {
                const c = make('article', 'pc-academy-lab-card'); c.style.setProperty('--track-color', col);
                c.append(make('span', 'pc-academy-card-icon', icon), make('h3', '', title), make('p', '', desc), button('Launch Lab →', fn, 'pc-academy-btn pc-academy-btn-small'));
                labGrid.appendChild(c);
            });
            welcome.appendChild(labGrid); content.appendChild(welcome); sync(); return;
        }
        if (homeTab === 'progress') {
            const iggy = readIggyStats();
            welcome.append(make('span', 'pc-academy-eyebrow', 'MASTERY TRACKER · BADGES · IGGY ACADEMY SYNC'), make('h2', '', 'Your Learning Journey'));
            const bGrid = make('div', 'pc-academy-badge-grid');
            BADGES.forEach((b) => {
                const got = b.check(state);
                const el = make('div', 'pc-academy-badge' + (got ? ' is-earned' : ''));
                el.append(make('span', 'pc-academy-badge-icon', b.icon), make('strong', '', b.title), make('small', '', b.desc));
                bGrid.appendChild(el);
            });
            welcome.append(make('div', 'pc-academy-sec-head', '🏅 Achievement Badges'), bGrid);
            const mGrid = make('div', 'pc-academy-mastery-grid');
            TRACKS.concat(CYBER_TRACKS).forEach((t) => {
                const st = getMasteryStatus(state, t.id);
                const row = make('div', 'pc-academy-mastery-row');
                row.append(make('span', '', t.icon + ' ' + t.title), make('span', 'pc-academy-mchip is-' + st.key, st.label));
                row.appendChild(button(st.key === 'review' ? 'Review →' : 'Open →', () => startTrack(t.id), 'pc-academy-gbtn'));
                mGrid.appendChild(row);
            });
            welcome.append(make('div', 'pc-academy-sec-head', '📊 Module Mastery Status'), mGrid);
            const syncBox = make('div', 'pc-academy-sync-card');
            syncBox.append(make('strong', '', '🧭 Connected with Legend of Iggy'), make('p', '', 'Academy progress unlocks wearable gear for Iggy! Currently found: ' + iggy.relics.length + '/3 Cyber Relics · ' + iggy.crystals + ' Moon Crystals.'), make('small', '', 'Unlocks: Scarf (1 win) · Cyber Visor (3 cards) · Sentinel Cape (2 Cyber tracks) · Apex Crown (50 XP).'));
            welcome.appendChild(syncBox); content.appendChild(welcome); sync(); return;
        }
        if (homeTab === 'all') {
            const rank = getRank(state.points), recTrack = getTrack(state.lastTrack || 'geography');
            const hero = make('div', 'pc-academy-hero');
            const heroCopy = make('div', 'pc-academy-hero-copy');
            const reviewList = ALL_TRACK_IDS.filter((id) => (state.reviewTracks && state.reviewTracks[id]) > 0);
            heroCopy.append(
                make('span', 'pc-academy-eyebrow', rank.title.toUpperCase() + ' · ' + state.points + ' XP'),
                make('strong', '', reviewList.length ? 'Time to reinforce ' + getTrack(reviewList[0]).title + '!' : 'Ready for your next discovery?'),
                make('p', '', 'Explore the upgraded World Atlas, flip bits in the Binary Lab, or jump into ' + recTrack.title + '.')
            );
            const heroActions = make('div', 'pc-academy-hero-actions');
            heroActions.append(button('▶ Continue ' + recTrack.title, () => startTrack(recTrack.id), 'pc-academy-btn pc-academy-btn-small'), button('🌍 Explore Atlas', startAtlasExplore, 'pc-academy-tab'));
            hero.append(heroCopy, heroActions); welcome.appendChild(hero);
        }
        if (homeTab === 'all' || homeTab === 'core') {
            const coreHead = make('div', 'pc-academy-sec-head');
            coreHead.append(make('span', 'pc-academy-eyebrow', 'CORE TRAILS · 8 TRACKS · 37 DETAILED LESSONS · INTERACTIVE SVG LABS'));
            welcome.appendChild(coreHead);
            const cards = make('div', 'pc-academy-grid');
            TRACKS.forEach((track) => {
                const st = getMasteryStatus(state, track.id);
                const card = make('article', 'pc-academy-card'); card.style.setProperty('--track-color', track.color);
                const top = make('div', 'pc-academy-card-top');
                top.append(make('span', 'pc-academy-card-icon', track.icon), make('h3', '', track.title), make('span', 'pc-academy-card-badge', st.key === 'none' ? (track.badge || '') : st.label));
                const tags = make('div', 'pc-academy-tags'); (track.tags || []).forEach((tg) => tags.appendChild(make('span', 'pc-academy-tag', tg)));
                const prog = make('div', 'pc-academy-card-prog'); const pf = document.createElement('i'); pf.style.width = Math.min(100, (state.tracks[track.id] || 0) * 20) + '%'; prog.appendChild(pf);
                const footer = make('div', 'pc-academy-card-foot');
                footer.append(make('span', '', (state.tracks[track.id] || 0) + ' / 5 ★'), button('Open →', () => startTrack(track.id), 'pc-academy-btn pc-academy-btn-small'));
                card.append(top, make('p', '', track.desc), tags, prog, footer); cards.appendChild(card);
            });
            welcome.appendChild(cards);
        }
        if (homeTab === 'all' || homeTab === 'cyber') {
            const cyHead = make('div', 'pc-academy-sec-head pc-academy-sec-cyber');
            cyHead.append(make('span', 'pc-academy-eyebrow', '🛡️ CYBER ACADEMY · 6 HANDS-ON SECURITY TRACKS'), button('Open Labs →', () => showHome('labs'), 'pc-academy-btn pc-academy-btn-small'));
            welcome.appendChild(cyHead);
            const cyGrid = make('div', 'pc-academy-cyber-grid');
            CYBER_TRACKS.forEach((track) => {
                const st = getMasteryStatus(state, track.id);
                const card = make('article', 'pc-academy-cyber-card'); card.style.setProperty('--track-color', track.color);
                const top = make('div', 'pc-academy-card-top'); top.append(make('span', 'pc-academy-card-icon', track.icon), make('h3', '', track.title));
                const prog = make('div', 'pc-academy-card-prog'); const pf = document.createElement('i'); pf.style.width = Math.min(100, (state.tracks[track.id] || 0) * 20) + '%'; prog.appendChild(pf);
                const footer = make('div', 'pc-academy-card-foot');
                footer.append(make('span', '', st.label + ' · ' + (QUIZZES[track.id] || []).length + ' Qs'), button('Train →', () => startTrack(track.id), 'pc-academy-btn pc-academy-btn-small'));
                card.append(top, make('p', '', track.desc), prog, footer); cyGrid.appendChild(card);
            });
            welcome.appendChild(cyGrid);
        }
        if (homeTab === 'all') {
            const fgHead = make('div', 'pc-academy-sec-head');
            fgHead.append(make('span', 'pc-academy-eyebrow', '📘 QUICK STUDY DECK PREVIEW (CYBER · NET · STEM)'), button('See all ' + FIELD_GUIDE.length + ' →', () => showHome('guide'), 'pc-academy-btn pc-academy-btn-small'));
            welcome.appendChild(fgHead); renderFieldGuideInline(welcome, 'Cybersecurity', true);
        }
        content.appendChild(welcome); sync();
    };

    const backBar = (track) => {
        const bar = make('div', 'pc-academy-mode-head');
        const info = make('div', 'pc-academy-mode-title');
        info.append(make('span', '', track.icon + '  ' + track.title));
        if (track.obj) info.append(make('small', 'pc-academy-mode-obj', 'Goal: ' + track.obj));
        bar.append(button('← All trails', () => showHome(), 'pc-academy-back'), info);
        content.appendChild(bar);
    };

    // Adaptive auto-scaled math (no Challenge dropdown!)
    const makeMathQuestion = (n) => {
        const wins = state.tracks.math || 0;
        const ceiling = wins < 3 ? 12 : wins < 8 ? 30 : 100;
        const ops = wins < 2 ? ['+', '-'] : ['+', '-', '×', '÷'];
        const op = ops[Math.floor(Math.random() * ops.length)];
        let a = Math.floor(Math.random() * ceiling) + 1, b = Math.floor(Math.random() * ceiling) + 1, answer;
        if (op === '-') { if (b > a) [a, b] = [b, a]; answer = a - b; }
        else if (op === '×') { a = Math.min(a, 12); b = Math.min(b, 12); answer = a * b; }
        else if (op === '÷') { b = Math.max(1, b); answer = Math.floor(Math.random() * 12) + 1; a = answer * b; }
        else answer = a + b;
        return { q: 'What is ' + a + ' ' + op + ' ' + b + '?', correctAnswer: String(answer), why: 'Nice work! ' + a + ' ' + op + ' ' + b + ' = ' + answer + '.', round: n };
    };

    const nextQuiz = () => {
        answered = false; round++;
        if (active === 'math') quizQuestion = makeMathQuestion(round);
        else if (active === 'reading') quizQuestion = WORDS[Math.floor(Math.random() * WORDS.length)];
        else {
            const list = QUIZZES[active] || [];
            const original = list[Math.floor(Math.random() * list.length)];
            const answers = shuffle(original.a);
            quizQuestion = Object.assign({}, original, { a: answers, correct: answers.indexOf(original.a[original.correct]) });
        }
        renderQuiz();
    };

    const renderQuiz = () => {
        const track = getTrack(active);
        content.replaceChildren(); backBar(track);
        const stage = make('section', 'pc-academy-activity');
        const bankSize = QUIZZES[active] ? ' · ' + QUIZZES[active].length + '-Q BANK' : '';
        stage.append(make('span', 'pc-academy-eyebrow', 'ROUND ' + round + bankSize));
        stage.append(make('h2', 'pc-academy-question', quizQuestion.q || 'Spell the word that matches this clue.'));
        const feedback = make('div', 'pc-academy-feedback'); feedback.setAttribute('aria-live', 'polite');
        if (active === 'reading') {
            stage.append(make('p', 'pc-academy-clue', quizQuestion.clue));
            stage.append(make('div', 'pc-academy-scramble', shuffle(quizQuestion.word.split('')).join(' · ')));
            const answer = document.createElement('input'); answer.className = 'pc-in pc-academy-answer';
            answer.setAttribute('aria-label', 'Type the spelling of the word'); answer.autocomplete = 'off'; answer.maxLength = 24;
            const submit = button('Check spelling', () => checkAnswer(answer.value, feedback), 'pc-academy-btn');
            answer.addEventListener('keydown', (e) => { if (e.key === 'Enter') checkAnswer(answer.value, feedback); });
            stage.append(answer, submit);
        } else if (active === 'math') {
            const answer = document.createElement('input'); answer.className = 'pc-in pc-academy-answer';
            answer.type = 'number'; answer.inputMode = 'numeric'; answer.setAttribute('aria-label', 'Your answer');
            const submit = button('Check answer', () => checkAnswer(answer.value, feedback), 'pc-academy-btn');
            answer.addEventListener('keydown', (e) => { if (e.key === 'Enter') checkAnswer(answer.value, feedback); });
            stage.append(answer, submit);
        } else {
            const choices = make('div', 'pc-academy-choices');
            quizQuestion.a.forEach((choice, index) => choices.appendChild(button(choice, () => checkChoice(index, feedback), 'pc-academy-choice')));
            stage.appendChild(choices);
        }
        const actionRow = make('div', 'pc-academy-action-row');
        actionRow.appendChild(button('Next question →', nextQuiz, 'pc-academy-btn pc-academy-next'));
        stage.append(feedback, actionRow);
        if (active === 'math') {
            const extra = make('div', 'pc-academy-reading-options');
            extra.append(
                button('📊 Fractions, PEMDAS & Binary Drill (12 Qs)', () => runMiniQuiz('math', 'fractions', 'FRACTIONS & CYBER MATH'), 'pc-academy-back'),
                button('🔢 Interactive 8-Bit Binary Lab', startBinaryLab, 'pc-academy-back')
            );
            stage.appendChild(extra); renderCoreLessons(stage, 'math');
        }
        content.appendChild(stage);
        stage.querySelector('.pc-academy-next').hidden = true;
        const first = stage.querySelector('input,button'); if (first) first.focus();
    };

    const finishAnswer = (correct, feedback) => {
        if (answered) return; answered = true;
        if (correct) addReward(active); else markReview(active);
        showFeedback(feedback, correct, (correct ? 'That’s right! ' : 'Good try! ') + (quizQuestion.why || ('The correct spelling is “' + quizQuestion.word + '”.')));
        const stage = content.querySelector('.pc-academy-activity');
        const next = stage && stage.querySelector('.pc-academy-next'); if (next) next.hidden = false;
        stage.querySelectorAll('.pc-academy-choice').forEach((b) => { b.disabled = true; });
    };
    const checkAnswer = (value, feedback) => finishAnswer(String(value).trim().toLowerCase() === String(active === 'reading' ? quizQuestion.word : quizQuestion.correctAnswer).toLowerCase(), feedback);
    const checkChoice = (index, feedback) => finishAnswer(index === quizQuestion.correct, feedback);

    const startCyberHub = (id) => {
        const track = getTrack(id), guideCat = id === 'network' ? 'Networking' : 'Cybersecurity';
        const stage = make('section', 'pc-academy-activity pc-academy-cyber-hub');
        stage.append(make('span', 'pc-academy-eyebrow', 'CYBER TRAINING MODULE · ' + (QUIZZES[id] || []).length + ' QUESTIONS'), make('h2', 'pc-academy-question', track.icon + ' ' + track.title), make('p', 'pc-academy-reading-intro', track.desc));
        const opts = make('div', 'pc-academy-reading-options');
        if (id === 'phishing') opts.appendChild(button('🚨  Launch 8-Case Phish Drill', startPhishDrill, 'pc-academy-btn'));
        if (id === 'passwords') opts.appendChild(button('🔑  Open Password & MFA Lab', startPasswordLab, 'pc-academy-btn'));
        if (id === 'privacy' || id === 'cyber_basics') opts.appendChild(button('🧠  Real-World Decision Scenarios', () => startScenarioLab(id), 'pc-academy-btn'));
        opts.append(button('📝  Start ' + (QUIZZES[id] || []).length + '-Question Quiz', () => { round = 0; nextQuiz(); }, 'pc-academy-btn'), button('📘  Open Study Cards', () => showHome('guide'), 'pc-academy-btn'));
        stage.appendChild(opts); renderFieldGuideInline(stage, guideCat, true);
        content.replaceChildren(); backBar(track); content.appendChild(stage);
    };

    const startPhishDrill = () => {
        const track = getTrack('phishing');
        let idx = 0, streak = 0, locked = false;
        const stage = make('section', 'pc-academy-activity pc-academy-phish-drill');
        const render = () => {
            locked = false;
            const item = PHISH_DRILLS[idx % PHISH_DRILLS.length];
            const spfCls = item.spf === 'PASS' ? 'ok' : (item.spf === 'FAIL' ? 'bad' : 'warn');
            const dkimCls = item.dkim === 'PASS' ? 'ok' : (item.dkim === 'FAIL' ? 'bad' : 'warn');
            stage.replaceChildren(make('span', 'pc-academy-eyebrow', 'PHISH & SCAM DRILL · CASE ' + (idx + 1) + ' OF ' + PHISH_DRILLS.length + ' · STREAK: ' + streak), make('h2', 'pc-academy-question', 'Is this message legitimate or a scam?'));
            const mail = make('div', 'pc-academy-mail'); const mHead = make('div', 'pc-academy-mail-head'); const authPills = make('span', 'pc-academy-auth-pills');
            authPills.append(make('span', 'pc-academy-spf ' + spfCls, 'SPF: ' + item.spf), make('span', 'pc-academy-spf ' + dkimCls, 'DKIM: ' + item.dkim));
            mHead.append(make('span', '', 'From: ' + item.from), authPills);
            mail.append(mHead, make('strong', 'pc-academy-mail-subj', item.subj), make('p', '', item.body));
            const fb = make('div', 'pc-academy-feedback'); fb.setAttribute('aria-live', 'polite');
            const next = button(idx + 1 < PHISH_DRILLS.length ? 'Next case →' : 'Play again →', () => { idx = (idx + 1) % PHISH_DRILLS.length; render(); }, 'pc-academy-btn pc-academy-next'); next.hidden = true;
            const btns = make('div', 'pc-academy-reading-options');
            const judge = (guessPhish) => {
                if (locked) return; locked = true;
                const ok = guessPhish === item.phish;
                if (ok) { streak++; addReward('phishing'); } else { streak = 0; markReview('phishing'); }
                showFeedback(fb, ok, (ok ? 'Spot on! ' : 'Watch out! ') + item.why);
                btns.querySelectorAll('button').forEach((b) => { b.disabled = true; }); next.hidden = false;
            };
            btns.append(button('✓ Legitimate', () => judge(false), 'pc-academy-btn'), button('🚨 Phishing / Scam', () => judge(true), 'pc-academy-btn'));
            stage.append(mail, btns, fb, next); content.replaceChildren(); backBar(track); content.appendChild(stage);
        };
        render();
    };

    const startTrack = (id) => {
        clearMemoryTimer(); active = id; state.lastTrack = id; saveState(); round = 0; content.replaceChildren();
        const track = getTrack(id); backBar(track);
        if (id === 'brain') { startMemory(4, 'pictures'); return; }
        if (id === 'creative') { startCreative(); return; }
        if (id === 'science') { startScience(); return; }
        if (id === 'typing') { startTyping(); return; }
        if (id === 'reading') { startReading(); return; }
        if (id === 'geography') { startMap(); return; }
        if (id === 'history') { startTimeline(); return; }
        if (id.startsWith('cyber_') || ['phishing', 'passwords', 'network', 'privacy', 'linux'].includes(id)) { startCyberHub(id); return; }
        nextQuiz();
    };

    // Free-explore Interactive World Atlas mode!
    const startAtlasExplore = () => {
        const track = getTrack('geography');
        const stage = make('section', 'pc-academy-activity pc-academy-map-activity');
        const infoSlot = make('div', 'pc-academy-atlas-slot');
        infoSlot.appendChild(buildContinentDossier(CONTINENTS[0]));
        const svg = buildWorldMapSvg({
            ariaLabel: 'Interactive World Atlas. Click any continent to explore its geography dossier.',
            showLabels: true,
            onSelect: (continent, region, svgNode) => {
                svgNode.querySelectorAll('.pc-academy-map-region').forEach((r) => r.classList.remove('is-selected'));
                region.classList.add('is-selected');
                infoSlot.replaceChildren(buildContinentDossier(continent));
            }
        });
        const modeBar = make('div', 'pc-academy-reading-options');
        modeBar.append(button('🎯 Play Map Mission Quiz', startMap, 'pc-academy-btn'), button('Take 16-Q Atlas Quiz →', () => { active = 'geography'; round = 0; nextQuiz(); }, 'pc-academy-back'));
        stage.append(make('span', 'pc-academy-eyebrow', 'INTERACTIVE WORLD ATLAS · 7 CONTINENTS · 5 OCEANS'), make('h2', 'pc-academy-question', 'Click any continent to inspect its dossier'), make('p', 'pc-academy-map-hint', 'Shows Equator, Tropics of Cancer & Capricorn, Prime Meridian, Compass Rose, and major islands.'), svg, infoSlot, modeBar);
        renderCoreLessons(stage, 'geography');
        content.replaceChildren(); backBar(track); content.appendChild(stage);
    };

    const startMap = () => {
        const track = getTrack('geography');
        const stage = make('section', 'pc-academy-activity pc-academy-map-activity');
        let answered = false;
        const render = () => {
            answered = false; round++;
            const target = CONTINENTS[Math.floor(Math.random() * CONTINENTS.length)];
            stage.dataset.target = target.id;
            const feedback = make('div', 'pc-academy-feedback'); feedback.setAttribute('aria-live', 'polite');
            const dossierSlot = make('div', 'pc-academy-atlas-slot');
            const next = button('Next map challenge →', render, 'pc-academy-btn pc-academy-next'); next.hidden = true;
            const svg = buildWorldMapSvg({
                ariaLabel: 'Detailed world map. Choose the continent named above.',
                showLabels: false,
                onSelect: (continent, region, svgNode) => {
                    if (answered) return; answered = true;
                    const correct = continent.id === target.id;
                    region.classList.add(correct ? 'is-correct' : 'is-incorrect');
                    if (!correct) {
                        const tgtNode = svgNode.querySelector('[data-continent="' + target.id + '"]');
                        if (tgtNode) tgtNode.classList.add('is-correct');
                    }
                    svgNode.querySelectorAll('.pc-academy-map-region').forEach((n) => n.setAttribute('aria-disabled', 'true'));
                    if (correct) addReward('geography'); else markReview('geography');
                    showFeedback(feedback, correct, correct ? 'That’s right! ' + continent.fact : 'Good try! The target was ' + target.name + '. ' + target.fact);
                    dossierSlot.replaceChildren(buildContinentDossier(target));
                    next.hidden = false;
                }
            });
            const modeRow = make('div', 'pc-academy-reading-options');
            modeRow.append(button('Take 16-Q Atlas Quiz →', () => { round = 0; nextQuiz(); }, 'pc-academy-back'), button('🌍 Free-Explore Labeled Atlas', startAtlasExplore, 'pc-academy-back'));
            stage.replaceChildren(make('span', 'pc-academy-eyebrow', 'MAP MISSION · ROUND ' + round), make('h2', 'pc-academy-question', 'Can you find ' + target.name + '?'), make('p', 'pc-academy-map-hint', 'Use oceans, Tropics, Equator, and island shapes to locate the continent.'), svg, feedback, dossierSlot, make('p', 'pc-academy-small', 'Tip: use Tab to explore each map region and Enter or Space to choose.'), next, modeRow);
            renderCoreLessons(stage, 'geography');
            content.replaceChildren(); backBar(track); content.appendChild(stage);
            const firstRegion = svg.querySelector('.pc-academy-map-region'); if (firstRegion) firstRegion.focus();
        };
        render();
    };

    const startTimeline = () => {
        const track = getTrack('history');
        const stage = make('section', 'pc-academy-activity pc-academy-timeline-activity');
        const list = make('ol', 'pc-academy-timeline');
        const feedback = make('div', 'pc-academy-feedback'); feedback.setAttribute('aria-live', 'polite');
        const eyebrow = make('span', 'pc-academy-eyebrow');
        let next, solved = false, order = [];
        const check = button('Check timeline order', () => {
            if (solved) return;
            const current = Array.from(list.children).map((row) => row.dataset.event);
            const correct = HISTORY_EVENTS.every((ev, idx) => current[idx] === ev.id);
            feedback.className = 'pc-academy-feedback ' + (correct ? 'is-correct' : 'is-try');
            if (!correct) { feedback.textContent = 'Almost! Use the dates to move the earliest event to the top and the latest to the bottom.'; return; }
            solved = true; addReward('history');
            feedback.textContent = 'Timeline complete! You put all five events in chronological order.';
            list.querySelectorAll('button').forEach((c) => { c.disabled = true; });
            check.disabled = true; next.hidden = false;
        }, 'pc-academy-btn pc-academy-timeline-check');
        const moveEvent = (id, dir) => {
            if (solved) return;
            const idx = order.findIndex((ev) => ev.id === id), dest = idx + dir;
            if (idx < 0 || dest < 0 || dest >= order.length) return;
            [order[idx], order[dest]] = [order[dest], order[idx]]; renderRows();
            const row = Array.from(list.children).find((it) => it.dataset.event === id); if (row) row.focus();
        };
        const renderRows = () => {
            list.replaceChildren();
            order.forEach((ev, idx) => {
                const row = make('li', 'pc-academy-timeline-event'); row.dataset.event = ev.id; row.dataset.year = ev.year; row.tabIndex = -1;
                const pos = make('span', 'pc-academy-timeline-position', String(idx + 1).padStart(2, '0'));
                const copy = make('span', 'pc-academy-timeline-copy'); copy.append(make('strong', '', ev.name), make('span', '', ev.date), make('small', '', ev.detail));
                const controls = make('span', 'pc-academy-timeline-controls');
                const earlier = button('↑', () => moveEvent(ev.id, -1), 'pc-academy-timeline-move'); earlier.setAttribute('aria-label', 'Move earlier: ' + ev.name); earlier.dataset.direction = 'up'; earlier.disabled = idx === 0;
                const later = button('↓', () => moveEvent(ev.id, 1), 'pc-academy-timeline-move'); later.setAttribute('aria-label', 'Move later: ' + ev.name); later.dataset.direction = 'down'; later.disabled = idx === order.length - 1;
                controls.append(earlier, later); row.append(pos, copy, controls); list.appendChild(row);
            });
        };
        const render = () => { round++; solved = false; order = shuffle(HISTORY_EVENTS); eyebrow.textContent = 'TIME MACHINE · ROUND ' + round; feedback.className = 'pc-academy-feedback'; feedback.textContent = ''; check.disabled = false; next.hidden = true; renderRows(); };
        next = button('New timeline →', render, 'pc-academy-btn pc-academy-timeline-next'); next.hidden = true;
        const extraBtns = make('div', 'pc-academy-reading-options');
        extraBtns.append(button('Take 16-Q World & Cyber History Quiz →', () => { round = 0; nextQuiz(); }, 'pc-academy-back'), button('📜 Open 12-Milestone Era Explorer', startEraExplorer, 'pc-academy-back'));
        stage.append(eyebrow, make('h2', 'pc-academy-question', 'Arrange the events from earliest to latest'), make('p', 'pc-academy-timeline-hint', 'Use the up and down buttons to put the dates in order, then check your timeline.'), list, check, feedback, next, extraBtns);
        renderCoreLessons(stage, 'history'); content.replaceChildren(); backBar(track); content.appendChild(stage); render();
    };

    const startScience = () => {
        const track = getTrack('science');
        const stage = make('section', 'pc-academy-activity pc-academy-science-hub');
        stage.append(make('span', 'pc-academy-eyebrow', 'OBSERVE · EXPERIMENT · DISCOVER'), make('h2', 'pc-academy-question', 'Choose a science activity'), make('p', 'pc-academy-reading-intro', 'Explore illustrated interactive models for the water cycle & Ohm’s Law, inspect planetary data, or take the 18-Q quiz.'));
        const choices = make('div', 'pc-academy-reading-options');
        choices.append(button('💧  Try the water-cycle lab', startWaterCycleLab, 'pc-academy-btn'), button('⚡  Ohm’s Law Circuit Lab', startCircuitLab, 'pc-academy-btn'), button('🔬  Take a science quiz (18 Qs)', () => { round = 0; nextQuiz(); }, 'pc-academy-btn'));
        stage.appendChild(choices); renderCoreLessons(stage, 'science');
        content.replaceChildren(); backBar(track); content.appendChild(stage);
    };

    const startWaterCycleLab = () => {
        const track = getTrack('science');
        let pool = 4, cloud = 0, heat = 0, evaporated = false, earned = false;
        const stage = make('section', 'pc-academy-activity pc-academy-water-lab');
        stage.append(make('span', 'pc-academy-eyebrow', 'ANIMATED WATER CYCLE LAB'), make('h2', 'pc-academy-question', 'Can you help the creek’s water travel through a cycle?'), make('p', 'pc-academy-water-intro', 'Add sunlight to drive evaporation, then cool the cloud to trigger condensation & rainfall.'));
        // Illustrated SVG Water Cycle Diagram!
        const diagram = svgEl('svg', { viewBox: '0 0 560 156', class: 'pc-academy-wc-svg', role: 'img', 'aria-label': 'Water cycle diagram showing sun, evaporation, cloud condensation, rain, and creek collection' });
        diagram.append(
            svgEl('rect', { x: 0, y: 0, width: 560, height: 156, rx: 14, fill: '#e0f2fe' }),
            svgEl('polygon', { points: '0,126 90,74 176,126', fill: '#64748b' }),
            svgEl('polygon', { points: '68,86 90,74 112,86 96,90 84,88', fill: '#f8fafc' }),
            svgEl('rect', { x: 0, y: 120, width: 560, height: 36, fill: '#0284c7' }),
            svgEl('path', { d: 'M0,126 Q40,120 80,126 T160,126 T240,126 T320,126 T400,126 T480,126 T560,126', fill: 'none', stroke: 'rgba(224,242,254,0.65)', 'stroke-width': 2 }),
            svgEl('circle', { cx: 486, cy: 42, r: 30, fill: 'rgba(250,204,21,0.22)' }),
            svgEl('circle', { cx: 486, cy: 42, r: 21, fill: '#facc15', stroke: '#eab308', 'stroke-width': 1.5 })
        );
        const vaporLbl = svgEl('text', { x: 382, y: 100, 'text-anchor': 'middle', fill: '#0369a1', 'font-size': 10.5, 'font-weight': 800 }); vaporLbl.textContent = '↑ EVAPORATION';
        const rainLbl = svgEl('text', { x: 222, y: 100, 'text-anchor': 'middle', fill: '#1e3a8a', 'font-size': 10.5, 'font-weight': 800 }); rainLbl.textContent = '↓ PRECIPITATION';
        const cloudShape = svgEl('ellipse', { cx: 222, cy: 46, rx: 82, ry: 24, fill: '#ffffff', stroke: '#94a3b8', 'stroke-width': 1.5 });
        const cloudLbl = svgEl('text', { x: 222, y: 50, 'text-anchor': 'middle', fill: '#334155', 'font-size': 10.5, 'font-weight': 800 });
        diagram.append(vaporLbl, rainLbl, cloudShape, cloudLbl);

        const scene = make('div', 'pc-academy-water-scene');
        const sun = make('div', 'pc-academy-water-sun'); sun.append(make('span', '', '☀️'), make('strong', '', 'Sunlight'));
        const heatValue = make('span', 'pc-academy-water-value'); sun.appendChild(heatValue);
        const cloudCard = make('div', 'pc-academy-water-cloud'); cloudCard.append(make('span', '', '☁️'), make('strong', '', 'Cloud'));
        const cloudValue = make('span', 'pc-academy-water-value'); cloudCard.appendChild(cloudValue);
        const poolCard = make('div', 'pc-academy-water-pool'); poolCard.append(make('strong', '', 'Creek water'));
        const drops = make('div', 'pc-academy-water-drops'); poolCard.appendChild(drops);
        scene.append(sun, cloudCard, poolCard);
        const status = make('p', 'pc-academy-water-status'); status.setAttribute('aria-live', 'polite');
        const feedback = make('div', 'pc-academy-feedback'); feedback.setAttribute('aria-live', 'polite');
        const render = () => {
            scene.dataset.heat = heat; heatValue.textContent = heat + ' / 3';
            cloudValue.textContent = cloud + ' water ' + (cloud === 1 ? 'drop' : 'drops');
            cloudShape.setAttribute('fill', cloud >= 2 ? '#cbd5e1' : '#ffffff');
            cloudLbl.textContent = 'CONDENSATION (' + cloud + ')';
            drops.replaceChildren(); for (let i = 0; i < pool; i++) drops.appendChild(make('span', '', '💧'));
            status.textContent = 'Creek: ' + pool + ' drops · Cloud: ' + cloud + ' drops';
        };
        const warm = button('Add sunlight', () => {
            heat = Math.min(3, heat + 1);
            if (heat >= 2 && pool > 0 && cloud < 3) { pool--; cloud++; evaporated = true; feedback.className = 'pc-academy-feedback is-correct'; feedback.textContent = 'The warmed liquid water evaporates and rises as invisible water vapor.'; }
            else { feedback.className = 'pc-academy-feedback'; feedback.textContent = heat < 2 ? 'The sun is warming the creek. Add a little more sunlight to start evaporation.' : 'The cloud is full or the creek has no water left to evaporate.'; }
            render();
        }, 'pc-academy-btn');
        const cool = button('Cool the cloud · make rain', () => {
            if (!cloud) { feedback.className = 'pc-academy-feedback is-try'; feedback.textContent = 'Warm some creek water first so vapor can collect in the cloud.'; }
            else {
                cloud--; pool++; feedback.className = 'pc-academy-feedback is-correct';
                if (evaporated) { if (!earned) { addReward('science'); earned = true; } feedback.textContent = 'The vapor cooled and condensed into droplets. They fell as rain and returned water to the creek!'; }
                else feedback.textContent = 'Rain returns water to the creek. Try warming some water to observe the full cycle.';
                evaporated = false;
            }
            render();
        }, 'pc-academy-btn');
        const reset = button('Reset water', () => { pool = 4; cloud = 0; heat = 0; evaporated = false; feedback.className = 'pc-academy-feedback'; feedback.textContent = 'Reset complete. Try warming the water and then cooling the cloud.'; render(); }, 'pc-academy-btn pc-academy-water-reset');
        const actions = make('div', 'pc-academy-action-row'); actions.append(warm, cool, reset);
        stage.append(diagram, scene, status, feedback, actions, make('p', 'pc-academy-small', 'This model demonstrates evaporation, condensation, precipitation, and collection.'));
        content.replaceChildren(); backBar(track); content.appendChild(stage); render();
    };

    const startReading = () => {
        const track = getTrack('reading');
        const stage = make('section', 'pc-academy-activity pc-academy-reading-hub');
        stage.append(make('span', 'pc-academy-eyebrow', 'READ, THINK, EXPLORE'), make('h2', 'pc-academy-question', 'Choose a reading trail'), make('p', 'pc-academy-reading-intro', 'Read the Moonpetal story, spot misinformation in the SIFT Lab, spell 24 STEM/cyber words, or study root prefixes.'));
        const choices = make('div', 'pc-academy-reading-options');
        choices.append(button('📖  Read the Moonpetal story', startReadingAdventure, 'pc-academy-btn'), button('🔤  Practice spelling (24 words)', () => { round = 0; nextQuiz(); }, 'pc-academy-btn'), button('📰  SIFT Fact-Check Studio', startSiftLab, 'pc-academy-btn'), button('🧠  Grammar & SIFT Booster (10 Qs)', () => runMiniQuiz('reading', 'grammar', 'GRAMMAR & MEDIA LITERACY'), 'pc-academy-btn'));
        stage.appendChild(choices); renderCoreLessons(stage, 'reading');
        content.replaceChildren(); backBar(track); content.appendChild(stage);
    };

    const startReadingAdventure = () => {
        const track = getTrack('reading');
        let sceneIndex = 0, answered = false;
        const stage = make('section', 'pc-academy-activity pc-academy-reading-story');
        const renderScene = () => {
            answered = false;
            const scene = READING_STORY[sceneIndex];
            stage.replaceChildren(make('span', 'pc-academy-eyebrow', 'READING ADVENTURE · PART ' + (sceneIndex + 1) + ' OF ' + READING_STORY.length), make('h2', 'pc-academy-question', scene.title), make('p', 'pc-academy-story-text', scene.text), make('h3', 'pc-academy-story-question', scene.question));
            const choices = make('div', 'pc-academy-choices'); const feedback = make('div', 'pc-academy-feedback'); feedback.setAttribute('aria-live', 'polite');
            const next = button(sceneIndex === READING_STORY.length - 1 ? 'Finish story →' : 'Next part →', () => { if (sceneIndex === READING_STORY.length - 1) { startReading(); return; } sceneIndex++; renderScene(); }, 'pc-academy-btn pc-academy-reading-next'); next.hidden = true;
            shuffle(scene.choices).forEach((choice) => {
                choices.appendChild(button(choice, () => {
                    if (answered) return; answered = true;
                    const correct = choice === scene.answer;
                    if (correct) addReward('reading'); else markReview('reading');
                    showFeedback(feedback, correct, (correct ? 'That’s right! ' : 'Good try! ') + scene.why);
                    choices.querySelectorAll('button').forEach((it) => { it.disabled = true; }); next.hidden = false;
                }, 'pc-academy-choice'));
            });
            stage.append(choices, feedback, next); content.replaceChildren(); backBar(track); content.appendChild(stage);
            const first = choices.querySelector('button'); if (first) first.focus();
        };
        renderScene();
    };

    const startMemory = (pairCount, mode) => {
        clearMemoryTimer();
        const curMode = mode || 'pictures';
        const pairs = curMode === 'terms' ? CYBER_MATCH_PAIRS.length : (Number(pairCount) || 4);
        const track = getTrack('brain'); content.replaceChildren(); backBar(track);
        const stage = make('section', 'pc-academy-activity pc-academy-memory');
        stage.append(make('span', 'pc-academy-eyebrow', curMode === 'terms' ? 'CYBER TERM MATCHING · 6 PAIRS' : 'MEMORY CHALLENGE · ' + pairs + ' PAIRS'), make('h2', '', curMode === 'terms' ? 'Match each Cyber term with its job!' : 'Find all ' + pairs + ' matching pairs'), make('p', '', 'Use chunking & visual hooks to solve in fewer moves.'));
        const diffBar = make('div', 'pc-academy-tabs');
        [4, 6, 8].forEach((n) => diffBar.appendChild(button(n + ' pairs', () => startMemory(n, 'pictures'), 'pc-academy-tab' + (curMode === 'pictures' && n === pairs ? ' on' : ''))));
        diffBar.appendChild(button('🔐 Cyber Term Match', () => startMemory(6, 'terms'), 'pc-academy-tab' + (curMode === 'terms' ? ' on' : '')));
        const status = make('p', 'pc-academy-memory-status', 'Moves: 0 · Pairs: 0 / ' + pairs);
        const grid = make('div', 'pc-academy-memory-grid');
        let deck = [];
        if (curMode === 'terms') {
            CYBER_MATCH_PAIRS.forEach(([a, b], i) => { deck.push({ pairId: i, text: a }, { pairId: i, text: b }); });
            deck = shuffle(deck);
        } else {
            const pool = ['🐕','🐈','🐹','🦉','🦊','🐸','🐝','🐢'].slice(0, pairs);
            deck = shuffle(pool.concat(pool).map((emoji, idx) => ({ pairId: emoji, text: emoji, idx })));
        }
        memory = { board: deck, open: [], matched: new Set(), moves: 0, lock: false, timer: null };
        deck.forEach((item, index) => {
            const card = button('?', () => {
                if (!memory || memory.lock || memory.matched.has(index) || memory.open.includes(index)) return;
                card.textContent = item.text; card.setAttribute('aria-label', item.text + ' memory card');
                card.classList.add('flipped'); if (curMode === 'terms') card.style.fontSize = '12px';
                memory.open.push(index); if (memory.open.length !== 2) return;
                memory.moves++; status.textContent = 'Moves: ' + memory.moves + ' · Pairs: ' + (memory.matched.size / 2) + ' / ' + pairs;
                const [a, b] = memory.open;
                if (deck[a].pairId === deck[b].pairId) {
                    memory.matched.add(a); memory.matched.add(b); memory.open = [];
                    grid.children[a].classList.add('matched'); grid.children[b].classList.add('matched');
                    status.textContent = 'Moves: ' + memory.moves + ' · Pairs: ' + (memory.matched.size / 2) + ' / ' + pairs;
                    if (memory.matched.size === deck.length) { addReward('brain'); status.textContent = 'All ' + pairs + ' pairs found in ' + memory.moves + ' moves!'; stage.querySelector('.pc-academy-memory-next').hidden = false; }
                } else {
                    memory.lock = true;
                    memory.timer = setTimeout(() => {
                        [a, b].forEach((n) => { grid.children[n].textContent = '?'; grid.children[n].style.fontSize = ''; grid.children[n].setAttribute('aria-label', 'Hidden memory card ' + (n + 1)); grid.children[n].classList.remove('flipped'); });
                        memory.open = []; memory.lock = false;
                    }, 820);
                }
            }, 'pc-academy-memory-card');
            card.setAttribute('aria-label', 'Hidden memory card ' + (index + 1));
            grid.appendChild(card);
        });
        const footer = make('div', 'pc-academy-action-row');
        const restart = button('Shuffle cards', () => startMemory(pairs, curMode), 'pc-academy-btn');
        const next = button('Play again →', () => startMemory(pairs, curMode), 'pc-academy-btn pc-academy-memory-next'); next.hidden = true;
        footer.append(restart, next); stage.append(diffBar, status, grid, footer);
        renderCoreLessons(stage, 'brain'); content.appendChild(stage);
    };

    const startCreative = () => {
        const track = getTrack('creative'); content.replaceChildren(); backBar(track);
        const stage = make('section', 'pc-academy-activity pc-academy-art');
        stage.append(make('span', 'pc-academy-eyebrow', '60/30/10 COLOR & RULE-OF-THIRDS STUDIO'), make('h2', '', 'Compose a balanced design'));
        const tools = make('div', 'pc-academy-art-tools');
        const colors = ['#14213d','#e85d75','#ff9f1c','#55a630','#3478f6','#8b5cf6','#0891b2','#ffffff'];
        let color = colors[0], size = 8, marks = 0, drawing = false, showGrid = false;
        colors.forEach((hex, i) => {
            const b = button(' ', () => { color = hex; tools.querySelectorAll('[data-color]').forEach((el) => el.setAttribute('aria-pressed', String(el.dataset.color === color))); }, 'pc-academy-swatch');
            b.style.backgroundColor = hex; b.dataset.color = hex; b.setAttribute('aria-label', 'Choose color ' + (i + 1)); b.setAttribute('aria-pressed', String(i === 0)); tools.appendChild(b);
        });
        const sizeSelect = document.createElement('select'); sizeSelect.className = 'pc-in pc-academy-brush'; sizeSelect.setAttribute('aria-label', 'Brush size');
        [['Small', 4], ['Medium', 8], ['Large', 16]].forEach(([label, n]) => { const o = document.createElement('option'); o.value = n; o.textContent = label + ' brush'; sizeSelect.appendChild(o); });
        sizeSelect.addEventListener('change', () => { size = Number(sizeSelect.value); });
        tools.appendChild(sizeSelect);
        const cWrap = make('div', 'pc-academy-canvas-wrap');
        const canvas = document.createElement('canvas'); canvas.width = 720; canvas.height = 390; canvas.className = 'pc-academy-canvas'; canvas.setAttribute('aria-label', 'Drawing area');
        const overlay = make('div', 'pc-academy-thirds-grid'); overlay.hidden = true;
        cWrap.append(canvas, overlay);
        const ctx = canvas.getContext('2d'); ctx.fillStyle = '#fffdf8'; ctx.fillRect(0, 0, canvas.width, canvas.height);
        const point = (e) => { const r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) * canvas.width / r.width, y: (e.clientY - r.top) * canvas.height / r.height }; };
        canvas.addEventListener('pointerdown', (e) => { drawing = true; canvas.setPointerCapture(e.pointerId); const p = point(e); ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.strokeStyle = color; ctx.lineWidth = size; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; marks++; });
        canvas.addEventListener('pointermove', (e) => { if (!drawing) return; const p = point(e); ctx.lineTo(p.x, p.y); ctx.stroke(); });
        const stop = () => { drawing = false; }; canvas.addEventListener('pointerup', stop); canvas.addEventListener('pointercancel', stop);
        const actions = make('div', 'pc-academy-action-row');
        [['🐾', 'Paw'], ['⭐', 'Star'], ['❤️', 'Heart'], ['🌲', 'Tree'], ['🌙', 'Moon']].forEach(([glyph, lbl]) => {
            actions.appendChild(button(glyph, () => { ctx.font = '56px system-ui'; ctx.textAlign = 'center'; ctx.fillText(glyph, 100 + Math.random() * 520, 80 + Math.random() * 250); marks++; }, 'pc-academy-tab'));
            actions.lastChild.title = 'Stamp ' + lbl;
        });
        actions.append(
            button('⊞ Thirds Grid', () => { showGrid = !showGrid; overlay.hidden = !showGrid; }, 'pc-academy-tab'),
            button('Clear canvas', () => { ctx.fillStyle = '#fffdf8'; ctx.fillRect(0, 0, canvas.width, canvas.height); marks = 0; }, 'pc-academy-btn'),
            button('Save drawing', () => { if (!marks) { PC.toast('Draw something first, then save your picture.', 'warn'); return; } const link = document.createElement('a'); link.download = 'critter-academy-art.png'; link.href = canvas.toDataURL('image/png'); link.click(); addReward('creative'); }, 'pc-academy-btn')
        );
        stage.append(tools, cWrap, actions, make('p', 'pc-academy-small', 'Tip: toggle the Rule-of-Thirds grid to place focal stamps near intersections!'));
        renderCoreLessons(stage, 'creative'); content.appendChild(stage);
        drawEngine = { clear: () => { drawing = false; } };
    };

    const startTyping = () => {
        const track = getTrack('typing'); content.replaceChildren(); backBar(track);
        const stage = make('section', 'pc-academy-activity pc-academy-typing');
        stage.append(make('span', 'pc-academy-eyebrow', 'TOUCH TYPING · ' + PHRASES.length + ' STEM & CYBER SENTENCES'), make('h2', '', 'Follow the glowing trail'));
        typingPhrase = PHRASES[Math.floor(Math.random() * PHRASES.length)];
        const target = make('p', 'pc-academy-typing-target', typingPhrase);
        const liveDiff = make('div', 'pc-academy-typing-live');
        const paintDiff = (typed) => {
            liveDiff.textContent = '';
            for (let i = 0; i < typingPhrase.length; i++) {
                const s = document.createElement('span'); s.textContent = typingPhrase[i];
                if (i < typed.length) s.className = typed[i] === typingPhrase[i] ? 'ok' : 'bad';
                else if (i === typed.length) s.className = 'cur';
                liveDiff.appendChild(s);
            }
        };
        paintDiff('');
        const input = document.createElement('textarea'); input.className = 'pc-in pc-academy-typing-input'; input.rows = 3;
        input.setAttribute('aria-label', 'Type the sentence shown above'); input.autocomplete = 'off'; input.spellcheck = false;
        const live = make('p', 'pc-academy-small', 'Start typing to see your accuracy and speed.');
        timerStart = 0; let submitted = false;
        input.addEventListener('input', () => {
            if (submitted) return;
            if (!timerStart && input.value.length) timerStart = performance.now();
            const typed = input.value, correct = typed.split('').filter((ch, i) => ch === typingPhrase[i]).length;
            const elapsed = timerStart ? Math.max(1, (performance.now() - timerStart) / 60000) : 1;
            paintDiff(typed);
            live.textContent = 'Accuracy: ' + (typed.length ? Math.round(correct / typed.length * 100) : 100) + '% · Speed: ' + (typed.length ? Math.round(correct / 5 / elapsed) : 0) + ' WPM';
            target.classList.toggle('pc-academy-typing-done', typed === typingPhrase);
        });
        const feedback = make('div', 'pc-academy-feedback'); feedback.setAttribute('aria-live', 'polite');
        const submit = button('Check typing', () => {
            if (submitted) return;
            const correct = input.value.split('').filter((ch, i) => ch === typingPhrase[i]).length;
            const accuracy = input.value.length ? correct / input.value.length : 0;
            if (input.value.trim() && accuracy >= 0.75) {
                submitted = true; input.disabled = true; submit.disabled = true; addReward('typing');
                const elapsed = timerStart ? Math.max(1, (performance.now() - timerStart) / 60000) : 1;
                showFeedback(feedback, true, 'Great practice! ' + Math.round(accuracy * 100) + '% accuracy · ' + Math.round(correct / 5 / elapsed) + ' WPM.');
            } else showFeedback(feedback, false, 'Keep going: aim for at least 75% accuracy. Compare your text to the trail above.');
        }, 'pc-academy-btn');
        const next = button('New sentence →', startTyping, 'pc-academy-btn');
        // Color-coded Finger-Zone Home Row Guide!
        const hr = make('div', 'pc-academy-homerow');
        [['A','fp'],['S','fr'],['D','fm'],['F','fi home'],['G','fi'],['H','fi2'],['J','fi2 home'],['K','fm2'],['L','fr2'],[';','fp2']].forEach(([k, fcls]) => {
            hr.appendChild(make('span', 'pc-academy-key ' + fcls, k));
        });
        hr.appendChild(make('span', 'pc-academy-key sp', 'SPACE (Thumbs)'));
        const goal = make('p', 'pc-academy-small', 'Finger Zones: Pinky · Ring · Middle · Index (F & J bumps!) · Thumbs on Space. Aim 95%+ accuracy!');
        stage.append(target, liveDiff, input, live, submit, feedback, next, hr, goal);
        renderCoreLessons(stage, 'typing'); content.appendChild(stage);
    };

    const cleanup = () => { clearMemoryTimer(); if (drawEngine) drawEngine.clear(); currentWindow = null; };
    const rec = PC.WM.open({ key: 'academy', title: 'Critter Academy', icon: '🎓', el: root, w: 960, h: 740, onClose: cleanup });
    currentWindow = rec;
    rec.academy = { showHome, startTrack, startAtlasExplore, startBinaryLab, startSiftLab, startPasswordLab, startScenarioLab, get progress() { return state; } };
    showHome('all');
    return rec;
}

window.CritterAcademy = {
    open,
    tracks: TRACKS.map((track) => ({ id: track.id, title: track.title })),
    cyberTracks: CYBER_TRACKS.map((track) => ({ id: track.id, title: track.title })),
    badges: BADGES.map((b) => ({ id: b.id, title: b.title })),
    fieldGuideCount: FIELD_GUIDE.length,
    saveKey: SAVE_KEY
};
})();
