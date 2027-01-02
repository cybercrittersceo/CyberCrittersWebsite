(function () {
'use strict';

const SAVE_KEY = 'critteros_academy_v1';
const IGGY_SAVE_KEY = 'critteros_iggy_adventure_v1';

// Core 8 trails (titles and DOM card count preserved for full backwards compatibility)
const TRACKS = [
    { id: 'math', title: 'Maths Mountain', icon: '🔢', color: '#2563eb', badge: '4 lessons', tags: ['Sums & ×÷', 'Fractions', 'PEMDAS', 'Binary'], desc: 'Adaptive arithmetic, fractions drill & math shortcuts.', obj: 'Build number fluency, PEMDAS accuracy, and binary logic.' },
    { id: 'reading', title: 'Reading & Spelling', icon: '📚', color: '#7c3aed', badge: '3 modes', tags: ['Story', '24 Words', 'Grammar', 'SIFT'], desc: 'Moonpetal story, spelling lab & media literacy.', obj: 'Spot context clues, check claims with SIFT, and spell STEM terms.' },
    { id: 'science', title: 'Science Safari', icon: '🔬', color: '#059669', badge: '2 labs', tags: ['Water Cycle', 'Circuits', '18 Qs', 'Space'], desc: 'Water-cycle & Ohm’s Law labs, physics & computing.', obj: 'Test real scientific models through hands-on interactive labs.' },
    { id: 'geography', title: 'World Explorer', icon: '🌍', color: '#0891b2', badge: 'Map + 16 Qs', tags: ['7 Continents', 'Oceans', 'Biomes', 'Grid'], desc: 'Interactive world atlas, map reading & world quiz.', obj: 'Locate continents, read coordinates, and map global networks.' },
    { id: 'history', title: 'History Time Machine', icon: '⌛', color: '#d97706', badge: '4 lessons', tags: ['Timeline', 'Ancient', 'Pioneers', '16 Qs'], desc: 'Chronology puzzles, world wonders & cyber history.', obj: 'Connect ancient innovation to modern computing and the web.' },
    { id: 'brain', title: 'Memory Meadow', icon: '🧠', color: '#db2777', badge: '4–8 pairs', tags: ['Matching', 'Chunking', 'Recall'], desc: 'Multi-level pair matching & focus techniques.', obj: 'Apply chunking, active recall, and spaced repetition habits.' },
    { id: 'creative', title: 'Creative Studio', icon: '🎨', color: '#ea580c', badge: '5 stamps', tags: ['Draw', 'Stamps', 'Color', 'PNG'], desc: 'Freehand canvas, shape stamps & design lessons.', obj: 'Practice visual contrast, layout balance, and digital art.' },
    { id: 'typing', title: 'Typing Trail', icon: '⌨️', color: '#0d9488', badge: '12 drills', tags: ['Live Diff', 'WPM', 'Home Row'], desc: 'Guided touch-typing drills with live error highlight.', obj: 'Build accurate, ergonomic home-row typing speed.' }
];

// 29 Structured Mini-Lessons across ALL 8 Core Trails
const CORE_LESSONS = {
    math: [
        { id: 'lm1', title: 'Order of Operations (PEMDAS)', concept: 'Solve Parentheses → Exponents → Multiply/Divide (left→right) → Add/Subtract (left→right).', example: '2 + 3 × 4 = 2 + 12 = 14 (NOT 20!)', tip: 'Parentheses override order: (2 + 3) × 4 = 20.' },
        { id: 'lm2', title: 'Fractions ↔ Decimals ↔ Percents', concept: 'Percent means “out of 100”. Divide top ÷ bottom to convert any fraction.', example: '3/4 = 0.75 = 75% · 1/5 = 0.2 = 20% · 1/8 = 12.5%', tip: 'For 10% of any number, slide the decimal point one place left.' },
        { id: 'lm3', title: 'Times-Table Shortcuts', concept: 'Break hard products into easy doubles and tens.', example: '7 × 9 = (7 × 10) − 7 = 63 · 13 × 4 = 26 × 2 = 52', tip: 'Digits of ×9 products (up to 90) always sum to 9!' },
        { id: 'lm4', title: 'Binary & Hex Cyber Math', concept: 'Computers count in Base 2 (0/1); 4 bits map to 1 Hex digit (0–9, A–F).', example: '1010 = 8 + 2 = 10 = 0xA · 11111111 = 255 = 0xFF', tip: 'Every added bit doubles the guess count needed to brute-force.' }
    ],
    reading: [
        { id: 'lr1', title: 'Context Clues Strategy', concept: 'Check right before and after an unknown word for synonyms, contrasts, or examples.', example: '“The fragile glass shattered easily” → fragile = breakable.', tip: 'Swap your guess back into the sentence to test it.' },
        { id: 'lr2', title: 'SIFT Fact-Checking Online', concept: '4 quick checks before trusting or sharing news, posts, or alerts.', example: 'Stop · Investigate source · Find better coverage · Trace quote', tip: 'If only one unknown site makes a shocking claim, verify first.' },
        { id: 'lr3', title: 'STEM & Cyber Prefixes', concept: 'Latin/Greek roots decode big tech words immediately.', example: 'crypt- (hidden) · multi- (many) · pseudo- (fake) · anti- (against)', tip: 'Split into pieces: un- + encrypt + -ed.' },
        { id: 'lr4', title: 'Parts of Speech Blueprint', concept: 'Nouns name, Verbs act, Adjectives describe nouns, Adverbs modify verbs.', example: '“Iggy (n.) swiftly (adv.) solves (v.) the tricky (adj.) maze (n.).”', tip: 'One strong verb beats a weak verb + “very”.' }
    ],
    science: [
        { id: 'ls1', title: 'States of Matter & Phases', concept: 'Adding heat speeds particles: Solid → Liquid → Gas (and ionized Plasma in stars).', example: 'Water freezes at 0 °C and boils at 100 °C at sea level.', tip: 'Cooling reverses it: vapor condenses into clouds and falls as rain.' },
        { id: 'ls2', title: 'Solar System & Scale', concept: '4 rocky inner planets + 4 giant outer worlds orbiting our Sun.', example: 'Sunlight travels ~300,000 km/s, reaching Earth in ~8 min 20 sec.', tip: 'Jupiter fits over 1,300 Earths inside its volume!' },
        { id: 'ls3', title: 'Newton’s 3 Laws of Motion', concept: '1) Inertia · 2) F = m × a · 3) Equal & opposite action-reaction pairs.', example: 'A rocket pushes exhaust down; exhaust pushes the rocket up.', tip: 'Double mass → you need double force for the same acceleration.' },
        { id: 'ls4', title: 'How Computers Think', concept: 'CPUs execute logic steps, RAM stores active workspace, SSDs save long-term.', example: 'Text, photos & audio all reduce to binary bits (0 and 1).', tip: 'RAM clears on power-off — always save files to storage!' }
    ],
    geography: [
        { id: 'lg1', title: 'Latitude, Longitude & UTC', concept: 'Latitude measures N/S from Equator (0°); Longitude E/W from Prime Meridian (0°).', example: 'Every 15° of longitude shifts solar time by ~1 hour.', tip: 'Flat maps stretch poles — verify continent size on a globe.' },
        { id: 'lg2', title: 'Earth’s 5 Oceans', concept: 'Pacific (largest/deepest), Atlantic, Indian, Southern, and Arctic.', example: 'Mariana Trench plunges almost 11 km deep in the Pacific.', tip: 'Undersea fiber-optic cables carry ~99% of global internet traffic.' },
        { id: 'lg3', title: 'Climate Zones & Biomes', concept: 'Sunlight angle drives Tropical (0°), Temperate, and Polar (±90°) bands.', example: 'Rainforests, deserts, grasslands & tundra adapt to heat + rain.', tip: 'High mountains stay cold even near the Equator!' },
        { id: 'lg4', title: 'Map Scales & Legends', concept: 'Legends translate symbols; scales convert centimeters into real kilometers.', example: 'If 1 cm = 100 km, 3.5 cm on the map = ~350 km in real life.', tip: 'Spot the compass rose (N ↑) first before reading routes.' }
    ],
    history: [
        { id: 'lh1', title: 'Ancient Wonders & Trade', concept: 'Rivers supported farming, cities, stone monuments, and trade networks.', example: 'The Silk Road carried silk, paper, spices, math & astronomy.', tip: 'Trade moved ideas and science just as much as physical goods.' },
        { id: 'lh2', title: 'Printing Press (~1440)', concept: 'Movable type multiplied book output and sparked widespread literacy.', example: 'Copying times plunged from years by hand to weeks in print.', tip: 'Every info boom (press → radio → web) speeds both learning & scams.' },
        { id: 'lh3', title: 'Computing Pioneers', concept: 'Ada Lovelace (1843 algorithm), Alan Turing (Enigma), Grace Hopper (compilers).', example: 'Katherine Johnson hand-checked orbital math for Apollo 11.', tip: '“Debugging” became famous after a moth jammed a relay switch!' },
        { id: 'lh4', title: 'ARPANET → Modern Web', concept: 'ARPANET (1969) introduced packet switching; Tim Berners-Lee built HTTP/HTML (1989).', example: 'Early networks lacked encryption — HTTPS & Zero Trust close that gap.', tip: 'Security evolved after growth, making modern cyber hygiene essential.' }
    ],
    brain: [
        { id: 'lb1', title: 'Chunking & Visual Hooks', concept: 'Group items into meaningful clusters — working memory holds ~4–7 chunks.', example: '196914400079 → 1969 · 1440 · 79 (3 dates vs 12 digits!)', tip: 'The exact trick behind memorable multi-word Diceware passphrases.' },
        { id: 'lb2', title: 'Active Recall Beats Re-reading', concept: 'Quizzing yourself from memory wires stronger recall than highlighting.', example: 'Close the notes, summarize aloud in 1 line, then verify gaps.', tip: 'Safe practice mistakes lock in the right answer even faster.' },
        { id: 'lb3', title: 'Spaced Repetition', concept: 'Review right before you forget to flatten the forgetting curve.', example: 'Day 1 → Day 3 → Day 7 → Day 21 for ports, vocab & formulas.', tip: '10 minutes daily outperforms marathon cramming every time.' }
    ],
    creative: [
        { id: 'lc1', title: 'Color Theory & Contrast', concept: 'Opposites (blue/orange, cyan/pink) energize each other; balance 60/30/10.', example: '60% calm backdrop · 30% main shape · 10% bright accent.', tip: 'Squint test: if subject fades into background, increase light/dark contrast.' },
        { id: 'lc2', title: 'Rule of Thirds', concept: 'Split the canvas into a 3×3 grid; place focal subjects along intersections.', example: 'Off-center horizons and characters feel dynamic and balanced.', tip: 'Leave extra open space in the direction a character faces.' },
        { id: 'lc3', title: 'Pixel Art vs Vector SVG', concept: 'PNGs store fixed pixel grids; SVGs store math shapes that scale sharply forever.', example: 'Use SVG for logos/maps; pixel grids (16×16) for retro game art.', tip: 'Pick 4–8 cohesive colors first so your sprite reads clearly.' }
    ],
    typing: [
        { id: 'lt1', title: 'Home Row (ASDF · JKL;)', concept: 'Left fingers rest on A-S-D-F, right fingers on J-K-L-;, thumbs on Space.', example: 'Feel the raised tactile bars on F and J without looking down.', tip: 'Glide back to home row after each top/bottom reach.' },
        { id: 'lt2', title: 'Eyes on Screen, Not Keys', concept: 'Muscle memory maps each finger to its column automatically.', example: 'Use the live green/red diff bar right below the prompt sentence.', tip: 'Avoid peeking — speed dips briefly, then jumps way higher!' },
        { id: 'lt3', title: 'Accuracy Before Speed', concept: 'Fixing errors eats 3× more time than typing cleanly at steady pace.', example: 'Aim 95%+ accuracy at 20 WPM → 35 WPM → 55 WPM.', tip: 'Keep wrists relaxed, shoulders dropped, elbows near 90°.' }
    ]
};

const EXTRA_QUIZ_BANKS = {
    fractions: [
        { q: 'What is 1/2 as a percentage?', a: ['50%', '25%', '20%', '75%'], correct: 0, why: '1 ÷ 2 = 0.50 = 50%.' },
        { q: 'What is 3/4 as a decimal?', a: ['0.75', '0.34', '0.25', '0.80'], correct: 0, why: '3 ÷ 4 = 0.75.' },
        { q: 'What is 10% of 140?', a: ['14', '1.4', '28', '70'], correct: 0, why: 'Slide the decimal one place left: 140 → 14.' },
        { q: 'Solve using PEMDAS: 3 + 4 × 5', a: ['23', '35', '27', '19'], correct: 0, why: 'Multiply first (4 × 5 = 20), then add 3 = 23.' },
        { q: 'What is binary 1010 in decimal?', a: ['10', '8', '12', '5'], correct: 0, why: '8 + 0 + 2 + 0 = 10.' },
        { q: 'Which fraction equals 20%?', a: ['1/5', '1/4', '1/2', '2/5'], correct: 0, why: '20/100 simplifies to 1/5.' },
        { q: 'What is 25% of 80?', a: ['20', '16', '25', '40'], correct: 0, why: '25% = 1/4, and 80 ÷ 4 = 20.' },
        { q: 'What is hex 0xFF in decimal?', a: ['255', '128', '16', '100'], correct: 0, why: '15×16 + 15 = 255 (one full byte).' }
    ],
    grammar: [
        { q: 'Which word is a VERB in “Iggy quickly solved the cipher”?', a: ['solved', 'Iggy', 'quickly', 'cipher'], correct: 0, why: '“solved” names the action.' },
        { q: 'What does the prefix “crypt-” mean in encrypt?', a: ['hidden / secret', 'fast', 'broken', 'loud'], correct: 0, why: 'Cryptography means “hidden writing”.' },
        { q: 'Which statement is a FACT (not an opinion)?', a: ['Water boils at 100 °C at sea level', 'Blue is the best color', 'Puzzles are boring', 'Winter is better than summer'], correct: 0, why: 'A fact can be measured and verified consistently.' },
        { q: 'In SIFT fact-checking, what does “S” stand for?', a: ['Stop', 'Share', 'Scroll', 'Send'], correct: 0, why: 'Stop before reacting or forwarding a startling claim.' },
        { q: 'Which word is an ADJECTIVE in “the steady stones crossed the creek”?', a: ['steady', 'stones', 'crossed', 'creek'], correct: 0, why: '“steady” describes the noun “stones”.' },
        { q: 'From context, what does “verify” mean in “verify the sender before replying”?', a: ['check carefully if it is real', 'delete instantly', 'ignore completely', 'shout loudly'], correct: 0, why: 'Verification confirms authenticity.' }
    ]
};

// 6 Dedicated Cybersecurity Learning Tracks (rendered as .pc-academy-cyber-card)
const CYBER_TRACKS = [
    { id: 'cyber_basics', title: 'Cyber Basics & CIA', icon: '🛡️', color: '#38bdf8', desc: 'CIA Triad, malware, Zero Trust, patching & backups.', obj: 'Explain Confidentiality, Integrity, Availability, and core defenses.' },
    { id: 'phishing', title: 'Phish & Scam Lab', icon: '🎣', color: '#f43f5e', desc: '8 live scam drills + header inspection, smishing & BEC.', obj: 'Spot spoofed domains, urgency lures, and email header failures.' },
    { id: 'passwords', title: 'Passwords & Auth', icon: '🔑', color: '#10b981', desc: 'Live Passphrase Lab, passkeys, MFA, entropy & hashing.', obj: 'Build high-entropy secrets and upgrade accounts to MFA/passkeys.' },
    { id: 'network', title: 'Networks & Ports', icon: '🌐', color: '#f59e0b', desc: 'OSI, TCP/UDP, DNS, TLS, firewalls & key ports.', obj: 'Understand how traffic travels and which ports must stay locked.' },
    { id: 'privacy', title: 'Privacy & Safety', icon: '🕵️', color: '#a855f7', desc: 'Real-world decision sims, Wi-Fi safety & trackers.', obj: 'Protect personal data and resist social engineering in daily life.' },
    { id: 'linux', title: 'Linux & SOC CLI', icon: '💻', color: '#22d3ee', desc: 'Essential commands, chmod, logs & PICERL IR.', obj: 'Read permissions, inspect sockets, and respond calmly to incidents.' }
];

const ALL_TRACK_IDS = TRACKS.concat(CYBER_TRACKS).map((t) => t.id);

// Realistic Decision Scenarios for Critical Thinking & Digital Safety
const SCENARIOS = [
    {
        id: 'sc1', title: 'Unexpected MFA Push Bomb', track: 'passwords',
        prompt: 'You are watching a movie at 10 PM when your phone suddenly buzzes with 6 sign-in approval notifications you did NOT trigger.',
        options: [
            { text: 'Tap “Approve” just to make the buzzing stop.', ok: false, why: 'That is exactly what attackers hope for in an MFA Fatigue attack — approving grants them instant access!' },
            { text: 'Tap “Deny”, change your password right away, and report the event.', ok: true, why: 'Blocking the prompt stops the breach; rotating your password locks out the attacker who already knows it.' },
            { text: 'Turn off MFA in settings so it never happens again.', ok: false, why: 'Disabling MFA removes the safety lock protecting your account while the attacker still holds your password!' }
        ]
    },
    {
        id: 'sc2', title: 'Free Prize DM in a Game', track: 'phishing',
        prompt: 'A stranger messages you inside a multiplayer game: “You won 10,000 free coins! Just log in with your email & password at game-bonus-claim.top.”',
        options: [
            { text: 'Log in quickly before the prize expires.', ok: false, why: 'Real games never ask for your password on external `.top` lookalike sites.' },
            { text: 'Ignore/report the message and check official in-game news instead.', ok: true, why: 'Verifying via the official app protects your account and helps moderators warn other players.' },
            { text: 'Send your username only, without the password.', ok: false, why: 'Engaging with scammers can still trigger follow-up phishing and account-reset attacks.' }
        ]
    },
    {
        id: 'sc3', title: 'Mystery USB Drive in the Hallway', track: 'privacy',
        prompt: 'You find an unlabeled shiny USB stick sitting on a bench near the library with a sticker reading “EXAM ANSWERS”.',
        options: [
            { text: 'Plug it into your laptop to see who owns it.', ok: false, why: 'USB baiting drives can auto-install malware or act like a fake keyboard typing malicious commands in milliseconds!' },
            { text: 'Turn it in to the library desk or IT team without plugging it in.', ok: true, why: 'Trained staff can handle unknown media safely on isolated tools without putting your files at risk.' },
            { text: 'Plug it into a school computer instead of your own.', ok: false, why: 'A compromised school machine puts the entire shared network and other students’ files in danger.' }
        ]
    },
    {
        id: 'sc4', title: 'Open Café Wi-Fi Portal', track: 'network',
        prompt: 'At a coffee shop, you see two networks: “CornerCafe_Guest” (written on the menu board) and “CornerCafe_FREE_5G” (unlocked, stronger signal).',
        options: [
            { text: 'Pick the stronger unlocked signal to browse faster.', ok: false, why: 'Attackers often launch “Evil Twin” hotspots with appealing names and strong signals to intercept traffic.' },
            { text: 'Ask staff or use the exact board SSID, stay on HTTPS, and enable VPN if available.', ok: true, why: 'Confirming the real network and encrypting traffic guards against local Wi-Fi eavesdropping.' },
            { text: 'Turn off your firewall so public Wi-Fi connects smoothly.', ok: false, why: 'Keep your firewall ON — public networks are the exact place you need it most!' }
        ]
    },
    {
        id: 'sc5', title: 'Urgent “IT Support” Phone Call', track: 'cyber_basics',
        prompt: 'Someone calls claiming to be “Windows Support” saying your computer is sending viruses, and asks you to install a remote-control tool.',
        options: [
            { text: 'Install the tool so they can scan your PC.', ok: false, why: 'Remote access tools let scammers lock your screen, steal saved files, or demand fake repair payments.' },
            { text: 'Hang up calmly and verify via your organization’s official help number.', ok: true, why: 'Legitimate tech teams never cold-call demanding urgent remote access.' },
            { text: 'Read them your IP address and login name.', ok: false, why: 'Never share account details with an unverified incoming caller.' }
        ]
    }
];

// Achievement Badges earned through genuine learning milestones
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

const CONTINENTS = [
    { id: 'north-america', name: 'North America', fact: 'North America includes Canada, the United States, Mexico, and many other countries.', path: 'M82 54 C108 36 151 39 177 63 L166 82 146 86 141 109 123 126 115 147 99 133 91 111 72 99 59 81 Z' },
    { id: 'south-america', name: 'South America', fact: 'South America stretches from the tropical north to the cold waters near Antarctica.', path: 'M159 157 C181 157 201 171 207 190 L198 215 192 241 184 266 175 290 168 316 157 303 154 280 145 255 149 229 140 204 148 179 Z' },
    { id: 'europe', name: 'Europe', fact: 'Europe is north of Africa and west of much of Asia.', path: 'M324 74 L343 63 361 68 373 62 388 75 381 88 365 91 358 106 343 103 333 91 319 91 Z' },
    { id: 'africa', name: 'Africa', fact: 'The Equator crosses Africa, and the continent has both tropical regions and large deserts.', path: 'M337 116 L359 105 384 111 402 128 397 153 386 177 377 207 365 229 350 215 345 194 333 175 327 151 331 131 Z' },
    { id: 'asia', name: 'Asia', fact: 'Asia is the largest continent by land area and reaches from the Mediterranean region to the Pacific Ocean.', path: 'M386 69 L413 53 448 55 469 64 493 58 518 68 547 71 567 91 559 110 537 116 525 132 502 126 489 142 465 132 447 142 427 127 409 130 399 112 381 103 389 88 Z' },
    { id: 'oceania', name: 'Oceania', fact: 'Oceania includes Australia and many Pacific islands.', path: 'M518 202 L540 193 560 199 571 215 560 232 541 236 526 226 Z M584 184 L591 181 595 186 590 191 Z M606 214 L612 211 616 216 611 220 Z' },
    { id: 'antarctica', name: 'Antarctica', fact: 'Antarctica surrounds the South Pole and is covered mostly by ice.', path: 'M166 329 L202 323 241 328 277 324 313 330 351 325 389 331 426 326 465 331 503 326 544 333 565 344 531 352 489 347 447 353 405 347 364 353 322 347 281 353 239 347 198 352 165 343 Z' }
];

const HISTORY_EVENTS = [
    { id: 'pyramids', year: -2560, date: 'Around 2560 BCE', name: 'The Great Pyramid is built at Giza', detail: 'Ancient Egyptian builders created a monumental stone pyramid.' },
    { id: 'pompeii', year: 79, date: '79 CE', name: 'Mount Vesuvius erupts near Pompeii', detail: 'Volcanic ash buried Pompeii, preserving evidence of Roman life.' },
    { id: 'printing', year: 1440, date: 'Around 1440 CE', name: 'Movable-type printing spreads in Europe', detail: 'Printing made it faster to produce many copies of a text.' },
    { id: 'flight', year: 1903, date: '1903 CE', name: 'The Wright brothers make a powered flight', detail: 'Their airplane flew under its own power at Kitty Hawk, North Carolina.' },
    { id: 'moon', year: 1969, date: '1969 CE', name: 'Apollo 11 lands people on the Moon', detail: 'Neil Armstrong and Buzz Aldrin walked on the Moon during the mission.' }
];

const QUIZZES = {
    science: [
        { q: 'Which part of a plant takes in most of its water?', a: ['Roots', 'Flowers', 'Leaves', 'Seeds'], correct: 0, why: 'Roots absorb water and minerals from the soil.' },
        { q: 'What do bees carry from flower to flower to help plants make seeds?', a: ['Pollen', 'Pebbles', 'Sand', 'Snow'], correct: 0, why: 'Bees move pollen between flowers, helping many plants reproduce.' },
        { q: 'Which planet is famous for its rings?', a: ['Saturn', 'Mercury', 'Earth', 'Mars'], correct: 0, why: 'Saturn has a bright system of rings made mostly of ice and rock.' },
        { q: 'What do we call water changing into a gas?', a: ['Evaporation', 'Freezing', 'Melting', 'Condensation'], correct: 0, why: 'Evaporation happens when liquid water gains heat and becomes water vapor.' },
        { q: 'Which animal is a mammal?', a: ['Dolphin', 'Trout', 'Frog', 'Ant'], correct: 0, why: 'Dolphins are mammals: they breathe air and feed milk to their young.' },
        { q: 'What force pulls things toward Earth?', a: ['Gravity', 'Magnetism', 'Friction', 'Sound'], correct: 0, why: 'Gravity attracts objects with mass and keeps us on the ground.' },
        { q: 'Which material is attracted to an ordinary magnet?', a: ['Iron', 'Paper', 'Glass', 'Wood'], correct: 0, why: 'Iron is magnetic; paper, glass, and wood are not attracted to a typical magnet.' },
        { q: 'What gas do plants take in from the air during photosynthesis?', a: ['Carbon dioxide', 'Oxygen', 'Helium', 'Hydrogen'], correct: 0, why: 'Plants use carbon dioxide, water, and light to make sugars.' },
        { q: 'What is the center of an atom called?', a: ['Nucleus', 'Orbit', 'Cell wall', 'Photon'], correct: 0, why: 'Protons and neutrons sit inside the nucleus at the center of an atom.' },
        { q: 'Which planet is known as the Red Planet?', a: ['Mars', 'Venus', 'Jupiter', 'Neptune'], correct: 0, why: 'Iron oxide (rust) in Martian dust gives Mars its reddish look.' },
        { q: 'What travels faster: light or sound?', a: ['Light', 'Sound', 'They are equal', 'Wind'], correct: 0, why: 'Light moves ~300,000 km/s, which is why you see lightning before hearing thunder.' },
        { q: 'Which part of a computer acts as its short-term working memory?', a: ['RAM', 'Hard drive', 'Power supply', 'Monitor'], correct: 0, why: 'RAM holds active apps and data temporarily; it clears when power is turned off.' },
        { q: 'How many states of matter are commonly taught in everyday science?', a: ['Three (solid, liquid, gas)', 'Only one', 'Two', 'Twelve'], correct: 0, why: 'Solids, liquids, and gases are the three everyday states (plus plasma in stars!).' },
        { q: 'What number system do computers use at the hardware level?', a: ['Binary (0 and 1)', 'Roman numerals', 'Base 60', 'Tally marks'], correct: 0, why: 'Transistors switch between off (0) and on (1) to represent all digital data.' },
        { q: 'Which simple machine is a ramp?', a: ['Inclined plane', 'Pulley', 'Lever', 'Wedge'], correct: 0, why: 'An inclined plane reduces the effort needed to lift objects vertically.' },
        { q: 'What do red blood cells carry throughout the body?', a: ['Oxygen', 'Calcium', 'Cholesterol', 'Electricity'], correct: 0, why: 'Hemoglobin in red blood cells binds and delivers oxygen to tissues.' },
        { q: 'What layer of Earth’s atmosphere blocks most harmful UV light?', a: ['Ozone layer', 'Crust', 'Mantle', 'Hydrosphere'], correct: 0, why: 'Stratospheric ozone absorbs the bulk of ultraviolet radiation from the Sun.' },
        { q: 'What happens when light bounces off a mirror?', a: ['Reflection', 'Refraction', 'Evaporation', 'Conduction'], correct: 0, why: 'Reflection redirects light waves away from a shiny surface.' }
    ],
    geography: [
        { q: 'Which is the largest ocean on Earth?', a: ['Pacific', 'Atlantic', 'Indian', 'Arctic'], correct: 0, why: 'The Pacific Ocean is the largest and deepest ocean.' },
        { q: 'Which continent is Egypt in?', a: ['Africa', 'Europe', 'Asia', 'South America'], correct: 0, why: 'Egypt is in northeastern Africa, with the Sinai Peninsula in Asia.' },
        { q: 'What is the capital city of Japan?', a: ['Tokyo', 'Kyoto', 'Seoul', 'Beijing'], correct: 0, why: 'Tokyo is the capital of Japan.' },
        { q: 'Which imaginary line divides Earth into Northern and Southern halves?', a: ['Equator', 'Prime Meridian', 'Tropic of Cancer', 'Date Line'], correct: 0, why: 'The Equator circles Earth halfway between the poles.' },
        { q: 'Which is the smallest continent by land area?', a: ['Australia', 'Europe', 'Antarctica', 'South America'], correct: 0, why: 'Australia is the smallest continent by land area.' },
        { q: 'The Andes Mountains are mainly in which continent?', a: ['South America', 'Africa', 'Asia', 'Europe'], correct: 0, why: 'The Andes run along the western edge of South America.' },
        { q: 'Which country is shaped like a long boot?', a: ['Italy', 'Portugal', 'Greece', 'Norway'], correct: 0, why: 'Italy’s peninsula is often described as boot-shaped.' },
        { q: 'What do map symbols explain in a map key?', a: ['What the symbols mean', 'The map maker’s name', 'The weather', 'The map’s age'], correct: 0, why: 'A map key or legend explains the symbols used on a map.' },
        { q: 'Which river flows northward through Egypt into the Mediterranean Sea?', a: ['Nile', 'Amazon', 'Danube', 'Thames'], correct: 0, why: 'The Nile is one of the world’s longest rivers and feeds Egypt’s fertile valley.' },
        { q: 'Which ocean lies between North America and Europe?', a: ['Atlantic', 'Pacific', 'Indian', 'Southern'], correct: 0, why: 'Undersea fiber-optic cables across the Atlantic carry huge amounts of internet traffic.' },
        { q: 'What is a piece of land surrounded by water on three sides called?', a: ['Peninsula', 'Island', 'Isthmus', 'Plateau'], correct: 0, why: 'Florida and Italy are well-known peninsulas.' },
        { q: 'Which mountain range separates Europe and Asia in Russia?', a: ['Ural Mountains', 'Alps', 'Rockies', 'Appalachians'], correct: 0, why: 'The Ural Mountains traditionally mark the boundary between Europe and Asia.' },
        { q: 'What imaginary line marks 0° longitude?', a: ['Prime Meridian', 'Equator', 'Tropic of Capricorn', 'Arctic Circle'], correct: 0, why: 'The Prime Meridian runs through Greenwich, England and anchors UTC time zones.' },
        { q: 'Which desert is the largest hot desert on Earth?', a: ['Sahara', 'Gobi', 'Atacama', 'Sonoran'], correct: 0, why: 'The Sahara covers much of North Africa (Antarctica is the largest polar desert).' },
        { q: 'Which country contains the Amazon Rainforest’s largest share?', a: ['Brazil', 'Chile', 'Mexico', 'Argentina'], correct: 0, why: 'Roughly 60% of the Amazon lies within Brazil.' },
        { q: 'What do lines of latitude measure?', a: ['Distance north or south of the Equator', 'Distance east or west', 'Elevation', 'Ocean depth'], correct: 0, why: 'Latitude lines run east-west and measure degrees north or south of 0°.' }
    ],
    history: [
        { q: 'Which ancient civilization built the pyramids at Giza?', a: ['Ancient Egyptians', 'Ancient Romans', 'Vikings', 'Aztecs'], correct: 0, why: 'Ancient Egyptians built the Giza pyramids as royal tombs.' },
        { q: 'What invention lets people make many copies of a book with movable letters?', a: ['Printing press', 'Compass', 'Telescope', 'Steam engine'], correct: 0, why: 'Movable-type printing helped books and ideas spread widely.' },
        { q: 'Which people were known for longships and voyages from Scandinavia?', a: ['Vikings', 'Maya', 'Inca', 'Phoenicians'], correct: 0, why: 'Viking sailors explored and traded across northern seas.' },
        { q: 'What did people use before paper money to trade goods directly?', a: ['Barter', 'Email', 'Telegraph', 'Photography'], correct: 0, why: 'Barter is trading goods or services directly for other goods or services.' },
        { q: 'The first powered airplane flight in 1903 was made by whom?', a: ['The Wright brothers', 'The Montgolfier brothers', 'The Lumière brothers', 'The Grimm brothers'], correct: 0, why: 'Orville and Wilbur Wright made the first controlled powered airplane flight.' },
        { q: 'Which ancient city was buried by the eruption of Mount Vesuvius?', a: ['Pompeii', 'Athens', 'Carthage', 'Troy'], correct: 0, why: 'The eruption of Vesuvius in 79 CE buried Pompeii in ash.' },
        { q: 'What does an archaeologist study?', a: ['Evidence from past human life', 'Weather forecasts', 'Distant planets', 'Ocean currents'], correct: 0, why: 'Archaeologists study objects and places left by people in the past.' },
        { q: 'Which ancient civilization built Machu Picchu?', a: ['Inca', 'Roman', 'Egyptian', 'Minoan'], correct: 0, why: 'The Inca built Machu Picchu high in the Andes.' },
        { q: 'Who wrote the first published computer algorithm in the 1840s?', a: ['Ada Lovelace', 'Isaac Newton', 'Galileo', 'Thomas Edison'], correct: 0, why: 'Ada Lovelace wrote notes for Babbage’s Analytical Engine, imagining computing beyond math.' },
        { q: 'Which pioneer helped break the Enigma cipher during WWII?', a: ['Alan Turing', 'Johannes Gutenberg', 'Alexander Bell', 'Leonardo da Vinci'], correct: 0, why: 'Alan Turing and the Bletchley Park team built electromechanical machines to decrypt Enigma.' },
        { q: 'What 1969 network was the early ancestor of today’s internet?', a: ['ARPANET', 'Bluetooth', 'Wi-Fi 6', 'Ethernet 2'], correct: 0, why: 'ARPANET connected research universities using packet switching.' },
        { q: 'Who invented the World Wide Web in 1989?', a: ['Tim Berners-Lee', 'Grace Hopper', 'Linus Torvalds', 'Steve Wozniak'], correct: 0, why: 'Tim Berners-Lee created HTTP, HTML, and the first web browser at CERN.' },
        { q: 'Which ancient cipher shifts every letter by a fixed number of spots?', a: ['Caesar cipher', 'AES-256', 'RSA', 'SHA-256'], correct: 0, why: 'Julius Caesar used a simple substitution shift — easy to break today with brute force.' },
        { q: 'Who coined the term “debugging” after finding a moth in a relay computer?', a: ['Grace Hopper', 'Marie Curie', 'Katherine Johnson', 'Nikola Tesla'], correct: 0, why: 'Rear Admiral Grace Hopper also pioneered early compiler languages like COBOL.' },
        { q: 'What trade network linked East Asia, India, Persia, and Europe?', a: ['Silk Road', 'Panama Canal', 'Pony Express', 'Oregon Trail'], correct: 0, why: 'Merchants moved silk, spices, paper, and ideas across the Silk Road for centuries.' },
        { q: 'What happened in 1969 during the Apollo 11 mission?', a: ['First humans walked on the Moon', 'First satellite launched', 'First email sent', 'Mars rover landed'], correct: 0, why: 'Apollo 11 landed Neil Armstrong and Buzz Aldrin on the lunar surface.' }
    ],
    cyber_basics: [
        { q: 'What do the three letters of the CIA Triad stand for?', a: ['Confidentiality, Integrity, Availability', 'Control, Internet, Access', 'Cyber, Identity, Audit', 'Code, Input, Auth'], correct: 0, why: 'Security protects secrecy (C), accuracy (I), and uptime (A).' },
        { q: 'Which malware locks files and demands money to unlock them?', a: ['Ransomware', 'Adware', 'Cookie', 'Cache'], correct: 0, why: 'Ransomware encrypts data; offline 3-2-1 backups are the best recovery defense.' },
        { q: 'What is the 3-2-1 backup rule?', a: ['3 copies, 2 media types, 1 offsite/offline', '3 passwords, 2 emails, 1 device', '3 firewalls, 2 routers, 1 switch', '3 updates, 2 scans, 1 reboot'], correct: 0, why: 'Offline/offsite copies prevent ransomware from wiping your backups too.' },
        { q: 'What does “Least Privilege” mean?', a: ['Give only the minimum access needed', 'Give everyone admin rights', 'Share one team password', 'Disable all permissions'], correct: 0, why: 'Limiting permissions contains the blast radius if an account is compromised.' },
        { q: 'Why are software security updates (patches) urgent?', a: ['They fix known vulnerabilities attackers exploit', 'They only change button colors', 'They delete all saved files', 'They turn off Wi-Fi'], correct: 0, why: 'Unpatched flaws are one of the fastest ways attackers break in.' },
        { q: 'What is the difference between encryption and hashing?', a: ['Encryption is reversible with a key; hashing is one-way', 'Hashing is always weaker', 'Encryption cannot protect files', 'They are identical'], correct: 0, why: 'Use encryption to protect data you need back; use salted hashing (Argon2) for passwords.' },
        { q: 'What does “Defense in Depth” mean?', a: ['Layering multiple security controls', 'Relying only on antivirus', 'Hiding the router in a closet', 'Blocking all websites'], correct: 0, why: 'If one layer fails (e.g., phishing slips past email), MFA and endpoint tools still stop the breach.' },
        { q: 'What is a “Zero-Day” vulnerability?', a: ['A flaw exploited before a patch exists', 'A virus that deletes zero files', 'A firewall rule set to zero', 'An expired certificate'], correct: 0, why: 'Defenders have “zero days” to patch, so detection and isolation matter most.' },
        { q: 'What core idea drives “Zero Trust” architecture?', a: ['Never trust implicitly — always verify every request', 'Trust every device on office Wi-Fi', 'Remove passwords inside the building', 'Disable encryption internally'], correct: 0, why: 'Zero Trust checks identity, device health, and least privilege on every connection.' },
        { q: 'Which SQL vulnerability happens when raw user input alters a database query?', a: ['SQL Injection', 'DDoS', 'ARP Spoofing', 'Bluejacking'], correct: 0, why: 'Prepared statements / parameterized queries completely stop SQL Injection.' },
        { q: 'What is Cross-Site Scripting (XSS)?', a: ['Injecting malicious scripts into web pages viewed by users', 'Overheating a CPU', 'Stealing a physical laptop', 'Resetting a router'], correct: 0, why: 'Output encoding, safe DOM APIs (textContent), and CSP headers prevent XSS.' },
        { q: 'What is the goal of a DDoS attack?', a: ['Overwhelm a service to break Availability', 'Guess a user’s PIN', 'Decrypt an email', 'Print secret files'], correct: 0, why: 'Distributed Denial of Service floods servers with traffic to knock them offline.' }
    ],
    phishing: [
        { q: 'Which email address is most likely spoofing PayPal?', a: ['security@paypal-verify-now.xyz', 'service@paypal.com', 'help@paypal.com', 'noreply@paypal.com'], correct: 0, why: 'Always read the TRUE domain right before the first slash — not the brand word in a subdomain or prefix.' },
        { q: 'What is “smishing”?', a: ['Phishing sent through SMS text messages', 'Password hashing', 'Bluetooth pairing', 'Server patching'], correct: 0, why: 'Fake parcel delivery or bank alert texts are common smishing lures.' },
        { q: 'What is “vishing”?', a: ['Scams carried out over voice phone calls', 'Visual coding', 'VPN tunneling', 'Video compression'], correct: 0, why: 'Scammers spoof caller ID and pretend to be tech support or banks — hang up and call back officially.' },
        { q: 'What does “SPF: FAIL” on an email alert mean?', a: ['The sender server was not authorized by the domain', 'Your Wi-Fi is fast', 'The email contains a gift card', 'The password is strong'], correct: 0, why: 'SPF, DKIM, and DMARC verify whether an email truly comes from the claimed domain.' },
        { q: 'What is Business Email Compromise (BEC)?', a: ['Impersonating a boss/vendor to divert payments', 'Free newsletter marketing', 'Automatic backup sync', 'TLS certificate renewal'], correct: 0, why: 'Always verify urgent wire/gift-card requests via a separate trusted phone call.' },
        { q: 'Why are random QR codes stuck over parking meters risky (“quishing”)?', a: ['They can silently redirect to fake payment/login pages', 'They drain battery instantly', 'They break your camera lens', 'They reset passwords locally'], correct: 0, why: 'Inspect the decoded URL carefully before tapping or entering payment info.' },
        { q: 'What psychological trigger do most phishing messages abuse?', a: ['Urgency, fear, or curiosity', 'Patience and calm', 'Offline reading', 'Double checking'], correct: 0, why: '“Account suspended in 2 hours!” tries to rush you past rational checks.' },
        { q: 'What is the safest way to check a suspicious bank email?', a: ['Open your browser/app directly instead of clicking its link', 'Click the link to look around', 'Reply with your password', 'Forward it to friends'], correct: 0, why: 'Typing the official address yourself avoids deceptive lookalike links.' },
        { q: 'What does a lookalike Punycode domain (xn--...) try to exploit?', a: ['Visually identical Unicode characters from other alphabets', 'Slow hard drives', 'Router firmware', 'Broken keyboards'], correct: 0, why: 'A Cyrillic “а” looks like Latin “a” — modern URL inspectors flag `xn--` domains.' },
        { q: 'What does HTTPS padlock guarantee on a webpage?', a: ['Traffic is encrypted — NOT that the site is honest!', 'The site cannot be a scam', 'Zero malware exists there', 'The company is verified safe'], correct: 0, why: 'Attackers get free TLS certificates too, so always check the domain name itself.' }
    ],
    passwords: [
        { q: 'Which factor combination offers the strongest everyday sign-in protection?', a: ['Passkey / Hardware FIDO2 key', 'Only a 6-digit PIN', 'SMS code alone', 'Same password everywhere'], correct: 0, why: 'Passkeys bind cryptographically to the real domain — phishing sites cannot replay them.' },
        { q: 'What attack tries leaked username/password pairs across many other websites?', a: ['Credential stuffing', 'Port scanning', 'DNS poisoning', 'Buffer overflow'], correct: 0, why: 'Unique passwords generated in a password manager completely neutralize credential stuffing.' },
        { q: 'What makes a passphrase like “moss-planet-lantern-otter-42!” strong?', a: ['High length & randomness (entropy)', 'It has a dictionary word inside', 'It uses zero symbols', 'It is easy to guess'], correct: 0, why: 'Length multiplies crack time exponentially — 4–5 random words beat a short complex word.' },
        { q: 'Why is a “salt” added before hashing each user’s password?', a: ['Stops attackers from cracking identical passwords together with rainbow tables', 'Makes passwords shorter', 'Sends passwords over HTTP', 'Displays passwords in plain text'], correct: 0, why: 'A unique random salt ensures identical passwords produce totally different hashes.' },
        { q: 'Which algorithm is specifically designed for secure password hashing?', a: ['Argon2 / bcrypt', 'MD5', 'SHA-1', 'Base64'], correct: 0, why: 'MD5 and SHA-1 are far too fast for passwords; Base64 is just encoding, not security!' },
        { q: 'Is Base64 encryption?', a: ['No — it is easily reversible encoding with no key', 'Yes, military-grade', 'Yes, with 256-bit keys', 'Only on Linux'], correct: 0, why: 'Anyone can decode Base64 in one second; never hide secrets with encoding.' },
        { q: 'Why is app-based TOTP (or passkey) safer than SMS 2FA?', a: ['SMS can be intercepted or hijacked via SIM-swapping', 'SMS is too slow to read', 'Apps never use phones', 'SMS requires hardware keys'], correct: 0, why: 'Authenticator apps generate offline codes without relying on phone carriers.' },
        { q: 'What are MFA “recovery codes” for?', a: ['Getting back in if you lose your phone or key', 'Sharing your account publicly', 'Speeding up gaming FPS', 'Disabling antivirus'], correct: 0, why: 'Print or store recovery codes safely offline so you never get locked out.' },
        { q: 'What is “MFA Fatigue” (push bombing)?', a: ['Spamming sign-in prompts until a user accidentally taps Approve', 'Forgetting your username', 'Draining phone battery', 'Locking out a USB drive'], correct: 0, why: 'Never approve unexpected prompts — report them and change your password immediately.' },
        { q: 'What is the #1 rule for using a password manager safely?', a: ['Protect the vault with a long unique master passphrase + strong MFA', 'Write the master password on your monitor', 'Email the vault CSV to yourself', 'Turn off screen lock'], correct: 0, why: 'One strong vault lets every single website have its own unique random secret.' }
    ],
    network: [
        { q: 'Which port is standard for HTTPS (encrypted web traffic)?', a: ['443', '80', '21', '23'], correct: 0, why: 'Port 443 carries HTTP over TLS; port 80 is plaintext HTTP.' },
        { q: 'What job does DNS perform?', a: ['Translates domain names like cybercritters.net into IP addresses', 'Encrypts hard drives', 'Blocks spam popups', 'Manages RAM'], correct: 0, why: 'DNS is the phonebook of the internet.' },
        { q: 'Why should Telnet (port 23) never be used on real networks?', a: ['It sends usernames and passwords in cleartext', 'It only supports IPv6', 'It uses too much RAM', 'It requires passkeys'], correct: 0, why: 'Use encrypted SSH (port 22) instead of Telnet.' },
        { q: 'Which port is Windows SMB file sharing — dangerous to expose online?', a: ['445', '53', '587', '993'], correct: 0, why: 'Exposed SMB (445) has fueled major ransomware worms like WannaCry.' },
        { q: 'What is the main difference between TCP and UDP?', a: ['TCP confirms reliable delivery; UDP is fast & connectionless', 'UDP encrypts everything', 'TCP only carries video', 'They are identical'], correct: 0, why: 'Web/SSH/email use TCP; live voice, DNS queries, and fast games often use UDP.' },
        { q: 'How many usable host addresses are in a /24 IPv4 subnet?', a: ['254', '256', '128', '512'], correct: 0, why: '256 total addresses minus the Network ID (.0) and Broadcast (.255) = 254 usable hosts.' },
        { q: 'What does a Firewall do?', a: ['Filters incoming/outgoing network traffic by policy rules', 'Increases monitor brightness', 'Compresses ZIP files', 'Speeds up batteries'], correct: 0, why: 'Firewalls block unwanted ports and allow only authorized traffic.' },
        { q: 'Which DNS record handles incoming email routing?', a: ['MX', 'A', 'AAAA', 'PTR'], correct: 0, why: 'A = IPv4, AAAA = IPv6, MX = Mail Exchanger, TXT = SPF/DMARC verification.' },
        { q: 'What is a VPN primarily useful for on untrusted public Wi-Fi?', a: ['Creating an encrypted tunnel between your device and the VPN server', 'Making you completely anonymous forever', 'Replacing antivirus software', 'Making passwords unnecessary'], correct: 0, why: 'A VPN shields traffic from local café snoops, though it does not stop phishing.' },
        { q: 'How many layers are in the OSI Networking Model?', a: ['7', '3', '5', '12'], correct: 0, why: 'Physical, Data Link, Network, Transport, Session, Presentation, Application.' },
        { q: 'Which HTTP status code means “Rate limited — too many requests”?', a: ['429', '200', '301', '404'], correct: 0, why: '429 protects login forms and APIs from automated brute-force bursts.' },
        { q: 'Which database/cache port is risky if left unauthenticated on the public internet?', a: ['6379 (Redis)', '443 (HTTPS)', '587 (SMTP/TLS)', '993 (IMAPS)'], correct: 0, why: 'Unauthenticated Redis (6379) is scanned relentlessly by botnets.' }
    ],
    privacy: [
        { q: 'What is “social engineering”?', a: ['Manipulating people into handing over access or info', 'Building social media sites', 'Designing network cables', 'Sorting spreadsheets'], correct: 0, why: 'Humans are targeted with trust, urgency, or impersonation tricks.' },
        { q: 'What is “tailgating” in physical security?', a: ['Following an authorized person through a locked door', 'Sending junk email', 'Cracking Wi-Fi keys', 'Installing cookies'], correct: 0, why: 'Politely ask visitors to badge in themselves or check in at reception.' },
        { q: 'Why should you avoid plugging unknown found USB drives into your PC?', a: ['They can carry malware or emulate a keyboard to type commands', 'They erase monitor colors', 'They break Wi-Fi antennas', 'Nothing bad can happen'], correct: 0, why: 'USB drop attacks (“baiting”) prey on curiosity — turn found drives in to IT safely.' },
        { q: 'What does an app requesting “Contacts + Mic + Location” when it is just a flashlight signal?', a: ['Excessive permissions / potential data harvesting', 'High battery health', 'Better LED brightness', 'Official certification'], correct: 0, why: 'Grant only the permissions a feature genuinely needs — “While Using” beats “Always”.' },
        { q: 'What do third-party tracking cookies and browser fingerprinting do?', a: ['Track activity across websites to build ad/behavior profiles', 'Encrypt your hard drive', 'Patch your browser', 'Stop phishing links'], correct: 0, why: 'Keep browser tracking protection on and install only trusted extensions.' },
        { q: 'Why is sharing a photo of your boarding pass or school/home badge risky?', a: ['Barcodes and badges leak private IDs, addresses, and travel details', 'It lowers photo quality', 'Phones ban barcodes', 'Wi-Fi stops working'], correct: 0, why: 'Check the background for keys, addresses, screen passwords, and QR codes before posting.' },
        { q: 'What should you do when connecting on airport/café Wi-Fi?', a: ['Verify the real SSID, prefer HTTPS/VPN, avoid sensitive tasks without encryption', 'Connect to any open “FREE_WIFI” hotspot', 'Disable firewall temporarily', 'Share folders publicly'], correct: 0, why: 'Attackers run “Evil Twin” hotspots with similar names to intercept unencrypted traffic.' },
        { q: 'What does “Private / Incognito” browsing mode actually hide?', a: ['Local history/cookies on your device — NOT from your ISP or websites', 'Everything from everyone worldwide', 'Malware downloads', 'Your IP address'], correct: 0, why: 'Incognito only keeps the session out of your local browser history.' },
        { q: 'What is “pretexting”?', a: ['Inventing a believable story (fake IT tech, landlord) to steal data', 'Pre-warming a laptop', 'Writing HTML tags', 'Deleting cache'], correct: 0, why: 'Always verify identity through an independent official contact channel.' },
        { q: 'What simple habit protects your laptop every time you walk away?', a: ['Lock the screen (Win+L / Ctrl+Cmd+Q)', 'Turn down brightness', 'Close one browser tab', 'Unplug the mouse'], correct: 0, why: 'Physical access lets someone grab files or install persistence in seconds.' }
    ],
    linux: [
        { q: 'Which command lists ALL files including hidden dotfiles with permissions?', a: ['ls -la', 'cd ..', 'mkdir', 'echo hi'], correct: 0, why: '-a reveals dotfiles (like .ssh) and -l prints owner, group, size, and mode bits.' },
        { q: 'What does `chmod 600 id_ed25519` enforce on an SSH private key?', a: ['Only owner can read & write; zero access for group/others', 'Everyone can run it', 'Public write access', 'Deletes the file'], correct: 0, why: 'SSH refuses private keys that are readable by anyone else!' },
        { q: 'What is the numeric permission for `rwxr-xr-x`?', a: ['755', '644', '777', '600'], correct: 0, why: 'r=4, w=2, x=1 → Owner 4+2+1=7, Group 4+1=5, Public 4+1=5.' },
        { q: 'Why is `chmod 777` dangerous on shared servers?', a: ['Any user or process can read, modify, or execute the file', 'It encrypts the disk', 'It turns off SSH', 'It uses zero disk space'], correct: 0, why: 'Always use the strictest mode that still lets the app work (644 web files, 755 scripts).' },
        { q: 'Which command searches inside files for a text pattern?', a: ['grep -rn', 'rm -rf', 'ping', 'uptime'], correct: 0, why: 'grep is indispensable for hunting failed logins, IPs, or errors in huge logs.' },
        { q: 'Which modern Linux command displays listening TCP/UDP sockets & ports?', a: ['ss -tulnp', 'cat /tmp', 'touch port', 'cp -r'], correct: 0, why: 'Checking listening ports quickly reveals unexpected services or backdoors.' },
        { q: 'Which command computes a file’s SHA-256 fingerprint to verify integrity?', a: ['sha256sum file', 'ls file', 'mv file', 'nano file'], correct: 0, why: 'Comparing checksums proves a downloaded installer wasn’t tampered with.' },
        { q: 'What are the 6 steps of the PICERL Incident Response lifecycle?', a: ['Preparation, Identification, Containment, Eradication, Recovery, Lessons Learned', 'Ping, Install, Copy, Erase, Reboot, Leave', 'Patch, Ignore, Close, Email, Run, Log', 'Plan, Input, Code, Edit, Read, Link'], correct: 0, why: 'Preparation before an attack and Lessons Learned afterward keep teams improving.' },
        { q: 'Which file holds local user account entries on Linux?', a: ['/etc/passwd', '/etc/hostname', '/boot/efi', '/tmp/users'], correct: 0, why: 'Account metadata lives in /etc/passwd; hashed passwords live in restricted /etc/shadow.' },
        { q: 'What does `curl -I https://example.com` fetch?', a: ['Only the HTTP response headers (great for checking CSP/HSTS)', 'The full video file', 'Your BIOS firmware', 'The server’s SSH key'], correct: 0, why: 'Quickly auditing security headers confirms HTTPS redirects, CSP, and HSTS.' }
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
    'Verify urgent payment messages by phone first.'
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

const FIELD_GUIDE = [
    { id: 'c1', cat: 'Cybersecurity', title: 'CIA Triad', summary: 'Confidentiality (keep secret), Integrity (keep unaltered), Availability (keep reachable). Every control maps to at least one pillar.' },
    { id: 'c2', cat: 'Cybersecurity', title: 'Zero Trust', summary: 'Never trust implicitly by network location. Verify identity, device health, and least-privilege access on every request.' },
    { id: 'c3', cat: 'Cybersecurity', title: 'Least Privilege', summary: 'Grant users and programs only the minimum permissions needed to finish a job — dramatically shrinks breach impact.' },
    { id: 'c4', cat: 'Cybersecurity', title: 'Defense in Depth', summary: 'Stack independent layers (email filter → awareness → MFA → EDR → firewall → offline backups) so one failure isn’t fatal.' },
    { id: 'c5', cat: 'Cybersecurity', title: '3-2-1 Backup Rule', summary: 'Keep 3 copies of important data on 2 different media types, with 1 copy offline or offsite against ransomware.' },
    { id: 'c6', cat: 'Cybersecurity', title: 'Encryption vs Hashing', summary: 'Encryption (AES-256) locks data to unlock later with a key. Hashing (SHA-256, Argon2) creates a one-way fingerprint.' },
    { id: 'c7', cat: 'Cybersecurity', title: 'Encoding ≠ Encryption', summary: 'Base64 and Hex only change representation with NO key. Anyone can decode them instantly — never hide secrets in Base64.' },
    { id: 'c8', cat: 'Cybersecurity', title: 'Symmetric vs Asymmetric', summary: 'Symmetric uses 1 shared key (fast, bulk data). Asymmetric uses a public/private keypair (key exchange, signatures).' },
    { id: 'c9', cat: 'Cybersecurity', title: 'Salted Password Hashing', summary: 'Adding a unique random salt per account before Argon2/bcrypt stops attackers from cracking matching passwords at once.' },
    { id: 'c10', cat: 'Cybersecurity', title: 'Passkeys & FIDO2', summary: 'Origin-bound cryptographic logins that cannot be phished or replayed on lookalike websites.' },
    { id: 'c11', cat: 'Cybersecurity', title: 'Ransomware', summary: 'Malware that encrypts files and demands payment. Defend with patching, phishing resistance, segmentation, and offline backups.' },
    { id: 'c12', cat: 'Cybersecurity', title: 'SQL Injection (SQLi)', summary: 'Untrusted input alters a database query. Fix permanently with parameterized queries / prepared statements.' },
    { id: 'c13', cat: 'Cybersecurity', title: 'Cross-Site Scripting (XSS)', summary: 'Attackers inject script into pages viewed by users. Defend with textContent, escaping, and strict Content-Security-Policy.' },
    { id: 'c14', cat: 'Cybersecurity', title: 'CSRF', summary: 'Tricks a logged-in browser into sending an unwanted action. Stop with SameSite cookies and anti-CSRF tokens.' },
    { id: 'c15', cat: 'Cybersecurity', title: 'Zero-Day Flaw', summary: 'A vulnerability discovered or exploited before a vendor patch is released. Mitigate via monitoring and isolation.' },
    { id: 'c16', cat: 'Cybersecurity', title: 'SPF / DKIM / DMARC', summary: 'Email DNS standards that prove which servers may send mail (SPF), sign integrity (DKIM), and tell receivers what to block (DMARC).' },
    { id: 'c17', cat: 'Cybersecurity', title: 'PICERL Incident Response', summary: 'Preparation → Identification → Containment → Eradication → Recovery → Lessons Learned.' },
    { id: 'c18', cat: 'Cybersecurity', title: 'chmod Cheat Sheet', summary: 'r=4 w=2 x=1. 600 = SSH keys (owner RW). 644 = web files. 755 = scripts/dirs. Avoid 777!' },
    { id: 'n1', cat: 'Networking', title: 'OSI 7 Layers', summary: 'Please Do Not Throw Sausage Pizza Away: Physical, Data Link, Network, Transport, Session, Presentation, Application.' },
    { id: 'n2', cat: 'Networking', title: 'TCP vs UDP', summary: 'TCP uses handshakes/ACKs for reliability (HTTP, SSH). UDP skips handshakes for speed (DNS, VoIP, gaming).' },
    { id: 'n3', cat: 'Networking', title: 'Ports 21 / 22 / 23', summary: '21 FTP (cleartext!), 22 SSH/SFTP (encrypted!), 23 Telnet (cleartext — retire immediately!).' },
    { id: 'n4', cat: 'Networking', title: 'Ports 80 / 443', summary: '80 plaintext HTTP (redirect!). 443 HTTPS encrypted with TLS.' },
    { id: 'n5', cat: 'Networking', title: 'Ports 445 / 3389 / 6379', summary: 'SMB (445), RDP (3389), Redis (6379) — top internet scanner targets. Never expose raw without VPN/MFA!' },
    { id: 'n6', cat: 'Networking', title: 'Mail Ports 587 / 993', summary: '587 = authenticated encrypted SMTP submission. 993 = IMAPS encrypted inbox retrieval.' },
    { id: 'n7', cat: 'Networking', title: 'DNS Records', summary: 'A (IPv4), AAAA (IPv6), CNAME (alias), MX (mail server), NS (nameserver), TXT (SPF/DMARC proof).' },
    { id: 'n8', cat: 'Networking', title: 'Subnetting /24 vs /26', summary: '/24 = 254 usable hosts (255.255.255.0). /26 = 62 usable hosts. /30 = 2 usable hosts (point-to-point link).' },
    { id: 'n9', cat: 'Networking', title: 'HTTP Status Codes', summary: '2xx OK · 3xx Redirect · 401 Auth needed · 403 Forbidden · 404 Not Found · 429 Rate limited · 5xx Server error.' },
    { id: 'n10', cat: 'Networking', title: 'Security Headers', summary: 'HSTS enforces HTTPS; CSP stops injected scripts; X-Content-Type-Options blocks MIME sniffing; X-Frame-Options stops clickjacking.' },
    { id: 'n11', cat: 'Networking', title: 'NAT & Firewalls', summary: 'NAT lets private LAN IPs share one public IP; firewalls permit only explicitly needed ports and protocols.' },
    { id: 'n12', cat: 'Networking', title: 'TLS Handshake', summary: 'Verifies server certificate, agrees on cipher suite, exchanges ephemeral keys, then encrypts HTTP traffic with AES/ChaCha20.' },
    { id: 'm1', cat: 'Math & Logic', title: 'Order of Ops (PEMDAS)', summary: 'Parentheses → Exponents → Multiply/Divide (left to right) → Add/Subtract (left to right).' },
    { id: 'm2', cat: 'Math & Logic', title: 'Fractions ↔ Percents', summary: '1/2 = 0.5 = 50% · 1/4 = 0.25 = 25% · 1/5 = 0.2 = 20% · 3/4 = 0.75 = 75%.' },
    { id: 'm3', cat: 'Math & Logic', title: 'Prime Numbers', summary: 'Integers >1 divisible only by 1 and themselves: 2, 3, 5, 7, 11, 13, 17, 19… Huge primes power RSA cryptography!' },
    { id: 'm4', cat: 'Math & Logic', title: 'Area & Perimeter', summary: 'Rectangle area = w × h; perimeter = 2(w + h). Triangle area = ½ × base × height.' },
    { id: 'm5', cat: 'Math & Logic', title: 'Binary Place Values', summary: '8 bits = 1 byte: 128 · 64 · 32 · 16 · 8 · 4 · 2 · 1. Max value 11111111 = 255.' },
    { id: 'm6', cat: 'Math & Logic', title: 'Hexadecimal (Base 16)', summary: 'Uses 0–9 and A–F (10–15). One hex digit = 4 bits; two hex digits (FF) = 255 = 1 byte.' },
    { id: 'm7', cat: 'Math & Logic', title: 'AND / OR / NOT Gates', summary: 'AND = 1 only if both are 1. OR = 1 if either is 1. NOT flips 0 ↔ 1.' },
    { id: 'm8', cat: 'Math & Logic', title: 'XOR Gate', summary: 'Outputs 1 only when inputs differ. Used heavily in stream ciphers, OTPs, and RAID parity!' },
    { id: 'm9', cat: 'Math & Logic', title: 'Entropy Formula', summary: 'Password bits ≈ length × log₂(poolSize). Every +1 bit doubles the guesses needed to brute-force!' },
    { id: 'm10', cat: 'Math & Logic', title: 'Logarithm Intuition', summary: 'log₂(N) answers “how many times do you double 1 to reach N?” log₂(256) = 8 bits.' },
    { id: 's1', cat: 'Science', title: 'Water Cycle', summary: 'Evaporation (liquid→vapor) → Condensation (vapor→clouds) → Precipitation (rain/snow) → Collection.' },
    { id: 's2', cat: 'Science', title: 'Photosynthesis', summary: '6CO₂ + 6H₂O + Sunlight → Glucose + 6O₂. Plants feed themselves and release oxygen we breathe.' },
    { id: 's3', cat: 'Science', title: 'Solar System Order', summary: 'Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus, Neptune (4 rocky inner + 4 giant outer).' },
    { id: 's4', cat: 'Science', title: 'Newton’s 3 Laws', summary: '1) Inertia · 2) F = m × a · 3) Every action has an equal and opposite reaction.' },
    { id: 's5', cat: 'Science', title: 'Speed of Light', summary: 'c ≈ 300,000 km/s in vacuum. Fiber-optic cables guide laser pulses around Earth in milliseconds.' },
    { id: 's6', cat: 'Science', title: 'Atom Basics', summary: 'Protons (+), Neutrons (0) in nucleus; Electrons (−) orbiting outside. Atomic number = proton count.' },
    { id: 's7', cat: 'Science', title: 'States of Matter', summary: 'Solid (fixed shape), Liquid (fixed volume), Gas (fills container), Plasma (ionized gas in stars).' },
    { id: 's8', cat: 'Science', title: 'Electricity: V = I × R', summary: 'Ohm’s Law: Voltage (push) = Current (flow in amps) × Resistance (opposition in ohms).' },
    { id: 's9', cat: 'Science', title: 'Simple Machines', summary: 'Lever, inclined plane, wedge, screw, wheel & axle, pulley — trade distance for reduced force.' },
    { id: 's10', cat: 'Science', title: 'CPU vs RAM vs SSD', summary: 'CPU executes instructions, RAM holds fast active workspace (volatile), SSD stores files long-term.' },
    { id: 'h1', cat: 'History & Tech', title: 'Giza Pyramids (~2560 BCE)', summary: 'Monumental stone tombs built by ancient Egyptians without modern cranes.' },
    { id: 'h2', cat: 'History & Tech', title: 'Printing Press (~1440)', summary: 'Movable type multiplied book production and sparked rapid spread of science and literacy.' },
    { id: 'h3', cat: 'History & Tech', title: 'Ada Lovelace (1843)', summary: 'Published the first computer algorithm and envisioned computers creating music and symbols.' },
    { id: 'h4', cat: 'History & Tech', title: 'Alan Turing (1936–1945)', summary: 'Laid theoretical computer science foundations and helped crack the WWII Enigma cipher.' },
    { id: 'h5', cat: 'History & Tech', title: 'Grace Hopper (1947+)', summary: 'Popularized “debugging” and built early compilers that made programming human-readable.' },
    { id: 'h6', cat: 'History & Tech', title: 'ARPANET (1969)', summary: 'First packet-switched network linking universities — direct ancestor of the internet.' },
    { id: 'h7', cat: 'History & Tech', title: 'Apollo 11 (1969)', summary: 'Neil Armstrong and Buzz Aldrin walked on the Moon using a 72 KB guidance computer!' },
    { id: 'h8', cat: 'History & Tech', title: 'World Wide Web (1989)', summary: 'Tim Berners-Lee invented HTTP, HTML, and URLs to share research documents globally.' },
    { id: 'r1', cat: 'Reading', title: 'SIFT Fact-Check Method', summary: 'Stop · Investigate the source · Find better coverage · Trace claims to the original quote.' },
    { id: 'r2', cat: 'Reading', title: 'Fact vs Opinion', summary: 'A fact can be verified with evidence; an opinion expresses a personal belief, taste, or judgment.' },
    { id: 'r3', cat: 'Reading', title: 'Main Idea + Details', summary: 'Ask: “What is the one sentence the author most wants me to remember?” Details back it up.' },
    { id: 'r4', cat: 'Reading', title: 'Common Cyber Prefixes', summary: 'cyb- (control/digital), crypt- (hidden), anti- (against), multi- (many), proto- (first), pseudo- (fake).' },
    { id: 'r5', cat: 'Reading', title: 'Parts of Speech', summary: 'Noun (thing), Verb (action), Adjective (describes noun), Adverb (describes verb/how).' },
    { id: 'r6', cat: 'Reading', title: 'Context Clues', summary: 'Check the sentence before and after an unknown word for definitions, contrasts, or examples.' }
];

const GUIDE_CATS = ['All', 'Cybersecurity', 'Networking', 'Math & Logic', 'Science', 'History & Tech', 'Reading'];
const LEVELS = ['Sprout', 'Explorer', 'Trailblazer'];
const DICE_WORDS = ['moss', 'planet', 'lantern', 'otter', 'creek', 'cipher', 'pine', 'beacon', 'quartz', 'comet', 'maple', 'harbor', 'shield', 'orbit', 'meadow', 'ridge'];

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
        ALL_TRACK_IDS.forEach((id) => {
            tracks[id] = Number.isFinite(p.tracks && p.tracks[id]) ? Math.max(0, p.tracks[id]) : 0;
        });
        const mastered = Array.isArray(p.mastered) ? p.mastered.filter((x) => typeof x === 'string') : [];
        const reviewTracks = (p.reviewTracks && typeof p.reviewTracks === 'object') ? p.reviewTracks : {};
        return {
            points: Number.isFinite(p.points) ? Math.max(0, p.points) : 0,
            level: LEVELS.includes(p.level) ? p.level : LEVELS[0],
            tracks,
            mastered,
            reviewTracks,
            lastTrack: ALL_TRACK_IDS.includes(p.lastTrack) ? p.lastTrack : 'phishing'
        };
    } catch (e) {
        const tracks = {}; ALL_TRACK_IDS.forEach((id) => { tracks[id] = 0; });
        return { points: 0, level: LEVELS[0], tracks, mastered: [], reviewTracks: {}, lastTrack: 'phishing' };
    }
};

const make = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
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
    const head = make('header', 'pc-academy-header');
    const brand = make('div', 'pc-academy-brand');
    brand.append(make('span', 'pc-academy-mascot', '🐾'));
    const name = make('div');
    name.append(make('strong', '', 'CyberCritter Academy'), make('span', '', '14 learning pathways · Interactive labs · Mastery & Iggy rewards'));
    brand.append(name);
    const levelWrap = make('label', 'pc-academy-level-wrap', 'Challenge');
    const level = document.createElement('select'); level.className = 'pc-in pc-academy-level';
    LEVELS.forEach((label) => {
        const option = document.createElement('option');
        option.value = label; option.textContent = label; level.appendChild(option);
    });
    const state = readProgress(); level.value = state.level;
    levelWrap.appendChild(level);
    head.append(brand, levelWrap);

    const stats = make('div', 'pc-academy-stats');
    const content = make('div', 'pc-academy-content');
    root.append(head, stats, content);

    let active = null, homeTab = 'all', round = 0, quizQuestion = null, answered = false;
    let timerStart = 0, typingPhrase = '', memory = null, drawEngine = null;
    const clearMemoryTimer = () => {
        if (memory && memory.timer) clearTimeout(memory.timer);
        memory = null;
    };

    const getTrack = (id) => TRACKS.find((t) => t.id === id) || CYBER_TRACKS.find((t) => t.id === id) || TRACKS[0];
    const saveState = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (e) {} };
    const getRank = (pts) => {
        let cur = RANKS[0];
        for (const r of RANKS) if (pts >= r.min) cur = r;
        return cur;
    };

    const sync = () => {
        stats.innerHTML = '';
        const coreDone = TRACKS.reduce((n, t) => n + (state.tracks[t.id] > 0 ? 1 : 0), 0);
        const cyberDone = CYBER_TRACKS.reduce((n, t) => n + (state.tracks[t.id] > 0 ? 1 : 0), 0);
        const masteredCnt = state.mastered.length;
        const rank = getRank(state.points);
        const badgeCount = BADGES.filter((b) => b.check(state)).length;
        [
            ['🎖️', rank.title],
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
        if (state.reviewTracks && state.reviewTracks[track] > 0) {
            state.reviewTracks[track] = Math.max(0, state.reviewTracks[track] - 1);
        }
        sync();
    };
    const markReview = (track) => {
        if (!state.reviewTracks) state.reviewTracks = {};
        state.reviewTracks[track] = (state.reviewTracks[track] || 0) + 1;
        state.lastTrack = track;
        saveState();
    };

    const button = (label, fn, cls) => {
        const b = make('button', cls || 'pc-academy-btn', label);
        b.type = 'button'; b.addEventListener('click', fn); return b;
    };

    const renderFieldGuideInline = (host, presetCat, compactMode) => {
        let selCat = presetCat || 'All', query = '';
        const wrap = make('div', 'pc-academy-guide');
        const bar = make('div', 'pc-academy-guide-bar');
        const search = document.createElement('input');
        search.className = 'pc-in pc-academy-guide-search';
        search.setAttribute('aria-label', 'Search study cards');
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
            pills.querySelectorAll('button').forEach((b) => {
                const on = b.dataset.cat === selCat;
                b.classList.toggle('on', on);
                b.setAttribute('aria-pressed', String(on));
            });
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
                mark.disabled = isDone;
                foot.appendChild(mark);
                card.append(top, make('p', '', item.summary), foot);
                list.appendChild(card);
            });
        };
        GUIDE_CATS.concat(['To Review']).forEach((c) => {
            const b = button(c, () => { selCat = c; paint(); }, 'pc-academy-tab');
            b.dataset.cat = c; pills.appendChild(b);
        });
        search.addEventListener('input', () => { query = search.value; paint(); });
        paint();
        host.appendChild(wrap);
    };

    const renderCoreLessons = (host, trackId) => {
        const list = CORE_LESSONS[trackId] || [];
        if (!list.length) return;
        const tr = getTrack(trackId);
        const sec = make('div', 'pc-academy-lessons');
        sec.style.setProperty('--track-color', tr.color);
        const doneCount = list.filter((l) => state.mastered.includes(l.id)).length;
        const hd = make('div', 'pc-academy-lessons-head');
        hd.append(make('span', '', '📘 MINI-LESSONS & STUDY NOTES (' + doneCount + '/' + list.length + ')'));
        const grid = make('div', 'pc-academy-lesson-grid');
        list.forEach((l) => {
            const done = state.mastered.includes(l.id);
            const card = make('article', 'pc-academy-lesson' + (done ? ' is-done' : ''));
            card.append(
                make('strong', '', l.title),
                make('p', '', l.concept),
                make('div', 'pc-academy-lesson-ex', l.example),
                make('div', 'pc-academy-lesson-tip', '💡 ' + l.tip)
            );
            const foot = make('div', 'pc-academy-gcard-foot');
            const b = button(done ? '✓ Learned' : 'Mark learned (+XP)', () => {
                if (!state.mastered.includes(l.id)) {
                    state.mastered.push(l.id);
                    if (state.mastered.filter((x) => x.startsWith('l')).length % 2 === 0) state.points += 5;
                    sync();
                    sec.replaceWith((() => { const h = document.createElement('div'); renderCoreLessons(h, trackId); return h.firstElementChild; })());
                }
            }, 'pc-academy-gbtn');
            b.disabled = done;
            foot.appendChild(b); card.appendChild(foot); grid.appendChild(card);
        });
        sec.append(hd, grid); host.appendChild(sec);
    };

    // Interactive Password Strength, Entropy & MFA Lab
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
        input.className = 'pc-in pc-academy-pw-input';
        input.type = 'text';
        input.placeholder = 'Try typing e.g. dog123 or moss-planet-lantern-otter-42!';
        input.setAttribute('aria-label', 'Test password phrase');
        const meter = make('div', 'pc-academy-pw-meter');
        const fill = document.createElement('i'); meter.appendChild(fill);
        const readout = make('div', 'pc-academy-pw-stats'); readout.setAttribute('aria-live', 'polite');
        const checks = make('ul', 'pc-academy-pw-checks');
        const mfaBox = make('div', 'pc-academy-mfa-row');
        const mfaSelect = document.createElement('select');
        mfaSelect.className = 'pc-in';
        mfaSelect.setAttribute('aria-label', 'Choose sign-in factor');
        [['none', 'Password only (vulnerable to leaks)'], ['sms', 'Password + SMS 2FA (better, SIM-swap risk)'], ['totp', 'Password + Authenticator TOTP (strong!)'], ['passkey', 'Passkey / Hardware FIDO2 (phishing-resistant!)']].forEach(([v, lbl]) => {
            const o = document.createElement('option'); o.value = v; o.textContent = lbl; mfaSelect.appendChild(o);
        });
        mfaSelect.value = 'totp';
        mfaBox.append(make('strong', '', '2FA / Sign-in layer: '), mfaSelect);
        const fb = make('div', 'pc-academy-feedback'); fb.setAttribute('aria-live', 'polite');

        const evaluate = () => {
            const val = input.value;
            let pool = 0;
            if (/[a-z]/.test(val)) pool += 26;
            if (/[A-Z]/.test(val)) pool += 26;
            if (/\d/.test(val)) pool += 10;
            if (/[^a-zA-Z0-9]/.test(val)) pool += 32;
            const bits = val.length && pool ? Math.round(val.length * Math.log2(pool)) : 0;
            const common = /^(123|password|qwerty|abc|letmein|admin|dog|cat)/i.test(val);
            const effBits = common ? Math.min(bits, 22) : bits;
            const pct = Math.min(100, Math.round((effBits / 90) * 100));
            fill.style.width = pct + '%';
            fill.style.background = effBits >= 72 ? '#10b981' : effBits >= 48 ? '#f59e0b' : '#ef4444';
            const guesses = Math.pow(2, Math.min(effBits, 100));
            const secs = guesses / 1e10; // 10B guesses/sec offline GPU estimate
            const crack = !val ? '—' : secs < 1 ? 'Instant!' : secs < 60 ? Math.round(secs) + ' sec'
                : secs < 3600 ? Math.round(secs / 60) + ' min' : secs < 86400 ? Math.round(secs / 3600) + ' hrs'
                : secs < 31536000 ? Math.round(secs / 86400) + ' days' : secs < 3.15e10 ? Math.round(secs / 31536000) + ' yrs' : 'Centuries+';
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
            } else if (val.length > 0) {
                showFeedback(fb, false, 'Tip: Aim for 14+ characters (4+ random words) and pick TOTP or Passkey MFA above.');
            }
        };
        const genBtn = button('🎲 Generate Random Passphrase', () => {
            const picks = shuffle(DICE_WORDS).slice(0, 4);
            input.value = picks.join('-') + '-' + (10 + Math.floor(Math.random() * 89)) + '!';
            evaluate();
        }, 'pc-academy-btn');
        input.addEventListener('input', evaluate);
        mfaSelect.addEventListener('change', evaluate);
        stage.append(input, meter, readout, mfaBox, checks, genBtn, fb);
        evaluate();
        content.replaceChildren(); backBar(track); content.appendChild(stage);
    };

    // Real-World Digital Safety Decision Scenarios
    const startScenarioLab = (trackId) => {
        const track = getTrack(trackId || 'privacy');
        let idx = 0, locked = false;
        const stage = make('section', 'pc-academy-activity');
        const render = () => {
            locked = false;
            const sc = SCENARIOS[idx % SCENARIOS.length];
            stage.replaceChildren(
                make('span', 'pc-academy-eyebrow', 'REAL-WORLD DECISION MISSION · ' + (idx + 1) + '/' + SCENARIOS.length),
                make('h2', 'pc-academy-question', sc.title),
                make('p', 'pc-academy-story-text', sc.prompt)
            );
            const ch = make('div', 'pc-academy-choices');
            const fb = make('div', 'pc-academy-feedback'); fb.setAttribute('aria-live', 'polite');
            const next = button(idx + 1 < SCENARIOS.length ? 'Next scenario →' : 'Play again →', () => { idx = (idx + 1) % SCENARIOS.length; render(); }, 'pc-academy-btn pc-academy-next');
            next.hidden = true;
            shuffle(sc.options).forEach((opt) => {
                ch.appendChild(button(opt.text, () => {
                    if (locked) return; locked = true;
                    if (opt.ok) addReward(sc.track); else markReview(sc.track);
                    showFeedback(fb, opt.ok, (opt.ok ? 'Smart call! ' : 'Risky choice! ') + opt.why);
                    ch.querySelectorAll('button').forEach((b) => { b.disabled = true; });
                    next.hidden = false;
                }, 'pc-academy-choice'));
            });
            stage.append(ch, fb, next);
            content.replaceChildren(); backBar(track); content.appendChild(stage);
        };
        render();
    };

    const runMiniQuiz = (trackId, bankKey, heading) => {
        const track = getTrack(trackId), bank = EXTRA_QUIZ_BANKS[bankKey] || [];
        let qi = 0, locked = false;
        const stage = make('section', 'pc-academy-activity');
        const render = () => {
            locked = false;
            const orig = bank[qi % bank.length];
            const ans = shuffle(orig.a), correctIdx = ans.indexOf(orig.a[orig.correct]);
            stage.replaceChildren(
                make('span', 'pc-academy-eyebrow', heading + ' · ' + ((qi % bank.length) + 1) + '/' + bank.length),
                make('h2', 'pc-academy-question', orig.q)
            );
            const ch = make('div', 'pc-academy-choices');
            const fb = make('div', 'pc-academy-feedback'); fb.setAttribute('aria-live', 'polite');
            const nxt = button('Next question →', () => { qi++; render(); }, 'pc-academy-btn pc-academy-next'); nxt.hidden = true;
            ans.forEach((opt, i) => {
                ch.appendChild(button(opt, () => {
                    if (locked) return; locked = true;
                    const ok = i === correctIdx;
                    if (ok) addReward(trackId); else markReview(trackId);
                    showFeedback(fb, ok, (ok ? 'That’s right! ' : 'Good try! ') + orig.why);
                    ch.querySelectorAll('button').forEach((x) => { x.disabled = true; });
                    nxt.hidden = false;
                }, 'pc-academy-choice'));
            });
            stage.append(ch, fb, nxt);
            content.replaceChildren(); backBar(track); content.appendChild(stage);
        };
        render();
    };

    const startCircuitLab = () => {
        const track = getTrack('science');
        let volts = 9, ohms = 3, earned = false;
        const stage = make('section', 'pc-academy-activity');
        stage.append(
            make('span', 'pc-academy-eyebrow', 'OHM’S LAW INTERACTIVE LAB'),
            make('h2', 'pc-academy-question', 'Experiment with Voltage, Resistance & Current (I = V ÷ R)'),
            make('p', 'pc-academy-reading-intro', 'Adjust battery voltage and resistor ohms to power the LED safely without burning it out!')
        );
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
            const amps = volts / ohms;
            vLbl.firstChild.textContent = 'Voltage: ' + volts + ' V';
            rLbl.firstChild.textContent = 'Resistance: ' + ohms + ' Ω';
            const glow = Math.min(1, amps / 3);
            bulb.style.boxShadow = '0 0 ' + Math.round(glow * 24) + 'px rgba(254,240,138,' + glow.toFixed(2) + ')';
            bulb.textContent = (amps > 4 ? '⚠️ HOT!' : amps >= 1 ? '💡 BRIGHT' : '🕯️ DIM') + '\nI = ' + amps.toFixed(2) + ' A';
            if (amps >= 1.5 && amps <= 3.5) {
                if (!earned) { earned = true; addReward('science'); }
                showFeedback(fb, true, 'Sweet spot! ' + volts + 'V ÷ ' + ohms + 'Ω = ' + amps.toFixed(2) + 'A lights the LED brightly and safely.');
            } else if (amps > 4) showFeedback(fb, false, 'Too much current (' + amps.toFixed(2) + 'A)! Raise resistance or lower voltage.');
            else showFeedback(fb, false, 'Low current (' + amps.toFixed(2) + 'A). Try increasing voltage or lowering resistance.');
        };
        vIn.oninput = upd; rIn.oninput = upd; upd();
        stage.append(box, fb); renderCoreLessons(stage, 'science');
        content.replaceChildren(); backBar(track); content.appendChild(stage);
    };

    const showHome = (tab) => {
        clearMemoryTimer();
        if (tab) homeTab = tab;
        active = null; round = 0; content.replaceChildren();
        const welcome = make('div', 'pc-academy-welcome');

        const tabs = make('div', 'pc-academy-tabs');
        tabs.setAttribute('role', 'tablist');
        tabs.setAttribute('aria-label', 'Academy navigation');
        [
            ['all', '🏠 Dashboard'],
            ['core', '🎓 Core (8)'],
            ['cyber', '🛡️ Cyber (6)'],
            ['labs', '⚡ Labs & Missions'],
            ['guide', '📘 Guide (' + FIELD_GUIDE.length + ')'],
            ['progress', '🏅 Progress & Badges']
        ].forEach(([id, lbl]) => {
            const tb = button(lbl, () => showHome(id), 'pc-academy-tab' + (homeTab === id ? ' on' : ''));
            tb.setAttribute('role', 'tab');
            tb.setAttribute('aria-selected', String(homeTab === id));
            tabs.appendChild(tb);
        });
        welcome.appendChild(tabs);

        if (homeTab === 'guide') {
            welcome.append(make('span', 'pc-academy-eyebrow', 'SEARCHABLE MICRO-LESSONS & SPACED REVIEW'),
                make('h2', '', 'Cyber & STEM Field Guide'));
            renderFieldGuideInline(welcome, 'All', false);
            content.appendChild(welcome); sync(); return;
        }

        if (homeTab === 'labs') {
            welcome.append(
                make('span', 'pc-academy-eyebrow', 'HANDS-ON SIMULATIONS & INTERACTIVE MISSIONS'),
                make('h2', '', 'Learn by Doing')
            );
            const labGrid = make('div', 'pc-academy-lab-grid');
            [
                ['🎣', 'Phish & Scam Inbox Lab', 'Inspect SPF/DKIM headers and judge 8 realistic messages.', startPhishDrill, '#f43f5e'],
                ['🔑', 'Password & MFA Lab', 'Measure real entropy, crack times & test Passkeys live.', startPasswordLab, '#10b981'],
                ['🧠', 'Digital Safety Scenarios', 'Practice 5 real-world social engineering decisions.', () => startScenarioLab('privacy'), '#a855f7'],
                ['💧', 'Water Cycle Lab', 'Model evaporation, condensation, and rainfall.', startWaterCycleLab, '#0891b2'],
                ['⚡', 'Ohm’s Law Circuit Lab', 'Tune voltage & resistance to light the LED safely.', startCircuitLab, '#f59e0b'],
                ['📊', 'Fractions & Binary Sprint', '8 fast cyber-math & PEMDAS challenge questions.', () => runMiniQuiz('math', 'fractions', 'FRACTIONS & CYBER MATH'), '#2563eb']
            ].forEach(([icon, title, desc, fn, col]) => {
                const c = make('article', 'pc-academy-lab-card');
                c.style.setProperty('--track-color', col);
                c.append(make('span', 'pc-academy-card-icon', icon), make('h3', '', title), make('p', '', desc), button('Launch Lab →', fn, 'pc-academy-btn pc-academy-btn-small'));
                labGrid.appendChild(c);
            });
            welcome.appendChild(labGrid);
            content.appendChild(welcome); sync(); return;
        }

        if (homeTab === 'progress') {
            const iggy = readIggyStats();
            welcome.append(
                make('span', 'pc-academy-eyebrow', 'MASTERY TRACKER · BADGES · IGGY ACADEMY SYNC'),
                make('h2', '', 'Your Learning Journey')
            );
            // Achievement Badges
            const bGrid = make('div', 'pc-academy-badge-grid');
            BADGES.forEach((b) => {
                const got = b.check(state);
                const el = make('div', 'pc-academy-badge' + (got ? ' is-earned' : ''));
                el.append(make('span', 'pc-academy-badge-icon', b.icon), make('strong', '', b.title), make('small', '', b.desc));
                bGrid.appendChild(el);
            });
            welcome.append(make('div', 'pc-academy-sec-head', '🏅 Achievement Badges'), bGrid);

            // Mastery Matrix across all 14 tracks
            const mGrid = make('div', 'pc-academy-mastery-grid');
            TRACKS.concat(CYBER_TRACKS).forEach((t) => {
                const st = getMasteryStatus(state, t.id);
                const row = make('div', 'pc-academy-mastery-row');
                row.append(
                    make('span', '', t.icon + ' ' + t.title),
                    make('span', 'pc-academy-mchip is-' + st.key, st.label)
                );
                row.appendChild(button(st.key === 'review' ? 'Review →' : 'Open →', () => startTrack(t.id), 'pc-academy-gbtn'));
                mGrid.appendChild(row);
            });
            welcome.append(make('div', 'pc-academy-sec-head', '📊 Module Mastery Status'), mGrid);

            // Unified Legend of Iggy Sync Card
            const syncBox = make('div', 'pc-academy-sync-card');
            syncBox.append(
                make('strong', '', '🧭 Connected with Legend of Iggy'),
                make('p', '', 'Academy progress unlocks cosmetic gear for Iggy in Legend of Iggy! Currently found: ' + iggy.relics.length + '/3 Cyber Relics · ' + iggy.crystals + ' Moon Crystals.'),
                make('small', '', 'Unlocks: Scarf (1 win) · Cyber Visor (3 cards) · Sentinel Cape (2 Cyber tracks) · Apex Crown (50 XP).')
            );
            welcome.appendChild(syncBox);
            content.appendChild(welcome); sync(); return;
        }

        // Compact Dashboard Hero on default view
        if (homeTab === 'all') {
            const rank = getRank(state.points);
            const recTrack = getTrack(state.lastTrack || 'phishing');
            const hero = make('div', 'pc-academy-hero');
            const heroCopy = make('div', 'pc-academy-hero-copy');
            const reviewList = ALL_TRACK_IDS.filter((id) => (state.reviewTracks && state.reviewTracks[id]) > 0);
            heroCopy.append(
                make('span', 'pc-academy-eyebrow', rank.title.toUpperCase() + ' · ' + state.points + ' XP'),
                make('strong', '', reviewList.length ? 'Time to reinforce ' + getTrack(reviewList[0]).title + '!' : 'Ready for your next mission?'),
                make('p', '', 'Continue ' + recTrack.title + ' — or jump into the interactive Password & MFA Lab.')
            );
            const heroActions = make('div', 'pc-academy-hero-actions');
            heroActions.append(
                button('▶ Continue ' + recTrack.title, () => startTrack(recTrack.id), 'pc-academy-btn pc-academy-btn-small'),
                button('🔑 Password Lab', startPasswordLab, 'pc-academy-tab')
            );
            hero.append(heroCopy, heroActions);
            welcome.appendChild(hero);
        }

        if (homeTab === 'all' || homeTab === 'core') {
            const coreHead = make('div', 'pc-academy-sec-head');
            coreHead.append(make('span', 'pc-academy-eyebrow', 'CORE TRAILS · 8 TRACKS · 29 MINI-LESSONS · LABS & QUIZZES'));
            welcome.appendChild(coreHead);
            const cards = make('div', 'pc-academy-grid');
            TRACKS.forEach((track) => {
                const st = getMasteryStatus(state, track.id);
                const card = make('article', 'pc-academy-card');
                card.style.setProperty('--track-color', track.color);
                const top = make('div', 'pc-academy-card-top');
                top.append(
                    make('span', 'pc-academy-card-icon', track.icon),
                    make('h3', '', track.title),
                    make('span', 'pc-academy-card-badge', st.key === 'none' ? (track.badge || '') : st.label)
                );
                const tags = make('div', 'pc-academy-tags');
                (track.tags || []).forEach((tg) => tags.appendChild(make('span', 'pc-academy-tag', tg)));
                const prog = make('div', 'pc-academy-card-prog');
                const pf = document.createElement('i');
                pf.style.width = Math.min(100, (state.tracks[track.id] || 0) * 20) + '%';
                prog.appendChild(pf);
                const footer = make('div', 'pc-academy-card-foot');
                footer.append(make('span', '', (state.tracks[track.id] || 0) + ' / 5 ★'),
                    button('Open →', () => startTrack(track.id), 'pc-academy-btn pc-academy-btn-small'));
                card.append(top, make('p', '', track.desc), tags, prog, footer);
                cards.appendChild(card);
            });
            welcome.appendChild(cards);
        }

        if (homeTab === 'all' || homeTab === 'cyber') {
            const cyHead = make('div', 'pc-academy-sec-head pc-academy-sec-cyber');
            cyHead.append(
                make('span', 'pc-academy-eyebrow', '🛡️ CYBER ACADEMY · 6 HANDS-ON SECURITY TRACKS'),
                button('Open Labs →', () => showHome('labs'), 'pc-academy-btn pc-academy-btn-small')
            );
            welcome.appendChild(cyHead);
            const cyGrid = make('div', 'pc-academy-cyber-grid');
            CYBER_TRACKS.forEach((track) => {
                const st = getMasteryStatus(state, track.id);
                const card = make('article', 'pc-academy-cyber-card');
                card.style.setProperty('--track-color', track.color);
                const top = make('div', 'pc-academy-card-top');
                top.append(make('span', 'pc-academy-card-icon', track.icon), make('h3', '', track.title));
                const prog = make('div', 'pc-academy-card-prog');
                const pf = document.createElement('i');
                pf.style.width = Math.min(100, (state.tracks[track.id] || 0) * 20) + '%';
                prog.appendChild(pf);
                const footer = make('div', 'pc-academy-card-foot');
                const qLen = (QUIZZES[track.id] || []).length;
                footer.append(make('span', '', st.label + ' · ' + qLen + ' Qs'),
                    button('Train →', () => startTrack(track.id), 'pc-academy-btn pc-academy-btn-small'));
                card.append(top, make('p', '', track.desc), prog, footer);
                cyGrid.appendChild(card);
            });
            welcome.appendChild(cyGrid);
        }

        if (homeTab === 'all') {
            const fgHead = make('div', 'pc-academy-sec-head');
            fgHead.append(
                make('span', 'pc-academy-eyebrow', '📘 QUICK STUDY DECK PREVIEW (CYBER · NET · STEM)'),
                button('See all ' + FIELD_GUIDE.length + ' →', () => showHome('guide'), 'pc-academy-btn pc-academy-btn-small')
            );
            welcome.appendChild(fgHead);
            renderFieldGuideInline(welcome, 'Cybersecurity', true);
        }

        content.appendChild(welcome); sync();
    };

    const backBar = (track) => {
        const bar = make('div', 'pc-academy-mode-head');
        const info = make('div', 'pc-academy-mode-title');
        info.append(make('span', '', track.icon + '  ' + track.title));
        if (track.obj) info.appendChild(make('small', 'pc-academy-mode-obj', 'Goal: ' + track.obj));
        bar.append(button('← All trails', () => showHome(), 'pc-academy-back'), info);
        content.appendChild(bar);
    };

    const showFeedback = (box, correct, text) => {
        box.className = 'pc-academy-feedback ' + (correct ? 'is-correct' : 'is-try');
        box.textContent = text;
    };

    const makeMathQuestion = (difficulty, n) => {
        const ceiling = difficulty === 'Sprout' ? 10 : difficulty === 'Explorer' ? 30 : 100;
        const ops = difficulty === 'Sprout' ? ['+', '-'] : ['+', '-', '×', '÷'];
        const op = ops[Math.floor(Math.random() * ops.length)];
        let a = Math.floor(Math.random() * ceiling) + 1, b = Math.floor(Math.random() * ceiling) + 1, answer;
        if (op === '-') { if (b > a) [a, b] = [b, a]; answer = a - b; }
        else if (op === '×') { a = Math.min(a, difficulty === 'Trailblazer' ? 12 : 10); b = Math.min(b, 12); answer = a * b; }
        else if (op === '÷') { b = Math.max(1, b); answer = Math.floor(Math.random() * (difficulty === 'Sprout' ? 8 : 12)) + 1; a = answer * b; }
        else answer = a + b;
        return { q: 'What is ' + a + ' ' + op + ' ' + b + '?', correctAnswer: String(answer), why: 'Nice work! ' + a + ' ' + op + ' ' + b + ' = ' + answer + '.', round: n };
    };

    const nextQuiz = () => {
        answered = false; round++;
        if (active === 'math') quizQuestion = makeMathQuestion(level.value, round);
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
        stage.append(make('span', 'pc-academy-eyebrow', 'ROUND ' + round + ' · ' + level.value.toUpperCase() + bankSize));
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
            quizQuestion.a.forEach((choice, index) => {
                choices.appendChild(button(choice, () => checkChoice(index, feedback), 'pc-academy-choice'));
            });
            stage.appendChild(choices);
        }
        const actionRow = make('div', 'pc-academy-action-row');
        actionRow.appendChild(button('Next question →', nextQuiz, 'pc-academy-btn pc-academy-next'));
        stage.append(feedback, actionRow);
        if (active === 'math') {
            const extra = make('div', 'pc-academy-reading-options');
            extra.appendChild(button('📊 Fractions, PEMDAS & Binary Drill (8 Qs)', () => runMiniQuiz('math', 'fractions', 'FRACTIONS & CYBER MATH'), 'pc-academy-back'));
            stage.appendChild(extra);
            renderCoreLessons(stage, 'math');
        }
        content.appendChild(stage);
        stage.querySelector('.pc-academy-next').hidden = true;
        const first = stage.querySelector('input,button');
        if (first) first.focus();
    };

    const finishAnswer = (correct, feedback) => {
        if (answered) return;
        answered = true;
        if (correct) addReward(active); else markReview(active);
        const explanation = quizQuestion.why || ('The correct spelling is “' + quizQuestion.word + '”.');
        showFeedback(feedback, correct, correct ? 'That’s right! ' + explanation : 'Good try! ' + explanation);
        const stage = content.querySelector('.pc-academy-activity');
        const next = stage && stage.querySelector('.pc-academy-next');
        if (next) next.hidden = false;
        stage.querySelectorAll('.pc-academy-choice').forEach((b) => { b.disabled = true; });
    };
    const checkAnswer = (value, feedback) => {
        const target = active === 'reading' ? quizQuestion.word : quizQuestion.correctAnswer;
        finishAnswer(String(value).trim().toLowerCase() === String(target).toLowerCase(), feedback);
    };
    const checkChoice = (index, feedback) => finishAnswer(index === quizQuestion.correct, feedback);

    const startCyberHub = (id) => {
        const track = getTrack(id);
        const guideCat = id === 'network' ? 'Networking' : 'Cybersecurity';
        const stage = make('section', 'pc-academy-activity pc-academy-cyber-hub');
        stage.append(
            make('span', 'pc-academy-eyebrow', 'CYBER TRAINING MODULE · ' + (QUIZZES[id] || []).length + ' QUESTIONS'),
            make('h2', 'pc-academy-question', track.icon + ' ' + track.title),
            make('p', 'pc-academy-reading-intro', track.desc)
        );
        const opts = make('div', 'pc-academy-reading-options');
        if (id === 'phishing') opts.appendChild(button('🚨  Launch 8-Case Phish Drill', startPhishDrill, 'pc-academy-btn'));
        if (id === 'passwords') opts.appendChild(button('🔑  Open Password & MFA Lab', startPasswordLab, 'pc-academy-btn'));
        if (id === 'privacy' || id === 'cyber_basics') opts.appendChild(button('🧠  Real-World Decision Scenarios', () => startScenarioLab(id), 'pc-academy-btn'));
        opts.append(
            button('📝  Start ' + (QUIZZES[id] || []).length + '-Question Quiz', () => { round = 0; nextQuiz(); }, 'pc-academy-btn'),
            button('📘  Open Study Cards', () => showHome('guide'), 'pc-academy-btn')
        );
        stage.appendChild(opts);
        renderFieldGuideInline(stage, guideCat, true);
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
            stage.replaceChildren(
                make('span', 'pc-academy-eyebrow', 'PHISH & SCAM DRILL · CASE ' + (idx + 1) + ' OF ' + PHISH_DRILLS.length + ' · STREAK: ' + streak),
                make('h2', 'pc-academy-question', 'Is this message legitimate or a scam?')
            );
            const mail = make('div', 'pc-academy-mail');
            const mHead = make('div', 'pc-academy-mail-head');
            const authPills = make('span', 'pc-academy-auth-pills');
            authPills.append(
                make('span', 'pc-academy-spf ' + spfCls, 'SPF: ' + item.spf),
                make('span', 'pc-academy-spf ' + dkimCls, 'DKIM: ' + item.dkim)
            );
            mHead.append(make('span', '', 'From: ' + item.from), authPills);
            mail.append(mHead, make('strong', 'pc-academy-mail-subj', item.subj), make('p', '', item.body));
            const fb = make('div', 'pc-academy-feedback'); fb.setAttribute('aria-live', 'polite');
            const next = button(idx + 1 < PHISH_DRILLS.length ? 'Next case →' : 'Play again →', () => { idx = (idx + 1) % PHISH_DRILLS.length; render(); }, 'pc-academy-btn pc-academy-next');
            next.hidden = true;
            const judge = (guessPhish) => {
                if (locked) return; locked = true;
                const ok = guessPhish === item.phish;
                if (ok) { streak++; addReward('phishing'); } else { streak = 0; markReview('phishing'); }
                showFeedback(fb, ok, (ok ? 'Spot on! ' : 'Watch out! ') + item.why);
                btns.querySelectorAll('button').forEach((b) => { b.disabled = true; });
                next.hidden = false;
            };
            const btns = make('div', 'pc-academy-reading-options');
            btns.append(
                button('✓ Legitimate', () => judge(false), 'pc-academy-btn'),
                button('🚨 Phishing / Scam', () => judge(true), 'pc-academy-btn')
            );
            stage.append(mail, btns, fb, next);
            content.replaceChildren(); backBar(track); content.appendChild(stage);
        };
        render();
    };

    const startTrack = (id) => {
        clearMemoryTimer();
        active = id; state.lastTrack = id; saveState();
        round = 0; content.replaceChildren();
        const track = getTrack(id);
        backBar(track);
        if (id === 'brain') { startMemory(); return; }
        if (id === 'creative') { startCreative(); return; }
        if (id === 'science') { startScience(); return; }
        if (id === 'typing') { startTyping(); return; }
        if (id === 'reading') { startReading(); return; }
        if (id === 'geography') { startMap(); return; }
        if (id === 'history') { startTimeline(); return; }
        if (id.startsWith('cyber_') || ['phishing', 'passwords', 'network', 'privacy', 'linux'].includes(id)) {
            startCyberHub(id); return;
        }
        nextQuiz();
    };

    const startMap = () => {
        const track = getTrack('geography');
        const stage = make('section', 'pc-academy-activity pc-academy-map-activity');
        let answered = false;
        const render = () => {
            answered = false; round++;
            const target = CONTINENTS[Math.floor(Math.random() * CONTINENTS.length)];
            stage.dataset.target = target.id;
            stage.replaceChildren(
                make('span', 'pc-academy-eyebrow', 'MAP MISSION · ROUND ' + round),
                make('h2', 'pc-academy-question', 'Can you find ' + target.name + '?'),
                make('p', 'pc-academy-map-hint', 'Select the continent on the map. The shapes are simplified for learning.')
            );
            const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
            svg.setAttribute('class', 'pc-academy-map');
            svg.setAttribute('viewBox', '0 0 680 370');
            svg.setAttribute('role', 'group');
            svg.setAttribute('aria-label', 'Schematic world map. Choose the region named above.');
            const ocean = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
            ocean.setAttribute('class', 'pc-academy-map-ocean');
            ocean.setAttribute('x', '0'); ocean.setAttribute('y', '0');
            ocean.setAttribute('width', '680'); ocean.setAttribute('height', '370');
            ocean.setAttribute('rx', '18'); svg.appendChild(ocean);
            [92, 185, 278].forEach((gy) => {
                const gl = document.createElementNS('http://www.w3.org/2000/svg', 'line');
                gl.setAttribute('x1', '0'); gl.setAttribute('x2', '680'); gl.setAttribute('y1', String(gy)); gl.setAttribute('y2', String(gy));
                gl.setAttribute('stroke', 'rgba(40,123,128,0.14)'); gl.setAttribute('stroke-dasharray', gy === 185 ? '6 4' : '2 6');
                svg.appendChild(gl);
            });
            [170, 340, 510].forEach((gx) => {
                const gl = document.createElementNS('http://www.w3.org/2000/svg', 'line');
                gl.setAttribute('y1', '0'); gl.setAttribute('y2', '370'); gl.setAttribute('x1', String(gx)); gl.setAttribute('x2', String(gx));
                gl.setAttribute('stroke', 'rgba(40,123,128,0.14)'); gl.setAttribute('stroke-dasharray', '2 6');
                svg.appendChild(gl);
            });
            const compass = document.createElementNS('http://www.w3.org/2000/svg', 'text');
            compass.setAttribute('x', '640'); compass.setAttribute('y', '34'); compass.setAttribute('text-anchor', 'middle');
            compass.setAttribute('fill', '#287b80'); compass.setAttribute('font-size', '13'); compass.setAttribute('font-weight', 'bold');
            compass.textContent = 'N ↑'; svg.appendChild(compass);
            CONTINENTS.forEach((continent) => {
                const region = document.createElementNS('http://www.w3.org/2000/svg', 'g');
                region.setAttribute('class', 'pc-academy-map-region');
                region.setAttribute('role', 'button');
                region.setAttribute('tabindex', '0');
                region.setAttribute('aria-label', continent.name + ' map region');
                region.dataset.continent = continent.id;
                const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
                path.setAttribute('d', continent.path);
                region.appendChild(path);
                const choose = () => {
                    if (answered) return;
                    answered = true;
                    const correct = continent.id === target.id;
                    region.classList.add(correct ? 'is-correct' : 'is-incorrect');
                    svg.querySelectorAll('.pc-academy-map-region').forEach((node) => node.setAttribute('aria-disabled', 'true'));
                    if (correct) addReward('geography'); else markReview('geography');
                    showFeedback(feedback, correct, correct
                        ? 'That’s right! ' + continent.fact
                        : 'Good try! The target was ' + target.name + '. ' + target.fact);
                    next.hidden = false;
                };
                region.addEventListener('click', choose);
                region.addEventListener('keydown', (event) => {
                    if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); choose(); }
                });
                svg.appendChild(region);
            });
            const feedback = make('div', 'pc-academy-feedback'); feedback.setAttribute('aria-live', 'polite');
            const next = button('Next map challenge →', render, 'pc-academy-btn pc-academy-next'); next.hidden = true;
            stage.append(svg, feedback, make('p', 'pc-academy-small', 'Tip: use Tab to explore each map region and Enter or Space to choose.'), next);
            stage.appendChild(button('Take 16-Q Atlas Quiz →', () => { round = 0; nextQuiz(); }, 'pc-academy-back'));
            renderCoreLessons(stage, 'geography');
            content.replaceChildren(); backBar(track); content.appendChild(stage);
            const firstRegion = svg.querySelector('.pc-academy-map-region');
            if (firstRegion) firstRegion.focus();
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
            const correct = HISTORY_EVENTS.every((event, index) => current[index] === event.id);
            feedback.className = 'pc-academy-feedback ' + (correct ? 'is-correct' : 'is-try');
            if (!correct) {
                feedback.textContent = 'Almost! Use the dates to move the earliest event to the top and the latest to the bottom.';
                return;
            }
            solved = true; addReward('history');
            feedback.textContent = 'Timeline complete! You put all five events in chronological order.';
            list.querySelectorAll('button').forEach((control) => { control.disabled = true; });
            check.disabled = true; next.hidden = false;
        }, 'pc-academy-btn pc-academy-timeline-check');
        const moveEvent = (id, direction) => {
            if (solved) return;
            const index = order.findIndex((event) => event.id === id);
            const destination = index + direction;
            if (index < 0 || destination < 0 || destination >= order.length) return;
            [order[index], order[destination]] = [order[destination], order[index]];
            renderRows();
            const row = Array.from(list.children).find((item) => item.dataset.event === id);
            if (row) row.focus();
        };
        const renderRows = () => {
            list.replaceChildren();
            order.forEach((event, index) => {
                const row = make('li', 'pc-academy-timeline-event');
                row.dataset.event = event.id; row.dataset.year = event.year; row.tabIndex = -1;
                const position = make('span', 'pc-academy-timeline-position', String(index + 1).padStart(2, '0'));
                const copy = make('span', 'pc-academy-timeline-copy');
                copy.append(make('strong', '', event.name), make('span', '', event.date), make('small', '', event.detail));
                const controls = make('span', 'pc-academy-timeline-controls');
                const earlier = button('↑', () => moveEvent(event.id, -1), 'pc-academy-timeline-move');
                earlier.setAttribute('aria-label', 'Move earlier: ' + event.name);
                earlier.dataset.direction = 'up'; earlier.disabled = index === 0;
                const later = button('↓', () => moveEvent(event.id, 1), 'pc-academy-timeline-move');
                later.setAttribute('aria-label', 'Move later: ' + event.name);
                later.dataset.direction = 'down'; later.disabled = index === order.length - 1;
                controls.append(earlier, later); row.append(position, copy, controls); list.appendChild(row);
            });
        };
        const render = () => {
            round++; solved = false; order = shuffle(HISTORY_EVENTS);
            eyebrow.textContent = 'TIME MACHINE · ROUND ' + round;
            feedback.className = 'pc-academy-feedback'; feedback.textContent = '';
            check.disabled = false; next.hidden = true; renderRows();
        };
        next = button('New timeline →', render, 'pc-academy-btn pc-academy-timeline-next'); next.hidden = true;
        stage.append(
            eyebrow,
            make('h2', 'pc-academy-question', 'Arrange the events from earliest to latest'),
            make('p', 'pc-academy-timeline-hint', 'Use the up and down buttons to put the dates in order, then check your timeline.'),
            list, check, feedback, next,
            button('Take 16-Q World & Cyber History Quiz →', () => { round = 0; nextQuiz(); }, 'pc-academy-back')
        );
        renderCoreLessons(stage, 'history');
        content.replaceChildren(); backBar(track); content.appendChild(stage);
        render();
    };

    const startScience = () => {
        const track = getTrack('science');
        const stage = make('section', 'pc-academy-activity pc-academy-science-hub');
        stage.append(make('span', 'pc-academy-eyebrow', 'OBSERVE · EXPERIMENT · DISCOVER'),
            make('h2', 'pc-academy-question', 'Choose a science activity'),
            make('p', 'pc-academy-reading-intro', 'Explore how sunlight, evaporation, clouds, and rain move water — or test all 18 science & computing questions.'));
        const choices = make('div', 'pc-academy-reading-options');
        choices.append(
            button('💧  Try the water-cycle lab', startWaterCycleLab, 'pc-academy-btn'),
            button('⚡  Ohm’s Law Circuit Lab', startCircuitLab, 'pc-academy-btn'),
            button('🔬  Take a science quiz (18 Qs)', () => { round = 0; nextQuiz(); }, 'pc-academy-btn')
        );
        stage.appendChild(choices);
        renderCoreLessons(stage, 'science');
        content.replaceChildren(); backBar(track); content.appendChild(stage);
    };

    const startWaterCycleLab = () => {
        const track = getTrack('science');
        let pool = 4, cloud = 0, heat = 0, evaporated = false, earned = false;
        const stage = make('section', 'pc-academy-activity pc-academy-water-lab');
        stage.append(make('span', 'pc-academy-eyebrow', 'WATER CYCLE LAB'),
            make('h2', 'pc-academy-question', 'Can you help the creek’s water travel through a cycle?'),
            make('p', 'pc-academy-water-intro', 'Use sunlight to warm the water, then cool the cloud and watch the water return as rain.'));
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
            drops.replaceChildren();
            for (let i = 0; i < pool; i++) drops.appendChild(make('span', '', '💧'));
            status.textContent = 'Creek: ' + pool + ' drops · Cloud: ' + cloud + ' drops';
        };
        const warm = button('Add sunlight', () => {
            heat = Math.min(3, heat + 1);
            if (heat >= 2 && pool > 0 && cloud < 3) {
                pool--; cloud++; evaporated = true;
                feedback.className = 'pc-academy-feedback is-correct';
                feedback.textContent = 'The warmed liquid water evaporates and rises as invisible water vapor.';
            } else {
                feedback.className = 'pc-academy-feedback';
                feedback.textContent = heat < 2 ? 'The sun is warming the creek. Add a little more sunlight to start evaporation.' : 'The cloud is full or the creek has no water left to evaporate.';
            }
            render();
        }, 'pc-academy-btn');
        const cool = button('Cool the cloud · make rain', () => {
            if (!cloud) {
                feedback.className = 'pc-academy-feedback is-try';
                feedback.textContent = 'Warm some creek water first so vapor can collect in the cloud.';
            } else {
                cloud--; pool++;
                feedback.className = 'pc-academy-feedback is-correct';
                if (evaporated) {
                    if (!earned) { addReward('science'); earned = true; }
                    feedback.textContent = 'The vapor cooled and condensed into droplets. They fell as rain and returned water to the creek!';
                } else {
                    feedback.textContent = 'Rain returns water to the creek. Try warming some water to observe the full cycle.';
                }
                evaporated = false;
            }
            render();
        }, 'pc-academy-btn');
        const reset = button('Reset water', () => {
            pool = 4; cloud = 0; heat = 0; evaporated = false;
            feedback.className = 'pc-academy-feedback';
            feedback.textContent = 'Reset complete. Try warming the water and then cooling the cloud.';
            render();
        }, 'pc-academy-btn pc-academy-water-reset');
        const actions = make('div', 'pc-academy-action-row'); actions.append(warm, cool, reset);
        stage.append(scene, status, feedback, actions,
            make('p', 'pc-academy-small', 'This simplified model shows evaporation, condensation, and precipitation. Real weather involves many interacting conditions.'));
        content.replaceChildren(); backBar(track); content.appendChild(stage);
        render();
    };

    const startReading = () => {
        const track = getTrack('reading');
        const stage = make('section', 'pc-academy-activity pc-academy-reading-hub');
        stage.append(make('span', 'pc-academy-eyebrow', 'READ, THINK, EXPLORE'),
            make('h2', 'pc-academy-question', 'Choose a reading trail'),
            make('p', 'pc-academy-reading-intro', 'Follow a short story and answer clues, or practice spelling 24 STEM & cyber vocabulary words.'));
        const choices = make('div', 'pc-academy-reading-options');
        choices.append(
            button('📖  Read the Moonpetal story', startReadingAdventure, 'pc-academy-btn'),
            button('🔤  Practice spelling (24 words)', () => { round = 0; nextQuiz(); }, 'pc-academy-btn'),
            button('🧠  Grammar & SIFT Booster (6 Qs)', () => runMiniQuiz('reading', 'grammar', 'GRAMMAR & MEDIA LITERACY'), 'pc-academy-btn')
        );
        stage.appendChild(choices);
        renderCoreLessons(stage, 'reading');
        content.replaceChildren(); backBar(track); content.appendChild(stage);
    };

    const startReadingAdventure = () => {
        const track = getTrack('reading');
        let sceneIndex = 0, answered = false;
        const stage = make('section', 'pc-academy-activity pc-academy-reading-story');
        const renderScene = () => {
            answered = false;
            const scene = READING_STORY[sceneIndex];
            stage.replaceChildren(
                make('span', 'pc-academy-eyebrow', 'READING ADVENTURE · PART ' + (sceneIndex + 1) + ' OF ' + READING_STORY.length),
                make('h2', 'pc-academy-question', scene.title),
                make('p', 'pc-academy-story-text', scene.text),
                make('h3', 'pc-academy-story-question', scene.question)
            );
            const choices = make('div', 'pc-academy-choices');
            const feedback = make('div', 'pc-academy-feedback'); feedback.setAttribute('aria-live', 'polite');
            const next = button(sceneIndex === READING_STORY.length - 1 ? 'Finish story →' : 'Next part →', () => {
                if (sceneIndex === READING_STORY.length - 1) { startReading(); return; }
                sceneIndex++; renderScene();
            }, 'pc-academy-btn pc-academy-reading-next');
            next.hidden = true;
            shuffle(scene.choices).forEach((choice) => {
                choices.appendChild(button(choice, () => {
                    if (answered) return;
                    answered = true;
                    const correct = choice === scene.answer;
                    if (correct) addReward('reading'); else markReview('reading');
                    showFeedback(feedback, correct, (correct ? 'That’s right! ' : 'Good try! ') + scene.why);
                    choices.querySelectorAll('button').forEach((item) => { item.disabled = true; });
                    next.hidden = false;
                }, 'pc-academy-choice'));
            });
            stage.append(choices, feedback, next);
            content.replaceChildren(); backBar(track); content.appendChild(stage);
            const first = choices.querySelector('button'); if (first) first.focus();
        };
        renderScene();
    };

    const startMemory = (pairCount) => {
        clearMemoryTimer();
        const pairs = Number(pairCount) || 4;
        const pool = ['🐕','🐈','🐹','🦉','🦊','🐸','🐝','🐢'].slice(0, pairs);
        const track = getTrack('brain');
        content.replaceChildren(); backBar(track);
        const stage = make('section', 'pc-academy-activity pc-academy-memory');
        stage.append(make('span', 'pc-academy-eyebrow', 'MEMORY CHALLENGE · ' + pairs + ' PAIRS'),
            make('h2', '', 'Find all ' + pairs + ' matching pairs'),
            make('p', '', 'Turn over two cards at a time. Group pairs mentally (chunking!) to finish in fewer moves.'));
        const diffBar = make('div', 'pc-academy-tabs');
        [4, 6, 8].forEach((n) => diffBar.appendChild(button(n + ' pairs', () => startMemory(n), 'pc-academy-tab' + (n === pairs ? ' on' : ''))));
        const status = make('p', 'pc-academy-memory-status', 'Moves: 0 · Pairs: 0 / ' + pairs);
        const grid = make('div', 'pc-academy-memory-grid');
        const board = shuffle(pool.concat(pool));
        memory = { board, open: [], matched: new Set(), moves: 0, lock: false, timer: null };
        board.forEach((emoji, index) => {
            const card = button('?', () => {
                if (!memory || memory.lock || memory.matched.has(index) || memory.open.includes(index)) return;
                card.textContent = emoji; card.setAttribute('aria-label', emoji + ' memory card');
                card.classList.add('flipped'); memory.open.push(index);
                if (memory.open.length !== 2) return;
                memory.moves++; status.textContent = 'Moves: ' + memory.moves + ' · Pairs: ' + (memory.matched.size / 2) + ' / ' + pairs;
                const [a, b] = memory.open;
                if (board[a] === board[b]) {
                    memory.matched.add(a); memory.matched.add(b); memory.open = [];
                    grid.children[a].classList.add('matched'); grid.children[b].classList.add('matched');
                    status.textContent = 'Moves: ' + memory.moves + ' · Pairs: ' + (memory.matched.size / 2) + ' / ' + pairs;
                    if (memory.matched.size === board.length) { addReward('brain'); status.textContent = 'All ' + pairs + ' pairs found in ' + memory.moves + ' moves!'; stage.querySelector('.pc-academy-memory-next').hidden = false; }
                } else {
                    memory.lock = true;
                    memory.timer = setTimeout(() => {
                        [a, b].forEach((n) => {
                            grid.children[n].textContent = '?';
                            grid.children[n].setAttribute('aria-label', 'Hidden memory card ' + (n + 1));
                            grid.children[n].classList.remove('flipped');
                        });
                        memory.open = []; memory.lock = false;
                    }, 720);
                }
            }, 'pc-academy-memory-card');
            card.setAttribute('aria-label', 'Hidden memory card ' + (index + 1));
            grid.appendChild(card);
        });
        const footer = make('div', 'pc-academy-action-row');
        const restart = button('Shuffle cards', () => startMemory(pairs), 'pc-academy-btn');
        const next = button('Play again →', () => startMemory(pairs), 'pc-academy-btn pc-academy-memory-next'); next.hidden = true;
        footer.append(restart, next); stage.append(diffBar, status, grid, footer);
        renderCoreLessons(stage, 'brain');
        content.appendChild(stage);
    };

    const startCreative = () => {
        const track = getTrack('creative');
        content.replaceChildren(); backBar(track);
        const stage = make('section', 'pc-academy-activity pc-academy-art');
        stage.append(make('span', 'pc-academy-eyebrow', 'MAKE SOMETHING YOURS'), make('h2', '', 'Draw a little wonder'));
        const tools = make('div', 'pc-academy-art-tools');
        const colors = ['#14213d','#e85d75','#ff9f1c','#55a630','#3478f6','#8b5cf6','#ffffff'];
        let color = colors[0], size = 8, marks = 0, drawing = false;
        colors.forEach((hex, i) => {
            const b = button(' ', () => { color = hex; tools.querySelectorAll('[data-color]').forEach((el) => el.setAttribute('aria-pressed', String(el.dataset.color === color))); }, 'pc-academy-swatch');
            b.style.backgroundColor = hex; b.dataset.color = hex; b.setAttribute('aria-label', 'Choose color ' + (i + 1)); b.setAttribute('aria-pressed', String(i === 0)); tools.appendChild(b);
        });
        const sizeSelect = document.createElement('select'); sizeSelect.className = 'pc-in pc-academy-brush'; sizeSelect.setAttribute('aria-label', 'Brush size');
        [['Small', 4], ['Medium', 8], ['Large', 16]].forEach(([label, n]) => { const o = document.createElement('option'); o.value = n; o.textContent = label + ' brush'; sizeSelect.appendChild(o); });
        sizeSelect.addEventListener('change', () => { size = Number(sizeSelect.value); });
        tools.appendChild(sizeSelect);
        const canvas = document.createElement('canvas'); canvas.width = 720; canvas.height = 390; canvas.className = 'pc-academy-canvas'; canvas.setAttribute('aria-label', 'Drawing area');
        const ctx = canvas.getContext('2d'); ctx.fillStyle = '#fffdf8'; ctx.fillRect(0, 0, canvas.width, canvas.height);
        const point = (e) => { const r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) * canvas.width / r.width, y: (e.clientY - r.top) * canvas.height / r.height }; };
        canvas.addEventListener('pointerdown', (e) => { drawing = true; canvas.setPointerCapture(e.pointerId); const p = point(e); ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.strokeStyle = color; ctx.lineWidth = size; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; marks++; });
        canvas.addEventListener('pointermove', (e) => { if (!drawing) return; const p = point(e); ctx.lineTo(p.x, p.y); ctx.stroke(); });
        const stop = () => { drawing = false; }; canvas.addEventListener('pointerup', stop); canvas.addEventListener('pointercancel', stop);
        const actions = make('div', 'pc-academy-action-row');
        [['🐾', 'Paw'], ['⭐', 'Star'], ['❤️', 'Heart'], ['🌲', 'Tree'], ['🌙', 'Moon']].forEach(([glyph, lbl]) => {
            actions.appendChild(button(glyph, () => {
                ctx.font = '56px system-ui'; ctx.textAlign = 'center';
                ctx.fillText(glyph, 100 + Math.random() * 520, 80 + Math.random() * 250);
                marks++;
            }, 'pc-academy-tab'));
            actions.lastChild.title = 'Stamp ' + lbl;
        });
        actions.append(button('Clear canvas', () => { ctx.fillStyle = '#fffdf8'; ctx.fillRect(0, 0, canvas.width, canvas.height); marks = 0; }, 'pc-academy-btn'));
        actions.append(button('Save drawing', () => {
            if (!marks) { PC.toast('Draw something first, then save your picture.', 'warn'); return; }
            const link = document.createElement('a'); link.download = 'critter-academy-art.png'; link.href = canvas.toDataURL('image/png'); link.click(); addReward('creative');
        }, 'pc-academy-btn'));
        stage.append(tools, canvas, actions, make('p', 'pc-academy-small', 'Choose a color, draw or add stamps, then export as PNG.'));
        renderCoreLessons(stage, 'creative');
        content.appendChild(stage);
        drawEngine = { clear: () => { drawing = false; } };
    };

    const startTyping = () => {
        const track = getTrack('typing');
        content.replaceChildren(); backBar(track);
        const stage = make('section', 'pc-academy-activity pc-academy-typing');
        stage.append(make('span', 'pc-academy-eyebrow', 'TYPE WITH CARE · ' + PHRASES.length + ' SENTENCES'), make('h2', '', 'Follow the glowing trail'));
        typingPhrase = PHRASES[Math.floor(Math.random() * PHRASES.length)];
        const target = make('p', 'pc-academy-typing-target', typingPhrase);
        const liveDiff = make('div', 'pc-academy-typing-live');
        const paintDiff = (typed) => {
            liveDiff.textContent = '';
            for (let i = 0; i < typingPhrase.length; i++) {
                const s = document.createElement('span');
                s.textContent = typingPhrase[i];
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
                submitted = true; input.disabled = true; submit.disabled = true;
                addReward('typing');
                const elapsed = timerStart ? Math.max(1, (performance.now() - timerStart) / 60000) : 1;
                showFeedback(feedback, true, 'Great practice! ' + Math.round(accuracy * 100) + '% accuracy · ' + Math.round(correct / 5 / elapsed) + ' WPM.');
            } else showFeedback(feedback, false, 'Keep going: aim for at least 75% accuracy. Compare your text to the trail above.');
        }, 'pc-academy-btn');
        const next = button('New sentence →', startTyping, 'pc-academy-btn');
        const hr = make('div', 'pc-academy-homerow');
        ['A','S','D','F','G','H','J','K','L',';'].forEach((k) => hr.appendChild(make('span', 'pc-academy-key' + ('ASDFJKL;'.includes(k) ? ' home' : ''), k)));
        hr.appendChild(make('span', 'pc-academy-key sp', 'SPACE'));
        const goal = make('p', 'pc-academy-small', 'Goal: Sprout 20 WPM · Explorer 35 WPM · Trailblazer 55 WPM (95%+ accuracy!)');
        stage.append(target, liveDiff, input, live, submit, feedback, next, hr, goal);
        renderCoreLessons(stage, 'typing');
        content.appendChild(stage);
    };

    level.addEventListener('change', () => { state.level = level.value; sync(); if (active === 'math') nextQuiz(); });
    const cleanup = () => { clearMemoryTimer(); if (drawEngine) drawEngine.clear(); currentWindow = null; };
    const rec = PC.WM.open({ key: 'academy', title: 'Critter Academy', icon: '🎓', el: root, w: 940, h: 720, onClose: cleanup });
    currentWindow = rec;
    rec.academy = { showHome, startTrack, startPasswordLab, startScenarioLab, get progress() { return state; } };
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
