/* ============================================================
   CyberCritters Digital Crib
   Room interactions, Y2K window manager, virtual pets, arcade,
   CyberCoins, decor and the terminal.

   Ported from the digital-crib reference. The blog section reads
   the site's real data/articles.json instead of demo posts.
   ============================================================ */

// -----------------------------------------------------------------
        // 1. CYBER-CRITTERS ROSTER (BOSTON TERRIER, HUSKY, BEAR CUB, HEDGEHOG)
        // -----------------------------------------------------------------
        const CRITTER_DB = [
            {
                id: 'iggybyte',
                name: 'IGGY-BYTE',
                icon: '🐶',
                type: 'CYBER BOSTON TERRIER',
                cost: 0,
                unlocked: true,
                quote: 'Secure Your Paw! Perimeter firewall active & chasing glowing data orbs!',
                svg: `
                    <g>
                        <!-- Outer Holo Ring -->
                        <circle cx="45" cy="36" r="34" fill="rgba(19, 27, 38, 0.85)" stroke="#5ef2e4" stroke-width="2.5"/>
                        <!-- Tall Boston Terrier Ears -->
                        <polygon points="22,28 16,3 36,18" fill="#131720" stroke="#5ef2e4" stroke-width="2"/>
                        <polygon points="23,25 19,8 33,19" fill="#e598a8"/>
                        <polygon points="68,28 74,3 54,18" fill="#131720" stroke="#5ef2e4" stroke-width="2"/>
                        <polygon points="67,25 71,8 57,19" fill="#e598a8"/>
                        <!-- Cybernetic Motherboard Neck & Chest -->
                        <path d="M25,46 L29,66 L61,66 L65,46 Z" fill="#131720" stroke="#5ef2e4" stroke-width="2"/>
                        <!-- Glowing Circuit Traces on Chest -->
                        <line x1="36" y1="50" x2="36" y2="64" stroke="#00f3ff" stroke-width="2"/>
                        <line x1="45" y1="50" x2="45" y2="64" stroke="#39ff14" stroke-width="2"/>
                        <line x1="54" y1="50" x2="54" y2="64" stroke="#ff00a0" stroke-width="2"/>
                        <rect x="33" y="55" width="5" height="5" fill="#00f3ff"/>
                        <rect x="42.5" y="56" width="5" height="5" fill="#cbd5e1"/>
                        <rect x="52" y="55" width="5" height="5" fill="#ff00a0"/>
                        <!-- Boston Terrier Tuxedo Head -->
                        <ellipse cx="45" cy="30" rx="21" ry="18" fill="#131720" stroke="#5ef2e4" stroke-width="2"/>
                        <!-- White Blaze & Muzzle -->
                        <path d="M41,13 C45,12 49,13 49,13 L53,42 C45,47 37,42 37,42 Z" fill="#ffffff"/>
                        <!-- White Eyebrow Spots -->
                        <ellipse cx="36" cy="21" rx="2.5" ry="1.8" fill="#ffffff"/>
                        <ellipse cx="54" cy="21" rx="2.5" ry="1.8" fill="#ffffff"/>
                        <!-- Expressive Brown/Black Eyes with White Catchlights -->
                        <circle cx="34" cy="28" r="5.5" fill="#422614" stroke="#ffffff" stroke-width="1.5"/>
                        <circle cx="34" cy="28" r="3" fill="#090414"/>
                        <circle cx="32.5" cy="26.5" r="1.3" fill="#ffffff"/>
                        <circle cx="56" cy="28" r="5.5" fill="#422614" stroke="#ffffff" stroke-width="1.5"/>
                        <circle cx="56" cy="28" r="3" fill="#090414"/>
                        <circle cx="54.5" cy="26.5" r="1.3" fill="#ffffff"/>
                        <!-- Pink Cyber Cheeks -->
                        <circle cx="26" cy="34" r="3.5" fill="#f472b6"/>
                        <circle cx="64" cy="34" r="3.5" fill="#f472b6"/>
                        <!-- Nose & Smile -->
                        <ellipse cx="45" cy="34" rx="5.5" ry="4" fill="#0f172a"/>
                        <path d="M39,40 Q45,44 51,40" fill="none" stroke="#131720" stroke-width="2" stroke-linecap="round"/>
                        <!-- Cyber Collar with X Node -->
                        <path d="M27,46 Q45,51 63,46" fill="none" stroke="#00f3ff" stroke-width="3.5"/>
                        <circle cx="45" cy="48" r="4" fill="#131720" stroke="#00f3ff" stroke-width="1.5"/>
                        <!-- Floating Glowing Cyan Data Orb -->
                        <circle cx="77" cy="48" r="8" fill="#00f3ff" stroke="#ffffff" stroke-width="1.5"/>
                    </g>
                `
            },
            {
                id: 'kodavolt',
                name: 'KODA-VOLT',
                icon: '🐺',
                type: 'CYBER HUSKY PUP',
                cost: 100,
                unlocked: true,
                quote: 'Awooo-byte! Arctic frost-firewall online — tracking zero-day packets!',
                svg: `
                    <g>
                        <circle cx="45" cy="36" r="34" fill="rgba(12, 25, 46, 0.85)" stroke="#00f3ff" stroke-width="2.5"/>
                        <!-- Pointed Fluffy Husky Ears -->
                        <polygon points="20,26 15,3 35,16" fill="#334155" stroke="#00f3ff" stroke-width="2"/>
                        <polygon points="22,23 19,8 31,17" fill="#cbd5e1"/>
                        <polygon points="70,26 75,3 55,16" fill="#334155" stroke="#00f3ff" stroke-width="2"/>
                        <polygon points="68,23 71,8 59,17" fill="#cbd5e1"/>
                        <!-- Cyber Husky Chest & Fluff -->
                        <path d="M25,46 L29,66 L61,66 L65,46 Z" fill="#334155" stroke="#00f3ff" stroke-width="2"/>
                        <polygon points="35,47 45,63 55,47" fill="#f8fafc"/>
                        <!-- Husky Head -->
                        <ellipse cx="45" cy="30" rx="22" ry="18" fill="#334155" stroke="#00f3ff" stroke-width="2"/>
                        <!-- Classic Husky White Facial Mask -->
                        <path d="M28,30 C28,20 38,20 45,26 C52,20 62,20 62,30 C62,41 55,46 45,46 C35,46 28,41 28,30 Z" fill="#f8fafc"/>
                        <!-- Piercing Ice-Blue Cyber Husky Eyes -->
                        <circle cx="35" cy="29" r="5" fill="#00f3ff" stroke="#0f172a" stroke-width="1.5"/>
                        <circle cx="35" cy="29" r="2.2" fill="#090414"/>
                        <circle cx="33.5" cy="27.5" r="1.2" fill="#ffffff"/>
                        <circle cx="55" cy="29" r="5" fill="#00f3ff" stroke="#0f172a" stroke-width="1.5"/>
                        <circle cx="55" cy="29" r="2.2" fill="#090414"/>
                        <circle cx="53.5" cy="27.5" r="1.2" fill="#ffffff"/>
                        <!-- Nose & Happy Husky Grin -->
                        <polygon points="41,35 49,35 45,40" fill="#0f172a"/>
                        <path d="M38,41 Q45,46 52,41" fill="none" stroke="#0f172a" stroke-width="2" stroke-linecap="round"/>
                        <path d="M42,43 Q45,49 48,43" fill="#ff00a0"/>
                        <!-- Glowing Neon Collar -->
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

        let currentBlogCategory = 'ALL';

        function renderBlogPosts() {
            revealAdminTools();
            const listEl = document.getElementById('blogListView');
            const readerEl = document.getElementById('blogReaderView');
            if (!listEl || !readerEl) return;

            listEl.classList.remove('hidden');
            readerEl.classList.add('hidden');

            if (!BLOG_POSTS.length) {
                listEl.innerHTML = `<div class="p-4 text-center text-gray-400 border border-cyan-500/30 rounded bg-black/50 font-silk">Loading CyberCritters intel\u2026</div>`;
                return;
            }

            const query = (document.getElementById('blogSearchInput')?.value || '').toLowerCase();
            const filtered = BLOG_POSTS.filter(post => {
                const matchCat = currentBlogCategory === 'ALL' || post.category === currentBlogCategory;
                const matchQuery = post.title.toLowerCase().includes(query) ||
                                   post.summary.toLowerCase().includes(query) ||
                                   post.author.toLowerCase().includes(query) ||
                                   post.category.toLowerCase().includes(query);
                return matchCat && matchQuery;
            });

            if (filtered.length === 0) {
                listEl.innerHTML = `<div class="p-4 text-center text-gray-400 border border-cyan-500/30 rounded bg-black/50">No matching cybersecurity intel posts found. Try clearing your filter!</div>`;
                return;
            }

            listEl.innerHTML = filtered.map(post => `
                <div class="bg-[#120b24] border border-cyan-500/50 hover:border-[#00f3ff] p-3 rounded transition flex flex-col justify-between gap-2">
                    <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span class="bg-cyan-950 border border-cyan-400 text-[#00f3ff] px-2 py-0.5 rounded font-pixel text-[8px]">${escAttr(post.category)}</span>
                        <span class="text-gray-400 font-silk">${escAttr(post.dateLabel)} // ${escAttr(post.readTime)}</span>
                    </div>
                    ${post.imageSrc ? `<img src="${escAttr(post.imageSrc)}" alt="${escAttr(post.imageAlt)}" loading="lazy" class="w-full h-28 object-cover rounded border border-cyan-500/40"/>` : ''}
                    <h3 class="font-pixel text-xs text-[#fff01f] leading-snug">${escHtml(post.title)}</h3>
                    <div class="text-[11px] text-[#39ff14] font-silk">by ${escHtml(post.author)}</div>
                    <p class="text-sm text-gray-300">${escHtml(post.summary)}</p>
                    <div class="flex flex-wrap justify-end gap-1.5 pt-1">
                        ${adminUnlocked() && post.id ? `<button onclick="openArticleEditor('${escAttr(post.id)}')"
                            class="y2k-btn px-3 py-1 rounded font-pixel text-[8px] text-[#00f3ff]">EDIT</button>` : ''}
                        <button onclick="openBlogArticle('${escAttr(post.id)}')" class="y2k-btn px-3 py-1 rounded font-pixel text-[8px] text-[#39ff14]">
                            READ INTEL \u25b6
                        </button>
                    </div>
                </div>
            `).join('');
        }

        function escHtml(value) {
            const div = document.createElement('div');
            div.textContent = String(value == null ? '' : value);
            return div.innerHTML;
        }

        function escAttr(value) {
            return escHtml(value).replace(/"/g, '&quot;').replace(/'/g, '&#39;');
        }

        function setBlogCategory(cat) {
            playSfx('click');
            currentBlogCategory = cat;
            renderBlogPosts();
        }

        function filterBlogPosts() {
            renderBlogPosts();
        }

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
            listEl.classList.add('hidden');
            readerEl.classList.remove('hidden');

            readerEl.innerHTML = `
                <div class="flex items-center justify-between border-b border-cyan-500/40 pb-2">
                    <button onclick="closeRoomArticle()" class="y2k-btn px-2.5 py-1 rounded font-pixel text-[8px] text-cyan-300">\u25c0 BACK TO ALL POSTS</button>
                    <span class="text-xs text-[#39ff14] font-silk">${escAttr(post.category)}</span>
                </div>
                <iframe id="cribArticleFrame" title="${escAttr(post.title)}"
                        class="w-full rounded border border-cyan-500/40 bg-white"
                        style="height:70vh;" loading="lazy"
                        src="article.html?id=${encodeURIComponent(post.id)}"></iframe>
            `;
        }

        function closeRoomArticle() {
            const frame = document.getElementById('cribArticleFrame');
            if (frame) frame.src = 'about:blank';
            renderBlogPosts();
        }
        window.closeRoomArticle = closeRoomArticle;

        /* The framed article reports its own height so the room window scrolls
           the piece as one page instead of nesting a second scrollbar. */
        window.addEventListener('message', function (event) {
            if (event.origin !== window.location.origin) return;
            const h = event.data && event.data.cribArticleHeight;
            if (!h || typeof h !== 'number') return;
            const frame = document.getElementById('cribArticleFrame');
            if (frame) frame.style.height = Math.max(320, Math.min(h + 24, 20000)) + 'px';
        });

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

        function claimCertReward() {
            playSfx('powerup');
            state.bitz += 25;
            updateStatsUI();
            const btn = event?.currentTarget;
            if (btn) btn.textContent = '✓ OFFICIAL PAW SEAL REGISTERED! (+25 BITZ)';
        }

        // -----------------------------------------------------------------
        // 1D. OFFICIAL CYBERCRITTERS SOCIALS & GOOGLE FORM CONFIGURATION
        // -----------------------------------------------------------------
        const DEFAULT_SOCIAL_CONFIG = {
            email: 'CyberCrittersCEO@gmail.com',
            coffee: 'https://buymeacoffee.com/cybercritters',
            discord: 'https://discord.com/invite/MrxcFZxg7A',
            reddit: 'https://www.reddit.com/r/CyberCritters/',
            linkedin: 'https://www.linkedin.com/company/cybercritters/posts/?feedView=all',
            contactForm: 'https://docs.google.com/forms/d/e/1FAIpQLScG01qvbzuL1TJUGbQuSAB-mWb_0QX9uMf7QnUFSmRPn3S9rQ/viewform?usp=dialog',
            volunteerForm: 'https://docs.google.com/forms/d/e/1FAIpQLSdE4NfHdzFXl__W7p0G-Ibrvno_IBgtQWLG_mKsjw113AghgA/viewform'
        };

        let SOCIAL_CONFIG = { ...DEFAULT_SOCIAL_CONFIG };

        function loadSocialConfig() {
            try {
                const saved = localStorage.getItem('cybercritters_social_cfg');
                if (saved) {
                    SOCIAL_CONFIG = { ...DEFAULT_SOCIAL_CONFIG, ...JSON.parse(saved) };
                }
            } catch (e) {}
            applySocialConfigToDOM();
        }

        function applySocialConfigToDOM() {
            const setHref = (id, url) => {
                const el = document.getElementById(id);
                if (el) el.href = url;
            };
            setHref('linkBuyMeACoffee', SOCIAL_CONFIG.coffee);
            setHref('linkDiscord', SOCIAL_CONFIG.discord);
            setHref('linkReddit', SOCIAL_CONFIG.reddit);
            setHref('linkLinkedin', SOCIAL_CONFIG.linkedin);
            setHref('linkContactForm', SOCIAL_CONFIG.contactForm);
            setHref('linkVolunteerForm', SOCIAL_CONFIG.volunteerForm);

            const cfgContact = document.getElementById('cfgContactForm');
            if (cfgContact) {
                cfgContact.value = SOCIAL_CONFIG.contactForm;
                document.getElementById('cfgVolunteerForm').value = SOCIAL_CONFIG.volunteerForm;
                document.getElementById('cfgDiscordUrl').value = SOCIAL_CONFIG.discord;
                document.getElementById('cfgCoffeeUrl').value = SOCIAL_CONFIG.coffee;
            }
        }

        function toggleSocialUrlConfig() {
            playSfx('click');
            const panel = document.getElementById('socialUrlConfigPanel');
            panel.classList.toggle('hidden');
            applySocialConfigToDOM();
        }

        function saveSocialUrls() {
            SOCIAL_CONFIG.contactForm = document.getElementById('cfgContactForm').value.trim() || DEFAULT_SOCIAL_CONFIG.contactForm;
            SOCIAL_CONFIG.volunteerForm = document.getElementById('cfgVolunteerForm').value.trim() || DEFAULT_SOCIAL_CONFIG.volunteerForm;
            SOCIAL_CONFIG.discord = document.getElementById('cfgDiscordUrl').value.trim() || DEFAULT_SOCIAL_CONFIG.discord;
            SOCIAL_CONFIG.coffee = document.getElementById('cfgCoffeeUrl').value.trim() || DEFAULT_SOCIAL_CONFIG.coffee;
            try {
                localStorage.setItem('cybercritters_social_cfg', JSON.stringify(SOCIAL_CONFIG));
            } catch (e) {}
            applySocialConfigToDOM();
            document.getElementById('socialUrlConfigPanel').classList.add('hidden');
            showSocialToast('✓ Official Portal URLs saved!');
            playSfx('powerup');
        }

        function resetSocialUrls() {
            SOCIAL_CONFIG = { ...DEFAULT_SOCIAL_CONFIG };
            try {
                localStorage.removeItem('cybercritters_social_cfg');
            } catch (e) {}
            applySocialConfigToDOM();
            showSocialToast('Reset to default CyberCritters URLs');
            playSfx('click');
        }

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
            window.open(`mailto:CyberCrittersCEO@gmail.com?subject=${subject}&body=${body}`, '_blank');
            input.value = '';
            showSocialToast('✉️ Opening email client to CyberCrittersCEO@gmail.com!');
        }

        // -----------------------------------------------------------------
        // 2. SOUND ENGINE (Web Audio API Retro Synth & SFX)
        // -----------------------------------------------------------------
        let audioCtx = null;
        let isMusicPlaying = false;
        let currentTrackIndex = 0;
        let musicInterval = null;
        let noteStep = 0;

        const SYNTH_TRACKS = [
            {
                title: '01. CYBER-CRIB CHIPTUNE GROOVE (125 BPM)',
                bpm: 125,
                notes: [261.63, 329.63, 392.00, 523.25, 392.00, 329.63, 293.66, 349.23]
            },
            {
                title: '02. NEON ARCADE NIGHTDRIVE (140 BPM)',
                bpm: 140,
                notes: [220.00, 261.63, 329.63, 440.00, 329.63, 261.63, 196.00, 246.94]
            },
            {
                title: '03. STARLIGHT TERRARIUM LOFI (95 BPM)',
                bpm: 95,
                notes: [196.00, 246.94, 293.66, 392.00, 329.63, 293.66, 246.94, 220.00]
            },
            {
                title: '04. O-Zone - Dragostea Din Tei (Numa Numa) (130 BPM)',
                bpm: 130,
                notes: [
                    349.23, 392.00, 440.00, 440.00, 392.00, 349.23, 392.00, 0,
                    440.00, 523.25, 440.00, 392.00, 349.23, 392.00, 349.23, 0,
                    440.00, 440.00, 523.25, 440.00, 392.00, 349.23, 392.00, 440.00,
                    392.00, 349.23, 329.63, 293.66, 349.23, 329.63, 293.66, 0
                ]
            },
            {
                title: '05. Basshunter - DotA (140 BPM)',
                bpm: 140,
                notes: [
                    293.66, 349.23, 440.00, 440.00, 392.00, 349.23, 392.00, 440.00,
                    349.23, 293.66, 349.23, 440.00, 392.00, 349.23, 329.63, 293.66,
                    293.66, 349.23, 440.00, 440.00, 466.16, 440.00, 392.00, 349.23,
                    392.00, 440.00, 349.23, 293.66, 329.63, 349.23, 293.66, 0
                ]
            },
            {
                title: '06. Basshunter - All I Ever Wanted (140 BPM)',
                bpm: 140,
                notes: [
                    440.00, 523.25, 587.33, 659.25, 659.25, 587.33, 523.25, 440.00,
                    349.23, 440.00, 523.25, 587.33, 587.33, 523.25, 493.88, 392.00,
                    440.00, 523.25, 587.33, 659.25, 783.99, 659.25, 587.33, 523.25,
                    493.88, 587.33, 523.25, 493.88, 440.00, 440.00, 329.63, 440.00
                ]
            },
            {
                title: '07. Basshunter - Boten Anna (140 BPM)',
                bpm: 140,
                notes: [
                    440.00, 523.25, 587.33, 659.25, 587.33, 523.25, 440.00, 0,
                    392.00, 440.00, 523.25, 587.33, 523.25, 493.88, 392.00, 0,
                    349.23, 440.00, 523.25, 587.33, 659.25, 587.33, 523.25, 440.00,
                    493.88, 523.25, 493.88, 392.00, 440.00, 440.00, 0, 0
                ]
            },
            {
                title: '08. Cascada - Everytime We Touch (142 BPM)',
                bpm: 142,
                notes: [
                    349.23, 415.30, 466.16, 523.25, 523.25, 466.16, 415.30, 466.16,
                    415.30, 349.23, 349.23, 415.30, 466.16, 523.25, 554.37, 523.25,
                    466.16, 415.30, 466.16, 523.25, 622.25, 554.37, 523.25, 466.16,
                    415.30, 466.16, 415.30, 392.00, 349.23, 349.23, 0, 0
                ]
            },
            {
                title: '09. Benny Benassi - Satisfaction (130 BPM)',
                bpm: 130,
                notes: [
                    246.94, 0, 246.94, 261.63, 246.94, 0, 220.00, 246.94,
                    246.94, 0, 246.94, 293.66, 261.63, 0, 246.94, 220.00,
                    246.94, 0, 246.94, 261.63, 246.94, 0, 220.00, 196.00,
                    185.00, 0, 196.00, 220.00, 246.94, 0, 246.94, 0
                ]
            },
            {
                title: '10. Spice Girls - Wannabe (110 BPM)',
                bpm: 110,
                notes: [
                    392.00, 392.00, 392.00, 392.00, 440.00, 493.88, 523.25, 493.88,
                    440.00, 392.00, 329.63, 392.00, 440.00, 392.00, 329.63, 0,
                    523.25, 523.25, 523.25, 493.88, 440.00, 392.00, 440.00, 493.88,
                    523.25, 587.33, 523.25, 493.88, 523.25, 0, 0, 0
                ]
            },
            {
                title: '11. S3RL - Pika Girl (175 BPM)',
                bpm: 175,
                notes: [
                    523.25, 659.25, 783.99, 880.00, 783.99, 659.25, 523.25, 587.33,
                    659.25, 783.99, 880.00, 987.77, 880.00, 783.99, 659.25, 587.33,
                    698.46, 880.00, 783.99, 659.25, 587.33, 698.46, 659.25, 523.25,
                    587.33, 659.25, 587.33, 493.88, 523.25, 523.25, 0, 0
                ]
            },
            {
                title: '12. Caramell - Caramelldansen (165 BPM)',
                bpm: 165,
                notes: [
                    369.99, 493.88, 554.37, 587.33, 493.88, 554.37, 587.33, 659.25,
                    739.99, 659.25, 587.33, 554.37, 493.88, 554.37, 493.88, 369.99,
                    392.00, 493.88, 587.33, 659.25, 739.99, 659.25, 587.33, 554.37,
                    587.33, 554.37, 493.88, 466.16, 493.88, 493.88, 0, 0
                ]
            },
            {
                title: '13. Jenny Rom - Blondie Girl (155 BPM)',
                bpm: 155,
                notes: [
                    659.25, 587.33, 523.25, 587.33, 659.25, 659.25, 659.25, 0,
                    587.33, 587.33, 587.33, 0, 659.25, 783.99, 783.99, 0,
                    659.25, 587.33, 523.25, 587.33, 659.25, 659.25, 659.25, 587.33,
                    523.25, 587.33, 659.25, 587.33, 523.25, 523.25, 0, 0
                ]
            },
            {
                title: '14. Eiffel 65 - Blue (Da Ba Dee) (128 BPM)',
                bpm: 128,
                notes: [
                    392.00, 466.16, 622.25, 392.00, 523.25, 587.33, 622.25, 392.00,
                    415.30, 622.25, 523.25, 466.16, 392.00, 466.16, 622.25, 392.00,
                    523.25, 587.33, 622.25, 698.46, 587.33, 466.16, 392.00, 466.16,
                    523.25, 587.33, 523.25, 466.16, 392.00, 392.00, 0, 0
                ]
            },
            {
                title: '15. Crazy Frog - Axel F (120 BPM)',
                bpm: 120,
                notes: [
                    349.23, 0, 415.30, 349.23, 349.23, 466.16, 349.23, 311.13,
                    349.23, 0, 523.25, 349.23, 349.23, 554.37, 523.25, 415.30,
                    349.23, 523.25, 698.46, 349.23, 311.13, 311.13, 261.63, 392.00,
                    349.23, 349.23, 0, 0, 0, 0, 0, 0
                ]
            },
            {
                title: '16. Rednex - Cotton Eye Joe (132 BPM)',
                bpm: 132,
                notes: [
                    440.00, 440.00, 523.25, 440.00, 392.00, 329.63, 392.00, 440.00,
                    440.00, 523.25, 587.33, 659.25, 587.33, 523.25, 440.00, 0,
                    440.00, 440.00, 523.25, 440.00, 392.00, 329.63, 392.00, 440.00,
                    523.25, 493.88, 392.00, 329.63, 440.00, 440.00, 0, 0
                ]
            },
            {
                title: '17. Scatman John - Scatman (136 BPM)',
                bpm: 136,
                notes: [
                    493.88, 493.88, 369.99, 493.88, 587.33, 554.37, 493.88, 440.00,
                    493.88, 493.88, 369.99, 493.88, 659.25, 587.33, 554.37, 440.00,
                    493.88, 587.33, 739.99, 659.25, 587.33, 554.37, 493.88, 440.00,
                    392.00, 369.99, 329.63, 369.99, 493.88, 493.88, 0, 0
                ]
            },
            {
                title: '18. Toy-Box - Superstar (134 BPM)',
                bpm: 134,
                notes: [
                    523.25, 659.25, 783.99, 783.99, 880.00, 783.99, 659.25, 523.25,
                    587.33, 698.46, 880.00, 880.00, 783.99, 698.46, 587.33, 493.88,
                    523.25, 659.25, 783.99, 783.99, 880.00, 783.99, 659.25, 523.25,
                    587.33, 659.25, 587.33, 493.88, 523.25, 523.25, 0, 0
                ]
            },
            {
                title: '19. Vengaboys - Boom, Boom, Boom, Boom!! (138 BPM)',
                bpm: 138,
                notes: [
                    369.99, 0, 369.99, 0, 369.99, 0, 369.99, 0,
                    369.99, 440.00, 493.88, 440.00, 369.99, 329.63, 293.66, 329.63,
                    369.99, 0, 369.99, 0, 369.99, 0, 369.99, 0,
                    440.00, 493.88, 440.00, 369.99, 329.63, 293.66, 293.66, 0
                ]
            },
            {
                title: '20. Vengaboys - We Like to Party! (136 BPM)',
                bpm: 136,
                notes: [
                    587.33, 493.88, 392.00, 493.88, 587.33, 493.88, 392.00, 0,
                    587.33, 493.88, 392.00, 493.88, 659.25, 587.33, 493.88, 0,
                    523.25, 440.00, 369.99, 440.00, 523.25, 440.00, 369.99, 0,
                    587.33, 523.25, 493.88, 440.00, 392.00, 392.00, 0, 0
                ]
            },
            {
                title: '21. Haddaway - What Is Love (124 BPM)',
                bpm: 124,
                notes: [
                    392.00, 392.00, 466.16, 392.00, 392.00, 466.16, 523.25, 466.16,
                    349.23, 349.23, 415.30, 349.23, 349.23, 415.30, 466.16, 415.30,
                    311.13, 311.13, 392.00, 311.13, 311.13, 392.00, 415.30, 392.00,
                    293.66, 293.66, 349.23, 293.66, 392.00, 392.00, 0, 0
                ]
            },
            {
                title: '22. Darude - Sandstorm (136 BPM)',
                bpm: 136,
                notes: [
                    493.88, 493.88, 493.88, 493.88, 493.88, 0, 493.88, 493.88,
                    493.88, 493.88, 493.88, 493.88, 493.88, 659.25, 659.25, 659.25,
                    659.25, 659.25, 659.25, 659.25, 587.33, 587.33, 587.33, 587.33,
                    587.33, 587.33, 587.33, 440.00, 493.88, 493.88, 493.88, 0
                ]
            },
            {
                title: '23. Alice Deejay - Better Off Alone (137 BPM)',
                bpm: 137,
                notes: [
                    493.88, 0, 415.30, 493.88, 0, 493.88, 440.00, 0,
                    369.99, 0, 659.25, 659.25, 0, 622.25, 493.88, 0,
                    493.88, 0, 415.30, 493.88, 0, 493.88, 440.00, 0,
                    369.99, 0, 493.88, 493.88, 0, 440.00, 369.99, 0
                ]
            },
            {
                title: '24. Gigi D\'Agostino - L\'Amour Toujours (139 BPM)',
                bpm: 139,
                notes: [
                    369.99, 0, 587.33, 554.37, 493.88, 440.00, 493.88, 440.00,
                    392.00, 369.99, 329.63, 293.66, 369.99, 329.63, 293.66, 0,
                    369.99, 0, 587.33, 554.37, 493.88, 440.00, 493.88, 554.37,
                    587.33, 659.25, 587.33, 554.37, 493.88, 493.88, 0, 0
                ]
            },
            {
                title: '25. ATC - Around the World (La La La La La) (132 BPM)',
                bpm: 132,
                notes: [
                    440.00, 523.25, 587.33, 587.33, 587.33, 659.25, 523.25, 440.00,
                    392.00, 440.00, 523.25, 523.25, 523.25, 587.33, 493.88, 392.00,
                    440.00, 523.25, 587.33, 587.33, 587.33, 659.25, 523.25, 440.00,
                    493.88, 523.25, 493.88, 392.00, 440.00, 440.00, 0, 0
                ]
            },
            {
                title: '26. Aqua - Barbie Girl (130 BPM)',
                bpm: 130,
                notes: [
                    415.30, 329.63, 415.30, 554.37, 440.00, 0, 369.99, 311.13,
                    369.99, 493.88, 415.30, 0, 329.63, 277.18, 329.63, 440.00,
                    369.99, 0, 369.99, 415.30, 440.00, 415.30, 329.63, 0,
                    415.30, 329.63, 415.30, 554.37, 440.00, 440.00, 0, 0
                ]
            },
            {
                title: '27. Smile.dk - Butterfly (DDR Classic) (135 BPM)',
                bpm: 135,
                notes: [
                    659.25, 587.33, 523.25, 587.33, 659.25, 659.25, 659.25, 0,
                    587.33, 587.33, 587.33, 0, 659.25, 783.99, 783.99, 0,
                    659.25, 587.33, 523.25, 587.33, 659.25, 659.25, 659.25, 0,
                    587.33, 587.33, 659.25, 587.33, 523.25, 523.25, 0, 0
                ]
            },
            {
                title: '28. S3RL - Pretty Rave Girl (175 BPM)',
                bpm: 175,
                notes: [
                    587.33, 466.16, 392.00, 466.16, 587.33, 622.25, 587.33, 523.25,
                    466.16, 440.00, 466.16, 523.25, 587.33, 466.16, 392.00, 0,
                    587.33, 466.16, 392.00, 466.16, 698.46, 622.25, 587.33, 523.25,
                    466.16, 523.25, 466.16, 440.00, 392.00, 392.00, 0, 0
                ]
            },
            {
                title: '29. S3RL - MTC (175 BPM)',
                bpm: 175,
                notes: [
                    698.46, 659.25, 587.33, 523.25, 587.33, 659.25, 698.46, 880.00,
                    783.99, 698.46, 659.25, 587.33, 659.25, 698.46, 783.99, 659.25,
                    698.46, 659.25, 587.33, 523.25, 440.00, 523.25, 587.33, 698.46,
                    659.25, 587.33, 523.25, 587.33, 698.46, 698.46, 0, 0
                ]
            },
            {
                title: '30. Nightcore - Rockefeller Street (162 BPM)',
                bpm: 162,
                notes: [
                    440.00, 440.00, 523.25, 493.88, 440.00, 392.00, 329.63, 392.00,
                    440.00, 440.00, 523.25, 493.88, 440.00, 392.00, 440.00, 0,
                    523.25, 523.25, 587.33, 659.25, 587.33, 523.25, 493.88, 440.00,
                    493.88, 523.25, 493.88, 392.00, 440.00, 440.00, 0, 0
                ]
            },
            {
                title: '31. Gunther - Ding Dong Song (132 BPM)',
                bpm: 132,
                notes: [
                    369.99, 440.00, 493.88, 440.00, 369.99, 329.63, 369.99, 0,
                    369.99, 440.00, 493.88, 587.33, 554.37, 493.88, 440.00, 0,
                    369.99, 440.00, 493.88, 440.00, 369.99, 329.63, 369.99, 440.00,
                    493.88, 440.00, 369.99, 329.63, 293.66, 293.66, 0, 0
                ]
            },
            {
                title: '32. Daft Punk - Around the World (121 BPM)',
                bpm: 121,
                notes: [
                    329.63, 392.00, 440.00, 392.00, 329.63, 293.66, 329.63, 0,
                    392.00, 440.00, 493.88, 440.00, 392.00, 329.63, 392.00, 0,
                    329.63, 392.00, 440.00, 493.88, 523.25, 493.88, 440.00, 392.00,
                    329.63, 293.66, 329.63, 392.00, 329.63, 329.63, 0, 0
                ]
            },
            {
                title: '33. Daft Punk - Harder, Better, Faster, Stronger (123 BPM)',
                bpm: 123,
                notes: [
                    369.99, 440.00, 493.88, 554.37, 493.88, 440.00, 369.99, 329.63,
                    369.99, 440.00, 493.88, 554.37, 659.25, 554.37, 493.88, 440.00,
                    369.99, 440.00, 493.88, 554.37, 493.88, 440.00, 369.99, 329.63,
                    277.18, 329.63, 369.99, 440.00, 369.99, 369.99, 0, 0
                ]
            },
            {
                title: '34. Zombie Nation - Kernkraft 400 (140 BPM)',
                bpm: 140,
                notes: [
                    329.63, 0, 329.63, 392.00, 329.63, 0, 293.66, 261.63,
                    246.94, 0, 246.94, 293.66, 261.63, 0, 246.94, 0,
                    329.63, 0, 329.63, 392.00, 440.00, 0, 392.00, 329.63,
                    293.66, 0, 261.63, 246.94, 329.63, 329.63, 0, 0
                ]
            },
            {
                title: '35. deadmau5 - Ghosts \'n\' Stuff (128 BPM)',
                bpm: 128,
                notes: [
                    466.16, 440.00, 392.00, 349.23, 392.00, 0, 293.66, 0,
                    466.16, 440.00, 392.00, 349.23, 392.00, 0, 261.63, 0,
                    466.16, 440.00, 392.00, 349.23, 392.00, 440.00, 466.16, 523.25,
                    587.33, 523.25, 466.16, 440.00, 392.00, 392.00, 0, 0
                ]
            },
            {
                title: '36. A-ha - Take On Me (169 BPM)',
                bpm: 169,
                notes: [
                    739.99, 739.99, 587.33, 493.88, 0, 493.88, 0, 659.25,
                    0, 659.25, 0, 659.25, 830.61, 830.61, 880.00, 987.77,
                    880.00, 880.00, 880.00, 659.25, 0, 587.33, 0, 739.99,
                    0, 739.99, 0, 739.99, 659.25, 659.25, 739.99, 659.25
                ]
            },
            {
                title: '37. Rick Astley - Never Gonna Give You Up (113 BPM)',
                bpm: 113,
                notes: [
                    466.16, 523.25, 554.37, 466.16, 698.46, 698.46, 622.25, 0,
                    466.16, 523.25, 554.37, 466.16, 622.25, 622.25, 554.37, 523.25,
                    466.16, 523.25, 554.37, 466.16, 554.37, 622.25, 523.25, 466.16,
                    415.30, 415.30, 622.25, 622.25, 554.37, 554.37, 0, 0
                ]
            },
            {
                title: '38. Toby Fox - Megalovania (240 BPM)',
                bpm: 240,
                notes: [
                    293.66, 293.66, 587.33, 0, 440.00, 0, 0, 415.30,
                    0, 392.00, 0, 349.23, 0, 293.66, 349.23, 392.00,
                    261.63, 261.63, 587.33, 0, 440.00, 0, 0, 415.30,
                    0, 392.00, 0, 349.23, 0, 293.66, 349.23, 392.00
                ]
            },
            {
                title: '39. Cascada - Evacuate the Dancefloor (128 BPM)',
                bpm: 128,
                notes: [
                    329.63, 392.00, 493.88, 493.88, 440.00, 392.00, 329.63, 0,
                    329.63, 392.00, 493.88, 587.33, 493.88, 440.00, 392.00, 0,
                    329.63, 392.00, 493.88, 493.88, 440.00, 392.00, 369.99, 329.63,
                    293.66, 329.63, 392.00, 369.99, 329.63, 329.63, 0, 0
                ]
            },
            {
                title: '40. Cascada - Miracle (142 BPM)',
                bpm: 142,
                notes: [
                    369.99, 440.00, 493.88, 554.37, 587.33, 554.37, 493.88, 440.00,
                    369.99, 440.00, 493.88, 440.00, 369.99, 329.63, 293.66, 0,
                    369.99, 440.00, 493.88, 554.37, 587.33, 659.26, 587.33, 554.37,
                    493.88, 440.00, 493.88, 440.00, 369.99, 369.99, 0, 0
                ]
            },
            {
                title: '41. DJ Sammy - Heaven (138 BPM)',
                bpm: 138,
                notes: [
                    523.25, 493.88, 440.00, 392.00, 329.63, 392.00, 440.00, 0,
                    523.25, 493.88, 440.00, 392.00, 329.63, 293.66, 261.63, 0,
                    440.00, 493.88, 523.25, 587.33, 659.26, 587.33, 523.25, 493.88,
                    523.25, 493.88, 440.00, 392.00, 440.00, 440.00, 0, 0
                ]
            },
            {
                title: '42. Ian Van Dahl - Castles in the Sky (138 BPM)',
                bpm: 138,
                notes: [
                    369.99, 440.00, 493.88, 440.00, 369.99, 329.63, 293.66, 329.63,
                    369.99, 440.00, 493.88, 587.33, 554.37, 493.88, 440.00, 0,
                    369.99, 440.00, 493.88, 440.00, 369.99, 329.63, 293.66, 329.63,
                    369.99, 329.63, 293.66, 277.18, 293.66, 293.66, 0, 0
                ]
            },
            {
                title: '43. Lasgo - Something (138 BPM)',
                bpm: 138,
                notes: [
                    440.00, 523.25, 659.26, 587.33, 523.25, 493.88, 440.00, 392.00,
                    440.00, 523.25, 659.26, 783.99, 659.26, 587.33, 523.25, 0,
                    440.00, 523.25, 659.26, 587.33, 523.25, 493.88, 523.25, 587.33,
                    659.26, 587.33, 523.25, 493.88, 440.00, 440.00, 0, 0
                ]
            },
            {
                title: '44. Fragma - Toca\'s Miracle (136 BPM)',
                bpm: 136,
                notes: [
                    329.63, 329.63, 392.00, 440.00, 493.88, 440.00, 392.00, 329.63,
                    293.66, 293.66, 369.99, 392.00, 440.00, 392.00, 369.99, 293.66,
                    329.63, 329.63, 392.00, 440.00, 493.88, 587.33, 493.88, 440.00,
                    392.00, 369.99, 329.63, 293.66, 329.63, 329.63, 0, 0
                ]
            },
            {
                title: '45. Robert Miles - Children (138 BPM)',
                bpm: 138,
                notes: [
                    349.23, 0, 523.25, 0, 415.30, 0, 349.23, 0,
                    392.00, 0, 415.30, 0, 392.00, 0, 349.23, 0,
                    523.25, 0, 415.30, 0, 349.23, 0, 392.00, 0,
                    415.30, 0, 554.37, 0, 523.25, 0, 415.30, 0
                ]
            },
            {
                title: '46. ATB - 9 PM (Till I Come) (130 BPM)',
                bpm: 130,
                notes: [
                    440.00, 0, 659.26, 0, 587.33, 0, 523.25, 0,
                    493.88, 0, 523.25, 0, 440.00, 0, 0, 0,
                    392.00, 0, 587.33, 0, 523.25, 0, 493.88, 0,
                    440.00, 0, 493.88, 0, 392.00, 0, 0, 0
                ]
            },
            {
                title: '47. Gigi D\'Agostino - Bla Bla Bla (133 BPM)',
                bpm: 133,
                notes: [
                    293.66, 293.66, 349.23, 293.66, 440.00, 440.00, 392.00, 349.23,
                    293.66, 293.66, 349.23, 293.66, 261.63, 261.63, 293.66, 0,
                    293.66, 293.66, 349.23, 293.66, 466.16, 440.00, 392.00, 349.23,
                    329.63, 349.23, 392.00, 329.63, 293.66, 293.66, 0, 0
                ]
            },
            {
                title: '48. Eiffel 65 - Move Your Body (130 BPM)',
                bpm: 130,
                notes: [
                    392.00, 466.16, 587.33, 392.00, 440.00, 523.25, 587.33, 392.00,
                    415.30, 587.33, 523.25, 466.16, 392.00, 466.16, 587.33, 392.00,
                    440.00, 523.25, 587.33, 698.46, 587.33, 466.16, 392.00, 466.16,
                    523.25, 587.33, 523.25, 466.16, 392.00, 392.00, 0, 0
                ]
            },
            {
                title: '49. Aqua - Doctor Jones (130 BPM)',
                bpm: 130,
                notes: [
                    329.63, 415.30, 493.88, 659.26, 622.25, 493.88, 415.30, 329.63,
                    369.99, 440.00, 554.37, 739.99, 659.26, 554.37, 440.00, 369.99,
                    415.30, 493.88, 659.26, 622.25, 493.88, 415.30, 369.99, 329.63,
                    369.99, 415.30, 369.99, 329.63, 329.63, 0, 0
                ]
            },
            {
                title: '50. Aqua - Cartoon Heroes (133 BPM)',
                bpm: 133,
                notes: [
                    523.25, 392.00, 329.63, 392.00, 523.25, 587.33, 659.26, 587.33,
                    523.25, 440.00, 349.23, 440.00, 523.25, 587.33, 523.25, 0,
                    493.88, 392.00, 293.66, 392.00, 493.88, 523.25, 587.33, 523.25,
                    493.88, 440.00, 392.00, 349.23, 329.63, 329.63, 0, 0
                ]
            },
            {
                title: '51. Toy-Box - Tarzan & Jane (135 BPM)',
                bpm: 135,
                notes: [
                    440.00, 523.25, 659.26, 659.26, 698.46, 659.26, 523.25, 440.00,
                    392.00, 493.88, 587.33, 587.33, 659.26, 587.33, 493.88, 392.00,
                    440.00, 523.25, 659.26, 659.26, 698.46, 659.26, 523.25, 440.00,
                    493.88, 523.25, 493.88, 392.00, 440.00, 440.00, 0, 0
                ]
            },
            {
                title: '52. Vengaboys - Shalala Lala (135 BPM)',
                bpm: 135,
                notes: [
                    392.00, 493.88, 587.33, 587.33, 659.26, 587.33, 493.88, 392.00,
                    440.00, 523.25, 659.26, 659.26, 739.99, 659.26, 523.25, 440.00,
                    392.00, 493.88, 587.33, 587.33, 659.26, 587.33, 493.88, 392.00,
                    440.00, 493.88, 440.00, 369.99, 392.00, 392.00, 0, 0
                ]
            },
            {
                title: '53. Vengaboys - Up & Down (136 BPM)',
                bpm: 136,
                notes: [
                    329.63, 392.00, 440.00, 392.00, 329.63, 392.00, 440.00, 493.88,
                    440.00, 392.00, 329.63, 293.66, 329.63, 392.00, 329.63, 0,
                    329.63, 392.00, 440.00, 392.00, 329.63, 392.00, 440.00, 493.88,
                    587.33, 493.88, 440.00, 392.00, 329.63, 329.63, 0, 0
                ]
            },
            {
                title: '54. 2 Unlimited - No Limit (142 BPM)',
                bpm: 142,
                notes: [
                    440.00, 440.00, 523.25, 440.00, 587.33, 587.33, 523.25, 440.00,
                    440.00, 440.00, 523.25, 440.00, 659.26, 587.33, 523.25, 440.00,
                    440.00, 440.00, 523.25, 440.00, 587.33, 587.33, 523.25, 440.00,
                    392.00, 392.00, 440.00, 392.00, 440.00, 440.00, 0, 0
                ]
            },
            {
                title: '55. 2 Unlimited - Get Ready for This (128 BPM)',
                bpm: 128,
                notes: [
                    329.63, 0, 329.63, 392.00, 440.00, 0, 440.00, 392.00,
                    329.63, 0, 329.63, 392.00, 440.00, 0, 493.88, 0,
                    329.63, 0, 329.63, 392.00, 440.00, 0, 440.00, 392.00,
                    329.63, 0, 293.66, 0, 329.63, 0, 0, 0
                ]
            },
            {
                title: '56. Corona - The Rhythm of the Night (128 BPM)',
                bpm: 128,
                notes: [
                    369.99, 440.00, 493.88, 554.37, 493.88, 440.00, 369.99, 329.63,
                    369.99, 440.00, 493.88, 440.00, 369.99, 329.63, 293.66, 0,
                    369.99, 440.00, 493.88, 554.37, 587.33, 554.37, 493.88, 440.00,
                    493.88, 440.00, 369.99, 329.63, 369.99, 369.99, 0, 0
                ]
            },
            {
                title: '57. La Bouche - Be My Lover (135 BPM)',
                bpm: 135,
                notes: [
                    554.37, 554.37, 493.88, 440.00, 415.30, 369.99, 415.30, 440.00,
                    493.88, 493.88, 440.00, 415.30, 369.99, 329.63, 369.99, 415.30,
                    440.00, 440.00, 415.30, 369.99, 329.63, 311.13, 329.63, 369.99,
                    415.30, 369.99, 329.63, 311.13, 277.18, 277.18, 0, 0
                ]
            },
            {
                title: '58. Culture Beat - Mr. Vain (133 BPM)',
                bpm: 133,
                notes: [
                    293.66, 349.23, 440.00, 587.33, 523.25, 440.00, 349.23, 293.66,
                    329.63, 392.00, 466.16, 587.33, 523.25, 466.16, 392.00, 329.63,
                    349.23, 440.00, 523.25, 698.46, 659.26, 523.25, 440.00, 349.23,
                    329.63, 349.23, 392.00, 329.63, 293.66, 293.66, 0, 0
                ]
            },
            {
                title: '59. Snap! - Rhythm Is a Dancer (124 BPM)',
                bpm: 124,
                notes: [
                    440.00, 493.88, 523.25, 493.88, 440.00, 392.00, 329.63, 0,
                    440.00, 493.88, 523.25, 587.33, 523.25, 493.88, 440.00, 0,
                    392.00, 440.00, 493.88, 440.00, 392.00, 369.99, 293.66, 0,
                    329.63, 369.99, 392.00, 493.88, 440.00, 440.00, 0, 0
                ]
            },
            {
                title: '60. Real McCoy - Another Night (126 BPM)',
                bpm: 126,
                notes: [
                    329.63, 392.00, 493.88, 659.26, 587.33, 493.88, 392.00, 329.63,
                    369.99, 440.00, 587.33, 523.25, 440.00, 369.99, 293.66, 392.00,
                    493.88, 587.33, 783.99, 739.99, 587.33, 493.88, 392.00, 440.00,
                    392.00, 369.99, 293.66, 329.63, 329.63, 0, 0
                ]
            },
            {
                title: '61. Ace of Base - All That She Wants (94 BPM)',
                bpm: 94,
                notes: [
                    554.37, 493.88, 440.00, 369.99, 415.30, 440.00, 493.88, 415.30,
                    554.37, 493.88, 440.00, 369.99, 415.30, 369.99, 329.63, 0,
                    554.37, 493.88, 440.00, 369.99, 415.30, 440.00, 493.88, 554.37,
                    493.88, 440.00, 415.30, 369.99, 369.99, 0, 0
                ]
            },
            {
                title: '62. Ace of Base - The Sign (97 BPM)',
                bpm: 97,
                notes: [
                    392.00, 493.88, 587.33, 493.88, 392.00, 329.63, 392.00, 493.88,
                    440.00, 523.25, 659.26, 523.25, 440.00, 369.99, 440.00, 523.25,
                    493.88, 587.33, 783.99, 587.33, 493.88, 392.00, 493.88, 587.33,
                    523.25, 493.88, 440.00, 369.99, 392.00, 392.00, 0, 0
                ]
            },
            {
                title: '63. Lou Bega - Mambo No. 5 (174 BPM)',
                bpm: 174,
                notes: [
                    311.13, 392.00, 466.16, 622.25, 523.25, 466.16, 392.00, 311.13,
                    349.23, 415.30, 523.25, 698.46, 622.25, 523.25, 415.30, 349.23,
                    392.00, 466.16, 587.33, 783.99, 698.46, 587.33, 466.16, 392.00,
                    415.30, 466.16, 415.30, 349.23, 311.13, 311.13, 0, 0
                ]
            },
            {
                title: '64. Los Del Rio - Macarena (103 BPM)',
                bpm: 103,
                notes: [
                    349.23, 349.23, 349.23, 349.23, 349.23, 349.23, 440.00, 523.25,
                    349.23, 349.23, 349.23, 349.23, 349.23, 440.00, 523.25, 0,
                    392.00, 392.00, 392.00, 392.00, 392.00, 392.00, 466.16, 587.33,
                    523.25, 466.16, 440.00, 392.00, 349.23, 349.23, 0, 0
                ]
            },
            {
                title: '65. Cher - Believe (133 BPM)',
                bpm: 133,
                notes: [
                    369.99, 415.30, 466.16, 493.88, 554.37, 493.88, 466.16, 415.30,
                    369.99, 415.30, 466.16, 493.88, 466.16, 415.30, 369.99, 0,
                    311.13, 369.99, 415.30, 466.16, 493.88, 466.16, 415.30, 369.99,
                    415.30, 369.99, 311.13, 277.18, 311.13, 311.13, 0, 0
                ]
            },
            {
                title: '66. Britney Spears - Toxic (143 BPM)',
                bpm: 143,
                notes: [
                    523.25, 0, 622.25, 523.25, 466.16, 523.25, 0, 0,
                    523.25, 0, 622.25, 698.46, 622.25, 523.25, 0, 0,
                    415.30, 0, 392.00, 0, 349.23, 0, 311.13, 0,
                    261.63, 0, 311.13, 392.00, 523.25, 0, 0, 0
                ]
            },
            {
                title: '67. Britney Spears - ...Baby One More Time (93 BPM)',
                bpm: 93,
                notes: [
                    523.25, 392.00, 392.00, 392.00, 415.30, 392.00, 0, 349.23,
                    392.00, 415.30, 392.00, 349.23, 311.13, 293.66, 0, 523.25,
                    392.00, 392.00, 392.00, 415.30, 392.00, 0, 349.23, 392.00,
                    415.30, 392.00, 349.23, 311.13, 261.63, 0
                ]
            },
            {
                title: '68. Backstreet Boys - Everybody (Backstreet\'s Back) (108 BPM)',
                bpm: 108,
                notes: [
                    466.16, 466.16, 466.16, 466.16, 554.37, 523.25, 466.16, 415.30,
                    466.16, 466.16, 466.16, 466.16, 554.37, 523.25, 466.16, 0,
                    369.99, 369.99, 369.99, 369.99, 466.16, 415.30, 369.99, 349.23,
                    369.99, 415.30, 466.16, 415.30, 369.99, 349.23, 0, 0
                ]
            },
            {
                title: '69. S3RL - Raver Dimension (175 BPM)',
                bpm: 175,
                notes: [
                    523.25, 659.26, 783.99, 880.00, 783.99, 659.26, 523.25, 587.33,
                    659.26, 783.99, 880.00, 987.77, 880.00, 783.99, 659.26, 587.33,
                    698.46, 880.00, 783.99, 659.26, 587.33, 698.46, 659.26, 523.25,
                    587.33, 659.26, 587.33, 493.88, 523.25, 523.25, 0, 0
                ]
            },
            {
                title: '70. S3RL - Friendzoned (175 BPM)',
                bpm: 175,
                notes: [
                    440.00, 523.25, 659.26, 698.46, 659.26, 523.25, 440.00, 493.88,
                    523.25, 659.26, 698.46, 783.99, 698.46, 659.26, 523.25, 493.88,
                    587.33, 698.46, 659.26, 523.25, 493.88, 587.33, 523.25, 440.00,
                    493.88, 523.25, 493.88, 415.30, 440.00, 440.00, 0, 0
                ]
            },
            {
                title: '71. S3RL - Techno Kitty (175 BPM)',
                bpm: 175,
                notes: [
                    783.99, 659.26, 523.25, 659.26, 783.99, 880.00, 783.99, 659.26,
                    698.46, 587.33, 493.88, 587.33, 698.46, 783.99, 698.46, 587.33,
                    659.26, 523.25, 440.00, 523.25, 659.26, 783.99, 659.26, 523.25,
                    587.33, 659.26, 587.33, 493.88, 523.25, 523.25, 0, 0
                ]
            },
            {
                title: '72. Scooter - Nessaja (144 BPM)',
                bpm: 144,
                notes: [
                    329.63, 392.00, 493.88, 659.26, 587.33, 493.88, 440.00, 392.00,
                    329.63, 392.00, 493.88, 587.33, 523.25, 493.88, 440.00, 392.00,
                    369.99, 440.00, 587.33, 523.25, 493.88, 440.00, 392.00, 369.99,
                    329.63, 369.99, 392.00, 369.99, 329.63, 329.63, 0, 0
                ]
            },
            {
                title: '73. Scooter - How Much Is the Fish? (142 BPM)',
                bpm: 142,
                notes: [
                    440.00, 440.00, 523.25, 587.33, 659.26, 659.26, 587.33, 523.25,
                    440.00, 440.00, 523.25, 587.33, 659.26, 783.99, 659.26, 587.33,
                    523.25, 523.25, 587.33, 659.26, 587.33, 523.25, 493.88, 440.00,
                    392.00, 440.00, 493.88, 392.00, 440.00, 440.00, 0, 0
                ]
            },
            {
                title: '74. Scooter - The Logical Song (144 BPM)',
                bpm: 144,
                notes: [
                    523.25, 587.33, 659.26, 783.99, 659.26, 587.33, 523.25, 440.00,
                    523.25, 587.33, 659.26, 783.99, 880.00, 783.99, 659.26, 0,
                    587.33, 659.26, 698.46, 880.00, 698.46, 659.26, 587.33, 493.88,
                    523.25, 587.33, 659.26, 587.33, 523.25, 523.25, 0, 0
                ]
            },
            {
                title: '75. Scooter - Maria (I Like It Loud) (145 BPM)',
                bpm: 145,
                notes: [
                    329.63, 329.63, 392.00, 329.63, 440.00, 440.00, 392.00, 329.63,
                    329.63, 329.63, 392.00, 329.63, 493.88, 440.00, 392.00, 329.63,
                    293.66, 293.66, 369.99, 293.66, 392.00, 392.00, 369.99, 293.66,
                    329.63, 369.99, 392.00, 369.99, 329.63, 329.63, 0, 0
                ]
            },
            {
                title: '76. Basshunter - Now You\'re Gone (140 BPM)',
                bpm: 140,
                notes: [
                    440.00, 523.25, 587.33, 659.26, 659.26, 587.33, 523.25, 440.00,
                    349.23, 440.00, 523.25, 587.33, 587.33, 523.25, 493.88, 392.00,
                    440.00, 523.25, 587.33, 659.26, 783.99, 659.26, 587.33, 523.25,
                    493.88, 523.25, 493.88, 392.00, 440.00, 440.00, 0, 0
                ]
            },
            {
                title: '77. Basshunter - Saturday (132 BPM)',
                bpm: 132,
                notes: [
                    329.63, 392.00, 493.88, 493.88, 523.25, 493.88, 392.00, 329.63,
                    293.66, 369.99, 440.00, 440.00, 493.88, 440.00, 369.99, 293.66,
                    261.63, 329.63, 392.00, 392.00, 440.00, 392.00, 329.63, 261.63,
                    293.66, 329.63, 369.99, 293.66, 329.63, 329.63, 0, 0
                ]
            },
            {
                title: '78. DJ Mangoo - Eurodancer (140 BPM)',
                bpm: 140,
                notes: [
                    369.99, 440.00, 493.88, 554.37, 587.33, 554.37, 493.88, 440.00,
                    369.99, 440.00, 493.88, 587.33, 554.37, 493.88, 440.00, 415.30,
                    369.99, 440.00, 493.88, 554.37, 587.33, 659.26, 587.33, 554.37,
                    493.88, 440.00, 493.88, 415.30, 369.99, 369.99, 0, 0
                ]
            },
            {
                title: '79. Manian - Welcome to the Club (142 BPM)',
                bpm: 142,
                notes: [
                    293.66, 349.23, 440.00, 587.33, 523.25, 440.00, 392.00, 349.23,
                    293.66, 349.23, 440.00, 523.25, 466.16, 440.00, 392.00, 349.23,
                    329.63, 392.00, 466.16, 587.33, 523.25, 466.16, 440.00, 392.00,
                    349.23, 392.00, 440.00, 392.00, 349.23, 349.23, 0, 0
                ]
            },
            {
                title: '80. Groove Coverage - Moonlight Shadow (142 BPM)',
                bpm: 142,
                notes: [
                    329.63, 369.99, 415.30, 493.88, 415.30, 369.99, 329.63, 277.18,
                    329.63, 369.99, 415.30, 493.88, 554.37, 493.88, 415.30, 0,
                    440.00, 415.30, 369.99, 329.63, 369.99, 415.30, 369.99, 329.63,
                    311.13, 329.63, 369.99, 311.13, 329.63, 329.63, 0, 0
                ]
            },
            {
                title: '81. Groove Coverage - Poison (142 BPM)',
                bpm: 142,
                notes: [
                    293.66, 349.23, 392.00, 440.00, 466.16, 440.00, 392.00, 349.23,
                    293.66, 349.23, 392.00, 440.00, 523.25, 466.16, 440.00, 392.00,
                    349.23, 392.00, 440.00, 466.16, 440.00, 392.00, 349.23, 329.63,
                    293.66, 329.63, 349.23, 329.63, 293.66, 293.66, 0, 0
                ]
            },
            {
                title: '82. Special D. - Come with Me (140 BPM)',
                bpm: 140,
                notes: [
                    392.00, 466.16, 523.25, 587.33, 622.25, 587.33, 523.25, 466.16,
                    392.00, 466.16, 523.25, 587.33, 698.46, 622.25, 587.33, 523.25,
                    466.16, 523.25, 587.33, 622.25, 587.33, 523.25, 466.16, 440.00,
                    392.00, 440.00, 466.16, 440.00, 392.00, 392.00, 0, 0
                ]
            },
            {
                title: '83. Bangbros - Stampfen (142 BPM)',
                bpm: 142,
                notes: [
                    440.00, 0, 440.00, 523.25, 587.33, 0, 587.33, 523.25,
                    440.00, 0, 440.00, 523.25, 659.26, 0, 587.33, 523.25,
                    440.00, 0, 440.00, 523.25, 587.33, 0, 523.25, 440.00,
                    392.00, 0, 440.00, 392.00, 440.00, 0, 0, 0
                ]
            },
            {
                title: '84. Nightcore - Angel with a Shotgun (168 BPM)',
                bpm: 168,
                notes: [
                    493.88, 587.33, 739.99, 739.99, 783.99, 739.99, 587.33, 493.88,
                    440.00, 554.37, 659.26, 659.26, 739.99, 659.26, 554.37, 440.00,
                    392.00, 493.88, 587.33, 587.33, 659.26, 587.33, 493.88, 392.00,
                    440.00, 493.88, 440.00, 369.99, 392.00, 392.00, 0, 0
                ]
            },
            {
                title: '85. Nightcore - Everytime We Touch (Speed Up) (170 BPM)',
                bpm: 170,
                notes: [
                    349.23, 415.30, 466.16, 523.25, 523.25, 466.16, 415.30, 466.16,
                    415.30, 349.23, 349.23, 415.30, 466.16, 523.25, 554.37, 523.25,
                    466.16, 415.30, 466.16, 523.25, 622.25, 554.37, 523.25, 466.16,
                    415.30, 466.16, 415.30, 392.00, 349.23, 349.23, 0, 0
                ]
            },
            {
                title: '86. Nightcore - God Is a Girl (164 BPM)',
                bpm: 164,
                notes: [
                    440.00, 493.88, 523.25, 659.26, 587.33, 523.25, 493.88, 440.00,
                    349.23, 392.00, 440.00, 523.25, 493.88, 440.00, 392.00, 329.63,
                    349.23, 392.00, 440.00, 523.25, 587.33, 523.25, 493.88, 440.00,
                    392.00, 440.00, 493.88, 392.00, 440.00, 440.00, 0, 0
                ]
            },
            {
                title: '87. Captain Jack - Captain Jack (146 BPM)',
                bpm: 146,
                notes: [
                    523.25, 523.25, 392.00, 466.16, 523.25, 523.25, 392.00, 466.16,
                    523.25, 622.25, 587.33, 523.25, 466.16, 392.00, 466.16, 0,
                    523.25, 523.25, 392.00, 466.16, 523.25, 523.25, 392.00, 466.16,
                    523.25, 622.25, 587.33, 466.16, 523.25, 523.25, 0, 0
                ]
            },
            {
                title: '88. E-Rotic - Max Don\'t Have Sex with Your Ex (136 BPM)',
                bpm: 136,
                notes: [
                    369.99, 440.00, 493.88, 554.37, 493.88, 440.00, 369.99, 329.63,
                    293.66, 369.99, 440.00, 493.88, 440.00, 369.99, 329.63, 293.66,
                    329.63, 369.99, 415.30, 440.00, 493.88, 440.00, 415.30, 369.99,
                    329.63, 369.99, 415.30, 329.63, 369.99, 369.99, 0, 0
                ]
            },
            {
                title: '89. Me & My - Dub-I-Dub (DDR Classic) (138 BPM)',
                bpm: 138,
                notes: [
                    392.00, 493.88, 587.33, 783.99, 739.99, 587.33, 493.88, 392.00,
                    440.00, 523.25, 659.26, 880.00, 783.99, 659.26, 523.25, 440.00,
                    493.88, 587.33, 783.99, 739.99, 587.33, 493.88, 392.00, 440.00,
                    493.88, 440.00, 369.99, 392.00, 392.00, 0, 0
                ]
            },
            {
                title: '90. Smile.dk - Boys (DDR Classic) (136 BPM)',
                bpm: 136,
                notes: [
                    523.25, 659.26, 783.99, 880.00, 783.99, 659.26, 523.25, 587.33,
                    659.26, 783.99, 880.00, 1046.50, 880.00, 783.99, 659.26, 0,
                    698.46, 880.00, 783.99, 659.26, 587.33, 698.46, 659.26, 523.25,
                    587.33, 659.26, 587.33, 493.88, 523.25, 523.25, 0, 0
                ]
            },
            {
                title: '91. Bambee - Bumble Bee (DDR Classic) (138 BPM)',
                bpm: 138,
                notes: [
                    587.33, 739.99, 880.00, 987.77, 880.00, 739.99, 587.33, 659.26,
                    739.99, 880.00, 987.77, 1174.66, 987.77, 880.00, 739.99, 0,
                    783.99, 987.77, 880.00, 739.99, 659.26, 783.99, 739.99, 587.33,
                    659.26, 739.99, 659.26, 554.37, 587.33, 587.33, 0, 0
                ]
            },
            {
                title: '92. Naoki - B4U (DDR Classic) (155 BPM)',
                bpm: 155,
                notes: [
                    329.63, 392.00, 493.88, 659.26, 587.33, 493.88, 392.00, 493.88,
                    523.25, 659.26, 783.99, 739.99, 587.33, 493.88, 392.00, 493.88,
                    440.00, 523.25, 659.26, 880.00, 783.99, 659.26, 523.25, 440.00,
                    493.88, 523.25, 493.88, 392.00, 440.00, 440.00, 0, 0
                ]
            },
            {
                title: '93. Naoki - Afronova (DDR Classic) (200 BPM)',
                bpm: 200,
                notes: [
                    440.00, 523.25, 587.33, 659.26, 783.99, 659.26, 587.33, 523.25,
                    440.00, 523.25, 587.33, 659.26, 880.00, 783.99, 659.26, 587.33,
                    523.25, 587.33, 659.26, 783.99, 880.00, 783.99, 659.26, 587.33,
                    523.25, 587.33, 523.25, 440.00, 392.00, 440.00, 0, 0
                ]
            },
            {
                title: '94. Koji Kondo - Super Mario Bros. Overworld (150 BPM)',
                bpm: 150,
                notes: [
                    659.26, 659.26, 0, 659.26, 0, 523.25, 659.26, 0,
                    783.99, 0, 0, 0, 392.00, 0, 0, 0,
                    523.25, 0, 0, 392.00, 0, 0, 329.63, 0,
                    0, 440.00, 0, 493.88, 0, 466.16, 440.00, 0
                ]
            },
            {
                title: '95. Koji Kondo - Super Mario Bros. Underground (125 BPM)',
                bpm: 125,
                notes: [
                    261.63, 523.25, 220.00, 440.00, 233.08, 466.16, 0, 0,
                    261.63, 523.25, 220.00, 440.00, 233.08, 466.16, 0, 0,
                    174.61, 349.23, 146.83, 293.66, 155.56, 311.13, 0, 0,
                    174.61, 349.23, 146.83, 293.66, 155.56, 311.13, 0, 0
                ]
            },
            {
                title: '96. Koji Kondo - The Legend of Zelda Overworld (130 BPM)',
                bpm: 130,
                notes: [
                    466.16, 0, 349.23, 0, 0, 466.16, 466.16, 523.25,
                    587.33, 622.25, 698.46, 0, 0, 698.46, 698.46, 739.99,
                    830.61, 932.33, 0, 0, 932.33, 932.33, 830.61, 739.99,
                    830.61, 739.99, 698.46, 0, 698.46, 0, 0, 0
                ]
            },
            {
                title: '97. Koji Kondo - Song of Storms (Zelda OoT) (155 BPM)',
                bpm: 155,
                notes: [
                    293.66, 349.23, 587.33, 0, 293.66, 349.23, 587.33, 0,
                    659.26, 0, 698.46, 659.26, 698.46, 659.26, 523.25, 440.00,
                    0, 440.00, 293.66, 349.23, 392.00, 440.00, 0, 0,
                    440.00, 293.66, 349.23, 392.00, 329.63, 0, 0, 0
                ]
            },
            {
                title: '98. Hirokazu Tanaka - Tetris (Korobeiniki) (140 BPM)',
                bpm: 140,
                notes: [
                    659.26, 0, 493.88, 523.25, 587.33, 0, 523.25, 493.88,
                    440.00, 0, 440.00, 523.25, 659.26, 0, 587.33, 523.25,
                    493.88, 0, 0, 523.25, 587.33, 0, 659.26, 0,
                    523.25, 0, 440.00, 0, 440.00, 0, 0, 0
                ]
            },
            {
                title: '99. Junichi Masuda - Pokemon Red/Blue Trainer Battle (165 BPM)',
                bpm: 165,
                notes: [
                    392.00, 415.30, 440.00, 466.16, 493.88, 523.25, 554.37, 587.33,
                    622.25, 587.33, 554.37, 523.25, 493.88, 466.16, 440.00, 415.30,
                    392.00, 493.88, 587.33, 783.99, 739.99, 587.33, 493.88, 392.00,
                    440.00, 523.25, 659.26, 880.00, 783.99, 659.26, 523.25, 440.00
                ]
            },
            {
                title: '100. Junichi Masuda - Lavender Town Synth (115 BPM)',
                bpm: 115,
                notes: [
                    523.25, 0, 783.99, 0, 987.77, 0, 739.99, 0,
                    523.25, 0, 783.99, 0, 987.77, 0, 739.99, 0,
                    783.99, 0, 739.99, 0, 659.26, 0, 493.88, 0,
                    523.25, 0, 783.99, 0, 739.99, 0, 493.88, 0
                ]
            },
            {
                title: '101. Masato Nakamura - Green Hill Zone (Sonic) (132 BPM)',
                bpm: 132,
                notes: [
                    523.25, 440.00, 523.25, 493.88, 523.25, 493.88, 392.00, 0,
                    440.00, 659.26, 587.33, 523.25, 493.88, 523.25, 493.88, 392.00,
                    0, 523.25, 440.00, 523.25, 493.88, 523.25, 493.88, 392.00,
                    0, 440.00, 349.23, 440.00, 392.00, 440.00, 392.00, 261.63,
                    0
                ]
            },
            {
                title: '102. Tatsuyuki Maeda - Chemical Plant Zone (Sonic 2) (136 BPM)',
                bpm: 136,
                notes: [
                    392.00, 466.16, 523.25, 587.33, 698.46, 587.33, 523.25, 466.16,
                    392.00, 466.16, 523.25, 587.33, 783.99, 698.46, 587.33, 523.25,
                    392.00, 466.16, 523.25, 587.33, 698.46, 587.33, 523.25, 466.16,
                    523.25, 466.16, 392.00, 349.23, 392.00, 392.00, 0, 0
                ]
            },
            {
                title: '103. Jun Ishikawa - Gourmet Race (Kirby Super Star) (160 BPM)',
                bpm: 160,
                notes: [
                    698.46, 0, 523.25, 0, 415.30, 466.16, 523.25, 466.16,
                    415.30, 392.00, 349.23, 0, 392.00, 415.30, 466.16, 523.25,
                    415.30, 349.23, 523.25, 0, 415.30, 0, 349.23, 0,
                    261.63, 0, 311.13, 349.23, 392.00, 415.30, 466.16, 523.25
                ]
            },
            {
                title: '104. Kazumi Totaka - Mii Channel Theme (114 BPM)',
                bpm: 114,
                notes: [
                    369.99, 0, 440.00, 554.37, 0, 440.00, 0, 369.99,
                    293.66, 293.66, 293.66, 0, 0, 0, 277.18, 293.66,
                    369.99, 440.00, 554.37, 0, 440.00, 0, 369.99, 659.26,
                    0, 0, 622.25, 587.33, 0, 0, 0, 0
                ]
            },
            {
                title: '105. Kazumi Totaka - Wii Shop Channel Theme (122 BPM)',
                bpm: 122,
                notes: [
                    369.99, 0, 440.00, 493.88, 0, 440.00, 0, 369.99,
                    293.66, 0, 293.66, 0, 0, 0, 0, 0,
                    369.99, 0, 440.00, 493.88, 0, 440.00, 0, 369.99,
                    554.37, 0, 0, 493.88, 440.00, 0, 0, 0
                ]
            },
            {
                title: '106. Toby Fox - Bonetrousle (Undertale) (150 BPM)',
                bpm: 150,
                notes: [
                    587.33, 440.00, 349.23, 440.00, 587.33, 659.26, 698.46, 659.26,
                    587.33, 440.00, 349.23, 440.00, 659.26, 698.46, 783.99, 698.46,
                    659.26, 523.25, 440.00, 523.25, 659.26, 698.46, 783.99, 880.00,
                    783.99, 698.46, 659.26, 587.33, 554.37, 587.33, 0, 0
                ]
            },
            {
                title: '107. Toby Fox - Hopes and Dreams (Undertale) (171 BPM)',
                bpm: 171,
                notes: [
                    466.16, 0, 698.46, 0, 622.25, 0, 466.16, 0,
                    698.46, 0, 698.46, 0, 783.99, 0, 698.46, 0,
                    466.16, 0, 698.46, 0, 622.25, 0, 466.16, 0,
                    783.99, 0, 698.46, 0, 622.25, 0, 587.33, 0
                ]
            },
            {
                title: '108. Toby Fox - Spear of Justice (Undertale) (132 BPM)',
                bpm: 132,
                notes: [
                    523.25, 587.33, 622.25, 783.99, 698.46, 622.25, 587.33, 523.25,
                    392.00, 523.25, 587.33, 622.25, 783.99, 830.61, 783.99, 698.46,
                    622.25, 698.46, 783.99, 932.33, 830.61, 783.99, 698.46, 622.25,
                    587.33, 622.25, 698.46, 587.33, 523.25, 523.25, 0, 0
                ]
            },
            {
                title: '109. Manami Matsumae - Mega Man 2 (Dr. Wily Stage 1) (155 BPM)',
                bpm: 155,
                notes: [
                    554.37, 0, 554.37, 622.25, 659.26, 0, 622.25, 554.37,
                    493.88, 0, 493.88, 554.37, 622.25, 0, 554.37, 493.88,
                    440.00, 0, 440.00, 493.88, 554.37, 0, 493.88, 440.00,
                    415.30, 0, 415.30, 440.00, 493.88, 0, 415.30, 0
                ]
            },
            {
                title: '110. Kenji Yamamoto - Brinstar (Super Metroid) (124 BPM)',
                bpm: 124,
                notes: [
                    329.63, 493.88, 392.00, 329.63, 523.25, 440.00, 369.99, 311.13,
                    329.63, 493.88, 392.00, 329.63, 587.33, 493.88, 392.00, 329.63,
                    523.25, 440.00, 369.99, 311.13, 493.88, 392.00, 329.63, 246.94,
                    329.63, 369.99, 392.00, 440.00, 493.88, 493.88, 0, 0
                ]
            },
            {
                title: '111. Yoko Shimomura - Guile\'s Theme (Street Fighter II) (122 BPM)',
                bpm: 122,
                notes: [
                    622.25, 0, 622.25, 587.33, 0, 587.33, 622.25, 0,
                    0, 587.33, 0, 622.25, 0, 587.33, 523.25, 0,
                    622.25, 0, 622.25, 587.33, 0, 587.33, 622.25, 0,
                    0, 587.33, 0, 698.46, 0, 622.25, 587.33, 523.25
                ]
            },
            {
                title: '112. Dan Forden - Mortal Kombat (Techno Syndrome) (126 BPM)',
                bpm: 126,
                notes: [
                    440.00, 440.00, 523.25, 440.00, 587.33, 440.00, 659.26, 587.33,
                    523.25, 523.25, 659.26, 523.25, 783.99, 523.25, 659.26, 523.25,
                    392.00, 392.00, 493.88, 392.00, 523.25, 392.00, 587.33, 523.25,
                    349.23, 349.23, 440.00, 349.23, 523.25, 349.23, 523.25, 493.88
                ]
            },
            {
                title: '113. Toshio Kai - Pac-Man Intro Chiptune (135 BPM)',
                bpm: 135,
                notes: [
                    493.88, 987.77, 739.99, 622.25, 987.77, 739.99, 622.25, 0,
                    523.25, 1046.50, 783.99, 659.26, 1046.50, 783.99, 659.26, 0,
                    493.88, 987.77, 739.99, 622.25, 987.77, 739.99, 622.25, 0,
                    622.25, 659.26, 698.46, 698.46, 739.99, 783.99, 830.61, 880.00
                ]
            },
            {
                title: '114. C418 - Sweden (Minecraft Synth) (88 BPM)',
                bpm: 88,
                notes: [
                    440.00, 0, 659.26, 0, 739.99, 0, 554.37, 0,
                    587.33, 0, 440.00, 0, 493.88, 0, 369.99, 0,
                    440.00, 0, 659.26, 0, 739.99, 0, 830.61, 0,
                    880.00, 0, 659.26, 0, 587.33, 0, 440.00, 0
                ]
            },
            {
                title: '115. Waterflame - Jumper (Geometry Dash) (140 BPM)',
                bpm: 140,
                notes: [
                    659.26, 493.88, 392.00, 493.88, 659.26, 739.99, 783.99, 739.99,
                    659.26, 493.88, 392.00, 493.88, 783.99, 739.99, 659.26, 587.33,
                    523.25, 392.00, 329.63, 392.00, 523.25, 587.33, 659.26, 587.33,
                    523.25, 493.88, 440.00, 392.00, 369.99, 392.00, 440.00, 493.88
                ]
            },
            {
                title: '116. F-777 - Ludicrous Speed (Geometry Dash) (150 BPM)',
                bpm: 150,
                notes: [
                    587.33, 698.46, 880.00, 1174.66, 1046.50, 880.00, 698.46, 587.33,
                    659.26, 783.99, 932.33, 1318.51, 1174.66, 932.33, 783.99, 659.26,
                    698.46, 880.00, 1046.50, 1396.91, 1318.51, 1046.50, 880.00, 698.46,
                    783.99, 932.33, 1174.66, 1046.50, 932.33, 880.00, 783.99, 698.46
                ]
            },
            {
                title: '117. DJVI - Back On Track (Geometry Dash) (142 BPM)',
                bpm: 142,
                notes: [
                    392.00, 493.88, 587.33, 783.99, 739.99, 587.33, 493.88, 392.00,
                    329.63, 392.00, 493.88, 659.26, 587.33, 493.88, 392.00, 329.63,
                    261.63, 329.63, 392.00, 523.25, 493.88, 392.00, 329.63, 261.63,
                    293.66, 369.99, 440.00, 587.33, 523.25, 440.00, 369.99, 293.66
                ]
            },
            {
                title: '118. ForeverBound - Stereo Madness (Geometry Dash) (160 BPM)',
                bpm: 160,
                notes: [
                    523.25, 392.00, 329.63, 392.00, 523.25, 587.33, 659.26, 783.99,
                    698.46, 587.33, 493.88, 587.33, 698.46, 783.99, 880.00, 783.99,
                    659.26, 523.25, 440.00, 523.25, 659.26, 698.46, 783.99, 659.26,
                    587.33, 493.88, 392.00, 493.88, 587.33, 659.26, 587.33, 523.25
                ]
            },
            {
                title: '119. Daniwell - Nyan Cat (142 BPM)',
                bpm: 142,
                notes: [
                    739.99, 830.61, 622.25, 622.25, 0, 493.88, 587.33, 554.37,
                    493.88, 0, 493.88, 0, 554.37, 0, 587.33, 587.33,
                    554.37, 493.88, 554.37, 622.25, 739.99, 830.61, 622.25, 739.99,
                    554.37, 622.25, 493.88, 554.37, 493.88, 0, 0, 0
                ]
            },
            {
                title: '120. Bag Raiders - Shooting Stars (125 BPM)',
                bpm: 125,
                notes: [
                    622.25, 0, 0, 622.25, 659.26, 0, 493.88, 0,
                    415.30, 0, 0, 0, 622.25, 0, 0, 622.25,
                    659.26, 0, 493.88, 0, 415.30, 0, 0, 0,
                    622.25, 0, 0, 622.25, 659.26, 0, 739.99, 0
                ]
            },
            {
                title: '121. Vicetone & Tony Igy - Astronomia (Coffin Dance) (126 BPM)',
                bpm: 126,
                notes: [
                    392.00, 392.00, 587.33, 523.25, 466.16, 440.00, 440.00, 440.00,
                    523.25, 466.16, 440.00, 392.00, 392.00, 932.33, 880.00, 932.33,
                    880.00, 932.33, 392.00, 392.00, 932.33, 880.00, 932.33, 880.00,
                    932.33, 392.00, 392.00, 587.33, 523.25, 466.16, 440.00, 0
                ]
            },
            {
                title: '122. Luis Fonsi - Despacito (8-Bit Mix) (89 BPM)',
                bpm: 89,
                notes: [
                    493.88, 0, 369.99, 493.88, 554.37, 587.33, 659.26, 587.33,
                    554.37, 493.88, 440.00, 392.00, 587.33, 0, 587.33, 587.33,
                    587.33, 440.00, 587.33, 440.00, 587.33, 440.00, 587.33, 659.26,
                    554.37, 0, 0, 0, 0, 0, 0, 0
                ]
            },
            {
                title: '123. Alan Walker - Faded (90 BPM)',
                bpm: 90,
                notes: [
                    369.99, 0, 369.99, 0, 369.99, 0, 466.16, 0,
                    622.25, 0, 622.25, 0, 622.25, 0, 554.37, 0,
                    466.16, 0, 466.16, 0, 466.16, 0, 466.16, 0,
                    349.23, 0, 349.23, 0, 349.23, 0, 311.13, 0
                ]
            },
            {
                title: '124. Marshmello - Alone (142 BPM)',
                bpm: 142,
                notes: [
                    659.26, 493.88, 415.30, 493.88, 659.26, 739.99, 830.61, 739.99,
                    659.26, 493.88, 415.30, 493.88, 554.37, 493.88, 415.30, 329.63,
                    369.99, 440.00, 554.37, 659.26, 622.25, 493.88, 415.30, 329.63,
                    369.99, 415.30, 440.00, 493.88, 415.30, 329.63, 0, 0
                ]
            },
            {
                title: '125. Avicii - Levels (126 BPM)',
                bpm: 126,
                notes: [
                    554.37, 493.88, 415.30, 369.99, 329.63, 369.99, 415.30, 329.63,
                    0, 554.37, 493.88, 415.30, 369.99, 329.63, 369.99, 415.30,
                    493.88, 0, 554.37, 493.88, 415.30, 369.99, 329.63, 369.99,
                    415.30, 329.63, 311.13, 329.63, 369.99, 415.30, 0, 0
                ]
            },
            {
                title: '126. Avicii - Wake Me Up (124 BPM)',
                bpm: 124,
                notes: [
                    493.88, 587.33, 739.99, 739.99, 659.26, 587.33, 493.88, 587.33,
                    440.00, 554.37, 659.26, 659.26, 587.33, 554.37, 440.00, 554.37,
                    392.00, 493.88, 587.33, 587.33, 554.37, 493.88, 392.00, 493.88,
                    369.99, 440.00, 554.37, 493.88, 440.00, 392.00, 369.99, 0
                ]
            },
            {
                title: '127. Swedish House Mafia - Don\'t You Worry Child (129 BPM)',
                bpm: 129,
                notes: [
                    739.99, 659.26, 587.33, 554.37, 493.88, 440.00, 493.88, 554.37,
                    587.33, 554.37, 493.88, 440.00, 392.00, 369.99, 392.00, 440.00,
                    493.88, 440.00, 392.00, 369.99, 329.63, 293.66, 329.63, 369.99,
                    392.00, 369.99, 329.63, 293.66, 277.18, 293.66, 0, 0
                ]
            },
            {
                title: '128. Calvin Harris - Summer (128 BPM)',
                bpm: 128,
                notes: [
                    329.63, 392.00, 493.88, 659.26, 587.33, 493.88, 392.00, 329.63,
                    261.63, 329.63, 392.00, 523.25, 493.88, 392.00, 329.63, 261.63,
                    392.00, 493.88, 587.33, 783.99, 739.99, 587.33, 493.88, 392.00,
                    293.66, 369.99, 440.00, 587.33, 523.25, 440.00, 369.99, 293.66
                ]
            },
            {
                title: '129. David Guetta - Titanium (126 BPM)',
                bpm: 126,
                notes: [
                    622.25, 698.46, 783.99, 830.61, 783.99, 698.46, 622.25, 523.25,
                    466.16, 523.25, 587.33, 622.25, 587.33, 523.25, 466.16, 392.00,
                    415.30, 466.16, 523.25, 622.25, 587.33, 523.25, 466.16, 415.30,
                    392.00, 415.30, 466.16, 523.25, 466.16, 415.30, 392.00, 0
                ]
            },
            {
                title: '130. LMFAO - Party Rock Anthem (130 BPM)',
                bpm: 130,
                notes: [
                    698.46, 0, 698.46, 783.99, 830.61, 0, 783.99, 698.46,
                    622.25, 0, 622.25, 698.46, 783.99, 0, 698.46, 622.25,
                    554.37, 0, 554.37, 622.25, 698.46, 0, 622.25, 554.37,
                    523.25, 0, 523.25, 587.33, 659.26, 0, 783.99, 0
                ]
            },
            {
                title: '131. PSY - Gangnam Style (132 BPM)',
                bpm: 132,
                notes: [
                    493.88, 493.88, 493.88, 493.88, 493.88, 0, 587.33, 0,
                    493.88, 493.88, 493.88, 493.88, 493.88, 0, 587.33, 0,
                    440.00, 440.00, 440.00, 440.00, 440.00, 0, 493.88, 0,
                    392.00, 392.00, 392.00, 392.00, 369.99, 0, 329.63, 0
                ]
            },
            {
                title: '132. Ylvis - The Fox (What Does the Fox Say?) (128 BPM)',
                bpm: 128,
                notes: [
                    554.37, 554.37, 554.37, 493.88, 440.00, 415.30, 369.99, 0,
                    440.00, 440.00, 440.00, 415.30, 369.99, 329.63, 293.66, 0,
                    369.99, 369.99, 369.99, 415.30, 440.00, 493.88, 554.37, 0,
                    493.88, 440.00, 415.30, 369.99, 329.63, 369.99, 0, 0
                ]
            },
            {
                title: '133. Daft Punk - One More Time (123 BPM)',
                bpm: 123,
                notes: [
                    587.33, 0, 659.26, 739.99, 0, 659.26, 587.33, 493.88,
                    0, 587.33, 659.26, 739.99, 0, 659.26, 587.33, 440.00,
                    0, 587.33, 659.26, 739.99, 0, 659.26, 587.33, 493.88,
                    0, 440.00, 493.88, 587.33, 0, 493.88, 440.00, 0
                ]
            },
            {
                title: '134. Daft Punk - Da Funk (111 BPM)',
                bpm: 111,
                notes: [
                    392.00, 0, 392.00, 466.16, 523.25, 0, 466.16, 392.00,
                    349.23, 0, 349.23, 392.00, 415.30, 0, 392.00, 349.23,
                    311.13, 0, 311.13, 349.23, 392.00, 0, 349.23, 311.13,
                    293.66, 0, 293.66, 311.13, 349.23, 0, 293.66, 0
                ]
            },
            {
                title: '135. Kavinsky - Nightcall (91 BPM)',
                bpm: 91,
                notes: [
                    440.00, 0, 523.25, 0, 659.26, 0, 587.33, 0,
                    523.25, 0, 493.88, 0, 440.00, 0, 392.00, 0,
                    349.23, 0, 440.00, 0, 523.25, 0, 493.88, 0,
                    440.00, 0, 415.30, 0, 329.63, 0, 440.00, 0
                ]
            },
            {
                title: '136. New Order - Blue Monday (130 BPM)',
                bpm: 130,
                notes: [
                    293.66, 293.66, 349.23, 293.66, 440.00, 440.00, 392.00, 349.23,
                    293.66, 293.66, 349.23, 293.66, 261.63, 261.63, 293.66, 349.23,
                    392.00, 392.00, 466.16, 392.00, 587.33, 587.33, 523.25, 466.16,
                    440.00, 440.00, 392.00, 349.23, 329.63, 349.23, 293.66, 0
                ]
            },
            {
                title: '137. Depeche Mode - Just Can\'t Get Enough (128 BPM)',
                bpm: 128,
                notes: [
                    392.00, 392.00, 493.88, 587.33, 493.88, 392.00, 329.63, 392.00,
                    440.00, 440.00, 523.25, 659.26, 523.25, 440.00, 369.99, 440.00,
                    493.88, 493.88, 587.33, 783.99, 587.33, 493.88, 392.00, 493.88,
                    523.25, 493.88, 440.00, 392.00, 369.99, 392.00, 0, 0
                ]
            },
            {
                title: '138. Europe - The Final Countdown (118 BPM)',
                bpm: 118,
                notes: [
                    739.99, 659.26, 739.99, 493.88, 0, 0, 0, 783.99,
                    739.99, 783.99, 739.99, 659.26, 0, 0, 0, 783.99,
                    739.99, 783.99, 493.88, 0, 0, 0, 659.26, 587.33,
                    659.26, 587.33, 554.37, 659.26, 587.33, 0, 554.37, 493.88,
                    0
                ]
            }
        ];

        function ensureAudio() {
            if (!audioCtx) {
                const AudioContextClass = window.AudioContext || window.webkitAudioContext;
                if (AudioContextClass) {
                    audioCtx = new AudioContextClass();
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
                gain.connect(audioCtx.destination);

                const now = audioCtx.currentTime;
                if (type === 'click') {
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

        function createVisualizerBars() {
            const container = document.getElementById('boomboxVisualizer');
            if (!container) return;
            container.innerHTML = '';
            for (let i = 0; i < 16; i++) {
                const bar = document.createElement('div');
                bar.className = 'flex-1 bg-gradient-to-t from-[#00f3ff] via-[#39ff14] to-[#ff00a0] rounded-t transition-all duration-100';
                bar.style.height = '18%';
                container.appendChild(bar);
            }
        }

        function renderSynthPlaylist() {
            const firstBtn = document.getElementById('trackBtn0');
            const container = firstBtn ? firstBtn.parentElement : null;
            if (!container) return;

            container.style.maxHeight = '210px';
            container.style.overflowY = 'auto';
            container.style.paddingRight = '4px';

            const badgeColors = ['text-yellow-300', 'text-pink-400', 'text-lime-400', 'text-cyan-300'];
            for (let i = 3; i < SYNTH_TRACKS.length; i++) {
                if (document.getElementById('trackBtn' + i)) continue;
                const track = SYNTH_TRACKS[i];
                const btn = document.createElement('button');
                btn.id = 'trackBtn' + i;
                btn.setAttribute('onclick', `selectTrack(${i})`);
                btn.className = i === currentTrackIndex
                    ? 'w-full text-left px-3 py-1.5 rounded bg-[#1d1436] border border-cyan-400 text-sm flex justify-between items-center hover:bg-[#2a1d4d]'
                    : 'w-full text-left px-3 py-1.5 rounded bg-[#120b22] border border-purple-700 text-sm flex justify-between items-center hover:bg-[#2a1d4d]';

                const label = track.title.replace(/\s*\(\d+\s*BPM\)$/i, '');
                const badgeClass = badgeColors[i % badgeColors.length];
                btn.innerHTML = `<span>${label}</span><span class="text-xs ${badgeClass}">${track.bpm} BPM</span>`;
                container.appendChild(btn);
            }
        }

        function selectTrack(index) {
            playSfx('click');
            currentTrackIndex = index;
            noteStep = 0;
            const track = SYNTH_TRACKS[index];
            document.getElementById('trackTitleDisplay').textContent = track.title;

            SYNTH_TRACKS.forEach((_, i) => {
                const btn = document.getElementById('trackBtn' + i);
                if (btn) {
                    btn.className = i === index
                        ? 'w-full text-left px-3 py-1.5 rounded bg-[#1d1436] border border-cyan-400 text-sm flex justify-between items-center hover:bg-[#2a1d4d]'
                        : 'w-full text-left px-3 py-1.5 rounded bg-[#120b22] border border-purple-700 text-sm flex justify-between items-center hover:bg-[#2a1d4d]';
                }
            });

            if (isMusicPlaying) {
                stopMusicPlayback();
                toggleMusicPlayback();
            }
        }

        function toggleMusicPlayback() {
            ensureAudio();
            if (isMusicPlaying) {
                stopMusicPlayback();
                return;
            }
            isMusicPlaying = true;
            document.getElementById('playPauseBtn').textContent = '⏸ PAUSE SYNTH';
            const badge = document.getElementById('trackStateBadge');
            badge.textContent = 'PLAYING';
            badge.className = 'text-xs bg-lime-900 text-lime-200 px-1.5 rounded font-silk';

            document.getElementById('svgSpeakerLeft')?.classList.add('speaker-active');
            document.getElementById('svgSpeakerRight')?.classList.add('speaker-active');
            document.getElementById('boomboxNotes')?.classList.remove('hidden');

            const track = SYNTH_TRACKS[currentTrackIndex];
            const stepMs = (60 / track.bpm / 2) * 1000;

            musicInterval = setInterval(() => {
                if (!audioCtx || !isMusicPlaying) return;
                const freq = track.notes[noteStep % track.notes.length];
                noteStep++;

                if (freq > 0) {
                    const osc = audioCtx.createOscillator();
                    const gain = audioCtx.createGain();
                    osc.type = noteStep % 2 === 0 ? 'square' : 'triangle';
                    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
                    gain.gain.setValueAtTime(0.04, audioCtx.currentTime);
                    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.18);

                    osc.connect(gain);
                    gain.connect(audioCtx.destination);
                    osc.start();
                    osc.stop(audioCtx.currentTime + 0.18);
                }

                // Animate visualizer bars
                const bars = document.querySelectorAll('#boomboxVisualizer > div');
                bars.forEach(bar => {
                    bar.style.height = (15 + Math.floor(Math.random() * 85)) + '%';
                });
            }, stepMs);
        }

        function stopMusicPlayback() {
            isMusicPlaying = false;
            if (musicInterval) clearInterval(musicInterval);
            document.getElementById('playPauseBtn').textContent = '▶ PLAY SYNTH';
            const badge = document.getElementById('trackStateBadge');
            if (badge) {
                badge.textContent = 'STOPPED';
                badge.className = 'text-xs bg-red-900 text-red-200 px-1.5 rounded font-silk';
            }
            document.getElementById('svgSpeakerLeft')?.classList.remove('speaker-active');
            document.getElementById('svgSpeakerRight')?.classList.remove('speaker-active');
            document.getElementById('boomboxNotes')?.classList.add('hidden');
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

        function moveTooltip(e) {
            const tooltip = document.getElementById('hotspotTooltip');
            if (!tooltip || tooltip.classList.contains('hidden')) return;
            const x = Math.min(window.innerWidth - 280, e.clientX + 14);
            const y = Math.max(50, e.clientY - 36);
            tooltip.style.left = x + 'px';
            tooltip.style.top = y + 'px';
        }

        function hideTooltip() {
            const tooltip = document.getElementById('hotspotTooltip');
            if (tooltip) tooltip.classList.add('hidden');
        }

        document.addEventListener('mousemove', moveTooltip);

        function bringToFront(winId) {
            const win = document.getElementById(winId);
            if (!win) return;
            state.topZ++;
            win.style.zIndex = state.topZ;
        }

        function openWindow(winId) {
            playSfx('click');
            const win = document.getElementById(winId);
            if (!win) return;
            win.classList.remove('hidden');
            bringToFront(winId);
            clampWindowIntoView(win);
            if (winId === 'win-adopt') renderAdoptPodList();
            if (winId === 'win-blog') renderBlogPosts();
            if (winId === 'win-cert') updateCustomCertPreview();
            if (winId === 'win-boombox') renderSynthPlaylist();
        }

        function closeWindow(winId) {
            playSfx('click');
            const win = document.getElementById(winId);
            if (win) win.classList.add('hidden');
        }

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

        function moveDrag(clientX, clientY) {
            if (!dragTarget) return;
            const newX = Math.max(4, Math.min(window.innerWidth - 120, clientX - dragOffsetX));
            const newY = Math.max(44, Math.min(window.innerHeight - 80, clientY - dragOffsetY));
            dragTarget.style.left = newX + 'px';
            dragTarget.style.top = newY + 'px';
        }

        function endDrag() {
            dragTarget = null;
        }

        document.addEventListener('mousemove', (e) => moveDrag(e.clientX, e.clientY));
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
        function renderCritterEverywhere(skip3dSwap) {
            const critter = CRITTER_DB.find(c => c.id === state.activeCritterId) || CRITTER_DB[0];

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
            // Swap the 3D character in the habitat dome to match. When the
            // teleporter is about to run, it does the swap itself as part of
            // the spawn sequence, so we must not pop the model in first.
            if (!skip3dSwap && window.setCritter3D && window.crib3d && window.crib3d.ready) {
                window.setCritter3D(critter.id);
            }

            const habSvg = document.getElementById('habitatWindowSvgContainer');
            const habName = document.getElementById('habCritterName');
            const habType = document.getElementById('habCritterType');
            const habLv = document.getElementById('habCritterLevel');
            const toast = document.getElementById('petActionToast');

            if (habSvg) {
                habSvg.innerHTML = `<svg width="92" height="72" viewBox="0 0 92 72">${critter.svg}</svg>`;
            }
            if (habName) habName.textContent = critter.name;
            if (habType) habType.textContent = critter.type;
            if (habLv) habLv.textContent = `LV. ${state.level}`;
            if (toast) toast.textContent = `"${critter.quote}"`;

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
                if (toast) toast.textContent = `${critter.name} chased the glowing cyan data orb! (+15 XP)`;
                if (moodText) moodText.textContent = '🔵 ORB LOCKED!';
            } else if (action === 'train') {
                if (state.energy < 20) {
                    playSfx('hit');
                    if (toast) toast.textContent = `Low battery! Hit RECHARGE before patrolling!`;
                    return;
                }
                state.energy = Math.max(0, state.energy - 20);
                state.hunger = Math.max(0, state.hunger - 10);
                gainXp(30);
                playSfx('powerup');
                if (toast) toast.textContent = `${critter.name} patrolled the firewall & blocked 3 glitches! (+30 XP)`;
                if (moodText) moodText.textContent = '🛡️ PATROLLING!';
            } else if (action === 'sleep') {
                state.energy = 100;
                playSfx('coin');
                if (toast) toast.textContent = `${critter.name}'s motherboard core is 100% recharged!`;
                if (moodText) moodText.textContent = '⚡ MAX CHARGE!';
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
            container.innerHTML = CRITTER_DB.map(c => {
                const isActive = c.id === state.activeCritterId;
                return `
                    <div class="bg-[#150d2a] border-2 ${isActive ? 'border-[#39ff14]' : 'border-cyan-500/40'} p-3 rounded flex flex-col items-center text-center gap-2">
                        <svg width="76" height="60" viewBox="0 0 92 72">${c.svg}</svg>
                        <div>
                            <div class="font-pixel text-[10px] text-[#fff01f]">${c.icon} ${c.name}</div>
                            <div class="text-xs text-cyan-300 font-silk">${c.type}</div>
                        </div>
                        ${c.unlocked
                            ? `<button onclick="selectCritter('${c.id}')" class="y2k-btn w-full py-1.5 rounded font-pixel text-[8px] ${isActive ? 'text-[#39ff14]' : 'text-cyan-300'}">
                                ${isActive ? '⚡ RE-BEAM TO CENTER ORB' : '🛸 BEAM TO CENTER ORB'}
                               </button>`
                            : `<button onclick="unlockCritter('${c.id}')" class="y2k-btn w-full py-1.5 rounded font-pixel text-[8px] text-yellow-300">
                                🛸 ADOPT & BEAM (${c.cost} BITZ)
                               </button>`
                        }
                    </div>
                `;
            }).join('');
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
            closeWindow('win-adopt');
            triggerCenterOrbSpawnAnimation(critter);
            // Teleporter pod charges, the critter materialises inside it and
            // rides the beam into the central dome.
            if (canSpawn) { window.spawnCritter3D(id); }
        }

        function toggleFireplace() {
            state.fireplaceOn = !state.fireplaceOn;
            if (window.setFireplace3D) { window.setFireplace3D(state.fireplaceOn); }
            playSfx(state.fireplaceOn ? 'powerup' : 'click');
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
                    roomTheme: cribSavedTheme
                }));
            } catch (e) {
                // Private windows and blocked storage are fine; the crib just
                // stops remembering rather than breaking.
            }
        }

        // -----------------------------------------------------------------
        // 5. PLAYABLE ARCADE CABINET MINI-GAME (4-WAY ARROW KEYS ORB RUNNER)
        // -----------------------------------------------------------------
        let arcadeRunning = false;
        let arcadeAnimId = null;
        let arcadePlayerX = 180;
        let arcadePlayerY = 215;
        let arcadeKeys = { left: false, right: false, up: false, down: false };
        let arcadeTouchDir = { x: 0, y: 0 };
        let arcadeScoreVal = 0;
        let arcadeHighVal = 120;
        let arcadeLivesVal = 3;
        let arcadeItems = [];

        function setArcadeDir(dx, dy) {
            arcadeTouchDir.x = dx;
            arcadeTouchDir.y = dy;
        }

        function setArcadeMove(dir) {
            arcadeTouchDir.x = dir;
            arcadeTouchDir.y = 0;
        }

        document.addEventListener('keydown', (e) => {
            const arcadeWin = document.getElementById('win-arcade');
            const isArcadeVisible = arcadeWin && !arcadeWin.classList.contains('hidden');
            if (!isArcadeVisible) return;

            if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
                e.preventDefault(); // Prevent page scroll when using arrow keys
                if (!arcadeRunning && document.activeElement?.tagName !== 'INPUT') {
                    startArcadeGame();
                }
            }

            if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') arcadeKeys.left = true;
            if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') arcadeKeys.right = true;
            if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') arcadeKeys.up = true;
            if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') arcadeKeys.down = true;
        });

        document.addEventListener('keyup', (e) => {
            if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') arcadeKeys.left = false;
            if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') arcadeKeys.right = false;
            if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') arcadeKeys.up = false;
            if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') arcadeKeys.down = false;
        });

        function startArcadeGame() {
            playSfx('powerup');
            document.getElementById('arcadeOverlay').classList.add('hidden');
            arcadeRunning = true;
            arcadeScoreVal = 0;
            arcadeLivesVal = 3;
            arcadePlayerX = 185;
            arcadePlayerY = 215;
            arcadeKeys = { left: false, right: false, up: false, down: false };
            arcadeTouchDir = { x: 0, y: 0 };
            arcadeItems = [];
            updateArcadeHUD();
            if (arcadeAnimId) cancelAnimationFrame(arcadeAnimId);
            arcadeLoop();
        }

        function closeArcadeWindow() {
            arcadeRunning = false;
            if (arcadeAnimId) cancelAnimationFrame(arcadeAnimId);
            closeWindow('win-arcade');
        }

        function updateArcadeHUD() {
            document.getElementById('arcadeScore').textContent = arcadeScoreVal;
            document.getElementById('arcadeHigh').textContent = arcadeHighVal;
            document.getElementById('arcadeLives').textContent = '♥'.repeat(Math.max(0, arcadeLivesVal));
        }

        function arcadeLoop() {
            if (!arcadeRunning) return;
            const canvas = document.getElementById('arcadeCanvas');
            const ctx = canvas.getContext('2d');

            // Warm Cozy Cyber-Wood Arcade Background
            ctx.fillStyle = '#0e0906';
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            // Cyber Grid Lines (Vertical & Horizontal)
            ctx.strokeStyle = 'rgba(245, 158, 11, 0.14)';
            for (let x = 0; x < canvas.width; x += 40) {
                ctx.beginPath();
                ctx.moveTo(x, 0);
                ctx.lineTo(x, canvas.height);
                ctx.stroke();
            }
            for (let y = 0; y < canvas.height; y += 40) {
                ctx.beginPath();
                ctx.moveTo(0, y);
                ctx.lineTo(canvas.width, y);
                ctx.stroke();
            }

            // Compute 4-Way Arrow Key + Touch Movement
            const moveX = (arcadeKeys.right ? 1 : 0) - (arcadeKeys.left ? 1 : 0) + arcadeTouchDir.x;
            const moveY = (arcadeKeys.down ? 1 : 0) - (arcadeKeys.up ? 1 : 0) + arcadeTouchDir.y;

            arcadePlayerX = Math.max(14, Math.min(canvas.width - 42, arcadePlayerX + moveX * 5.2));
            arcadePlayerY = Math.max(36, Math.min(canvas.height - 16, arcadePlayerY + moveY * 4.6));

            // Draw Active Critter Player Avatar + Glowing Shield Ring
            const activeCritter = CRITTER_DB.find(c => c.id === state.activeCritterId) || CRITTER_DB[0];
            ctx.save();
            ctx.beginPath();
            ctx.arc(arcadePlayerX + 13, arcadePlayerY - 9, 18, 0, Math.PI * 2);
            ctx.strokeStyle = '#00f3ff';
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.font = '26px serif';
            ctx.fillText(activeCritter.icon, arcadePlayerX, arcadePlayerY);
            ctx.restore();

            // Spawn Orbs, Cyber-Bones & Glitches
            if (Math.random() < 0.05) {
                const isGlitch = Math.random() < 0.32;
                arcadeItems.push({
                    x: 20 + Math.random() * (canvas.width - 45),
                    y: -15,
                    speed: 2.2 + Math.random() * 1.9,
                    type: isGlitch ? 'glitch' : (Math.random() < 0.7 ? 'orb' : 'bone')
                });
            }

            for (let i = arcadeItems.length - 1; i >= 0; i--) {
                const it = arcadeItems[i];
                it.y += it.speed;

                ctx.font = '20px serif';
                const symbol = it.type === 'glitch' ? '👾' : (it.type === 'orb' ? '🔵' : '🦴');
                ctx.fillText(symbol, it.x, it.y);

                // 2D Distance Collision Check against Player (X & Y)
                const dx = (it.x + 10) - (arcadePlayerX + 13);
                const dy = (it.y - 8) - (arcadePlayerY - 9);
                const dist = Math.hypot(dx, dy);

                if (dist < 25) {
                    if (it.type === 'glitch') {
                        arcadeLivesVal--;
                        playSfx('hit');
                    } else {
                        arcadeScoreVal += it.type === 'orb' ? 15 : 25;
                        state.bitz += 5;
                        playSfx('coin');
                        if (arcadeScoreVal > arcadeHighVal) arcadeHighVal = arcadeScoreVal;
                    }
                    updateArcadeHUD();
                    updateStatsUI();
                    arcadeItems.splice(i, 1);
                    continue;
                }

                if (it.y > canvas.height + 20) {
                    arcadeItems.splice(i, 1);
                }
            }

            if (arcadeScoreVal >= 100) {
                const badgeArcade = document.getElementById('badgeArcade');
                if (badgeArcade) {
                    badgeArcade.classList.remove('opacity-60');
                    badgeArcade.classList.add('border-yellow-400');
                }
            }

            if (arcadeLivesVal <= 0) {
                arcadeRunning = false;
                const overlay = document.getElementById('arcadeOverlay');
                overlay.classList.remove('hidden');
                overlay.querySelector('h3').textContent = `GAME OVER // SCORE: ${arcadeScoreVal}`;
                return;
            }

            arcadeAnimId = requestAnimationFrame(arcadeLoop);
        }

        // -----------------------------------------------------------------
        // 6. ROOM DECOR CUSTOMIZER & TERMINAL COMMANDS
        // -----------------------------------------------------------------
        function setRoomTheme(theme) {
            playSfx('click');
            cribSavedTheme = theme;
            saveCribProgress();
            if (window.setCrib3DTheme) { window.setCrib3DTheme(theme); }
            const leftWall = document.getElementById('roomBackWallLeft');
            const rightWall = document.getElementById('roomBackWallRight');
            const floor = document.getElementById('roomFloor');

            const palettes = {
                wood: ['#2b1810', '#23130d', '#26140c'],
                cyber: ['#170e29', '#120b22', '#0d071a'],
                matrix: ['#051a0d', '#031208', '#020c06'],
                sunset: ['#2b0d24', '#1f081a', '#140512'],
                ice: ['#0a192f', '#071121', '#040b16']
            };
            const [w1, w2, fl] = palettes[theme] || palettes.wood;
            if (leftWall) leftWall.setAttribute('fill', w1);
            if (rightWall) rightWall.setAttribute('fill', w2);
            if (floor) floor.setAttribute('fill', fl);
        }

        function setFloorStroke(color) {
            if (window.setCrib3DFloorGlow) { window.setCrib3DFloorGlow(color); }
            playSfx('click');
            const floor = document.getElementById('roomFloor');
            if (floor) floor.setAttribute('stroke', color);
        }

        // -----------------------------------------------------------------
        // 6B. INTERACTIVE GAMER & CYBER ROOM ACCESSORIES
        // -----------------------------------------------------------------
        let nanoleafPaletteIdx = 0;
        const NANOLEAF_PALETTES = [
            ['#00f3ff', '#ff00a0', '#39ff14', '#fff01f'],
            ['#39ff14', '#00f3ff', '#39ff14', '#a855f7'],
            ['#ff00a0', '#fb923c', '#fde047', '#ec4899'],
            ['#60a5fa', '#38bdf8', '#818cf8', '#2dd4bf']
        ];

        function cycleNanoleafColors() {
            playSfx('powerup');
            nanoleafPaletteIdx = (nanoleafPaletteIdx + 1) % NANOLEAF_PALETTES.length;
            const colors = NANOLEAF_PALETTES[nanoleafPaletteIdx];
            const hexes = document.querySelectorAll('.nanoleaf-hex');
            hexes.forEach((poly, i) => {
                poly.setAttribute('fill', colors[i % colors.length]);
            });
            state.bitz += 5;
            updateStatsUI();
            const moodText = document.getElementById('roomCritterMoodText');
            if (moodText) moodText.textContent = '⬢ RGB SYNCED! +5';
        }

        function guessDeckDigit(digit) {
            playSfx('coin');
            state.bitz += 30;
            updateStatsUI();
            const msg = document.getElementById('deckResultMsg');
            const box = document.getElementById('deckPuzzleBox');
            if (msg) msg.textContent = `✓ DECRYPTED SUCCESS! (+30 BITZ)`;
            if (box) box.textContent = `[ 7 F 4 B 9 ]`;
            setTimeout(() => {
                if (msg) msg.textContent = 'Status: Ready for next packet';
                if (box) box.textContent = `[ 3 _ 8 _ 1 ]`;
            }, 3200);
        }

        function inspectGamerGear(itemType) {
            const moodText = document.getElementById('roomCritterMoodText');
            const toast = document.getElementById('petActionToast');
            const critter = CRITTER_DB.find(c => c.id === state.activeCritterId) || CRITTER_DB[0];

            if (itemType === 'globe') {
                playSfx('powerup');
                state.bitz += 5;
                if (moodText) moodText.textContent = '🌐 GLOBAL NODE PING';
                if (toast) toast.textContent = `Holographic World Node pinged successfully! All secure. (+5 BITZ)`;
            } else if (itemType === 'pctower') {
                playSfx('powerup');
                state.bitz += 10;
                if (moodText) moodText.textContent = '⚡ RTX OVERCLOCK!';
                if (toast) toast.textContent = `${critter.name} boosted the liquid-cooled RTX Gaming Rig! (+10 BITZ)`;
            } else if (itemType === 'server') {
                playSfx('coin');
                state.bitz += 10;
                if (moodText) moodText.textContent = '🛡️ FIREWALL 100%';
                if (toast) toast.textContent = `Home-Lab Server Rack & Hardware Firewall: Zero intrusions detected! (+10 BITZ)`;
            } else if (itemType === 'pegboard') {
                playSfx('click');
                state.happy = Math.min(100, state.happy + 8);
                if (moodText) moodText.textContent = '🎮 VR GEAR READY!';
                if (toast) toast.textContent = `Checked DualSense controllers & Cyber VR Visor on the wall pegboard!`;
            } else if (itemType === 'chair') {
                playSfx('coin');
                state.energy = Math.min(100, state.energy + 10);
                state.bitz += 5;
                if (moodText) moodText.textContent = '💺 ERGO BOOST!';
                if (toast) toast.textContent = `Pro Cyber-Racing Chair reclined! +10% Core Charge & +5 BITZ!`;
            } else if (itemType === 'fridge') {
                playSfx('powerup');
                state.hunger = Math.min(100, state.hunger + 15);
                state.energy = Math.min(100, state.energy + 15);
                if (moodText) moodText.textContent = '🧊 CYBER-FIZZ!';
                if (toast) toast.textContent = `Grabbed an ice-cold Cyber-Fizz from the RGB Mini-Fridge! (+15 NRG & Hunger)`;
            } else if (itemType === 'printer3d') {
                playSfx('coin');
                state.bitz += 10;
                if (moodText) moodText.textContent = '🖨️ 3D PRINTED!';
                if (toast) toast.textContent = `3D Printer fabricated a custom glowing Cyber-Bone & mechanical keycap! (+10 BITZ)`;
            } else if (itemType === 'petfeeder') {
                playSfx('powerup');
                state.hunger = Math.min(100, state.hunger + 20);
                state.happy = Math.min(100, state.happy + 15);
                if (moodText) moodText.textContent = '🦴 HOLO-TREAT!';
                if (toast) toast.textContent = `${critter.name} munched a Smart Dispenser Holo-Bone & chased the Tennis-Byte!`;
            } else if (itemType === 'drone') {
                playSfx('powerup');
                state.bitz += 10;
                if (moodText) moodText.textContent = '🛸 DRONE SCAN OK!';
                if (toast) toast.textContent = `Holo-Patrol Drone scanned the Digital Crib perimeter: 100% Secure! (+10 BITZ)`;
            } else if (itemType === 'ledboard') {
                playSfx('click');
                state.bitz += 5;
                const msgs = ['PAW: SECURE!', 'CRITTERS HQ', 'ZERO TRUST!', '100% UPTIME'];
                const wallText = document.getElementById('wallMatrixText');
                if (wallText) {
                    const next = msgs[Math.floor(Math.random() * msgs.length)];
                    wallText.textContent = next;
                }
                if (moodText) moodText.textContent = '📟 MATRIX UPDATED';
            } else if (itemType === 'shelf') {
                playSfx('coin');
                state.bitz += 5;
                if (moodText) moodText.textContent = '📚 LAVA LAMP ON!';
                if (toast) toast.textContent = `Inspected the Cyber Collectibles Shelf & Lava Lamp! (+5 BITZ)`;
            } else if (itemType === 'subwoofer') {
                playSfx('powerup');
                state.bitz += 5;
                if (!isMusicPlaying) toggleMusicPlayback();
                if (moodText) moodText.textContent = '🔊 BASS DROPPED!';
                if (toast) toast.textContent = `RGB Subwoofer & Haptic Pad engaged — synth beats pumping! (+5 BITZ)`;
            }
            updateStatsUI();
        }

        function handleTerminalCommand(e) {
            e.preventDefault();
            const input = document.getElementById('terminalInput');
            const log = document.getElementById('terminalLog');
            const raw = input.value.trim();
            if (!raw) return;

            const cmd = raw.toLowerCase();
            const appendLine = (html) => {
                const div = document.createElement('div');
                div.innerHTML = html;
                log.appendChild(div);
                log.scrollTop = log.scrollHeight;
            };

            appendLine(`<span class="text-cyan-300">> ${raw}</span>`);
            playSfx('click');

            if (cmd === 'help') {
                appendLine(`COMMANDS: <span class="text-yellow-300">HELP</span>, <span class="text-yellow-300">BITZ</span>, <span class="text-yellow-300">PILLARS</span>, <span class="text-yellow-300">SOCIALS</span>, <span class="text-yellow-300">PARTY</span>`);
            } else if (cmd === 'bitz') {
                state.bitz += 25;
                updateStatsUI();
                playSfx('coin');
                appendLine(`+25 CYBER-BITZ GRANTED! BALANCE: ${state.bitz} BITZ.`);
            } else if (cmd === 'pillars') {
                appendLine(`01. Blog & Research | 02. Security Updates | 03. Practical Guidance | 04. Awareness & Outreach`);
            } else if (cmd === 'socials') {
                appendLine(`EMAIL: CyberCrittersCEO@gmail.com | DISCORD | REDDIT | BUYMEACOFFEE | LINKEDIN`);
                openWindow('win-socials');
            } else if (cmd === 'party') {
                if (!isMusicPlaying) toggleMusicPlayback();
                appendLine(`🎵 PARTY MODE ACTIVATED! SYNTH BEATS ENGAGED!`);
            } else {
                const gb = document.getElementById('guestbookList');
                if (gb) {
                    const entry = document.createElement('div');
                    entry.className = 'bg-black/50 px-2 py-1 rounded border border-lime-500/30';
                    entry.innerHTML = `<span class="text-lime-400 font-bold">@LocalGuardian:</span> ${raw}`;
                    gb.prepend(entry);
                }
                appendLine(`Message posted to Digital Crib Guestbook!`);
            }

            input.value = '';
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
            if (cribSavedTheme) { setRoomTheme(cribSavedTheme); }

            renderCritterEverywhere();
            createVisualizerBars();
            renderSynthPlaylist();
            updateClock();
            setInterval(updateClock, 10000);

            // Real articles arrive asynchronously; paint the feed again once
            // they land so the monitor shows published intel, not placeholders.
            loadRealArticles().then(function (posts) {
                BLOG_POSTS = posts;
                // The in-room PC reads the SAME published articles the site
                // shows. It never writes here, so the site's own data and
                // article files are untouched by anything done on the desktop.
                window.cribArticles = BLOG_POSTS;
                // Only repaint if the reader already has the blog window open;
                // otherwise openWindow('win-blog') renders it on demand and the
                // article cover images are never fetched until then.
                const blogWin = document.getElementById('win-blog');
                if (blogWin && !blogWin.classList.contains('hidden')) { renderBlogPosts(); }
            });

            revealAdminTools();
        };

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

            // The blog window's admin strip. Locked, it offers only the way in;
            // unlocked, it offers writing a new article. Either way the editor
            // page is what checks the password and the GitHub token.
            const label = document.getElementById('blogAdminLabel');
            const newBtn = document.getElementById('blogAdminNew');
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
            if (openBtn) {
                openBtn.hidden = unlocked;
                openBtn.removeAttribute('href');
                openBtn.style.cursor = 'pointer';
                openBtn.onclick = function (e) { e.preventDefault(); openArticleEditor(null); };
            }
        }
        window.cribRevealAdminTools = revealAdminTools;
