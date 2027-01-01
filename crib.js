/* ============================================================
   CyberCritters Digital Crib
   Room interactions, Y2K window manager, virtual pets, arcade,
   CyberCoins, decor and the terminal.

   Ported from the digital-crib reference. The blog section reads
   the site's real data/articles.json instead of demo posts.
   ============================================================ */

// -----------------------------------------------------------------
        // 1. CYBER-CRITTERS ROSTER
        // -----------------------------------------------------------------
        const CRITTER_DB = [
            {
                id: 'iggybyte',
                name: 'IGGY-BYTE',
                icon: '🐶',
                type: 'CYBER BOSTON TERRIER',
                cost: 0,
                unlocked: true,
                quote: 'Secure Your Paw! Perimeter firewall active & chasing the Cyber Tennis Ball!',
                svg: `
                    <g>
                        <!-- Outer Holo Ring -->
                        <circle cx="45" cy="36" r="34" fill="rgba(12, 22, 42, 0.92)" stroke="#38e8ff" stroke-width="2.5"/>
                        <!-- Tall Pointed Boston Terrier Bat Ears -->
                        <polygon points="22,28 15,2 37,18" fill="#131720" stroke="#38e8ff" stroke-width="1.8"/>
                        <polygon points="24,25 19,8 33,19" fill="#e89cb0"/>
                        <polygon points="68,28 75,2 53,18" fill="#131720" stroke="#38e8ff" stroke-width="1.8"/>
                        <polygon points="66,25 71,8 57,19" fill="#e89cb0"/>
                        <!-- White Tuxedo Chest & Sleek Black Shoulders with Pink/Cyan Traces -->
                        <path d="M25,47 L28,66 L62,66 L65,47 Z" fill="#131720" stroke="#38e8ff" stroke-width="1.6"/>
                        <path d="M35,48 L38,66 L52,66 L55,48 Z" fill="#f8fafc"/>
                        <path d="M29,51 L33,56 L33,63" fill="none" stroke="#ff2ec4" stroke-width="2" stroke-linecap="round"/>
                        <path d="M61,51 L57,56 L57,63" fill="none" stroke="#00f3ff" stroke-width="2" stroke-linecap="round"/>
                        <!-- Boston Terrier Tuxedo Head -->
                        <ellipse cx="45" cy="30" rx="21" ry="18" fill="#131720" stroke="#38e8ff" stroke-width="1.8"/>
                        <!-- Broad White Forehead Blaze & Rounded Muzzle -->
                        <path d="M40,13 Q45,11 50,13 L55,39 Q45,48 35,39 Z" fill="#f8fafc"/>
                        <!-- Sparkling Dark Brown Eyes with Dual Catchlights -->
                        <circle cx="34" cy="27" r="5.6" fill="#4e2c18" stroke="#ffffff" stroke-width="1.3"/>
                        <circle cx="34" cy="27" r="3.2" fill="#090414"/>
                        <circle cx="32.4" cy="25.2" r="1.5" fill="#ffffff"/>
                        <circle cx="35.6" cy="28.6" r="0.7" fill="#ffffff"/>
                        <circle cx="56" cy="27" r="5.6" fill="#4e2c18" stroke="#ffffff" stroke-width="1.3"/>
                        <circle cx="56" cy="27" r="3.2" fill="#090414"/>
                        <circle cx="54.4" cy="25.2" r="1.5" fill="#ffffff"/>
                        <circle cx="57.6" cy="28.6" r="0.7" fill="#ffffff"/>
                        <!-- Cute Rosy Cheek Blush Strokes -->
                        <line x1="23" y1="34" x2="27" y2="31" stroke="#f472b6" stroke-width="2" stroke-linecap="round"/>
                        <line x1="27" y1="35" x2="30" y2="32" stroke="#f472b6" stroke-width="1.8" stroke-linecap="round"/>
                        <line x1="63" y1="34" x2="67" y2="31" stroke="#f472b6" stroke-width="2" stroke-linecap="round"/>
                        <line x1="60" y1="35" x2="63" y2="32" stroke="#f472b6" stroke-width="1.8" stroke-linecap="round"/>
                        <!-- Glossy Nose & Happy Open Smile with Pink Tongue -->
                        <ellipse cx="45" cy="33" rx="5.2" ry="3.6" fill="#0f172a"/>
                        <path d="M37,39 Q45,45 53,39 Q50,47 45,47 Q40,47 37,39 Z" fill="#450a0a"/>
                        <path d="M41,42 Q45,49 49,42 Z" fill="#fb7185"/>
                        <!-- Segmented Teal Cyber Collar + Glowing Pink Square Reactor Tag -->
                        <path d="M26,46 Q45,52 64,46" fill="none" stroke="#28d6e8" stroke-width="4.5" stroke-linecap="round"/>
                        <rect x="40" y="47" width="10" height="8" rx="2" fill="#1e293b" stroke="#28d6e8" stroke-width="1.2"/>
                        <rect x="42" y="49" width="6" height="4" rx="1" fill="#ff2ec4"/>
                        <!-- Glowing Cyber Tennis Ball -->
                        <circle cx="77" cy="48" r="8" fill="#c8ff1a" stroke="#00f3ff" stroke-width="1.6"/>
                        <path d="M71,44 Q77,48 71,52 M83,44 Q77,48 83,52" fill="none" stroke="#ffffff" stroke-width="1.3"/>
                    </g>
                `
            },
            {
                id: 'kodavolt',
                name: 'BLIZZARD-BOLT',
                icon: '🐺',
                type: 'WHITE CYBER SHEPSKY',
                cost: 100,
                unlocked: true,
                quote: 'Awooo-byte! White-fur firewall online — tracking zero-day packets!',
                svg: `
                    <g>
                        <circle cx="45" cy="36" r="34" fill="rgba(15, 25, 44, 0.88)" stroke="#00f3ff" stroke-width="2.5"/>
                        <!-- White Shepsky ears and soft silver inner fur -->
                        <polygon points="20,26 15,3 35,16" fill="#f8fafc" stroke="#00f3ff" stroke-width="2"/>
                        <polygon points="22,23 19,8 31,17" fill="#cbd5e1"/>
                        <polygon points="70,26 75,3 55,16" fill="#f8fafc" stroke="#00f3ff" stroke-width="2"/>
                        <polygon points="68,23 71,8 59,17" fill="#cbd5e1"/>
                        <!-- Snow-white cyber chest -->
                        <path d="M25,46 L29,66 L61,66 L65,46 Z" fill="#f8fafc" stroke="#00f3ff" stroke-width="2"/>
                        <path d="M35,49 L39,58 L45,53 L51,61 L56,49" fill="none" stroke="#39ff14" stroke-width="2.2"/>
                        <circle cx="45" cy="58" r="2.5" fill="#ff00a0"/>
                        <!-- White Shepsky head and pale mask -->
                        <ellipse cx="45" cy="30" rx="22" ry="18" fill="#f8fafc" stroke="#00f3ff" stroke-width="2"/>
                        <path d="M28,30 C28,20 38,20 45,26 C52,20 62,20 62,30 C62,41 55,46 45,46 C35,46 28,41 28,30 Z" fill="#e8eef5"/>
                        <path d="M31,23 L38,25 L41,29 M59,23 L52,25 L49,29" fill="none" stroke="#00f3ff" stroke-width="1.8"/>
                        <!-- Piercing ice-blue cyber eyes -->
                        <circle cx="35" cy="29" r="5" fill="#00f3ff" stroke="#000000" stroke-width="1.5"/>
                        <circle cx="35" cy="29" r="2.2" fill="#000000"/>
                        <circle cx="33.5" cy="27.5" r="1.2" fill="#ffffff"/>
                        <circle cx="55" cy="29" r="5" fill="#00f3ff" stroke="#000000" stroke-width="1.5"/>
                        <circle cx="55" cy="29" r="2.2" fill="#000000"/>
                        <circle cx="53.5" cy="27.5" r="1.2" fill="#ffffff"/>
                        <!-- Prominent Jet-Black Shepsky Nose & Smile -->
                        <path d="M39.5,35.2 Q45,33.4 50.5,35.2 Q49.6,39.8 45,41.2 Q40.4,39.8 39.5,35.2 Z" fill="#000000" stroke="#000000" stroke-width="0.6"/>
                        <ellipse cx="43.5" cy="36.1" rx="1.2" ry="0.55" fill="#ffffff" opacity="0.28"/>
                        <line x1="45" y1="41.0" x2="45" y2="43.2" stroke="#000000" stroke-width="1.5"/>
                        <path d="M38.5,42.2 Q45,46.2 51.5,42.2" fill="none" stroke="#000000" stroke-width="1.8" stroke-linecap="round"/>
                        <path d="M42.2,44.0 Q45,49.0 47.8,44.0" fill="#ff00a0"/>
                        <!-- Glowing cyber collar -->
                        <path d="M27,46 Q45,52 63,46" fill="none" stroke="#39ff14" stroke-width="3.5"/>
                        <circle cx="45" cy="49" r="4" fill="#00f3ff" stroke="#ffffff" stroke-width="1.2"/>
                    </g>
                `
            },
            {
                id: 'bramcore',
                name: 'BRAM-CORE',
                icon: '🐻',
                type: 'CYBER BEAR CUB',
                cost: 150,
                unlocked: true,
                quote: 'Grrr-byte! Honey-pot encryption shields at 100% capacity!',
                svg: `
                    <g>
                        <circle cx="45" cy="36" r="34" fill="rgba(38, 20, 12, 0.88)" stroke="#f59e0b" stroke-width="2.5"/>
                        <!-- Round Bear Cub Ears -->
                        <circle cx="23" cy="15" r="9" fill="#5c2d16" stroke="#fbbf24" stroke-width="2"/>
                        <circle cx="23" cy="15" r="4.5" fill="#d97706"/>
                        <circle cx="67" cy="15" r="9" fill="#5c2d16" stroke="#fbbf24" stroke-width="2"/>
                        <circle cx="67" cy="15" r="4.5" fill="#d97706"/>
                        <!-- Bear Cub Chest with Honey-Comb Cyber Core -->
                        <path d="M24,46 L28,66 L62,66 L66,46 Z" fill="#5c2d16" stroke="#fbbf24" stroke-width="2"/>
                        <polygon points="41,51 49,51 53,57 49,63 41,63 37,57" fill="#fbbf24" stroke="#00f3ff" stroke-width="1.5"/>
                        <!-- Round Bear Cub Head -->
                        <ellipse cx="45" cy="31" rx="22" ry="18" fill="#5c2d16" stroke="#fbbf24" stroke-width="2"/>
                        <!-- Tan Bear Snout Patch -->
                        <ellipse cx="45" cy="36" rx="11" ry="8" fill="#fde68a"/>
                        <!-- Cute Bear Eyes & Cyber Visor Monocle -->
                        <circle cx="34" cy="27" r="4.5" fill="#090414" stroke="#ffffff" stroke-width="1.2"/>
                        <circle cx="33" cy="25.5" r="1.5" fill="#ffffff"/>
                        <circle cx="56" cy="27" r="4.5" fill="#090414" stroke="#ffffff" stroke-width="1.2"/>
                        <circle cx="55" cy="25.5" r="1.5" fill="#ffffff"/>
                        <!-- Green Tech Monocle on Right Eye -->
                        <rect x="49" y="21" width="14" height="11" rx="3" fill="rgba(57, 255, 20, 0.28)" stroke="#39ff14" stroke-width="1.8"/>
                        <!-- Bear Nose & Smile -->
                        <ellipse cx="45" cy="34" rx="5" ry="3.5" fill="#291309"/>
                        <path d="M40,39 Q45,43 50,39" fill="none" stroke="#291309" stroke-width="2" stroke-linecap="round"/>
                        <!-- Rosy Cheeks -->
                        <circle cx="27" cy="34" r="3.5" fill="#fb7185"/>
                        <circle cx="63" cy="34" r="3.5" fill="#fb7185"/>
                    </g>
                `
            },
            {
                id: 'spikenode',
                name: 'SPIKE-NODE',
                icon: '🦔',
                type: 'CYBER HEDGEHOG',
                cost: 200,
                unlocked: true,
                quote: 'Zap-quill! Fiber-optic spikes deflecting all incoming phishing lures!',
                svg: `
                    <g>
                        <circle cx="45" cy="36" r="34" fill="rgba(26, 14, 46, 0.88)" stroke="#ff00a0" stroke-width="2.5"/>
                        <!-- Glowing Cyber Quills / Spikes Crown -->
                        <polygon points="45,2 37,18 53,18" fill="#00f3ff" stroke="#ffffff" stroke-width="1.2"/>
                        <polygon points="25,6 24,22 38,16" fill="#ff00a0" stroke="#00f3ff" stroke-width="1.5"/>
                        <polygon points="65,6 66,22 52,16" fill="#ff00a0" stroke="#00f3ff" stroke-width="1.5"/>
                        <polygon points="12,18 18,32 28,22" fill="#39ff14" stroke="#090414" stroke-width="1.5"/>
                        <polygon points="78,18 72,32 62,22" fill="#39ff14" stroke="#090414" stroke-width="1.5"/>
                        <!-- Hedgehog Body & Circuit Belly -->
                        <ellipse cx="45" cy="52" rx="18" ry="13" fill="#475569" stroke="#00f3ff" stroke-width="2"/>
                        <line x1="37" y1="52" x2="53" y2="52" stroke="#39ff14" stroke-width="2"/>
                        <line x1="40" y1="57" x2="50" y2="57" stroke="#00f3ff" stroke-width="2"/>
                        <!-- Hedgehog Face -->
                        <ellipse cx="45" cy="34" rx="20" ry="15" fill="#fde68a" stroke="#ff00a0" stroke-width="2"/>
                        <!-- Cute Round Ears -->
                        <circle cx="26" cy="24" r="5" fill="#f59e0b" stroke="#00f3ff" stroke-width="1.5"/>
                        <circle cx="64" cy="24" r="5" fill="#f59e0b" stroke="#00f3ff" stroke-width="1.5"/>
                        <!-- Expressive Eyes -->
                        <circle cx="35" cy="31" r="4.5" fill="#090414" stroke="#fff" stroke-width="1.2"/>
                        <circle cx="34" cy="29.5" r="1.4" fill="#00f3ff"/>
                        <circle cx="55" cy="31" r="4.5" fill="#090414" stroke="#fff" stroke-width="1.2"/>
                        <circle cx="54" cy="29.5" r="1.4" fill="#00f3ff"/>
                        <!-- Boopable Hedgehog Snout & Smile -->
                        <circle cx="45" cy="36" r="4" fill="#be185d"/>
                        <path d="M40,41 Q45,45 50,41" fill="none" stroke="#451a03" stroke-width="2" stroke-linecap="round"/>
                        <!-- Cute Little Paws -->
                        <ellipse cx="32" cy="49" rx="5" ry="3.5" fill="#fde68a" stroke="#00f3ff" stroke-width="1.2"/>
                        <ellipse cx="58" cy="49" rx="5" ry="3.5" fill="#fde68a" stroke="#00f3ff" stroke-width="1.2"/>
                    </g>
                `
            },
            {
                id: 'gettyspaghetti',
                name: 'GEDDY-SPAGHETTI',
                icon: '🐱',
                type: 'CYBER ORANGE TABBY CAT',
                cost: 250,
                unlocked: true,
                quote: 'Purr-otected! Tabby traces synced and whisker sensors online.',
                svg: `
                    <g>
                        <circle cx="45" cy="36" r="34" fill="rgba(43, 21, 12, 0.88)" stroke="#ff9d24" stroke-width="2.5"/>
                        <path d="M24,26 L19,4 L38,17 Z" fill="#f59e0b" stroke="#00f3ff" stroke-width="2"/>
                        <path d="M66,26 L71,4 L52,17 Z" fill="#f59e0b" stroke="#00f3ff" stroke-width="2"/>
                        <path d="M26,21 L23,10 L33,18 M64,21 L67,10 L57,18" fill="#f9a8d4"/>
                        <ellipse cx="45" cy="32" rx="23" ry="20" fill="#f59e0b" stroke="#00f3ff" stroke-width="2"/>
                        <path d="M31,24 L37,29 M45,20 L45,27 M59,24 L53,29" stroke="#9a3412" stroke-width="3" stroke-linecap="round"/>
                        <ellipse cx="35" cy="31" rx="4.5" ry="5.5" fill="#a3e635" stroke="#422006" stroke-width="1.2"/>
                        <ellipse cx="55" cy="31" rx="4.5" ry="5.5" fill="#a3e635" stroke="#422006" stroke-width="1.2"/>
                        <ellipse cx="35" cy="31" rx="1.5" ry="3.8" fill="#090414"/>
                        <ellipse cx="55" cy="31" rx="1.5" ry="3.8" fill="#090414"/>
                        <path d="M37,37 Q45,33 53,37 L50,43 Q45,47 40,43 Z" fill="#fff1d6"/>
                        <path d="M42,37 L48,37 L45,40 Z" fill="#422006"/>
                        <path d="M45,40 Q41,45 37,42 M45,40 Q49,45 53,42" fill="none" stroke="#422006" stroke-width="1.5"/>
                        <path d="M38,40 L17,36 M38,43 L16,45 M52,40 L73,36 M52,43 L74,45" stroke="#fef3c7" stroke-width="1.4"/>
                        <path d="M29,51 Q45,58 61,51" fill="none" stroke="#00f3ff" stroke-width="3"/>
                        <path d="M37,54 L41,60 L45,55 L49,60 L53,54" fill="none" stroke="#39ff14" stroke-width="2"/>
                        <circle cx="45" cy="55" r="3" fill="#111827" stroke="#ff00a0" stroke-width="1.5"/>
                    </g>
                `
            },
            {
                id: 'hamster',
                name: 'HAMSTER-PLUMBER',
                icon: '🐹',
                type: 'CYBER HAMSTER',
                cost: 300,
                unlocked: true,
                quote: 'Tunnel network secured. Cyber glasses calibrated; all clear.',
                svg: `
                    <g>
                        <circle cx="45" cy="36" r="34" fill="rgba(35, 25, 18, 0.9)" stroke="#39ff14" stroke-width="2.5"/>
                        <!-- Compact ears peeking neatly beneath the trucker hat -->
                        <circle cx="29.5" cy="28" r="5.6" fill="#b77949" stroke="#00f3ff" stroke-width="1.5"/>
                        <circle cx="29.5" cy="28" r="2.8" fill="#f9a8a8"/>
                        <circle cx="60.5" cy="28" r="5.6" fill="#b77949" stroke="#00f3ff" stroke-width="1.5"/>
                        <circle cx="60.5" cy="28" r="2.8" fill="#f9a8a8"/>
                        <!-- Natural fur body -->
                        <ellipse cx="45" cy="53.5" rx="12.6" ry="8.8" fill="#c89262" stroke="#f59e0b" stroke-width="1.5"/>
                        <ellipse cx="45" cy="54" rx="7.2" ry="5.6" fill="#f1dfc4"/>
                        <!-- Cute paws tucked neatly inside ring -->
                        <ellipse cx="36.8" cy="60.8" rx="3.2" ry="1.9" fill="#b77949" stroke="#7c4f2b" stroke-width="0.8"/>
                        <ellipse cx="53.2" cy="60.8" rx="3.2" ry="1.9" fill="#b77949" stroke="#7c4f2b" stroke-width="0.8"/>
                        <!-- Subtle cyber brackets safely inside the green circle -->
                        <path d="M31.5,52.5 L29,52.5 L29,55.8 M58.5,52.5 L61,52.5 L61,55.8" fill="none" stroke="#00f3ff" stroke-width="1.3" stroke-linecap="round"/>
                        <circle cx="29" cy="57" r="1.1" fill="#39ff14"/>
                        <circle cx="61" cy="57" r="1.1" fill="#39ff14"/>
                        <!-- Round cheeky head -->
                        <ellipse cx="45" cy="37.5" rx="15.8" ry="13.5" fill="#ead7bd" stroke="#f59e0b" stroke-width="1.5"/>
                        <ellipse cx="36.6" cy="39.2" rx="5.7" ry="4.9" fill="#f5c5b5"/>
                        <ellipse cx="53.4" cy="39.2" rx="5.7" ry="4.9" fill="#f5c5b5"/>
                        <circle cx="38.2" cy="34.8" r="3" fill="#211711"/>
                        <circle cx="51.8" cy="34.8" r="3" fill="#211711"/>
                        <circle cx="37.4" cy="34" r="0.95" fill="#fff"/>
                        <circle cx="51" cy="34" r="0.95" fill="#fff"/>
                        <circle cx="45" cy="39.2" r="2.2" fill="#854d3d"/>
                        <path d="M42.7,42.2 Q45,44.4 47.3,42.2" fill="none" stroke="#6b3f32" stroke-width="1.25" stroke-linecap="round"/>
                        <!-- Bold, definable cyber glasses -->
                        <circle cx="38.2" cy="34.8" r="5.3" fill="rgba(120, 235, 255, 0.22)" stroke="#090b10" stroke-width="2.4"/>
                        <circle cx="51.8" cy="34.8" r="5.3" fill="rgba(120, 235, 255, 0.22)" stroke="#090b10" stroke-width="2.4"/>
                        <circle cx="38.2" cy="34.8" r="6.1" fill="none" stroke="#00f3ff" stroke-width="0.7" opacity="0.85"/>
                        <circle cx="51.8" cy="34.8" r="6.1" fill="none" stroke="#00f3ff" stroke-width="0.7" opacity="0.85"/>
                        <path d="M43.5,34.4 Q45,33.3 46.5,34.4" fill="none" stroke="#090b10" stroke-width="2.2" stroke-linecap="round"/>
                        <path d="M32.9,33.6 L29.4,32.0 M57.1,33.6 L60.6,32.0" stroke="#090b10" stroke-width="2.2" stroke-linecap="round"/>
                        <circle cx="33.4" cy="33.8" r="0.9" fill="#00f3ff"/>
                        <circle cx="56.6" cy="33.8" r="0.9" fill="#00f3ff"/>
                        <!-- Black Meat Trucker Hat -->
                        <ellipse cx="45" cy="10.2" rx="2.1" ry="1.1" fill="#181a20" stroke="#4b5563" stroke-width="0.7"/>
                        <path d="M31.5,24.2 C31.5,14.2 37.2,10.5 45,10.5 C52.8,10.5 58.5,14.2 58.5,24.2 Z" fill="#121317" stroke="#4b5563" stroke-width="1"/>
                        <path d="M29.2,24.6 Q45,21.2 60.8,24.6 Q58.5,27.8 45,26.3 Q31.5,27.8 29.2,24.6 Z" fill="#0d0e12" stroke="#4b5563" stroke-width="0.9"/>
                        <text x="45" y="19.6" text-anchor="middle" fill="#f3f4f6" font-family="Georgia,serif" font-style="italic" font-weight="700" font-size="7.4" letter-spacing="0.2">Meat</text>
                        <path d="M36.5,22.2 L42.8,20.4 L41.5,21.7 L46.2,20.5 L45,21.6 L53.5,20.7 L44.3,22.4 L45.3,21.4 L40.6,22.5 L41.7,21.4 Z" fill="#f3f4f6"/>
                    </g>
                `
            }
        ];

        let state = {
            bitz: 250,
            activeCritterId: 'iggybyte',
            level: 5,
            xp: 60,
            hunger: 90,
            energy: 95,
            happy: 100,
            crtEnabled: true,
            fireplaceOn: true,
            topZ: 35
        };

        // `let` does not create a window property, and crib3d.js needs to read
        // which critter is active when the 3D scene boots.
        window.state = state;

        // -----------------------------------------------------------------
        // ONE-TIME REWARD LEDGER
        //
        // Several things in the crib used to pay BITZ on every click, so a
        // visitor could hold a button down and mint currency forever. Every
        // payout that is meant to happen once now goes through claimOnce(),
        // which records the milestone id in the SAME save object the rest of
        // the progress uses -- no second storage key for the same data.
        // -----------------------------------------------------------------
        const claimedRewards = Object.create(null);

        function hasClaimed(id) {
            return claimedRewards[id] === true;
        }

        /* Pays `amount` the first time `id` is seen and 0 every time after.
           Returns what was actually paid so callers can word their message. */
        function claimOnce(id, amount) {
            if (claimedRewards[id]) { return 0; }
            claimedRewards[id] = true;
            state.bitz += amount;
            updateStatsUI();
            return amount;
        }

        /* The room's own feedback line. The old 2D room had a separate mood
           caption; that element is gone, so everything lands on the habitat
           toast, which is the one status line still on screen. */
        function cribFeedback(detail) {
            const toast = document.getElementById('petActionToast');
            if (toast && detail) { toast.textContent = detail; }
        }

        // -----------------------------------------------------------------
        // 1B. CYBERCRITTERS BLOG & RESEARCH (4 OFFICIAL PILLARS)
        // -----------------------------------------------------------------
        // -----------------------------------------------------------------
        // REAL CYBERCRITTERS ARTICLES
        // Loaded from data/articles.json -- the same file blog.html,
        // article.html and the article editor read and write, so anything
        // published through the admin console appears here with no extra step.
        // -----------------------------------------------------------------
        let BLOG_POSTS = [];
        const DEFAULT_PILLAR = '01. BLOG & RESEARCH';

        function stripHtml(value) {
            // DOMParser builds an inert document. Assigning to innerHTML on a
            // live element would make the browser fetch every <img> in the
            // article body just to count its words -- ~16 MB on first load.
            try {
                const doc = new DOMParser().parseFromString(String(value || ''), 'text/html');
                return (doc.body.textContent || '').replace(/\s+/g, ' ').trim();
            } catch (e) {
                return String(value || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
            }
        }

        function estimateReadTime(text) {
            const words = stripHtml(text).split(' ').filter(Boolean).length;
            return Math.max(1, Math.round(words / 200)) + ' MIN READ';
        }

        function toCribPost(article) {
            const html = typeof article.bodyHtml === 'string' && article.bodyHtml
                ? article.bodyHtml
                : '<p>' + stripHtml(article.body) + '</p>';
            const plain = stripHtml(html);
            return {
                id: article.id,
                title: article.title || 'Untitled',
                author: article.author || 'CyberCritters team',
                date: article.isoDate || '',
                dateLabel: article.dateLabel || article.isoDate || '',
                category: article.category || DEFAULT_PILLAR,
                readTime: estimateReadTime(plain),
                summary: plain.length > 180 ? plain.slice(0, 180).trim() + '\u2026' : plain,
                contentHtml: html,
                imageSrc: article.imageSrc || '',
                imageAlt: article.imageAlt || article.title || ''
            };
        }

        function loadRealArticles() {
            if (typeof window.fetch !== 'function') { return Promise.resolve([]); }
            return window.fetch('data/articles.json', { cache: 'no-cache' })
                .then(function (res) {
                    if (!res.ok) { throw new Error('articles unavailable'); }
                    return res.json();
                })
                .then(function (list) {
                    return Array.isArray(list) ? list.filter(function (a) {
                        return a && typeof a.title === 'string' &&
                               (typeof a.body === 'string' || typeof a.bodyHtml === 'string');
                    }).map(toCribPost) : [];
                })
                .catch(function () { return []; });
        }

        let currentBlogTab = 'blog'; // 'blog' | 'tips' | 'adoptions'
        let IGGY_TIPS = [];
        let ADOPTION_DOGS = [];
        let iggyTipsLoaded = false;
        let iggyTipsLoading = false;
        let adoptionsLoaded = false;
        let adoptionsLoading = false;

        const IGGY_TIPS_STORAGE_KEY = 'cybercritters_iggy_tips';
        const ADOPTIONS_STORAGE_KEY = 'cybercritters_adoption_dogs';
        const ADOPTIONS_REPO = {
            owner: 'CyberCrittersCEO',
            repo: 'CyberCrittersWebsite',
            branch: 'main',
            path: 'data/adoptions.json',
            tipsPath: 'data/iggy-tips.json'
        };

        /* Shows how many published articles sit under each pillar. */
        function updatePillarCounts() {
            ['01. BLOG & RESEARCH', '02. SECURITY UPDATES',
             '03. PRACTICAL GUIDANCE', '04. AWARENESS & OUTREACH'].forEach(function (cat) {
                const el = document.getElementById('pillarCount' + cat.slice(0, 2));
                if (!el) { return; }
                const n = BLOG_POSTS.filter(function (p) { return p.category === cat; }).length;
                el.textContent = n ? n + (n === 1 ? ' post' : ' posts') : 'none yet';
                el.className = 'inline-block ml-1 font-pixel text-[8px] ' + (n ? 'text-[#39ff14]' : 'text-gray-500');
            });
        }

        function isSafeExternalLink(url) {
            try {
                const u = new URL(String(url || '').trim());
                if ((u.protocol !== 'https:' && u.protocol !== 'http:') || u.username || u.password) return false;
                const h = String(u.hostname || '').toLowerCase().replace(/^\[|\]$/g, '');
                if (!h || h === 'localhost' || h === '0.0.0.0' || h === '::1' || h === '::'
                    || h.endsWith('.local') || h.endsWith('.internal') || h.endsWith('.localhost')) return false;
                if (/^127\.|^10\.|^192\.168\.|^169\.254\.|^0\./.test(h)) return false;
                if (/^172\.(?:1[6-9]|2\d|3[0-1])\./.test(h)) return false;
                if (/^(?:fc|fd|fe8|fe9|fea|feb)/i.test(h)) return false;
                return true;
            } catch (_) { return false; }
        }

        function readCachedJsonList(key) {
            try {
                const raw = window.localStorage.getItem(key);
                const parsed = raw ? JSON.parse(raw) : [];
                return Array.isArray(parsed) ? parsed : [];
            } catch (_) { return []; }
        }

        function writeCachedJsonList(key, list) {
            try {
                window.localStorage.setItem(key, JSON.stringify(list));
            } catch (_) {}
        }

        function isValidIggyTip(tip) {
            return Boolean(tip && typeof tip === 'object' && typeof tip.caption === 'string' && typeof tip.imageSrc === 'string');
        }

        function isValidAdoptionDog(dog) {
            return Boolean(dog && typeof dog === 'object' && typeof dog.title === 'string' && typeof dog.description === 'string');
        }

        function loadIggyTips() {
            if (iggyTipsLoading) return Promise.resolve(IGGY_TIPS);
            iggyTipsLoading = true;
            const cached = readCachedJsonList(IGGY_TIPS_STORAGE_KEY).filter(isValidIggyTip);
            if (!IGGY_TIPS.length && cached.length) {
                IGGY_TIPS = cached;
            }
            if (typeof window.fetch !== 'function') {
                iggyTipsLoaded = true;
                iggyTipsLoading = false;
                return Promise.resolve(IGGY_TIPS);
            }
            return window.fetch('data/iggy-tips.json', { cache: 'no-cache' })
                .then(function (res) {
                    if (!res.ok) throw new Error('iggy tips unavailable');
                    return res.json();
                })
                .then(function (list) {
                    const clean = Array.isArray(list) ? list.filter(isValidIggyTip) : [];
                    IGGY_TIPS = clean;
                    writeCachedJsonList(IGGY_TIPS_STORAGE_KEY, clean);
                    iggyTipsLoaded = true;
                    iggyTipsLoading = false;
                    return clean;
                })
                .catch(function () {
                    if (!IGGY_TIPS.length && cached.length) IGGY_TIPS = cached;
                    iggyTipsLoaded = true;
                    iggyTipsLoading = false;
                    return IGGY_TIPS;
                });
        }

        function loadAdoptionDogs() {
            if (adoptionsLoading) return Promise.resolve(ADOPTION_DOGS);
            adoptionsLoading = true;
            const cached = readCachedJsonList(ADOPTIONS_STORAGE_KEY).filter(isValidAdoptionDog);
            if (!ADOPTION_DOGS.length && cached.length) {
                ADOPTION_DOGS = cached;
            }
            if (typeof window.fetch !== 'function') {
                adoptionsLoaded = true;
                adoptionsLoading = false;
                return Promise.resolve(ADOPTION_DOGS);
            }
            function fetchUrl(path) {
                return window.fetch(path, { cache: 'no-cache' }).then(function (res) {
                    if (!res.ok) throw new Error('not found: ' + path);
                    return res.json();
                });
            }
            return fetchUrl('data/adoptions.json')
                .catch(function () { return fetchUrl('adoptions.json'); })
                .then(function (list) {
                    const clean = Array.isArray(list) ? list.filter(isValidAdoptionDog) : [];
                    ADOPTION_DOGS = clean;
                    writeCachedJsonList(ADOPTIONS_STORAGE_KEY, clean);
                    adoptionsLoaded = true;
                    adoptionsLoading = false;
                    return clean;
                })
                .catch(function () {
                    if (!ADOPTION_DOGS.length && cached.length) ADOPTION_DOGS = cached;
                    adoptionsLoaded = true;
                    adoptionsLoading = false;
                    return ADOPTION_DOGS;
                });
        }

        function syncBlogTabButtons() {
            const map = {
                blog: { id: 'tabBtnBlog', activeClass: 'text-[#39ff14]', idleClass: 'text-gray-300' },
                tips: { id: 'tabBtnTips', activeClass: 'text-[#00f3ff]', idleClass: 'text-cyan-300' },
                adoptions: { id: 'tabBtnAdopt', activeClass: 'text-[#fff01f]', idleClass: 'text-amber-200' }
            };
            Object.keys(map).forEach(function (tab) {
                const btn = document.getElementById(map[tab].id);
                if (!btn) return;
                const active = (tab === currentBlogTab);
                btn.setAttribute('aria-selected', active ? 'true' : 'false');
                btn.style.borderColor = active ? '#39ff14' : '';
                btn.style.boxShadow = active ? '0 0 8px rgba(57,255,20,0.45)' : '';
            });
            const search = document.getElementById('blogSearchInput');
            if (search) {
                search.placeholder = currentBlogTab === 'tips'
                    ? 'Search Iggy Tips...'
                    : (currentBlogTab === 'adoptions' ? 'Search dogs...' : 'Search blog posts...');
            }
        }

        function switchBlogTab(tab) {
            if (typeof playSfx === 'function') playSfx('click');
            currentBlogTab = (tab === 'tips' || tab === 'adoptions') ? tab : 'blog';
            const readerEl = document.getElementById('blogReaderView');
            if (readerEl && !readerEl.classList.contains('hidden')) {
                closeRoomArticle();
            }
            const dogForm = document.getElementById('dogAdminForm');
            if (dogForm && currentBlogTab !== 'adoptions') {
                dogForm.style.display = 'none';
            }
            const tipForm = document.getElementById('tipAdminForm');
            if (tipForm && currentBlogTab !== 'tips') {
                tipForm.style.display = 'none';
            }
            syncBlogTabButtons();
            renderBlogPosts();
            if (currentBlogTab === 'tips' && !iggyTipsLoaded) {
                loadIggyTips().then(function () {
                    if (currentBlogTab === 'tips') renderBlogPosts();
                });
            } else if (currentBlogTab === 'adoptions' && !adoptionsLoaded) {
                loadAdoptionDogs().then(function () {
                    if (currentBlogTab === 'adoptions') renderBlogPosts();
                });
            }
        }
        window.switchBlogTab = switchBlogTab;

        // Keep setBlogCategory as a safe alias so nothing can throw if called
        function setBlogCategory() {
            switchBlogTab('blog');
        }
        window.setBlogCategory = setBlogCategory;

        let dogFormUploadedDataUrl = '';
        let dogFormProcessedFile = null;
        let dogFormPhotoRemoved = false;

        function updateDogPhotoPreview(src, note) {
            const wrap = document.getElementById('dogPhotoPreviewWrap');
            const img = document.getElementById('dogPhotoPreviewImg');
            const noteEl = document.getElementById('dogPhotoPreviewNote');
            const removeBtn = document.getElementById('dogRemovePhotoBtn');
            if (!wrap || !img) return;
            if (src && isSafeImageSrc(src)) {
                img.src = src;
                wrap.style.display = 'block';
                if (noteEl) noteEl.textContent = note || 'Photo ready to show in post.';
                if (removeBtn) removeBtn.style.display = 'inline-block';
            } else {
                img.removeAttribute('src');
                wrap.style.display = 'none';
                if (noteEl) noteEl.textContent = '';
                if (removeBtn) removeBtn.style.display = 'none';
            }
        }

        function clearDogFormPhoto() {
            dogFormUploadedDataUrl = '';
            dogFormProcessedFile = null;
            dogFormPhotoRemoved = true;
            const urlInput = document.getElementById('dogImageInput');
            const fileInput = document.getElementById('dogImageFileInput');
            if (urlInput) urlInput.value = '';
            if (fileInput) fileInput.value = '';
            updateDogPhotoPreview('', '');
        }
        window.clearDogFormPhoto = clearDogFormPhoto;

        async function handleDogPhotoFileChange(ev) {
            const file = ev && ev.target && ev.target.files && ev.target.files[0] ? ev.target.files[0] : null;
            const status = document.getElementById('dogAdminStatus');
            if (!file) return;
            dogFormUploadedDataUrl = '';
            dogFormProcessedFile = null;
            if (status) status.textContent = 'Processing photo\u2026';
            try {
                const dataUrl = await readDogPhotoFileAsDataUrl(file);
                dogFormUploadedDataUrl = dataUrl;
                dogFormProcessedFile = file;
                dogFormPhotoRemoved = false;
                const urlInput = document.getElementById('dogImageInput');
                if (urlInput) urlInput.value = '';
                updateDogPhotoPreview(dataUrl, 'Uploaded photo attached — will display in post.');
                if (status) status.textContent = '';
            } catch (err) {
                if (status) status.textContent = (err && err.message) || 'Could not process image.';
            }
        }
        window.handleDogPhotoFileChange = handleDogPhotoFileChange;

        function handleDogPhotoUrlInput() {
            const url = (document.getElementById('dogImageInput')?.value || '').trim();
            if (url) {
                dogFormUploadedDataUrl = '';
                dogFormProcessedFile = null;
                dogFormPhotoRemoved = false;
                const fileInput = document.getElementById('dogImageFileInput');
                if (fileInput) fileInput.value = '';
                if (isSafeImageSrc(url)) {
                    updateDogPhotoPreview(url, 'Photo URL ready — will display in post.');
                } else {
                    updateDogPhotoPreview('', '');
                }
            } else if (!dogFormUploadedDataUrl) {
                updateDogPhotoPreview('', '');
            }
        }
        window.handleDogPhotoUrlInput = handleDogPhotoUrlInput;

        function resetDogFormToNew() {
            const form = document.getElementById('dogAdminForm');
            if (form) form.reset();
            const editIdEl = document.getElementById('dogEditIdInput');
            const heading = document.getElementById('dogFormHeading');
            const submitBtn = document.getElementById('dogFormSubmitBtn');
            const status = document.getElementById('dogAdminStatus');
            if (editIdEl) editIdEl.value = '';
            if (heading) heading.textContent = 'NEW REAL-LIFE DOG & CAT ADOPTION LISTING';
            if (submitBtn) submitBtn.textContent = 'PUBLISH DOG';
            if (status) status.textContent = '';
            dogFormUploadedDataUrl = '';
            dogFormProcessedFile = null;
            dogFormPhotoRemoved = false;
            updateDogPhotoPreview('', '');
        }

        function openEditAdoptionDog(dogId) {
            if (!adminUnlocked()) return;
            const dog = ADOPTION_DOGS.find(function (d) { return d.id === dogId; });
            if (!dog) return;
            if (currentBlogTab !== 'adoptions') {
                switchBlogTab('adoptions');
            }
            const form = document.getElementById('dogAdminForm');
            if (!form) return;

            const editIdEl = document.getElementById('dogEditIdInput');
            const titleEl = document.getElementById('dogTitleInput');
            const descEl = document.getElementById('dogDescInput');
            const linkEl = document.getElementById('dogLinkInput');
            const imgUrlEl = document.getElementById('dogImageInput');
            const fileEl = document.getElementById('dogImageFileInput');
            const adoptedEl = document.getElementById('dogAdoptedInput');
            const heading = document.getElementById('dogFormHeading');
            const submitBtn = document.getElementById('dogFormSubmitBtn');
            const status = document.getElementById('dogAdminStatus');

            if (editIdEl) editIdEl.value = dog.id || '';
            if (titleEl) titleEl.value = dog.title || '';
            if (descEl) descEl.value = dog.description || '';
            if (linkEl) linkEl.value = dog.linkUrl || '';
            if (fileEl) fileEl.value = '';
            if (adoptedEl) adoptedEl.checked = Boolean(dog.adopted);
            if (heading) heading.textContent = 'EDIT DOG & CAT ADOPTION LISTING';
            if (submitBtn) submitBtn.textContent = 'SAVE CHANGES';
            if (status) status.textContent = '';

            dogFormProcessedFile = null;
            dogFormPhotoRemoved = false;
            const existingSrc = String(dog.imageSrc || '').trim();
            if (/^data:image\//i.test(existingSrc)) {
                dogFormUploadedDataUrl = existingSrc;
                if (imgUrlEl) imgUrlEl.value = '';
                updateDogPhotoPreview(existingSrc, 'Current uploaded photo — upload a new file, paste a URL, or click Remove.');
            } else if (existingSrc) {
                dogFormUploadedDataUrl = '';
                if (imgUrlEl) imgUrlEl.value = existingSrc;
                updateDogPhotoPreview(existingSrc, 'Current photo URL — replace or click Remove.');
            } else {
                dogFormUploadedDataUrl = '';
                if (imgUrlEl) imgUrlEl.value = '';
                updateDogPhotoPreview('', '');
            }

            form.classList.remove('hidden');
            form.style.display = 'block';
            try { form.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (_) {}
        }
        window.openEditAdoptionDog = openEditAdoptionDog;

        function toggleDogForm(force) {
            const form = document.getElementById('dogAdminForm');
            if (!form || !adminUnlocked()) return;
            const currentlyHidden = form.style.display === 'none' || form.classList.contains('hidden');
            const show = typeof force === 'boolean' ? force : currentlyHidden;
            if (show) {
                const tipForm = document.getElementById('tipAdminForm');
                if (tipForm) tipForm.style.display = 'none';
                if (currentBlogTab !== 'adoptions') {
                    switchBlogTab('adoptions');
                }
                resetDogFormToNew();
            } else {
                resetDogFormToNew();
            }
            form.classList.remove('hidden');
            form.style.display = show ? 'block' : 'none';
            if (show) {
                try { form.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (_) {}
            }
        }
        window.toggleDogForm = toggleDogForm;

        let tipFormUploadedDataUrl = '';
        let tipFormProcessedFile = null;
        let tipFormPhotoRemoved = false;

        function updateTipPhotoPreview(src, note) {
            const wrap = document.getElementById('tipPhotoPreviewWrap');
            const img = document.getElementById('tipPhotoPreviewImg');
            const noteEl = document.getElementById('tipPhotoPreviewNote');
            const removeBtn = document.getElementById('tipRemovePhotoBtn');
            if (!wrap || !img) return;
            if (src && isSafeImageSrc(src)) {
                img.src = src;
                wrap.style.display = 'block';
                if (noteEl) noteEl.textContent = note || 'Image ready to post.';
                if (removeBtn) removeBtn.style.display = 'inline-block';
            } else {
                img.removeAttribute('src');
                wrap.style.display = 'none';
                if (noteEl) noteEl.textContent = '';
                if (removeBtn) removeBtn.style.display = 'none';
            }
        }

        function clearTipFormPhoto() {
            tipFormUploadedDataUrl = '';
            tipFormProcessedFile = null;
            tipFormPhotoRemoved = true;
            const urlInput = document.getElementById('tipImageInput');
            const fileInput = document.getElementById('tipImageFileInput');
            if (urlInput) urlInput.value = '';
            if (fileInput) fileInput.value = '';
            updateTipPhotoPreview('', '');
        }
        window.clearTipFormPhoto = clearTipFormPhoto;

        async function handleTipPhotoFileChange(ev) {
            const file = ev && ev.target && ev.target.files && ev.target.files[0] ? ev.target.files[0] : null;
            const status = document.getElementById('tipAdminStatus');
            if (!file) return;
            tipFormUploadedDataUrl = '';
            tipFormProcessedFile = null;
            if (status) status.textContent = 'Processing image\u2026';
            try {
                const dataUrl = await readDogPhotoFileAsDataUrl(file);
                tipFormUploadedDataUrl = dataUrl;
                tipFormProcessedFile = file;
                tipFormPhotoRemoved = false;
                const urlInput = document.getElementById('tipImageInput');
                if (urlInput) urlInput.value = '';
                updateTipPhotoPreview(dataUrl, 'Uploaded image attached — ready to post.');
                if (status) status.textContent = '';
            } catch (err) {
                if (status) status.textContent = (err && err.message) || 'Could not process image.';
            }
        }
        window.handleTipPhotoFileChange = handleTipPhotoFileChange;

        function handleTipPhotoUrlInput() {
            const url = (document.getElementById('tipImageInput')?.value || '').trim();
            if (url) {
                tipFormUploadedDataUrl = '';
                tipFormProcessedFile = null;
                tipFormPhotoRemoved = false;
                const fileInput = document.getElementById('tipImageFileInput');
                if (fileInput) fileInput.value = '';
                if (isSafeImageSrc(url)) {
                    updateTipPhotoPreview(url, 'Image URL ready — will display in Iggy Tip.');
                } else {
                    updateTipPhotoPreview('', '');
                }
            } else if (!tipFormUploadedDataUrl) {
                updateTipPhotoPreview('', '');
            }
        }
        window.handleTipPhotoUrlInput = handleTipPhotoUrlInput;

        function resetTipFormToNew() {
            const form = document.getElementById('tipAdminForm');
            if (form) form.reset();
            const editIdEl = document.getElementById('tipEditIdInput');
            const heading = document.getElementById('tipFormHeading');
            const submitBtn = document.getElementById('tipFormSubmitBtn');
            const status = document.getElementById('tipAdminStatus');
            if (editIdEl) editIdEl.value = '';
            if (heading) heading.textContent = 'NEW IGGY TIP';
            if (submitBtn) submitBtn.textContent = 'PUBLISH TIP';
            if (status) status.textContent = '';
            tipFormUploadedDataUrl = '';
            tipFormProcessedFile = null;
            tipFormPhotoRemoved = false;
            updateTipPhotoPreview('', '');
        }

        function openEditIggyTip(tipId) {
            if (!adminUnlocked()) return;
            const tip = IGGY_TIPS.find(function (t) { return t.id === tipId; });
            if (!tip) return;
            if (currentBlogTab !== 'tips') {
                switchBlogTab('tips');
            }
            const dogForm = document.getElementById('dogAdminForm');
            if (dogForm) dogForm.style.display = 'none';
            const form = document.getElementById('tipAdminForm');
            if (!form) return;

            const editIdEl = document.getElementById('tipEditIdInput');
            const captionEl = document.getElementById('tipCaptionInput');
            const descEl = document.getElementById('tipDescInput');
            const imgUrlEl = document.getElementById('tipImageInput');
            const fileEl = document.getElementById('tipImageFileInput');
            const heading = document.getElementById('tipFormHeading');
            const submitBtn = document.getElementById('tipFormSubmitBtn');
            const status = document.getElementById('tipAdminStatus');

            if (editIdEl) editIdEl.value = tip.id || '';
            if (captionEl) captionEl.value = tip.caption || '';
            if (descEl) descEl.value = tip.description || '';
            if (fileEl) fileEl.value = '';
            if (heading) heading.textContent = 'EDIT IGGY TIP';
            if (submitBtn) submitBtn.textContent = 'SAVE CHANGES';
            if (status) status.textContent = '';

            tipFormProcessedFile = null;
            tipFormPhotoRemoved = false;
            const existingSrc = String(tip.imageSrc || '').trim();
            if (/^data:image\//i.test(existingSrc)) {
                tipFormUploadedDataUrl = existingSrc;
                if (imgUrlEl) imgUrlEl.value = '';
                updateTipPhotoPreview(existingSrc, 'Current tip image — upload a new file or paste a URL to replace it.');
            } else if (existingSrc) {
                tipFormUploadedDataUrl = '';
                if (imgUrlEl) imgUrlEl.value = existingSrc;
                updateTipPhotoPreview(existingSrc, 'Current image URL — replace if needed.');
            } else {
                tipFormUploadedDataUrl = '';
                if (imgUrlEl) imgUrlEl.value = '';
                updateTipPhotoPreview('', '');
            }

            form.classList.remove('hidden');
            form.style.display = 'block';
            try { form.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (_) {}
        }
        window.openEditIggyTip = openEditIggyTip;

        function toggleTipForm(force) {
            const form = document.getElementById('tipAdminForm');
            if (!form || !adminUnlocked()) return;
            const currentlyHidden = form.style.display === 'none' || form.classList.contains('hidden');
            const show = typeof force === 'boolean' ? force : currentlyHidden;
            if (show) {
                const dogForm = document.getElementById('dogAdminForm');
                if (dogForm) dogForm.style.display = 'none';
                if (currentBlogTab !== 'tips') {
                    switchBlogTab('tips');
                }
                resetTipFormToNew();
            } else {
                resetTipFormToNew();
            }
            form.classList.remove('hidden');
            form.style.display = show ? 'block' : 'none';
            if (show) {
                try { form.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (_) {}
            }
        }
        window.toggleTipForm = toggleTipForm;

        function renderBlogPosts() {
            if (typeof syncBlogAdminStrip === 'function') syncBlogAdminStrip();
            syncBlogTabButtons();

            const listEl = document.getElementById('blogListView');
            const tipsEl = document.getElementById('iggyTipsView');
            const adoptEl = document.getElementById('adoptionsView');
            const readerEl = document.getElementById('blogReaderView');
            if (!listEl || !tipsEl || !adoptEl || !readerEl) return;

            readerEl.classList.add('hidden');
            listEl.classList.remove('hidden');
            tipsEl.classList.remove('hidden');
            adoptEl.classList.remove('hidden');
            listEl.style.display = currentBlogTab === 'blog' ? '' : 'none';
            tipsEl.style.display = currentBlogTab === 'tips' ? '' : 'none';
            adoptEl.style.display = currentBlogTab === 'adoptions' ? '' : 'none';

            const query = (document.getElementById('blogSearchInput')?.value || '').toLowerCase().trim();

            if (currentBlogTab === 'blog') {
                if (!BLOG_POSTS.length) {
                    listEl.innerHTML = `<div class="p-4 text-center text-gray-400 border border-cyan-500/30 rounded bg-black/50 font-silk">Loading CyberCritters blog posts\u2026</div>`;
                    return;
                }
                const filtered = BLOG_POSTS.filter(function (post) {
                    return !query ||
                        post.title.toLowerCase().includes(query) ||
                        post.summary.toLowerCase().includes(query) ||
                        post.author.toLowerCase().includes(query);
                });
                if (filtered.length === 0) {
                    listEl.innerHTML = `<div class="p-4 text-center text-gray-400 border border-cyan-500/30 rounded bg-black/50">No matching blog posts found. Try clearing your search!</div>`;
                    return;
                }
                listEl.innerHTML = filtered.map(function (post) {
                    return `
                        <div class="bg-[#120b24] border border-cyan-500/50 hover:border-[#00f3ff] p-3 rounded transition flex flex-col justify-between gap-2">
                            <div class="text-xs text-gray-400 font-silk">${escAttr(post.dateLabel)} // ${escAttr(post.readTime)}</div>
                            ${isSafeImageSrc(post.imageSrc) ? `<img src="${escAttr(post.imageSrc)}" alt="${escAttr(post.imageAlt)}" loading="lazy" decoding="async" referrerpolicy="no-referrer" class="w-full h-28 object-cover rounded border border-cyan-500/40"/>` : ''}
                            <h3 class="font-pixel text-xs text-[#fff01f] leading-snug">${escHtml(post.title)}</h3>
                            <div class="text-[11px] text-[#39ff14] font-silk">by ${escHtml(post.author)}</div>
                            <p class="text-sm text-gray-300">${escHtml(post.summary)}</p>
                            <div class="flex flex-wrap justify-end gap-1.5 pt-1">
                                ${adminUnlocked() && post.id ? `<button type="button" data-blog-edit-id="${escAttr(post.id)}"
                                    class="y2k-btn px-3 py-1 rounded font-pixel text-[8px] text-[#00f3ff]">EDIT</button>` : ''}
                                <button type="button" data-blog-read-id="${escAttr(post.id)}" class="y2k-btn px-3 py-1 rounded font-pixel text-[8px] text-[#39ff14]">
                                    READ INTEL \u25b6
                                </button>
                            </div>
                        </div>
                    `;
                }).join('');
                if (!listEl._blogDelegated) {
                    listEl._blogDelegated = true;
                    listEl.addEventListener('click', function (ev) {
                        const editBtn = ev.target.closest && ev.target.closest('[data-blog-edit-id]');
                        if (editBtn) { openArticleEditor(editBtn.getAttribute('data-blog-edit-id')); return; }
                        const readBtn = ev.target.closest && ev.target.closest('[data-blog-read-id]');
                        if (readBtn) { openBlogArticle(readBtn.getAttribute('data-blog-read-id')); }
                    });
                }
                return;
            }

            if (currentBlogTab === 'tips') {
                if (!iggyTipsLoaded && !IGGY_TIPS.length) {
                    tipsEl.innerHTML = `<div class="p-4 text-center text-gray-400 border border-cyan-500/30 rounded bg-black/50 font-silk">Loading Iggy Tips\u2026</div>`;
                    return;
                }
                const filtered = IGGY_TIPS.filter(function (tip) {
                    return !query ||
                        String(tip.caption || '').toLowerCase().includes(query) ||
                        String(tip.description || '').toLowerCase().includes(query);
                });
                if (!filtered.length) {
                    tipsEl.innerHTML = `<div class="p-4 text-center text-gray-400 border border-cyan-500/30 rounded bg-black/50">No Iggy Tips posted yet.</div>`;
                    return;
                }
                tipsEl.innerHTML = `
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        ${filtered.map(function (tip) {
                            return `
                                <figure class="bg-[#120b24] border border-cyan-500/50 hover:border-[#00f3ff] rounded overflow-hidden flex flex-col justify-between">
                                    ${isSafeImageSrc(tip.imageSrc) ? `<img src="${escAttr(tip.imageSrc)}" alt="${escAttr(tip.imageAlt || tip.caption || 'Iggy Tip')}" loading="lazy" decoding="async" referrerpolicy="no-referrer" class="w-full aspect-[3/4] object-cover"/>` : ''}
                                    <figcaption class="p-2.5 space-y-1.5">
                                        <div class="font-pixel text-[10px] text-[#00f3ff] leading-snug">${escHtml(tip.caption || '')}</div>
                                        ${tip.description ? `<p class="text-xs text-gray-300 leading-relaxed whitespace-pre-line">${escHtml(tip.description)}</p>` : ''}
                                        ${tip.dateLabel ? `<div class="text-[11px] text-gray-400 font-silk">${escHtml(tip.dateLabel)}</div>` : ''}
                                        ${adminUnlocked() && tip.id ? `
                                            <div class="flex flex-wrap justify-end gap-1.5 pt-1">
                                                <button type="button" data-tip-edit-id="${escAttr(tip.id)}" class="y2k-btn px-2.5 py-1 rounded font-pixel text-[8px] text-[#00f3ff]">EDIT</button>
                                                <button type="button" data-tip-delete-id="${escAttr(tip.id)}" class="y2k-btn px-2.5 py-1 rounded font-pixel text-[8px] text-red-400">DELETE</button>
                                            </div>` : ''}
                                    </figcaption>
                                </figure>
                            `;
                        }).join('')}
                    </div>
                `;
                if (!tipsEl._tipsDelegated) {
                    tipsEl._tipsDelegated = true;
                    tipsEl.addEventListener('click', function (ev) {
                        const editBtn = ev.target.closest && ev.target.closest('[data-tip-edit-id]');
                        if (editBtn) { openEditIggyTip(editBtn.getAttribute('data-tip-edit-id')); return; }
                        const delBtn = ev.target.closest && ev.target.closest('[data-tip-delete-id]');
                        if (delBtn) { deleteIggyTip(delBtn.getAttribute('data-tip-delete-id')); }
                    });
                }
                return;
            }

            if (currentBlogTab === 'adoptions') {
                if (!adoptionsLoaded && !ADOPTION_DOGS.length) {
                    adoptEl.innerHTML = `<div class="p-4 text-center text-gray-400 border border-cyan-500/30 rounded bg-black/50 font-silk">Loading real-life dog & cat adoptions\u2026</div>`;
                    return;
                }
                const filtered = ADOPTION_DOGS.filter(function (dog) {
                    return !query ||
                        String(dog.title || '').toLowerCase().includes(query) ||
                        String(dog.description || '').toLowerCase().includes(query);
                });
                if (!filtered.length) {
                    adoptEl.innerHTML = `<div class="p-4 text-center text-gray-400 border border-cyan-500/30 rounded bg-black/50">${ADOPTION_DOGS.length ? 'No matching pets found.' : 'No dogs or cats listed for adoption yet.'}</div>`;
                    return;
                }
                adoptEl.innerHTML = filtered.map(function (dog) {
                    const adopted = Boolean(dog.adopted);
                    const badge = adopted
                        ? `<span class="bg-pink-950 border border-[#ff00a0] text-[#ff00a0] px-2 py-0.5 rounded font-pixel text-[8px]">ADOPTED</span>`
                        : `<span class="bg-lime-950 border border-[#39ff14] text-[#39ff14] px-2 py-0.5 rounded font-pixel text-[8px]">AVAILABLE FOR ADOPTION</span>`;
                    return `
                        <div class="bg-[#120b24] border ${adopted ? 'border-pink-500/40 opacity-80' : 'border-cyan-500/50 hover:border-[#00f3ff]'} p-3 rounded flex flex-col gap-2">
                            <div class="flex flex-wrap items-center justify-between gap-2">
                                ${badge}
                                ${dog.dateLabel ? `<span class="text-xs text-gray-400 font-silk">${escHtml(dog.dateLabel)}</span>` : ''}
                            </div>
                            ${isSafeImageSrc(dog.imageSrc) ? `<img src="${escAttr(dog.imageSrc)}" alt="${escAttr(dog.imageAlt || dog.title)}" loading="lazy" decoding="async" referrerpolicy="no-referrer" class="w-full max-h-72 object-contain bg-black/60 rounded border border-cyan-500/40"/>` : ''}
                            <h3 class="font-pixel text-xs text-[#fff01f] leading-snug">${escHtml(dog.title)}</h3>
                            <p class="text-sm text-gray-300 leading-relaxed whitespace-pre-line">${escHtml(dog.description)}</p>
                            <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
                                ${isSafeExternalLink(dog.linkUrl) ? `<a href="${escAttr(dog.linkUrl)}" target="_blank" rel="noopener noreferrer" class="y2k-btn px-3 py-1 rounded font-pixel text-[8px] text-[#00f3ff]">VIEW ADOPTION PAGE \u2197</a>` : '<span></span>'}
                                ${adminUnlocked() ? `
                                    <div class="flex flex-wrap gap-1.5">
                                        <button type="button" data-dog-edit-id="${escAttr(dog.id)}" class="y2k-btn px-2.5 py-1 rounded font-pixel text-[8px] text-[#00f3ff]">EDIT</button>
                                        <button type="button" data-dog-toggle-id="${escAttr(dog.id)}" class="y2k-btn px-2.5 py-1 rounded font-pixel text-[8px] ${adopted ? 'text-[#39ff14]' : 'text-[#ff00a0]'}">
                                            ${adopted ? 'MARK AVAILABLE' : 'MARK ADOPTED'}
                                        </button>
                                        <button type="button" data-dog-delete-id="${escAttr(dog.id)}" class="y2k-btn px-2.5 py-1 rounded font-pixel text-[8px] text-red-400">DELETE</button>
                                    </div>` : ''}
                            </div>
                        </div>
                    `;
                }).join('');

                if (!adoptEl._adoptDelegated) {
                    adoptEl._adoptDelegated = true;
                    adoptEl.addEventListener('click', function (ev) {
                        const editBtn = ev.target.closest && ev.target.closest('[data-dog-edit-id]');
                        if (editBtn) { openEditAdoptionDog(editBtn.getAttribute('data-dog-edit-id')); return; }
                        const toggleBtn = ev.target.closest && ev.target.closest('[data-dog-toggle-id]');
                        if (toggleBtn) { toggleDogAdopted(toggleBtn.getAttribute('data-dog-toggle-id')); return; }
                        const delBtn = ev.target.closest && ev.target.closest('[data-dog-delete-id]');
                        if (delBtn) { deleteAdoptionDog(delBtn.getAttribute('data-dog-delete-id')); }
                    });
                }
            }
        }

        function utf8ToBase64ForCrib(value) {
            const bytes = new TextEncoder().encode(String(value || ''));
            let binary = '';
            const chunk = 0x8000;
            for (let i = 0; i < bytes.length; i += chunk) {
                binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
            }
            return btoa(binary);
        }

        function readDogPhotoFileAsDataUrl(file) {
            return new Promise(function (resolve, reject) {
                if (!file) { resolve(''); return; }
                if (file.size > 10 * 1024 * 1024) { reject(new Error('Image file is too large (max 10 MB).')); return; }
                const reader = new FileReader();
                reader.onerror = function () { reject(new Error('Could not read the selected photo.')); };
                reader.onload = function () {
                    const img = new Image();
                    img.onerror = function () { reject(new Error('Unsupported image file.')); };
                    img.onload = function () {
                        const maxSide = 900;
                        const scale = Math.min(1, maxSide / Math.max(img.width || 1, img.height || 1));
                        const w = Math.max(1, Math.round((img.width || 1) * scale));
                        const h = Math.max(1, Math.round((img.height || 1) * scale));
                        const canvas = document.createElement('canvas');
                        canvas.width = w;
                        canvas.height = h;
                        const ctx = canvas.getContext('2d');
                        ctx.drawImage(img, 0, 0, w, h);
                        resolve(canvas.toDataURL('image/jpeg', 0.82));
                    };
                    img.src = String(reader.result || '');
                };
                reader.readAsDataURL(file);
            });
        }

        async function saveGitHubJsonFile(repoPath, nextList, commitMessage, cacheKey) {
            let token = '';
            try { token = window.sessionStorage.getItem('cybercritters_github_publish_token') || ''; } catch (_) {}
            if (!token) {
                token = window.prompt('Paste a GitHub fine-grained token with Contents: Read and write access for CyberCrittersWebsite:') || '';
                token = token.trim();
                if (!token) throw new Error('Publish cancelled (no GitHub token entered).');
                try { window.sessionStorage.setItem('cybercritters_github_publish_token', token); } catch (_) {}
            }
            const apiUrl = `https://api.github.com/repos/${ADOPTIONS_REPO.owner}/${ADOPTIONS_REPO.repo}/contents/${repoPath}`;
            const headers = {
                Authorization: `Bearer ${token}`,
                Accept: 'application/vnd.github+json',
                'X-GitHub-Api-Version': '2022-11-28'
            };

            let sha;
            const reqSignal = (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function')
                ? AbortSignal.timeout(15000) : undefined;
            const getRes = await window.fetch(`${apiUrl}?ref=${encodeURIComponent(ADOPTIONS_REPO.branch)}`, { headers, signal: reqSignal });
            if (getRes.ok) {
                const current = await getRes.json();
                sha = current && current.sha;
            }

            const jsonText = JSON.stringify(nextList, null, 2) + '\n';
            const content = utf8ToBase64ForCrib(jsonText);
            const payload = { message: commitMessage, content, branch: ADOPTIONS_REPO.branch };
            if (sha) payload.sha = sha;

            const putSignal = (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function')
                ? AbortSignal.timeout(15000) : undefined;
            const putRes = await window.fetch(apiUrl, {
                method: 'PUT',
                headers: Object.assign({}, headers, { 'Content-Type': 'application/json' }),
                body: JSON.stringify(payload),
                signal: putSignal
            });
            if (putRes.status === 401 || putRes.status === 403) {
                try { window.sessionStorage.removeItem('cybercritters_github_publish_token'); } catch (_) {}
                throw new Error('GitHub rejected the token. Please check Contents: Read and write permission.');
            }
            if (!putRes.ok) throw new Error(`GitHub save failed (HTTP ${putRes.status}).`);
            if (cacheKey) writeCachedJsonList(cacheKey, nextList);
        }

        async function saveAdoptionsToGitHub(nextList, commitMessage) {
            return saveGitHubJsonFile(ADOPTIONS_REPO.path, nextList, commitMessage, ADOPTIONS_STORAGE_KEY);
        }

        async function saveIggyTipsToGitHub(nextList, commitMessage) {
            return saveGitHubJsonFile(ADOPTIONS_REPO.tipsPath, nextList, commitMessage, IGGY_TIPS_STORAGE_KEY);
        }

        async function deleteIggyTip(tipId) {
            if (!adminUnlocked() || !window.confirm('Delete this Iggy Tip?')) return;
            const target = IGGY_TIPS.find(function (t) { return t.id === tipId; });
            const next = IGGY_TIPS.filter(function (t) { return t.id !== tipId; });
            try {
                await saveIggyTipsToGitHub(next, 'Delete Iggy Tip: ' + (target ? target.caption : tipId));
                IGGY_TIPS = next;
                renderBlogPosts();
            } catch (err) {
                window.alert(err && err.message ? err.message : 'Could not delete Iggy Tip.');
            }
        }

        async function submitIggyTip(ev) {
            ev.preventDefault();
            if (!adminUnlocked()) return;
            const editId = (document.getElementById('tipEditIdInput')?.value || '').trim();
            const caption = (document.getElementById('tipCaptionInput')?.value || '').trim();
            const description = (document.getElementById('tipDescInput')?.value || '').trim();
            const urlFieldVal = (document.getElementById('tipImageInput')?.value || '').trim();
            const fileInput = document.getElementById('tipImageFileInput');
            const photoFile = fileInput && fileInput.files && fileInput.files[0] ? fileInput.files[0] : null;
            const status = document.getElementById('tipAdminStatus');

            if (!caption) {
                if (status) status.textContent = 'Enter a caption / title for the Iggy Tip.';
                return;
            }

            let imageSrc = '';
            if (photoFile && photoFile !== tipFormProcessedFile) {
                if (status) status.textContent = 'Processing image\u2026';
                try {
                    tipFormUploadedDataUrl = await readDogPhotoFileAsDataUrl(photoFile);
                    tipFormProcessedFile = photoFile;
                    tipFormPhotoRemoved = false;
                } catch (err) {
                    if (status) status.textContent = (err && err.message) || 'Could not process image.';
                    return;
                }
            }

            if (tipFormUploadedDataUrl) {
                imageSrc = tipFormUploadedDataUrl;
            } else if (urlFieldVal) {
                if (!isSafeImageSrc(urlFieldVal)) {
                    if (status) status.textContent = 'Image URL must be an https:// URL or relative image path.';
                    return;
                }
                imageSrc = urlFieldVal;
            } else if (!tipFormPhotoRemoved && editId) {
                const prev = IGGY_TIPS.find(function (t) { return t.id === editId; });
                imageSrc = prev && prev.imageSrc ? prev.imageSrc : '';
            }

            if (!imageSrc) {
                if (status) status.textContent = 'An image is required for Iggy Tips (upload a file or paste a URL).';
                return;
            }

            const now = new Date();
            let next;
            let commitMsg;
            if (editId) {
                const existing = IGGY_TIPS.find(function (t) { return t.id === editId; });
                if (!existing) {
                    if (status) status.textContent = 'Could not find that Iggy Tip to update.';
                    return;
                }
                const updatedEntry = Object.assign({}, existing, {
                    caption: caption,
                    description: description,
                    imageSrc: imageSrc,
                    imageAlt: caption
                });
                next = IGGY_TIPS.map(function (t) { return t.id === editId ? updatedEntry : t; });
                commitMsg = 'Edit Iggy Tip: ' + caption;
            } else {
                const entry = {
                    id: 'tip-' + Date.now(),
                    caption: caption,
                    description: description,
                    imageSrc: imageSrc,
                    imageAlt: caption,
                    isoDate: now.toISOString().slice(0, 10),
                    dateLabel: now.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
                };
                next = [entry].concat(IGGY_TIPS);
                commitMsg = 'Publish Iggy Tip: ' + caption;
            }

            if (status) status.textContent = editId ? 'Saving changes to GitHub\u2026' : 'Publishing Iggy Tip to GitHub\u2026';
            try {
                await saveIggyTipsToGitHub(next, commitMsg);
                IGGY_TIPS = next;
                toggleTipForm(false);
                renderBlogPosts();
            } catch (err) {
                if (status) status.textContent = (err && err.message) || 'Publish failed.';
            }
        }
        window.submitIggyTip = submitIggyTip;

        async function toggleDogAdopted(dogId) {
            if (!adminUnlocked()) return;
            const next = ADOPTION_DOGS.map(function (d) {
                return d.id === dogId ? Object.assign({}, d, { adopted: !d.adopted }) : d;
            });
            const target = next.find(function (d) { return d.id === dogId; });
            if (!target) return;
            try {
                await saveAdoptionsToGitHub(next, (target.adopted ? 'Mark adopted: ' : 'Mark available: ') + target.title);
                ADOPTION_DOGS = next;
                renderBlogPosts();
            } catch (err) {
                window.alert(err && err.message ? err.message : 'Could not update adoption status.');
            }
        }

        async function deleteAdoptionDog(dogId) {
            if (!adminUnlocked() || !window.confirm('Remove this pet adoption listing?')) return;
            const target = ADOPTION_DOGS.find(function (d) { return d.id === dogId; });
            const next = ADOPTION_DOGS.filter(function (d) { return d.id !== dogId; });
            try {
                await saveAdoptionsToGitHub(next, 'Remove adoption listing: ' + (target ? target.title : dogId));
                ADOPTION_DOGS = next;
                renderBlogPosts();
            } catch (err) {
                window.alert(err && err.message ? err.message : 'Could not remove listing.');
            }
        }

        async function submitAdoptionDog(ev) {
            ev.preventDefault();
            if (!adminUnlocked()) return;
            const editId = (document.getElementById('dogEditIdInput')?.value || '').trim();
            const title = (document.getElementById('dogTitleInput')?.value || '').trim();
            const description = (document.getElementById('dogDescInput')?.value || '').trim();
            const linkUrl = (document.getElementById('dogLinkInput')?.value || '').trim();
            const urlFieldVal = (document.getElementById('dogImageInput')?.value || '').trim();
            const fileInput = document.getElementById('dogImageFileInput');
            const photoFile = fileInput && fileInput.files && fileInput.files[0] ? fileInput.files[0] : null;
            const adopted = Boolean(document.getElementById('dogAdoptedInput')?.checked);
            const status = document.getElementById('dogAdminStatus');

            if (!isSafeExternalLink(linkUrl)) {
                if (status) status.textContent = 'Enter a valid https:// adoption page link.';
                return;
            }

            let imageSrc = '';
            if (photoFile && photoFile !== dogFormProcessedFile) {
                if (status) status.textContent = 'Processing photo\u2026';
                try {
                    dogFormUploadedDataUrl = await readDogPhotoFileAsDataUrl(photoFile);
                    dogFormProcessedFile = photoFile;
                    dogFormPhotoRemoved = false;
                } catch (err) {
                    if (status) status.textContent = (err && err.message) || 'Could not process image.';
                    return;
                }
            }

            if (dogFormUploadedDataUrl) {
                imageSrc = dogFormUploadedDataUrl;
            } else if (urlFieldVal) {
                if (!isSafeImageSrc(urlFieldVal)) {
                    if (status) status.textContent = 'Photo URL must be an https:// URL or relative image path.';
                    return;
                }
                imageSrc = urlFieldVal;
            } else if (!dogFormPhotoRemoved && editId) {
                const prev = ADOPTION_DOGS.find(function (d) { return d.id === editId; });
                imageSrc = prev && prev.imageSrc ? prev.imageSrc : '';
            }

            const now = new Date();
            let next;
            let commitMsg;
            if (editId) {
                const existing = ADOPTION_DOGS.find(function (d) { return d.id === editId; });
                if (!existing) {
                    if (status) status.textContent = 'Could not find that listing to update.';
                    return;
                }
                const updatedEntry = Object.assign({}, existing, {
                    title: title,
                    description: description,
                    imageSrc: imageSrc,
                    imageAlt: title,
                    linkUrl: linkUrl,
                    adopted: adopted,
                    editedAt: now.toISOString()
                });
                next = ADOPTION_DOGS.map(function (d) { return d.id === editId ? updatedEntry : d; });
                commitMsg = 'Edit adoption listing: ' + title;
            } else {
                const entry = {
                    id: 'dog-' + Date.now(),
                    title: title,
                    description: description,
                    imageSrc: imageSrc,
                    imageAlt: title,
                    linkUrl: linkUrl,
                    adopted: adopted,
                    isoDate: now.toISOString().slice(0, 10),
                    dateLabel: now.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
                };
                next = [entry].concat(ADOPTION_DOGS);
                commitMsg = 'Add adoption listing: ' + title;
            }

            if (status) status.textContent = editId ? 'Saving changes to GitHub\u2026' : 'Publishing to GitHub\u2026';
            try {
                await saveAdoptionsToGitHub(next, commitMsg);
                ADOPTION_DOGS = next;
                toggleDogForm(false);
                renderBlogPosts();
            } catch (err) {
                if (status) status.textContent = (err && err.message) || 'Save failed.';
            }
        }
        window.submitAdoptionDog = submitAdoptionDog;

        function isSafeImageSrc(url) {
            const s = String(url || '').replace(/[\u0000-\u001f\u007f]/g, '').trim();
            if (!s || /^\/\//.test(s)) return false;
            if (/^https?:\/\//i.test(s)) {
                try {
                    const u = new URL(s);
                    return u.protocol === 'https:' && !u.username && !u.password;
                } catch (_) { return false; }
            }
            if (/(?:^|\/)\.\.(?:\/|$)/.test(s)) return false;
            if (/^data:image\/(?:png|jpe?g|gif|webp|avif);base64,/i.test(s)) {
                return s.length <= 524288;
            }
            return /^(\/(?!\/)|\.\/)/i.test(s) || /^[a-z0-9][a-z0-9._/-]*$/i.test(s);
        }

        function escHtml(value) {
            const div = document.createElement('div');
            div.textContent = String(value == null ? '' : value);
            return div.innerHTML;
        }

        function escAttr(value) {
            return escHtml(value).replace(/"/g, '&quot;').replace(/'/g, '&#39;');
        }

        function filterBlogPosts() {
            renderBlogPosts();
        }
        window.filterBlogPosts = filterBlogPosts;

        /* Reading an article shows the real article page inside the room,
           so it looks exactly as it does on its own - same typography, same
           callouts, same inline figures, same comments. Styling it a second
           time here would only drift from the page it is meant to match. */
        function openBlogArticle(postId) {
            playSfx('click');
            const post = BLOG_POSTS.find(p => p.id === postId);
            if (!post) return;

            const listEl = document.getElementById('blogListView');
            const readerEl = document.getElementById('blogReaderView');
            const contentEl = document.getElementById('blog-window-content');
            listEl.classList.add('hidden');
            readerEl.classList.remove('hidden');
            readerEl.classList.add('blog-window-reader');
            contentEl.classList.add('blog-window-article-open');

            readerEl.innerHTML = `
                <div class="flex items-center justify-between border-b border-cyan-500/40 pb-2">
                    <button type="button" data-close-room-article="1" class="y2k-btn px-2.5 py-1 rounded font-pixel text-[8px] text-cyan-300">\u25c0 BACK TO ALL POSTS</button>
                    <span class="text-xs text-[#39ff14] font-silk">${escAttr(post.category)}</span>
                </div>
                <iframe id="cribArticleFrame" title="${escAttr(post.title)}"
                        sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
                        class="w-full rounded border border-cyan-500/40 bg-transparent cc-article-frame"
                        loading="lazy" referrerpolicy="same-origin"
                        src="article.html?id=${encodeURIComponent(post.id)}"></iframe>
            `;
            const backBtn = readerEl.querySelector('[data-close-room-article]');
            if (backBtn) backBtn.addEventListener('click', closeRoomArticle);
        }

        function closeRoomArticle() {
            const frame = document.getElementById('cribArticleFrame');
            if (frame) {
                frame.src = 'about:blank';
                frame.remove();
            }
            const contentEl = document.getElementById('blog-window-content');
            const readerEl = document.getElementById('blogReaderView');
            if (contentEl) contentEl.classList.remove('blog-window-article-open');
            if (readerEl) {
                readerEl.classList.remove('blog-window-reader');
                readerEl.replaceChildren();
            }
            renderBlogPosts();
        }
        window.closeRoomArticle = closeRoomArticle;

        function completeBlogChecklistItem(checkbox) {
            if (checkbox.checked && !checkbox.dataset.rewarded) {
                checkbox.dataset.rewarded = 'true';
                state.bitz += 10;
                playSfx('coin');
                updateStatsUI();
            }
        }

        // -----------------------------------------------------------------
        // 1C. LOCAL OWNER CERTIFICATE TABS & GENERATOR
        // -----------------------------------------------------------------
        function switchCertTab(tab) {
            playSfx('click');
            const founderTab = document.getElementById('certTabFounder');
            const adoptTab = document.getElementById('certTabAdopt');
            const btnFounder = document.getElementById('tabBtnFounder');
            const btnAdopt = document.getElementById('tabBtnAdoptCert');

            if (tab === 'founder') {
                founderTab.classList.remove('hidden');
                adoptTab.classList.add('hidden');
                btnFounder.classList.add('text-[#fff01f]');
                btnFounder.classList.remove('text-cyan-300');
                btnAdopt.classList.add('text-cyan-300');
                btnAdopt.classList.remove('text-[#fff01f]');
            } else {
                founderTab.classList.add('hidden');
                adoptTab.classList.remove('hidden');
                btnAdopt.classList.add('text-[#fff01f]');
                btnAdopt.classList.remove('text-cyan-300');
                btnFounder.classList.add('text-cyan-300');
                btnFounder.classList.remove('text-[#fff01f]');
                updateCustomCertPreview();
            }
        }

        function updateCustomCertPreview() {
            const ownerName = (document.getElementById('certOwnerInput')?.value || 'CYBER DEFENDER').toUpperCase();
            const city = document.getElementById('certCityInput')?.value || 'Local Community Node';
            const critter = CRITTER_DB.find(c => c.id === state.activeCritterId) || CRITTER_DB[0];

            const nameEl = document.getElementById('certPreviewName');
            const cityEl = document.getElementById('certPreviewCity');
            const critterEl = document.getElementById('certPreviewCritter');

            if (nameEl) nameEl.textContent = ownerName;
            if (cityEl) cityEl.textContent = city;
            if (critterEl) critterEl.textContent = `${critter.icon} ${critter.name} (${critter.type})`;
        }

        /* Printing: mark the body so the print stylesheet shows the
           certificate alone, print, then put the page back as it was. */
        function printGuardianCertificate() {
            updateCustomCertPreview();
            playSfx('click');
            document.body.classList.add('printing-cert');
            const restore = function () { document.body.classList.remove('printing-cert'); };
            window.addEventListener('afterprint', restore, { once: true });
            // Safety net for browsers that do not fire afterprint.
            setTimeout(restore, 4000);
            window.print();
        }

        /* Downloading: the certificate is redrawn on a canvas from the same
           values shown on screen, so the PNG needs no third-party library and
           always matches the preview. */
        function downloadGuardianCertificate() {
            updateCustomCertPreview();
            playSfx('coin');

            const name = (document.getElementById('certOwnerInput')?.value || 'CYBER DEFENDER').toUpperCase();
            const city = document.getElementById('certCityInput')?.value || 'Local Community Node';
            const critter = CRITTER_DB.find(function (c) { return c.id === state.activeCritterId; }) || CRITTER_DB[0];

            const W = 1400, H = 990;
            const cv = document.createElement('canvas');
            cv.width = W; cv.height = H;
            const g = cv.getContext('2d');

            const bg = g.createLinearGradient(0, 0, W, H);
            bg.addColorStop(0, '#0e0720'); bg.addColorStop(0.5, '#091d2e'); bg.addColorStop(1, '#1a0926');
            g.fillStyle = bg; g.fillRect(0, 0, W, H);

            g.strokeStyle = '#00f3ff'; g.lineWidth = 8;
            g.strokeRect(26, 26, W - 52, H - 52);
            g.lineWidth = 2;
            g.strokeRect(46, 46, W - 92, H - 92);

            const centre = function (text, y, font, colour) {
                g.font = font; g.fillStyle = colour; g.textAlign = 'center';
                g.fillText(text, W / 2, y);
            };

            centre('\u2605  OFFICIAL CYBERCRITTERS.NET GUARDIAN CERTIFICATE  \u2605', 130, 'bold 34px monospace', '#fff01f');
            centre('LOCALLY OWNED & OPERATED COMMUNITY CHARTER', 180, '22px monospace', '#7fe9ff');

            centre('This certifies that', 300, 'italic 26px Georgia, serif', '#cbd5e1');
            centre(name, 380, 'bold 60px Georgia, serif', '#ffffff');
            g.strokeStyle = '#ff00a0'; g.lineWidth = 4;
            const nw = Math.min(W - 200, g.measureText(name).width + 80);
            g.beginPath(); g.moveTo((W - nw) / 2, 398); g.lineTo((W + nw) / 2, 398); g.stroke();

            centre('of ' + city, 450, '28px Georgia, serif', '#39ff14');
            centre('is a certified guardian of', 510, 'italic 26px Georgia, serif', '#cbd5e1');
            centre(critter.name + '  \u2014  ' + critter.type, 570, 'bold 36px monospace', '#00f3ff');

            g.strokeStyle = 'rgba(0,243,255,0.35)'; g.lineWidth = 2;
            g.beginPath(); g.moveTo(140, 660); g.lineTo(W - 140, 660); g.stroke();

            g.textAlign = 'left'; g.font = '22px monospace';
            g.fillStyle = '#94a3b8'; g.fillText('ISSUED BY:', 150, 720);
            g.fillStyle = '#ffffff';  g.fillText('CYBERCRITTERS.NET', 330, 720);
            g.fillStyle = '#94a3b8'; g.fillText('CONTACT:', 150, 762);
            g.fillStyle = '#00f3ff';  g.fillText('CyberCrittersCEO@gmail.com', 330, 762);
            g.fillStyle = '#94a3b8'; g.fillText('MOTTO:', 150, 804);
            g.fillStyle = '#39ff14';  g.fillText('SECURE YOUR PAW!', 330, 804);
            g.fillStyle = '#94a3b8'; g.fillText('ISSUED:', 150, 846);
            g.fillStyle = '#e2e8f0';  g.fillText(new Date().toLocaleDateString(), 330, 846);

            // Paw seal, drawn rather than traced from the page's SVG so the
            // canvas is never tainted and the download always succeeds.
            const sx = W - 260, sy = 760, r = 74;
            g.beginPath(); g.arc(sx, sy, r, 0, Math.PI * 2);
            g.strokeStyle = '#fff01f'; g.lineWidth = 5; g.stroke();
            g.fillStyle = 'rgba(255,240,31,0.10)'; g.fill();
            g.fillStyle = '#fff01f';
            g.beginPath(); g.ellipse(sx, sy + 16, 26, 20, 0, 0, Math.PI * 2); g.fill();
            [[-30, -16], [-11, -27], [11, -27], [30, -16]].forEach(function (p) {
                g.beginPath(); g.ellipse(sx + p[0], sy + p[1], 10, 13, 0, 0, Math.PI * 2); g.fill();
            });

            centre('A community-rooted certificate. Not a government or industry credential.', H - 60, '18px monospace', '#64748b');

            const a = document.createElement('a');
            a.download = 'cybercritters-guardian-certificate-' +
                         name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '.png';
            a.href = cv.toDataURL('image/png');
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            showSocialToast('\u2713 Guardian certificate downloaded as a PNG.');
        }

        function claimCertReward(ev) {
            const btn = (ev && ev.currentTarget) || null;
            const paid = claimOnce('cert:pawseal', 25);
            if (paid) {
                playSfx('powerup');
                if (btn) btn.textContent = '✓ OFFICIAL PAW SEAL REGISTERED! (+25 BITZ)';
            } else {
                playSfx('click');
                if (btn) btn.textContent = '✓ PAW SEAL ALREADY REGISTERED';
            }
            refreshClaimedButtons();
        }

        /* Re-label anything that can only be claimed once, so a restored save
           does not offer a reward the visitor has already taken. */
        function refreshClaimedButtons() {
            const seal = document.getElementById('certClaimBtn');
            if (seal && hasClaimed('cert:pawseal')) {
                seal.textContent = '✓ PAW SEAL ALREADY REGISTERED';
                seal.disabled = true;
                seal.classList.add('opacity-60');
            }
        }

        // -----------------------------------------------------------------
        // 1D. OFFICIAL CYBERCRITTERS SOCIALS & GOOGLE FORM CONFIGURATION
        // -----------------------------------------------------------------
        const DEFAULT_SOCIAL_CONFIG = {
            email: 'CyberCrittersCEO@gmail.com',
            merch: 'https://cybercritters-shop.fourthwall.com/',
            coffee: 'https://buymeacoffee.com/cybercritters',
            discord: 'https://discord.com/invite/MrxcFZxg7A',
            reddit: 'https://www.reddit.com/r/CyberCritters/',
            linkedin: 'https://www.linkedin.com/company/cybercritters/posts/?feedView=all',
            contactForm: 'https://docs.google.com/forms/d/e/1FAIpQLScG01qvbzuL1TJUGbQuSAB-mWb_0QX9uMf7QnUFSmRPn3S9rQ/viewform?usp=dialog',
            volunteerForm: 'https://docs.google.com/forms/d/e/1FAIpQLSdE4NfHdzFXl__W7p0G-Ibrvno_IBgtQWLG_mKsjw113AghgA/viewform'
        };

        /* The official links are fixed site content.

           This site is statically hosted (no API, no server), so there is no
           place that could authorise a change to them: a client-side flag in
           sessionStorage is not authorisation, it is a UI hint anyone can set
           from the console. Rather than pretend otherwise, in-page editing was
           removed. DEFAULT_SOCIAL_CONFIG above is the single source of truth,
           and changing a link means editing this file and redeploying - which
           is governed by the repository's own access control.

           SOCIAL_CONFIG is therefore frozen: nothing at runtime can rewrite it. */
        const SOCIAL_CONFIG = Object.freeze({ ...DEFAULT_SOCIAL_CONFIG });

        /* Earlier builds let any visitor save their own link overrides into
           localStorage, and those saved values would otherwise keep shadowing
           the official links in that browser forever. Clear the key once, on
           load, so every visitor sees the real destinations again. This is the
           only thing it touches; no other saved progress is affected. */
        function loadSocialConfig() {
            try {
                if (window.localStorage.getItem('cybercritters_social_cfg') !== null) {
                    window.localStorage.removeItem('cybercritters_social_cfg');
                }
            } catch (e) {
                // Private windows and blocked storage are fine: with no
                // override to clear, the official links apply anyway.
            }
        }

        function applySocialConfigToDOM() {
            const setHref = (id, url) => {
                const el = document.getElementById(id);
                if (el && url) { el.href = url; }
            };
            setHref('linkMerchStore', SOCIAL_CONFIG.merch);
            setHref('linkMerchShopModal', SOCIAL_CONFIG.merch);
            setHref('linkDiscord', SOCIAL_CONFIG.discord);
            setHref('linkReddit', SOCIAL_CONFIG.reddit);
            // These two ids never matched the markup ('linkLinkedIn' vs
            // 'linkLinkedin', 'linkCoffee' vs 'linkBuyMeACoffee'), so both
            // calls were silently doing nothing. The links still worked only
            // because the same URLs are hardcoded in index.html.
            setHref('linkLinkedin', SOCIAL_CONFIG.linkedin);
            setHref('linkBuyMeACoffee', SOCIAL_CONFIG.coffee);
            setHref('linkContactForm', SOCIAL_CONFIG.contactForm);
            setHref('linkVolunteerForm', SOCIAL_CONFIG.volunteerForm);
        }

        const MERCH_CATALOG = [
            {
                id: 'hoodie', bay: 0, icon: '🧥', name: 'CyberCritters Hoodie', tag: 'FLAGSHIP', cat: 'APPAREL',
                price: '$60.69', accent: '#00f3ff',
                url: 'https://cybercritters-shop.fourthwall.com/products/cybercritters-hoodie',
                spec: 'Official streetwear hoodie featuring our cyber-enhanced Boston Terrier in glowing neon circuitry.',
                colors: ['#0f172a', '#1e293b', '#311042'],
                sizes: ['S', 'M', 'L', 'XL', '2X'],
                images: [
                    'https://imgproxy.fourthwall.dev/heNXJ99CJRMV8N3Yyjz_M5GcEP8g-KRt8VtXOhP7Uig/w:1920/sm:1/enc/uJjoKwyUSecfchtf/Gzs6z2Fai7IR6q9d/7DBtQ92LVDxUiJoc/azghu3r7mVLwvFvh/Hwdvv7Klk6CMvB0u/fiGTUhHJnz3hIyQH/S7uYYSOcxmE8U2ya/_iZkyp4U8brC82cV/0vVI8wzCB5MGu55t/ZaGHbG2-tviehSSs/m_n9bK7QjcaAL6_S/004PGy5wTyylk1DG/Se4-Myi_VP9h1zpW/ksXIY_E9URIicdZs/ttATV5BTs1g.jpg',
                    'https://imgproxy.fourthwall.dev/ca7UBk_EVRwh4C87tEDMxYqmFpCGKGR0F3uHl3kAIsk/w:1920/sm:1/enc/SNYb2YLAN9K2a8tu/kacEwl8I8To721Wf/nnEdjhC6ydMPQngA/N5P4YYQ-Nsr8ZqpF/Bgi9Kwg2yYj0ngvH/5LefQmc5srXsC4MD/ClipoRlpOCAYtbaj/QqmRZ9xWeHEn4XAq/gvRUi_HFpWdTO-BA/lqJEpFzswVpryo83/sE3fUMh33rcOuoQl/8k215bhCmx6VP6QC/nM_7l8n_n5nV6PXI/RGiYyVNQxllC031o/WJMgGr5hge0.jpg',
                    'https://imgproxy.fourthwall.dev/C_4LPuDUgp4pjiVxq225rpUTOf6bCoXOolJ_vHUIPSg/w:1920/sm:1/enc/IivnCuf5jT9DXjV8/RwEbm2NzYMyVy0tE/4rzkR-xcbLYIJ16Q/J9F6Ka4OXzTKIM4t/ry6Q1a-8791Vdb6q/bqPJqr4M1xeH0kyR/2TWdlPoou6JmlTRH/KFPPNpkzwVLGY9eE/VKip3dQEkBmVmzUE/pncBhc1O9U2gh_Wa/FxRKVCGPMaIoPubz/0M45dJN8ukqnPMZx/0OHVyzwePhZ7Df1V/MOO3Mp2ySzq8JXqG/-DSwtiQGqRs.jpg'
                ]
            },
            {
                id: 'tee', bay: 1, icon: '👕', name: 'CyberCritter Shirt', tag: 'APPAREL', cat: 'APPAREL',
                price: '$48.45', accent: '#38bdf8',
                url: 'https://cybercritters-shop.fourthwall.com/products/cybercritter-shirt',
                spec: 'Deep navy shirt with bold cybernetic pup graphic and vibrant pixel-art sleeve accents.',
                colors: ['#152540', '#0f172a', '#d8e2ec'],
                sizes: ['S', 'M', 'L', 'XL', '2X'],
                images: [
                    'https://imgproxy.fourthwall.dev/7fFkCtPszulhFuM8QeTdYB_XemHS52QgOEXbQU9doBY/w:1920/sm:1/enc/AcpqiatYRyYhyeCf/bjlwj3mDR-G1bC8j/EimoUAQYfV3iOiCv/-WNY-j01FxJ8kl7P/H2_jDo1I7s6PvAGF/Ky7UJhOiMK90uLYV/Coy_b8hp_9kexF3h/bFBHRGJXMkNHG9kk/rFHre3vqg_IHgsnl/tzrkChLEfHvWklaM/DMWOZpgtHDnBPykH/YUDdUGcyN_1SciN1/zav1lDW0rY1nExkm/JgfQPNVrTN5nIVPf/RWuSCpeaoc4.jpg',
                    'https://imgproxy.fourthwall.dev/kUmxv6Vaeb1K__QSsWUbVb0QxJA70vGnceLlBa5Gdew/w:1920/sm:1/enc/XtqlhSca_mw0v9mz/drGE_HW9K5pQZUTp/OTaNnIM1du_8mdVy/0aXWQXh8aTkR4vRT/iR34eJjVX3bXB5dw/Ij4IzXeuFGoLwwRH/7mQbfzCK69TuLarr/fN4x3B7YTnJBtbRn/mmngYjVV6ys3XCA7/XStDrnL73PjsV-s2/5_w8HffaTz2N0q69/i4zMIZGWIiAmUHJJ/2xSQ85um3XonCamt/XiMm2P6zqeH8W3VE/S4LxWSDJBWM.jpg',
                    'https://imgproxy.fourthwall.dev/dXs9MYvjCbCMxYeO3QGuRIq6sJsIcJtWMtD9zlNJSrw/w:1920/sm:1/enc/q4UdWvbJa1hMJra2/P9Ycwl5e9aCJq0X_/ljnhK1FufaCtrJoF/A45J3WP6E9SE1BNf/4Vr2p8nSNPk2sNiO/dCrd0Nhc-EeJoZ1T/OkxNeZ3nje0BdbkL/hW15RGJh5_Wpaxf5/mv7e7zfhUrXSXWrc/ZlNtdN0nON_sSkd7/vKr49s9FChFPj-Ic/2DbFFyrqLYhbldtE/sTES8nGkK9hNx1Ch/Vu_ePV7b7rPPsrb3/Ov8fDoo2GkA.jpg'
                ]
            },
            {
                id: 'cap', bay: 2, icon: '🧢', name: 'CyberCritters Hat', tag: 'HEADWEAR', cat: 'GEAR',
                price: '$20.50', accent: '#39ff14',
                url: 'https://cybercritters-shop.fourthwall.com/products/cybercritters-hat',
                spec: 'Bold cybernetic pup design front and center — built for gamers, defenders, and tech lovers.',
                colors: ['#333842', '#0f172a', '#1d1330'],
                sizes: ['OSFA'],
                images: [
                    'https://imgproxy.fourthwall.dev/URTmaN-VXjk8aVDoYmCwnJ2f52aDqk0-kqnUlzrN5Dc/w:1920/sm:1/enc/trnvIALt4GNFQNNl/BCt8hgniQksQS9zZ/8kXNSR5KWpEXS1Xg/lHzuTe5_qoNJc9Tx/p1TZDzMQW_W-R7mq/co98I69o9u9wD1N1/ueBupHmmB9VcxpNx/lIIRa53E6NfC-G8_/6ZrGyBELPVXpdTHK/FOMROsB9zQKG2FB9/ts91a3iGxcxb8-0a/1TQe_cBDAOjganpS/ATwsLeCSPnSzVHW8/Mini2liEBdRkDXYx/3TsEA2YiZVk.jpg',
                    'https://imgproxy.fourthwall.dev/BgzZQmHqMEoTf0k8wd49a1FjIkc8LvIBolPhxR966cA/w:1920/sm:1/enc/R-K-mYX1orZy2xPG/MX-AuBL4whzCm2m4/ZV-RDcODHvzyvqHy/cBlLgjMw0WL-FKw-/E40jsS6IXlcIDZU-/tKsgY-VONLRx9dNO/pzUhwtKL2Tf9N7ns/w70oIg4iDLecCqSf/SvymvUH6ndK8NrSk/cTDoYv20u9U2cfjf/qcFVga-1FUPxHEmp/MBpf6ecxEx__4IUc/aHF745_Y_vxi247D/Duuj7hFV3Dc0rn6C/h5RTJGlQr14.jpg',
                    'https://imgproxy.fourthwall.dev/OYBSTTVab8HXySXkQjWys5Nz2lVfXZxvJUwqr63xdUY/w:1920/sm:1/enc/IihZXdHn6ELzF2ZZ/wtfkxWnFdcfze911/OVk_FrlYZQRJuF9C/sXuDcuZWr6sG1sLU/UCSoAUrNShvgmNQB/OUaTMz7z_WhG0CZm/0M3lXbNY0GhtHQik/X6pAfdWoUUAvTWYM/o-v01-LV3GLognJw/kaIDw5RFGhdpW--b/O86e7IwEhUjDaGzX/OL6idtvQbmP6GPm3/VB78_8dFf-IQJgdw/AuuHiz7PohYcZwEW/YnJUfTvJIJ0.jpg'
                ]
            },
            {
                id: 'bowl', bay: 3, icon: '🥣', name: 'CyberCritters Bowl', tag: 'PET GEAR', cat: 'GEAR',
                price: '$25.95', accent: '#a855f7',
                url: 'https://cybercritters-shop.fourthwall.com/products/cybercritters-bowl',
                spec: 'Upgrade mealtime for your favorite pup with the signature cybernetic pup pet bowl.',
                colors: ['#f8fafc', '#cbd5e1'],
                sizes: ['32OZ'],
                images: [
                    'https://imgproxy.fourthwall.dev/GFcfm-T4qrhc8Kv-RA4I2XvnCocBQiUY7T3OEvS9gdw/w:1920/sm:1/enc/rcGzqX6SCG_IL_yx/5Y6zK6YP20RGGHze/BgyiLkH40jmlIoGZ/PXerFznjObyghKEM/e660mnM2hrPRT1B1/Otot4rZ8gU53jNLF/IFDiR-BrUr3hYern/wftiARfPLRQBUpFq/x6ONJSa80MAI43qa/EVfZ6FWUNLz8Q6Qd/FwO6mlLvpMeXUt9O/_8TKVNZHA5JADePj/cz3kIkPejKC9ktJU/WZWlX1h-Uh4z012S/63hjx6wbEHs.jpg',
                    'https://imgproxy.fourthwall.dev/V1tO_FrDQvp-AxN7t84ct30Blewdvt0c1iNYXaCJb18/w:1920/sm:1/enc/iH0cONCCqYndUWv6/548PNuJeoLdlHMRX/mqYjuIQbRldSsDDH/kqM3hSuokNaj1fJE/9vj6wbvCVADpTk_L/5k9BVT_Z3aTEy3HL/CTDbI5AaZomFIkI7/o387OKNM8yXzw6OX/UoydhuNJORrbZp9m/ywDOkDsJeIozoQeY/5E-aXOnv4IDP6OcR/n9F5DWTi18cVLli0/QuK2oJkyhBBV6eIZ/ifpk_7Ob_WVIw-NK/Q0V7XjLFWwo.jpg',
                    'https://imgproxy.fourthwall.dev/xeKMnydjD5S2tuGE8K9CAfZykSFQ06rDVWFtB7IEvZg/w:1920/sm:1/enc/4Yp4J_npmIiz6Wlq/k-XIf2_7BRgEirA7/i3OA-zr_QyZ78ySh/F8jKYyCFguB83uGT/7Hbzwmrnh6_36QP9/tsejj4W1DCMislWu/g8y6b9p8_GVKPPez/ihNZl9VTmu4UdGo1/5LTX1KfvWVkWa2VW/TxBZPD-Q0mCZm5tq/83rk8fvp6A7yVNBy/IdRNACUXATwju1pr/puyCM07_qHojBkg7/A2vDUtxWvGLFTyz3/Emju4xyMqpc.jpg'
                ]
            },
            {
                id: 'mug', bay: 4, icon: '☕', name: 'CyberCritters Mug', tag: 'BEST VALUE', cat: 'COLLECTIBLES',
                price: '$11.95', accent: '#0ea5e9',
                url: 'https://cybercritters-shop.fourthwall.com/products/cybercritters-mug',
                spec: 'Power up your morning desk setup with the bold cybernetic pup ceramic mug.',
                colors: ['#f8fafc', '#0b1120'],
                sizes: ['11OZ'],
                images: [
                    'https://imgproxy.fourthwall.dev/-DdLx0ACTFuWNdqrdE1TbFniIXaCDmU7JYgJ3S0wnb8/w:1920/sm:1/enc/W-3bkW2iRtjU8QBi/zkwGzDuKWDPSpfqS/RQf3dDAUPNMdWpdo/6CScGVqeuLwog585/l0BX4ns3pkZmQzdh/DlML26fPZ4Htmkv2/a5kvIGyCMrOpDa2Z/t1zr0WRy_NpfQNxJ/9wY1A8MzD6v7VbuB/q6JTVhWf7RlrR8Mu/rX9ulQKY3AF8W5ou/Q6iEk7568D0QGC2X/fXH_P02C_dlefMdf/93zkINF3QxM6IIKr/zw-z5Mxae1s.jpg',
                    'https://imgproxy.fourthwall.dev/e3XQw7-36uKbbhHwwovJcJJ1RvFI93d000L2o0m1Zvo/w:1920/sm:1/enc/BD5A8-fPoeXZjL75/NEl8HcFWvLqx0lLC/NNIIOIUAE_r-a3Pl/IiBTg4LqXVzUt5GQ/X11GUyfyslxbj9GS/kM-AAourvicyxoMB/hEwb_-xshbxE9gCD/bjiEwaSZp2Zw8gPa/KhN-BLrVNRqnSclw/PWPLVEnjELTpcdDo/-z8ve7ymqFBDQrOv/6bGMSCqKbNfKbiDm/8d_2Z4W1-_U1MJrI/TNRUILcfrWK3PGhT/lXW1XRqxeKc.jpg',
                    'https://imgproxy.fourthwall.dev/tkJffWGaZXcCQmymi66s1RvblHk6BC-1Hgg9vMDceoE/w:1920/sm:1/enc/hCEENrIoz5xBIVSw/cyY8ilk8vciyIE8d/9npVGQkeQ1k7eQVC/I-s4yI73yKWAb1ev/uaQ9RNzC6E-aAgOO/vKM4keG10ippKLKQ/GKwFDSf18t4WNO6w/hAuzFtnoxrAPJwGG/G0pSdcWK2zbfTuKu/sRnJ-lANXM9CBzxV/F3y9Drwwfghog11W/KYkqrqq_OhC8a_SB/uA8fBpmItircMqu9/vXhXWcTpBeoNTdOC/0TSsks9A04Q.jpg'
                ]
            },
            {
                id: 'puzzle', bay: 1, icon: '🧩', name: 'CyberCritter Puzzle', tag: 'COLLECTOR', cat: 'COLLECTIBLES',
                price: '$27.45', accent: '#ff00a0',
                url: 'https://cybercritters-shop.fourthwall.com/products/cybercritter-puzzle',
                spec: 'Piece together cyberspace with our Boston Terrier leaping across a glowing neon circuit grid.',
                colors: ['#070b18', '#172554'],
                sizes: ['100PC'],
                images: [
                    'https://imgproxy.fourthwall.dev/enna8chvJP-oy6yLxz-bOkSRppj6oiLhC0FxGwta-MM/w:1920/sm:1/enc/30oZnkBnX8ciR0E7/pShq3P4kRwABNQ3B/UNFL8Da581lmtJjm/IUvEVb5Ph25JxUKC/PhX9kO7FCvzSu5Kv/5ruqtA6we71jAcND/2KXT15Ds18YjwUw7/nuvi9Ez8h0kzwJI8/uUNBMUgSXOqQFpm9/kP4d5WX392BjO4KP/xsYa7Th63Dd0CT0p/vspYue0v1coqGJbD/p65ZJzK6n4p6ajkw/Fec90YHlSySc3bz2/LtbJ8A5h-1w.jpg',
                    'https://imgproxy.fourthwall.dev/KAlZYuebEUdshgn6rbQGDvfewj9i2-Zcbk6_q7dnJZY/w:1920/sm:1/enc/9bgLXicNRX7b1yWq/oSAxgooYL3Tqf8G_/KwCp93TWrRQR6J9v/wseWoFfHI6y937WN/X7_dSILZ9IL_2bf9/o7ZGSGmdoatL-peI/bYSId5g30xJX52ia/OvS16fGHSx5DrpTJ/2Fy6ZZ-jUXFIDQ5d/etCKpL8KhT5ZEmEr/14q2QH4ONkG4CXH-/eOmNxCxzxNE-R3oJ/XL5Di8ueDDCGgT__/ObMtRHJEkLh_Yywd/QsnTznM4KuU.jpg',
                    'https://imgproxy.fourthwall.dev/9SDwhlhjoBbBju58Dbti5uPSwzKVHE-QDV50XwGpsMY/w:1920/sm:1/enc/eKeY94y06B8Ga4Fr/CBfexr4nfC9u77_g/plGJr4gIgmBkTxQv/rhuUhHZ29DJIz3XM/i9u12aYOKR8EneuQ/S-aMM0-sVV25bg80/1XIDwYl5RzPEg2iX/tVBwu3YEsuGweJ7b/TkpBKCgvEtxZTkaz/bSiJeeoplDdboPDY/OYqfgrtnoQ-iVBvo/cJkbI_xJVXJNkXgi/_yup3MGquOGjd5mi/I-34c9_ybMFSvf3M/LhFWoGE__ss.jpg'
                ]
            }
        ];
        const merchState = { idx: 0, colorIdx: 0, sizeIdx: 0, photoIdx: 0, cat: 'ALL', viewMode: 'photo', spin: true, bound: false, rafId: 0, phase: 0 };

        function paintMerchStage(item, angle) {
            const cv = document.getElementById('merchStageCanvas');
            if (!cv) return;
            const c = cv.getContext('2d');
            if (!c) return;
            const W = cv.width, H = cv.height;
            c.clearRect(0, 0, W, H);
            // Dark boutique backdrop + perspective pedestal grid
            const bg = c.createRadialGradient(W * 0.5, H * 0.45, 14, W * 0.5, H * 0.5, W * 0.65);
            bg.addColorStop(0, '#0f1b32');
            bg.addColorStop(1, '#04070e');
            c.fillStyle = bg; c.fillRect(0, 0, W, H);

            c.strokeStyle = 'rgba(0, 243, 255, 0.14)';
            c.lineWidth = 1;
            for (let gx = 20; gx < W; gx += 28) {
                c.beginPath(); c.moveTo(gx, H - 44); c.lineTo(W / 2 + (gx - W / 2) * 1.35, H); c.stroke();
            }
            c.beginPath(); c.ellipse(W / 2, H - 28, 86, 16, 0, 0, Math.PI * 2); c.stroke();
            const pedG = c.createLinearGradient(0, H - 40, 0, H - 14);
            pedG.addColorStop(0, item.accent + '44'); pedG.addColorStop(1, 'rgba(6,12,24,0.9)');
            c.fillStyle = pedG;
            c.beginPath(); c.ellipse(W / 2, H - 26, 76, 13, 0, 0, Math.PI * 2); c.fill();
            c.strokeStyle = item.accent; c.lineWidth = 1.6; c.stroke();

            const sw = item.colors[merchState.colorIdx] || item.colors[0];
            const bob = Math.sin(angle * 2.1) * 4;
            const flip = Math.cos(angle) * 0.14;
            c.save();
            c.translate(W / 2, H * 0.46 + bob);
            c.scale(1 - Math.abs(flip), 1);

            const drawMiniBoston = (x, y, r) => {
                c.strokeStyle = item.accent; c.lineWidth = 2.4;
                c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.stroke();
                c.fillStyle = '#0f172a';
                for (const s of [-1, 1]) {
                    c.beginPath(); c.moveTo(x + s * r * 0.2, y - r * 0.25); c.lineTo(x + s * r * 0.56, y - r * 0.85); c.lineTo(x + s * r * 0.62, y - r * 0.10); c.closePath(); c.fill();
                }
                c.beginPath(); c.arc(x, y + r * 0.05, r * 0.52, 0, Math.PI * 2); c.fill();
                c.fillStyle = '#f8fafc'; c.fillRect(x - r * 0.1, y - r * 0.35, r * 0.2, r * 0.46);
                c.beginPath(); c.ellipse(x, y + r * 0.24, r * 0.34, r * 0.20, 0, 0, Math.PI * 2); c.fill();
                c.fillStyle = '#0f172a';
                c.beginPath(); c.arc(x - r * 0.22, y - r * 0.04, r * 0.09, 0, Math.PI * 2); c.fill();
                c.beginPath(); c.arc(x + r * 0.22, y - r * 0.04, r * 0.09, 0, Math.PI * 2); c.fill();
            };

            if (item.id === 'hoodie' || item.id === 'tee') {
                const isH = item.id === 'hoodie';
                c.fillStyle = sw; c.strokeStyle = item.accent; c.lineWidth = 2;
                c.beginPath();
                c.moveTo(-42, -52); c.lineTo(-74, isH ? 24 : -12); c.lineTo(-54, isH ? 30 : -4); c.lineTo(-42, -16);
                c.lineTo(-42, 56); c.lineTo(42, 56); c.lineTo(42, -16); c.lineTo(54, isH ? 30 : -4); c.lineTo(74, isH ? 24 : -12);
                c.lineTo(42, -52); c.closePath(); c.fill(); c.stroke();
                if (isH) {
                    c.beginPath(); c.arc(0, -54, 22, Math.PI, 0); c.fill(); c.stroke();
                    c.fillStyle = 'rgba(255,255,255,0.08)'; c.fillRect(-26, 20, 52, 24);
                    c.strokeStyle = '#cbd5e1'; c.lineWidth = 2;
                    c.beginPath(); c.moveTo(-9, -48); c.lineTo(-9, -24); c.moveTo(9, -48); c.lineTo(9, -24); c.stroke();
                }
                drawMiniBoston(0, -4, 22);
            } else if (item.id === 'cap') {
                c.fillStyle = sw; c.strokeStyle = item.accent; c.lineWidth = 2;
                c.beginPath(); c.arc(0, 6, 48, Math.PI, 0); c.closePath(); c.fill(); c.stroke();
                c.fillStyle = '#1f2937';
                c.beginPath(); c.ellipse(16, 12, 52, 13, 0.08, 0, Math.PI * 2); c.fill(); c.stroke();
                c.fillStyle = item.accent; c.font = 'bold 11px monospace'; c.textAlign = 'center';
                c.fillText('SECURE YOUR PAW', 0, -14);
            } else if (item.id === 'bowl') {
                c.fillStyle = '#dbe4ef'; c.strokeStyle = item.accent; c.lineWidth = 2;
                c.beginPath(); c.ellipse(0, -16, 56, 15, 0, 0, Math.PI * 2); c.fill(); c.stroke();
                c.fillStyle = sw;
                c.beginPath(); c.moveTo(-56, -16); c.lineTo(-64, 34); c.quadraticCurveTo(0, 52, 64, 34); c.lineTo(56, -16); c.closePath(); c.fill(); c.stroke();
                drawMiniBoston(-24, 12, 14);
                c.fillStyle = '#0f172a'; c.font = 'bold 9px monospace'; c.textAlign = 'center';
                c.fillText('SECURE PAW', 22, 15);
            } else if (item.id === 'mug') {
                c.strokeStyle = '#0ea5e9'; c.lineWidth = 6;
                c.beginPath(); c.arc(38, 8, 18, -Math.PI * 0.45, Math.PI * 0.45); c.stroke();
                c.fillStyle = sw; c.strokeStyle = item.accent; c.lineWidth = 2;
                c.fillRect(-38, -38, 76, 86); c.strokeRect(-38, -38, 76, 86);
                c.fillStyle = '#0ea5e9';
                c.beginPath(); c.ellipse(0, -38, 38, 10, 0, 0, Math.PI * 2); c.fill();
                drawMiniBoston(0, 6, 20);
            } else {
                c.fillStyle = sw; c.strokeStyle = item.accent; c.lineWidth = 2.2;
                c.fillRect(-62, -42, 124, 84); c.strokeRect(-62, -42, 124, 84);
                drawMiniBoston(-22, 0, 22);
                c.fillStyle = '#f8fafc'; c.fillRect(10, -38, 48, 76);
                c.fillStyle = '#0f172a'; c.font = 'bold 12px monospace'; c.textAlign = 'center';
                c.fillText('100PC', 34, -4); c.fillText('PUZZLE', 34, 14);
            }
            c.restore();

            // Corner HUD telemetry readout
            c.fillStyle = 'rgba(0, 243, 255, 0.72)';
            c.font = 'bold 10px monospace'; c.textAlign = 'left';
            c.fillText('BAY ' + String(item.bay + 1).padStart(2, '0') + ' // ' + item.tag, 10, 18);
        }

        function renderMerchUI() {
            const win = document.getElementById('win-merch');
            if (!win) return;
            const grid = document.getElementById('merchGrid');
            const thWrap = document.getElementById('merchThumbs');
            const item = MERCH_CATALOG[merchState.idx] || MERCH_CATALOG[0];

            const bayEl = document.getElementById('merchStageBay');
            const nmEl = document.getElementById('merchStageName');
            const prEl = document.getElementById('merchStagePrice');
            const spEl = document.getElementById('merchStageSpec');
            const buyEl = document.getElementById('merchBuyItemBtn');
            const imgEl = document.getElementById('merchStageImg');
            const cvEl = document.getElementById('merchStageCanvas');
            const rotBtn = document.getElementById('merchStageRotate');

            if (bayEl) { bayEl.textContent = `BAY 0${item.bay + 1} · ${item.tag}`; bayEl.style.color = item.accent; }
            if (nmEl) { nmEl.textContent = item.name; nmEl.style.color = item.accent; }
            if (prEl) prEl.textContent = item.price;
            if (spEl) spEl.textContent = item.spec;
            if (buyEl && item.url) buyEl.href = item.url;

            const showPhoto = merchState.viewMode !== 'canvas' && Array.isArray(item.images) && item.images.length > 0;
            if (imgEl && cvEl) {
                imgEl.classList.toggle('hidden', !showPhoto);
                cvEl.classList.toggle('hidden', showPhoto);
                if (showPhoto) {
                    const src = item.images[merchState.photoIdx % item.images.length];
                    if (imgEl.dataset.src !== src) {
                        imgEl.dataset.src = src;
                        imgEl.src = src;
                    }
                    imgEl.alt = item.name;
                }
            }
            if (rotBtn) {
                rotBtn.textContent = showPhoto ? '🧊 3D SKETCH' : '📷 STORE PHOTO';
                rotBtn.setAttribute('aria-pressed', showPhoto ? 'false' : 'true');
                rotBtn.classList.toggle('is-off', !showPhoto);
            }

            if (thWrap) {
                thWrap.innerHTML = '';
                const imgs = Array.isArray(item.images) ? item.images : [];
                thWrap.classList.toggle('hidden', !imgs.length);
                imgs.forEach((url, pi) => {
                    const b = document.createElement('button');
                    b.type = 'button';
                    b.className = 'cc-merch-thumb' + (showPhoto && pi === merchState.photoIdx ? ' is-active' : '');
                    b.setAttribute('aria-label', `${item.name} view ${pi + 1}`);
                    const ti = document.createElement('img');
                    ti.src = url;
                    ti.alt = `${item.name} angle ${pi + 1}`;
                    ti.loading = 'lazy';
                    ti.decoding = 'async';
                    b.appendChild(ti);
                    b.addEventListener('click', () => {
                        merchState.photoIdx = pi;
                        merchState.viewMode = 'photo';
                        playSfx('click');
                        renderMerchUI();
                    });
                    thWrap.appendChild(b);
                });
            }

            if (grid) {
                grid.innerHTML = '';
                MERCH_CATALOG.forEach((it, ii) => {
                    if (merchState.cat !== 'ALL' && it.cat !== merchState.cat) return;
                    const card = document.createElement('button');
                    card.type = 'button';
                    card.className = 'cc-merch-card' + (ii === merchState.idx ? ' is-selected' : '');
                    card.style.setProperty('--cc-merch-accent', it.accent);

                    const thumbWrap = document.createElement('span');
                    thumbWrap.className = 'cc-merch-card-thumb';
                    if (it.images && it.images[0]) {
                        const im = document.createElement('img');
                        im.src = it.images[0];
                        im.alt = it.name;
                        im.loading = 'lazy';
                        im.decoding = 'async';
                        im.addEventListener('error', () => {
                            thumbWrap.textContent = it.icon;
                        }, { once: true });
                        thumbWrap.appendChild(im);
                    } else {
                        thumbWrap.textContent = it.icon;
                    }

                    const tx = document.createElement('span');
                    tx.className = 'cc-merch-card-copy';
                    const nm = document.createElement('span');
                    nm.className = 'cc-merch-card-nm font-pixel';
                    nm.textContent = it.name;
                    const tg = document.createElement('span');
                    tg.className = 'cc-merch-card-tg font-silk';
                    tg.textContent = `${it.tag} · ${it.price}`;
                    const sub = document.createElement('span');
                    sub.className = 'cc-merch-card-sub';
                    sub.textContent = 'FOURTHWALL ↗';
                    tx.appendChild(nm);
                    tx.appendChild(tg);
                    tx.appendChild(sub);

                    card.appendChild(thumbWrap);
                    card.appendChild(tx);
                    card.addEventListener('click', () => {
                        merchState.idx = ii;
                        merchState.colorIdx = 0;
                        merchState.sizeIdx = 0;
                        merchState.photoIdx = 0;
                        merchState.viewMode = 'photo';
                        playSfx('click');
                        window.triggerMerchRackFX && window.triggerMerchRackFX('select', it.bay, it.accent);
                        renderMerchUI();
                    });
                    grid.appendChild(card);
                });
            }
            if (!showPhoto) paintMerchStage(item, merchState.phase);
        }

        function ensureMerchController() {
            if (!merchState.bound) {
                merchState.bound = true;
                const imgEl = document.getElementById('merchStageImg');
                if (imgEl) {
                    imgEl.addEventListener('error', () => {
                        merchState.viewMode = 'canvas';
                        renderMerchUI();
                    });
                }
                document.querySelectorAll('#merchCatBar [data-mcat]').forEach((btn) => {
                    btn.addEventListener('click', () => {
                        merchState.cat = btn.dataset.mcat || 'ALL';
                        document.querySelectorAll('#merchCatBar [data-mcat]').forEach((b) => {
                            const on = b === btn;
                            b.classList.toggle('is-active', on);
                            b.setAttribute('aria-pressed', on ? 'true' : 'false');
                        });
                        playSfx('click');
                        renderMerchUI();
                    });
                });
                const rotBtn = document.getElementById('merchStageRotate');
                if (rotBtn) {
                    rotBtn.addEventListener('click', () => {
                        merchState.viewMode = merchState.viewMode === 'canvas' ? 'photo' : 'canvas';
                        merchState.spin = true;
                        playSfx('click');
                        renderMerchUI();
                    });
                }
                const spotBtn = document.getElementById('merchHighlightBtn');
                if (spotBtn) {
                    spotBtn.addEventListener('click', () => {
                        const it = MERCH_CATALOG[merchState.idx] || MERCH_CATALOG[0];
                        window.triggerMerchRackFX && window.triggerMerchRackFX('shop', it.bay, it.accent);
                        playSfx('coin');
                        cribFeedback('Spotlighting ' + it.name + ' on the 3D Merch Stand!');
                    });
                }
                const visitBtn = document.getElementById('linkMerchShopModal');
                if (visitBtn) {
                    visitBtn.addEventListener('click', () => {
                        const it = MERCH_CATALOG[merchState.idx] || MERCH_CATALOG[0];
                        window.triggerMerchRackFX && window.triggerMerchRackFX('shop', it.bay, '#39ff14');
                    });
                }
            }
            if (!merchState.rafId) {
                let lastTs = 0;
                const step = (ts) => {
                    const win = document.getElementById('win-merch');
                    if (!win || win.classList.contains('hidden')) {
                        merchState.rafId = 0;
                        return;
                    }
                    const dt = lastTs ? Math.min((ts - lastTs) / 1000, 0.05) : 0.016;
                    lastTs = ts;
                    if (merchState.viewMode === 'canvas') {
                        if (merchState.spin) merchState.phase += dt * 1.45;
                        const it = MERCH_CATALOG[merchState.idx] || MERCH_CATALOG[0];
                        paintMerchStage(it, merchState.phase);
                    }
                    merchState.rafId = requestAnimationFrame(step);
                };
                merchState.rafId = requestAnimationFrame(step);
            }
        }

        function openMerchShop() {
            openWindow('win-merch');
            ensureMerchController();
            renderMerchUI();
            window.triggerMerchRackFX && window.triggerMerchRackFX('open', 0, '#00f3ff');
            playSfx('coin');
            cribFeedback('Official CyberCritters Merch Store is LIVE — check out the new drop!');
        }
        window.openMerchShop = openMerchShop;

        function showSocialToast(msg) {
            const toast = document.getElementById('socialCopyToast');
            toast.textContent = msg;
            toast.classList.remove('hidden');
            setTimeout(() => toast.classList.add('hidden'), 2800);
        }

        function copySocialLink(url) {
            const temp = document.createElement('textarea');
            temp.value = url;
            document.body.appendChild(temp);
            temp.select();
            document.execCommand('copy');
            document.body.removeChild(temp);
            playSfx('coin');
            showSocialToast(`Copied: ${url}`);
        }

        function sendQuickContactMessage(e) {
            e.preventDefault();
            const input = document.getElementById('quickContactMsg');
            const msg = input.value.trim();
            if (!msg) return;
            playSfx('powerup');
            const subject = encodeURIComponent('CyberCritters.net Community Message');
            const body = encodeURIComponent(msg);
            window.open(`mailto:CyberCrittersCEO@gmail.com?subject=${subject}&body=${body}`, '_blank', 'noopener,noreferrer');
            input.value = '';
            showSocialToast('✉️ Opening email client to CyberCrittersCEO@gmail.com!');
        }

        // -----------------------------------------------------------------
        // 2. SOUND ENGINE (Web Audio API Retro Synth & SFX)
        // -----------------------------------------------------------------
        let audioCtx = null;
        let masterGain = null;
        let isMusicPlaying = false;
        let currentTrackIndex = 0;
        let musicTimer = null;
        let noteStep = 0;
        let musicVolume = 0.5;
        let musicShuffle = false;
        let musicQuery = '';
        let musicCategory = 'ALL';
        let nextNoteTime = 0;
        let lastNoteFreq = 0;

        // -----------------------------------------------------------------
        // BOOMBOX TRACK LIBRARY
        //
        // Every track below is an original melody written for CyberCritters as
        // a short note sequence synthesised in the browser. There are no
        // recordings and no transcriptions of commercial songs here, so
        // nothing in this list needs a music licence.
        //
        // notes: frequencies in Hz, played as eighth notes at the track's BPM.
        // A value of 0 is a rest.
        // -----------------------------------------------------------------
        const MUSIC_CATEGORIES = ['ALL', '2000s TECHNO', 'MY MP3s', 'CHIPTUNE', 'SYNTHWAVE', 'LO-FI', 'ARCADE', 'AMBIENT', 'RETRO HITS'];

        // --- 20 Bundled Real Studio-Produced MP3 Songs (Mixkit Free License, lazy-loaded on play!) ---
        const SYNTH_TRACKS = [
            { title: 'Dub Techno Groove (Real MP3)', cat: '2000s TECHNO', bpm: 'MP3', isMp3: true, isBundledMp3: true, url: 'audio/music/dub-techno-groove.mp3' },
            { title: 'Goa Trance Mantra (Real MP3)', cat: '2000s TECHNO', bpm: 'MP3', isMp3: true, isBundledMp3: true, url: 'audio/music/goa-trance-mantra.mp3' },
            { title: 'Infected Vibes (Real MP3)', cat: '2000s TECHNO', bpm: 'MP3', isMp3: true, isBundledMp3: true, url: 'audio/music/infected-vibes.mp3' },
            { title: 'Rising Forest (Real MP3)', cat: '2000s TECHNO', bpm: 'MP3', isMp3: true, isBundledMp3: true, url: 'audio/music/rising-forest.mp3' },
            { title: 'Aerobic Fashion (Real MP3)', cat: '2000s TECHNO', bpm: 'MP3', isMp3: true, isBundledMp3: true, url: 'audio/music/aerobic-fashion.mp3' },
            { title: 'Digital Clouds (Real MP3)', cat: 'SYNTHWAVE', bpm: 'MP3', isMp3: true, isBundledMp3: true, url: 'audio/music/digital-clouds.mp3' },
            { title: 'Sci-Fi Score (Real MP3)', cat: 'SYNTHWAVE', bpm: 'MP3', isMp3: true, isBundledMp3: true, url: 'audio/music/sci-fi-score.mp3' },
            { title: 'Stylz (Real MP3)', cat: 'SYNTHWAVE', bpm: 'MP3', isMp3: true, isBundledMp3: true, url: 'audio/music/stylz.mp3' },
            { title: 'Cyberpunk City (Real MP3)', cat: 'AMBIENT', bpm: 'MP3', isMp3: true, isBundledMp3: true, url: 'audio/music/cyberpunk-city.mp3' },
            { title: 'Sweet September (Real MP3)', cat: 'LO-FI', bpm: 'MP3', isMp3: true, isBundledMp3: true, url: 'audio/music/sweet-september.mp3' },
            { title: 'New York Lo-Fi (Real MP3)', cat: 'LO-FI', bpm: 'MP3', isMp3: true, isBundledMp3: true, url: 'audio/music/new-york-lofi.mp3' },
            { title: 'The Hamptons (Real MP3)', cat: 'LO-FI', bpm: 'MP3', isMp3: true, isBundledMp3: true, url: 'audio/music/the-hamptons.mp3' },
            { title: 'Trap Electro Vibes (Real MP3)', cat: 'ARCADE', bpm: 'MP3', isMp3: true, isBundledMp3: true, url: 'audio/music/trap-electro-vibes.mp3' },
            { title: 'Need for Speed (Real MP3)', cat: 'ARCADE', bpm: 'MP3', isMp3: true, isBundledMp3: true, url: 'audio/music/need-for-speed.mp3' },
            { title: 'One More Dance (Real MP3)', cat: 'RETRO HITS', bpm: 'MP3', isMp3: true, isBundledMp3: true, url: 'audio/music/one-more-dance.mp3' },
            { title: 'Golden Freezer (Real MP3)', cat: 'RETRO HITS', bpm: 'MP3', isMp3: true, isBundledMp3: true, url: 'audio/music/golden-freezer.mp3' },
            { title: 'Gimme that Groove! (Real MP3)', cat: 'RETRO HITS', bpm: 'MP3', isMp3: true, isBundledMp3: true, url: 'audio/music/gimme-that-groove.mp3' },
            { title: 'Dirty Thinkin\' (Real MP3)', cat: 'RETRO HITS', bpm: 'MP3', isMp3: true, isBundledMp3: true, url: 'audio/music/dirty-thinkin.mp3' },
            { title: 'Let\'s Move (Real MP3)', cat: 'CHIPTUNE', bpm: 'MP3', isMp3: true, isBundledMp3: true, url: 'audio/music/lets-move.mp3' },
            { title: 'C.B.P.D (Real MP3)', cat: 'CHIPTUNE', bpm: 'MP3', isMp3: true, isBundledMp3: true, url: 'audio/music/cbpd.mp3' },
            // --- Built-in Web Audio Synth Loops ---
            { title: 'Basshunter - Boten Anna (2006 Techno Mix)', cat: '2000s TECHNO', bpm: 140, wave: 'sawtooth', techno: true,
              notes: [293.66, 349.23, 440.00, 440.00, 392.00, 349.23, 392.00, 440.00,
                      466.16, 440.00, 392.00, 349.23, 329.63, 349.23, 293.66, 0] },
            { title: 'Basshunter - Now You\'re Gone (Eurodance 144)', cat: '2000s TECHNO', bpm: 144, wave: 'sawtooth', techno: true,
              notes: [329.63, 392.00, 493.88, 493.88, 440.00, 392.00, 440.00, 493.88,
                      523.25, 493.88, 440.00, 392.00, 369.99, 392.00, 329.63, 0] },
            { title: 'Basshunter - I Can Walk On Water (Hands-Up)', cat: '2000s TECHNO', bpm: 142, wave: 'sawtooth', techno: true,
              notes: [349.23, 440.00, 523.25, 587.33, 523.25, 440.00, 392.00, 440.00,
                      349.23, 392.00, 440.00, 523.25, 466.16, 440.00, 392.00, 349.23] },
            { title: 'S3RL - MTC (Happy Hardcore 170 BPM)', cat: '2000s TECHNO', bpm: 170, wave: 'square', techno: true,
              notes: [523.25, 659.25, 783.99, 659.25, 587.33, 783.99, 880.00, 783.99,
                      659.25, 587.33, 523.25, 587.33, 659.25, 783.99, 659.25, 523.25] },
            { title: 'S3RL - Pretty Rave Girl (170 BPM Core)', cat: '2000s TECHNO', bpm: 170, wave: 'sawtooth', techno: true,
              notes: [440.00, 523.25, 659.25, 659.25, 587.33, 523.25, 587.33, 659.25,
                      698.46, 659.25, 587.33, 523.25, 493.88, 523.25, 440.00, 523.25] },
            { title: 'S3RL - Pika Girl (Rave Hardcore 172)', cat: '2000s TECHNO', bpm: 172, wave: 'square', techno: true,
              notes: [587.33, 698.46, 880.00, 783.99, 698.46, 587.33, 659.25, 783.99,
                      880.00, 783.99, 698.46, 659.25, 587.33, 659.25, 523.25, 587.33] },
            { title: 'S3RL - Bass Slut (UK Hardcore 170)', cat: '2000s TECHNO', bpm: 170, wave: 'sawtooth', techno: true,
              notes: [392.00, 466.16, 587.33, 587.33, 523.25, 466.16, 523.25, 587.33,
                      622.25, 587.33, 523.25, 466.16, 440.00, 466.16, 392.00, 0] },
            { title: 'Cascada - Everytime We Touch (2006 Techno)', cat: '2000s TECHNO', bpm: 142, wave: 'sawtooth', techno: true,
              notes: [440.00, 493.88, 523.25, 587.33, 659.25, 587.33, 523.25, 493.88,
                      440.00, 523.25, 493.88, 392.00, 440.00, 523.25, 587.33, 523.25] },
            { title: 'Darude - Sandstorm (2000 Club Trance)', cat: '2000s TECHNO', bpm: 136, wave: 'sawtooth', techno: true,
              notes: [493.88, 493.88, 493.88, 493.88, 493.88, 0, 493.88, 493.88,
                      659.25, 659.25, 659.25, 587.33, 587.33, 587.33, 440.00, 493.88] },
            { title: 'Alice Deejay - Better Off Alone (1999 Trance)', cat: '2000s TECHNO', bpm: 137, wave: 'sawtooth', techno: true,
              notes: [493.88, 0, 493.88, 415.30, 0, 493.88, 0, 493.88,
                      440.00, 0, 369.99, 329.63, 369.99, 415.30, 493.88, 0] },
            { title: 'Scooter - Nessaja (2002 Hardcore 145)', cat: '2000s TECHNO', bpm: 145, wave: 'sawtooth', techno: true,
              notes: [329.63, 392.00, 440.00, 523.25, 493.88, 440.00, 392.00, 329.63,
                      349.23, 440.00, 523.25, 493.88, 440.00, 392.00, 329.63, 0] },
            { title: 'Gigi D\'Agostino - L\'Amour Toujours (2000)', cat: '2000s TECHNO', bpm: 138, wave: 'sawtooth', techno: true,
              notes: [392.00, 440.00, 493.88, 587.33, 523.25, 493.88, 440.00, 392.00,
                      329.63, 392.00, 440.00, 523.25, 493.88, 440.00, 392.00, 0] },
            { title: 'Dragon Ball GT - Dan Dan Kokoro Hikareteku (Theme)', cat: 'RETRO HITS', bpm: 132, wave: 'sawtooth',
              notes: [392.00, 440.00, 493.88, 523.25, 493.88, 440.00, 392.00, 329.63,
                      349.23, 392.00, 440.00, 493.88, 440.00, 392.00, 349.23, 293.66,
                      329.63, 392.00, 523.25, 587.33, 659.25, 587.33, 523.25, 493.88,
                      440.00, 493.88, 523.25, 587.33, 523.25, 493.88, 440.00, 392.00] },
            { title: 'Pac-Man - Classic Arcade Theme', cat: 'ARCADE', bpm: 156, wave: 'square',
              notes: [493.88, 987.77, 739.99, 622.25, 987.77, 739.99, 622.25, 0.00,
                      523.25, 1046.50, 783.99, 659.25, 1046.50, 783.99, 659.25, 0.00,
                      493.88, 987.77, 739.99, 622.25, 987.77, 739.99, 622.25, 0.00,
                      622.25, 659.25, 698.46, 0.00, 698.46, 739.99, 783.99, 0.00,
                      783.99, 830.61, 880.00, 987.77] },
            { title: 'Cyber-Crib Chiptune Groove', cat: 'CHIPTUNE', bpm: 125, wave: 'square',
              notes: [261.63, 329.63, 392.00, 523.25, 392.00, 329.63, 293.66, 349.23] },
            { title: 'Neon Arcade Nightdrive', cat: 'SYNTHWAVE', bpm: 140, wave: 'sawtooth',
              notes: [220.00, 261.63, 329.63, 440.00, 329.63, 261.63, 196.00, 246.94] },
            { title: 'Starlight Terrarium Lo-Fi', cat: 'LO-FI', bpm: 95, wave: 'triangle',
              notes: [196.00, 246.94, 293.66, 392.00, 329.63, 293.66, 246.94, 220.00] },
            { title: 'Packet Sniffer Shuffle', cat: 'CHIPTUNE', bpm: 132, wave: 'square',
              notes: [293.66, 349.23, 440.00, 349.23, 293.66, 261.63, 329.63, 0] },
            { title: 'Firewall Boogie', cat: 'CHIPTUNE', bpm: 118, wave: 'square',
              notes: [174.61, 220.00, 261.63, 329.63, 261.63, 220.00, 196.00, 174.61] },
            { title: 'Zero Trust Nocturne', cat: 'AMBIENT', bpm: 72, wave: 'sine',
              notes: [164.81, 196.00, 246.94, 293.66, 246.94, 196.00, 0, 0] },
            { title: 'Boston Terrier Bytebop', cat: 'CHIPTUNE', bpm: 148, wave: 'square',
              notes: [329.63, 392.00, 493.88, 587.33, 493.88, 392.00, 440.00, 329.63] },
            { title: 'Husky Frost Protocol', cat: 'SYNTHWAVE', bpm: 126, wave: 'sawtooth',
              notes: [246.94, 311.13, 369.99, 493.88, 369.99, 311.13, 277.18, 233.08] },
            { title: 'Honeypot Hearthlight', cat: 'LO-FI', bpm: 88, wave: 'triangle',
              notes: [220.00, 277.18, 329.63, 415.30, 329.63, 277.18, 246.94, 207.65] },
            { title: 'Quill Array Overdrive', cat: 'ARCADE', bpm: 155, wave: 'square',
              notes: [392.00, 523.25, 659.25, 523.25, 440.00, 587.33, 440.00, 392.00] },
            { title: 'Orb Runner Theme', cat: 'ARCADE', bpm: 150, wave: 'square',
              notes: [523.25, 659.25, 784.00, 659.25, 523.25, 440.00, 493.88, 523.25] },
            { title: 'Rafter Dust Daydream', cat: 'AMBIENT', bpm: 64, wave: 'sine',
              notes: [130.81, 164.81, 196.00, 261.63, 196.00, 164.81, 0, 0] },
            { title: 'Mechanical Keycap Mambo', cat: 'CHIPTUNE', bpm: 138, wave: 'square',
              notes: [311.13, 369.99, 466.16, 369.99, 311.13, 277.18, 233.08, 277.18] },
            { title: 'Teleporter Pod Ascent', cat: 'SYNTHWAVE', bpm: 120, wave: 'sawtooth',
              notes: [196.00, 261.63, 329.63, 392.00, 523.25, 392.00, 329.63, 261.63] },
            { title: 'Patch Tuesday Parade', cat: 'CHIPTUNE', bpm: 128, wave: 'square',
              notes: [261.63, 261.63, 392.00, 392.00, 440.00, 440.00, 392.00, 0] },
            { title: 'Cold Storage Lullaby', cat: 'AMBIENT', bpm: 60, wave: 'sine',
              notes: [146.83, 174.61, 220.00, 261.63, 220.00, 174.61, 0, 0] },
            { title: 'Lava Lamp Slow Jam', cat: 'LO-FI', bpm: 82, wave: 'triangle',
              notes: [185.00, 233.08, 277.18, 349.23, 277.18, 233.08, 207.65, 185.00] },
            { title: 'Rack Fan Rhythm', cat: 'LO-FI', bpm: 92, wave: 'triangle',
              notes: [207.65, 261.63, 311.13, 392.00, 311.13, 261.63, 233.08, 207.65] },
            { title: 'Hex Tile Harmonics', cat: 'SYNTHWAVE', bpm: 134, wave: 'sawtooth',
              notes: [277.18, 349.23, 415.30, 554.37, 415.30, 349.23, 311.13, 277.18] },
            { title: 'Drone Patrol Pursuit', cat: 'ARCADE', bpm: 160, wave: 'square',
              notes: [440.00, 587.33, 698.46, 587.33, 440.00, 523.25, 392.00, 440.00] },
            { title: 'Guardian Certificate Fanfare', cat: 'ARCADE', bpm: 144, wave: 'square',
              notes: [392.00, 392.00, 523.25, 659.25, 784.00, 659.25, 523.25, 392.00] },
            { title: 'Skyline Window Serenade', cat: 'AMBIENT', bpm: 70, wave: 'sine',
              notes: [174.61, 220.00, 261.63, 329.63, 261.63, 220.00, 0, 0] },
            { title: 'Vinyl Crackle Cruise', cat: 'LO-FI', bpm: 86, wave: 'triangle',
              notes: [196.00, 246.94, 311.13, 369.99, 311.13, 246.94, 220.00, 196.00] },
            { title: 'Arcade Cabinet Afterhours', cat: 'SYNTHWAVE', bpm: 122, wave: 'sawtooth',
              notes: [233.08, 293.66, 349.23, 466.16, 349.23, 293.66, 261.63, 233.08] },
            { title: 'O-Zone - Dragostea Din Tei (Numa Numa)', cat: 'RETRO HITS', bpm: 130, wave: 'square',
              notes: [349.23, 392.00, 440.00, 440.00, 392.00, 349.23, 392.00, 0.00,
                      440.00, 523.25, 440.00, 392.00, 349.23, 392.00, 349.23, 0.00,
                      440.00, 440.00, 523.25, 440.00, 392.00, 349.23, 392.00, 440.00,
                      392.00, 349.23, 329.63, 293.66, 349.23, 329.63, 293.66, 0.00] },
            { title: 'Basshunter - DotA', cat: 'RETRO HITS', bpm: 140, wave: 'square',
              notes: [293.66, 349.23, 440.00, 440.00, 392.00, 349.23, 392.00, 440.00,
                      349.23, 293.66, 349.23, 440.00, 392.00, 349.23, 329.63, 293.66,
                      293.66, 349.23, 440.00, 440.00, 466.16, 440.00, 392.00, 349.23,
                      392.00, 440.00, 349.23, 293.66, 329.63, 349.23, 293.66, 0.00] },
            { title: 'Basshunter - All I Ever Wanted', cat: 'RETRO HITS', bpm: 140, wave: 'square',
              notes: [440.00, 523.25, 587.33, 659.25, 659.25, 587.33, 523.25, 440.00,
                      349.23, 440.00, 523.25, 587.33, 587.33, 523.25, 493.88, 392.00,
                      440.00, 523.25, 587.33, 659.25, 783.99, 659.25, 587.33, 523.25,
                      493.88, 587.33, 523.25, 493.88, 440.00, 440.00, 329.63, 440.00] },
            { title: 'Benny Benassi - Satisfaction', cat: 'RETRO HITS', bpm: 130, wave: 'square',
              notes: [246.94, 0.00, 246.94, 261.63, 246.94, 0.00, 220.00, 246.94,
                      246.94, 0.00, 246.94, 293.66, 261.63, 0.00, 246.94, 220.00,
                      246.94, 0.00, 246.94, 261.63, 246.94, 0.00, 220.00, 196.00,
                      185.00, 0.00, 196.00, 220.00, 246.94, 0.00, 246.94, 0.00] },
            { title: 'Spice Girls - Wannabe', cat: 'RETRO HITS', bpm: 110, wave: 'square',
              notes: [392.00, 392.00, 392.00, 392.00, 440.00, 493.88, 523.25, 493.88,
                      440.00, 392.00, 329.63, 392.00, 440.00, 392.00, 329.63, 0.00,
                      523.25, 523.25, 523.25, 493.88, 440.00, 392.00, 440.00, 493.88,
                      523.25, 587.33, 523.25, 493.88, 523.25, 0.00, 0.00, 0.00] },
            { title: 'Caramell - Caramelldansen', cat: 'RETRO HITS', bpm: 165, wave: 'square',
              notes: [369.99, 493.88, 554.37, 587.33, 493.88, 554.37, 587.33, 659.25,
                      739.99, 659.25, 587.33, 554.37, 493.88, 554.37, 493.88, 369.99,
                      392.00, 493.88, 587.33, 659.25, 739.99, 659.25, 587.33, 554.37,
                      587.33, 554.37, 493.88, 466.16, 493.88, 493.88, 0.00, 0.00] },
            { title: 'Jenny Rom - Blondie Girl', cat: 'RETRO HITS', bpm: 155, wave: 'square',
              notes: [659.25, 587.33, 523.25, 587.33, 659.25, 659.25, 659.25, 0.00,
                      587.33, 587.33, 587.33, 0.00, 659.25, 783.99, 783.99, 0.00,
                      659.25, 587.33, 523.25, 587.33, 659.25, 659.25, 659.25, 587.33,
                      523.25, 587.33, 659.25, 587.33, 523.25, 523.25, 0.00, 0.00] },
            { title: 'Eiffel 65 - Blue (Da Ba Dee)', cat: 'RETRO HITS', bpm: 128, wave: 'square',
              notes: [392.00, 466.16, 622.25, 392.00, 523.25, 587.33, 622.25, 392.00,
                      415.30, 622.25, 523.25, 466.16, 392.00, 466.16, 622.25, 392.00,
                      523.25, 587.33, 622.25, 698.46, 587.33, 466.16, 392.00, 466.16,
                      523.25, 587.33, 523.25, 466.16, 392.00, 392.00, 0.00, 0.00] },
            { title: 'Crazy Frog - Axel F', cat: 'RETRO HITS', bpm: 120, wave: 'square',
              notes: [349.23, 0.00, 415.30, 349.23, 349.23, 466.16, 349.23, 311.13,
                      349.23, 0.00, 523.25, 349.23, 349.23, 554.37, 523.25, 415.30,
                      349.23, 523.25, 698.46, 349.23, 311.13, 311.13, 261.63, 392.00,
                      349.23, 349.23, 0.00, 0.00, 0.00, 0.00, 0.00, 0.00] },
            { title: 'Rednex - Cotton Eye Joe', cat: 'RETRO HITS', bpm: 132, wave: 'square',
              notes: [440.00, 440.00, 523.25, 440.00, 392.00, 329.63, 392.00, 440.00,
                      440.00, 523.25, 587.33, 659.25, 587.33, 523.25, 440.00, 0.00,
                      440.00, 440.00, 523.25, 440.00, 392.00, 329.63, 392.00, 440.00,
                      523.25, 493.88, 392.00, 329.63, 440.00, 440.00, 0.00, 0.00] },
            { title: 'Scatman John - Scatman', cat: 'RETRO HITS', bpm: 136, wave: 'square',
              notes: [493.88, 493.88, 369.99, 493.88, 587.33, 554.37, 493.88, 440.00,
                      493.88, 493.88, 369.99, 493.88, 659.25, 587.33, 554.37, 440.00,
                      493.88, 587.33, 739.99, 659.25, 587.33, 554.37, 493.88, 440.00,
                      392.00, 369.99, 329.63, 369.99, 493.88, 493.88, 0.00, 0.00] },
            { title: 'Toy-Box - Superstar', cat: 'RETRO HITS', bpm: 134, wave: 'square',
              notes: [523.25, 659.25, 783.99, 783.99, 880.00, 783.99, 659.25, 523.25,
                      587.33, 698.46, 880.00, 880.00, 783.99, 698.46, 587.33, 493.88,
                      523.25, 659.25, 783.99, 783.99, 880.00, 783.99, 659.25, 523.25,
                      587.33, 659.25, 587.33, 493.88, 523.25, 523.25, 0.00, 0.00] },
            { title: 'Vengaboys - Boom, Boom, Boom, Boom!!', cat: 'RETRO HITS', bpm: 138, wave: 'square',
              notes: [369.99, 0.00, 369.99, 0.00, 369.99, 0.00, 369.99, 0.00,
                      369.99, 440.00, 493.88, 440.00, 369.99, 329.63, 293.66, 329.63,
                      369.99, 0.00, 369.99, 0.00, 369.99, 0.00, 369.99, 0.00,
                      440.00, 493.88, 440.00, 369.99, 329.63, 293.66, 293.66, 0.00] },
            { title: 'Vengaboys - We Like to Party!', cat: 'RETRO HITS', bpm: 136, wave: 'square',
              notes: [587.33, 493.88, 392.00, 493.88, 587.33, 493.88, 392.00, 0.00,
                      587.33, 493.88, 392.00, 493.88, 659.25, 587.33, 493.88, 0.00,
                      523.25, 440.00, 369.99, 440.00, 523.25, 440.00, 369.99, 0.00,
                      587.33, 523.25, 493.88, 440.00, 392.00, 392.00, 0.00, 0.00] },
            { title: 'Haddaway - What Is Love', cat: 'RETRO HITS', bpm: 124, wave: 'square',
              notes: [392.00, 392.00, 466.16, 392.00, 392.00, 466.16, 523.25, 466.16,
                      349.23, 349.23, 415.30, 349.23, 349.23, 415.30, 466.16, 415.30,
                      311.13, 311.13, 392.00, 311.13, 311.13, 392.00, 415.30, 392.00,
                      293.66, 293.66, 349.23, 293.66, 392.00, 392.00, 0.00, 0.00] },
            { title: 'ATC - Around the World (La La La La La)', cat: 'RETRO HITS', bpm: 132, wave: 'square',
              notes: [440.00, 523.25, 587.33, 587.33, 587.33, 659.25, 523.25, 440.00,
                      392.00, 440.00, 523.25, 523.25, 523.25, 587.33, 493.88, 392.00,
                      440.00, 523.25, 587.33, 587.33, 587.33, 659.25, 523.25, 440.00,
                      493.88, 523.25, 493.88, 392.00, 440.00, 440.00, 0.00, 0.00] },
            { title: 'Aqua - Barbie Girl', cat: 'RETRO HITS', bpm: 130, wave: 'square',
              notes: [415.30, 329.63, 415.30, 554.37, 440.00, 0.00, 369.99, 311.13,
                      369.99, 493.88, 415.30, 0.00, 329.63, 277.18, 329.63, 440.00,
                      369.99, 0.00, 369.99, 415.30, 440.00, 415.30, 329.63, 0.00,
                      415.30, 329.63, 415.30, 554.37, 440.00, 440.00, 0.00, 0.00] },
            { title: 'Smile.dk - Butterfly (DDR Classic)', cat: 'RETRO HITS', bpm: 135, wave: 'square',
              notes: [659.25, 587.33, 523.25, 587.33, 659.25, 659.25, 659.25, 0.00,
                      587.33, 587.33, 587.33, 0.00, 659.25, 783.99, 783.99, 0.00,
                      659.25, 587.33, 523.25, 587.33, 659.25, 659.25, 659.25, 0.00,
                      587.33, 587.33, 659.25, 587.33, 523.25, 523.25, 0.00, 0.00] },
            { title: 'Nightcore - Rockefeller Street', cat: 'RETRO HITS', bpm: 162, wave: 'square',
              notes: [440.00, 440.00, 523.25, 493.88, 440.00, 392.00, 329.63, 392.00,
                      440.00, 440.00, 523.25, 493.88, 440.00, 392.00, 440.00, 0.00,
                      523.25, 523.25, 587.33, 659.25, 587.33, 523.25, 493.88, 440.00,
                      493.88, 523.25, 493.88, 392.00, 440.00, 440.00, 0.00, 0.00] },
            { title: 'Gunther - Ding Dong Song', cat: 'RETRO HITS', bpm: 132, wave: 'square',
              notes: [369.99, 440.00, 493.88, 440.00, 369.99, 329.63, 369.99, 0.00,
                      369.99, 440.00, 493.88, 587.33, 554.37, 493.88, 440.00, 0.00,
                      369.99, 440.00, 493.88, 440.00, 369.99, 329.63, 369.99, 440.00,
                      493.88, 440.00, 369.99, 329.63, 293.66, 293.66, 0.00, 0.00] },
            { title: 'Daft Punk - Around the World', cat: 'RETRO HITS', bpm: 121, wave: 'square',
              notes: [329.63, 392.00, 440.00, 392.00, 329.63, 293.66, 329.63, 0.00,
                      392.00, 440.00, 493.88, 440.00, 392.00, 329.63, 392.00, 0.00,
                      329.63, 392.00, 440.00, 493.88, 523.25, 493.88, 440.00, 392.00,
                      329.63, 293.66, 329.63, 392.00, 329.63, 329.63, 0.00, 0.00] },
            { title: 'Daft Punk - Harder, Better, Faster, Stronger', cat: 'RETRO HITS', bpm: 123, wave: 'square',
              notes: [369.99, 440.00, 493.88, 554.37, 493.88, 440.00, 369.99, 329.63,
                      369.99, 440.00, 493.88, 554.37, 659.25, 554.37, 493.88, 440.00,
                      369.99, 440.00, 493.88, 554.37, 493.88, 440.00, 369.99, 329.63,
                      277.18, 329.63, 369.99, 440.00, 369.99, 369.99, 0.00, 0.00] },
            { title: 'Zombie Nation - Kernkraft 400', cat: 'RETRO HITS', bpm: 140, wave: 'square',
              notes: [329.63, 0.00, 329.63, 392.00, 329.63, 0.00, 293.66, 261.63,
                      246.94, 0.00, 246.94, 293.66, 261.63, 0.00, 246.94, 0.00,
                      329.63, 0.00, 329.63, 392.00, 440.00, 0.00, 392.00, 329.63,
                      293.66, 0.00, 261.63, 246.94, 329.63, 329.63, 0.00, 0.00] },
            { title: 'deadmau5 - Ghosts \'n\' Stuff', cat: 'RETRO HITS', bpm: 128, wave: 'square',
              notes: [466.16, 440.00, 392.00, 349.23, 392.00, 0.00, 293.66, 0.00,
                      466.16, 440.00, 392.00, 349.23, 392.00, 0.00, 261.63, 0.00,
                      466.16, 440.00, 392.00, 349.23, 392.00, 440.00, 466.16, 523.25,
                      587.33, 523.25, 466.16, 440.00, 392.00, 392.00, 0.00, 0.00] },
            { title: 'A-ha - Take On Me', cat: 'RETRO HITS', bpm: 169, wave: 'square',
              notes: [739.99, 739.99, 587.33, 493.88, 0.00, 493.88, 0.00, 659.25,
                      0.00, 659.25, 0.00, 659.25, 830.61, 830.61, 880.00, 987.77,
                      880.00, 880.00, 880.00, 659.25, 0.00, 587.33, 0.00, 739.99,
                      0.00, 739.99, 0.00, 739.99, 659.25, 659.25, 739.99, 659.25] },
            { title: 'Rick Astley - Never Gonna Give You Up', cat: 'RETRO HITS', bpm: 113, wave: 'square',
              notes: [466.16, 523.25, 554.37, 466.16, 698.46, 698.46, 622.25, 0.00,
                      466.16, 523.25, 554.37, 466.16, 622.25, 622.25, 554.37, 523.25,
                      466.16, 523.25, 554.37, 466.16, 554.37, 622.25, 523.25, 466.16,
                      415.30, 415.30, 622.25, 622.25, 554.37, 554.37, 0.00, 0.00] },
            { title: 'Toby Fox - Megalovania', cat: 'RETRO HITS', bpm: 240, wave: 'square',
              notes: [293.66, 293.66, 587.33, 0.00, 440.00, 0.00, 0.00, 415.30,
                      0.00, 392.00, 0.00, 349.23, 0.00, 293.66, 349.23, 392.00,
                      261.63, 261.63, 587.33, 0.00, 440.00, 0.00, 0.00, 415.30,
                      0.00, 392.00, 0.00, 349.23, 0.00, 293.66, 349.23, 392.00] },
            { title: 'Cascada - Evacuate the Dancefloor', cat: 'RETRO HITS', bpm: 128, wave: 'square',
              notes: [329.63, 392.00, 493.88, 493.88, 440.00, 392.00, 329.63, 0.00,
                      329.63, 392.00, 493.88, 587.33, 493.88, 440.00, 392.00, 0.00,
                      329.63, 392.00, 493.88, 493.88, 440.00, 392.00, 369.99, 329.63,
                      293.66, 329.63, 392.00, 369.99, 329.63, 329.63, 0.00, 0.00] },
            { title: 'Cascada - Miracle', cat: 'RETRO HITS', bpm: 142, wave: 'square',
              notes: [369.99, 440.00, 493.88, 554.37, 587.33, 554.37, 493.88, 440.00,
                      369.99, 440.00, 493.88, 440.00, 369.99, 329.63, 293.66, 0.00,
                      369.99, 440.00, 493.88, 554.37, 587.33, 659.26, 587.33, 554.37,
                      493.88, 440.00, 493.88, 440.00, 369.99, 369.99, 0.00, 0.00] },
            { title: 'DJ Sammy - Heaven', cat: 'RETRO HITS', bpm: 138, wave: 'square',
              notes: [523.25, 493.88, 440.00, 392.00, 329.63, 392.00, 440.00, 0.00,
                      523.25, 493.88, 440.00, 392.00, 329.63, 293.66, 261.63, 0.00,
                      440.00, 493.88, 523.25, 587.33, 659.26, 587.33, 523.25, 493.88,
                      523.25, 493.88, 440.00, 392.00, 440.00, 440.00, 0.00, 0.00] },
            { title: 'Ian Van Dahl - Castles in the Sky', cat: 'RETRO HITS', bpm: 138, wave: 'square',
              notes: [369.99, 440.00, 493.88, 440.00, 369.99, 329.63, 293.66, 329.63,
                      369.99, 440.00, 493.88, 587.33, 554.37, 493.88, 440.00, 0.00,
                      369.99, 440.00, 493.88, 440.00, 369.99, 329.63, 293.66, 329.63,
                      369.99, 329.63, 293.66, 277.18, 293.66, 293.66, 0.00, 0.00] },
            { title: 'Lasgo - Something', cat: 'RETRO HITS', bpm: 138, wave: 'square',
              notes: [440.00, 523.25, 659.26, 587.33, 523.25, 493.88, 440.00, 392.00,
                      440.00, 523.25, 659.26, 783.99, 659.26, 587.33, 523.25, 0.00,
                      440.00, 523.25, 659.26, 587.33, 523.25, 493.88, 523.25, 587.33,
                      659.26, 587.33, 523.25, 493.88, 440.00, 440.00, 0.00, 0.00] },
            { title: 'Fragma - Toca\'s Miracle', cat: 'RETRO HITS', bpm: 136, wave: 'square',
              notes: [329.63, 329.63, 392.00, 440.00, 493.88, 440.00, 392.00, 329.63,
                      293.66, 293.66, 369.99, 392.00, 440.00, 392.00, 369.99, 293.66,
                      329.63, 329.63, 392.00, 440.00, 493.88, 587.33, 493.88, 440.00,
                      392.00, 369.99, 329.63, 293.66, 329.63, 329.63, 0.00, 0.00] },
            { title: 'Robert Miles - Children', cat: 'RETRO HITS', bpm: 138, wave: 'square',
              notes: [349.23, 0.00, 523.25, 0.00, 415.30, 0.00, 349.23, 0.00,
                      392.00, 0.00, 415.30, 0.00, 392.00, 0.00, 349.23, 0.00,
                      523.25, 0.00, 415.30, 0.00, 349.23, 0.00, 392.00, 0.00,
                      415.30, 0.00, 554.37, 0.00, 523.25, 0.00, 415.30, 0.00] },
            { title: 'ATB - 9 PM (Till I Come)', cat: 'RETRO HITS', bpm: 130, wave: 'square',
              notes: [440.00, 0.00, 659.26, 0.00, 587.33, 0.00, 523.25, 0.00,
                      493.88, 0.00, 523.25, 0.00, 440.00, 0.00, 0.00, 0.00,
                      392.00, 0.00, 587.33, 0.00, 523.25, 0.00, 493.88, 0.00,
                      440.00, 0.00, 493.88, 0.00, 392.00, 0.00, 0.00, 0.00] },
            { title: 'Gigi D\'Agostino - Bla Bla Bla', cat: 'RETRO HITS', bpm: 133, wave: 'square',
              notes: [293.66, 293.66, 349.23, 293.66, 440.00, 440.00, 392.00, 349.23,
                      293.66, 293.66, 349.23, 293.66, 261.63, 261.63, 293.66, 0.00,
                      293.66, 293.66, 349.23, 293.66, 466.16, 440.00, 392.00, 349.23,
                      329.63, 349.23, 392.00, 329.63, 293.66, 293.66, 0.00, 0.00] },
            { title: 'Eiffel 65 - Move Your Body', cat: 'RETRO HITS', bpm: 130, wave: 'square',
              notes: [392.00, 466.16, 587.33, 392.00, 440.00, 523.25, 587.33, 392.00,
                      415.30, 587.33, 523.25, 466.16, 392.00, 466.16, 587.33, 392.00,
                      440.00, 523.25, 587.33, 698.46, 587.33, 466.16, 392.00, 466.16,
                      523.25, 587.33, 523.25, 466.16, 392.00, 392.00, 0.00, 0.00] },
            { title: 'Aqua - Doctor Jones', cat: 'RETRO HITS', bpm: 130, wave: 'square',
              notes: [329.63, 415.30, 493.88, 659.26, 622.25, 493.88, 415.30, 329.63,
                      369.99, 440.00, 554.37, 739.99, 659.26, 554.37, 440.00, 369.99,
                      415.30, 493.88, 659.26, 622.25, 493.88, 415.30, 369.99, 329.63,
                      369.99, 415.30, 369.99, 329.63, 329.63, 0.00, 0.00] },
            { title: 'Aqua - Cartoon Heroes', cat: 'RETRO HITS', bpm: 133, wave: 'square',
              notes: [523.25, 392.00, 329.63, 392.00, 523.25, 587.33, 659.26, 587.33,
                      523.25, 440.00, 349.23, 440.00, 523.25, 587.33, 523.25, 0.00,
                      493.88, 392.00, 293.66, 392.00, 493.88, 523.25, 587.33, 523.25,
                      493.88, 440.00, 392.00, 349.23, 329.63, 329.63, 0.00, 0.00] },
            { title: 'Toy-Box - Tarzan & Jane', cat: 'RETRO HITS', bpm: 135, wave: 'square',
              notes: [440.00, 523.25, 659.26, 659.26, 698.46, 659.26, 523.25, 440.00,
                      392.00, 493.88, 587.33, 587.33, 659.26, 587.33, 493.88, 392.00,
                      440.00, 523.25, 659.26, 659.26, 698.46, 659.26, 523.25, 440.00,
                      493.88, 523.25, 493.88, 392.00, 440.00, 440.00, 0.00, 0.00] },
            { title: 'Vengaboys - Shalala Lala', cat: 'RETRO HITS', bpm: 135, wave: 'square',
              notes: [392.00, 493.88, 587.33, 587.33, 659.26, 587.33, 493.88, 392.00,
                      440.00, 523.25, 659.26, 659.26, 739.99, 659.26, 523.25, 440.00,
                      392.00, 493.88, 587.33, 587.33, 659.26, 587.33, 493.88, 392.00,
                      440.00, 493.88, 440.00, 369.99, 392.00, 392.00, 0.00, 0.00] },
            { title: 'Vengaboys - Up & Down', cat: 'RETRO HITS', bpm: 136, wave: 'square',
              notes: [329.63, 392.00, 440.00, 392.00, 329.63, 392.00, 440.00, 493.88,
                      440.00, 392.00, 329.63, 293.66, 329.63, 392.00, 329.63, 0.00,
                      329.63, 392.00, 440.00, 392.00, 329.63, 392.00, 440.00, 493.88,
                      587.33, 493.88, 440.00, 392.00, 329.63, 329.63, 0.00, 0.00] },
            { title: '2 Unlimited - No Limit', cat: 'RETRO HITS', bpm: 142, wave: 'square',
              notes: [440.00, 440.00, 523.25, 440.00, 587.33, 587.33, 523.25, 440.00,
                      440.00, 440.00, 523.25, 440.00, 659.26, 587.33, 523.25, 440.00,
                      440.00, 440.00, 523.25, 440.00, 587.33, 587.33, 523.25, 440.00,
                      392.00, 392.00, 440.00, 392.00, 440.00, 440.00, 0.00, 0.00] },
            { title: '2 Unlimited - Get Ready for This', cat: 'RETRO HITS', bpm: 128, wave: 'square',
              notes: [329.63, 0.00, 329.63, 392.00, 440.00, 0.00, 440.00, 392.00,
                      329.63, 0.00, 329.63, 392.00, 440.00, 0.00, 493.88, 0.00,
                      329.63, 0.00, 329.63, 392.00, 440.00, 0.00, 440.00, 392.00,
                      329.63, 0.00, 293.66, 0.00, 329.63, 0.00, 0.00, 0.00] },
            { title: 'Corona - The Rhythm of the Night', cat: 'RETRO HITS', bpm: 128, wave: 'square',
              notes: [369.99, 440.00, 493.88, 554.37, 493.88, 440.00, 369.99, 329.63,
                      369.99, 440.00, 493.88, 440.00, 369.99, 329.63, 293.66, 0.00,
                      369.99, 440.00, 493.88, 554.37, 587.33, 554.37, 493.88, 440.00,
                      493.88, 440.00, 369.99, 329.63, 369.99, 369.99, 0.00, 0.00] },
            { title: 'La Bouche - Be My Lover', cat: 'RETRO HITS', bpm: 135, wave: 'square',
              notes: [554.37, 554.37, 493.88, 440.00, 415.30, 369.99, 415.30, 440.00,
                      493.88, 493.88, 440.00, 415.30, 369.99, 329.63, 369.99, 415.30,
                      440.00, 440.00, 415.30, 369.99, 329.63, 311.13, 329.63, 369.99,
                      415.30, 369.99, 329.63, 311.13, 277.18, 277.18, 0.00, 0.00] },
            { title: 'Culture Beat - Mr. Vain', cat: 'RETRO HITS', bpm: 133, wave: 'square',
              notes: [293.66, 349.23, 440.00, 587.33, 523.25, 440.00, 349.23, 293.66,
                      329.63, 392.00, 466.16, 587.33, 523.25, 466.16, 392.00, 329.63,
                      349.23, 440.00, 523.25, 698.46, 659.26, 523.25, 440.00, 349.23,
                      329.63, 349.23, 392.00, 329.63, 293.66, 293.66, 0.00, 0.00] },
            { title: 'Snap! - Rhythm Is a Dancer', cat: 'RETRO HITS', bpm: 124, wave: 'square',
              notes: [440.00, 493.88, 523.25, 493.88, 440.00, 392.00, 329.63, 0.00,
                      440.00, 493.88, 523.25, 587.33, 523.25, 493.88, 440.00, 0.00,
                      392.00, 440.00, 493.88, 440.00, 392.00, 369.99, 293.66, 0.00,
                      329.63, 369.99, 392.00, 493.88, 440.00, 440.00, 0.00, 0.00] },
            { title: 'Real McCoy - Another Night', cat: 'RETRO HITS', bpm: 126, wave: 'square',
              notes: [329.63, 392.00, 493.88, 659.26, 587.33, 493.88, 392.00, 329.63,
                      369.99, 440.00, 587.33, 523.25, 440.00, 369.99, 293.66, 392.00,
                      493.88, 587.33, 783.99, 739.99, 587.33, 493.88, 392.00, 440.00,
                      392.00, 369.99, 293.66, 329.63, 329.63, 0.00, 0.00] },
            { title: 'Ace of Base - All That She Wants', cat: 'RETRO HITS', bpm: 94, wave: 'square',
              notes: [554.37, 493.88, 440.00, 369.99, 415.30, 440.00, 493.88, 415.30,
                      554.37, 493.88, 440.00, 369.99, 415.30, 369.99, 329.63, 0.00,
                      554.37, 493.88, 440.00, 369.99, 415.30, 440.00, 493.88, 554.37,
                      493.88, 440.00, 415.30, 369.99, 369.99, 0.00, 0.00] },
            { title: 'Ace of Base - The Sign', cat: 'RETRO HITS', bpm: 97, wave: 'square',
              notes: [392.00, 493.88, 587.33, 493.88, 392.00, 329.63, 392.00, 493.88,
                      440.00, 523.25, 659.26, 523.25, 440.00, 369.99, 440.00, 523.25,
                      493.88, 587.33, 783.99, 587.33, 493.88, 392.00, 493.88, 587.33,
                      523.25, 493.88, 440.00, 369.99, 392.00, 392.00, 0.00, 0.00] },
            { title: 'Lou Bega - Mambo No. 5', cat: 'RETRO HITS', bpm: 174, wave: 'square',
              notes: [311.13, 392.00, 466.16, 622.25, 523.25, 466.16, 392.00, 311.13,
                      349.23, 415.30, 523.25, 698.46, 622.25, 523.25, 415.30, 349.23,
                      392.00, 466.16, 587.33, 783.99, 698.46, 587.33, 466.16, 392.00,
                      415.30, 466.16, 415.30, 349.23, 311.13, 311.13, 0.00, 0.00] },
            { title: 'Los Del Rio - Macarena', cat: 'RETRO HITS', bpm: 103, wave: 'square',
              notes: [349.23, 349.23, 349.23, 349.23, 349.23, 349.23, 440.00, 523.25,
                      349.23, 349.23, 349.23, 349.23, 349.23, 440.00, 523.25, 0.00,
                      392.00, 392.00, 392.00, 392.00, 392.00, 392.00, 466.16, 587.33,
                      523.25, 466.16, 440.00, 392.00, 349.23, 349.23, 0.00, 0.00] },
            { title: 'Cher - Believe', cat: 'RETRO HITS', bpm: 133, wave: 'square',
              notes: [369.99, 415.30, 466.16, 493.88, 554.37, 493.88, 466.16, 415.30,
                      369.99, 415.30, 466.16, 493.88, 466.16, 415.30, 369.99, 0.00,
                      311.13, 369.99, 415.30, 466.16, 493.88, 466.16, 415.30, 369.99,
                      415.30, 369.99, 311.13, 277.18, 311.13, 311.13, 0.00, 0.00] },
            { title: 'Britney Spears - Toxic', cat: 'RETRO HITS', bpm: 143, wave: 'square',
              notes: [523.25, 0.00, 622.25, 523.25, 466.16, 523.25, 0.00, 0.00,
                      523.25, 0.00, 622.25, 698.46, 622.25, 523.25, 0.00, 0.00,
                      415.30, 0.00, 392.00, 0.00, 349.23, 0.00, 311.13, 0.00,
                      261.63, 0.00, 311.13, 392.00, 523.25, 0.00, 0.00, 0.00] },
            { title: 'Britney Spears - ...Baby One More Time', cat: 'RETRO HITS', bpm: 93, wave: 'square',
              notes: [523.25, 392.00, 392.00, 392.00, 415.30, 392.00, 0.00, 349.23,
                      392.00, 415.30, 392.00, 349.23, 311.13, 293.66, 0.00, 523.25,
                      392.00, 392.00, 392.00, 415.30, 392.00, 0.00, 349.23, 392.00,
                      415.30, 392.00, 349.23, 311.13, 261.63, 0.00] },
            { title: 'Backstreet Boys - Everybody (Backstreet\'s Back)', cat: 'RETRO HITS', bpm: 108, wave: 'square',
              notes: [466.16, 466.16, 466.16, 466.16, 554.37, 523.25, 466.16, 415.30,
                      466.16, 466.16, 466.16, 466.16, 554.37, 523.25, 466.16, 0.00,
                      369.99, 369.99, 369.99, 369.99, 466.16, 415.30, 369.99, 349.23,
                      369.99, 415.30, 466.16, 415.30, 369.99, 349.23, 0.00, 0.00] },
            { title: 'S3RL - Raver Dimension', cat: 'RETRO HITS', bpm: 175, wave: 'square',
              notes: [523.25, 659.26, 783.99, 880.00, 783.99, 659.26, 523.25, 587.33,
                      659.26, 783.99, 880.00, 987.77, 880.00, 783.99, 659.26, 587.33,
                      698.46, 880.00, 783.99, 659.26, 587.33, 698.46, 659.26, 523.25,
                      587.33, 659.26, 587.33, 493.88, 523.25, 523.25, 0.00, 0.00] },
            { title: 'S3RL - Friendzoned', cat: 'RETRO HITS', bpm: 175, wave: 'square',
              notes: [440.00, 523.25, 659.26, 698.46, 659.26, 523.25, 440.00, 493.88,
                      523.25, 659.26, 698.46, 783.99, 698.46, 659.26, 523.25, 493.88,
                      587.33, 698.46, 659.26, 523.25, 493.88, 587.33, 523.25, 440.00,
                      493.88, 523.25, 493.88, 415.30, 440.00, 440.00, 0.00, 0.00] },
            { title: 'S3RL - Techno Kitty', cat: 'RETRO HITS', bpm: 175, wave: 'square',
              notes: [783.99, 659.26, 523.25, 659.26, 783.99, 880.00, 783.99, 659.26,
                      698.46, 587.33, 493.88, 587.33, 698.46, 783.99, 698.46, 587.33,
                      659.26, 523.25, 440.00, 523.25, 659.26, 783.99, 659.26, 523.25,
                      587.33, 659.26, 587.33, 493.88, 523.25, 523.25, 0.00, 0.00] },
            { title: 'Scooter - How Much Is the Fish?', cat: 'RETRO HITS', bpm: 142, wave: 'square',
              notes: [440.00, 440.00, 523.25, 587.33, 659.26, 659.26, 587.33, 523.25,
                      440.00, 440.00, 523.25, 587.33, 659.26, 783.99, 659.26, 587.33,
                      523.25, 523.25, 587.33, 659.26, 587.33, 523.25, 493.88, 440.00,
                      392.00, 440.00, 493.88, 392.00, 440.00, 440.00, 0.00, 0.00] },
            { title: 'Scooter - The Logical Song', cat: 'RETRO HITS', bpm: 144, wave: 'square',
              notes: [523.25, 587.33, 659.26, 783.99, 659.26, 587.33, 523.25, 440.00,
                      523.25, 587.33, 659.26, 783.99, 880.00, 783.99, 659.26, 0.00,
                      587.33, 659.26, 698.46, 880.00, 698.46, 659.26, 587.33, 493.88,
                      523.25, 587.33, 659.26, 587.33, 523.25, 523.25, 0.00, 0.00] },
            { title: 'Scooter - Maria (I Like It Loud)', cat: 'RETRO HITS', bpm: 145, wave: 'square',
              notes: [329.63, 329.63, 392.00, 329.63, 440.00, 440.00, 392.00, 329.63,
                      329.63, 329.63, 392.00, 329.63, 493.88, 440.00, 392.00, 329.63,
                      293.66, 293.66, 369.99, 293.66, 392.00, 392.00, 369.99, 293.66,
                      329.63, 369.99, 392.00, 369.99, 329.63, 329.63, 0.00, 0.00] },
            { title: 'Basshunter - Saturday', cat: 'RETRO HITS', bpm: 132, wave: 'square',
              notes: [329.63, 392.00, 493.88, 493.88, 523.25, 493.88, 392.00, 329.63,
                      293.66, 369.99, 440.00, 440.00, 493.88, 440.00, 369.99, 293.66,
                      261.63, 329.63, 392.00, 392.00, 440.00, 392.00, 329.63, 261.63,
                      293.66, 329.63, 369.99, 293.66, 329.63, 329.63, 0.00, 0.00] },
            { title: 'DJ Mangoo - Eurodancer', cat: 'RETRO HITS', bpm: 140, wave: 'square',
              notes: [369.99, 440.00, 493.88, 554.37, 587.33, 554.37, 493.88, 440.00,
                      369.99, 440.00, 493.88, 587.33, 554.37, 493.88, 440.00, 415.30,
                      369.99, 440.00, 493.88, 554.37, 587.33, 659.26, 587.33, 554.37,
                      493.88, 440.00, 493.88, 415.30, 369.99, 369.99, 0.00, 0.00] },
            { title: 'Manian - Welcome to the Club', cat: 'RETRO HITS', bpm: 142, wave: 'square',
              notes: [293.66, 349.23, 440.00, 587.33, 523.25, 440.00, 392.00, 349.23,
                      293.66, 349.23, 440.00, 523.25, 466.16, 440.00, 392.00, 349.23,
                      329.63, 392.00, 466.16, 587.33, 523.25, 466.16, 440.00, 392.00,
                      349.23, 392.00, 440.00, 392.00, 349.23, 349.23, 0.00, 0.00] },
            { title: 'Groove Coverage - Moonlight Shadow', cat: 'RETRO HITS', bpm: 142, wave: 'square',
              notes: [329.63, 369.99, 415.30, 493.88, 415.30, 369.99, 329.63, 277.18,
                      329.63, 369.99, 415.30, 493.88, 554.37, 493.88, 415.30, 0.00,
                      440.00, 415.30, 369.99, 329.63, 369.99, 415.30, 369.99, 329.63,
                      311.13, 329.63, 369.99, 311.13, 329.63, 329.63, 0.00, 0.00] },
            { title: 'Groove Coverage - Poison', cat: 'RETRO HITS', bpm: 142, wave: 'square',
              notes: [293.66, 349.23, 392.00, 440.00, 466.16, 440.00, 392.00, 349.23,
                      293.66, 349.23, 392.00, 440.00, 523.25, 466.16, 440.00, 392.00,
                      349.23, 392.00, 440.00, 466.16, 440.00, 392.00, 349.23, 329.63,
                      293.66, 329.63, 349.23, 329.63, 293.66, 293.66, 0.00, 0.00] },
            { title: 'Special D. - Come with Me', cat: 'RETRO HITS', bpm: 140, wave: 'square',
              notes: [392.00, 466.16, 523.25, 587.33, 622.25, 587.33, 523.25, 466.16,
                      392.00, 466.16, 523.25, 587.33, 698.46, 622.25, 587.33, 523.25,
                      466.16, 523.25, 587.33, 622.25, 587.33, 523.25, 466.16, 440.00,
                      392.00, 440.00, 466.16, 440.00, 392.00, 392.00, 0.00, 0.00] },
            { title: 'Bangbros - Stampfen', cat: 'RETRO HITS', bpm: 142, wave: 'square',
              notes: [440.00, 0.00, 440.00, 523.25, 587.33, 0.00, 587.33, 523.25,
                      440.00, 0.00, 440.00, 523.25, 659.26, 0.00, 587.33, 523.25,
                      440.00, 0.00, 440.00, 523.25, 587.33, 0.00, 523.25, 440.00,
                      392.00, 0.00, 440.00, 392.00, 440.00, 0.00, 0.00, 0.00] },
            { title: 'Nightcore - Angel with a Shotgun', cat: 'RETRO HITS', bpm: 168, wave: 'square',
              notes: [493.88, 587.33, 739.99, 739.99, 783.99, 739.99, 587.33, 493.88,
                      440.00, 554.37, 659.26, 659.26, 739.99, 659.26, 554.37, 440.00,
                      392.00, 493.88, 587.33, 587.33, 659.26, 587.33, 493.88, 392.00,
                      440.00, 493.88, 440.00, 369.99, 392.00, 392.00, 0.00, 0.00] },
            { title: 'Nightcore - Everytime We Touch (Speed Up)', cat: 'RETRO HITS', bpm: 170, wave: 'square',
              notes: [349.23, 415.30, 466.16, 523.25, 523.25, 466.16, 415.30, 466.16,
                      415.30, 349.23, 349.23, 415.30, 466.16, 523.25, 554.37, 523.25,
                      466.16, 415.30, 466.16, 523.25, 622.25, 554.37, 523.25, 466.16,
                      415.30, 466.16, 415.30, 392.00, 349.23, 349.23, 0.00, 0.00] },
            { title: 'Nightcore - God Is a Girl', cat: 'RETRO HITS', bpm: 164, wave: 'square',
              notes: [440.00, 493.88, 523.25, 659.26, 587.33, 523.25, 493.88, 440.00,
                      349.23, 392.00, 440.00, 523.25, 493.88, 440.00, 392.00, 329.63,
                      349.23, 392.00, 440.00, 523.25, 587.33, 523.25, 493.88, 440.00,
                      392.00, 440.00, 493.88, 392.00, 440.00, 440.00, 0.00, 0.00] },
            { title: 'Captain Jack - Captain Jack', cat: 'RETRO HITS', bpm: 146, wave: 'square',
              notes: [523.25, 523.25, 392.00, 466.16, 523.25, 523.25, 392.00, 466.16,
                      523.25, 622.25, 587.33, 523.25, 466.16, 392.00, 466.16, 0.00,
                      523.25, 523.25, 392.00, 466.16, 523.25, 523.25, 392.00, 466.16,
                      523.25, 622.25, 587.33, 466.16, 523.25, 523.25, 0.00, 0.00] },
            { title: 'E-Rotic - Max Don\'t Have Sex with Your Ex', cat: 'RETRO HITS', bpm: 136, wave: 'square',
              notes: [369.99, 440.00, 493.88, 554.37, 493.88, 440.00, 369.99, 329.63,
                      293.66, 369.99, 440.00, 493.88, 440.00, 369.99, 329.63, 293.66,
                      329.63, 369.99, 415.30, 440.00, 493.88, 440.00, 415.30, 369.99,
                      329.63, 369.99, 415.30, 329.63, 369.99, 369.99, 0.00, 0.00] },
            { title: 'Me & My - Dub-I-Dub (DDR Classic)', cat: 'RETRO HITS', bpm: 138, wave: 'square',
              notes: [392.00, 493.88, 587.33, 783.99, 739.99, 587.33, 493.88, 392.00,
                      440.00, 523.25, 659.26, 880.00, 783.99, 659.26, 523.25, 440.00,
                      493.88, 587.33, 783.99, 739.99, 587.33, 493.88, 392.00, 440.00,
                      493.88, 440.00, 369.99, 392.00, 392.00, 0.00, 0.00] },
            { title: 'Smile.dk - Boys (DDR Classic)', cat: 'RETRO HITS', bpm: 136, wave: 'square',
              notes: [523.25, 659.26, 783.99, 880.00, 783.99, 659.26, 523.25, 587.33,
                      659.26, 783.99, 880.00, 1046.50, 880.00, 783.99, 659.26, 0.00,
                      698.46, 880.00, 783.99, 659.26, 587.33, 698.46, 659.26, 523.25,
                      587.33, 659.26, 587.33, 493.88, 523.25, 523.25, 0.00, 0.00] },
            { title: 'Bambee - Bumble Bee (DDR Classic)', cat: 'RETRO HITS', bpm: 138, wave: 'square',
              notes: [587.33, 739.99, 880.00, 987.77, 880.00, 739.99, 587.33, 659.26,
                      739.99, 880.00, 987.77, 1174.66, 987.77, 880.00, 739.99, 0.00,
                      783.99, 987.77, 880.00, 739.99, 659.26, 783.99, 739.99, 587.33,
                      659.26, 739.99, 659.26, 554.37, 587.33, 587.33, 0.00, 0.00] },
            { title: 'Naoki - B4U (DDR Classic)', cat: 'RETRO HITS', bpm: 155, wave: 'square',
              notes: [329.63, 392.00, 493.88, 659.26, 587.33, 493.88, 392.00, 493.88,
                      523.25, 659.26, 783.99, 739.99, 587.33, 493.88, 392.00, 493.88,
                      440.00, 523.25, 659.26, 880.00, 783.99, 659.26, 523.25, 440.00,
                      493.88, 523.25, 493.88, 392.00, 440.00, 440.00, 0.00, 0.00] },
            { title: 'Naoki - Afronova (DDR Classic)', cat: 'RETRO HITS', bpm: 200, wave: 'square',
              notes: [440.00, 523.25, 587.33, 659.26, 783.99, 659.26, 587.33, 523.25,
                      440.00, 523.25, 587.33, 659.26, 880.00, 783.99, 659.26, 587.33,
                      523.25, 587.33, 659.26, 783.99, 880.00, 783.99, 659.26, 587.33,
                      523.25, 587.33, 523.25, 440.00, 392.00, 440.00, 0.00, 0.00] },
            { title: 'Koji Kondo - Super Mario Bros. Overworld', cat: 'RETRO HITS', bpm: 150, wave: 'square',
              notes: [659.26, 659.26, 0.00, 659.26, 0.00, 523.25, 659.26, 0.00,
                      783.99, 0.00, 0.00, 0.00, 392.00, 0.00, 0.00, 0.00,
                      523.25, 0.00, 0.00, 392.00, 0.00, 0.00, 329.63, 0.00,
                      0.00, 440.00, 0.00, 493.88, 0.00, 466.16, 440.00, 0.00] },
            { title: 'Koji Kondo - Super Mario Bros. Underground', cat: 'RETRO HITS', bpm: 125, wave: 'square',
              notes: [261.63, 523.25, 220.00, 440.00, 233.08, 466.16, 0.00, 0.00,
                      261.63, 523.25, 220.00, 440.00, 233.08, 466.16, 0.00, 0.00,
                      174.61, 349.23, 146.83, 293.66, 155.56, 311.13, 0.00, 0.00,
                      174.61, 349.23, 146.83, 293.66, 155.56, 311.13, 0.00, 0.00] },
            { title: 'Koji Kondo - The Legend of Zelda Overworld', cat: 'RETRO HITS', bpm: 130, wave: 'square',
              notes: [466.16, 0.00, 349.23, 0.00, 0.00, 466.16, 466.16, 523.25,
                      587.33, 622.25, 698.46, 0.00, 0.00, 698.46, 698.46, 739.99,
                      830.61, 932.33, 0.00, 0.00, 932.33, 932.33, 830.61, 739.99,
                      830.61, 739.99, 698.46, 0.00, 698.46, 0.00, 0.00, 0.00] },
            { title: 'Koji Kondo - Song of Storms (Zelda OoT)', cat: 'RETRO HITS', bpm: 155, wave: 'square',
              notes: [293.66, 349.23, 587.33, 0.00, 293.66, 349.23, 587.33, 0.00,
                      659.26, 0.00, 698.46, 659.26, 698.46, 659.26, 523.25, 440.00,
                      0.00, 440.00, 293.66, 349.23, 392.00, 440.00, 0.00, 0.00,
                      440.00, 293.66, 349.23, 392.00, 329.63, 0.00, 0.00, 0.00] },
            { title: 'Korobeiniki (1861 Folk Melody · Tetris · Real MP3)', cat: 'RETRO HITS', bpm: 'MP3', isMp3: true, isBundledMp3: true, sourceLabel: 'REAL MP3 · PUBLIC DOMAIN', url: 'audio/music/korobeiniki-folk.mp3' },
            { title: 'Junichi Masuda - Pokemon Red/Blue Trainer Battle', cat: 'RETRO HITS', bpm: 165, wave: 'square',
              notes: [392.00, 415.30, 440.00, 466.16, 493.88, 523.25, 554.37, 587.33,
                      622.25, 587.33, 554.37, 523.25, 493.88, 466.16, 440.00, 415.30,
                      392.00, 493.88, 587.33, 783.99, 739.99, 587.33, 493.88, 392.00,
                      440.00, 523.25, 659.26, 880.00, 783.99, 659.26, 523.25, 440.00] },
            { title: 'Junichi Masuda - Lavender Town Synth', cat: 'RETRO HITS', bpm: 115, wave: 'square',
              notes: [523.25, 0.00, 783.99, 0.00, 987.77, 0.00, 739.99, 0.00,
                      523.25, 0.00, 783.99, 0.00, 987.77, 0.00, 739.99, 0.00,
                      783.99, 0.00, 739.99, 0.00, 659.26, 0.00, 493.88, 0.00,
                      523.25, 0.00, 783.99, 0.00, 739.99, 0.00, 493.88, 0.00] },
            { title: 'Masato Nakamura - Green Hill Zone (Sonic)', cat: 'RETRO HITS', bpm: 132, wave: 'square',
              notes: [523.25, 440.00, 523.25, 493.88, 523.25, 493.88, 392.00, 0.00,
                      440.00, 659.26, 587.33, 523.25, 493.88, 523.25, 493.88, 392.00,
                      0.00, 523.25, 440.00, 523.25, 493.88, 523.25, 493.88, 392.00,
                      0.00, 440.00, 349.23, 440.00, 392.00, 440.00, 392.00, 261.63,
                      0.00] },
            { title: 'Tatsuyuki Maeda - Chemical Plant Zone (Sonic 2)', cat: 'RETRO HITS', bpm: 136, wave: 'square',
              notes: [392.00, 466.16, 523.25, 587.33, 698.46, 587.33, 523.25, 466.16,
                      392.00, 466.16, 523.25, 587.33, 783.99, 698.46, 587.33, 523.25,
                      392.00, 466.16, 523.25, 587.33, 698.46, 587.33, 523.25, 466.16,
                      523.25, 466.16, 392.00, 349.23, 392.00, 392.00, 0.00, 0.00] },
            { title: 'Jun Ishikawa - Gourmet Race (Kirby Super Star)', cat: 'RETRO HITS', bpm: 160, wave: 'square',
              notes: [698.46, 0.00, 523.25, 0.00, 415.30, 466.16, 523.25, 466.16,
                      415.30, 392.00, 349.23, 0.00, 392.00, 415.30, 466.16, 523.25,
                      415.30, 349.23, 523.25, 0.00, 415.30, 0.00, 349.23, 0.00,
                      261.63, 0.00, 311.13, 349.23, 392.00, 415.30, 466.16, 523.25] },
            { title: 'Kazumi Totaka - Mii Channel Theme', cat: 'RETRO HITS', bpm: 114, wave: 'square',
              notes: [369.99, 0.00, 440.00, 554.37, 0.00, 440.00, 0.00, 369.99,
                      293.66, 293.66, 293.66, 0.00, 0.00, 0.00, 277.18, 293.66,
                      369.99, 440.00, 554.37, 0.00, 440.00, 0.00, 369.99, 659.26,
                      0.00, 0.00, 622.25, 587.33, 0.00, 0.00, 0.00, 0.00] },
            { title: 'Kazumi Totaka - Wii Shop Channel Theme', cat: 'RETRO HITS', bpm: 122, wave: 'square',
              notes: [369.99, 0.00, 440.00, 493.88, 0.00, 440.00, 0.00, 369.99,
                      293.66, 0.00, 293.66, 0.00, 0.00, 0.00, 0.00, 0.00,
                      369.99, 0.00, 440.00, 493.88, 0.00, 440.00, 0.00, 369.99,
                      554.37, 0.00, 0.00, 493.88, 440.00, 0.00, 0.00, 0.00] },
            { title: 'Toby Fox - Bonetrousle (Undertale)', cat: 'RETRO HITS', bpm: 150, wave: 'square',
              notes: [587.33, 440.00, 349.23, 440.00, 587.33, 659.26, 698.46, 659.26,
                      587.33, 440.00, 349.23, 440.00, 659.26, 698.46, 783.99, 698.46,
                      659.26, 523.25, 440.00, 523.25, 659.26, 698.46, 783.99, 880.00,
                      783.99, 698.46, 659.26, 587.33, 554.37, 587.33, 0.00, 0.00] },
            { title: 'Toby Fox - Hopes and Dreams (Undertale)', cat: 'RETRO HITS', bpm: 171, wave: 'square',
              notes: [466.16, 0.00, 698.46, 0.00, 622.25, 0.00, 466.16, 0.00,
                      698.46, 0.00, 698.46, 0.00, 783.99, 0.00, 698.46, 0.00,
                      466.16, 0.00, 698.46, 0.00, 622.25, 0.00, 466.16, 0.00,
                      783.99, 0.00, 698.46, 0.00, 622.25, 0.00, 587.33, 0.00] },
            { title: 'Toby Fox - Spear of Justice (Undertale)', cat: 'RETRO HITS', bpm: 132, wave: 'square',
              notes: [523.25, 587.33, 622.25, 783.99, 698.46, 622.25, 587.33, 523.25,
                      392.00, 523.25, 587.33, 622.25, 783.99, 830.61, 783.99, 698.46,
                      622.25, 698.46, 783.99, 932.33, 830.61, 783.99, 698.46, 622.25,
                      587.33, 622.25, 698.46, 587.33, 523.25, 523.25, 0.00, 0.00] },
            { title: 'Manami Matsumae - Mega Man 2 (Dr. Wily Stage 1)', cat: 'RETRO HITS', bpm: 155, wave: 'square',
              notes: [554.37, 0.00, 554.37, 622.25, 659.26, 0.00, 622.25, 554.37,
                      493.88, 0.00, 493.88, 554.37, 622.25, 0.00, 554.37, 493.88,
                      440.00, 0.00, 440.00, 493.88, 554.37, 0.00, 493.88, 440.00,
                      415.30, 0.00, 415.30, 440.00, 493.88, 0.00, 415.30, 0.00] },
            { title: 'Kenji Yamamoto - Brinstar (Super Metroid)', cat: 'RETRO HITS', bpm: 124, wave: 'square',
              notes: [329.63, 493.88, 392.00, 329.63, 523.25, 440.00, 369.99, 311.13,
                      329.63, 493.88, 392.00, 329.63, 587.33, 493.88, 392.00, 329.63,
                      523.25, 440.00, 369.99, 311.13, 493.88, 392.00, 329.63, 246.94,
                      329.63, 369.99, 392.00, 440.00, 493.88, 493.88, 0.00, 0.00] },
            { title: 'Yoko Shimomura - Guile\'s Theme (Street Fighter II)', cat: 'RETRO HITS', bpm: 122, wave: 'square',
              notes: [622.25, 0.00, 622.25, 587.33, 0.00, 587.33, 622.25, 0.00,
                      0.00, 587.33, 0.00, 622.25, 0.00, 587.33, 523.25, 0.00,
                      622.25, 0.00, 622.25, 587.33, 0.00, 587.33, 622.25, 0.00,
                      0.00, 587.33, 0.00, 698.46, 0.00, 622.25, 587.33, 523.25] },
            { title: 'Dan Forden - Mortal Kombat (Techno Syndrome)', cat: 'RETRO HITS', bpm: 126, wave: 'square',
              notes: [440.00, 440.00, 523.25, 440.00, 587.33, 440.00, 659.26, 587.33,
                      523.25, 523.25, 659.26, 523.25, 783.99, 523.25, 659.26, 523.25,
                      392.00, 392.00, 493.88, 392.00, 523.25, 392.00, 587.33, 523.25,
                      349.23, 349.23, 440.00, 349.23, 523.25, 349.23, 523.25, 493.88] },
            { title: 'C418 - Sweden (Minecraft Synth)', cat: 'RETRO HITS', bpm: 88, wave: 'square',
              notes: [440.00, 0.00, 659.26, 0.00, 739.99, 0.00, 554.37, 0.00,
                      587.33, 0.00, 440.00, 0.00, 493.88, 0.00, 369.99, 0.00,
                      440.00, 0.00, 659.26, 0.00, 739.99, 0.00, 830.61, 0.00,
                      880.00, 0.00, 659.26, 0.00, 587.33, 0.00, 440.00, 0.00] },
            { title: 'Waterflame - Jumper (Geometry Dash)', cat: 'RETRO HITS', bpm: 140, wave: 'square',
              notes: [659.26, 493.88, 392.00, 493.88, 659.26, 739.99, 783.99, 739.99,
                      659.26, 493.88, 392.00, 493.88, 783.99, 739.99, 659.26, 587.33,
                      523.25, 392.00, 329.63, 392.00, 523.25, 587.33, 659.26, 587.33,
                      523.25, 493.88, 440.00, 392.00, 369.99, 392.00, 440.00, 493.88] },
            { title: 'F-777 - Ludicrous Speed (Geometry Dash)', cat: 'RETRO HITS', bpm: 150, wave: 'square',
              notes: [587.33, 698.46, 880.00, 1174.66, 1046.50, 880.00, 698.46, 587.33,
                      659.26, 783.99, 932.33, 1318.51, 1174.66, 932.33, 783.99, 659.26,
                      698.46, 880.00, 1046.50, 1396.91, 1318.51, 1046.50, 880.00, 698.46,
                      783.99, 932.33, 1174.66, 1046.50, 932.33, 880.00, 783.99, 698.46] },
            { title: 'DJVI - Back On Track (Geometry Dash)', cat: 'RETRO HITS', bpm: 142, wave: 'square',
              notes: [392.00, 493.88, 587.33, 783.99, 739.99, 587.33, 493.88, 392.00,
                      329.63, 392.00, 493.88, 659.26, 587.33, 493.88, 392.00, 329.63,
                      261.63, 329.63, 392.00, 523.25, 493.88, 392.00, 329.63, 261.63,
                      293.66, 369.99, 440.00, 587.33, 523.25, 440.00, 369.99, 293.66] },
            { title: 'ForeverBound - Stereo Madness (Geometry Dash)', cat: 'RETRO HITS', bpm: 160, wave: 'square',
              notes: [523.25, 392.00, 329.63, 392.00, 523.25, 587.33, 659.26, 783.99,
                      698.46, 587.33, 493.88, 587.33, 698.46, 783.99, 880.00, 783.99,
                      659.26, 523.25, 440.00, 523.25, 659.26, 698.46, 783.99, 659.26,
                      587.33, 493.88, 392.00, 493.88, 587.33, 659.26, 587.33, 523.25] },
            { title: 'Daniwell - Nyan Cat', cat: 'RETRO HITS', bpm: 142, wave: 'square',
              notes: [739.99, 830.61, 622.25, 622.25, 0.00, 493.88, 587.33, 554.37,
                      493.88, 0.00, 493.88, 0.00, 554.37, 0.00, 587.33, 587.33,
                      554.37, 493.88, 554.37, 622.25, 739.99, 830.61, 622.25, 739.99,
                      554.37, 622.25, 493.88, 554.37, 493.88, 0.00, 0.00, 0.00] },
            { title: 'Bag Raiders - Shooting Stars', cat: 'RETRO HITS', bpm: 125, wave: 'square',
              notes: [622.25, 0.00, 0.00, 622.25, 659.26, 0.00, 493.88, 0.00,
                      415.30, 0.00, 0.00, 0.00, 622.25, 0.00, 0.00, 622.25,
                      659.26, 0.00, 493.88, 0.00, 415.30, 0.00, 0.00, 0.00,
                      622.25, 0.00, 0.00, 622.25, 659.26, 0.00, 739.99, 0.00] },
            { title: 'Vicetone & Tony Igy - Astronomia (Coffin Dance)', cat: 'RETRO HITS', bpm: 126, wave: 'square',
              notes: [392.00, 392.00, 587.33, 523.25, 466.16, 440.00, 440.00, 440.00,
                      523.25, 466.16, 440.00, 392.00, 392.00, 932.33, 880.00, 932.33,
                      880.00, 932.33, 392.00, 392.00, 932.33, 880.00, 932.33, 880.00,
                      932.33, 392.00, 392.00, 587.33, 523.25, 466.16, 440.00, 0.00] },
            { title: 'Luis Fonsi - Despacito (8-Bit Mix)', cat: 'RETRO HITS', bpm: 89, wave: 'square',
              notes: [493.88, 0.00, 369.99, 493.88, 554.37, 587.33, 659.26, 587.33,
                      554.37, 493.88, 440.00, 392.00, 587.33, 0.00, 587.33, 587.33,
                      587.33, 440.00, 587.33, 440.00, 587.33, 440.00, 587.33, 659.26,
                      554.37, 0.00, 0.00, 0.00, 0.00, 0.00, 0.00, 0.00] },
            { title: 'Alan Walker - Faded', cat: 'RETRO HITS', bpm: 90, wave: 'square',
              notes: [369.99, 0.00, 369.99, 0.00, 369.99, 0.00, 466.16, 0.00,
                      622.25, 0.00, 622.25, 0.00, 622.25, 0.00, 554.37, 0.00,
                      466.16, 0.00, 466.16, 0.00, 466.16, 0.00, 466.16, 0.00,
                      349.23, 0.00, 349.23, 0.00, 349.23, 0.00, 311.13, 0.00] },
            { title: 'Marshmello - Alone', cat: 'RETRO HITS', bpm: 142, wave: 'square',
              notes: [659.26, 493.88, 415.30, 493.88, 659.26, 739.99, 830.61, 739.99,
                      659.26, 493.88, 415.30, 493.88, 554.37, 493.88, 415.30, 329.63,
                      369.99, 440.00, 554.37, 659.26, 622.25, 493.88, 415.30, 329.63,
                      369.99, 415.30, 440.00, 493.88, 415.30, 329.63, 0.00, 0.00] },
            { title: 'Avicii - Levels', cat: 'RETRO HITS', bpm: 126, wave: 'square',
              notes: [554.37, 493.88, 415.30, 369.99, 329.63, 369.99, 415.30, 329.63,
                      0.00, 554.37, 493.88, 415.30, 369.99, 329.63, 369.99, 415.30,
                      493.88, 0.00, 554.37, 493.88, 415.30, 369.99, 329.63, 369.99,
                      415.30, 329.63, 311.13, 329.63, 369.99, 415.30, 0.00, 0.00] },
            { title: 'Avicii - Wake Me Up', cat: 'RETRO HITS', bpm: 124, wave: 'square',
              notes: [493.88, 587.33, 739.99, 739.99, 659.26, 587.33, 493.88, 587.33,
                      440.00, 554.37, 659.26, 659.26, 587.33, 554.37, 440.00, 554.37,
                      392.00, 493.88, 587.33, 587.33, 554.37, 493.88, 392.00, 493.88,
                      369.99, 440.00, 554.37, 493.88, 440.00, 392.00, 369.99, 0.00] },
            { title: 'Swedish House Mafia - Don\'t You Worry Child', cat: 'RETRO HITS', bpm: 129, wave: 'square',
              notes: [739.99, 659.26, 587.33, 554.37, 493.88, 440.00, 493.88, 554.37,
                      587.33, 554.37, 493.88, 440.00, 392.00, 369.99, 392.00, 440.00,
                      493.88, 440.00, 392.00, 369.99, 329.63, 293.66, 329.63, 369.99,
                      392.00, 369.99, 329.63, 293.66, 277.18, 293.66, 0.00, 0.00] },
            { title: 'Calvin Harris - Summer', cat: 'RETRO HITS', bpm: 128, wave: 'square',
              notes: [329.63, 392.00, 493.88, 659.26, 587.33, 493.88, 392.00, 329.63,
                      261.63, 329.63, 392.00, 523.25, 493.88, 392.00, 329.63, 261.63,
                      392.00, 493.88, 587.33, 783.99, 739.99, 587.33, 493.88, 392.00,
                      293.66, 369.99, 440.00, 587.33, 523.25, 440.00, 369.99, 293.66] },
            { title: 'David Guetta - Titanium', cat: 'RETRO HITS', bpm: 126, wave: 'square',
              notes: [622.25, 698.46, 783.99, 830.61, 783.99, 698.46, 622.25, 523.25,
                      466.16, 523.25, 587.33, 622.25, 587.33, 523.25, 466.16, 392.00,
                      415.30, 466.16, 523.25, 622.25, 587.33, 523.25, 466.16, 415.30,
                      392.00, 415.30, 466.16, 523.25, 466.16, 415.30, 392.00, 0.00] },
            { title: 'LMFAO - Party Rock Anthem', cat: 'RETRO HITS', bpm: 130, wave: 'square',
              notes: [698.46, 0.00, 698.46, 783.99, 830.61, 0.00, 783.99, 698.46,
                      622.25, 0.00, 622.25, 698.46, 783.99, 0.00, 698.46, 622.25,
                      554.37, 0.00, 554.37, 622.25, 698.46, 0.00, 622.25, 554.37,
                      523.25, 0.00, 523.25, 587.33, 659.26, 0.00, 783.99, 0.00] },
            { title: 'PSY - Gangnam Style', cat: 'RETRO HITS', bpm: 132, wave: 'square',
              notes: [493.88, 493.88, 493.88, 493.88, 493.88, 0.00, 587.33, 0.00,
                      493.88, 493.88, 493.88, 493.88, 493.88, 0.00, 587.33, 0.00,
                      440.00, 440.00, 440.00, 440.00, 440.00, 0.00, 493.88, 0.00,
                      392.00, 392.00, 392.00, 392.00, 369.99, 0.00, 329.63, 0.00] },
            { title: 'Ylvis - The Fox (What Does the Fox Say?)', cat: 'RETRO HITS', bpm: 128, wave: 'square',
              notes: [554.37, 554.37, 554.37, 493.88, 440.00, 415.30, 369.99, 0.00,
                      440.00, 440.00, 440.00, 415.30, 369.99, 329.63, 293.66, 0.00,
                      369.99, 369.99, 369.99, 415.30, 440.00, 493.88, 554.37, 0.00,
                      493.88, 440.00, 415.30, 369.99, 329.63, 369.99, 0.00, 0.00] },
            { title: 'Daft Punk - One More Time', cat: 'RETRO HITS', bpm: 123, wave: 'square',
              notes: [587.33, 0.00, 659.26, 739.99, 0.00, 659.26, 587.33, 493.88,
                      0.00, 587.33, 659.26, 739.99, 0.00, 659.26, 587.33, 440.00,
                      0.00, 587.33, 659.26, 739.99, 0.00, 659.26, 587.33, 493.88,
                      0.00, 440.00, 493.88, 587.33, 0.00, 493.88, 440.00, 0.00] },
            { title: 'Daft Punk - Da Funk', cat: 'RETRO HITS', bpm: 111, wave: 'square',
              notes: [392.00, 0.00, 392.00, 466.16, 523.25, 0.00, 466.16, 392.00,
                      349.23, 0.00, 349.23, 392.00, 415.30, 0.00, 392.00, 349.23,
                      311.13, 0.00, 311.13, 349.23, 392.00, 0.00, 349.23, 311.13,
                      293.66, 0.00, 293.66, 311.13, 349.23, 0.00, 293.66, 0.00] },
            { title: 'Kavinsky - Nightcall', cat: 'RETRO HITS', bpm: 91, wave: 'square',
              notes: [440.00, 0.00, 523.25, 0.00, 659.26, 0.00, 587.33, 0.00,
                      523.25, 0.00, 493.88, 0.00, 440.00, 0.00, 392.00, 0.00,
                      349.23, 0.00, 440.00, 0.00, 523.25, 0.00, 493.88, 0.00,
                      440.00, 0.00, 415.30, 0.00, 329.63, 0.00, 440.00, 0.00] },
            { title: 'New Order - Blue Monday', cat: 'RETRO HITS', bpm: 130, wave: 'square',
              notes: [293.66, 293.66, 349.23, 293.66, 440.00, 440.00, 392.00, 349.23,
                      293.66, 293.66, 349.23, 293.66, 261.63, 261.63, 293.66, 349.23,
                      392.00, 392.00, 466.16, 392.00, 587.33, 587.33, 523.25, 466.16,
                      440.00, 440.00, 392.00, 349.23, 329.63, 349.23, 293.66, 0.00] },
            { title: 'Depeche Mode - Just Can\'t Get Enough', cat: 'RETRO HITS', bpm: 128, wave: 'square',
              notes: [392.00, 392.00, 493.88, 587.33, 493.88, 392.00, 329.63, 392.00,
                      440.00, 440.00, 523.25, 659.26, 523.25, 440.00, 369.99, 440.00,
                      493.88, 493.88, 587.33, 783.99, 587.33, 493.88, 392.00, 493.88,
                      523.25, 493.88, 440.00, 392.00, 369.99, 392.00, 0.00, 0.00] },
            { title: 'Europe - The Final Countdown', cat: 'RETRO HITS', bpm: 118, wave: 'square',
              notes: [739.99, 659.26, 739.99, 493.88, 0.00, 0.00, 0.00, 783.99,
                      739.99, 783.99, 739.99, 659.26, 0.00, 0.00, 0.00, 783.99,
                      739.99, 783.99, 493.88, 0.00, 0.00, 0.00, 659.26, 587.33,
                      659.26, 587.33, 554.37, 659.26, 587.33, 0.00, 554.37, 493.88,
                      0.00] }
        ];

        /* Display label, built rather than stored, so numbering always matches
           the real position in the library. */
        function trackLabel(i) {
            const t = SYNTH_TRACKS[i];
            return String(i + 1).padStart(2, '0') + '. ' + t.title.toUpperCase() + (t.isMp3 ? '' : ' (' + t.bpm + ' BPM)');
        }

        function ensureAudio() {
            if (!audioCtx) {
                const AudioContextClass = window.AudioContext || window.webkitAudioContext;
                if (AudioContextClass) {
                    audioCtx = new AudioContextClass();
                    // One output stage for the whole crib, so the volume
                    // slider governs everything the boombox plays.
                    masterGain = audioCtx.createGain();
                    masterGain.gain.value = musicVolume * 0.12;
                    masterGain.connect(audioCtx.destination);
                }
            }
            if (audioCtx && audioCtx.state === 'suspended') {
                audioCtx.resume();
            }
        }

        function playSfx(type) {
            try {
                ensureAudio();
                if (!audioCtx) return;

                const osc = audioCtx.createOscillator();
                const gain = audioCtx.createGain();
                osc.connect(gain);
                gain.connect(type === 'guide' ? masterGain : audioCtx.destination);

                const now = audioCtx.currentTime;
                if (type === 'guide') {
                    osc.type = 'sine';
                    osc.frequency.setValueAtTime(520, now);
                    osc.frequency.exponentialRampToValueAtTime(740, now + .08);
                    osc.frequency.setValueAtTime(880, now + .10);
                    gain.gain.setValueAtTime(.001, now);
                    gain.gain.linearRampToValueAtTime(.38, now + .025);
                    gain.gain.exponentialRampToValueAtTime(.001, now + .24);
                    osc.start(now);
                    osc.stop(now + .25);
                } else if (type === 'click') {
                    osc.type = 'square';
                    osc.frequency.setValueAtTime(620, now);
                    osc.frequency.exponentialRampToValueAtTime(920, now + 0.05);
                    gain.gain.setValueAtTime(0.06, now);
                    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
                    osc.start(now);
                    osc.stop(now + 0.05);
                } else if (type === 'coin') {
                    osc.type = 'square';
                    osc.frequency.setValueAtTime(987.77, now);
                    osc.frequency.setValueAtTime(1318.51, now + 0.06);
                    gain.gain.setValueAtTime(0.08, now);
                    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
                    osc.start(now);
                    osc.stop(now + 0.22);
                } else if (type === 'powerup') {
                    osc.type = 'triangle';
                    osc.frequency.setValueAtTime(330, now);
                    osc.frequency.exponentialRampToValueAtTime(880, now + 0.25);
                    gain.gain.setValueAtTime(0.09, now);
                    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
                    osc.start(now);
                    osc.stop(now + 0.25);
                } else if (type === 'plush') {
                    // a short soft squeak: a quick rise and fall, low gain
                    osc.type = 'sine';
                    osc.frequency.setValueAtTime(520, now);
                    osc.frequency.exponentialRampToValueAtTime(980, now + 0.07);
                    osc.frequency.exponentialRampToValueAtTime(430, now + 0.19);
                    gain.gain.setValueAtTime(0.0001, now);
                    gain.gain.linearRampToValueAtTime(0.05, now + 0.03);
                    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
                    osc.start(now);
                    osc.stop(now + 0.21);
                } else if (type === 'whistle') {
                    // A locomotive whistle is a chord, not one note. This
                    // oscillator carries the fundamental; the harmonies are
                    // added below so the chord decays together.
                    osc.type = 'triangle';
                    osc.frequency.setValueAtTime(311.13, now);
                    osc.frequency.linearRampToValueAtTime(318, now + 0.08);
                    osc.frequency.setValueAtTime(318, now + 0.52);
                    osc.frequency.linearRampToValueAtTime(302, now + 0.88);
                    gain.gain.setValueAtTime(0.0001, now);
                    gain.gain.linearRampToValueAtTime(0.05, now + 0.07);
                    gain.gain.setValueAtTime(0.045, now + 0.52);
                    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.9);
                    osc.start(now);
                    osc.stop(now + 0.92);
                    [392.0, 466.16, 622.25].forEach(function (f, i) {
                        const o2 = audioCtx.createOscillator();
                        const g2 = audioCtx.createGain();
                        o2.type = i % 2 ? 'sawtooth' : 'triangle';
                        o2.frequency.setValueAtTime(f * 0.985, now);
                        o2.frequency.linearRampToValueAtTime(f, now + 0.08);
                        o2.frequency.linearRampToValueAtTime(f * 0.97, now + 0.88);
                        g2.gain.setValueAtTime(0.0001, now);
                        g2.gain.linearRampToValueAtTime(0.028, now + 0.07);
                        g2.gain.setValueAtTime(0.024, now + 0.52);
                        g2.gain.exponentialRampToValueAtTime(0.0008, now + 0.9);
                        o2.connect(g2);
                        g2.connect(masterGain || audioCtx.destination);
                        o2.start(now);
                        o2.stop(now + 0.92);
                    });
                } else if (type === 'hit') {
                    osc.type = 'sawtooth';
                    osc.frequency.setValueAtTime(160, now);
                    osc.frequency.exponentialRampToValueAtTime(55, now + 0.18);
                    gain.gain.setValueAtTime(0.09, now);
                    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
                    osc.start(now);
                    osc.stop(now + 0.18);
                }
            } catch (e) {}
        }

        // ---- WINAMP_CRIB_SYNTH.EXE v2.9 OLED Visualizer & Deck State ----
        const WA_VIS_MODES = ['SPECTRUM', 'SCOPE', 'RADIAL'];
        let waVisModeIdx = 0;
        let waRafId = null;
        let waPeaks = new Float32Array(28);
        let waLevels = new Float32Array(28);
        let waPrevVol = 0.5;
        let waSynthStartMs = 0;
        let waDeckBound = false;

        function waIsCommercialTrack(t) {
            return !!(t && !t.isMp3 && typeof t.title === 'string' && t.title.indexOf(' - ') !== -1);
        }

        function waOfficialSearchQuery(title) {
            return String(title || '')
                .replace(/\s*\((?:200\d[^)]*|199\d[^)]*|17\d\s*BPM[^)]*|Eurodance[^)]*|Hands-Up|Rave Hardcore[^)]*|UK Hardcore[^)]*|DDR Classic|Speed Up|8-Bit Mix|Classic Arcade Theme|Theme|Minecraft Synth)\)/gi, '')
                .replace(/\s*-\s*/g, ' ')
                .replace(/\s+/g, ' ')
                .trim();
        }

        function waSyncHeaderMeta(index) {
            const t = SYNTH_TRACKS[index];
            if (!t) return;
            const numEl = document.getElementById('waTrackNum');
            const bpmEl = document.getElementById('waTrackBpm');
            const catEl = document.getElementById('waTrackCat');
            const srcEl = document.getElementById('waSourceLabel');
            if (numEl) numEl.textContent = '#' + String(index + 1).padStart(2, '0');
            if (bpmEl) bpmEl.textContent = t.isMp3 ? 'MP3' : (t.bpm + ' BPM');
            if (catEl) catEl.textContent = t.cat;
            const isComm = waIsCommercialTrack(t);
            if (srcEl) srcEl.textContent = t.sourceLabel || (t.isBundledMp3 ? 'REAL MP3 · MIXKIT' : (t.isMp3 ? 'LOCAL AUDIO FILE' : (isComm ? 'SYNTH · OFFICIAL STREAM BELOW' : 'ORIGINAL WEB AUDIO SYNTH')));
            const linksRow = document.getElementById('waOfficialLinks');
            if (linksRow) {
                if (isComm) {
                    const q = encodeURIComponent(waOfficialSearchQuery(t.title));
                    const sp = document.getElementById('waSpotifyLink');
                    const yt = document.getElementById('waYtMusicLink');
                    if (sp) sp.href = 'https://open.spotify.com/search/' + q;
                    if (yt) yt.href = 'https://music.youtube.com/search?q=' + q;
                    linksRow.classList.remove('hidden');
                } else {
                    linksRow.classList.add('hidden');
                }
            }
        }

        function waCycleVisMode() {
            waVisModeIdx = (waVisModeIdx + 1) % WA_VIS_MODES.length;
            const btn = document.getElementById('waVisModeBtn');
            if (btn) btn.textContent = WA_VIS_MODES[waVisModeIdx];
            playSfx('click');
        }

        function waDrawCanvasFrame() {
            const cv = document.getElementById('waVisCanvas');
            if (!cv) return;
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            const rect = cv.getBoundingClientRect();
            const rw = rect.width > 0 ? rect.width : (cv.clientWidth || 420);
            const rh = rect.height > 0 ? rect.height : (cv.clientHeight || 64);
            const tw = Math.max(240, Math.round(rw * dpr));
            const th = Math.max(48, Math.round(rh * dpr));
            if (cv.width !== tw || cv.height !== th) { cv.width = tw; cv.height = th; }
            const ctx = cv.getContext('2d');
            const W = cv.width, H = cv.height;
            ctx.clearRect(0, 0, W, H);

            const now = Date.now();
            const playing = !!isMusicPlaying;
            const track = SYNTH_TRACKS[currentTrackIndex];
            const bpm = (track && !track.isMp3 && track.bpm) ? track.bpm : 128;
            const beatPhase = (now / 1000) * (bpm / 60);
            const noteNorm = Math.min(1, Math.max(0, Math.log2((lastNoteFreq || 220) / 110) / 3.2));
            const N = waLevels.length;

            let sumL = 0, sumR = 0;
            for (let i = 0; i < N; i++) {
                const pos = i / (N - 1);
                let target;
                if (playing) {
                    const wave = Math.abs(Math.sin(beatPhase * Math.PI + i * 0.48)) * 0.42;
                    const peakBias = Math.max(0, 1 - Math.abs(pos - noteNorm) / 0.34) * 0.56;
                    const bass = (i < 5 && track && track.techno) ? Math.pow(Math.abs(Math.sin(beatPhase * Math.PI)), 2) * 0.38 : 0;
                    target = Math.min(0.98, 0.14 + wave + peakBias + bass + Math.random() * 0.10);
                } else {
                    target = 0.06 + Math.sin(now * 0.0022 + i * 0.42) * 0.035 + 0.035;
                }
                waLevels[i] += (target - waLevels[i]) * (playing ? 0.34 : 0.12);
                if (waLevels[i] > waPeaks[i]) waPeaks[i] = waLevels[i];
                else waPeaks[i] = Math.max(waLevels[i], waPeaks[i] - (playing ? 0.011 : 0.02));
                if (i < N / 2) sumL += waLevels[i]; else sumR += waLevels[i];
            }

            // Update stereo VU bars
            const vuL = document.getElementById('waVuL');
            const vuR = document.getElementById('waVuR');
            if (vuL) vuL.style.width = Math.round((sumL / (N / 2)) * 100) + '%';
            if (vuR) vuR.style.width = Math.round((sumR / (N / 2)) * 100) + '%';

            // Update timer + progress bar
            const timeLbl = document.getElementById('waTimeLabel');
            const progFill = document.getElementById('waProgressFill');
            if (playing && track && track.isMp3 && mp3Audio) {
                const dur = isFinite(mp3Audio.duration) && mp3Audio.duration > 0 ? mp3Audio.duration : 0;
                const pct = dur ? Math.min(100, (mp3Audio.currentTime / dur) * 100) : 0;
                if (progFill) progFill.style.width = pct + '%';
                if (timeLbl) timeLbl.textContent = fmtTimeSec(mp3Audio.currentTime) + ' / ' + fmtTimeSec(dur);
            } else if (playing) {
                const elapsed = Math.max(0, (now - waSynthStartMs) / 1000);
                if (timeLbl) timeLbl.textContent = fmtTimeSec(elapsed) + ' / LOOP';
                if (progFill) progFill.style.width = ((elapsed * 12) % 100) + '%';
            } else {
                if (timeLbl) timeLbl.textContent = '00:00 / ' + (track && track.isMp3 ? 'MP3' : 'SYNTH');
                if (progFill) progFill.style.width = '0%';
            }

            const mode = WA_VIS_MODES[waVisModeIdx];
            if (mode === 'SPECTRUM') {
                const baseLine = H * 0.78;
                const gap = Math.max(2, Math.round(W * 0.006));
                const bw = (W - gap * (N + 1)) / N;
                // Faint baseline grid
                ctx.fillStyle = 'rgba(0, 229, 255, 0.14)';
                ctx.fillRect(0, baseLine, W, 1);

                for (let i = 0; i < N; i++) {
                    const x = gap + i * (bw + gap);
                    const barH = Math.max(2, waLevels[i] * (baseLine - H * 0.10));
                    const grad = ctx.createLinearGradient(0, baseLine - barH, 0, baseLine);
                    grad.addColorStop(0.0, '#ff2da6');
                    grad.addColorStop(0.32, '#facc15');
                    grad.addColorStop(0.62, '#39ff14');
                    grad.addColorStop(1.0, '#00e5ff');
                    ctx.fillStyle = grad;
                    // Segmented LED look
                    const segH = Math.max(3, Math.round(H * 0.055));
                    const segGap = Math.max(1.5, Math.round(H * 0.018));
                    for (let y = baseLine - segH; y >= baseLine - barH; y -= (segH + segGap)) {
                        ctx.fillRect(x, y, bw, segH);
                    }
                    // Floating white peak-hold cap
                    const py = baseLine - Math.max(3, waPeaks[i] * (baseLine - H * 0.10)) - 3;
                    ctx.fillStyle = 'rgba(248, 250, 252, 0.92)';
                    ctx.fillRect(x, py, bw, Math.max(2, segH * 0.5));
                    // Mirror reflection floor
                    ctx.fillStyle = 'rgba(0, 229, 255, 0.16)';
                    ctx.fillRect(x, baseLine + 2, bw, Math.min(H - baseLine - 2, barH * 0.28));
                }
            } else if (mode === 'SCOPE') {
                const mid = H * 0.52;
                ctx.strokeStyle = 'rgba(0, 229, 255, 0.16)';
                ctx.lineWidth = 1;
                ctx.beginPath(); ctx.moveTo(0, mid); ctx.lineTo(W, mid); ctx.stroke();

                const traceGrad = ctx.createLinearGradient(0, 0, W, 0);
                traceGrad.addColorStop(0, '#00e5ff');
                traceGrad.addColorStop(0.5, '#39ff14');
                traceGrad.addColorStop(1, '#ff2da6');
                ctx.strokeStyle = traceGrad;
                ctx.lineWidth = Math.max(2, dpr * 1.8);
                ctx.shadowColor = '#00e5ff';
                ctx.shadowBlur = playing ? 10 : 4;
                ctx.beginPath();
                const steps = 64;
                for (let s = 0; s <= steps; s++) {
                    const u = s / steps;
                    const x = u * W;
                    const amp = playing ? (0.18 + noteNorm * 0.26) : 0.05;
                    const y = mid + Math.sin(u * Math.PI * (playing ? 7 : 3) + now * (playing ? 0.015 : 0.003))
                        * H * amp * Math.sin(u * Math.PI);
                    if (s === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
                }
                ctx.stroke();
                ctx.shadowBlur = 0;
            } else {
                const cx = W / 2, cy = H / 2;
                const baseR = Math.min(W, H) * 0.22;
                const spokes = 32;
                for (let i = 0; i < spokes; i++) {
                    const ang = (i / spokes) * Math.PI * 2 + now * (playing ? 0.0014 : 0.0003);
                    const lv = waLevels[i % N];
                    const r2 = baseR + lv * Math.min(W, H) * 0.28;
                    ctx.strokeStyle = (i % 2 === 0) ? '#00e5ff' : '#ff2da6';
                    ctx.lineWidth = Math.max(2, dpr * 1.4);
                    ctx.beginPath();
                    ctx.moveTo(cx + Math.cos(ang) * baseR, cy + Math.sin(ang) * baseR);
                    ctx.lineTo(cx + Math.cos(ang) * r2, cy + Math.sin(ang) * r2);
                    ctx.stroke();
                }
                ctx.strokeStyle = playing ? '#39ff14' : 'rgba(125,211,252,0.4)';
                ctx.lineWidth = Math.max(1.5, dpr);
                ctx.beginPath();
                ctx.arc(cx, cy, baseR * 0.85, 0, Math.PI * 2);
                ctx.stroke();
            }

            if (playing) {
                waRafId = requestAnimationFrame(waDrawCanvasFrame);
            } else {
                waRafId = null;
            }
        }

        function waStartVisLoop() {
            if (!waRafId) waRafId = requestAnimationFrame(waDrawCanvasFrame);
        }

        function waBindDeckControls() {
            if (waDeckBound) return;
            waDeckBound = true;
            const cv = document.getElementById('waVisCanvas');
            if (cv) cv.addEventListener('click', waCycleVisMode);
            const mb = document.getElementById('waVisModeBtn');
            if (mb) mb.addEventListener('click', waCycleVisMode);

            const clr = document.getElementById('waSearchClear');
            const inp = document.getElementById('trackSearch');
            if (clr && inp) {
                clr.addEventListener('click', function () {
                    inp.value = '';
                    filterTracks('');
                    inp.focus();
                });
            }

            const muteBtn = document.getElementById('waMuteBtn');
            if (muteBtn) {
                muteBtn.addEventListener('click', function () {
                    const volEl = document.getElementById('musicVolume');
                    if (musicVolume > 0.001) {
                        waPrevVol = musicVolume;
                        setMusicVolume(0);
                        if (volEl) volEl.value = '0';
                    } else {
                        const restore = waPrevVol > 0.05 ? waPrevVol : 0.5;
                        setMusicVolume(restore);
                        if (volEl) volEl.value = String(restore);
                    }
                    playSfx('click');
                });
            }

            const progBar = document.getElementById('waProgressBar');
            if (progBar) {
                progBar.addEventListener('click', function (ev) {
                    const track = SYNTH_TRACKS[currentTrackIndex];
                    if (!track || !track.isMp3 || !mp3Audio || !isFinite(mp3Audio.duration) || mp3Audio.duration <= 0) return;
                    const r = progBar.getBoundingClientRect();
                    const pct = Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width));
                    mp3Audio.currentTime = pct * mp3Audio.duration;
                });
            }

            const dz = document.getElementById('waDropZone');
            const win = document.getElementById('win-boombox');
            [dz, win].forEach(function (el) {
                if (!el) return;
                el.addEventListener('dragover', function (e) {
                    e.preventDefault();
                    if (dz) dz.classList.add('is-dragover');
                });
                el.addEventListener('dragleave', function () {
                    if (dz) dz.classList.remove('is-dragover');
                });
                el.addEventListener('drop', function (e) {
                    e.preventDefault();
                    if (dz) dz.classList.remove('is-dragover');
                    if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) {
                        loadMp3Files(e.dataTransfer.files);
                    }
                });
            });
        }

        function createVisualizerBars() {
            waBindDeckControls();
            waSyncHeaderMeta(currentTrackIndex);
            waDrawCanvasFrame();
        }

        /* Which tracks the search box and category filter leave visible. */
        function visibleTrackIndexes() {
            const q = musicQuery.trim().toLowerCase();
            const out = [];
            SYNTH_TRACKS.forEach(function (t, i) {
                if (musicCategory !== 'ALL' && t.cat !== musicCategory) { return; }
                if (q && t.title.toLowerCase().indexOf(q) === -1 && t.cat.toLowerCase().indexOf(q) === -1) { return; }
                out.push(i);
            });
            return out;
        }

        function filterTracks(value) {
            musicQuery = String(value || '');
            const clr = document.getElementById('waSearchClear');
            if (clr) clr.classList.toggle('hidden', !musicQuery.length);
            renderTrackList();
        }

        function setMusicCategory(cat) {
            musicCategory = MUSIC_CATEGORIES.indexOf(cat) === -1 ? 'ALL' : cat;
            playSfx('click');
            renderTrackList();
        }

        /* Builds the pro-grade structured playlist rows. */
        function renderTrackList() {
            const host = document.getElementById('trackList');
            if (!host) { return; }
            const shown = visibleTrackIndexes();
            host.textContent = '';

            const count = document.getElementById('trackCount');
            if (count) {
                count.textContent = shown.length + ' / ' + SYNTH_TRACKS.length;
            }

            if (!shown.length) {
                const empty = document.createElement('div');
                empty.className = 'text-xs text-gray-400 px-2 py-4 text-center';
                empty.textContent = 'No tracks match that search.';
                host.appendChild(empty);
                return;
            }

            const frag = document.createDocumentFragment();
            shown.forEach(function (i) {
                const t = SYNTH_TRACKS[i];
                const btn = document.createElement('button');
                btn.type = 'button';
                const active = i === currentTrackIndex;
                btn.className = 'wa-row' + (active ? ' is-active' : '');

                const idxEl = document.createElement('span');
                idxEl.className = 'wa-row-idx';
                if (active && isMusicPlaying) {
                    const eq = document.createElement('span');
                    eq.className = 'wa-row-eq';
                    eq.innerHTML = '<i></i><i></i><i></i>';
                    idxEl.appendChild(eq);
                } else {
                    idxEl.textContent = String(i + 1).padStart(2, '0');
                }

                const titleEl = document.createElement('span');
                titleEl.className = 'wa-row-title';
                titleEl.textContent = t.title;

                const catEl = document.createElement('span');
                catEl.className = 'wa-row-cat';
                catEl.textContent = t.cat;

                const bpmEl = document.createElement('span');
                bpmEl.className = 'wa-row-bpm';
                if (t.isMp3) {
                    bpmEl.textContent = 'MP3';
                } else if (waIsCommercialTrack(t)) {
                    bpmEl.textContent = String(t.bpm) + ' ';
                    const extDot = document.createElement('span');
                    extDot.className = 'wa-row-ext-dot';
                    extDot.title = 'Official Spotify / YT Music link in deck';
                    extDot.textContent = '↗';
                    bpmEl.appendChild(extDot);
                } else {
                    bpmEl.textContent = String(t.bpm);
                }

                btn.appendChild(idxEl);
                btn.appendChild(titleEl);
                btn.appendChild(catEl);
                btn.appendChild(bpmEl);
                btn.addEventListener('click', function () { selectTrack(i); });
                frag.appendChild(btn);
            });
            host.appendChild(frag);

            document.querySelectorAll('[data-music-cat]').forEach(function (b) {
                const on = b.getAttribute('data-music-cat') === musicCategory;
                b.classList.toggle('is-active', on);
            });
        }

        function selectTrack(index) {
            if (index < 0 || index >= SYNTH_TRACKS.length) { return; }
            playSfx('click');
            const prevIdx = currentTrackIndex;
            currentTrackIndex = index;
            noteStep = 0;
            if (mp3Audio && prevIdx !== index) {
                try { mp3Audio.pause(); mp3Audio.currentTime = 0; mp3Audio.dataset.trackUrl = ''; } catch (_) {}
            }
            const display = document.getElementById('trackTitleDisplay');
            if (display) { display.textContent = trackLabel(index); }
            waSyncHeaderMeta(index);
            renderTrackList();
            saveCribProgress();
            if (isMusicPlaying) {
                stopMusicPlayback(true);
                toggleMusicPlayback();
            } else {
                waDrawCanvasFrame();
            }
        }

        function stepTrack(delta) {
            const shown = visibleTrackIndexes();
            if (!shown.length) { return; }
            if (musicShuffle && shown.length > 1) {
                let pick = currentTrackIndex;
                while (pick === currentTrackIndex) {
                    pick = shown[Math.floor(Math.random() * shown.length)];
                }
                selectTrack(pick);
                return;
            }
            const at = shown.indexOf(currentTrackIndex);
            const next = at === -1 ? 0 : (at + delta + shown.length) % shown.length;
            selectTrack(shown[next]);
        }

        function nextTrack() { stepTrack(1); }
        function prevTrack() { stepTrack(-1); }

        function toggleShuffle() {
            musicShuffle = !musicShuffle;
            playSfx('click');
            const btn = document.getElementById('shuffleBtn');
            if (btn) {
                btn.classList.toggle('is-active', musicShuffle);
                btn.setAttribute('aria-pressed', musicShuffle ? 'true' : 'false');
            }
            saveCribProgress();
            cribFeedback('Shuffle ' + (musicShuffle ? 'on' : 'off'));
        }

        // Real local MP3 audio element + helper
        let mp3Audio = null;
        let mp3VisTimer = null;
        const mp3ObjectUrls = [];
        const MAX_MP3_FILE_BYTES = 50 * 1024 * 1024;
        const MAX_CUSTOM_MP3_TRACKS = 200;
        window.addEventListener('pagehide', function () {
            while (mp3ObjectUrls.length) {
                try { URL.revokeObjectURL(mp3ObjectUrls.pop()); } catch (_) {}
            }
        });
        function fmtTimeSec(s) {
            if (!isFinite(s) || s < 0) return '00:00';
            const m = Math.floor(s / 60), sec = Math.floor(s % 60);
            return String(m).padStart(2, '0') + ':' + String(sec).padStart(2, '0');
        }
        function loadMp3Files(fileList) {
            if (!fileList || !fileList.length) return;
            const remaining = Math.max(0, MAX_CUSTOM_MP3_TRACKS - mp3ObjectUrls.length);
            if (!remaining) {
                cribFeedback('⚠️ Boombox custom track limit (' + MAX_CUSTOM_MP3_TRACKS + ') reached for this session.');
                return;
            }
            const audioExt = /\.(mp3|wav|ogg|m4a|flac|aac)$/i;
            const validFiles = Array.from(fileList).filter(function (file) {
                if (!file || (typeof file.size === 'number' && file.size > MAX_MP3_FILE_BYTES)) return false;
                const mime = String(file.type || '').toLowerCase();
                return mime.indexOf('audio/') === 0 || audioExt.test(String(file.name || ''));
            }).slice(0, remaining);
            if (!validFiles.length) {
                cribFeedback('⚠️ Please choose valid audio files under 50 MB (.mp3, .wav, .ogg, .m4a).');
                return;
            }
            let firstNewIdx = -1;
            validFiles.forEach(function (file) {
                const url = URL.createObjectURL(file);
                mp3ObjectUrls.push(url);
                const cleanTitle = String(file.name || 'Track').replace(/\.[^.]+$/, '').slice(0, 80);
                const idx = SYNTH_TRACKS.push({
                    title: '🎵 ' + cleanTitle,
                    cat: 'MY MP3s',
                    bpm: 'MP3',
                    isMp3: true,
                    url: url
                }) - 1;
                if (firstNewIdx === -1) firstNewIdx = idx;
            });
            if (firstNewIdx >= 0) {
                musicCategory = 'MY MP3s';
                renderTrackList();
                selectTrack(firstNewIdx);
                if (!isMusicPlaying) toggleMusicPlayback();
                cribFeedback('📂 Loaded ' + validFiles.length + ' audio track(s) into Cyber Boombox!');
            }
        }
        window.loadMp3Files = loadMp3Files;

        function setMusicVolume(value) {
            musicVolume = Math.max(0, Math.min(1, Number(value) || 0));
            if (masterGain && audioCtx) {
                masterGain.gain.setTargetAtTime(musicVolume * 0.12, audioCtx.currentTime, 0.02);
            }
            if (mp3Audio) { mp3Audio.volume = musicVolume; }
            const pct = Math.round(musicVolume * 100);
            const label = document.getElementById('volumeLabel');
            if (label) { label.textContent = pct + '%'; }
            const volEl = document.getElementById('musicVolume');
            if (volEl) { volEl.style.setProperty('--wa-vol-pct', pct + '%'); }
            const muteBtn = document.getElementById('waMuteBtn');
            if (muteBtn) { muteBtn.textContent = pct === 0 ? '🔇' : (pct < 45 ? '🔉' : '🔊'); }
            saveCribProgress();
        }

        function setBoomboxBadge(text, playing) {
            const badge = document.getElementById('trackStateBadge');
            if (badge) {
                badge.textContent = text;
                badge.className = 'wa-status ' + (playing ? 'wa-status-playing' : 'wa-status-stopped');
            }
            const win = document.getElementById('win-boombox');
            if (win) win.classList.toggle('is-playing', !!playing);
        }

        function toggleMusicPlayback() {
            waBindDeckControls();
            ensureAudio();
            if (!audioCtx) { return; }
            if (audioCtx.state === 'suspended') { audioCtx.resume(); }

            if (isMusicPlaying) {
                stopMusicPlayback();
                return;
            }
            isMusicPlaying = true;
            waSynthStartMs = Date.now();
            waSyncHeaderMeta(currentTrackIndex);

            const playBtn = document.getElementById('playPauseBtn');
            if (playBtn) { playBtn.textContent = '\u23f8 PAUSE'; }
            setBoomboxBadge('PLAYING', true);
            renderTrackList();

            document.getElementById('svgSpeakerLeft')?.classList.add('speaker-active');
            document.getElementById('svgSpeakerRight')?.classList.add('speaker-active');
            document.getElementById('boomboxNotes')?.classList.remove('hidden');

            const track = SYNTH_TRACKS[currentTrackIndex];
            const timeRow = document.getElementById('mp3TimeRow');
            const timeLbl = document.getElementById('mp3TimeLabel');
            waStartVisLoop();

            if (track && track.isMp3 && track.url) {
                if (!mp3Audio) {
                    mp3Audio = new Audio();
                    mp3Audio.preload = 'metadata';
                    mp3Audio.addEventListener('ended', function () { nextTrack(); });
                    mp3Audio.addEventListener('error', function () {
                        if (!isMusicPlaying) return;
                        cribFeedback('⚠️ Could not load MP3 track — check network connection.');
                        stopMusicPlayback();
                    });
                }
                if (mp3Audio.dataset.trackUrl !== track.url) {
                    mp3Audio.src = track.url;
                    mp3Audio.dataset.trackUrl = track.url;
                    try { mp3Audio.currentTime = 0; } catch (_) {}
                }
                mp3Audio.volume = musicVolume;
                mp3Audio.play().catch(function () {
                    cribFeedback('⚠️ Could not play MP3 stream — check audio permissions or network.');
                });
                if (timeRow) timeRow.classList.remove('hidden');
                const tickMp3 = function () {
                    if (!isMusicPlaying || !mp3Audio) return;
                    if (timeLbl) {
                        timeLbl.textContent = fmtTimeSec(mp3Audio.currentTime) + ' / ' + fmtTimeSec(mp3Audio.duration);
                    }
                    lastNoteFreq = 220 + Math.abs(Math.sin(Date.now() * 0.007)) * 420;
                    paintVisualizer();
                    mp3VisTimer = setTimeout(tickMp3, 85);
                };
                tickMp3();
                return;
            }
            if (timeRow) timeRow.classList.add('hidden');

            const step = 60 / track.bpm / 2;
            nextNoteTime = audioCtx.currentTime + 0.06;

            const pump = function () {
                if (!isMusicPlaying || !audioCtx) { return; }
                while (nextNoteTime < audioCtx.currentTime + 0.25) {
                    const idx = noteStep;
                    const freq = track.notes[idx % track.notes.length];
                    noteStep++;
                    if (freq > 0) {
                        scheduleNote(freq, nextNoteTime, step * 0.9, track.wave);
                        lastNoteFreq = freq;
                    }
                    if (track.techno) {
                        if (idx % 2 === 0) {
                            const ko = audioCtx.createOscillator(), kg = audioCtx.createGain();
                            ko.frequency.setValueAtTime(145, nextNoteTime);
                            ko.frequency.exponentialRampToValueAtTime(42, nextNoteTime + 0.11);
                            kg.gain.setValueAtTime(0.45, nextNoteTime);
                            kg.gain.exponentialRampToValueAtTime(0.001, nextNoteTime + 0.12);
                            ko.connect(kg); kg.connect(masterGain || audioCtx.destination);
                            ko.start(nextNoteTime); ko.stop(nextNoteTime + 0.13);
                        } else if (freq > 0) {
                            const bo = audioCtx.createOscillator(), bg = audioCtx.createGain();
                            bo.type = 'sawtooth';
                            bo.frequency.setValueAtTime(Math.max(65, freq / 4), nextNoteTime);
                            bg.gain.setValueAtTime(0.22, nextNoteTime);
                            bg.gain.exponentialRampToValueAtTime(0.001, nextNoteTime + step * 0.85);
                            bo.connect(bg); bg.connect(masterGain || audioCtx.destination);
                            bo.start(nextNoteTime); bo.stop(nextNoteTime + step * 0.9);
                        }
                    }
                    nextNoteTime += step;
                }
                paintVisualizer();
                musicTimer = setTimeout(pump, 60);
            };
            pump();
        }

        function scheduleNote(freq, when, dur, wave) {
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.type = wave || 'square';
            osc.frequency.setValueAtTime(freq, when);
            gain.gain.setValueAtTime(0.0001, when);
            gain.gain.exponentialRampToValueAtTime(0.35, when + 0.012);
            gain.gain.exponentialRampToValueAtTime(0.0001, when + Math.max(0.08, dur));
            osc.connect(gain);
            gain.connect(masterGain || audioCtx.destination);
            osc.start(when);
            osc.stop(when + Math.max(0.1, dur) + 0.02);
        }

        function paintVisualizer() {
            waStartVisLoop();
            if (window.crib3d && window.crib3d.objects) {
                const box = window.crib3d.objects.get('boombox');
                const mesh = box && box.object ? box.object : box;
                if (mesh && mesh.scale) {
                    const pulse = 1 + Math.sin(Date.now() / 90) * 0.012;
                    mesh.scale.y = pulse;
                }
            }
        }

        function stopMusicPlayback(keepBadge) {
            isMusicPlaying = false;
            if (musicTimer) { clearTimeout(musicTimer); musicTimer = null; }
            if (mp3VisTimer) { clearTimeout(mp3VisTimer); mp3VisTimer = null; }
            if (waRafId) { cancelAnimationFrame(waRafId); waRafId = null; }
            if (mp3Audio) { try { mp3Audio.pause(); } catch (e) {} }
            const playBtn = document.getElementById('playPauseBtn');
            if (playBtn) { playBtn.textContent = '\u25b6 PLAY'; }
            if (!keepBadge) { setBoomboxBadge('STOPPED', false); }
            document.getElementById('svgSpeakerLeft')?.classList.remove('speaker-active');
            document.getElementById('svgSpeakerRight')?.classList.remove('speaker-active');
            document.getElementById('boomboxNotes')?.classList.add('hidden');
            renderTrackList();
            waDrawCanvasFrame();
            const box = window.crib3d && window.crib3d.objects && window.crib3d.objects.get('boombox');
            const mesh = box && box.object ? box.object : box;
            if (mesh && mesh.scale) { mesh.scale.y = 1; }
        }

        /* Full stop: also rewinds to the start of the track. */
        function haltMusicPlayback() {
            noteStep = 0;
            if (mp3Audio) {
                try { mp3Audio.currentTime = 0; } catch (_) {}
            }
            const progFill = document.getElementById('waProgressFill');
            if (progFill) progFill.style.width = '0%';
            stopMusicPlayback();
            playSfx('click');
        }

        // -----------------------------------------------------------------
        // 3. TOOLTIP, WINDOW MANAGER & DRAGGABLE DESKTOP LOGIC
        // -----------------------------------------------------------------
        function showTooltip(e, text) {
            const tooltip = document.getElementById('hotspotTooltip');
            if (!tooltip) return;
            tooltip.textContent = text;
            tooltip.classList.remove('hidden');
            moveTooltip(e);
        }

        let cachedTooltipEl = null;
        function moveTooltip(e) {
            if (!cachedTooltipEl) cachedTooltipEl = document.getElementById('hotspotTooltip');
            if (!cachedTooltipEl || cachedTooltipEl.classList.contains('hidden')) return;
            const x = Math.min(window.innerWidth - 280, e.clientX + 14);
            const y = Math.max(50, e.clientY - 36);
            cachedTooltipEl.style.left = '0px';
            cachedTooltipEl.style.top = '0px';
            cachedTooltipEl.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
        }

        function hideTooltip() {
            if (!cachedTooltipEl) cachedTooltipEl = document.getElementById('hotspotTooltip');
            if (cachedTooltipEl) cachedTooltipEl.classList.add('hidden');
        }

        document.addEventListener('mousemove', moveTooltip, { passive: true });

        function bringToFront(winId) {
            const win = document.getElementById(winId);
            if (!win) return;
            state.topZ++;
            win.style.zIndex = state.topZ;
        }

        function toggleMobileDrawer(force) {
            const drawer = document.getElementById('mobileAppDrawer');
            const back = document.getElementById('mobileDrawerBackdrop');
            if (!drawer || !back) return;
            const open = typeof force === 'boolean' ? force : drawer.classList.contains('hidden');
            drawer.classList.toggle('hidden', !open);
            back.classList.toggle('hidden', !open);
        }
        window.toggleMobileDrawer = toggleMobileDrawer;
        function isMobileTouchMode() {
            return window.innerWidth <= 768 ||
                document.documentElement.classList.contains('cc-android-app') ||
                (window.matchMedia && window.matchMedia('(max-width: 960px) and (max-height: 540px)').matches);
        }
        // On mobile phones (portrait & landscape), start with the habitat popup closed so the 3D room is wide open!
        if (isMobileTouchMode()) {
            const habInit = document.getElementById('win-habitat');
            if (habInit) habInit.classList.add('hidden');
        }

        function openWindow(winId) {
            if (winId === 'win-arcade') {
                toggleMobileDrawer(false);
                if (typeof window.openCyberArcadeGame === 'function') {
                    window.openCyberArcadeGame('classic');
                } else if (typeof window.openCyberArcade === 'function') {
                    window.openCyberArcade();
                }
                return;
            }
            playSfx('click');
            toggleMobileDrawer(false);
            const win = document.getElementById(winId);
            if (!win) return;
            // On mobile phones, keep one active modal cleanly in view at a time (desktop unchanged!)
            if (isMobileTouchMode()) {
                document.querySelectorAll('.y2k-window:not(.hidden)').forEach(w => {
                    if (w.id !== winId) w.classList.add('hidden');
                });
            }
            win.classList.remove('hidden');
            bringToFront(winId);
            clampWindowIntoView(win);
            if (winId === 'win-blog') {
                win.classList.remove('blog-window-minimized');
                syncBlogWindowControls(win);
            }
            if (winId === 'win-adopt') renderAdoptPodList();
            if (winId === 'win-merch') { ensureMerchController(); renderMerchUI(); }
            if (winId === 'win-boombox') {
                waBindDeckControls();
                waSyncHeaderMeta(currentTrackIndex);
                waDrawCanvasFrame();
                requestAnimationFrame(waDrawCanvasFrame);
                if (isMusicPlaying) waStartVisLoop();
            }
            if (winId === 'win-blog') renderBlogPosts();
            if (winId === 'win-cert') updateCustomCertPreview();
            if (winId === 'win-decor') syncDecorStudioUI();
        }

        async function closeWindow(winId) {
            playSfx('click');
            const win = document.getElementById(winId);
            if (win) {
                if (winId === 'win-blog' && (blogFullscreenElement() === win || win.classList.contains('blog-window-fullscreen-fallback'))) {
                    try {
                        await leaveBlogFullscreen(win);
                    } catch (error) {
                        console.warn('[blog] Could not close while full-screen mode is active.', error);
                        if (window.showToast) window.showToast('Press Escape to exit full-screen mode before closing.');
                        return;
                    }
                }
                if (winId === 'win-blog') closeRoomArticle();
                win.classList.add('hidden');
                if (winId === 'win-blog') {
                    win.classList.remove('blog-window-minimized', 'blog-window-maximized', 'blog-window-fullscreen-fallback');
                    syncBlogWindowControls(win);
                }
            }
        }

        function syncBlogWindowControls(win) {
            const target = win || document.getElementById('win-blog');
            if (!target) return;
            const minimize = target.querySelector('[data-blog-window-minimize]');
            const maximize = target.querySelector('[data-blog-window-maximize]');
            const fullscreen = target.querySelector('[data-blog-window-fullscreen]');
            const isMinimized = target.classList.contains('blog-window-minimized');
            const isMaximized = target.classList.contains('blog-window-maximized');
            const isFullscreen = document.fullscreenElement === target
                || document.webkitFullscreenElement === target
                || target.classList.contains('blog-window-fullscreen-fallback');
            if (minimize) {
                minimize.setAttribute('aria-expanded', String(!isMinimized));
                minimize.setAttribute('aria-label', isMinimized ? 'Restore blog window' : 'Minimize blog window');
                minimize.title = isMinimized ? 'Restore' : 'Minimize';
                minimize.textContent = isMinimized ? '□' : '_';
            }
            if (maximize) {
                maximize.setAttribute('aria-pressed', String(isMaximized));
                maximize.setAttribute('aria-label', isMaximized ? 'Restore blog window size' : 'Maximize blog window');
                maximize.title = isMaximized ? 'Restore size' : 'Maximize';
                maximize.textContent = isMaximized ? '❐' : '□';
            }
            if (fullscreen) {
                fullscreen.setAttribute('aria-pressed', String(isFullscreen));
                fullscreen.setAttribute('aria-label', isFullscreen ? 'Exit blog full-screen mode' : 'Enter blog full-screen mode');
                fullscreen.title = isFullscreen ? 'Exit full screen' : 'Full screen';
            }
        }

        function blogFullscreenElement() {
            return document.fullscreenElement || document.webkitFullscreenElement || null;
        }

        async function leaveBlogFullscreen(win) {
            if (blogFullscreenElement() === win) {
                const exitFullscreen = document.exitFullscreen || document.webkitExitFullscreen;
                if (!exitFullscreen) throw new Error('The browser cannot exit full-screen mode.');
                await exitFullscreen.call(document);
            }
            win.classList.remove('blog-window-fullscreen-fallback');
        }

        async function toggleBlogWindowFullscreen() {
            const win = document.getElementById('win-blog');
            if (!win) return;
            const nativeFullscreen = blogFullscreenElement() === win;
            const fallbackFullscreen = win.classList.contains('blog-window-fullscreen-fallback');
            if (nativeFullscreen || fallbackFullscreen) {
                try {
                    await leaveBlogFullscreen(win);
                } catch (error) {
                    console.warn('[blog] Could not exit browser full-screen mode.', error);
                    if (window.showToast) window.showToast('Press Escape to exit full-screen mode.');
                }
            } else {
                win.classList.remove('blog-window-minimized');
                const requestFullscreen = win.requestFullscreen || win.webkitRequestFullscreen;
                if (requestFullscreen) {
                    try {
                        await requestFullscreen.call(win);
                    } catch (error) {
                        console.warn('[blog] Browser full-screen was unavailable; using the full-screen window instead.', error);
                        win.classList.add('blog-window-fullscreen-fallback');
                        if (window.showToast) window.showToast('Using full-screen window mode.');
                    }
                } else {
                    win.classList.add('blog-window-fullscreen-fallback');
                }
            }
            bringToFront('win-blog');
            syncBlogWindowControls(win);
        }
        window.toggleBlogWindowFullscreen = toggleBlogWindowFullscreen;

        async function toggleBlogWindowMinimized() {
            const win = document.getElementById('win-blog');
            if (!win) return;
            const minimizing = !win.classList.contains('blog-window-minimized');
            if (minimizing && (blogFullscreenElement() === win || win.classList.contains('blog-window-fullscreen-fallback'))) {
                try {
                    await leaveBlogFullscreen(win);
                } catch (error) {
                    console.warn('[blog] Could not minimize while full-screen mode is active.', error);
                    if (window.showToast) window.showToast('Press Escape to exit full-screen mode before minimizing.');
                    return;
                }
            }
            win.classList.toggle('blog-window-minimized', minimizing);
            if (minimizing) win.classList.remove('blog-window-maximized');
            syncBlogWindowControls(win);
        }
        window.toggleBlogWindowMinimized = toggleBlogWindowMinimized;

        document.addEventListener('fullscreenchange', function () { syncBlogWindowControls(); });
        document.addEventListener('webkitfullscreenchange', function () { syncBlogWindowControls(); });

        function toggleBlogWindowMaximized() {
            const win = document.getElementById('win-blog');
            if (!win) return;
            win.classList.remove('blog-window-minimized');
            win.classList.toggle('blog-window-maximized');
            bringToFront('win-blog');
            syncBlogWindowControls(win);
        }
        window.toggleBlogWindowMaximized = toggleBlogWindowMaximized;

        // A window's CSS places it at a percentage of the viewport, which can
        // sit a 640px panel mostly off the side of a 390px phone. Pull any
        // window fully back into view whenever it opens or the screen resizes,
        // so nothing is ever stranded where it cannot be dragged back.
        function clampWindowIntoView(win) {
            if (!win || win.classList.contains('hidden')) { return; }

            const rect = win.getBoundingClientRect();
            const margin = 4;
            const topBar = 44;
            const maxLeft = Math.max(margin, window.innerWidth - rect.width - margin);
            const maxTop = Math.max(topBar, window.innerHeight - 80);

            let left = rect.width >= window.innerWidth - margin * 2 ? margin : rect.left;
            let top = rect.top;

            left = Math.min(Math.max(margin, left), maxLeft);
            top = Math.min(Math.max(topBar, top), maxTop);

            win.style.transform = 'none';
            win.style.left = left + 'px';
            win.style.top = top + 'px';
            win.style.right = 'auto';
            win.style.bottom = 'auto';
        }

        window.addEventListener('resize', function () {
            document.querySelectorAll('.y2k-window').forEach(clampWindowIntoView);
        });

        let dragTarget = null;
        let dragOffsetX = 0;
        let dragOffsetY = 0;

        function startDrag(e, winId) {
            if (e.target.tagName === 'BUTTON') return;
            const win = document.getElementById(winId);
            if (!win) return;
            if (winId === 'win-blog' && win.classList.contains('blog-window-maximized')) return;
            const point = e.touches ? e.touches[0] : e;
            bringToFront(winId);
            dragTarget = win;
            const rect = win.getBoundingClientRect();
            win.style.transform = 'none';
            win.style.left = rect.left + 'px';
            win.style.top = rect.top + 'px';
            win.style.right = 'auto';
            win.style.bottom = 'auto';
            dragOffsetX = point.clientX - rect.left;
            dragOffsetY = point.clientY - rect.top;
        }

        let dragRaf = 0, pendingDragX = 0, pendingDragY = 0;
        function moveDrag(clientX, clientY) {
            if (!dragTarget) return;
            pendingDragX = clientX;
            pendingDragY = clientY;
            if (dragRaf) return;
            dragRaf = requestAnimationFrame(function () {
                dragRaf = 0;
                if (!dragTarget) return;
                const newX = Math.max(4, Math.min(window.innerWidth - 120, pendingDragX - dragOffsetX));
                const newY = Math.max(44, Math.min(window.innerHeight - 80, pendingDragY - dragOffsetY));
                dragTarget.style.left = newX + 'px';
                dragTarget.style.top = newY + 'px';
            });
        }

        function endDrag() {
            dragTarget = null;
            if (dragRaf) { cancelAnimationFrame(dragRaf); dragRaf = 0; }
        }

        document.addEventListener('mousemove', (e) => { if (dragTarget) moveDrag(e.clientX, e.clientY); }, { passive: true });
        document.addEventListener('mouseup', endDrag);

        // Touch equivalents so title bars drag on phones and tablets too.
        document.addEventListener('touchmove', function (e) {
            if (!dragTarget || !e.touches.length) return;
            e.preventDefault();
            moveDrag(e.touches[0].clientX, e.touches[0].clientY);
        }, { passive: false });
        document.addEventListener('touchend', endDrag);
        document.addEventListener('touchcancel', endDrag);

        function toggleCRT() {
            playSfx('click');
            state.crtEnabled = !state.crtEnabled;
            const overlay = document.getElementById('crtOverlay');
            const btn = document.getElementById('crtBtn');
            if (overlay) overlay.style.display = state.crtEnabled ? 'block' : 'none';
            if (btn) btn.textContent = state.crtEnabled ? 'CRT: ON' : 'CRT: OFF';
            saveCribProgress();
        }

        // -----------------------------------------------------------------
        // 4. CRITTER HABITAT CARE & TELEPORTER ADOPTION POD
        // -----------------------------------------------------------------
        const TOY_UI_BY_CRITTER = {
            hamster: {
                icon: '🎡',
                label: 'WHEEL RUN',
                badge: 'WHEEL READY',
                mood: '🎡 WHEEL SPRINT!',
                toast: (name) => `${name} sprinted on the Cyber Hamster Wheel! (+15 XP)`
            },
            gettyspaghetti: {
                icon: '🧶',
                label: 'SCRATCH POST',
                badge: 'POST READY',
                mood: '🧶 SCRATCH & BAT!',
                toast: (name) => `${name} reared up & batted the Cyber Scratch Post! (+15 XP)`
            },
            spikenode: {
                icon: '🟢',
                label: 'RUBBER BALL',
                badge: 'BALL READY',
                mood: '🟢 NOSE & ROLL!',
                toast: (name) => `${name} nosed & rolled the Cyber Rubber Ball! (+15 XP)`
            },
            bramcore: {
                icon: '🥊',
                label: 'PUNCH & LOG',
                badge: 'BAG & LOG READY',
                mood: '🥊 BEAR BRAWL!',
                toast: (name) => `${name} slammed the Punching Bag & rolled the Cedar Log! (+15 XP)`
            },
            default: {
                icon: '🎾',
                label: 'TENNIS BALL',
                badge: 'TENNIS READY',
                mood: '🎾 FETCH MODE!',
                toast: (name) => `${name} bounced & chased the Cyber Tennis Ball! (+15 XP)`
            }
        };

        function syncPetToyUI(idOrSpecies) {
            const k = String(idOrSpecies || state.activeCritterId || 'iggybyte').toLowerCase();
            const key = k === 'cat' ? 'gettyspaghetti' : k === 'hedgehog' ? 'spikenode' : k === 'bear' ? 'bramcore' : k;
            const cfg = TOY_UI_BY_CRITTER[key] || TOY_UI_BY_CRITTER.default;
            const iconEl = document.getElementById('habPlayIcon');
            const lblEl = document.getElementById('habPlayLabel');
            const badgeEl = document.getElementById('habBannerToyBadge');
            const btnEl = document.getElementById('habPlayBtn');
            if (iconEl) iconEl.textContent = cfg.icon;
            if (lblEl) lblEl.textContent = cfg.label;
            if (badgeEl) badgeEl.textContent = cfg.badge;
            if (btnEl) btnEl.setAttribute('aria-label', cfg.label);
            return cfg;
        }
        window.syncPetToyUI = syncPetToyUI;

        const VOICE_UI_BY_CRITTER = {
            iggybyte: {
                iconSvg: '<svg viewBox="0 0 40 32" width="28" height="22"><polygon points="8,14 5,3 14,10" fill="#131720" stroke="#00f3ff" stroke-width="1.3"/><polygon points="22,14 25,3 16,10" fill="#131720" stroke="#00f3ff" stroke-width="1.3"/><polygon points="9,12 7,6 12,10" fill="#f48fb1"/><polygon points="21,12 23,6 18,10" fill="#f48fb1"/><ellipse cx="15" cy="18" rx="9" ry="8" fill="#131720" stroke="#00f3ff" stroke-width="1.3"/><path d="M13,10 Q15,9 17,10 L19,23 Q15,27 11,23 Z" fill="#f8fafc"/><circle cx="11.5" cy="16.5" r="2" fill="#fff"/><circle cx="11.5" cy="16.5" r="1.2" fill="#111"/><circle cx="18.5" cy="16.5" r="2" fill="#fff"/><circle cx="18.5" cy="16.5" r="1.2" fill="#111"/><ellipse cx="15" cy="20" rx="2.3" ry="1.6" fill="#0f172a"/><path d="M12.5,23 Q15,26 17.5,23 Z" fill="#fb7185"/><path d="M27,13 Q31,18 27,23" fill="none" stroke="#00f3ff" stroke-width="2" stroke-linecap="round"/><path d="M31,9 Q37,18 31,27" fill="none" stroke="#ff2ec4" stroke-width="2" stroke-linecap="round"/></svg>',
                label: 'BARK',
                bubble: 'WOOF! WOOF!',
                color: '#00f3ff',
                badge: '+30 XP',
                audioSrc: 'audio/iggy-bark.mp3?v=2410669fa2e4',
                mood: 'WOOF! WOOF!',
                toastTitle: 'BOSTON TERRIER BARK',
                toast: (name) => `${name} let out a snappy Boston Terrier bark! (+30 XP)`
            },
            kodavolt: {
                iconSvg: '<svg viewBox="0 0 40 32" width="28" height="22"><polygon points="7,15 5,2 14,10" fill="#f1f5f9" stroke="#38bdf8" stroke-width="1.3"/><polygon points="23,15 25,2 16,10" fill="#f1f5f9" stroke="#38bdf8" stroke-width="1.3"/><polygon points="9,13 7.5,6 12.5,10" fill="#cbd5e1"/><polygon points="21,13 22.5,6 17.5,10" fill="#cbd5e1"/><ellipse cx="15" cy="18" rx="9.5" ry="8.5" fill="#f8fafc" stroke="#38bdf8" stroke-width="1.3"/><path d="M8,16 Q15,12 22,16 L20,23 Q15,27 10,23 Z" fill="#e2e8f0"/><circle cx="11.5" cy="16.5" r="2.1" fill="#00f3ff" stroke="#0f172a" stroke-width="0.9"/><circle cx="18.5" cy="16.5" r="2.1" fill="#00f3ff" stroke="#0f172a" stroke-width="0.9"/><circle cx="11.5" cy="16.5" r="0.9" fill="#0f172a"/><circle cx="18.5" cy="16.5" r="0.9" fill="#0f172a"/><polygon points="15,19 12.5,21.5 17.5,21.5" fill="#0f172a"/><path d="M12,23.5 Q15,26.5 18,23.5" fill="none" stroke="#38bdf8" stroke-width="1.4"/><path d="M27,12 Q32,18 27,24" fill="none" stroke="#38bdf8" stroke-width="2.1" stroke-linecap="round"/><path d="M31.5,8 Q38,18 31.5,28" fill="none" stroke="#a5f3fc" stroke-width="2" stroke-linecap="round"/></svg>',
                label: 'BARK',
                bubble: 'WOOF! BOW-WOW!',
                color: '#38bdf8',
                badge: '+30 XP',
                audioSrc: 'audio/blizzard-bark.mp3',
                mood: 'WOOF! BOW-WOW!',
                toastTitle: 'SHEPSKY BARK',
                toast: (name) => `${name} let out a deep Arctic Shepsky bark! (+30 XP)`
            },
            gettyspaghetti: {
                iconSvg: '<svg viewBox="0 0 40 32" width="28" height="22"><polygon points="7,14 6,3 14,10" fill="#fb923c" stroke="#fde047" stroke-width="1.2"/><polygon points="23,14 24,3 16,10" fill="#fb923c" stroke="#fde047" stroke-width="1.2"/><polygon points="8.5,12 8,6 12,10" fill="#f9a8d4"/><polygon points="21.5,12 22,6 18,10" fill="#f9a8d4"/><ellipse cx="15" cy="18.5" rx="9" ry="7.8" fill="#fb923c" stroke="#fde047" stroke-width="1.2"/><path d="M12,11 L15,15 L18,11" fill="none" stroke="#9a3412" stroke-width="1.4"/><ellipse cx="11.5" cy="17.2" rx="2.1" ry="1.8" fill="#4ade80" stroke="#111" stroke-width="0.9"/><ellipse cx="18.5" cy="17.2" rx="2.1" ry="1.8" fill="#4ade80" stroke="#111" stroke-width="0.9"/><line x1="3" y1="19" x2="9" y2="20" stroke="#fef08a" stroke-width="1"/><line x1="3" y1="22" x2="9" y2="21.5" stroke="#fef08a" stroke-width="1"/><line x1="21" y1="20" x2="26" y2="19" stroke="#fef08a" stroke-width="1"/><polygon points="15,20 13.4,21.6 16.6,21.6" fill="#f43f5e"/><path d="M12.5,23.2 Q15,25.6 17.5,23.2" fill="none" stroke="#7c2d12" stroke-width="1.3"/><path d="M27,14 Q31,18 27,22" fill="none" stroke="#fb923c" stroke-width="2" stroke-linecap="round"/><path d="M31.5,10 Q36.5,18 31.5,26" fill="none" stroke="#f472b6" stroke-width="1.9" stroke-linecap="round"/></svg>',
                label: 'MEOW',
                bubble: 'MEOW!',
                color: '#fb923c',
                badge: '+30 XP',
                audioSrc: 'audio/getty-meow.mp3',
                mood: 'MEOW!',
                toastTitle: 'CAT MEOW',
                toast: (name) => `${name} let out a sweet, real meow! (+30 XP)`
            },
            bramcore: {
                iconSvg: '<svg viewBox="0 0 40 32" width="28" height="22"><circle cx="8" cy="10" r="4.2" fill="#78350f" stroke="#f59e0b" stroke-width="1.2"/><circle cx="22" cy="10" r="4.2" fill="#78350f" stroke="#f59e0b" stroke-width="1.2"/><circle cx="8" cy="10" r="2" fill="#b45309"/><circle cx="22" cy="10" r="2" fill="#b45309"/><ellipse cx="15" cy="18.5" rx="9.5" ry="8.2" fill="#78350f" stroke="#f59e0b" stroke-width="1.3"/><ellipse cx="15" cy="22" rx="4.8" ry="3.6" fill="#d97706"/><circle cx="11.3" cy="16" r="1.6" fill="#111"/><circle cx="18.7" cy="16" r="1.6" fill="#111"/><ellipse cx="15" cy="20.4" rx="2" ry="1.3" fill="#1c1917"/><path d="M12.2,23 Q15,25.5 17.8,23 Z" fill="#450a0a"/><path d="M27,12 Q32,18 27,24" fill="none" stroke="#f59e0b" stroke-width="2.2" stroke-linecap="round"/><path d="M31.5,8 Q38.5,18 31.5,28" fill="none" stroke="#ef4444" stroke-width="2.1" stroke-linecap="round"/></svg>',
                label: 'GROWL',
                bubble: 'GRRRR!',
                color: '#f59e0b',
                badge: '+30 XP',
                audioSrc: 'audio/bram-growl.mp3',
                mood: 'GRRRR!',
                toastTitle: 'BEAR CUB GROWL',
                toast: (name) => `${name} let out a real rumbling bear growl! (+30 XP)`
            },
            hamster: {
                iconSvg: '<svg viewBox="0 0 40 32" width="28" height="22"><circle cx="8.5" cy="10.5" r="3.4" fill="#d97706" stroke="#a3e635" stroke-width="1.2"/><circle cx="21.5" cy="10.5" r="3.4" fill="#d97706" stroke="#a3e635" stroke-width="1.2"/><ellipse cx="15" cy="19" rx="10" ry="8" fill="#fbbf24" stroke="#a3e635" stroke-width="1.2"/><ellipse cx="9.2" cy="21" rx="3.4" ry="2.8" fill="#fda4af" opacity="0.72"/><ellipse cx="20.8" cy="21" rx="3.4" ry="2.8" fill="#fda4af" opacity="0.72"/><ellipse cx="15" cy="21.5" rx="4.2" ry="3.4" fill="#fef3c7"/><circle cx="11.5" cy="16.5" r="1.6" fill="#111"/><circle cx="18.5" cy="16.5" r="1.6" fill="#111"/><circle cx="15" cy="19.6" r="1.3" fill="#f43f5e"/><rect x="13.8" y="21.4" width="1.1" height="2" fill="#fff"/><rect x="15.1" y="21.4" width="1.1" height="2" fill="#fff"/><path d="M27.5,14 Q31,18 27.5,22" fill="none" stroke="#84cc16" stroke-width="2" stroke-linecap="round"/><path d="M31.5,11 Q36.5,18 31.5,25" fill="none" stroke="#fef08a" stroke-width="1.8" stroke-linecap="round"/></svg>',
                label: 'SQUEAK',
                bubble: 'SQUEAK!',
                color: '#84cc16',
                badge: '+30 XP',
                audioSrc: 'audio/hamster-squeak.mp3',
                mood: 'SQUEAK! SQUEAK!',
                toastTitle: 'HAMSTER SQUEAK',
                toast: (name) => `${name} let out a real high-pitched rodent squeak! (+30 XP)`
            },
            spikenode: {
                iconSvg: '<svg viewBox="0 0 40 32" width="28" height="22"><path d="M5,20 L7,10 L11,13 L13,5 L17,11 L21,6 L22,13 L26,12 L24,20 Z" fill="#4c1d95" stroke="#c084fc" stroke-width="1.1" stroke-linejoin="round"/><ellipse cx="15.5" cy="20" rx="8.5" ry="6.6" fill="#fde68a" stroke="#a855f7" stroke-width="1.2"/><circle cx="12" cy="18.5" r="1.5" fill="#111"/><circle cx="18.8" cy="18.5" r="1.5" fill="#111"/><circle cx="15.5" cy="21.8" r="1.8" fill="#1e1b4b"/><path d="M13.5,24 Q15.5,25.5 17.5,24" fill="none" stroke="#78350f" stroke-width="1.2"/><path d="M27,13 Q31,18 27,23" fill="none" stroke="#c084fc" stroke-width="2" stroke-linecap="round"/><path d="M31.5,10 Q37,18 31.5,26" fill="none" stroke="#00f3ff" stroke-width="1.9" stroke-linecap="round"/></svg>',
                label: 'CHIRP',
                bubble: 'CHIRP!',
                color: '#c084fc',
                badge: '+30 XP',
                audioSrc: 'audio/spike-hedgehog.mp3',
                mood: 'CHIRP! SQUEAK!',
                toastTitle: 'HEDGEHOG SOUND',
                toast: (name) => `${name} made a real adorable hedgehog chirp! (+30 XP)`
            }
        };

        function syncPetVoiceUI(idOrSpecies) {
            const k = String(idOrSpecies || state.activeCritterId || 'iggybyte').toLowerCase();
            const key = k === 'cat' ? 'gettyspaghetti' : k === 'hedgehog' ? 'spikenode' : k === 'bear' ? 'bramcore' : k;
            const cfg = VOICE_UI_BY_CRITTER[key] || VOICE_UI_BY_CRITTER.iggybyte;
            const iconEl = document.getElementById('habVoiceIcon');
            const lblEl = document.getElementById('habVoiceLabel');
            const badgeEl = document.getElementById('habVoiceBadge');
            const btnEl = document.getElementById('habVoiceBtn');
            if (iconEl) iconEl.innerHTML = cfg.iconSvg;
            if (lblEl) lblEl.textContent = cfg.label;
            if (badgeEl) badgeEl.textContent = cfg.badge;
            if (btnEl) btnEl.setAttribute('aria-label', cfg.label);
            return cfg;
        }
        window.syncPetVoiceUI = syncPetVoiceUI;

        const _critterAudioCache = new Map();
        let _voicePulseTimer = null;
        function playCritterVoice(idOrSpecies) {
            const k = String(idOrSpecies || state.activeCritterId || 'iggybyte').toLowerCase();
            const key = k === 'cat' ? 'gettyspaghetti' : k === 'hedgehog' ? 'spikenode' : k === 'bear' ? 'bramcore' : k;
            const cfg = VOICE_UI_BY_CRITTER[key] || VOICE_UI_BY_CRITTER.iggybyte;

            // Animate button pulse ring while sound plays
            const btnEl = document.getElementById('habVoiceBtn');
            if (btnEl) {
                btnEl.classList.remove('is-vocalizing');
                void btnEl.offsetWidth;
                btnEl.classList.add('is-vocalizing');
                if (_voicePulseTimer) clearTimeout(_voicePulseTimer);
                _voicePulseTimer = setTimeout(() => { btnEl.classList.remove('is-vocalizing'); }, 2400);
            }

            // Trigger 3D vocalization animation (sonic waves + floating speech bubble + head/jaw animation!)
            if (typeof window.triggerCritterVocalize3D === 'function') {
                try { window.triggerCritterVocalize3D(key, cfg.bubble, cfg.color, 2.5); } catch (e) {}
            }

            // Play genuine recorded MP3 audio file for every species!
            try {
                let audio = _critterAudioCache.get(key);
                if (!audio) {
                    audio = new Audio(cfg.audioSrc);
                    audio.preload = 'auto';
                    audio.volume = 0.88;
                    _critterAudioCache.set(key, audio);
                }
                audio.pause();
                audio.currentTime = 0;
                const p = audio.play();
                if (p && typeof p.catch === 'function') p.catch(() => playSynthCritterVoice(key));
            } catch (e) {
                playSynthCritterVoice(key);
            }
        }
        function playSynthCritterVoice(k) {
            try {
                ensureAudio();
                if (!audioCtx) return;
                const now = audioCtx.currentTime;
                const dest = masterGain || audioCtx.destination;

                const makeNoiseBuf = (dur) => {
                    const len = Math.max(1, Math.floor(audioCtx.sampleRate * dur));
                    const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
                    const ch = buf.getChannelData(0);
                    for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
                    return buf;
                };

                if (k === 'iggybyte') {
                    // Snappy Boston Terrier double-yap fallback
                    [0, 0.16].forEach((dt, i) => {
                        const t = now + dt;
                        const o = audioCtx.createOscillator(), g = audioCtx.createGain(), f = audioCtx.createBiquadFilter();
                        o.type = 'sawtooth';
                        f.type = 'bandpass'; f.frequency.setValueAtTime(980 + i * 90, t); f.Q.value = 2.6;
                        o.frequency.setValueAtTime(490 + i * 40, t);
                        o.frequency.exponentialRampToValueAtTime(240, t + 0.10);
                        g.gain.setValueAtTime(0.001, t);
                        g.gain.linearRampToValueAtTime(0.28, t + 0.014);
                        g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
                        o.connect(f).connect(g).connect(dest);
                        o.start(t); o.stop(t + 0.13);
                    });
                } else if (k === 'kodavolt') {
                    // Distinct deeper Arctic Shepsky husky "woof-boof" bark + brief airy howl tail
                    const o1 = audioCtx.createOscillator(), f1 = audioCtx.createBiquadFilter(), g1 = audioCtx.createGain();
                    o1.type = 'sawtooth';
                    f1.type = 'bandpass'; f1.frequency.setValueAtTime(520, now); f1.frequency.exponentialRampToValueAtTime(310, now + 0.19); f1.Q.value = 2.2;
                    o1.frequency.setValueAtTime(255, now);
                    o1.frequency.exponentialRampToValueAtTime(145, now + 0.18);
                    g1.gain.setValueAtTime(0.001, now);
                    g1.gain.linearRampToValueAtTime(0.34, now + 0.02);
                    g1.gain.exponentialRampToValueAtTime(0.001, now + 0.21);
                    o1.connect(f1).connect(g1).connect(dest);
                    o1.start(now); o1.stop(now + 0.23);

                    const o2 = audioCtx.createOscillator(), f2 = audioCtx.createBiquadFilter(), g2 = audioCtx.createGain();
                    o2.type = 'triangle';
                    f2.type = 'lowpass'; f2.frequency.value = 900;
                    o2.frequency.setValueAtTime(290, now + 0.22);
                    o2.frequency.linearRampToValueAtTime(420, now + 0.36);
                    o2.frequency.exponentialRampToValueAtTime(230, now + 0.56);
                    g2.gain.setValueAtTime(0.001, now + 0.22);
                    g2.gain.linearRampToValueAtTime(0.20, now + 0.29);
                    g2.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
                    o2.connect(f2).connect(g2).connect(dest);
                    o2.start(now + 0.22); o2.stop(now + 0.60);
                } else if (k === 'gettyspaghetti' || k === 'cat') {
                    // Expressive cat meow with formant glide & subtle vibrato
                    const o = audioCtx.createOscillator(), v = audioCtx.createOscillator(), vg = audioCtx.createGain();
                    const f = audioCtx.createBiquadFilter(), g = audioCtx.createGain();
                    o.type = 'sawtooth';
                    o.frequency.setValueAtTime(420, now);
                    o.frequency.exponentialRampToValueAtTime(790, now + 0.16);
                    o.frequency.exponentialRampToValueAtTime(640, now + 0.36);
                    o.frequency.exponentialRampToValueAtTime(410, now + 0.56);
                    v.type = 'sine'; v.frequency.value = 6.2; vg.gain.value = 14;
                    v.connect(vg).connect(o.frequency);
                    f.type = 'bandpass'; f.Q.value = 3.2;
                    f.frequency.setValueAtTime(860, now);
                    f.frequency.exponentialRampToValueAtTime(1680, now + 0.18);
                    f.frequency.exponentialRampToValueAtTime(920, now + 0.56);
                    g.gain.setValueAtTime(0.001, now);
                    g.gain.linearRampToValueAtTime(0.26, now + 0.06);
                    g.gain.setValueAtTime(0.22, now + 0.30);
                    g.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
                    o.connect(f).connect(g).connect(dest);
                    o.start(now); v.start(now);
                    o.stop(now + 0.60); v.stop(now + 0.60);
                } else if (k === 'bramcore' || k === 'bear') {
                    // Deep fuzzy bear cub growl (dual low oscillators + throat flutter + breathy noise)
                    const o1 = audioCtx.createOscillator(), o2 = audioCtx.createOscillator(), lfo = audioCtx.createOscillator(), lg = audioCtx.createGain();
                    const f = audioCtx.createBiquadFilter(), g = audioCtx.createGain();
                    o1.type = 'sawtooth'; o2.type = 'triangle';
                    o1.frequency.setValueAtTime(98, now); o1.frequency.linearRampToValueAtTime(124, now + 0.22); o1.frequency.exponentialRampToValueAtTime(72, now + 0.72);
                    o2.frequency.setValueAtTime(52, now); o2.frequency.linearRampToValueAtTime(64, now + 0.22); o2.frequency.exponentialRampToValueAtTime(42, now + 0.72);
                    lfo.type = 'sine'; lfo.frequency.value = 19; lg.gain.value = 12;
                    lfo.connect(lg).connect(o1.frequency);
                    f.type = 'lowpass'; f.frequency.setValueAtTime(420, now); f.frequency.linearRampToValueAtTime(540, now + 0.25); f.frequency.exponentialRampToValueAtTime(260, now + 0.72); f.Q.value = 2.8;
                    g.gain.setValueAtTime(0.001, now); g.gain.linearRampToValueAtTime(0.32, now + 0.08); g.gain.setValueAtTime(0.28, now + 0.40); g.gain.exponentialRampToValueAtTime(0.001, now + 0.75);
                    o1.connect(f); o2.connect(f); f.connect(g).connect(dest);
                    const ns = audioCtx.createBufferSource(); ns.buffer = makeNoiseBuf(0.68);
                    const nf = audioCtx.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = 280; nf.Q.value = 1.6;
                    const ng = audioCtx.createGain(); ng.gain.setValueAtTime(0.001, now); ng.gain.linearRampToValueAtTime(0.10, now + 0.10); ng.gain.exponentialRampToValueAtTime(0.001, now + 0.68);
                    ns.connect(nf).connect(ng).connect(dest);
                    o1.start(now); o2.start(now); lfo.start(now); ns.start(now);
                    o1.stop(now + 0.77); o2.stop(now + 0.77); lfo.stop(now + 0.77);
                } else if (k === 'hamster') {
                    // Cute triple high-pitched hamster squeak!
                    [0, 0.10, 0.21].forEach((dt, i) => {
                        const t = now + dt;
                        const o = audioCtx.createOscillator(), g = audioCtx.createGain();
                        o.type = i === 1 ? 'triangle' : 'sine';
                        o.frequency.setValueAtTime(2050 + i * 240, t);
                        o.frequency.exponentialRampToValueAtTime(3150 + i * 180, t + 0.032);
                        o.frequency.exponentialRampToValueAtTime(2200, t + 0.072);
                        g.gain.setValueAtTime(0.001, t);
                        g.gain.linearRampToValueAtTime(0.18, t + 0.010);
                        g.gain.exponentialRampToValueAtTime(0.001, t + 0.078);
                        o.connect(g).connect(dest);
                        o.start(t); o.stop(t + 0.085);
                    });
                } else if (k === 'spikenode' || k === 'hedgehog') {
                    // Cute hedgehog snuffle puffs ("huff-huff-huff") + happy little chirp!
                    [0, 0.095, 0.19].forEach((dt) => {
                        const t = now + dt;
                        const ns = audioCtx.createBufferSource(); ns.buffer = makeNoiseBuf(0.07);
                        const nf = audioCtx.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.setValueAtTime(1450, t); nf.frequency.exponentialRampToValueAtTime(820, t + 0.065); nf.Q.value = 1.9;
                        const ng = audioCtx.createGain(); ng.gain.setValueAtTime(0.001, t); ng.gain.linearRampToValueAtTime(0.19, t + 0.012); ng.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
                        ns.connect(nf).connect(ng).connect(dest);
                        ns.start(t);
                    });
                    const tc = now + 0.29;
                    const oc = audioCtx.createOscillator(), gc = audioCtx.createGain();
                    oc.type = 'sine';
                    oc.frequency.setValueAtTime(1180, tc);
                    oc.frequency.exponentialRampToValueAtTime(1640, tc + 0.045);
                    oc.frequency.exponentialRampToValueAtTime(1290, tc + 0.095);
                    gc.gain.setValueAtTime(0.001, tc);
                    gc.gain.linearRampToValueAtTime(0.13, tc + 0.012);
                    gc.gain.exponentialRampToValueAtTime(0.001, tc + 0.10);
                    oc.connect(gc).connect(dest);
                    oc.start(tc); oc.stop(tc + 0.11);
                }
            } catch (e) {}
        }
        window.playCritterVoice = playCritterVoice;

        const CRITTER_PERSONALITIES = {
            iggybyte: {
                role: 'Perimeter Sprinter',
                tagline: 'Quick, snappy Boston Terrier that loves rapid paw taps & fast fetch.',
                traits: ['ENERGETIC', 'QUICK PAWS', 'LOYAL'],
                favToy: 'Cyber Tennis Ball',
                sleepStyle: 'Sphinx bolster nap'
            },
            kodavolt: {
                role: 'Arctic Scout',
                tagline: 'Regal Shepsky with sweeping bounds, deep play-bows & calm watchfulness.',
                traits: ['BOLD STRIDE', 'EXPRESSIVE', 'ALERT'],
                favToy: 'Cyber Tennis Ball',
                sleepStyle: 'Curled arctic coil'
            },
            bramcore: {
                role: 'Vault Guardian',
                tagline: 'Heavyweight grizzly cub guarding the honey-core with paw combos.',
                traits: ['STRONG', 'STEADY', 'BRAVE'],
                favToy: 'Heavy Bag & Cedar Log',
                sleepStyle: 'Sprawled den rest'
            },
            spikenode: {
                role: 'Phishing Sentinel',
                tagline: 'Curious hedgehog that cautiously sniffs & nose-nudges the rubber ball.',
                traits: ['CAUTIOUS', 'CURIOUS', 'SHARP'],
                favToy: 'Cyber Rubber Ball',
                sleepStyle: 'Tucked snuggle curl'
            },
            gettyspaghetti: {
                role: 'Trace Stalker',
                tagline: 'Agile tabby who stalks, butt-wiggles, pounces & swats the pom.',
                traits: ['AGILE', 'PLAYFUL', 'POUNCER'],
                favToy: 'Cyber Scratch Post',
                sleepStyle: 'Elevated hammock curl'
            },
            hamster: {
                role: 'Tunnel Runner',
                tagline: 'Brisk little engineer sprinting laps, peeking out & twitching whiskers.',
                traits: ['NIMBLE', 'CURIOUS', 'QUICK'],
                favToy: 'Cyber Hamster Wheel',
                sleepStyle: 'Igloo doorway snooze'
            }
        };

        const STATE_PHASE_LABELS = {
            idle: 'IDLE · RELAXING',
            stand: 'ALERT · WATCHING',
            wander: 'EXPLORING POD',
            sniff: 'INVESTIGATING',
            sit: 'SITTING · CURIOUS',
            stretch: 'STRETCHING PAWS',
            drink: 'HYDRATING AT BOWL',
            toy_nudge: 'BATTING TOY',
            bed_nap: 'COZY NAP IN BED',
            waking: 'WAKING · STRETCHING',
            chase: 'CHASING BALL',
            trap_pin: 'PAW PIN ON BALL',
            paw_dribble: 'ALTERNATING PAW DRIBBLE',
            mouth_grab: 'JAW GRAB',
            mouth_carry: 'CARRYING IN MOUTH',
            play_bow_tap: 'PLAY BOW & TAP',
            paw_launch: 'PAW LAUNCH',
            approach: 'APPROACHING TOY',
            stalk_pounce: 'STALK & POUNCE',
            pounce_leap: 'LEAP & SWAT',
            paw_bat: 'PAW SWATTING POM',
            sprint: 'WHEEL SPRINT',
            pause_peek: 'PAUSING · PEEKING',
            nose_nudge: 'NOSE NUDGE',
            approach_bag: 'APPROACHING BAG',
            bag_combo: 'HEAVY BAG COMBO',
            approach_log: 'APPROACHING LOG',
            log_roll: 'ROLLING CEDAR LOG',
            feed: 'ENJOYING TREAT',
            train: 'VOCALIZING · HAPPY',
            to_bed: 'WALKING TO BED',
            bed_approach: 'WALKING TO BED',
            bed_climb: 'CLIMBING INTO BED',
            bed_nestle: 'NESTLING IN BED',
            bed_sleep: 'DEEP RECHARGE',
            sleeping: 'DEEP RECHARGE',
            pet: 'HAPPY REACTION'
        };

        let _ccToastSeq = 0;
        function showCribToast(title, detail, tone) {
            const host = document.getElementById('ccToastHost');
            if (!host) return;
            const el = document.createElement('div');
            el.className = 'cc-toast cc-toast--' + (tone || 'cyan');
            el.setAttribute('role', 'status');
            const t = document.createElement('div');
            t.className = 'cc-toast-title';
            t.textContent = title;
            const b = document.createElement('div');
            b.className = 'cc-toast-body';
            b.textContent = detail;
            el.appendChild(t);
            el.appendChild(b);
            host.appendChild(el);
            const id = ++_ccToastSeq;
            el.dataset.tid = String(id);
            while (host.children.length > 3) host.removeChild(host.firstChild);
            requestAnimationFrame(() => el.classList.add('is-in'));
            setTimeout(() => {
                el.classList.remove('is-in');
                setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 280);
            }, 3400);
        }
        window.showCribToast = showCribToast;

        const CRITTER_PORTRAIT_SVGS = {
            iggybyte: '<svg viewBox="0 0 36 32" width="28" height="24"><polygon points="8,14 4,2 15,9" fill="#111827" stroke="#00f3ff" stroke-width="1.2" stroke-linejoin="round"/><polygon points="28,14 32,2 21,9" fill="#111827" stroke="#00f3ff" stroke-width="1.2" stroke-linejoin="round"/><polygon points="9.5,12 6.8,5.2 13.4,9.6" fill="#f48fb1"/><polygon points="26.5,12 29.2,5.2 22.6,9.6" fill="#f48fb1"/><ellipse cx="18" cy="18.2" rx="10.8" ry="9.2" fill="#111827" stroke="#00f3ff" stroke-width="1.2"/><path d="M15.4,9.4 Q18,8.5 20.6,9.4 L23.2,23.5 Q18,28 12.8,23.5 Z" fill="#f8fafc"/><circle cx="13" cy="16.2" r="2.6" fill="#fff"/><circle cx="13.2" cy="16.2" r="1.7" fill="#0f172a"/><circle cx="13.7" cy="15.5" r="0.6" fill="#fff"/><circle cx="23" cy="16.2" r="2.6" fill="#fff"/><circle cx="22.8" cy="16.2" r="1.7" fill="#0f172a"/><circle cx="23.3" cy="15.5" r="0.6" fill="#fff"/><ellipse cx="18" cy="20.4" rx="2.7" ry="1.8" fill="#0f172a"/><path d="M15.2,23.5 Q18,26 20.8,23.5" fill="none" stroke="#1e293b" stroke-width="1.2" stroke-linecap="round"/><path d="M11.5,26.8 Q18,30.2 24.5,26.8" fill="none" stroke="#00f3ff" stroke-width="2.1" stroke-linecap="round"/><circle cx="18" cy="28.2" r="1.8" fill="#ff2ec4"/></svg>',
            kodavolt: '<svg viewBox="0 0 36 32" width="28" height="24"><polygon points="7,14 4.5,1.5 15.5,9.5" fill="#e2e8f0" stroke="#38bdf8" stroke-width="1.2" stroke-linejoin="round"/><polygon points="29,14 31.5,1.5 20.5,9.5" fill="#e2e8f0" stroke="#38bdf8" stroke-width="1.2" stroke-linejoin="round"/><polygon points="9,12.2 7,5 13.5,9.6" fill="#94a3b8"/><polygon points="27,12.2 29,5 22.5,9.6" fill="#94a3b8"/><ellipse cx="18" cy="18.4" rx="11.2" ry="9.4" fill="#f8fafc" stroke="#38bdf8" stroke-width="1.2"/><path d="M9.2,14.5 Q18,9.5 26.8,14.5 L24,18 Q18,14 12,18 Z" fill="#cbd5e1"/><circle cx="13" cy="16.4" r="2.6" fill="#00f3ff" stroke="#0f172a" stroke-width="0.9"/><circle cx="13" cy="16.4" r="1.1" fill="#0f172a"/><circle cx="13.6" cy="15.8" r="0.55" fill="#fff"/><circle cx="23" cy="16.4" r="2.6" fill="#00f3ff" stroke="#0f172a" stroke-width="0.9"/><circle cx="23" cy="16.4" r="1.1" fill="#0f172a"/><circle cx="23.6" cy="15.8" r="0.55" fill="#fff"/><polygon points="18,19.4 15.2,22 20.8,22" fill="#0f172a"/><path d="M14.5,24 Q18,26.8 21.5,24" fill="none" stroke="#334155" stroke-width="1.2" stroke-linecap="round"/><path d="M11.5,27 Q18,30.2 24.5,27" fill="none" stroke="#38bdf8" stroke-width="2.1" stroke-linecap="round"/></svg>',
            bramcore: '<svg viewBox="0 0 36 32" width="28" height="24"><circle cx="8.5" cy="9" r="4.8" fill="#6b3410" stroke="#f59e0b" stroke-width="1.2"/><circle cx="27.5" cy="9" r="4.8" fill="#6b3410" stroke="#f59e0b" stroke-width="1.2"/><circle cx="8.5" cy="9" r="2.3" fill="#b45309"/><circle cx="27.5" cy="9" r="2.3" fill="#b45309"/><ellipse cx="18" cy="18.5" rx="11.2" ry="9.4" fill="#7c3a10" stroke="#f59e0b" stroke-width="1.2"/><ellipse cx="18" cy="22.4" rx="5.8" ry="4.2" fill="#d97706"/><circle cx="13" cy="16" r="1.9" fill="#0f172a"/><circle cx="13.5" cy="15.4" r="0.6" fill="#fff"/><circle cx="23" cy="16" r="3.1" fill="#022c22" stroke="#39ff14" stroke-width="1.3"/><circle cx="23" cy="16" r="1.4" fill="#39ff14"/><ellipse cx="18" cy="20.8" rx="2.4" ry="1.6" fill="#1c1917"/><path d="M14.8,23.8 Q18,26 21.2,23.8" fill="none" stroke="#1c1917" stroke-width="1.3" stroke-linecap="round"/><path d="M11.5,27.2 Q18,30.2 24.5,27.2" fill="none" stroke="#f59e0b" stroke-width="2" stroke-linecap="round"/></svg>',
            spikenode: '<svg viewBox="0 0 36 32" width="28" height="24"><path d="M5,20 L6.8,9.5 L11.5,12.5 L14.5,3.5 L18,10.5 L21.5,3.5 L24.5,12.5 L29.2,9.5 L31,20 L27,25 L9,25 Z" fill="#4c1d95" stroke="#c084fc" stroke-width="1.2" stroke-linejoin="round"/><path d="M10,12 L13.5,8 L18,12.5 L22.5,8 L26,12" fill="none" stroke="#f472b6" stroke-width="1.1" stroke-linecap="round"/><ellipse cx="18" cy="20.5" rx="9.4" ry="7.2" fill="#fde68a" stroke="#a855f7" stroke-width="1.1"/><circle cx="14" cy="18.8" r="1.8" fill="#0f172a"/><circle cx="14.5" cy="18.2" r="0.6" fill="#fff"/><circle cx="22" cy="18.8" r="1.8" fill="#0f172a"/><circle cx="22.5" cy="18.2" r="0.6" fill="#fff"/><circle cx="18" cy="22.2" r="2.2" fill="#1e1b4b"/><ellipse cx="11.5" cy="21.4" rx="2" ry="1.2" fill="#fda4af" opacity="0.65"/><ellipse cx="24.5" cy="21.4" rx="2" ry="1.2" fill="#fda4af" opacity="0.65"/><path d="M15.4,24.8 Q18,26.6 20.6,24.8" fill="none" stroke="#78350f" stroke-width="1.2" stroke-linecap="round"/></svg>',
            gettyspaghetti: '<svg viewBox="0 0 36 32" width="28" height="24"><polygon points="7.5,14.5 6.2,2.5 15.5,9.5" fill="#fb923c" stroke="#fde047" stroke-width="1.1" stroke-linejoin="round"/><polygon points="28.5,14.5 29.8,2.5 20.5,9.5" fill="#fb923c" stroke="#fde047" stroke-width="1.1" stroke-linejoin="round"/><polygon points="9.2,12.2 8.6,5.8 13.6,9.8" fill="#f9a8d4"/><polygon points="26.8,12.2 27.4,5.8 22.4,9.8" fill="#f9a8d4"/><ellipse cx="18" cy="18.6" rx="10.8" ry="8.8" fill="#fb923c" stroke="#fde047" stroke-width="1.1"/><path d="M14,10.8 L16.2,14.8 L18,11.6 L19.8,14.8 L22,10.8" fill="none" stroke="#9a3412" stroke-width="1.4" stroke-linejoin="round"/><ellipse cx="13" cy="17.2" rx="2.6" ry="2.2" fill="#4ade80" stroke="#0f172a" stroke-width="0.9"/><ellipse cx="13" cy="17.2" rx="0.9" ry="1.6" fill="#0f172a"/><ellipse cx="23" cy="17.2" rx="2.6" ry="2.2" fill="#4ade80" stroke="#0f172a" stroke-width="0.9"/><ellipse cx="23" cy="17.2" rx="0.9" ry="1.6" fill="#0f172a"/><line x1="3.5" y1="18.8" x2="10" y2="19.6" stroke="#fef08a" stroke-width="1.1"/><line x1="3.5" y1="22.2" x2="10" y2="21.4" stroke="#fef08a" stroke-width="1.1"/><line x1="32.5" y1="18.8" x2="26" y2="19.6" stroke="#fef08a" stroke-width="1.1"/><line x1="32.5" y1="22.2" x2="26" y2="21.4" stroke="#fef08a" stroke-width="1.1"/><polygon points="18,20.2 16,22 20,22" fill="#f43f5e"/><path d="M14.8,23.6 Q18,25.8 21.2,23.6" fill="none" stroke="#7c2d12" stroke-width="1.2" stroke-linecap="round"/><path d="M11.5,27 Q18,30.2 24.5,27" fill="none" stroke="#00f3ff" stroke-width="2" stroke-linecap="round"/><circle cx="18" cy="28.3" r="1.8" fill="#facc15"/></svg>',
            hamster: '<svg viewBox="0 0 36 32" width="28" height="24"><circle cx="9" cy="10" r="4" fill="#d97706" stroke="#a3e635" stroke-width="1.1"/><circle cx="27" cy="10" r="4" fill="#d97706" stroke="#a3e635" stroke-width="1.1"/><circle cx="9" cy="10" r="2.2" fill="#fda4af"/><circle cx="27" cy="10" r="2.2" fill="#fda4af"/><ellipse cx="18" cy="19.2" rx="11.6" ry="9" fill="#fbbf24" stroke="#a3e635" stroke-width="1.1"/><ellipse cx="10.5" cy="21.5" rx="4.2" ry="3.4" fill="#fda4af" opacity="0.72"/><ellipse cx="25.5" cy="21.5" rx="4.2" ry="3.4" fill="#fda4af" opacity="0.72"/><ellipse cx="18" cy="21.8" rx="5" ry="4" fill="#fef3c7"/><circle cx="13.2" cy="16.4" r="1.9" fill="#0f172a"/><circle cx="13.8" cy="15.8" r="0.65" fill="#fff"/><circle cx="22.8" cy="16.4" r="1.9" fill="#0f172a"/><circle cx="23.4" cy="15.8" r="0.65" fill="#fff"/><circle cx="18" cy="20" r="1.6" fill="#f43f5e"/><rect x="16.6" y="22.1" width="1.3" height="2.4" rx="0.4" fill="#fff" stroke="#78350f" stroke-width="0.3"/><rect x="18.1" y="22.1" width="1.3" height="2.4" rx="0.4" fill="#fff" stroke="#78350f" stroke-width="0.3"/><path d="M12,27.2 Q18,30 24,27.2" fill="none" stroke="#84cc16" stroke-width="2" stroke-linecap="round"/></svg>'
        };

        function renderQuickSwitchStrip() {
            const strip = document.getElementById('habQuickSwitch');
            if (!strip) return;
            strip.innerHTML = CRITTER_DB.map(c => {
                const active = c.id === state.activeCritterId;
                const portrait = CRITTER_PORTRAIT_SVGS[c.id] || escHtml(c.icon);
                return `<button type="button" class="cc-qchip ${active ? 'is-active' : ''}" data-quick-critter="${escAttr(c.id)}" aria-pressed="${active ? 'true' : 'false'}" title="${escAttr(c.name)} — ${escAttr(c.type)}">
                    <span class="cc-qchip-icon" aria-hidden="true">${portrait}</span>
                    <span class="cc-qchip-name">${escHtml(c.name.split('-')[0])}</span>
                </button>`;
            }).join('');
            if (!strip._quickDelegated) {
                strip._quickDelegated = true;
                strip.addEventListener('click', (ev) => {
                    const btn = ev.target.closest && ev.target.closest('[data-quick-critter]');
                    if (btn) selectCritter(btn.getAttribute('data-quick-critter'));
                });
            }
        }

        function syncHabStatePill(action, phase, remaining, duration) {
            const pill = document.getElementById('habStatePill');
            const pText = document.getElementById('habPhaseText');
            const wrap = document.getElementById('habProgressWrap');
            const fill = document.getElementById('habProgressFill');
            const lbl = document.getElementById('habProgressLabel');
            if (!pill || !pText) return;
            const act = String(action || 'idle');
            const key = String(phase || act);
            pText.textContent = STATE_PHASE_LABELS[key] || STATE_PHASE_LABELS[act] || act.toUpperCase();
            pill.dataset.state = (act === 'rest' || act === 'sleep') ? 'recharge' : act;
            if (wrap && fill && lbl) {
                if (duration > 0 && act !== 'idle') {
                    const pct = Math.max(4, Math.min(100, Math.round(((duration - remaining) / duration) * 100)));
                    wrap.classList.remove('hidden');
                    wrap.dataset.mode = (act === 'rest' || act === 'sleep') ? 'recharge' : 'action';
                    fill.style.width = `${pct}%`;
                    lbl.textContent = (act === 'rest' || act === 'sleep')
                        ? `RECHARGING CORE · ${pct}%`
                        : `${(STATE_PHASE_LABELS[key] || act.toUpperCase())} · ${Math.ceil(remaining)}s`;
                } else {
                    wrap.classList.add('hidden');
                }
            }
        }

        window.addEventListener('cc:critter-state', (ev) => {
            const d = ev && ev.detail;
            if (d) syncHabStatePill(d.action, d.phase, d.remaining || 0, d.duration || 0);
        });
        window.addEventListener('cc:recharge-complete', () => {
            const critter = CRITTER_DB.find(c => c.id === state.activeCritterId) || CRITTER_DB[0];
            state.energy = 100;
            updateStatsUI();
            const wrap = document.getElementById('habProgressWrap');
            const fill = document.getElementById('habProgressFill');
            const lbl = document.getElementById('habProgressLabel');
            if (wrap && fill && lbl) {
                wrap.classList.remove('hidden');
                wrap.dataset.mode = 'done';
                fill.style.width = '100%';
                lbl.textContent = 'CORE 100% RECHARGED · READY!';
                setTimeout(() => { if (wrap.dataset.mode === 'done') wrap.classList.add('hidden'); }, 3200);
            }
            showCribToast('⚡ RECHARGE COMPLETE', `${critter.name} woke up fully charged at 100%!`, 'lime');
        });

        function renderCritterEverywhere(skip3dSwap) {
            const critter = CRITTER_DB.find(c => c.id === state.activeCritterId) || CRITTER_DB[0];
            const pers = CRITTER_PERSONALITIES[critter.id] || CRITTER_PERSONALITIES.iggybyte;

            // Top Bar
            const topIcon = document.getElementById('topBarCritterIcon');
            const topName = document.getElementById('topBarCritterName');
            if (topIcon) topIcon.textContent = critter.icon;
            if (topName) topName.textContent = critter.name;

            // Room SVG Centerpiece
            const roomSprite = document.getElementById('roomCritterSprite');
            const roomLabel = document.getElementById('roomCritterLabel');
            if (roomSprite) roomSprite.innerHTML = critter.svg;
            if (roomLabel) roomLabel.textContent = `${critter.name} LV.${state.level}`;

            // Habitat Window
            if (!skip3dSwap && window.setCritter3D && window.crib3d && window.crib3d.ready) {
                window.setCritter3D(critter.id);
            }

            const habSvg = document.getElementById('habitatWindowSvgContainer');
            const habName = document.getElementById('habCritterName');
            const habType = document.getElementById('habCritterType');
            const habLv = document.getElementById('habCritterLevel');
            const habRole = document.getElementById('habPersonalityTag');
            const habDesc = document.getElementById('habPersonalityDesc');
            const habTraits = document.getElementById('habTraitChips');
            const habFav = document.getElementById('habFavToy');
            const toast = document.getElementById('petActionToast');

            if (habSvg) {
                habSvg.innerHTML = `<svg width="92" height="72" viewBox="0 0 92 72">${critter.svg}</svg>`;
            }
            if (habName) habName.textContent = critter.name;
            if (habType) habType.textContent = critter.type;
            if (habLv) habLv.textContent = `LV. ${state.level}`;
            if (habRole) habRole.textContent = pers.role.toUpperCase();
            if (habDesc) habDesc.textContent = pers.tagline;
            if (habFav) habFav.textContent = `FAV: ${pers.favToy} · SLEEP: ${pers.sleepStyle}`;
            if (habTraits) {
                habTraits.innerHTML = pers.traits.map(tr => `<span class="cc-trait-chip">${escHtml(tr)}</span>`).join('');
            }
            if (toast) toast.textContent = `"${critter.quote}"`;
            syncPetToyUI(critter.id);
            syncPetVoiceUI(critter.id);
            renderQuickSwitchStrip();
            syncHabStatePill('idle', 'stand', 0, 0);

            updateStatsUI();
            renderAdoptPodList();
        }

        function updateStatsUI() {
            document.getElementById('coinCountDisplay').textContent = state.bitz;

            document.getElementById('statHungerText').textContent = `${state.hunger}%`;
            document.getElementById('statHungerBar').style.width = `${state.hunger}%`;

            document.getElementById('statEnergyText').textContent = `${state.energy}%`;
            document.getElementById('statEnergyBar').style.width = `${state.energy}%`;

            document.getElementById('statHappyText').textContent = `${state.happy}%`;
            document.getElementById('statHappyBar').style.width = `${state.happy}%`;

            document.getElementById('statXpText').textContent = `${state.xp} / 100`;
            document.getElementById('statXpBar').style.width = `${Math.min(100, state.xp)}%`;

            const badgeRich = document.getElementById('badgeRich');
            if (badgeRich && state.bitz >= 500) {
                badgeRich.classList.remove('opacity-60');
                badgeRich.classList.add('border-lime-400');
            }

            // Every vitals/coin change lands here, so this is the one place
            // progress needs writing out.
            saveCribProgress();
        }

        function interactCritter(action) {
            if (window.playCritterAction) { window.playCritterAction(action); }
            const toast = document.getElementById('petActionToast');
            const moodText = document.getElementById('roomCritterMoodText');
            const critter = CRITTER_DB.find(c => c.id === state.activeCritterId) || CRITTER_DB[0];

            if (action === 'feed') {
                if (state.bitz < 10) {
                    playSfx('hit');
                    if (toast) toast.textContent = 'Not enough BITZ! Play Orb Runner or check Blog tips!';
                    return;
                }
                state.bitz -= 10;
                state.hunger = Math.min(100, state.hunger + 20);
                state.happy = Math.min(100, state.happy + 5);
                playSfx('coin');
                if (toast) toast.textContent = `Yum! ${critter.name} crunched a Cyber-Bone Treat!`;
                if (moodText) moodText.textContent = '🦴 CRUNCHING!';
            } else if (action === 'play') {
                if (state.energy < 15) {
                    playSfx('hit');
                    if (toast) toast.textContent = `${critter.name} needs a Core Recharge first!`;
                    return;
                }
                state.energy = Math.max(0, state.energy - 12);
                state.happy = Math.min(100, state.happy + 15);
                gainXp(15);
                playSfx('powerup');
                const toyCfg = syncPetToyUI(critter.id);
                if (toast) toast.textContent = toyCfg.toast(critter.name);
                if (moodText) moodText.textContent = toyCfg.mood;
                showCribToast(`${toyCfg.icon} ${toyCfg.label}`, `${critter.name} started playing! (+15 XP)`, 'cyan');
            } else if (action === 'train' || action === 'bark') {
                const voiceCfg = syncPetVoiceUI(critter.id);
                playCritterVoice(critter.id);
                if (state.energy >= 15) {
                    state.energy = Math.max(0, state.energy - 10);
                    state.happy = Math.min(100, state.happy + 12);
                    gainXp(30);
                    if (toast) toast.textContent = voiceCfg.toast(critter.name);
                    if (moodText) moodText.textContent = voiceCfg.mood;
                    showCribToast(voiceCfg.toastTitle, voiceCfg.toast(critter.name), 'cyan');
                } else {
                    if (toast) toast.textContent = `${voiceCfg.mood} (Hit RECHARGE for +30 XP!)`;
                    if (moodText) moodText.textContent = voiceCfg.mood;
                    showCribToast(voiceCfg.toastTitle, `${critter.name} said ${voiceCfg.bubble} — recharge for XP!`, 'cyan');
                }
            } else if (action === 'sleep') {
                state.energy = 100;
                playSfx('coin');
                if (toast) toast.textContent = `${critter.name} is settling into bed to recharge core to 100%!`;
                if (moodText) moodText.textContent = '⚡ RECHARGING...';
                showCribToast('⚡ RECHARGING', `${critter.name} is heading to bed to restore core charge.`, 'lime');
            }

            updateStatsUI();
        }

        function gainXp(amount) {
            state.xp += amount;
            if (state.xp >= 100) {
                state.xp -= 100;
                state.level++;
                state.bitz += 30;
                const roomLabel = document.getElementById('roomCritterLabel');
                const habLv = document.getElementById('habCritterLevel');
                const critter = CRITTER_DB.find(c => c.id === state.activeCritterId) || CRITTER_DB[0];
                if (roomLabel) roomLabel.textContent = `${critter.name} LV.${state.level}`;
                if (habLv) habLv.textContent = `LV. ${state.level}`;
            }
        }

        function renderAdoptPodList() {
            const container = document.getElementById('adoptListContainer');
            if (!container) return;
            const sig = state.activeCritterId + '|' + state.bitz + '|' + CRITTER_DB.map(c => c.unlocked ? '1' : '0').join('');
            if (container._lastSig === sig && container.children.length === CRITTER_DB.length) return;
            container._lastSig = sig;
            container.innerHTML = CRITTER_DB.map(c => {
                const isActive = c.id === state.activeCritterId;
                const pers = CRITTER_PERSONALITIES[c.id] || CRITTER_PERSONALITIES.iggybyte;
                const portrait = CRITTER_PORTRAIT_SVGS[c.id]
                    ? CRITTER_PORTRAIT_SVGS[c.id].replace('width="28" height="24"', 'width="68" height="58"')
                    : `<svg width="76" height="60" viewBox="0 0 92 72">${c.svg}</svg>`;
                const miniIco = CRITTER_PORTRAIT_SVGS[c.id]
                    ? `<span class="cc-adopt-mini-ico" aria-hidden="true">${CRITTER_PORTRAIT_SVGS[c.id].replace('width="28" height="24"', 'width="18" height="15"')}</span>`
                    : escHtml(c.icon);
                return `
                    <div class="cc-adopt-card ${isActive ? 'is-active' : ''}">
                        <div class="cc-adopt-halo">
                            ${portrait}
                        </div>
                        <div class="cc-adopt-meta">
                            <div class="font-pixel text-[10px] text-[#fff01f] flex items-center gap-1.5">${miniIco}<span>${escHtml(c.name)}</span></div>
                            <div class="text-[11px] text-cyan-300 font-silk">${escHtml(c.type)}</div>
                            <div class="cc-adopt-role">${escHtml(pers.role)} · ${escHtml(pers.favToy)}</div>
                            <div class="cc-trait-row">${pers.traits.slice(0, 2).map(tr => `<span class="cc-trait-chip">${escHtml(tr)}</span>`).join('')}</div>
                        </div>
                        ${c.unlocked
                            ? `<button type="button" data-select-critter="${escAttr(c.id)}" class="y2k-btn w-full py-1.5 rounded font-pixel text-[8px] ${isActive ? 'text-[#39ff14]' : 'text-cyan-300'}">
                                ${isActive ? '⚡ ACTIVE · RE-BEAM' : '🛸 BEAM TO POD'}
                               </button>`
                            : `<button type="button" data-unlock-critter="${escAttr(c.id)}" class="y2k-btn w-full py-1.5 rounded font-pixel text-[8px] text-yellow-300">
                                🛸 ADOPT (${Number(c.cost) || 0} BITZ)
                               </button>`
                        }
                    </div>
                `;
            }).join('');
            if (!container._adoptDelegated) {
                container._adoptDelegated = true;
                container.addEventListener('click', function (ev) {
                    const sel = ev.target.closest && ev.target.closest('[data-select-critter]');
                    if (sel) { selectCritter(sel.getAttribute('data-select-critter')); return; }
                    const unl = ev.target.closest && ev.target.closest('[data-unlock-critter]');
                    if (unl) { unlockCritter(unl.getAttribute('data-unlock-critter')); }
                });
            }
        }

        function triggerCenterOrbSpawnAnimation(critter) {
            const beam = document.getElementById('teleportBeamFx');
            const orbFlash = document.getElementById('centerOrbFlash');
            const sprite = document.getElementById('roomCritterSprite');
            const moodText = document.getElementById('roomCritterMoodText');

            if (beam) beam.classList.remove('hidden');
            if (orbFlash) orbFlash.classList.remove('hidden');
            if (moodText && critter) {
                moodText.textContent = `⚡ ${critter.name} SPAWNED!`;
            }

            if (sprite) {
                sprite.classList.remove('critter-spawning');
                void sprite.offsetWidth; // trigger reflow
                sprite.classList.add('critter-spawning');
                setTimeout(() => {
                    sprite.classList.remove('critter-spawning');
                }, 900);
            }

            setTimeout(() => {
                if (beam) beam.classList.add('hidden');
                if (orbFlash) orbFlash.classList.add('hidden');
            }, 950);
        }

        function beamCritterToCenterOrb(id) {
            playSfx('powerup');
            state.activeCritterId = id;
            const critter = CRITTER_DB.find(c => c.id === id) || CRITTER_DB[0];
            const canSpawn = !!(window.spawnCritter3D && window.crib3d && window.crib3d.ready);
            renderCritterEverywhere(canSpawn);
            // Close adoption modal cleanly first, then kick off pod beam on the
            // next frame so the UI responds immediately with zero click hitch.
            closeWindow('win-adopt');
            triggerCenterOrbSpawnAnimation(critter);
            if (canSpawn) {
                requestAnimationFrame(() => { window.spawnCritter3D(id); });
            }
        }

        function toggleFireplace() {
            state.fireplaceOn = !state.fireplaceOn;
            if (window.setFireplace3D) { window.setFireplace3D(state.fireplaceOn); }
            playSfx(state.fireplaceOn ? 'powerup' : 'click');
            syncDecorStudioUI();
            saveCribProgress();
        }
        window.toggleFireplace = toggleFireplace;

        /* The arcade awards small BITZ amounts; it needs a way to refresh the
           HUD and persist, without reaching into crib.js internals. */
        window.arcadeSyncBitz = function () {
            updateStatsUI();
            saveCribProgress();
        };

        function selectCritter(id) {
            beamCritterToCenterOrb(id);
            saveCribProgress();
        }

        function unlockCritter(id) {
            const critter = CRITTER_DB.find(c => c.id === id);
            if (!critter) return;
            if (state.bitz < critter.cost) {
                playSfx('hit');
                return;
            }
            state.bitz -= critter.cost;
            critter.unlocked = true;
            beamCritterToCenterOrb(id);
            saveCribProgress();
        }

        // -----------------------------------------------------------------
        // SAVED PROGRESS
        //
        // Pet vitals, level, CyberCoins, which critters have been adopted and
        // the room's look are kept in this browser's localStorage. It is a
        // per-browser save, not an account: the same visitor on another device
        // starts fresh, and nothing is sent anywhere.
        // -----------------------------------------------------------------
        const CRIB_SAVE_KEY = 'cybercritters_crib_save_v1';
        let cribSaveReady = false;

        function loadCribSave() {
            let raw = null;
            try {
                raw = window.localStorage.getItem(CRIB_SAVE_KEY);
            } catch (e) {
                return;
            }
            if (!raw) { return; }

            let saved;
            try {
                saved = JSON.parse(raw);
            } catch (e) {
                return;
            }
            if (!saved || typeof saved !== 'object') { return; }

            // Clamp everything on the way in: a hand-edited save must not be
            // able to push the UI into an impossible state.
            const num = function (value, min, max, fallback) {
                const n = Number(value);
                return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
            };

            state.bitz   = num(saved.bitz,   0, 9999999, state.bitz);
            state.level  = num(saved.level,  1, 999,     state.level);
            state.xp     = num(saved.xp,     0, 100,     state.xp);
            state.hunger = num(saved.hunger, 0, 100,     state.hunger);
            state.energy = num(saved.energy, 0, 100,     state.energy);
            state.happy  = num(saved.happy,  0, 100,     state.happy);
            if (typeof saved.crtEnabled === 'boolean') { state.crtEnabled = saved.crtEnabled; }
            if (typeof saved.fireplaceOn === 'boolean') { state.fireplaceOn = saved.fireplaceOn; }

            if (Array.isArray(saved.unlocked)) {
                CRITTER_DB.forEach(function (critter) {
                    if (saved.unlocked.indexOf(critter.id) !== -1) { critter.unlocked = true; }
                });
            }

            const chosen = CRITTER_DB.find(function (c) {
                return c.id === saved.activeCritterId && c.unlocked;
            });
            if (chosen) { state.activeCritterId = chosen.id; }

            if (typeof saved.roomTheme === 'string') { cribSavedTheme = saved.roomTheme; }
            if (typeof saved.floorGlow === 'string') { cribSavedFloorGlow = saved.floorGlow; }

            // Rewards already taken. Restoring these is what stops a reload
            // from handing out every one-off bonus a second time.
            if (Array.isArray(saved.claimed)) {
                saved.claimed.forEach(function (id) {
                    if (typeof id === 'string' && id.length < 120) { claimedRewards[id] = true; }
                });
            }

            // Cyber-Deck progress. Score and streak are cosmetic; the payouts
            // themselves are governed by the claimed ledger above.
            if (saved.deck && typeof saved.deck === 'object') {
                deckScore      = num(saved.deck.score,      0, 9999999, 0);
                deckBestStreak = num(saved.deck.bestStreak, 0, 9999,    0);
                deckAnswered   = num(saved.deck.answered,   0, 9999999, 0);
                deckCorrect    = num(saved.deck.correct,    0, deckAnswered, 0);
            }

            // Lighting rig.
            if (saved.rgb && typeof saved.rgb === 'object') {
                if (['cycle', 'wave', 'breathe', 'static', 'off'].indexOf(saved.rgb.mode) !== -1) {
                    rgbSavedConfig.mode = saved.rgb.mode;
                }
                rgbSavedConfig.brightness = num(saved.rgb.brightness, 0, 1.5, rgbSavedConfig.brightness);
                rgbSavedConfig.hue        = num(saved.rgb.hue,        0, 1,   rgbSavedConfig.hue);
                rgbSavedConfig.speed      = num(saved.rgb.speed,      0.02, 0.5, rgbSavedConfig.speed);
            }

            // Ceiling train.
            if (saved.train && typeof saved.train === 'object') {
                if (typeof saved.train.running === 'boolean') { trainSavedConfig.running = saved.train.running; }
                if (['scenic', 'cruise', 'fast', 'hyper'].indexOf(saved.train.speed) !== -1) {
                    trainSavedConfig.speed = saved.train.speed;
                }
                if (typeof saved.train.sound === 'boolean') { trainSavedConfig.sound = saved.train.sound; }
            }
            try {
                if (window.localStorage.getItem('cc_train_sound') === '0') { trainSavedConfig.sound = false; }
            } catch (_) {}

            // Extra ambience & mover settings.
            if (saved.decor && typeof saved.decor === 'object') {
                if (typeof saved.decor.rugColor === 'string') { decorExtras.rugColor = saved.decor.rugColor; }
                if (['warm', 'trio', 'rgb', 'off'].indexOf(saved.decor.stringMode) !== -1) { decorExtras.stringMode = saved.decor.stringMode; }
                if (['off', 'soft', 'magic'].indexOf(saved.decor.dustMode) !== -1) { decorExtras.dustMode = saved.decor.dustMode; }
                decorExtras.exposure = num(saved.decor.exposure, 0.55, 1.45, decorExtras.exposure);
                if (['night', 'sunset', 'day', 'aurora'].indexOf(saved.decor.skyline) !== -1) { decorExtras.skyline = saved.decor.skyline; }
                decorExtras.hearthIntensity = num(saved.decor.hearthIntensity, 0.4, 1.6, decorExtras.hearthIntensity);
                if (typeof saved.decor.tickerText === 'string') {
                    const tClean = saved.decor.tickerText.trim().slice(0, 32);
                    const oldDefaults = ['PAW: SECURE!', 'PAW: SECURE!  CRITTERS HQ  Z', 'PAW: SECURE!  CRITTERS HQ  ZERO', 'PAW: SECURE!  CRITTERS HQ  ZERO TRUST!'];
                    decorExtras.tickerText = (!tClean || oldDefaults.indexOf(tClean) !== -1 || tClean === 'CYBERCRITTERS SECURE YOUR PA')
                        ? 'CYBERCRITTERS SECURE YOUR PAW!'
                        : tClean;
                }
                if (typeof saved.decor.tickerColor === 'string') { decorExtras.tickerColor = saved.decor.tickerColor; }
                if (['patrol', 'pause', 'turbo'].indexOf(saved.decor.roverMode) !== -1) { decorExtras.roverMode = saved.decor.roverMode; }
                if (['patrol', 'hover', 'turbo'].indexOf(saved.decor.droneMode) !== -1) { decorExtras.droneMode = saved.decor.droneMode; }
            }

            // Boombox.
            if (saved.music && typeof saved.music === 'object') {
                musicVolume = num(saved.music.volume, 0, 1, musicVolume);
                musicShuffle = saved.music.shuffle === true;
                const idx = num(saved.music.track, 0, 9999, 0);
                if (idx < SYNTH_TRACKS.length) { currentTrackIndex = idx; }
            }
        }

        let cribSavedTheme = '';

        function saveCribProgress() {
            if (!cribSaveReady) { return; }
            try {
                window.localStorage.setItem(CRIB_SAVE_KEY, JSON.stringify({
                    bitz: state.bitz,
                    level: state.level,
                    xp: state.xp,
                    hunger: state.hunger,
                    energy: state.energy,
                    happy: state.happy,
                    crtEnabled: state.crtEnabled,
                    fireplaceOn: state.fireplaceOn,
                    activeCritterId: state.activeCritterId,
                    unlocked: CRITTER_DB.filter(function (c) { return c.unlocked; })
                                        .map(function (c) { return c.id; }),
                    roomTheme: cribSavedTheme,
                    floorGlow: cribSavedFloorGlow,
                    claimed: Object.keys(claimedRewards),
                    deck: {
                        score: deckScore,
                        bestStreak: deckBestStreak,
                        answered: deckAnswered,
                        correct: deckCorrect
                    },
                    rgb: {
                        mode: rgbSavedConfig.mode,
                        brightness: rgbSavedConfig.brightness,
                        hue: rgbSavedConfig.hue,
                        speed: rgbSavedConfig.speed
                    },
                    decor: Object.assign({}, decorExtras),
                    music: {
                        track: currentTrackIndex,
                        volume: musicVolume,
                        shuffle: musicShuffle
                    },
                    train: {
                        running: trainSavedConfig.running,
                        speed: trainSavedConfig.speed,
                        sound: trainSavedConfig.sound
                    }
                }));
            } catch (e) {
                // Private windows and blocked storage are fine; the crib just
                // stops remembering rather than breaking.
            }
        }

        // -----------------------------------------------------------------
        // 5. ORB RUNNER (now integrated directly inside #cyber-arcade in arcade.js)
        // Legacy helpers forward to CyberArcade so stale callers still work.
        // -----------------------------------------------------------------
        function setArcadeDir() {}
        function setArcadeMove() {}
        function startArcadeGame() {
            if (typeof window.openCyberArcadeGame === 'function') window.openCyberArcadeGame('classic');
            else if (typeof window.openCyberArcade === 'function') window.openCyberArcade();
        }
        function closeArcadeWindow() {
            if (window.CyberArcade && typeof window.CyberArcade.close === 'function') window.CyberArcade.close();
        }

        // -----------------------------------------------------------------
        // 6. ROOM DECOR CUSTOMIZER & TERMINAL COMMANDS
        // -----------------------------------------------------------------
        /* The five room looks. The 2D SVG room these used to recolour is gone,
           so this now only drives the real 3D scene, which TINTS the existing
           wood and fabric materials rather than replacing their textures. */
        const ROOM_THEMES = [
            { id: 'wood',   label: 'Cozy Cyber-Wood' },
            { id: 'cyber',  label: 'Y2K Cyber Violet' },
            { id: 'matrix', label: 'Matrix Hacker' },
            { id: 'sunset', label: 'Neon Sunset' },
            { id: 'ice',    label: 'Arctic Noir' }
        ];

        function setRoomTheme(theme) {
            if (!ROOM_THEMES.some(function (t) { return t.id === theme; })) { return; }
            playSfx('click');
            cribSavedTheme = theme;
            saveCribProgress();
            if (window.setCrib3DTheme) { window.setCrib3DTheme(theme); }
            syncDecorStudioUI();
            const entry = ROOM_THEMES.find(function (t) { return t.id === theme; });
            cribFeedback('Room theme: ' + (entry ? entry.label : theme));
        }

        function setFloorStroke(color) {
            const val = String(color || 'off').toLowerCase();
            if (window.setCrib3DFloorGlow) { window.setCrib3DFloorGlow(val); }
            playSfx('click');
            cribSavedFloorGlow = val;
            syncDecorStudioUI();
            saveCribProgress();
            cribFeedback('Floor ring glow: ' + (val === 'off' ? 'OFF' : val.toUpperCase()));
        }
        let cribSavedFloorGlow = '#00f3ff';

        const DECOR_DEFAULTS = {
            rugColor: '#4a2d55',
            stringMode: 'trio',
            dustMode: 'soft',
            exposure: 1.0,
            skyline: 'night',
            hearthIntensity: 1.0,
            tickerText: 'CYBERCRITTERS SECURE YOUR PAW!',
            tickerColor: '#39ff14',
            roverMode: 'patrol',
            droneMode: 'patrol'
        };
        const decorExtras = Object.assign({}, DECOR_DEFAULTS);
        const THEME_REV_ALIAS = { cozy: 'wood', neon: 'cyber', matrix: 'matrix', sunset: 'sunset', noir: 'ice' };

        function hslToHex(h, s, l) {
            const a = s * Math.min(l, 1 - l);
            const f = function (n) {
                const k = (n + h * 12) % 12;
                const col = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
                return Math.round(255 * col).toString(16).padStart(2, '0');
            };
            return '#' + f(0) + f(8) + f(4);
        }

        function setDecorTab(tab) {
            ['lights', 'vibe', 'movers'].forEach(function (name) {
                const panel = document.getElementById('decorTab-' + name);
                if (panel) panel.classList.toggle('hidden', name !== tab);
            });
            document.querySelectorAll('[data-decor-tab]').forEach(function (btn) {
                btn.classList.toggle('is-active-cyan', btn.getAttribute('data-decor-tab') === tab);
            });
            playSfx('click');
        }

        function applyDecorExtras() {
            if (window.setCrib3DRugColor) window.setCrib3DRugColor(decorExtras.rugColor);
            if (window.setCrib3DStringLights) window.setCrib3DStringLights(decorExtras.stringMode);
            if (window.setCrib3DDustMotes) window.setCrib3DDustMotes(decorExtras.dustMode);
            if (window.setCrib3DExposure) window.setCrib3DExposure(decorExtras.exposure);
            if (window.setCrib3DSkyline) window.setCrib3DSkyline(decorExtras.skyline);
            if (window.setCrib3DHearthIntensity) window.setCrib3DHearthIntensity(decorExtras.hearthIntensity);
            if (window.setCrib3DTicker) window.setCrib3DTicker({ text: decorExtras.tickerText, color: decorExtras.tickerColor });
            if (window.setCrib3DRoverMode) window.setCrib3DRoverMode(decorExtras.roverMode);
            if (window.setCrib3DDroneMode) window.setCrib3DDroneMode(decorExtras.droneMode);
        }

        function setStringLightsMode(mode) {
            decorExtras.stringMode = mode;
            if (window.setCrib3DStringLights) window.setCrib3DStringLights(mode);
            playSfx('click');
            syncDecorStudioUI();
            saveCribProgress();
            cribFeedback('String lights: ' + mode.toUpperCase());
        }

        function setRugColor(hex) {
            decorExtras.rugColor = hex;
            if (window.setCrib3DRugColor) window.setCrib3DRugColor(hex);
            playSfx('click');
            syncDecorStudioUI();
            saveCribProgress();
            cribFeedback('Area rug color updated');
        }

        function setDustMotesMode(mode) {
            decorExtras.dustMode = mode;
            if (window.setCrib3DDustMotes) window.setCrib3DDustMotes(mode);
            playSfx('click');
            syncDecorStudioUI();
            saveCribProgress();
            cribFeedback('Ambient dust motes: ' + mode.toUpperCase());
        }

        function setRoomExposure(val) {
            decorExtras.exposure = Math.max(0.55, Math.min(1.45, Number(val) || 1));
            if (window.setCrib3DExposure) window.setCrib3DExposure(decorExtras.exposure);
            syncDecorStudioUI();
            saveCribProgress();
        }

        function setSkylineMode(mode) {
            decorExtras.skyline = mode;
            if (window.setCrib3DSkyline) window.setCrib3DSkyline(mode);
            playSfx('click');
            syncDecorStudioUI();
            saveCribProgress();
            cribFeedback('Window view: ' + mode.toUpperCase());
        }

        function setHearthMode(mode) {
            if (mode === 'off') {
                state.fireplaceOn = false;
                if (window.setFireplace3D) window.setFireplace3D(false);
                playSfx('click');
                cribFeedback('Electric hearth: OFF');
            } else {
                state.fireplaceOn = true;
                decorExtras.hearthIntensity = mode === 'roar' ? 1.45 : 0.95;
                if (window.setFireplace3D) window.setFireplace3D(true);
                if (window.setCrib3DHearthIntensity) window.setCrib3DHearthIntensity(decorExtras.hearthIntensity);
                playSfx('powerup');
                cribFeedback('Electric hearth: ' + (mode === 'roar' ? 'ROARING' : 'COZY'));
            }
            syncDecorStudioUI();
            saveCribProgress();
        }

        function applyTickerMessage() {
            const inp = document.getElementById('decorTickerInput');
            const val = inp ? inp.value.trim().slice(0, 32) : '';
            decorExtras.tickerText = val || 'CYBERCRITTERS SECURE YOUR PAW!';
            if (window.setCrib3DTicker) window.setCrib3DTicker({ text: decorExtras.tickerText });
            playSfx('powerup');
            syncDecorStudioUI();
            saveCribProgress();
            cribFeedback('LED ticker updated: ' + decorExtras.tickerText.toUpperCase());
        }

        function setTickerColor(col) {
            decorExtras.tickerColor = col;
            if (window.setCrib3DTicker) window.setCrib3DTicker({ color: col });
            playSfx('click');
            syncDecorStudioUI();
            saveCribProgress();
        }

        function setRoverMode(mode) {
            if (mode === 'scan') {
                if (window.setCrib3DRoverMode) window.setCrib3DRoverMode('scan');
                playSfx('powerup');
                cribFeedback('Cyber-Rover LIDAR sweep started');
                return;
            }
            decorExtras.roverMode = mode;
            if (window.setCrib3DRoverMode) window.setCrib3DRoverMode(mode);
            playSfx('click');
            syncDecorStudioUI();
            saveCribProgress();
            cribFeedback('Cyber-Rover: ' + mode.toUpperCase());
        }

        function setDroneMode(mode) {
            if (mode === 'scan') {
                if (window.setCrib3DDroneMode) window.setCrib3DDroneMode('scan');
                playSfx('powerup');
                cribFeedback('Security Drone scan started');
                return;
            }
            decorExtras.droneMode = mode;
            if (window.setCrib3DDroneMode) window.setCrib3DDroneMode(mode);
            playSfx('click');
            syncDecorStudioUI();
            saveCribProgress();
            cribFeedback('Security Drone: ' + mode.toUpperCase());
        }

        function randomizeDecor() {
            const themes = ['wood', 'cyber', 'matrix', 'sunset', 'ice'];
            const modes = ['cycle', 'wave', 'breathe', 'static'];
            const floors = ['#f59e0b', '#00f3ff', '#39ff14', '#ff2d78', '#b36bff'];
            const rugs = ['#4a2d55', '#1d2f4d', '#1d4736', '#5c1f33', '#2d3138', '#6b3328'];
            const skies = ['night', 'sunset', 'day', 'aurora'];
            const strings = ['warm', 'trio', 'rgb'];
            const motes = ['soft', 'magic'];
            const pick = function (arr) { return arr[Math.floor(Math.random() * arr.length)]; };
            cribSavedTheme = pick(themes);
            cribSavedFloorGlow = pick(floors);
            rgbSavedConfig.mode = pick(modes);
            rgbSavedConfig.hue = Number(Math.random().toFixed(2));
            rgbSavedConfig.brightness = Number((0.75 + Math.random() * 0.65).toFixed(2));
            rgbSavedConfig.speed = Number((0.06 + Math.random() * 0.2).toFixed(2));
            decorExtras.rugColor = pick(rugs);
            decorExtras.skyline = pick(skies);
            decorExtras.stringMode = pick(strings);
            decorExtras.dustMode = pick(motes);
            if (window.setCrib3DTheme) window.setCrib3DTheme(cribSavedTheme);
            if (window.setCrib3DFloorGlow) window.setCrib3DFloorGlow(cribSavedFloorGlow);
            applyRgbConfig();
            applyDecorExtras();
            syncDecorStudioUI();
            saveCribProgress();
            playSfx('powerup');
            cribFeedback('Randomized crib vibe!');
        }

        function resetDecorDefaults() {
            cribSavedTheme = 'wood';
            cribSavedFloorGlow = '#00f3ff';
            rgbSavedConfig.mode = 'cycle';
            rgbSavedConfig.brightness = 1.0;
            rgbSavedConfig.hue = 0.52;
            rgbSavedConfig.speed = 0.11;
            Object.assign(decorExtras, DECOR_DEFAULTS);
            state.fireplaceOn = true;
            trainSavedConfig.running = true;
            trainSavedConfig.speed = 'cruise';
            trainSavedConfig.sound = true;
            if (window.setCrib3DTheme) window.setCrib3DTheme('wood');
            if (window.setCrib3DFloorGlow) window.setCrib3DFloorGlow('#00f3ff');
            if (window.setFireplace3D) window.setFireplace3D(true);
            applyRgbConfig();
            applyTrainConfig();
            applyDecorExtras();
            syncDecorStudioUI();
            saveCribProgress();
            playSfx('click');
            cribFeedback('Decor studio reset to defaults');
        }

        // -----------------------------------------------------------------
        // 6B. INTERACTIVE GAMER & CYBER ROOM ACCESSORIES
        // -----------------------------------------------------------------
        let nanoleafPaletteIdx = 0;

        /* Presets for the room's single RGB controller (crib3d.js owns the
           materials and the animation; this only chooses a mode and a hue).
           hue is 0..1 around the colour wheel, matching setCrib3DRGB. */
        const NANOLEAF_PALETTES = [
            { name: 'LASER CYAN CYCLE', mode: 'cycle',  hue: 0.52, speed: 0.11 },
            { name: 'ACID LIME WAVE',   mode: 'wave',   hue: 0.28, speed: 0.16 },
            { name: 'HOT MAGENTA',      mode: 'static', hue: 0.90, speed: 0.11 },
            { name: 'ARCTIC BLUE WAVE', mode: 'wave',   hue: 0.58, speed: 0.08 }
        ];

        /* Mirrors the live RGB rig so the choice survives a reload. Saved in
           the one crib save object, not a key of its own. */
        const rgbSavedConfig = { mode: 'cycle', brightness: 1.0, hue: 0.52, speed: 0.11 };

        /* Pushes the saved RGB values into the real room and repaints the
           Decor Studio controls to match. */
        function applyRgbConfig() {
            if (window.setCrib3DRGB) {
                window.setCrib3DRGB({
                    mode: rgbSavedConfig.mode,
                    brightness: rgbSavedConfig.brightness,
                    hue: rgbSavedConfig.hue,
                    speed: rgbSavedConfig.speed
                });
            }
            syncDecorStudioUI();
        }

        /* ---------------------------------------------------------------
           PACKET EXPRESS CEILING TRAIN

           crib3d.js owns the railway and its animation; these only pass the
           visitor's choices through and remember them in the one crib save.
           --------------------------------------------------------------- */
        const trainSavedConfig = { running: true, speed: 'cruise', sound: true };

        function applyTrainConfig() {
            if (window.setCrib3DTrain) {
                window.setCrib3DTrain({
                    running: trainSavedConfig.running,
                    speed: trainSavedConfig.speed,
                    sound: trainSavedConfig.sound
                });
            }
            syncTrainUI();
        }

        function toggleTrainSound() {
            trainSavedConfig.sound = !trainSavedConfig.sound;
            playSfx('click');
            applyTrainConfig();
            saveCribProgress();
            cribFeedback('Packet Express audio ' + (trainSavedConfig.sound ? 'ON' : 'MUTED'));
        }

        function syncTrainSoundFrom3D(enabled) {
            trainSavedConfig.sound = !!enabled;
            syncTrainUI();
            saveCribProgress();
        }
        window.syncTrainSoundFrom3D = syncTrainSoundFrom3D;

        function toggleTrain() {
            trainSavedConfig.running = !trainSavedConfig.running;
            playSfx('click');
            applyTrainConfig();
            saveCribProgress();
            cribFeedback('Packet Express ' + (trainSavedConfig.running ? 'departing' : 'held at the station'));
        }

        function setTrainSpeed(mode) {
            if (['scenic', 'cruise', 'fast', 'hyper'].indexOf(mode) === -1) { return; }
            trainSavedConfig.speed = mode;
            trainSavedConfig.running = true;
            playSfx('click');
            applyTrainConfig();
            saveCribProgress();
            cribFeedback('Train speed: ' + mode.toUpperCase());
        }

        function syncTrainFrom3D(running, speed) {
            trainSavedConfig.running = !!running;
            if (['scenic', 'cruise', 'fast', 'hyper'].indexOf(speed) !== -1) {
                trainSavedConfig.speed = speed;
            }
            syncTrainUI();
            saveCribProgress();
        }
        window.syncTrainFrom3D = syncTrainFrom3D;

        function soundTrainWhistle() {
            if (window.setCrib3DTrain) { window.setCrib3DTrain({ whistle: true }); }
            else if (trainSavedConfig.sound) { playSfx('whistle'); }
        }

        /* Paid once, like every other one-off in the crib. Blowing the
           whistle again is free, and still fun. */
        /* First visit to the pinball table pays once, like every other
           discovery in the crib. Playing it pays through the arcade's own
           capped reward, not this. */
        /* ---------------------------------------------------------------
           ELECTRONICS & CYBERSECURITY WORKBENCH

           Six tools behind one window. PCB and SOLDER are real activities
           you can succeed or fail at; SCOPE and LOGIC are live simulated
           instrument displays; PI CLUSTER and RF TOOL are educational
           panels. Nothing here touches real hardware or any radio.
           --------------------------------------------------------------- */
        let benchTab = 'pcb';
        let benchRaf = null;
        let benchT = 0;
        let benchLast = 0;

        // --- PCB: connect each component to the correct pad
        const PCB_PUZZLE = [
            { from: 'MCU',      to: 'CRYSTAL',  hint: 'The clock source a microcontroller counts time from' },
            { from: 'REGULATOR',to: 'CAPACITOR',hint: 'Smooths the ripple on a regulated supply rail' },
            { from: 'UART',     to: 'HEADER',   hint: 'Where a serial console is broken out for debugging' }
        ];
        let pcbPicked = null, pcbSolved = [], pcbWrong = 0;

        // --- SOLDER: hold the iron on each joint for the right dwell
        let solderJoints = [], solderActive = -1, solderHeat = 0, solderDone = 0, solderStart = 0;

        function openWorkshopBench() {
            openWindow('win-bench');
            setBenchTab(benchTab);
            if (window.claimWorkshopVisit) { window.claimWorkshopVisit(); }
        }

        function setBenchTab(tab) {
            benchTab = tab;
            playSfx('click');
            document.querySelectorAll('[data-bench-tab]').forEach(function (b) {
                const on = b.getAttribute('data-bench-tab') === tab;
                b.classList.toggle('text-[#fff01f]', on);
                b.classList.toggle('border-[#fff01f]', on);
            });
            const title = document.getElementById('benchTitle');
            const body = document.getElementById('benchBody');
            const status = document.getElementById('benchStatus');
            const cv = document.getElementById('benchCanvas');
            if (!title || !body || !cv) { return; }
            body.textContent = '';
            status.textContent = '';
            cv.style.display = 'block';

            if (tab === 'pcb') {
                title.textContent = 'PCB CHALLENGE — WIRE THE BOARD';
                pcbPicked = null; pcbSolved = []; pcbWrong = 0;
                renderPcb();
            } else if (tab === 'solder') {
                title.textContent = 'VIRTUAL SOLDERING — HOLD TO HEAT';
                solderJoints = [0, 1, 2].map(function (i) { return { x: 120 + i * 136, y: 120, done: false }; });
                solderActive = -1; solderHeat = 0; solderDone = 0;
                renderSolder();
            } else if (tab === 'scope') {
                title.textContent = 'OSCILLOSCOPE — SIMULATED TRACE';
                benchText(body, [
                    'A scope plots voltage against time. The repeating shape below is generated in this page from a sine and a cosine, not measured from a probe.',
                    'Engineers read period and amplitude off the grid to work out a signal’s frequency and strength.'
                ]);
            } else if (tab === 'logic') {
                title.textContent = 'LOGIC ANALYSER — FOUR SIMULATED CHANNELS';
                benchText(body, [
                    'A logic analyser records many digital lines at once and shows each as high or low over time.',
                    'The four traces below are a generated sample: a clock, a data line, a chip-select and an interrupt. Reading them together is how a bus protocol is decoded.'
                ]);
            } else if (tab === 'pi') {
                title.textContent = 'FOUR-NODE PI CLUSTER';
                cv.style.display = 'none';
                benchText(body, [
                    'Small single-board computers are cheap enough to own several, which makes them a good way to learn real infrastructure.',
                    'A cluster like this is typically used to practise container orchestration, run a local DNS sinkhole, host an intrusion-detection sensor, or keep an isolated lab network for testing.',
                    'Because each node is disposable, a mistake costs an SD card rather than a production outage — which is exactly why labs like this are a standard way into the field.'
                ]);
                status.textContent = 'Node status shown on the bench LEDs is simulated.';
            } else if (tab === 'rf') {
                title.textContent = 'RF MULTI-TOOL — LEARNING INTERFACE';
                cv.style.display = 'none';
                benchText(body, [
                    'This panel explains how wireless security is studied. It transmits nothing, receives nothing, and scans nothing.',
                    'Short-range radio protocols often trade security for battery life, so older garage remotes, doorbells and sensors may send a fixed code every time — a replay risk.',
                    'The defence is a rolling code, where each press derives a new value both sides can verify, so a captured transmission cannot be reused.',
                    'Testing radio equipment you do not own, or transmitting on licensed bands, is illegal in most countries. Learn on hardware you own, in a shielded setup.'
                ]);
                status.textContent = 'No radio hardware is accessed by this page.';
            }
            startBenchLoop();
        }

        function benchText(host, lines) {
            lines.forEach(function (t) {
                const p = document.createElement('p');
                p.textContent = t;
                host.appendChild(p);
            });
        }

        /* One shared rAF for whichever instrument is on screen, stopped as
           soon as the window closes. */
        function startBenchLoop() {
            if (benchRaf) { return; }
            benchLast = 0;
            const step = function () {
                const win = document.getElementById('win-bench');
                if (!win || win.classList.contains('hidden')) {
                    cancelAnimationFrame(benchRaf); benchRaf = null; return;
                }
                const now = performance.now();
                const dt = Math.min(0.1, benchLast ? (now - benchLast) / 1000 : 1 / 60);
                benchLast = now;
                benchT += dt;
                if (benchTab === 'scope') { drawBenchScope(); }
                else if (benchTab === 'logic') { drawBenchLogic(); }
                else if (benchTab === 'solder') { tickSolder(); }
                benchRaf = requestAnimationFrame(step);
            };
            benchRaf = requestAnimationFrame(step);
        }

        function benchCtx() {
            const cv = document.getElementById('benchCanvas');
            return cv ? cv.getContext('2d') : null;
        }

        function drawBenchGrid(x, w, h) {
            x.fillStyle = '#04120b'; x.fillRect(0, 0, w, h);
            x.strokeStyle = 'rgba(57,255,20,0.15)'; x.lineWidth = 1;
            for (let gx = 0; gx <= w; gx += 32) { x.beginPath(); x.moveTo(gx, 0); x.lineTo(gx, h); x.stroke(); }
            for (let gy = 0; gy <= h; gy += 25) { x.beginPath(); x.moveTo(0, gy); x.lineTo(w, gy); x.stroke(); }
        }

        function drawBenchScope() {
            const x = benchCtx(); if (!x) return;
            drawBenchGrid(x, 512, 200);
            x.strokeStyle = '#39ff14'; x.lineWidth = 2; x.beginPath();
            for (let p = 0; p <= 512; p += 2) {
                const y = 100 + Math.sin(p * 0.035 + benchT * 4) * 48 + Math.cos(p * 0.014 - benchT * 2) * 16;
                p === 0 ? x.moveTo(p, y) : x.lineTo(p, y);
            }
            x.stroke();
            x.fillStyle = '#7f8da6'; x.font = '12px monospace';
            x.fillText('SIMULATED — 1.0 kHz / 2.0 V per division', 10, 16);
        }

        function drawBenchLogic() {
            const x = benchCtx(); if (!x) return;
            drawBenchGrid(x, 512, 200);
            const names = ['CLK', 'DATA', 'CS', 'IRQ'];
            const period = [16, 32, 128, 96];
            names.forEach(function (nm, i) {
                const base = 40 + i * 42;
                x.strokeStyle = ['#7df9ff', '#b4ff5a', '#ffe14d', '#ff5fa2'][i];
                x.lineWidth = 2; x.beginPath();
                let prev = null;
                for (let p = 0; p <= 496; p += 4) {
                    const phase = Math.floor((p + benchT * 60) / period[i]) % 2;
                    const y = base - phase * 22;
                    if (prev === null) { x.moveTo(p + 14, y); }
                    else { if (y !== prev) { x.lineTo(p + 14, prev); } x.lineTo(p + 14, y); }
                    prev = y;
                }
                x.stroke();
                x.fillStyle = x.strokeStyle; x.font = 'bold 11px monospace';
                x.fillText(nm, 2, base + 4);
            });
            x.fillStyle = '#7f8da6'; x.font = '12px monospace';
            x.fillText('SIMULATED SAMPLE CAPTURE', 300, 16);
        }

        /* ---- PCB challenge ---- */
        function renderPcb() {
            const x = benchCtx(); if (!x) return;
            drawBenchGrid(x, 512, 200);
            x.fillStyle = '#7f8da6'; x.font = '12px monospace';
            x.fillText('Click a component, then the pad it belongs to.', 10, 16);
            PCB_PUZZLE.forEach(function (p, i) {
                const y = 50 + i * 48;
                const solved = pcbSolved.indexOf(i) !== -1;
                x.fillStyle = solved ? '#15803d' : (pcbPicked === i ? '#fff01f' : '#1d2336');
                x.fillRect(16, y - 14, 150, 28);
                x.strokeStyle = '#39ff14'; x.lineWidth = 1; x.strokeRect(16, y - 14, 150, 28);
                x.fillStyle = solved ? '#dffbe4' : (pcbPicked === i ? '#1b1b00' : '#cfe8d6');
                x.font = 'bold 13px monospace'; x.fillText(p.from, 26, y + 5);
                if (solved) {
                    x.strokeStyle = '#39ff14'; x.lineWidth = 2;
                    x.beginPath(); x.moveTo(166, y); x.lineTo(336, y); x.stroke();
                }
            });
            // pads in a shuffled-but-stable order
            const order = [1, 2, 0];
            order.forEach(function (pi, slot) {
                const y = 50 + slot * 48;
                const solved = pcbSolved.indexOf(pi) !== -1;
                x.fillStyle = solved ? '#15803d' : '#1d2336';
                x.fillRect(336, y - 14, 160, 28);
                x.strokeStyle = '#00f3ff'; x.lineWidth = 1; x.strokeRect(336, y - 14, 160, 28);
                x.fillStyle = solved ? '#dffbe4' : '#cfe8d6';
                x.font = 'bold 13px monospace'; x.fillText(PCB_PUZZLE[pi].to, 346, y + 5);
            });
            const st = document.getElementById('benchStatus');
            if (st) {
                st.textContent = pcbSolved.length === PCB_PUZZLE.length
                    ? 'Board complete — every component routed correctly.'
                    : (pcbPicked !== null ? 'Hint: ' + PCB_PUZZLE[pcbPicked].hint
                                          : pcbSolved.length + ' of ' + PCB_PUZZLE.length + ' routed.');
            }
        }

        function benchCanvasClick(ev) {
            const cv = document.getElementById('benchCanvas');
            if (!cv) { return; }
            const r = cv.getBoundingClientRect();
            const cx = (ev.clientX - r.left) * (512 / r.width);
            const cy = (ev.clientY - r.top) * (200 / r.height);
            if (benchTab === 'pcb') { pcbClick(cx, cy); }
            else if (benchTab === 'solder') { solderClick(cx, cy); }
        }

        function pcbClick(cx, cy) {
            const row = Math.round((cy - 50) / 48);
            if (row < 0 || row > 2) { return; }
            if (cx < 180) {
                if (pcbSolved.indexOf(row) !== -1) { return; }
                pcbPicked = row;
                playSfx('click');
            } else if (cx > 330 && pcbPicked !== null) {
                const order = [1, 2, 0];
                const padIdx = order[row];
                if (padIdx === pcbPicked) {
                    pcbSolved.push(pcbPicked);
                    pcbPicked = null;
                    playSfx('coin');
                    if (pcbSolved.length === PCB_PUZZLE.length && window.claimPcbSolved) {
                        window.claimPcbSolved();
                    }
                } else {
                    pcbWrong++;
                    pcbPicked = null;
                    playSfx('hit');
                }
            }
            renderPcb();
        }

        /* ---- virtual soldering ---- */
        function renderSolder() {
            const x = benchCtx(); if (!x) return;
            drawBenchGrid(x, 512, 200);
            x.fillStyle = '#7f8da6'; x.font = '12px monospace';
            x.fillText('Press and hold on a pad until the joint flows. Too long burns it.', 10, 16);
            solderJoints.forEach(function (j, i) {
                x.beginPath(); x.arc(j.x, j.y, 26, 0, Math.PI * 2);
                x.fillStyle = j.done === 'good' ? '#9fb4d4' : (j.done === 'burnt' ? '#5a3326' : '#2b3348');
                x.fill();
                x.strokeStyle = i === solderActive ? '#ff8200' : '#7f8da6';
                x.lineWidth = i === solderActive ? 3 : 1.5; x.stroke();
                if (i === solderActive && !j.done) {
                    x.fillStyle = solderHeat > 0.75 ? '#ff3300' : '#ffb45c';
                    x.fillRect(j.x - 26, j.y + 32, 52 * Math.min(1, solderHeat), 6);
                    x.strokeStyle = '#7f8da6'; x.strokeRect(j.x - 26, j.y + 32, 52, 6);
                }
                x.fillStyle = '#cfe8d6'; x.font = 'bold 11px monospace'; x.textAlign = 'center';
                x.fillText(j.done ? String(j.done).toUpperCase() : 'PAD ' + (i + 1), j.x, j.y + 4);
                x.textAlign = 'left';
            });
            const st = document.getElementById('benchStatus');
            if (st) {
                st.textContent = solderDone >= 3
                    ? 'All three joints flowed cleanly — nice work.'
                    : solderDone + ' of 3 clean joints. (Simulation only.)';
            }
        }

        function tickSolder() {
            if (solderActive < 0) { renderSolder(); return; }
            const j = solderJoints[solderActive];
            if (!j || j.done) { solderActive = -1; renderSolder(); return; }
            // Heat is derived from how long the pad has actually been held,
            // so the dwell is identical at 10fps and at 120fps.
            solderHeat = (performance.now() - solderStart) / 1000 / 1.1;
            if (solderHeat > 1.35) {
                j.done = 'burnt';
                solderActive = -1; solderHeat = 0;
                playSfx('hit');
            }
            renderSolder();
        }

        function solderClick(cx, cy) {
            for (let i = 0; i < solderJoints.length; i++) {
                const j = solderJoints[i];
                if (j.done) { continue; }
                if (Math.hypot(cx - j.x, cy - j.y) < 30) {
                    solderActive = i; solderHeat = 0; solderStart = performance.now();
                    return;
                }
            }
        }

        function solderRelease() {
            if (solderActive < 0) { return; }
            const j = solderJoints[solderActive];
            if (j && !j.done) {
                solderHeat = (performance.now() - solderStart) / 1000 / 1.1;
                if (solderHeat > 0.55 && solderHeat <= 1.35) {
                    j.done = 'good'; solderDone++;
                    playSfx('coin');
                    if (solderDone >= 3 && window.claimSolderDone) { window.claimSolderDone(); }
                } else {
                    j.done = false;
                    playSfx('hit');
                }
            }
            solderActive = -1; solderHeat = 0;
            renderSolder();
        }

        /* ---- rover report ---- */
        function openRoverReport() {
            openWindow('win-bench');
            setBenchTab('pi');
            const title = document.getElementById('benchTitle');
            const body = document.getElementById('benchBody');
            const st = document.getElementById('benchStatus');
            const cv = document.getElementById('benchCanvas');
            if (cv) { cv.style.display = 'none'; }
            if (title) { title.textContent = 'CYBER-ROVER — SIMULATED LIDAR SWEEP'; }
            if (body) {
                body.textContent = '';
                benchText(body, [
                    'The rover builds a picture of the room by timing how long light takes to bounce back from each direction, thousands of times a second. That gives a ring of distances — a point cloud.',
                    'Software then matches each new scan against the last one to work out how far the robot moved, and stitches the scans into a map. The same idea, called SLAM, is how vacuum robots and warehouse robots navigate.',
                    'Sensors can be fooled, which is why safety-critical robots combine several kinds — lidar, cameras, wheel odometry — and distrust any single one.',
                    'The distances below are generated by this page for illustration. The rover is a 3D model in your browser; nothing is being measured.'
                ]);
            }
            if (st) { st.textContent = 'Simulated point cloud — no sensor hardware is involved.'; }
            if (window.claimRoverScan) { window.claimRoverScan(); }
        }

        window.openWorkshopBench = openWorkshopBench;
        window.openRoverReport = openRoverReport;

        /* ---- one-off rewards, through the same ledger as everything else ---- */
        window.claimWorkshopVisit = function () {
            const paid = claimOnce('bench:firstopen', 10);
            if (paid) { cribFeedback('\u{1F527} Electronics bench powered up (+' + paid + ' BITZ)'); }
        };
        window.claimPcbSolved = function () {
            const paid = claimOnce('bench:pcb', 25);
            cribFeedback('✓ PCB routed correctly' + (paid ? ' (+' + paid + ' BITZ)' : ''));
        };
        window.claimSolderDone = function () {
            const paid = claimOnce('bench:solder', 25);
            cribFeedback('✓ Three clean solder joints' + (paid ? ' (+' + paid + ' BITZ)' : ''));
        };
        window.claimRoverScan = function () {
            const paid = claimOnce('rover:firstscan', 15);
            cribFeedback('\u{1F916} Rover sweep complete' + (paid ? ' (+' + paid + ' BITZ)' : ''));
        };
        window.claimPlushieSquish = function () {
            const paid = claimOnce('plushie:firstsquish', 10);
            playSfx('plush');
            cribFeedback('\u{1F9F8} Squish!' + (paid ? ' (+' + paid + ' BITZ)' : ''));
        };

        window.claimPinballVisit = function () {
            const paid = claimOnce('pinball:firstplay', 20);
            cribFeedback('\u25C9 CYBERBALL 2099 booting' + (paid ? ' (+' + paid + ' BITZ)' : ''));
        };

        window.claimSorryCodyVisit = function () {
            const paid = claimOnce('sorrycody:firstplay', 20);
            cribFeedback('\u{1F436} SORRY MR. CODY! booting' + (paid ? ' (+' + paid + ' BITZ)' : ''));
        };

        window.claimTrainWhistle = function () {
            const paid = claimOnce('train:firstwhistle', 15);
            cribFeedback('\u{1F682} PACKET EXPRESS \u2014 whistle sounded' + (paid ? ' (+' + paid + ' BITZ)' : ''));
        };

        function syncTrainUI() {
            const mphMap = { scenic: 22, cruise: 45, fast: 76, hyper: 110 };
            const badge = document.getElementById('trainRunBadge');
            if (badge) {
                badge.textContent = trainSavedConfig.running
                    ? ('RUN • ' + (mphMap[trainSavedConfig.speed] || 45) + ' MPH')
                    : 'HOLD • 0 MPH';
                badge.className = 'decor-label ' +
                    (trainSavedConfig.running ? 'text-[#39ff14]' : 'text-[#ff5da2]');
            }
            document.querySelectorAll('[data-train-speed]').forEach(function (b) {
                const on = b.getAttribute('data-train-speed') === trainSavedConfig.speed && trainSavedConfig.running;
                b.classList.toggle('is-active-gold', on);
            });
            const sndBtn = document.getElementById('trainSoundDecorBtn');
            if (sndBtn) {
                sndBtn.textContent = trainSavedConfig.sound ? '🔊 SOUND: ON' : '🔇 SOUND: OFF';
                sndBtn.setAttribute('aria-pressed', String(trainSavedConfig.sound));
                sndBtn.classList.toggle('is-active-gold', !trainSavedConfig.sound);
            }
        }

        function setRgbMode(mode) {
            playSfx('click');
            rgbSavedConfig.mode = mode;
            applyRgbConfig();
            saveCribProgress();
            cribFeedback('RGB lighting mode: ' + mode.toUpperCase());
        }

        function setRgbBrightness(value) {
            rgbSavedConfig.brightness = Math.max(0, Math.min(1.5, Number(value) || 0));
            applyRgbConfig();
            saveCribProgress();
        }

        function setRgbHue(value) {
            rgbSavedConfig.hue = Math.max(0, Math.min(1, Number(value) || 0));
            if (rgbSavedConfig.mode === 'off' || rgbSavedConfig.mode === 'cycle') {
                rgbSavedConfig.mode = 'static';
            }
            applyRgbConfig();
            saveCribProgress();
        }

        function setRgbSpeed(value) {
            rgbSavedConfig.speed = Math.max(0.02, Math.min(0.45, Number(value) || 0.11));
            applyRgbConfig();
            saveCribProgress();
        }

        function syncDecorStudioUI() {
            if (window.getCrib3DTheme) {
                const liveTheme = THEME_REV_ALIAS[window.getCrib3DTheme()];
                if (liveTheme) cribSavedTheme = liveTheme;
            }
            if (window.setCrib3DRGB) {
                const liveRgb = window.setCrib3DRGB();
                if (liveRgb && typeof liveRgb.mode === 'string') {
                    rgbSavedConfig.mode = liveRgb.mode;
                    if (typeof liveRgb.brightness === 'number') rgbSavedConfig.brightness = liveRgb.brightness;
                    if (typeof liveRgb.hue === 'number') rgbSavedConfig.hue = liveRgb.hue;
                    if (typeof liveRgb.speed === 'number') rgbSavedConfig.speed = liveRgb.speed;
                }
            }
            if (window.getCrib3DFloorGlow) {
                const liveFloor = window.getCrib3DFloorGlow();
                if (liveFloor) cribSavedFloorGlow = String(liveFloor).toLowerCase();
            }

            const b = document.getElementById('rgbBrightness');
            const h = document.getElementById('rgbHue');
            const sp = document.getElementById('rgbSpeed');
            const hDot = document.getElementById('rgbHueSwatch');
            const bLbl = document.getElementById('rgbBrightLabel');
            const spLbl = document.getElementById('rgbSpeedLabel');
            if (b && document.activeElement !== b) { b.value = String(rgbSavedConfig.brightness); }
            if (h && document.activeElement !== h) { h.value = String(rgbSavedConfig.hue); }
            if (sp && document.activeElement !== sp) { sp.value = String(rgbSavedConfig.speed); }
            if (hDot) { hDot.style.background = hslToHex(rgbSavedConfig.hue, 1.0, 0.55); }
            if (bLbl) { bLbl.textContent = Math.round(rgbSavedConfig.brightness * 100) + '%'; }
            if (spLbl) { spLbl.textContent = Math.round((rgbSavedConfig.speed / 0.4) * 100) + '%'; }

            document.querySelectorAll('[data-rgb-mode]').forEach(function (btn) {
                btn.classList.toggle('is-active-lime', btn.getAttribute('data-rgb-mode') === rgbSavedConfig.mode);
            });
            const label = document.getElementById('rgbModeLabel');
            if (label) { label.textContent = rgbSavedConfig.mode.toUpperCase(); }

            document.querySelectorAll('[data-theme-id]').forEach(function (btn) {
                btn.classList.toggle('is-active-gold', btn.getAttribute('data-theme-id') === (cribSavedTheme || 'wood'));
            });
            document.querySelectorAll('[data-floor-glow]').forEach(function (btn) {
                const val = btn.getAttribute('data-floor-glow').toLowerCase();
                const on = val === (cribSavedFloorGlow || '#00f3ff').toLowerCase();
                if (val === 'off') btn.classList.toggle('is-active-pink', on);
                else btn.classList.toggle('is-active-swatch', on);
            });
            document.querySelectorAll('[data-string-mode]').forEach(function (btn) {
                btn.classList.toggle('is-active-amber', btn.getAttribute('data-string-mode') === decorExtras.stringMode);
            });
            document.querySelectorAll('[data-rug-color]').forEach(function (btn) {
                btn.classList.toggle('is-active-swatch', btn.getAttribute('data-rug-color').toLowerCase() === decorExtras.rugColor.toLowerCase());
            });
            document.querySelectorAll('[data-dust-mode]').forEach(function (btn) {
                btn.classList.toggle('is-active-cyan', btn.getAttribute('data-dust-mode') === decorExtras.dustMode);
            });
            document.querySelectorAll('[data-skyline-mode]').forEach(function (btn) {
                btn.classList.toggle('is-active-gold', btn.getAttribute('data-skyline-mode') === decorExtras.skyline);
            });
            const hearthCur = !state.fireplaceOn ? 'off' : (decorExtras.hearthIntensity >= 1.25 ? 'roar' : 'cozy');
            document.querySelectorAll('[data-hearth-mode]').forEach(function (btn) {
                btn.classList.toggle('is-active-orange', btn.getAttribute('data-hearth-mode') === hearthCur);
            });
            const expSlider = document.getElementById('roomExposureSlider');
            const expLabel = document.getElementById('roomExposureLabel');
            if (expSlider && document.activeElement !== expSlider) { expSlider.value = String(decorExtras.exposure); }
            if (expLabel) { expLabel.textContent = Math.round(decorExtras.exposure * 100) + '%'; }

            const tickInp = document.getElementById('decorTickerInput');
            if (tickInp && document.activeElement !== tickInp) { tickInp.value = decorExtras.tickerText; }
            document.querySelectorAll('[data-ticker-color]').forEach(function (btn) {
                btn.classList.toggle('is-active-swatch', btn.getAttribute('data-ticker-color').toLowerCase() === decorExtras.tickerColor.toLowerCase());
            });
            document.querySelectorAll('[data-rover-mode]').forEach(function (btn) {
                btn.classList.toggle('is-active-lime', btn.getAttribute('data-rover-mode') === decorExtras.roverMode);
            });
            document.querySelectorAll('[data-drone-mode]').forEach(function (btn) {
                btn.classList.toggle('is-active-pink', btn.getAttribute('data-drone-mode') === decorExtras.droneMode);
            });
            const picker = document.getElementById('accentPicker');
            const pickerLbl = document.getElementById('accentHexLabel');
            if (picker && /^#[0-9a-f]{6}$/i.test(cribSavedFloorGlow)) {
                picker.value = cribSavedFloorGlow;
                if (pickerLbl) pickerLbl.textContent = cribSavedFloorGlow.toUpperCase();
            }
            syncTrainUI();
        }

        function initDecorStudioBindings() {
            const win = document.getElementById('win-decor');
            if (!win || win.dataset.decorBound) return;
            win.dataset.decorBound = '1';
            win.addEventListener('click', function (ev) {
                const t = ev.target && ev.target.closest ? ev.target.closest('button') : null;
                if (!t || !win.contains(t)) return;
                if (t.dataset.decorTab) setDecorTab(t.dataset.decorTab);
                else if (t.dataset.themeId) setRoomTheme(t.dataset.themeId);
                else if (t.dataset.rgbMode) setRgbMode(t.dataset.rgbMode);
                else if (t.dataset.floorGlow) setFloorStroke(t.dataset.floorGlow);
                else if (t.dataset.stringMode) setStringLightsMode(t.dataset.stringMode);
                else if (t.dataset.skylineMode) setSkylineMode(t.dataset.skylineMode);
                else if (t.dataset.rugColor) setRugColor(t.dataset.rugColor);
                else if (t.dataset.hearthMode) setHearthMode(t.dataset.hearthMode);
                else if (t.dataset.dustMode) setDustMotesMode(t.dataset.dustMode);
                else if (t.dataset.tickerColor) setTickerColor(t.dataset.tickerColor);
                else if (t.dataset.trainSpeed) setTrainSpeed(t.dataset.trainSpeed);
                else if (t.dataset.roverMode) setRoverMode(t.dataset.roverMode);
                else if (t.dataset.droneMode) setDroneMode(t.dataset.droneMode);
                else if (t.dataset.decorAction === 'train-toggle') toggleTrain();
                else if (t.dataset.decorAction === 'train-sound') toggleTrainSound();
                else if (t.dataset.decorAction === 'train-whistle') soundTrainWhistle();
                else if (t.dataset.decorAction === 'train-cab') { window.crib3dFocusView && window.crib3dFocusView('train'); }
                else if (t.dataset.decorAction === 'ticker-set') applyTickerMessage();
                else if (t.dataset.decorAction === 'rover-scan') setRoverMode('scan');
                else if (t.dataset.decorAction === 'drone-scan') setDroneMode('scan');
                else if (t.dataset.decorAction === 'randomize') randomizeDecor();
                else if (t.dataset.decorAction === 'reset') resetDecorDefaults();
            });
            const bindInput = function (id, fn) {
                const el = document.getElementById(id);
                if (el) el.addEventListener('input', function () { fn(el.value); });
            };
            bindInput('rgbHue', setRgbHue);
            bindInput('rgbBrightness', setRgbBrightness);
            bindInput('rgbSpeed', setRgbSpeed);
            bindInput('roomExposureSlider', setRoomExposure);
            const tickInp = document.getElementById('decorTickerInput');
            if (tickInp) tickInp.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') applyTickerMessage(); });
        }
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', initDecorStudioBindings);
        } else {
            initDecorStudioBindings();
        }

        /* The hex wall tiles live in the 3D room now, so this drives the real
           lighting rig through the one RGB controller crib3d.js owns instead
           of recolouring SVG polygons that no longer exist. */
        function cycleNanoleafColors() {
            playSfx('powerup');
            nanoleafPaletteIdx = (nanoleafPaletteIdx + 1) % NANOLEAF_PALETTES.length;
            const preset = NANOLEAF_PALETTES[nanoleafPaletteIdx];
            if (window.setCrib3DRGB) {
                window.setCrib3DRGB({ mode: preset.mode, hue: preset.hue, speed: preset.speed });
            }
            rgbSavedConfig.mode = preset.mode;
            rgbSavedConfig.hue = preset.hue;
            rgbSavedConfig.speed = preset.speed;
            saveCribProgress();
            syncDecorStudioUI();
            const paid = claimOnce('decor:rgbfirstsync', 5);
            cribFeedback('⬢ Hex wall + ceiling RGB set to ' + preset.name +
                         (paid ? ' (+5 BITZ)' : ''));
        }

        // -----------------------------------------------------------------
        // CYBER-DECK CHALLENGE
        //
        // A real quiz: the answer is checked, a wrong answer costs the streak,
        // and every question explains itself afterwards. Each question pays
        // out at most once ever (claimOnce), so replaying is for the streak
        // and the knowledge, not for farming BITZ.
        //
        // Every fact below is standard, verifiable security guidance. Nothing
        // here is invented, and nothing claims to inspect the visitor's own
        // machine or network.
        // -----------------------------------------------------------------
        const DECK_CHALLENGES = [
            {
                id: 'q-mfa', diff: 'EASY', topic: 'ACCOUNT SECURITY',
                q: 'Why does multi-factor authentication help even when your password has already leaked?',
                choices: [
                    'It changes your password automatically',
                    'Signing in needs a second, separate factor the attacker does not have',
                    'It hides your username from websites',
                    'It encrypts the whole hard drive'
                ],
                ans: 1,
                why: 'MFA adds a second independent step - a code, passkey or hardware key. A stolen password on its own is no longer enough to finish a sign-in.'
            },
            {
                id: 'q-phish-link', diff: 'EASY', topic: 'PHISHING',
                q: 'An email says your account will close today and links to "secure-login-verify.example.net". What is the strongest first move?',
                choices: [
                    'Click the link but type the password slowly',
                    'Reply asking whether the message is genuine',
                    'Ignore the link and open the service yourself from a bookmark or typed address',
                    'Forward it to everyone as a warning'
                ],
                ans: 2,
                why: 'Urgency plus a look-alike domain is the classic phishing pattern. Reaching the site through your own bookmark means the attacker never chooses where you land.'
            },
            {
                id: 'q-updates', diff: 'EASY', topic: 'PATCHING',
                q: 'What is the main security reason to install operating system and browser updates promptly?',
                choices: [
                    'They make the device run faster',
                    'They close known vulnerabilities that attackers already have exploits for',
                    'They free up disk space',
                    'They reset all your passwords'
                ],
                ans: 1,
                why: 'Once a patch ships, the flaw it fixes is public. Unpatched machines are the easiest targets because the exploit is already written.'
            },
            {
                id: 'q-pwmgr', diff: 'MEDIUM', topic: 'PASSWORDS',
                q: 'What is the biggest security benefit of a password manager?',
                choices: [
                    'It makes every password short enough to remember',
                    'It lets every account have a long, unique password so one breach cannot spread',
                    'It emails your passwords to you as a backup',
                    'It removes the need for any kind of login'
                ],
                ans: 1,
                why: 'Reused passwords let one breached site unlock the rest - credential stuffing. A manager makes unique, long passwords practical for every account.'
            },
            {
                id: 'q-https', diff: 'MEDIUM', topic: 'WEB SAFETY',
                q: 'A phishing site shows a padlock and a valid HTTPS certificate. What does that actually prove?',
                choices: [
                    'The site is owned by a trustworthy company',
                    'Only that traffic to that domain is encrypted - not that the domain is honest',
                    'The site has been checked for malware',
                    'The site cannot collect your password'
                ],
                ans: 1,
                why: 'Certificates are cheap and automated. HTTPS protects the data in transit; it says nothing about who is on the other end. Always read the domain itself.'
            },
            {
                id: 'q-wifi', diff: 'MEDIUM', topic: 'NETWORKS',
                q: 'On untrusted public Wi-Fi, which habit reduces risk the most?',
                choices: [
                    'Turning the screen brightness down',
                    'Using HTTPS sites and a trusted VPN, and avoiding admin tasks',
                    'Renaming your device to something anonymous',
                    'Switching the Wi-Fi channel'
                ],
                ans: 1,
                why: 'Shared networks let others see traffic patterns and attempt interception. Encryption in transit plus leaving sensitive admin work for a trusted network is what actually helps.'
            },
            {
                id: 'q-backup', diff: 'MEDIUM', topic: 'RANSOMWARE',
                q: 'Which backup arrangement best survives a ransomware attack?',
                choices: [
                    'A second folder on the same drive',
                    'A permanently connected external disk',
                    'An offline or versioned copy the live machine cannot silently overwrite',
                    'Keeping the files open in a cloud editor'
                ],
                ans: 2,
                why: 'Ransomware encrypts everything it can reach, including attached drives and synced folders. A copy that is offline, immutable or versioned is the one that comes back.'
            },
            {
                id: 'q-social', diff: 'HARD', topic: 'SOCIAL ENGINEERING',
                q: 'Someone calls claiming to be IT, knows your manager’s name, and asks for the code just sent to your phone. What is happening?',
                choices: [
                    'A routine support check - internal staff may ask for codes',
                    'An MFA-fatigue or real-time phishing attempt; one-time codes are never given to callers',
                    'A test that you should pass by reading only half the code',
                    'A wrong number'
                ],
                ans: 1,
                why: 'Knowing public details is easy and builds false trust. A one-time code is the second factor itself - legitimate support never needs it. Hang up and call back on a known number.'
            },
            {
                id: 'q-lateral', diff: 'HARD', topic: 'DEFENCE IN DEPTH',
                q: 'Why do defenders segment a network instead of relying on one strong perimeter firewall?',
                choices: [
                    'Segmentation makes the internet connection faster',
                    'So one compromised machine cannot freely reach everything else',
                    'Because firewalls expire after a year',
                    'To avoid needing passwords inside the network'
                ],
                ans: 1,
                why: 'Attackers expect to get one foothold. Segmentation and least privilege limit lateral movement, turning a single compromise into a contained one.'
            },
            {
                id: 'q-leastpriv', diff: 'HARD', topic: 'ACCESS CONTROL',
                q: 'What does the principle of least privilege mean in practice?',
                choices: [
                    'Everyone shares one administrator account for simplicity',
                    'Each account and process gets only the access its job needs, and no more',
                    'Privileges are granted once and never reviewed',
                    'Only the newest employees get restricted accounts'
                ],
                ans: 1,
                why: 'Least privilege shrinks the blast radius of any single mistake or compromise, and it is why daily work should not happen in an administrator account.'
            }
        ];

        let deckCurrent = null;
        let deckAsked = [];
        let deckScore = 0;
        let deckStreak = 0;
        let deckBestStreak = 0;
        let deckAnswered = 0;
        let deckCorrect = 0;
        let deckLocked = false;
        const DECK_PAYOUT = { EASY: 10, MEDIUM: 20, HARD: 30 };

        function deckPickQuestion() {
            // Work through the bank before repeating anything.
            let pool = DECK_CHALLENGES.filter(function (c) { return deckAsked.indexOf(c.id) === -1; });
            if (!pool.length) { deckAsked = []; pool = DECK_CHALLENGES.slice(); }
            return pool[Math.floor(Math.random() * pool.length)];
        }

        function startDeckChallenge() {
            deckCurrent = deckPickQuestion();
            deckAsked.push(deckCurrent.id);
            deckLocked = false;
            renderDeckChallenge();
        }

        function renderDeckChallenge() {
            const host = document.getElementById('deckQuestionHost');
            const choicesEl = document.getElementById('deckChoices');
            const why = document.getElementById('deckWhy');
            const next = document.getElementById('deckNextBtn');
            if (!host || !choicesEl) { return; }

            const c = deckCurrent;
            host.textContent = '';

            const meta = document.createElement('div');
            meta.className = 'flex items-center justify-between gap-2 mb-2';
            const diff = document.createElement('span');
            const diffColour = c.diff === 'EASY' ? 'text-[#39ff14] border-[#39ff14]'
                             : c.diff === 'MEDIUM' ? 'text-[#fff01f] border-[#fff01f]'
                             : 'text-[#ff5da2] border-[#ff5da2]';
            diff.className = 'font-pixel text-[8px] px-1.5 py-0.5 border rounded ' + diffColour;
            diff.textContent = c.diff;
            const topic = document.createElement('span');
            topic.className = 'font-pixel text-[8px] text-cyan-300';
            topic.textContent = c.topic;
            meta.appendChild(diff);
            meta.appendChild(topic);
            host.appendChild(meta);

            const qEl = document.createElement('p');
            qEl.className = 'text-sm text-cyan-100 leading-snug text-left';
            qEl.textContent = c.q;             // textContent: question text is never parsed as HTML
            host.appendChild(qEl);

            choicesEl.textContent = '';
            c.choices.forEach(function (label, i) {
                const b = document.createElement('button');
                b.type = 'button';
                b.className = 'deck-choice w-full text-left px-3 py-2 rounded bg-[#120b22] border border-purple-700 ' +
                              'text-xs text-gray-100 hover:bg-[#1d1436] hover:border-cyan-400 transition';
                b.textContent = String.fromCharCode(65 + i) + '.  ' + label;
                b.addEventListener('click', function () { answerDeckChallenge(i, b); });
                choicesEl.appendChild(b);
            });

            if (why) { why.classList.add('hidden'); why.textContent = ''; }
            if (next) { next.classList.add('hidden'); }
            updateDeckScoreboard('Select the best answer.');
        }

        function answerDeckChallenge(index, btn) {
            if (deckLocked || !deckCurrent) { return; }
            deckLocked = true;
            const c = deckCurrent;
            const right = index === c.ans;
            deckAnswered++;

            const buttons = document.querySelectorAll('#deckChoices .deck-choice');
            buttons.forEach(function (b, i) {
                b.disabled = true;
                b.classList.remove('hover:bg-[#1d1436]', 'hover:border-cyan-400');
                if (i === c.ans) {
                    b.classList.remove('border-purple-700');
                    b.classList.add('border-[#39ff14]', 'text-[#39ff14]', 'bg-[#04120b]');
                } else if (i === index) {
                    b.classList.remove('border-purple-700');
                    b.classList.add('border-[#ff0055]', 'text-[#ff8fb0]', 'bg-[#1a0610]');
                } else {
                    b.classList.add('opacity-50');
                }
            });

            let paid = 0;
            if (right) {
                deckCorrect++;
                deckStreak++;
                if (deckStreak > deckBestStreak) { deckBestStreak = deckStreak; }
                deckScore += DECK_PAYOUT[c.diff];
                // Each question pays once, ever. Replays still build the streak.
                paid = claimOnce('deck:' + c.id, DECK_PAYOUT[c.diff]);
                playSfx(paid ? 'coin' : 'click');
            } else {
                deckStreak = 0;
                playSfx('hit');
            }

            const why = document.getElementById('deckWhy');
            if (why) {
                why.textContent = '';
                const head = document.createElement('div');
                head.className = 'font-pixel text-[9px] mb-1 ' + (right ? 'text-[#39ff14]' : 'text-[#ff5da2]');
                head.textContent = right
                    ? (paid ? '✓ CORRECT  (+' + paid + ' BITZ)' : '✓ CORRECT  (already banked)')
                    : '✗ NOT QUITE';
                const body = document.createElement('div');
                body.className = 'text-xs text-gray-200 leading-snug';
                body.textContent = c.why;
                why.appendChild(head);
                why.appendChild(body);
                why.classList.remove('hidden');
            }

            const next = document.getElementById('deckNextBtn');
            if (next) { next.classList.remove('hidden'); }

            saveCribProgress();
            updateDeckScoreboard(right ? 'Nice work.' : 'Read the explanation, then try the next packet.');

            if (deckBestStreak >= 5) {
                const badge = document.getElementById('badgeDeck');
                if (badge) {
                    badge.classList.remove('opacity-60');
                    badge.classList.add('border-cyan-400');
                }
            }
        }

        function updateDeckScoreboard(status) {
            const set = function (id, value) {
                const el = document.getElementById(id);
                if (el) { el.textContent = value; }
            };
            set('deckScore', deckScore);
            set('deckStreak', deckStreak);
            set('deckBestStreak', deckBestStreak);
            set('deckAccuracy', deckAnswered ? Math.round((deckCorrect / deckAnswered) * 100) + '%' : '--');
            set('deckBanked', DECK_CHALLENGES.filter(function (c) {
                return hasClaimed('deck:' + c.id);
            }).length + ' / ' + DECK_CHALLENGES.length);
            if (status) { set('deckResultMsg', status); }
        }

        /* Clicking a gadget in the room. The vitals effects repeat -- feeding
           and resting your critter is the game -- but the BITZ bonus for each
           gadget is paid only the first time it is discovered, so holding a
           button down no longer mints currency. */
        function inspectGamerGear(itemType) {
            const toast = document.getElementById('petActionToast');
            const critter = CRITTER_DB.find(c => c.id === state.activeCritterId) || CRITTER_DB[0];
            const bonus = function (amount) {
                const paid = claimOnce('gear:' + itemType, amount);
                return paid ? ' (+' + paid + ' BITZ)' : '';
            };

            if (itemType === 'globe') {
                playSfx('powerup');
                if (toast) toast.textContent = 'Holo-globe threat map: a visualisation of published global incident reporting, not a live scan.' + bonus(5);
            } else if (itemType === 'pctower' || itemType === 'pc') {
                playSfx('powerup');
                if (toast) toast.textContent = critter.name + ' opened the Custom RGB Rig hardware inspector.' + bonus(10);
                if (typeof window.openPcSpecsModal === 'function') window.openPcSpecsModal();
            } else if (itemType === 'server') {
                playSfx('coin');
                // Simulated only. Nothing here touches the visitor's real
                // machine, network or firewall, and the wording says so.
                if (toast) toast.textContent = 'Home-lab rack: simulated firewall drill complete \u2014 a demonstration of log review, not a scan of your own network.' + bonus(10);
            } else if (itemType === 'pegboard') {
                playSfx('click');
                state.happy = Math.min(100, state.happy + 8);
                if (toast) toast.textContent = 'Checked the controllers and VR visor on the pegboard. ' + critter.name + ' approves. (+8 HAPPY)';
            } else if (itemType === 'chair') {
                playSfx('coin');
                state.energy = Math.min(100, state.energy + 10);
                if (toast) toast.textContent = 'Reclined the racing chair. (+10 CORE CHARGE)' + bonus(5);
            } else if (itemType === 'fridge') {
                playSfx('powerup');
                state.hunger = Math.min(100, state.hunger + 15);
                state.energy = Math.min(100, state.energy + 15);
                if (toast) toast.textContent = 'An ice-cold Cyber-Fizz from the mini-fridge. (+15 NRG, +15 HUNGER)';
            } else if (itemType === 'printer3d') {
                playSfx('coin');
                if (toast) toast.textContent = 'The 3D printer fabricated a glowing cyber-bone and a spare keycap.' + bonus(10);
            } else if (itemType === 'petfeeder') {
                playSfx('powerup');
                state.hunger = Math.min(100, state.hunger + 20);
                state.happy = Math.min(100, state.happy + 15);
                if (toast) toast.textContent = critter.name + ' munched a holo-bone from the smart feeder. (+20 HUNGER, +15 HAPPY)';
            } else if (itemType === 'drone') {
                playSfx('powerup');
                if (toast) toast.textContent = 'The patrol drone flew a simulated perimeter route around the crib \u2014 a room animation, not a real network check.' + bonus(10);
            } else if (itemType === 'ledboard') {
                playSfx('click');
                if (toast) toast.textContent = 'The LED matrix scrolled a new slogan across the back wall.' + bonus(5);
            } else if (itemType === 'shelf') {
                playSfx('coin');
                if (toast) toast.textContent = 'Browsed the collectibles shelf, the holo-crystal and the lava lamp.' + bonus(5);
            } else if (itemType === 'subwoofer') {
                playSfx('powerup');
                if (!isMusicPlaying) toggleMusicPlayback();
                if (toast) toast.textContent = 'Subwoofer and haptic pad engaged \u2014 the boombox is running.' + bonus(5);
            }
            updateStatsUI();
        }
        window.inspectGamerGear = inspectGamerGear;

        // -----------------------------------------------------------------
        // CRIB TERMINAL
        //
        // A simulated console. It recognises a fixed list of commands and does
        // nothing else: there is no shell, no eval, and no way to reach the
        // visitor's machine. Everything a visitor types is written with
        // textContent, never innerHTML, so a command like
        // <img src=x onerror=...> is displayed as text rather than parsed.
        // -----------------------------------------------------------------

        /* Appends one line. `parts` is a list of strings or
           { text, cls } chunks -- the class comes from this file, the text may
           come from the visitor, and the two never swap places. */
        function terminalLine(parts) {
            const log = document.getElementById('terminalLog');
            if (!log) { return; }
            const div = document.createElement('div');
            (Array.isArray(parts) ? parts : [parts]).forEach(function (part) {
                if (part === null || part === undefined) { return; }
                if (typeof part === 'string') {
                    div.appendChild(document.createTextNode(part));
                    return;
                }
                const span = document.createElement('span');
                if (part.cls) { span.className = part.cls; }
                span.textContent = String(part.text);
                div.appendChild(span);
            });
            log.appendChild(div);
            // Keep the log from growing without bound in a long session.
            while (log.childElementCount > 200) { log.removeChild(log.firstElementChild); }
            log.scrollTop = log.scrollHeight;
        }

        const TERMINAL_COMMANDS = {
            help: {
                blurb: 'list every command',
                run: function () {
                    terminalLine([{ text: 'AVAILABLE COMMANDS', cls: 'text-[#fff01f] font-bold' }]);
                    Object.keys(TERMINAL_COMMANDS).sort().forEach(function (name) {
                        terminalLine([
                            { text: '  ' + name.toUpperCase().padEnd(10, ' '), cls: 'text-yellow-300' },
                            TERMINAL_COMMANDS[name].blurb
                        ]);
                    });
                }
            },
            bitz: {
                blurb: 'show your BITZ balance',
                run: function () {
                    // A balance query, not a faucet. The one-off discovery
                    // bonus is paid through the same ledger as everything else.
                    const paid = claimOnce('terminal:firstbitz', 25);
                    if (paid) {
                        playSfx('coin');
                        terminalLine([{ text: 'FIRST LOGIN BONUS: +25 BITZ', cls: 'text-[#39ff14]' }]);
                    }
                    terminalLine('BALANCE: ' + state.bitz + ' BITZ   LEVEL ' + state.level + '   XP ' + state.xp + '/100');
                }
            },
            stats: {
                blurb: 'show your critter\u2019s vitals',
                run: function () {
                    const critter = CRITTER_DB.find(function (c) { return c.id === state.activeCritterId; }) || CRITTER_DB[0];
                    terminalLine([{ text: critter.name, cls: 'text-[#fff01f]' }, '  ' + critter.type]);
                    terminalLine('HUNGER ' + state.hunger + '%   ENERGY ' + state.energy + '%   HAPPY ' + state.happy + '%');
                }
            },
            pillars: {
                blurb: 'the four CyberCritters pillars',
                run: function () {
                    ['01. Blog & Research', '02. Security Updates',
                     '03. Practical Guidance', '04. Awareness & Outreach'].forEach(function (p) {
                        terminalLine([{ text: '  ' + p, cls: 'text-cyan-300' }]);
                    });
                    terminalLine('Open the blog window to read the published articles behind each pillar.');
                }
            },
            articles: {
                blurb: 'list the latest published articles',
                run: function () {
                    if (!BLOG_POSTS.length) {
                        terminalLine('No articles loaded yet \u2014 try again in a moment.');
                        return;
                    }
                    terminalLine([{ text: 'LATEST PUBLISHED INTEL', cls: 'text-[#fff01f] font-bold' }]);
                    BLOG_POSTS.slice(0, 5).forEach(function (p) {
                        terminalLine([{ text: '  \u2022 ', cls: 'text-cyan-300' }, p.title]);
                    });
                    openWindow('win-blog');
                }
            },
            socials: {
                blurb: 'open the community portal',
                run: function () {
                    terminalLine('Opening the community portal\u2026');
                    openWindow('win-socials');
                }
            },
            deck: {
                blurb: 'open the Cyber-Deck challenge',
                run: function () {
                    terminalLine('Loading the Cyber-Deck question bank\u2026');
                    openWindow('win-deck');
                }
            },
            arcade: {
                blurb: 'open the arcade cabinet',
                run: function () {
                    terminalLine('Powering up the cabinet\u2026');
                    if (window.openCyberArcade) { window.openCyberArcade(); }
                    else { terminalLine('Arcade cabinet is still booting\u2026'); }
                }
            },
            party: {
                blurb: 'start the boombox',
                run: function () {
                    if (!isMusicPlaying) { toggleMusicPlayback(); }
                    terminalLine([{ text: '\u266a Boombox running \u2014 original CyberCritters synth tracks.', cls: 'text-[#39ff14]' }]);
                    openWindow('win-boombox');
                }
            },
            scan: {
                blurb: 'run the simulated SOC drill',
                run: function () {
                    // Explicitly a demonstration. It never touches the
                    // visitor's computer, network or firewall.
                    terminalLine([{ text: 'SIMULATED SOC DRILL', cls: 'text-[#fff01f] font-bold' }]);
                    terminalLine('This is a training demonstration using scripted sample events.');
                    terminalLine([{ text: 'It does NOT scan your computer, network or firewall.', cls: 'text-[#ff5da2]' }]);
                    ['queued  \u2014 ingest sample log batch',
                     'match   \u2014 2 events tagged "credential stuffing" (sample data)',
                     'triage  \u2014 blocked at the simulated edge',
                     'report  \u2014 drill complete'].forEach(function (line, i) {
                        setTimeout(function () { terminalLine([{ text: '  ' + line, cls: 'text-cyan-300' }]); }, 350 * (i + 1));
                    });
                }
            },
            tip: {
                blurb: 'one real security tip',
                run: function () {
                    const tips = [
                        'Turn on multi-factor authentication for email first \u2014 it is the account used to reset all the others.',
                        'A password manager matters because unique passwords stop one breach from unlocking everything.',
                        'A padlock in the address bar means the connection is encrypted, not that the site is honest. Read the domain.',
                        'Keep one backup copy offline or versioned, so ransomware cannot encrypt it along with the original.',
                        'Nobody legitimate will ever ask you to read out a one-time code. That code IS the second factor.',
                        'Install operating system and browser updates promptly \u2014 once a patch ships, the flaw it fixes is public.'
                    ];
                    terminalLine([{ text: tips[Math.floor(Math.random() * tips.length)], cls: 'text-[#39ff14]' }]);
                }
            },
            whoami: {
                blurb: 'show this session',
                run: function () {
                    terminalLine('guest@my-digital-crib \u2014 a local, per-browser session. Nothing you type here is sent anywhere.');
                }
            },
            clear: {
                blurb: 'clear the screen',
                run: function () {
                    const log = document.getElementById('terminalLog');
                    if (log) { log.textContent = ''; }
                    terminalLine([{ text: '> CRIB TERMINAL READY. TYPE HELP.', cls: 'text-cyan-300' }]);
                }
            }
        };

        function handleTerminalCommand(e) {
            e.preventDefault();
            const input = document.getElementById('terminalInput');
            if (!input) { return; }
            const raw = input.value.trim();
            if (!raw) { return; }
            input.value = '';

            // Echo exactly what was typed, as text.
            terminalLine([{ text: '> ', cls: 'text-cyan-300' }, { text: raw, cls: 'text-cyan-100' }]);
            playSfx('click');

            const cmd = raw.toLowerCase().split(/\s+/)[0];
            const entry = Object.prototype.hasOwnProperty.call(TERMINAL_COMMANDS, cmd)
                ? TERMINAL_COMMANDS[cmd] : null;

            if (entry) {
                entry.run();
            } else {
                // Anything unrecognised becomes a guestbook note rather than
                // being executed. Still inserted as text, never as markup.
                signGuestbook(raw);
                terminalLine('Not a command \u2014 posted to the crib guestbook instead. Type HELP for the list.');
            }
        }

        /* Guestbook entries are visitor input. Built from DOM nodes so the
           text cannot become markup. */
        function signGuestbook(message) {
            const gb = document.getElementById('guestbookList');
            if (!gb) { return; }
            const entry = document.createElement('div');
            entry.className = 'bg-black/50 px-2 py-1 rounded border border-lime-500/30';
            const who = document.createElement('span');
            who.className = 'text-lime-400 font-bold';
            who.textContent = '@LocalGuardian: ';
            entry.appendChild(who);
            entry.appendChild(document.createTextNode(String(message).slice(0, 280)));
            gb.prepend(entry);
            while (gb.childElementCount > 30) { gb.removeChild(gb.lastElementChild); }
        }

        function updateClock() {
            const el = document.getElementById('taskbarClock');
            if (!el) return;
            const now = new Date();
            el.textContent = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        }

        // Initialize on Window Load
        window.onload = function () {
            loadSocialConfig();

            // Restore the saved crib before anything paints, then arm saving
            // so the restore itself does not immediately rewrite the file.
            loadCribSave();
            cribSaveReady = true;

            const overlay = document.getElementById('crtOverlay');
            const crtButton = document.getElementById('crtBtn');
            if (overlay) { overlay.style.display = state.crtEnabled ? 'block' : 'none'; }
            if (crtButton) { crtButton.textContent = state.crtEnabled ? 'CRT: ON' : 'CRT: OFF'; }
            // The 3D bridges are not ready yet; waitForRoomThenApply()
            // below re-applies the saved theme once the room has booted.
            if (cribSavedTheme) { syncDecorStudioUI(); }

            renderCritterEverywhere();

            // Boombox: build the equalizer, paint the playlist and put the
            // saved volume/shuffle choices back on the controls.
            createVisualizerBars();
            renderTrackList();
            const titleEl = document.getElementById('trackTitleDisplay');
            if (titleEl) { titleEl.textContent = trackLabel(currentTrackIndex); }
            waSyncHeaderMeta(currentTrackIndex);
            const volEl = document.getElementById('musicVolume');
            if (volEl) { volEl.value = String(musicVolume); }
            setMusicVolume(musicVolume);
            if (musicShuffle) {
                const sb = document.getElementById('shuffleBtn');
                if (sb) {
                    sb.classList.add('text-[#fff01f]', 'border-[#fff01f]');
                    sb.setAttribute('aria-pressed', 'true');
                }
            }

            // Cyber-Deck: first question and the restored scoreboard.
            startDeckChallenge();
            updateDeckScoreboard('Select the best answer.');

            // Anything already claimed must not offer its reward again.
            refreshClaimedButtons();

            // The lighting rig is restored once the 3D room has booted, since
            // setCrib3DRGB only exists after crib3d.js initialises.
            waitForRoomThenApply();

            updateClock();
            setInterval(function () { if (!document.hidden) updateClock(); }, 15000);

            // Real articles arrive asynchronously; paint the feed again once
            // they land so the monitor shows published intel, not placeholders.
            loadRealArticles().then(function (posts) {
                BLOG_POSTS = posts;
                window.cribArticles = BLOG_POSTS;
                updatePillarCounts();
                const blogWin = document.getElementById('win-blog');
                if (blogWin && !blogWin.classList.contains('hidden') && currentBlogTab === 'blog') { renderBlogPosts(); }
            });
            loadIggyTips().then(function () {
                const blogWin = document.getElementById('win-blog');
                if (blogWin && !blogWin.classList.contains('hidden') && currentBlogTab === 'tips') { renderBlogPosts(); }
            });
            loadAdoptionDogs().then(function () {
                const blogWin = document.getElementById('win-blog');
                if (blogWin && !blogWin.classList.contains('hidden') && currentBlogTab === 'adoptions') { renderBlogPosts(); }
            });

            revealAdminTools();
        };

        /* crib3d.js is a module, so it finishes booting after this script runs.
           Hold the saved lighting and theme until its bridges exist, then
           apply them once. Gives up quietly rather than polling forever. */
        function waitForRoomThenApply() {
            let tries = 0;
            const tick = function () {
                tries++;
                if (window.crib3d && window.crib3d.ready && window.setCrib3DRGB) {
                    applyRgbConfig();
                    applyTrainConfig();
                    applyDecorExtras();
                    if (cribSavedTheme) { window.setCrib3DTheme(cribSavedTheme); }
                    if (cribSavedFloorGlow && window.setCrib3DFloorGlow) {
                        window.setCrib3DFloorGlow(cribSavedFloorGlow);
                    }
                    syncDecorStudioUI();
                    return;
                }
                if (tries < 200) { setTimeout(tick, 150); }
            };
            tick();
        }

        // The article editor is admin-only. The crib just surfaces the link
        // when the blog admin console is already unlocked in this tab -- the
        // editor itself still does its own password and token checks.
        /* The Article Builder opens as a room window. Nothing navigates away,
           so the 3D scene, the open panels and the arcade all stay as they
           were. Publishing happens through the builder's own GitHub path. */
        function openArticleEditor(editId) {
            const frame = document.getElementById('articleEditorFrame');
            if (!frame) return;
            const url = editId
                ? 'article-editor.html?edit=' + encodeURIComponent(editId)
                : 'article-editor.html';
            // only reload when the target actually changes, so re-opening the
            // window does not throw away a draft in progress
            const want = new URL(url, window.location.href).href;
            if (frame.src !== want) frame.src = want;
            if (window.openWindow) window.openWindow('win-editor');
            if (window.bringToFront) window.bringToFront('win-editor');
        }

        function closeArticleEditor() {
            if (window.closeWindow) window.closeWindow('win-editor');
            // the builder may have published or edited something; pick it up
            loadRealArticles().then(function (posts) {
                BLOG_POSTS = posts;
                window.cribArticles = BLOG_POSTS;
                const blogWin = document.getElementById('win-blog');
                if (blogWin && !blogWin.classList.contains('hidden')) renderBlogPosts();
                else revealAdminTools();
            }).catch(function () { revealAdminTools(); });
        }

        window.openArticleEditor = openArticleEditor;
        window.closeArticleEditor = closeArticleEditor;

        function adminUnlocked() {
            try {
                return window.sessionStorage.getItem('cybercritters_blog_admin_unlocked') === 'true';
            } catch (e) {
                return false;
            }
        }

        function syncBlogAdminStrip() {
            const unlocked = adminUnlocked();
            const label = document.getElementById('blogAdminLabel');
            const newBtn = document.getElementById('blogAdminNew');
            const addTipBtn = document.getElementById('blogAdminAddTip');
            const addDogBtn = document.getElementById('blogAdminAddDog');
            const openBtn = document.getElementById('blogAdminOpen');
            if (label) {
                label.textContent = unlocked ? 'ADMIN // UNLOCKED' : 'ADMIN';
                label.style.color = unlocked ? '#39ff14' : '#ff00a0';
            }
            if (newBtn) {
                newBtn.hidden = !unlocked;
                newBtn.removeAttribute('href');
                newBtn.style.cursor = 'pointer';
                newBtn.onclick = function (e) { e.preventDefault(); openArticleEditor(null); };
            }
            if (addTipBtn) {
                addTipBtn.hidden = !unlocked;
            }
            if (addDogBtn) {
                addDogBtn.hidden = !unlocked;
            }
            if (openBtn) {
                openBtn.hidden = unlocked;
                openBtn.removeAttribute('href');
                openBtn.style.cursor = 'pointer';
                openBtn.onclick = function (e) { e.preventDefault(); openArticleEditor(null); };
            }
        }

        function revealAdminTools() {
            const unlocked = adminUnlocked();
            document.querySelectorAll('[data-admin-only]').forEach(function (el) {
                el.hidden = !unlocked;
                if (el.tagName === 'A' && el.getAttribute('href') === 'article-editor.html') {
                    el.removeAttribute('href');
                    el.style.cursor = 'pointer';
                    el.onclick = function (e) { e.preventDefault(); openArticleEditor(null); };
                }
            });
            syncBlogAdminStrip();
            const blogWin = document.getElementById('win-blog');
            if (blogWin && !blogWin.classList.contains('hidden')) {
                const readerEl = document.getElementById('blogReaderView');
                if (!readerEl || readerEl.classList.contains('hidden')) {
                    renderBlogPosts();
                }
            }
        }
        window.cribRevealAdminTools = revealAdminTools;
        // Start fetching tips & adoptions immediately so opening CYBER_BLOG.exe before
        // heavy 3D assets finish window.onload still shows content right away.
        loadIggyTips().then(function () {
            const blogWin = document.getElementById('win-blog');
            if (blogWin && !blogWin.classList.contains('hidden') && currentBlogTab === 'tips') { renderBlogPosts(); }
        });
        loadAdoptionDogs().then(function () {
            const blogWin = document.getElementById('win-blog');
            if (blogWin && !blogWin.classList.contains('hidden') && currentBlogTab === 'adoptions') { renderBlogPosts(); }
        });

/* --- Pixel 9 Pro // CyberCritter AndroidOS Parody Modal --- */
(function () {
    let clockTimer = null;

    function updatePixelClock() {
        const el = document.getElementById('ccPixelClock');
        if (!el) return;
        const now = new Date();
        el.textContent = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    }

    function openPixelAndroidModal() {
        const modal = document.getElementById('pixelAndroidModal');
        if (!modal) return;
        modal.classList.remove('hidden');
        updatePixelClock();
        if (clockTimer) clearInterval(clockTimer);
        clockTimer = setInterval(updatePixelClock, 30000);
        const closeBtn = modal.querySelector('.cc-pixel-close');
        if (closeBtn && typeof closeBtn.focus === 'function') closeBtn.focus();
    }

    function closePixelAndroidModal() {
        const modal = document.getElementById('pixelAndroidModal');
        if (!modal) return;
        modal.classList.add('hidden');
        if (clockTimer) {
            clearInterval(clockTimer);
            clockTimer = null;
        }
    }

    window.openPixelAndroidModal = openPixelAndroidModal;
    window.closePixelAndroidModal = closePixelAndroidModal;

    document.addEventListener('click', function (ev) {
        const modal = document.getElementById('pixelAndroidModal');
        if (!modal || modal.classList.contains('hidden')) return;
        if (ev.target === modal) closePixelAndroidModal();
    });

    document.addEventListener('keydown', function (ev) {
        if (ev.key !== 'Escape') return;
        const modal = document.getElementById('pixelAndroidModal');
        if (modal && !modal.classList.contains('hidden')) closePixelAndroidModal();
    });
})();


// =========================================================================
// SMOKEY'S TREAT TIN — Inventory, Modal & Dog/Bear Feeding Rule
// =========================================================================
(function () {
    const STORAGE_KEY = 'ccSmokeyTreats';
    const ELIGIBLE_IDS = new Set(['iggybyte', 'kodavolt', 'bramcore']);
    const TREAT_META = {
        bone: {
            label: 'Dog Bone',
            emoji: '🦴',
            hunger: 28,
            happy: 14,
            xp: 12,
            mood: '🦴 CHOMPING BONE!'
        },
        trachea: {
            label: 'Beef Trachea',
            emoji: '🥩',
            hunger: 35,
            happy: 20,
            xp: 18,
            mood: '🥩 CHEWING TRACHEA!'
        }
    };

    function loadInv() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return { bone: 0, trachea: 0, equipped: null };
            const parsed = JSON.parse(raw);
            if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
                return { bone: 0, trachea: 0, equipped: null };
            }
            return {
                bone: Math.max(0, parseInt(parsed.bone, 10) || 0),
                trachea: Math.max(0, parseInt(parsed.trachea, 10) || 0),
                equipped: (parsed.equipped === 'bone' || parsed.equipped === 'trachea') ? parsed.equipped : null
            };
        } catch (e) {
            return { bone: 0, trachea: 0, equipped: null };
        }
    }

    function saveInv(inv) {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(inv));
        } catch (e) {
            // ignore storage quota errors
        }
    }

    function setModalStatus(msg, color) {
        const el = document.getElementById('smokeyStatusText');
        if (!el) return;
        el.textContent = msg || '';
        if (color) el.style.color = color;
    }

    function updateSmokeyUI() {
        const inv = loadInv();
        if (inv.equipped && inv[inv.equipped] <= 0) {
            inv.equipped = null;
            saveInv(inv);
        }

        ['bone', 'trachea'].forEach(function (id) {
            const count = inv[id];
            const isEq = inv.equipped === id;
            const countEl = document.getElementById('smokeyCount-' + id);
            if (countEl) {
                countEl.textContent = count > 0 ? ('×' + count) : '×0';
                countEl.classList.toggle('is-empty', count <= 0);
            }
            const cardEl = document.getElementById('smokeyCard-' + id);
            if (cardEl) cardEl.classList.toggle('is-equipped', isEq);
            const eqBtn = document.getElementById('smokeyEquipBtn-' + id);
            if (eqBtn) {
                eqBtn.disabled = count <= 0;
                eqBtn.classList.toggle('is-equipped', isEq);
                eqBtn.textContent = isEq ? 'EQUIPPED' : 'EQUIP';
            }
        });

        const eqSummary = document.getElementById('smokeyEquippedText');
        const unequipModalBtn = document.getElementById('smokeyUnequipModalBtn');
        if (eqSummary) {
            if (inv.equipped) {
                const m = TREAT_META[inv.equipped];
                eqSummary.textContent = 'Equipped: ' + m.emoji + ' ' + m.label + ' (×' + inv[inv.equipped] + ')';
            } else {
                eqSummary.textContent = 'Equipped: None';
            }
        }
        if (unequipModalBtn) {
            unequipModalBtn.classList.toggle('hidden', !inv.equipped);
        }

        // Habitat care bar sync
        const feedInfo = document.getElementById('smokeyHabitatInfo');
        const giveBtn = document.getElementById('smokeyGiveBtn');
        const habUnequip = document.getElementById('smokeyHabitatUnequip');
        if (feedInfo) {
            if (inv.equipped) {
                const m = TREAT_META[inv.equipped];
                feedInfo.textContent = m.emoji + ' In hand: ' + m.label + ' (×' + inv[inv.equipped] + ')';
            } else if (inv.bone > 0 || inv.trachea > 0) {
                feedInfo.textContent = "Smokey's treats ready — equip one from the tin.";
            } else {
                feedInfo.textContent = "Grab treats from Smokey's Treat Tin on the fireplace first!";
            }
        }
        if (giveBtn) {
            const hasAny = inv.bone > 0 || inv.trachea > 0;
            giveBtn.disabled = !inv.equipped && !hasAny;
            if (inv.equipped) {
                giveBtn.textContent = 'GIVE ' + TREAT_META[inv.equipped].label.toUpperCase();
            } else {
                giveBtn.textContent = hasAny ? 'OPEN TIN' : 'LOCKED';
            }
        }
        if (habUnequip) {
            habUnequip.classList.toggle('hidden', !inv.equipped);
        }

        // Floating HUD pill
        const hud = document.getElementById('smokeyEquippedHud');
        const hudText = document.getElementById('smokeyEquippedHudText');
        if (hud && hudText) {
            if (inv.equipped) {
                const m = TREAT_META[inv.equipped];
                hudText.textContent = m.emoji + ' ' + m.label + ' ×' + inv[inv.equipped];
                hud.classList.remove('hidden');
            } else {
                hud.classList.add('hidden');
            }
        }
    }

    function openSmokeyTinModal() {
        const modal = document.getElementById('smokeyTinModal');
        if (!modal) return;
        updateSmokeyUI();
        setModalStatus('');
        modal.classList.remove('hidden');
        const closeBtn = modal.querySelector('.cc-smokey-close');
        if (closeBtn && typeof closeBtn.focus === 'function') closeBtn.focus();
    }

    function closeSmokeyTinModal() {
        const modal = document.getElementById('smokeyTinModal');
        if (!modal) return;
        modal.classList.add('hidden');
    }

    function grabSmokeyTreat(treatId) {
        if (!TREAT_META[treatId]) return;
        const inv = loadInv();
        inv[treatId] = Math.min(99, inv[treatId] + 1);
        if (!inv.equipped) inv.equipped = treatId;
        saveInv(inv);
        if (typeof playSfx === 'function') playSfx('coin');
        const m = TREAT_META[treatId];
        setModalStatus('Grabbed ' + m.emoji + ' ' + m.label + '! Total: ×' + inv[treatId] + '.', '#86efac');
        updateSmokeyUI();
    }

    function equipSmokeyTreat(treatId) {
        if (!TREAT_META[treatId]) return;
        const inv = loadInv();
        if (inv[treatId] <= 0) {
            if (typeof playSfx === 'function') playSfx('hit');
            setModalStatus("Grab a " + TREAT_META[treatId].label + " from the tin first!", '#fde68a');
            return;
        }
        inv.equipped = (inv.equipped === treatId) ? null : treatId;
        saveInv(inv);
        if (typeof playSfx === 'function') playSfx('click');
        if (inv.equipped) {
            setModalStatus('Equipped ' + TREAT_META[treatId].emoji + ' ' + TREAT_META[treatId].label + '.', '#7dd3fc');
        } else {
            setModalStatus('Unequipped treat.', '#cbd5e1');
        }
        updateSmokeyUI();
    }

    function unequipSmokeyTreat() {
        const inv = loadInv();
        inv.equipped = null;
        saveInv(inv);
        if (typeof playSfx === 'function') playSfx('click');
        setModalStatus('Unequipped treat.', '#cbd5e1');
        updateSmokeyUI();
    }

    function feedSmokeyTreat(optionalTreatId) {
        const inv = loadInv();
        const toast = document.getElementById('petActionToast');
        const moodText = document.getElementById('roomCritterMoodText');
        const critter = (typeof CRITTER_DB !== 'undefined' && typeof state !== 'undefined')
            ? (CRITTER_DB.find(function (c) { return c.id === state.activeCritterId; }) || CRITTER_DB[0])
            : null;

        const chosen = optionalTreatId || inv.equipped;
        if (!chosen || !TREAT_META[chosen] || inv[chosen] <= 0) {
            if (inv.bone > 0 || inv.trachea > 0) {
                openSmokeyTinModal();
                setModalStatus('Equip a treat first to feed your pod critter!', '#fde68a');
                return;
            }
            if (typeof playSfx === 'function') playSfx('hit');
            if (toast) toast.textContent = "Grab treats from Smokey's Treat Tin on the fireplace first!";
            return;
        }

        if (!critter || !ELIGIBLE_IDS.has(critter.id)) {
            if (typeof playSfx === 'function') playSfx('hit');
            const cName = critter ? critter.name : 'This critter';
            if (toast) toast.textContent = cName + " sniffs it and passes — only dogs and the bear can have Smokey's treats!";
            if (moodText) moodText.textContent = '👃 NO THANKS!';
            return;
        }

        const m = TREAT_META[chosen];
        inv[chosen] = Math.max(0, inv[chosen] - 1);
        if (inv[chosen] <= 0 && inv.equipped === chosen) {
            inv.equipped = null;
        }
        saveInv(inv);

        if (typeof state !== 'undefined') {
            state.hunger = Math.min(100, state.hunger + m.hunger);
            state.happy = Math.min(100, state.happy + m.happy);
        }
        if (typeof window.playCritterAction === 'function') window.playCritterAction('feed');
        if (typeof gainXp === 'function') gainXp(m.xp);
        if (typeof playSfx === 'function') playSfx('powerup');
        if (toast) toast.textContent = critter.name + " loved the " + m.label + " from Smokey's Treat Tin! (+" + m.xp + " XP)";
        if (moodText) moodText.textContent = m.mood;
        if (typeof updateStatsUI === 'function') updateStatsUI();
        updateSmokeyUI();
    }

    window.openSmokeyTinModal = openSmokeyTinModal;
    window.closeSmokeyTinModal = closeSmokeyTinModal;
    window.grabSmokeyTreat = grabSmokeyTreat;
    window.equipSmokeyTreat = equipSmokeyTreat;
    window.unequipSmokeyTreat = unequipSmokeyTreat;
    window.feedSmokeyTreat = feedSmokeyTreat;

    document.addEventListener('click', function (ev) {
        const modal = document.getElementById('smokeyTinModal');
        if (!modal || modal.classList.contains('hidden')) return;
        if (ev.target === modal) closeSmokeyTinModal();
    });

    document.addEventListener('keydown', function (ev) {
        if (ev.key !== 'Escape') return;
        const modal = document.getElementById('smokeyTinModal');
        if (modal && !modal.classList.contains('hidden')) closeSmokeyTinModal();
    });

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', updateSmokeyUI);
    } else {
        updateSmokeyUI();
    }
})();


// =========================================================================
// CYBER-ROVER COMMAND — Unique Telemetry & Interactive Controls
// =========================================================================
(function () {
    let roverTimer = null;

    function refreshRoverTelemetry() {
        try {
            const tel = (typeof window.getRoverTelemetry === 'function')
                ? window.getRoverTelemetry()
                : { battery: 92, mode: 'READY', heading: 0, patrolling: true };
            const batEl = document.getElementById('roverTelBattery');
            const batBar = document.getElementById('roverTelBatteryBar');
            const modeEl = document.getElementById('roverTelMode');
            const hdgEl = document.getElementById('roverTelHeading');
            const patrolBtn = document.getElementById('roverBtnPatrol');
            if (batEl) batEl.textContent = tel.battery + '%';
            if (batBar) batBar.style.width = Math.max(4, Math.min(100, tel.battery)) + '%';
            if (modeEl) modeEl.textContent = tel.mode;
            if (hdgEl) hdgEl.textContent = tel.heading + '°';
            if (patrolBtn) patrolBtn.textContent = tel.mode === 'CHARGING' ? 'CHARGING...' : 'RECHARGE AT STATION';
        } catch (_) {}
    }

    function setRoverLog(msg) {
        const el = document.getElementById('roverCommandLog');
        if (el) el.textContent = msg;
    }

    function openRoverCommand() {
        const modal = document.getElementById('roverCommandModal');
        if (!modal) {
            if (typeof window.openRoverReport === 'function') window.openRoverReport();
            return;
        }
        refreshRoverTelemetry();
        setRoverLog('Simulated telemetry linked. Pick a rover command!');
        modal.classList.remove('hidden');
        if (roverTimer) clearInterval(roverTimer);
        roverTimer = setInterval(refreshRoverTelemetry, 350);
        if (typeof window.claimRoverScan === 'function') window.claimRoverScan();
        const closeBtn = modal.querySelector('.cc-rover-close');
        if (closeBtn && typeof closeBtn.focus === 'function') closeBtn.focus();
    }

    function closeRoverCommand() {
        const modal = document.getElementById('roverCommandModal');
        if (!modal) return;
        modal.classList.add('hidden');
        if (roverTimer) {
            clearInterval(roverTimer);
            roverTimer = null;
        }
    }

    function writeCritterFile(filename, content, opts) {
        if (typeof window.critterOSWriteDesktopFile === 'function') {
            return window.critterOSWriteDesktopFile(filename, content, opts);
        }
        return { ok: false, error: 'unavailable' };
    }

    function fmtStamp() {
        return new Date().toISOString().replace('T', ' ').slice(0, 19);
    }

    function sendRoverCommand(cmd) {
        const tel = (typeof window.roverCommand === 'function') ? window.roverCommand(cmd) : null;
        const t = tel || (typeof window.getRoverTelemetry === 'function' ? window.getRoverTelemetry() : null) || {
            battery: 92, mode: 'PATROLLING', heading: 0, x: 0, z: 0, distanceM: 0, obstaclesAvoided: 0, docked: false
        };
        if (cmd === 'rechargeStation' || cmd === 'returnDock') {
            if (typeof playSfx === 'function') playSfx('click');
            setRoverLog('Heading underneath the desk to recharge at the dock!');
        } else if (cmd === 'togglePatrol') {
            if (typeof playSfx === 'function') playSfx('click');
            setRoverLog((t.paused || t.mode === 'PAUSED') ? 'Patrol paused — rover holding position.' : 'Patrol active — exploring open room zones.');
        } else if (cmd === 'pingRadar') {
            if (typeof playSfx === 'function') playSfx('powerup');
            setRoverLog('Radar pulse emitted! Spinning LiDAR dome...');
        } else if (cmd === 'flashHeadlights') {
            if (typeof playSfx === 'function') playSfx('coin');
            setRoverLog('Front cyan headlights flashing!');
        } else if (cmd === 'logFloorSweep') {
            if (typeof playSfx === 'function') playSfx('coin');
            const entry = '[' + fmtStamp() + '] FLOOR SWEEP\n' +
                'Coords: (' + Number(t.x || 0).toFixed(2) + 'm, ' + Number(t.z || 0).toFixed(2) + 'm) | Heading: ' + (t.heading || 0) + ' deg\n' +
                'Distance Traveled: ' + Number(t.distanceM || 0).toFixed(1) + ' m | Obstacles Avoided: ' + (t.obstaclesAvoided || 0) + '\n' +
                'Drive State: ' + (t.mode || 'READY') + ' | Zone: ' + (t.zone || 'Main Floor');
            const res = writeCritterFile('Rover-Sweeps.txt', entry, { append: true, separator: '\n---\n' });
            setRoverLog(res.ok ? ('Appended sweep log to CritterOS Desktop: ' + res.name + (res.queued ? ' (queued for boot)' : '')) : 'CritterOS file bridge unavailable.');
        } else if (cmd === 'pingHardwareHealth') {
            if (typeof playSfx === 'function') playSfx('powerup');
            const report = 'ROVER HARDWARE DIAGNOSTICS\n' +
                'Timestamp: ' + fmtStamp() + '\n' +
                'Battery: ' + t.battery + '% (' + (t.docked ? 'DOCKED / CHARGING' : 'ON BATTERY') + ')\n' +
                'Drive Mode: ' + (t.mode || 'READY') + '\n' +
                'Motor / Wheel Temp: ' + (t.docked ? '29.4 C' : '34.8 C') + '\n' +
                'LiDAR State: NOMINAL (360 deg sweep active)\n' +
                'Clearance Margin: 0.28 m | Bumper Faults: 0';
            const res = writeCritterFile('Rover-Diagnostics.txt', report, { append: false });
            setRoverLog(res.ok ? ('Saved health report to CritterOS Desktop: ' + res.name + (res.queued ? ' (queued for boot)' : '')) : 'CritterOS file bridge unavailable.');
        } else if (cmd === 'logPowerBattery') {
            if (typeof playSfx === 'function') playSfx('powerup');
            const volts = Number(t.voltageV || (10.8 + (Number(t.battery || 90) / 100) * 1.8)).toFixed(2);
            const cycles = t.chargeCycles || 1;
            const estMin = t.estMinutes != null ? t.estMinutes : Math.round(Number(t.battery || 90) * 1.15);
            const entry = '[' + fmtStamp() + '] POWER & BATTERY LOG\n' +
                'Battery Level: ' + t.battery + '% | Pack Voltage: ' + volts + ' V\n' +
                'Charge Cycles: ' + cycles + ' | Dock Status: ' + (t.docked ? 'DOCKED / CHARGING' : 'UNDOCKED') + '\n' +
                'Power Mode: ' + (t.mode || 'READY') + ' | Est. ' + (t.docked ? 'Minutes to Full: ' : 'Runtime Remaining: ') + estMin + ' min';
            const res = writeCritterFile('Rover-PowerLog.txt', entry, { append: true, separator: '\n---\n' });
            setRoverLog(res.ok ? ('Appended power log to CritterOS Desktop: ' + res.name + (res.queued ? ' (queued for boot)' : '')) : 'CritterOS file bridge unavailable.');
        }
        refreshRoverTelemetry();
    }

    window.openRoverCommand = openRoverCommand;
    window.closeRoverCommand = closeRoverCommand;
    window.sendRoverCommand = sendRoverCommand;

    document.addEventListener('click', function (ev) {
        const modal = document.getElementById('roverCommandModal');
        if (!modal || modal.classList.contains('hidden')) return;
        if (ev.target === modal) closeRoverCommand();
    });

    document.addEventListener('keydown', function (ev) {
        if (ev.key !== 'Escape') return;
        const modal = document.getElementById('roverCommandModal');
        if (modal && !modal.classList.contains('hidden')) closeRoverCommand();
    });
})();


// =========================================================================
// FLYING SECURITY DRONE — Aerial Diagnostics & CritterOS .txt Tools Modal
// =========================================================================
(function () {
    function setDroneLog(msg) {
        const el = document.getElementById('droneCommandLog');
        if (el) el.textContent = msg;
    }
    function writeCritterFile(filename, content, opts) {
        if (typeof window.critterOSWriteDesktopFile === 'function') {
            return window.critterOSWriteDesktopFile(filename, content, opts);
        }
        return { ok: false, error: 'unavailable' };
    }
    function fmtStamp() {
        return new Date().toISOString().replace('T', ' ').slice(0, 19);
    }
    function openDroneCommand() {
        const modal = document.getElementById('droneCommandModal');
        if (!modal) return;
        setDroneLog('Aerial scout uplink active. Select a diagnostic or .txt report tool!');
        modal.classList.remove('hidden');
        const closeBtn = modal.querySelector('.cc-rover-close');
        if (closeBtn && typeof closeBtn.focus === 'function') closeBtn.focus();
    }
    function closeDroneCommand() {
        const modal = document.getElementById('droneCommandModal');
        if (modal) modal.classList.add('hidden');
    }
    function sendDroneCommand(cmd) {
        if (typeof window.droneCommand === 'function') window.droneCommand(cmd);
        const dt = (typeof window.getDroneTelemetry === 'function') ? window.getDroneTelemetry() : {
            altitudeM: 2.35, rotorRpm: 4820, stabilityPct: 99, headingDeg: 0, tempC: 23.6, airflowMps: 0.42
        };
        if (cmd === 'pingAerialTelemetry') {
            if (typeof playSfx === 'function') playSfx('powerup');
            const body = 'FLYING DRONE AERIAL TELEMETRY\n' +
                'Timestamp: ' + fmtStamp() + '\n' +
                'Altitude: ' + Number(dt.altitudeM || 2.35).toFixed(2) + ' m\n' +
                'Rotor RPM: ' + (dt.rotorRpm || 4820) + ' RPM (4x brushless nominal)\n' +
                'Hover Stability: ' + (dt.stabilityPct || 99) + '%\n' +
                'Heading: ' + (dt.headingDeg || 0) + ' deg\n' +
                'Optical Flow Lock: ACTIVE';
            const res = writeCritterFile('Drone-Telemetry.txt', body, { append: false });
            setDroneLog(res.ok ? ('Saved telemetry to CritterOS Desktop: ' + res.name + (res.queued ? ' (queued for boot)' : '')) : 'CritterOS file bridge unavailable.');
        } else if (cmd === 'logPerimeterScan') {
            if (typeof playSfx === 'function') playSfx('coin');
            const entry = '[' + fmtStamp() + '] ELEVATED PERIMETER SWEEP\n' +
                'Alt: ' + Number(dt.altitudeM || 2.35).toFixed(2) + ' m | Heading: ' + (dt.headingDeg || 0) + ' deg\n' +
                'Sweep Status: CLEAR — Desk, TV/GameCube corner, Server Rack, Bookshelf, Fireplace verified.';
            const res = writeCritterFile('Drone-Perimeter.txt', entry, { append: true, separator: '\n---\n' });
            setDroneLog(res.ok ? ('Appended perimeter scan to CritterOS Desktop: ' + res.name + (res.queued ? ' (queued for boot)' : '')) : 'CritterOS file bridge unavailable.');
        } else if (cmd === 'snapshotInventory') {
            if (typeof playSfx === 'function') playSfx('powerup');
            const body = 'CRITTER CRIB OVERHEAD INVENTORY\n' +
                'Timestamp: ' + fmtStamp() + '\n' +
                '- Gaming Desk + Ultrawide CritterOS Monitor + Panoramic RGB PC\n' +
                '- Under-Desk Rover Charging Dock + Autonomous Ground Rover\n' +
                '- CRITTER-NET Server Rack (Rack 01)\n' +
                '- Wooden Bookshelf + Cybersecurity Library + Lava Lamp + Trophy Case\n' +
                '- CRT TV (GameCube Boot) + Indigo DOL-001 GameCube + Controller\n' +
                '- King of Red Lions Model + Smokey\'s Treat Tin\n' +
                '- Smart Lounge Table + Cyber-Boombox + Habitat Pod\n' +
                '- Fireplace + Mini-Fridge + Arcade Wall';
            const res = writeCritterFile('Crib-Inventory.txt', body, { append: false });
            setDroneLog(res.ok ? ('Saved room inventory to CritterOS Desktop: ' + res.name + (res.queued ? ' (queued for boot)' : '')) : 'CritterOS file bridge unavailable.');
        } else if (cmd === 'logAirflowThermal') {
            if (typeof playSfx === 'function') playSfx('coin');
            const entry = '[' + fmtStamp() + '] AIRFLOW & THERMAL SNAPSHOT\n' +
                'Ceiling Ambient Temp: ' + Number(dt.tempC || 23.6).toFixed(1) + ' C\n' +
                'Airflow Velocity: ' + Number(dt.airflowMps || 0.42).toFixed(2) + ' m/s (PC exhaust rising normally)\n' +
                'Server Rack Exhaust Zone: +2.8 C delta (NOMINAL)\n' +
                'Humidity Estimate: 41% RH';
            const res = writeCritterFile('Drone-Airflow.txt', entry, { append: true, separator: '\n---\n' });
            setDroneLog(res.ok ? ('Appended airflow snapshot to CritterOS Desktop: ' + res.name + (res.queued ? ' (queued for boot)' : '')) : 'CritterOS file bridge unavailable.');
        }
    }
    window.openDroneCommand = openDroneCommand;
    window.closeDroneCommand = closeDroneCommand;
    window.sendDroneCommand = sendDroneCommand;
    document.addEventListener('click', function (ev) {
        const modal = document.getElementById('droneCommandModal');
        if (!modal || modal.classList.contains('hidden')) return;
        if (ev.target === modal) closeDroneCommand();
    });
    document.addEventListener('keydown', function (ev) {
        if (ev.key !== 'Escape') return;
        const modal = document.getElementById('droneCommandModal');
        if (modal && !modal.classList.contains('hidden')) closeDroneCommand();
    });
})();


// =========================================================================
// INTRUDER ALERT SYSTEM (UI + Web Audio API Siren + Client-Side Detection)
// =========================================================================
(function () {
    let alertActive = false;
    let alertReason = '';
    let sirenMuted = false;
    let audioCtx = null;
    let sirenTimer = null;
    let sirenHigh = false;
    const recentFlags = []; // timestamps (ms) for rapid-burst rate-limit tripwire

    function syncButtons() {
        ['roverBtnAlert', 'droneBtnAlert'].forEach(function (id) {
            const btn = document.getElementById(id);
            if (!btn) return;
            btn.classList.toggle('is-active', alertActive);
            btn.textContent = alertActive ? 'STAND DOWN ALERT' : 'INTRUDER ALERT';
        });
        const muteBtn = document.getElementById('intruderAlertMuteBtn');
        if (muteBtn) muteBtn.textContent = sirenMuted ? 'UNMUTE SIREN' : 'MUTE SIREN';
    }

    function stopSiren() {
        if (sirenTimer) { clearInterval(sirenTimer); sirenTimer = null; }
    }

    function playSirenBeep() {
        if (!alertActive || sirenMuted) return;
        try {
            const Ctx = window.AudioContext || window.webkitAudioContext;
            if (!Ctx) return;
            if (!audioCtx) audioCtx = new Ctx();
            if (audioCtx.state === 'suspended' && typeof audioCtx.resume === 'function') {
                audioCtx.resume().catch(function () {});
            }
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.type = 'sawtooth';
            const freq = sirenHigh ? 880 : 620;
            sirenHigh = !sirenHigh;
            osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
            gain.gain.setValueAtTime(0.045, audioCtx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.28);
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.onended = function () {
                try { osc.disconnect(); gain.disconnect(); } catch (_) {}
            };
            osc.start();
            osc.stop(audioCtx.currentTime + 0.28);
        } catch (_) {}
    }

    function startSiren() {
        stopSiren();
        if (sirenMuted) return;
        playSirenBeep();
        sirenTimer = setInterval(playSirenBeep, 420);
    }

    function triggerIntruderAlert(reason, opts) {
        alertActive = true;
        alertReason = String(reason || 'Security alert triggered.');
        const banner = document.getElementById('intruderAlertBanner');
        const vig = document.getElementById('intruderAlertVignette');
        const reasonEl = document.getElementById('intruderAlertReason');
        if (reasonEl) reasonEl.textContent = alertReason;
        if (banner) banner.classList.remove('hidden');
        if (vig) vig.classList.remove('hidden');
        syncButtons();
        if (typeof window.setIntruderAlert === 'function') {
            window.setIntruderAlert(true, alertReason);
        }
        const rLog = document.getElementById('roverCommandLog');
        if (rLog) rLog.textContent = 'INTRUDER ALERT ACTIVE: ' + alertReason;
        const dLog = document.getElementById('droneCommandLog');
        if (dLog) dLog.textContent = 'INTRUDER ALERT ACTIVE: ' + alertReason;
        // Start Web Audio siren safely only when allowed (user gesture or explicit opts)
        if (!sirenMuted && (!opts || opts.audio !== false)) startSiren();
        return { active: true, reason: alertReason };
    }

    function standDownIntruderAlert() {
        alertActive = false;
        alertReason = '';
        stopSiren();
        const banner = document.getElementById('intruderAlertBanner');
        const vig = document.getElementById('intruderAlertVignette');
        if (banner) banner.classList.add('hidden');
        if (vig) vig.classList.add('hidden');
        syncButtons();
        if (typeof window.setIntruderAlert === 'function') {
            window.setIntruderAlert(false, '');
        }
        const rLog = document.getElementById('roverCommandLog');
        if (rLog) rLog.textContent = 'Alert stood down. Returning to normal patrol.';
        const dLog = document.getElementById('droneCommandLog');
        if (dLog) dLog.textContent = 'Alert stood down. Air patrol nominal.';
        return { active: false, reason: '' };
    }

    function toggleIntruderAlert(source) {
        if (alertActive) return standDownIntruderAlert();
        return triggerIntruderAlert('Manual alert activated from ' + (source || 'Security Console') + '.', { audio: true });
    }

    function toggleIntruderSirenMute() {
        sirenMuted = !sirenMuted;
        if (sirenMuted) stopSiren();
        else if (alertActive) startSiren();
        syncButtons();
    }

    // ReDoS-safe linear-time probing/injection signatures (bounded input length, low false-positive rate)
    const SUSPICIOUS_PATTERNS = [
        { name: 'Script/XSS injection', re: /<script\b|javascript:|onerror=|onload=|onmouseover=|onfocus=|\beval\(/i },
        { name: 'Path traversal probe', check: function (s) {
            const low = s.toLowerCase();
            return low.indexOf('../../') !== -1 || low.indexOf('..\\..\\') !== -1 ||
                   low.indexOf('/etc/passwd') !== -1 || low.indexOf('win.ini') !== -1 ||
                   low.indexOf('\\windows\\system32') !== -1;
        } },
        { name: 'SQLi payload pattern', re: /'\s*or\s+1\s*=\s*1|union\s+select\b|;\s*drop\s+table\b/i },
        { name: 'Prototype pollution key', check: function (s) {
            return s.indexOf('__proto__') !== -1 || s.indexOf('constructor.prototype') !== -1;
        } }
    ];

    function inspectPayloadForIntrusion(rawText, source) {
        if (!rawText || typeof rawText !== 'string') return null;
        // Bound input length before decoding/scanning to prevent main-thread stalls or ReDoS
        let sample = rawText.length > 2048 ? rawText.slice(0, 2048) : rawText;
        try { sample = decodeURIComponent(sample); } catch (_) {}
        for (let i = 0; i < SUSPICIOUS_PATTERNS.length; i++) {
            const rule = SUSPICIOUS_PATTERNS[i];
            if (rule.check ? rule.check(sample) : rule.re.test(sample)) {
                const now = Date.now();
                recentFlags.push(now);
                while (recentFlags.length && now - recentFlags[0] > 8000) recentFlags.shift();
                const burst = recentFlags.length >= 4 ? ' (repeated burst x' + recentFlags.length + ')' : '';
                triggerIntruderAlert(rule.name + ' detected in ' + (source || 'input') + burst + '.', { audio: false });
                return rule.name;
            }
        }
        return null;
    }

    // Inspect URL query params & hash fragment safely on load and hash changes
    function scanLocation() {
        try {
            if (window.location) {
                if (window.location.search) inspectPayloadForIntrusion(window.location.search, 'URL query');
                if (window.location.hash) inspectPayloadForIntrusion(window.location.hash, 'URL hash');
            }
        } catch (_) {}
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', scanLocation);
    } else {
        scanLocation();
    }
    window.addEventListener('hashchange', scanLocation);

    // Non-blocking inspection of form submissions for injection payloads or bursts
    document.addEventListener('submit', function (ev) {
        try {
            const form = ev.target;
            if (!form || !form.querySelectorAll) return;
            const fields = form.querySelectorAll('input[type="text"], input[type="search"], input[type="url"], textarea');
            for (let i = 0; i < fields.length; i++) {
                const val = fields[i].value || '';
                if (val && inspectPayloadForIntrusion(val, 'form input')) break;
            }
        } catch (_) {}
    }, true);

    window.triggerIntruderAlert = triggerIntruderAlert;
    window.standDownIntruderAlert = standDownIntruderAlert;
    window.toggleIntruderAlert = toggleIntruderAlert;
    window.toggleIntruderSirenMute = toggleIntruderSirenMute;
    window.inspectPayloadForIntrusion = inspectPayloadForIntrusion;
})();

/* === Interactive PC Specs & Upgradeable Hardware Modal === */
(function () {
    const PC_STORE_KEY = 'cybercrittersPcSpecs_v1';
    const PC_OPTS = {
        cpu: [
            { id: '9950x3d', label: 'AMD Ryzen 9 9950X3D', w: 170, fps: 248 },
            { id: '9950x',   label: 'AMD Ryzen 9 9950X',   w: 170, fps: 222 },
            { id: '9800x3d', label: 'AMD Ryzen 7 9800X3D', w: 120, fps: 240 },
            { id: '285k',    label: 'Intel Core Ultra 9 285K', w: 210, fps: 228 },
            { id: '265k',    label: 'Intel Core Ultra 7 265K', w: 165, fps: 205 },
            { id: '245k',    label: 'Intel Core Ultra 5 245K', w: 125, fps: 185 }
        ],
        gpu: [
            { id: '5090fe',   label: 'NVIDIA RTX 5090 Founders Ed.', w: 575, fps: 318 },
            { id: '5090rog',  label: 'ASUS ROG Astral RTX 5090',     w: 600, fps: 332 },
            { id: '5080msi',  label: 'MSI Suprim RTX 5080',          w: 360, fps: 256 },
            { id: '5070aero', label: 'Gigabyte Aero RTX 5070 Ti',    w: 300, fps: 214 },
            { id: '9070sap',  label: 'Sapphire Nitro+ RX 9070 XT',   w: 330, fps: 226 },
            { id: '9070xfx',  label: 'XFX Mercury RX 9070 XT',       w: 320, fps: 220 }
        ],
        ram: [
            { id: 'gskill64', label: 'G.Skill Trident Z5 RGB 64GB',  w: 26, fps: 26 },
            { id: 'dom96',    label: 'Corsair Dominator Ti 96GB',    w: 32, fps: 32 },
            { id: 'fury32',   label: 'Kingston Fury Beast 32GB',     w: 16, fps: 14 },
            { id: 'tforce64', label: 'TeamGroup T-Force Delta 64GB', w: 24, fps: 24 }
        ],
        ssd: [
            { id: 'sam2tb', label: 'Samsung 990 PRO 2TB NVMe',  w: 8,  fps: 6 },
            { id: 'wd4tb',  label: 'WD_BLACK SN850X 4TB NVMe',  w: 11, fps: 9 },
            { id: 'cru4tb', label: 'Crucial T705 Gen5 4TB',     w: 14, fps: 13 }
        ],
        cooler: [
            { id: 'noctua',   label: 'Noctua NH-D15 G2 (Air)',         w: 8,  cool: 80 },
            { id: 'darkrock', label: 'be quiet! Dark Rock Elite (Air)',w: 9,  cool: 79 },
            { id: 'icue360',  label: 'Corsair iCUE Link Titan 360',    w: 20, cool: 94 },
            { id: 'kraken',   label: 'NZXT Kraken Elite 360 (LCD)',    w: 22, cool: 95 },
            { id: 'arctic',   label: 'ARCTIC Liquid Freezer III 240',  w: 16, cool: 89 },
            { id: 'ekwb',     label: 'EKWB Quantum Custom Loop',       w: 28, cool: 99 }
        ],
        psu: [
            { id: 'seasonic', label: 'Seasonic Prime TX-1600',      cap: 1600 },
            { id: 'corsair',  label: 'Corsair AX1600i (1600W)',     cap: 1600 },
            { id: 'bequiet',  label: 'be quiet! Dark Power 1300W',  cap: 1300 },
            { id: 'evga',     label: 'EVGA SuperNOVA 1000 G7',      cap: 1000 }
        ],
        rgb: [
            { id: 'rainbow', label: 'Rainbow Cycle', swatch: 'linear-gradient(135deg,#00e8ff,#8b5cf6,#ec4899,#fbbf24)' },
            { id: 'cyan',    label: 'Electric Cyan', swatch: '#00e8ff' },
            { id: 'violet',  label: 'Cyber Violet',  swatch: '#8b5cf6' },
            { id: 'magenta', label: 'Neon Magenta',  swatch: '#ff00a0' },
            { id: 'emerald', label: 'Matrix Emerald',swatch: '#10b981' },
            { id: 'crimson', label: 'Crimson Core',  swatch: '#f43f5e' },
            { id: 'amber',   label: 'Amber Gold',    swatch: '#f59e0b' },
            { id: 'ice',     label: 'Liquid Ice',    swatch: '#7dd3fc' },
            { id: 'white',   label: 'Stealth White', swatch: '#e2e8f0' },
            { id: 'off',     label: 'Stealth Off',   swatch: '#1e293b' }
        ],
        effect: [
            { id: 'wave',    label: 'WAVE' },
            { id: 'breathe', label: 'BREATHE' },
            { id: 'pulse',   label: 'PULSE' },
            { id: 'static',  label: 'STATIC' }
        ]
    };
    const DEF = { cpu: '9800x3d', gpu: '5090fe', ram: 'gskill64', ssd: 'sam2tb', cooler: 'kraken', psu: 'seasonic', rgb: 'rainbow', effect: 'wave' };
    let cfg = Object.assign({}, DEF);

    function loadCfg() {
        try {
            const raw = localStorage.getItem(PC_STORE_KEY);
            if (!raw) return;
            const parsed = JSON.parse(raw);
            if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return;
            Object.keys(DEF).forEach(k => {
                if (typeof parsed[k] === 'string' && PC_OPTS[k].some(o => o.id === parsed[k])) cfg[k] = parsed[k];
            });
        } catch (_) {}
    }
    function saveCfg() {
        try { localStorage.setItem(PC_STORE_KEY, JSON.stringify(cfg)); } catch (_) {}
    }
    function renderRgbControls() {
        const swWrap = document.getElementById('pcRgbSwatches');
        if (swWrap && swWrap.childElementCount !== PC_OPTS.rgb.length) {
            swWrap.textContent = '';
            PC_OPTS.rgb.forEach(o => {
                const b = document.createElement('button');
                b.type = 'button';
                b.className = 'pc-swatch-btn';
                b.dataset.rgbId = o.id;
                b.title = o.label;
                b.setAttribute('aria-label', o.label);
                b.style.background = o.swatch;
                b.addEventListener('click', () => {
                    cfg.rgb = o.id;
                    const sel = document.getElementById('pcSelRgb');
                    if (sel) sel.value = o.id;
                    if (window.playSfx) window.playSfx('click');
                    saveCfg(); renderMetrics();
                });
                swWrap.appendChild(b);
            });
        }
        if (swWrap) {
            swWrap.querySelectorAll('.pc-swatch-btn').forEach(b => {
                b.classList.toggle('is-active', b.dataset.rgbId === cfg.rgb);
            });
        }
        const efWrap = document.getElementById('pcRgbEffects');
        if (efWrap && efWrap.childElementCount !== PC_OPTS.effect.length) {
            efWrap.textContent = '';
            PC_OPTS.effect.forEach(o => {
                const b = document.createElement('button');
                b.type = 'button';
                b.className = 'pc-effect-btn';
                b.dataset.effId = o.id;
                b.textContent = o.label;
                b.addEventListener('click', () => {
                    cfg.effect = o.id;
                    if (window.playSfx) window.playSfx('click');
                    saveCfg(); renderMetrics();
                });
                efWrap.appendChild(b);
            });
        }
        if (efWrap) {
            efWrap.querySelectorAll('.pc-effect-btn').forEach(b => {
                const active = b.dataset.effId === cfg.effect;
                b.classList.toggle('is-active', active);
                b.setAttribute('aria-pressed', active ? 'true' : 'false');
            });
        }
        const tag = document.getElementById('pcRgbActiveTag');
        if (tag) {
            const themeObj = PC_OPTS.rgb.find(o => o.id === cfg.rgb) || PC_OPTS.rgb[0];
            tag.textContent = cfg.rgb === 'off' ? 'LIGHTS OFF' : (themeObj.id.toUpperCase() + ' · ' + (cfg.effect || 'wave').toUpperCase());
        }
    }
    function populateSelects() {
        const map = { pcSelCpu: 'cpu', pcSelGpu: 'gpu', pcSelRam: 'ram', pcSelSsd: 'ssd', pcSelCooler: 'cooler', pcSelPsu: 'psu', pcSelRgb: 'rgb' };
        Object.keys(map).forEach(id => {
            const sel = document.getElementById(id);
            if (!sel) return;
            if (sel.options.length !== PC_OPTS[map[id]].length) { while (sel.firstChild) sel.removeChild(sel.firstChild);
                PC_OPTS[map[id]].forEach(o => {
                    const opt = document.createElement('option');
                    opt.value = o.id; opt.textContent = o.label;
                    sel.appendChild(opt);
                });
            }
            sel.value = cfg[map[id]];
        });
        renderRgbControls();
    }
    function renderMetrics() {
        const f = (k) => PC_OPTS[k].find(o => o.id === cfg[k]) || PC_OPTS[k][0];
        const watts = f('cpu').w + f('gpu').w + f('ram').w + f('ssd').w + f('cooler').w + 80;
        const psuCap = f('psu').cap;
        const cool = Math.max(55, Math.min(99, f('cooler').cool - Math.round(watts / 95)));
        const fps = Math.round((f('cpu').fps * 0.4 + f('gpu').fps * 0.6) + f('ram').fps + f('ssd').fps);
        const wEl = document.getElementById('pcMetricWatts');
        const cEl = document.getElementById('pcMetricCool');
        const fEl = document.getElementById('pcMetricFps');
        const bw = document.getElementById('pcBarWatts');
        const bc = document.getElementById('pcBarCool');
        const bf = document.getElementById('pcBarFps');
        if (wEl) { wEl.textContent = watts + 'W / ' + psuCap + 'W'; wEl.style.color = watts > psuCap ? '#f43f5e' : '#34d399'; }
        if (cEl) cEl.textContent = cool + '%';
        if (fEl) fEl.textContent = fps + ' FPS';
        if (bw) { bw.style.width = Math.min(100, Math.round((watts / psuCap) * 100)) + '%'; bw.className = 'pc-metric-fill ' + (watts > psuCap ? 'is-crimson' : watts / psuCap > 0.8 ? 'is-amber' : 'is-lime'); }
        if (bc) bc.style.width = Math.min(100, cool) + '%';
        if (bf) bf.style.width = Math.min(100, Math.round((fps / 345) * 100)) + '%';
        renderRgbControls();
        if (typeof window.applyPcConfig3D === 'function') window.applyPcConfig3D(cfg);
    }
    window.openPcSpecsModal = function () {
        loadCfg(); populateSelects(); renderMetrics();
        const m = document.getElementById('pcSpecsModal');
        if (m) m.classList.remove('hidden');
    };
    window.closePcSpecsModal = function () {
        const m = document.getElementById('pcSpecsModal');
        if (m) m.classList.add('hidden');
    };
    window.updatePcSpecs = function () {
        const map = { pcSelCpu: 'cpu', pcSelGpu: 'gpu', pcSelRam: 'ram', pcSelSsd: 'ssd', pcSelCooler: 'cooler', pcSelPsu: 'psu', pcSelRgb: 'rgb' };
        Object.keys(map).forEach(id => {
            const sel = document.getElementById(id);
            if (sel && PC_OPTS[map[id]].some(o => o.id === sel.value)) cfg[map[id]] = sel.value;
        });
        saveCfg(); renderMetrics();
    };
    window.resetPcSpecs = function () {
        cfg = Object.assign({}, DEF);
        saveCfg(); populateSelects(); renderMetrics();
    };
    loadCfg();
    setTimeout(() => { if (typeof window.applyPcConfig3D === 'function') window.applyPcConfig3D(cfg); }, 1200);
})();
