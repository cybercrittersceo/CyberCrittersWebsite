(function () {
'use strict';

const SAVE_KEY = 'critteros_academy_v1';
const TRACKS = [
    { id: 'math', title: 'Maths Mountain', icon: '🔢', color: '#4aa7ff', desc: 'Solve number quests from quick sums to tricky times tables.' },
    { id: 'reading', title: 'Reading & Spelling', icon: '📚', color: '#bb86fc', desc: 'Grow your vocabulary and spell the word that fits each clue.' },
    { id: 'science', title: 'Science Safari', icon: '🔬', color: '#36bd91', desc: 'Discover animals, plants, space, and how our world works.' },
    { id: 'geography', title: 'World Explorer', icon: '🌍', color: '#39b8cf', desc: 'Travel through continents, landmarks, oceans, and maps.' },
    { id: 'history', title: 'History Time Machine', icon: '⌛', color: '#e5a84c', desc: 'Meet ancient civilizations and learn about big inventions.' },
    { id: 'brain', title: 'Memory Meadow', icon: '🧠', color: '#ed7fa5', desc: 'Match the critter cards and train your focus.' },
    { id: 'creative', title: 'Creative Studio', icon: '🎨', color: '#ee8359', desc: 'Draw a picture, pick your colors, and save your art.' },
    { id: 'typing', title: 'Typing Trail', icon: '⌨️', color: '#55b6a4', desc: 'Practice accurate typing and check your words per minute.' }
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
        { q: 'What gas do plants take in from the air during photosynthesis?', a: ['Carbon dioxide', 'Oxygen', 'Helium', 'Hydrogen'], correct: 0, why: 'Plants use carbon dioxide, water, and light to make sugars.' }
    ],
    geography: [
        { q: 'Which is the largest ocean on Earth?', a: ['Pacific', 'Atlantic', 'Indian', 'Arctic'], correct: 0, why: 'The Pacific Ocean is the largest and deepest ocean.' },
        { q: 'Which continent is Egypt in?', a: ['Africa', 'Europe', 'Asia', 'South America'], correct: 0, why: 'Egypt is in northeastern Africa, with the Sinai Peninsula in Asia.' },
        { q: 'What is the capital city of Japan?', a: ['Tokyo', 'Kyoto', 'Seoul', 'Beijing'], correct: 0, why: 'Tokyo is the capital of Japan.' },
        { q: 'Which imaginary line divides Earth into Northern and Southern halves?', a: ['Equator', 'Prime Meridian', 'Tropic of Cancer', 'Date Line'], correct: 0, why: 'The Equator circles Earth halfway between the poles.' },
        { q: 'Which is the smallest continent by land area?', a: ['Australia', 'Europe', 'Antarctica', 'South America'], correct: 0, why: 'Australia is the smallest continent by land area.' },
        { q: 'The Andes Mountains are mainly in which continent?', a: ['South America', 'Africa', 'Asia', 'Europe'], correct: 0, why: 'The Andes run along the western edge of South America.' },
        { q: 'Which country is shaped like a long boot?', a: ['Italy', 'Portugal', 'Greece', 'Norway'], correct: 0, why: 'Italy’s peninsula is often described as boot-shaped.' },
        { q: 'What do map symbols explain in a map key?', a: ['What the symbols mean', 'The map maker’s name', 'The weather', 'The map’s age'], correct: 0, why: 'A map key or legend explains the symbols used on a map.' }
    ],
    history: [
        { q: 'Which ancient civilization built the pyramids at Giza?', a: ['Ancient Egyptians', 'Ancient Romans', 'Vikings', 'Aztecs'], correct: 0, why: 'Ancient Egyptians built the Giza pyramids as royal tombs.' },
        { q: 'What invention lets people make many copies of a book with movable letters?', a: ['Printing press', 'Compass', 'Telescope', 'Steam engine'], correct: 0, why: 'Movable-type printing helped books and ideas spread widely.' },
        { q: 'Which people were known for longships and voyages from Scandinavia?', a: ['Vikings', 'Maya', 'Inca', 'Phoenicians'], correct: 0, why: 'Viking sailors explored and traded across northern seas.' },
        { q: 'What did people use before paper money to trade goods directly?', a: ['Barter', 'Email', 'Telegraph', 'Photography'], correct: 0, why: 'Barter is trading goods or services directly for other goods or services.' },
        { q: 'The first powered airplane flight in 1903 was made by whom?', a: ['The Wright brothers', 'The Montgolfier brothers', 'The Lumière brothers', 'The Grimm brothers'], correct: 0, why: 'Orville and Wilbur Wright made the first controlled powered airplane flight.' },
        { q: 'Which ancient city was buried by the eruption of Mount Vesuvius?', a: ['Pompeii', 'Athens', 'Carthage', 'Troy'], correct: 0, why: 'The eruption of Vesuvius in 79 CE buried Pompeii in ash.' },
        { q: 'What does an archaeologist study?', a: ['Evidence from past human life', 'Weather forecasts', 'Distant planets', 'Ocean currents'], correct: 0, why: 'Archaeologists study objects and places left by people in the past.' },
        { q: 'Which ancient civilization built Machu Picchu?', a: ['Inca', 'Roman', 'Egyptian', 'Minoan'], correct: 0, why: 'The Inca built Machu Picchu high in the Andes.' }
    ]
};
const WORDS = [
    { word: 'curious', clue: 'Wanting to learn or know more about something.', options: ['curious', 'careful', 'quietly', 'colorful'] },
    { word: 'journey', clue: 'A trip from one place to another.', options: ['journey', 'jungle', 'juggle', 'junior'] },
    { word: 'whisper', clue: 'To speak very softly.', options: ['whisper', 'whether', 'weather', 'winner'] },
    { word: 'brave', clue: 'Ready to face something difficult or scary.', options: ['brave', 'bright', 'breeze', 'bridge'] },
    { word: 'ancient', clue: 'Very old; from a long time ago.', options: ['ancient', 'artist', 'anchor', 'answer'] },
    { word: 'gentle', clue: 'Kind, careful, and not rough.', options: ['gentle', 'giggle', 'garden', 'golden'] },
    { word: 'protect', clue: 'To keep someone or something safe.', options: ['protect', 'project', 'promise', 'present'] },
    { word: 'discover', clue: 'To find or learn something for the first time.', options: ['discover', 'describe', 'decorate', 'distance'] }
];
const PHRASES = [
    'Kind critters help each other explore.',
    'Iggy follows the moonlit forest trail.',
    'Curiosity turns little questions into big discoveries.',
    'Pack a map and a snack for the next adventure.'
];
const LEVELS = ['Sprout', 'Explorer', 'Trailblazer'];
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const readProgress = () => {
    try {
        const p = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}');
        const tracks = {};
        TRACKS.forEach((t) => tracks[t.id] = Number.isFinite(p.tracks && p.tracks[t.id]) ? Math.max(0, p.tracks[t.id]) : 0);
        return { points: Number.isFinite(p.points) ? Math.max(0, p.points) : 0,
            level: LEVELS.includes(p.level) ? p.level : LEVELS[0], tracks };
    } catch (e) {
        const tracks = {}; TRACKS.forEach((t) => tracks[t.id] = 0);
        return { points: 0, level: LEVELS[0], tracks };
    }
};
const make = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
};
let currentWindow = null;
const shuffle = (items) => {
    const out = items.slice();
    for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
};

function open(PC) {
    if (currentWindow && currentWindow.el.isConnected) {
        if (PC.WM.focus) PC.WM.focus(currentWindow);
        return currentWindow;
    }
    const root = make('section', 'pc-academy');
    const head = make('header', 'pc-academy-header');
    const brand = make('div', 'pc-academy-brand');
    brand.append(make('span', 'pc-academy-mascot', '🐾'));
    const name = make('div');
    name.append(make('strong', '', 'Critter Academy'), make('span', '', 'Curious minds, happy paws.'));
    brand.append(name);
    const levelWrap = make('label', 'pc-academy-level-wrap', 'Challenge');
    const level = document.createElement('select'); level.className = 'pc-in pc-academy-level';
    LEVELS.forEach((label) => { const option = document.createElement('option'); option.value = label; option.textContent = label; level.appendChild(option); });
    const state = readProgress(); level.value = state.level;
    levelWrap.appendChild(level);
    head.append(brand, levelWrap);
    const stats = make('div', 'pc-academy-stats');
    const content = make('div', 'pc-academy-content');
    root.append(head, stats, content);
    let active = null, round = 0, quizQuestion = null, answered = false, timerStart = 0, typingPhrase = '';
    let memory = null, drawEngine = null;
    const clearMemoryTimer = () => {
        if (memory && memory.timer) clearTimeout(memory.timer);
        memory = null;
    };
    const sync = () => {
        stats.innerHTML = '';
        const done = TRACKS.reduce((n, track) => n + (state.tracks[track.id] > 0 ? 1 : 0), 0);
        [['⭐', state.points + ' points'], ['🏅', done + ' of 8 tracks started'], ['🌱', state.tracks[active || 'math'] + ' wins this track']].forEach((item) => {
            const chip = make('span', 'pc-academy-stat', item[0] + ' ' + item[1]); stats.appendChild(chip);
        });
        try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (e) {}
    };
    const addReward = (track) => {
        state.tracks[track] = (state.tracks[track] || 0) + 1;
        state.points += 5;
        sync();
    };
    const button = (label, fn, cls) => {
        const b = make('button', cls || 'pc-academy-btn', label);
        b.type = 'button'; b.addEventListener('click', fn); return b;
    };
    const showHome = () => {
        clearMemoryTimer();
        active = null; round = 0; content.replaceChildren();
        const welcome = make('div', 'pc-academy-welcome');
        welcome.append(make('span', 'pc-academy-eyebrow', 'YOUR LEARNING ADVENTURE'), make('h2', '', 'Pick a trail to explore'), make('p', '', 'Every activity works right here. Practice, make things, and collect stars as you go.'));
        const cards = make('div', 'pc-academy-grid');
        TRACKS.forEach((track) => {
            const card = make('article', 'pc-academy-card');
            card.style.setProperty('--track-color', track.color);
            card.append(make('span', 'pc-academy-card-icon', track.icon), make('h3', '', track.title), make('p', '', track.desc));
            const footer = make('div', 'pc-academy-card-foot');
            footer.append(make('span', '', state.tracks[track.id] + ' stars earned'), button('Start trail →', () => startTrack(track.id), 'pc-academy-btn pc-academy-btn-small'));
            card.appendChild(footer); cards.appendChild(card);
        });
        welcome.appendChild(cards); content.appendChild(welcome); sync();
    };
    const backBar = (track) => {
        const bar = make('div', 'pc-academy-mode-head');
        bar.append(button('← All trails', showHome, 'pc-academy-back'), make('div', '', track.icon + '  ' + track.title));
        content.appendChild(bar);
    };
    const showFeedback = (box, correct, text) => {
        box.className = 'pc-academy-feedback ' + (correct ? 'is-correct' : 'is-try');
        box.textContent = text;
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
    const renderQuiz = () => {
        const track = TRACKS.find((t) => t.id === active);
        content.replaceChildren(); backBar(track);
        const stage = make('section', 'pc-academy-activity');
        stage.append(make('span', 'pc-academy-eyebrow', 'ROUND ' + round + ' · ' + level.value.toUpperCase()));
        stage.append(make('h2', 'pc-academy-question', quizQuestion.q || 'Spell the word that matches this clue.'));
        const feedback = make('div', 'pc-academy-feedback'); feedback.setAttribute('aria-live', 'polite');
        if (active === 'reading') {
            const clue = make('p', 'pc-academy-clue', quizQuestion.clue);
            const scramble = shuffle(quizQuestion.word.split('')).join(' · ');
            stage.append(clue, make('div', 'pc-academy-scramble', scramble));
            const answer = document.createElement('input'); answer.className = 'pc-in pc-academy-answer'; answer.setAttribute('aria-label', 'Type the spelling of the word'); answer.autocomplete = 'off'; answer.maxLength = 24;
            const submit = button('Check spelling', () => checkAnswer(answer.value, feedback), 'pc-academy-btn');
            answer.addEventListener('keydown', (e) => { if (e.key === 'Enter') checkAnswer(answer.value, feedback); });
            stage.append(answer, submit);
        } else if (active === 'math') {
            const answer = document.createElement('input'); answer.className = 'pc-in pc-academy-answer'; answer.type = 'number'; answer.inputMode = 'numeric'; answer.setAttribute('aria-label', 'Your answer');
            const submit = button('Check answer', () => checkAnswer(answer.value, feedback), 'pc-academy-btn');
            answer.addEventListener('keydown', (e) => { if (e.key === 'Enter') checkAnswer(answer.value, feedback); });
            stage.append(answer, submit);
        } else {
            const choices = make('div', 'pc-academy-choices');
            quizQuestion.a.forEach((choice, index) => {
                const b = button(choice, () => checkChoice(index, feedback), 'pc-academy-choice');
                choices.appendChild(b);
            });
            stage.appendChild(choices);
        }
        const actionRow = make('div', 'pc-academy-action-row');
        actionRow.appendChild(button('Next question →', nextQuiz, 'pc-academy-btn pc-academy-next'));
        stage.append(feedback, actionRow); content.appendChild(stage);
        stage.querySelector('.pc-academy-next').hidden = true;
        const first = stage.querySelector('input,button');
        if (first) first.focus();
    };
    const finishAnswer = (correct, feedback) => {
        if (answered) return;
        answered = true;
        if (correct) addReward(active);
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
    const startTrack = (id) => {
        clearMemoryTimer();
        active = id; round = 0; content.replaceChildren();
        const track = TRACKS.find((t) => t.id === id);
        backBar(track);
        if (id === 'brain') { startMemory(); return; }
        if (id === 'creative') { startCreative(); return; }
        if (id === 'typing') { startTyping(); return; }
        nextQuiz();
    };
    const startMemory = () => {
        clearMemoryTimer();
        const track = TRACKS.find((t) => t.id === 'brain');
        content.replaceChildren(); backBar(track);
        const stage = make('section', 'pc-academy-activity pc-academy-memory');
        stage.append(make('span', 'pc-academy-eyebrow', 'MEMORY CHALLENGE'), make('h2', '', 'Find all four matching pairs'), make('p', '', 'Turn over two cards at a time. Look closely and remember where each critter is hiding.'));
        const status = make('p', 'pc-academy-memory-status', 'Moves: 0 · Pairs: 0 / 4');
        const grid = make('div', 'pc-academy-memory-grid');
        const board = shuffle(['🐕','🐕','🐈','🐈','🐹','🐹','🦉','🦉']);
        memory = { board, open: [], matched: new Set(), moves: 0, lock: false, timer: null };
        board.forEach((emoji, index) => {
            const card = button('?', () => {
                if (!memory || memory.lock || memory.matched.has(index) || memory.open.includes(index)) return;
                card.textContent = emoji; card.classList.add('flipped'); memory.open.push(index);
                if (memory.open.length !== 2) return;
                memory.moves++; status.textContent = 'Moves: ' + memory.moves + ' · Pairs: ' + (memory.matched.size / 2) + ' / 4';
                const [a, b] = memory.open;
                if (board[a] === board[b]) {
                    memory.matched.add(a); memory.matched.add(b); memory.open = [];
                    grid.children[a].classList.add('matched'); grid.children[b].classList.add('matched');
                    status.textContent = 'Moves: ' + memory.moves + ' · Pairs: ' + (memory.matched.size / 2) + ' / 4';
                    if (memory.matched.size === 8) { addReward('brain'); status.textContent = 'All pairs found! Great observation!'; stage.querySelector('.pc-academy-memory-next').hidden = false; }
                } else {
                    memory.lock = true;
                    memory.timer = setTimeout(() => {
                        [a,b].forEach((n) => { grid.children[n].textContent = '?'; grid.children[n].classList.remove('flipped'); });
                        memory.open = []; memory.lock = false;
                    }, 720);
                }
            }, 'pc-academy-memory-card');
            card.setAttribute('aria-label', 'Hidden memory card ' + (index + 1));
            grid.appendChild(card);
        });
        const footer = make('div', 'pc-academy-action-row');
        const restart = button('Shuffle cards', startMemory, 'pc-academy-btn');
        const next = button('Play again →', startMemory, 'pc-academy-btn pc-academy-memory-next'); next.hidden = true;
        footer.append(restart, next); stage.append(status, grid, footer); content.appendChild(stage);
    };
    const startCreative = () => {
        const track = TRACKS.find((t) => t.id === 'creative');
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
        [['Small',4],['Medium',8],['Large',16]].forEach(([label,n]) => { const o = document.createElement('option'); o.value = n; o.textContent = label + ' brush'; sizeSelect.appendChild(o); });
        sizeSelect.addEventListener('change', () => { size = Number(sizeSelect.value); });
        tools.appendChild(sizeSelect);
        const canvas = document.createElement('canvas'); canvas.width = 720; canvas.height = 390; canvas.className = 'pc-academy-canvas'; canvas.setAttribute('aria-label', 'Drawing area');
        const ctx = canvas.getContext('2d'); ctx.fillStyle = '#fffdf8'; ctx.fillRect(0,0,canvas.width,canvas.height);
        const point = (e) => { const r = canvas.getBoundingClientRect(); return { x:(e.clientX-r.left)*canvas.width/r.width, y:(e.clientY-r.top)*canvas.height/r.height }; };
        canvas.addEventListener('pointerdown', (e) => { drawing = true; canvas.setPointerCapture(e.pointerId); const p = point(e); ctx.beginPath(); ctx.moveTo(p.x,p.y); ctx.strokeStyle = color; ctx.lineWidth = size; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; marks++; });
        canvas.addEventListener('pointermove', (e) => { if (!drawing) return; const p = point(e); ctx.lineTo(p.x,p.y); ctx.stroke(); });
        const stop = () => { drawing = false; }; canvas.addEventListener('pointerup', stop); canvas.addEventListener('pointercancel', stop);
        const actions = make('div', 'pc-academy-action-row');
        actions.append(button('Clear canvas', () => { ctx.fillStyle='#fffdf8'; ctx.fillRect(0,0,canvas.width,canvas.height); marks=0; }, 'pc-academy-btn'));
        actions.append(button('Save drawing', () => {
            if (!marks) { PC.toast('Draw something first, then save your picture.', 'warn'); return; }
            const link = document.createElement('a'); link.download = 'critter-academy-art.png'; link.href = canvas.toDataURL('image/png'); link.click(); addReward('creative');
        }, 'pc-academy-btn'));
        stage.append(tools, canvas, actions, make('p', 'pc-academy-small', 'Choose a color, draw with a mouse or touch, then save your picture as a PNG.'));
        content.appendChild(stage);
        drawEngine = { clear: () => { drawing = false; } };
    };
    const startTyping = () => {
        const track = TRACKS.find((t) => t.id === 'typing');
        content.replaceChildren(); backBar(track);
        const stage = make('section', 'pc-academy-activity pc-academy-typing');
        stage.append(make('span', 'pc-academy-eyebrow', 'TYPE WITH CARE'), make('h2', '', 'Follow the glowing trail'));
        typingPhrase = PHRASES[Math.floor(Math.random() * PHRASES.length)];
        const target = make('p', 'pc-academy-typing-target', typingPhrase);
        const input = document.createElement('textarea'); input.className = 'pc-in pc-academy-typing-input'; input.rows = 3; input.setAttribute('aria-label', 'Type the sentence shown above'); input.autocomplete = 'off'; input.spellcheck = false;
        const live = make('p', 'pc-academy-small', 'Start typing to see your accuracy and speed.');
        timerStart = 0;
        let submitted = false;
        input.addEventListener('input', () => {
            if (submitted) return;
            if (!timerStart && input.value.length) timerStart = performance.now();
            const typed = input.value, correct = typed.split('').filter((ch,i) => ch === typingPhrase[i]).length;
            const elapsed = timerStart ? Math.max(1, (performance.now() - timerStart) / 60000) : 1;
            live.textContent = 'Accuracy: ' + (typed.length ? Math.round(correct / typed.length * 100) : 100) + '% · Speed: ' + (typed.length ? Math.round(correct / 5 / elapsed) : 0) + ' WPM';
            target.classList.toggle('pc-academy-typing-done', typed === typingPhrase);
        });
        const feedback = make('div', 'pc-academy-feedback'); feedback.setAttribute('aria-live','polite');
        const submit = button('Check typing', () => {
            if (submitted) return;
            const correct = input.value.split('').filter((ch,i) => ch === typingPhrase[i]).length;
            const accuracy = input.value.length ? correct / input.value.length : 0;
            if (input.value.trim() && accuracy >= 0.75) {
                submitted = true; input.disabled = true; submit.disabled = true;
                addReward('typing');
                const elapsed = timerStart ? Math.max(1, (performance.now() - timerStart) / 60000) : 1;
                showFeedback(feedback, true, 'Great practice! ' + Math.round(accuracy * 100) + '% accuracy · ' + Math.round(correct / 5 / elapsed) + ' WPM.');
            } else showFeedback(feedback, false, 'Keep going: aim for at least 75% accuracy. Compare your text to the trail above.');
        }, 'pc-academy-btn');
        const next = button('New sentence →', startTyping, 'pc-academy-btn'); stage.append(target,input,live,submit,feedback,next); content.appendChild(stage);
    };
    level.addEventListener('change', () => { state.level = level.value; sync(); if (active === 'math') nextQuiz(); });
    const cleanup = () => {
        clearMemoryTimer();
        if (drawEngine) drawEngine.clear();
        currentWindow = null;
    };
    const rec = PC.WM.open({ key: 'academy', title: 'Critter Academy', icon: '🎓', el: root, w: 900, h: 700, onClose: cleanup });
    currentWindow = rec;
    rec.academy = { showHome, startTrack, get progress() { return state; } };
    showHome();
    return rec;
}

window.CritterAcademy = { open, tracks: TRACKS.map((track) => ({ id: track.id, title: track.title })), saveKey: SAVE_KEY };
})();
