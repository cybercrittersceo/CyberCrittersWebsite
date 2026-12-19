document.addEventListener("DOMContentLoaded", function () {
  var menuToggle = document.querySelector(".menu-toggle");
  var siteMenu = document.getElementById("site-menu");
  var menuCloseTargets = document.querySelectorAll("[data-menu-close], [data-menu-link]");
  var body = document.body;
  var prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var BLOG_ADMIN_SALT = "cc-admin-v2::";
  var BLOG_ADMIN_HASH = "e7852f702ad9fdad97b95b4f66e2d08380e2975e2ed7092353af869d33f744f6";
  var adminFailedAttempts = 0;
  var adminLockUntil = 0;

  function constantTimeHexEqual(a, b) {
    if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) {
      return false;
    }
    var diff = 0;
    for (var i = 0; i < a.length; i += 1) {
      diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
    }
    return diff === 0;
  }

  function sha256Fallback(ascii) {
    var rightRotate = function (value, amount) { return (value >>> amount) | (value << (32 - amount)); };
    var mathPow = Math.pow;
    var maxWord = mathPow(2, 32);
    var result = "";
    var words = [];
    var asciiBitLength = ascii.length * 8;
    var hash = [];
    var k = [];
    var primeCounter = 0;
    var isComposite = {};
    for (var candidate = 2; primeCounter < 64; candidate += 1) {
      if (!isComposite[candidate]) {
        for (var c = 0; c < 313; c += candidate) { isComposite[c] = candidate; }
        hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0;
        k[primeCounter++] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
      }
    }
    ascii += "\x80";
    while ((ascii.length % 64) - 56) { ascii += "\x00"; }
    for (var i = 0; i < ascii.length; i += 1) {
      var j = ascii.charCodeAt(i);
      words[i >> 2] |= j << (((3 - i) % 4) * 8);
    }
    words[words.length] = (asciiBitLength / maxWord) | 0;
    words[words.length] = asciiBitLength;
    for (var j2 = 0; j2 < words.length;) {
      var w = words.slice(j2, (j2 += 16));
      var oldHash = hash.slice(0);
      hash = hash.slice(0, 8);
      for (var i2 = 0; i2 < 64; i2 += 1) {
        var w15 = w[i2 - 15], w2 = w[i2 - 2];
        var a = hash[0], e = hash[4];
        var temp1 = hash[7] + (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) + ((e & hash[5]) ^ (~e & hash[6])) + k[i2] +
          (w[i2] = i2 < 16 ? w[i2] : (w[i2 - 16] + (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) + w[i2 - 7] + (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))) | 0);
        var temp2 = (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) + ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
        hash = [(temp1 + temp2) | 0].concat(hash);
        hash[4] = (hash[4] + temp1) | 0;
      }
      for (var i3 = 0; i3 < 8; i3 += 1) { hash[i3] = (hash[i3] + oldHash[i3]) | 0; }
    }
    for (var i4 = 0; i4 < 8; i4 += 1) {
      for (var j4 = 3; j4 + 1; j4 -= 1) {
        var b = (hash[i4] >> (j4 * 8)) & 255;
        result += (b < 16 ? "0" : "") + b.toString(16);
      }
    }
    return result;
  }

  function verifyAdminPassword(entered) {
    var now = Date.now();
    if (now < adminLockUntil) {
      var waitSec = Math.ceil((adminLockUntil - now) / 1000);
      return Promise.resolve({ ok: false, locked: true, waitSec: waitSec });
    }
    var payload = BLOG_ADMIN_SALT + String(entered || "");
    var checkHash = function (hex) {
      var ok = constantTimeHexEqual(hex, BLOG_ADMIN_HASH);
      if (ok) {
        adminFailedAttempts = 0;
        adminLockUntil = 0;
      } else {
        adminFailedAttempts += 1;
        if (adminFailedAttempts >= 5) {
          adminLockUntil = Date.now() + Math.min(60000, 5000 * Math.pow(2, adminFailedAttempts - 5));
        }
      }
      return { ok: ok, locked: false, waitSec: 0 };
    };
    if (window.crypto && window.crypto.subtle && typeof TextEncoder !== "undefined") {
      return window.crypto.subtle.digest("SHA-256", new TextEncoder().encode(payload)).then(function (buf) {
        var bytes = new Uint8Array(buf);
        var hex = "";
        for (var i = 0; i < bytes.length; i += 1) {
          hex += (bytes[i] < 16 ? "0" : "") + bytes[i].toString(16);
        }
        return checkHash(hex);
      }).catch(function () {
        return checkHash(sha256Fallback(unescape(encodeURIComponent(payload))));
      });
    }
    return Promise.resolve(checkHash(sha256Fallback(unescape(encodeURIComponent(payload)))));
  }
  var BLOG_ARTICLES_STORAGE_KEY = "cybercritters_articles";
  var BLOG_IGGY_STORAGE_KEY = "cybercritters_iggy_tips";
  var BLOG_UNLOCK_KEY = "cybercritters_blog_admin_unlocked";
  var BLOG_PUBLISH_TOKEN_KEY = "cybercritters_github_publish_token";
  var ARTICLE_DRAFT_STORAGE_KEY = "cybercritters_article_draft_v3";
  // Shared comment backend. Fill both values in to store comments in Firestore
  // so every visitor sees the same conversation; leave them blank and comments
  // stay in the visitor's own browser (handy for local testing).
  // Setup steps live in FIREBASE_COMMENTS.md.
  var COMMENTS_REMOTE_CONFIG = {
    projectId: "cybercritters",
    apiKey: "AIzaSyCeeuvnUgs8U_Nnm-Cbsar8RTtXuCS7HH0"
  };
  var COMMENTS_COLLECTION = "comments";
  var COMMENTS_STORAGE_KEY = "cybercritters_article_comments";
  var COMMENT_AUTH_KEY = "cybercritters_comment_auth_v2";
  var COMMENT_IDENTITY_KEY = "cybercritters_anon_identity";
  var COMMENT_MAX_LENGTH = 1500;
  var COMMENT_MAX_ATTACHMENTS = 2;
  var COMMENT_MAX_UPLOAD_PHOTOS = 1;
  var COMMENT_DATA_URL_MAX_CHARS = 64000;
  var COMMENT_MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
  var COMMENT_MAX_IMAGE_PIXELS = 40000000;
  // Trusted media CDNs allowed in comment URL attachments so arbitrary third-party
  // tracking pixels / IP grabbers can never execute against CyberCritters readers.
  var COMMENT_TRUSTED_MEDIA_HOSTS = /^(?:upload\.wikimedia\.org|fonts\.gstatic\.com|(?:media\d*|i)\.giphy\.com|(?:static\d*|media|cdn)\.klipy\.com|(?:media\d*|c)\.tenor\.com|images\.unsplash\.com|i\.imgur\.com|(?:www\.)?cybercritters\.net)$/i;
  var COMMENT_GIF_CHIPS = [
    { label: "Trending", query: "" },
    { label: "Party", query: "party" },
    { label: "LOL", query: "lol" },
    { label: "Thumbs Up", query: "thumbs up" },
    { label: "Cats", query: "cat" },
    { label: "Pups", query: "dog" },
    { label: "Cyber", query: "cyber" },
    { label: "Applause", query: "applause" },
    { label: "Mind Blown", query: "mind blown" },
    { label: "Love", query: "love" },
    { label: "Wave", query: "wave" },
    { label: "Dance", query: "dance" }
  ];
  // Local fallback GIF catalog used only if /api/gif-search is unreachable (e.g. offline/static dev server).
  var COMMENT_FALLBACK_GIFS = [
    { id: "party-parrot", title: "Party Parrot", tags: "party celebrate happy dance parrot yay fun lol trending", url: "https://upload.wikimedia.org/wikipedia/commons/4/40/Original_Party_Parrot.gif" },
    { id: "cat-laptop", title: "Cat on Laptop", tags: "cat laptop computer cyber hacker coding work pet critter trending", url: "https://upload.wikimedia.org/wikipedia/commons/d/d6/Cat_Laptop_-_Idil_Keysan_-_Wikimedia_Giphy_stickers_2019.gif" },
    { id: "thumbs-up-blue", title: "Thumbs Up Cyber", tags: "thumbs up yes nice good approve agree great cyber ok trending", url: "https://upload.wikimedia.org/wikipedia/commons/1/1d/WP25_Thumbs_Up_-_blue.gif" },
    { id: "confetti", title: "Confetti Celebration", tags: "celebrate confetti party congrats win happy yay trending", url: "https://upload.wikimedia.org/wikipedia/commons/f/fd/Wikipedia20_animated_Confetti.gif" },
    { id: "funny-cat", title: "Funny Cat", tags: "cat kitty pet critter funny lol cute trending", url: "https://upload.wikimedia.org/wikipedia/commons/8/81/Cat_funny_gif.gif" },
    { id: "running-pup", title: "Happy Running Pup", tags: "dog pup puppy pet critter happy fast zoomies trending", url: "https://upload.wikimedia.org/wikipedia/commons/9/91/Dog_galloping.gif" },
    { id: "wave-hello", title: "Waving Hello", tags: "wave hi hello hey welcome bye trending", url: "https://upload.wikimedia.org/wikipedia/commons/a/a7/Man_Waving_Hand_GIF_Animation_Loop.gif" },
    { id: "fireworks", title: "Fireworks", tags: "fireworks celebrate party boom wow congrats trending", url: "https://upload.wikimedia.org/wikipedia/commons/e/e1/Wikipedia20_animated_Fireworks_1MB.gif" },
    { id: "cyber-tesseract", title: "Cyber 4D Tesseract", tags: "cyber tech matrix hacker 3d cool mind blown security trending", url: "https://upload.wikimedia.org/wikipedia/commons/5/55/8-cell-simple.gif" },
    { id: "cat-kneading", title: "Cat Paws Kneading", tags: "cat paw paws cute cozy pet critter love trending", url: "https://upload.wikimedia.org/wikipedia/commons/1/12/Cat_paws_kneading.gif" },
    { id: "noto-joy", title: "Tears of Joy LOL", tags: "lol laugh laughing funny haha lmao happy trending", url: "https://fonts.gstatic.com/s/e/notoemoji/latest/1f602/512.gif" },
    { id: "noto-fire", title: "Fire Lit", tags: "fire lit hot awesome amazing cool trending", url: "https://fonts.gstatic.com/s/e/notoemoji/latest/1f525/512.gif" },
    { id: "noto-party", title: "Party Celebration", tags: "party celebrate congrats yay happy trending", url: "https://fonts.gstatic.com/s/e/notoemoji/latest/1f973/512.gif" },
    { id: "noto-clap", title: "Applause Clapping", tags: "clap clapping applause bravo congrats nice trending", url: "https://fonts.gstatic.com/s/e/notoemoji/latest/1f44f/512.gif" },
    { id: "noto-mind-blown", title: "Mind Blown", tags: "mind blown wow whoa shocked amazed genius cyber trending", url: "https://fonts.gstatic.com/s/e/notoemoji/latest/1f92f/512.gif" },
    { id: "noto-cool", title: "Cool Sunglasses", tags: "cool sunglasses awesome boss nice trending", url: "https://fonts.gstatic.com/s/e/notoemoji/latest/1f60e/512.gif" },
    { id: "noto-rocket", title: "Rocket Launch", tags: "rocket launch space fast cyber tech win trending", url: "https://fonts.gstatic.com/s/e/notoemoji/latest/1f680/512.gif" },
    { id: "noto-robot", title: "Cyber Robot", tags: "robot bot ai cyber tech hacker security critter trending", url: "https://fonts.gstatic.com/s/e/notoemoji/latest/1f916/512.gif" },
    { id: "noto-heart", title: "Red Heart Love", tags: "heart love like thanks support sweet", url: "https://fonts.gstatic.com/s/e/notoemoji/latest/2764_fe0f/512.gif" },
    { id: "noto-dog", title: "Happy Pup Critter", tags: "dog pup puppy pet critter cute animal paw", url: "https://fonts.gstatic.com/s/e/notoemoji/latest/1f415/512.gif" },
    { id: "noto-cat", title: "Happy Cat Critter", tags: "cat kitty pet critter cute animal paw", url: "https://fonts.gstatic.com/s/e/notoemoji/latest/1f431/512.gif" },
    { id: "noto-fox", title: "Clever Fox Critter", tags: "fox critter cute animal clever cyber", url: "https://fonts.gstatic.com/s/e/notoemoji/latest/1f98a/512.gif" },
    { id: "noto-panda", title: "Panda Critter", tags: "panda bear critter cute animal", url: "https://fonts.gstatic.com/s/e/notoemoji/latest/1f43c/512.gif" },
    { id: "skeleton-dance", title: "Skeleton Dance", tags: "dance skeleton spooky funny lol party", url: "https://upload.wikimedia.org/wikipedia/commons/e/e6/The_Skeleton_Dance_animation.gif" }
  ];
  var COMMENT_NAME_ADJECTIVES = [
    "Curious", "Silent", "Brave", "Clever", "Sunny", "Swift", "Cosmic", "Wandering",
    "Cheerful", "Quantum", "Pixel", "Neon", "Mellow", "Bold", "Lucky", "Rambling",
    "Stellar", "Witty", "Zesty", "Nimble"
  ];
  var COMMENT_NAME_CRITTERS = [
    "Otter", "Gecko", "Falcon", "Badger", "Panda", "Moth", "Lynx", "Heron",
    "Beetle", "Raccoon", "Ferret", "Puffin", "Wombat", "Cricket", "Newt", "Tapir",
    "Marmot", "Axolotl", "Hedgehog", "Sparrow"
  ];
  var BLOG_REMOTE_CONFIG = {
    owner: "CyberCrittersCEO",
    repo: "CyberCrittersWebsite",
    branch: "main",
    articlesPath: "data/articles.json",
    tipsPath: "data/iggy-tips.json"
  };
  var canUseLocalStorage = supportsStorage("localStorage");
  var canUseSessionStorage = supportsStorage("sessionStorage");
  var fallbackArticles = [];
  var fallbackTips = [];
  var fallbackUnlocked = false;
  var fallbackDraft = null;
  var fallbackComments = [];
  var fallbackIdentity = null;
  var dateFormatter =
    typeof Intl !== "undefined" && Intl.DateTimeFormat
      ? new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", year: "numeric" })
      : null;

  function closeMenu() {
    body.classList.remove("menu-open");

    if (menuToggle) {
      menuToggle.setAttribute("aria-expanded", "false");
      menuToggle.setAttribute("aria-label", "Open navigation menu");
    }
  }

  function openMenu() {
    body.classList.add("menu-open");

    if (menuToggle) {
      menuToggle.setAttribute("aria-expanded", "true");
      menuToggle.setAttribute("aria-label", "Close navigation menu");
    }
  }

  if (menuToggle && siteMenu) {
    menuToggle.addEventListener("click", function () {
      if (body.classList.contains("menu-open")) {
        closeMenu();
        return;
      }

      openMenu();
    });

    menuCloseTargets.forEach(function (target) {
      target.addEventListener("click", function () {
        closeMenu();
      });
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") {
        closeMenu();
      }
    });
  }

  initMissionTyping();
  initFaqSequence();
  initTeamScreen();
  initTiltedCards();
  initBlogResearchPage();
  initArticleEditorPage();
  initArticlePage();

  function initMissionTyping() {
    var missionText = document.querySelector(".hero-mission[data-full-text]");
    var fullText;
    var index = 0;

    if (!missionText) {
      return;
    }

    fullText = missionText.dataset.fullText || missionText.textContent.trim();

    if (prefersReducedMotion.matches) {
      missionText.textContent = fullText;
      missionText.classList.add("is-complete");
      return;
    }

    missionText.textContent = "";
    missionText.classList.add("is-typing");

    function typeNextCharacter() {
      if (index < fullText.length) {
        missionText.textContent += fullText.charAt(index);
        index += 1;
        window.setTimeout(typeNextCharacter, 24);
        return;
      }

      missionText.classList.remove("is-typing");
      missionText.classList.add("is-complete");
    }

    window.setTimeout(typeNextCharacter, 250);
  }

  function initFaqSequence() {
    var faqSection = document.getElementById("faq");
    var faqSteps = Array.prototype.slice.call(document.querySelectorAll("[data-faq-step]"));
    var faqStatus = document.querySelector("[data-faq-status]");
    var faqHost = document.querySelector("[data-faq-host]");
    var hasStarted = false;

    if (!faqSection || !faqSteps.length) {
      return;
    }

    function showAllFaqSteps() {
      faqSteps.forEach(function (step) {
        step.classList.add("is-question-visible", "is-answer-visible", "is-complete");
      });

      if (faqStatus) {
        faqStatus.textContent = "";
        faqStatus.setAttribute("hidden", "");
      }
    }

    if (prefersReducedMotion.matches) {
      showAllFaqSteps();
      return;
    }

    function animateHost(questionText) {
      if (faqStatus) {
        faqStatus.removeAttribute("hidden");
        faqStatus.textContent = questionText;
      }

      if (!faqHost) {
        return;
      }

      faqHost.classList.remove("is-speaking");
      void faqHost.offsetWidth;
      faqHost.classList.add("is-speaking");

      window.setTimeout(function () {
        faqHost.classList.remove("is-speaking");
      }, 720);
    }

    function revealStep(index) {
      var step;
      var questionText;

      if (index >= faqSteps.length) {
        if (faqStatus) {
          faqStatus.textContent = "";
          faqStatus.setAttribute("hidden", "");
        }

        return;
      }

      step = faqSteps[index];
      questionText = step.getAttribute("data-faq-question") || "Here comes the next question.";

      animateHost(questionText);
      step.classList.add("is-question-visible");

      window.setTimeout(function () {
        step.classList.add("is-answer-visible");
      }, 420);

      window.setTimeout(function () {
        step.classList.add("is-complete");
        revealStep(index + 1);
      }, 1900);
    }

    if (!("IntersectionObserver" in window)) {
      revealStep(0);
      return;
    }

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting || hasStarted) {
            return;
          }

          hasStarted = true;
          observer.disconnect();
          window.setTimeout(function () {
            revealStep(0);
          }, 220);
        });
      },
      {
        threshold: 0.28
      }
    );

    observer.observe(faqSection);
  }

  function initTeamScreen() {
    var teamScreen = document.querySelector("[data-team-screen]");
    var hasStarted = false;
    var timers = [];

    if (!teamScreen) {
      return;
    }

    function clearTeamTimers() {
      timers.forEach(function (timer) {
        window.clearTimeout(timer);
      });

      timers = [];
    }

    function setTeamState(stateName) {
      teamScreen.classList.remove("is-static", "is-powering-on", "is-on", "is-impact", "is-powering-off", "is-off");

      if (stateName) {
        teamScreen.classList.add(stateName);
      }
    }

    function runTeamSequence() {
      clearTeamTimers();
      setTeamState("is-static");

      timers.push(
        window.setTimeout(function () {
          setTeamState("is-powering-on");
        }, 760)
      );

      timers.push(
        window.setTimeout(function () {
          setTeamState("is-on");
        }, 1460)
      );

      timers.push(
        window.setTimeout(function () {
          setTeamState("is-impact");
        }, 2760)
      );

      timers.push(
        window.setTimeout(function () {
          setTeamState("is-on");
        }, 3360)
      );

      timers.push(
        window.setTimeout(function () {
          setTeamState("is-powering-off");
        }, 5120)
      );

      timers.push(
        window.setTimeout(function () {
          setTeamState("is-off");
        }, 5860)
      );

      timers.push(
        window.setTimeout(function () {
          runTeamSequence();
        }, 8280)
      );
    }

    if (prefersReducedMotion.matches) {
      setTeamState("is-on");
      return;
    }

    if (!("IntersectionObserver" in window)) {
      runTeamSequence();
      return;
    }

    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting || hasStarted) {
            return;
          }

          hasStarted = true;
          observer.disconnect();
          runTeamSequence();
        });
      },
      {
        threshold: 0.4
      }
    );

    observer.observe(teamScreen);
  }

  function initTiltedCards() {
    var cards = Array.prototype.slice.call(document.querySelectorAll("[data-tilted-card]"));
    var canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

    if (!cards.length || !canHover || prefersReducedMotion.matches) {
      return;
    }

    cards.forEach(function (card) {
      var scene = card.querySelector(".tilted-member-scene");
      var surface = card.querySelector(".tilted-member-surface");
      var tooltip = card.querySelector(".tilted-member-tooltip");
      var rafId = null;
      var nextState = null;

      if (!scene || !surface) {
        return;
      }

      function clamp(value, min, max) {
        return Math.min(Math.max(value, min), max);
      }

      function applyState() {
        if (!nextState) {
          return;
        }

        card.style.setProperty("--tilt-x", nextState.tiltX + "deg");
        card.style.setProperty("--tilt-y", nextState.tiltY + "deg");
        card.style.setProperty("--glare-x", nextState.glareX + "%");
        card.style.setProperty("--glare-y", nextState.glareY + "%");
        card.style.setProperty("--caption-x", nextState.captionX + "px");
        card.style.setProperty("--caption-y", nextState.captionY + "px");
        card.style.setProperty("--caption-opacity", nextState.captionOpacity);
        card.style.setProperty("--card-scale", nextState.scale);
        rafId = null;
      }

      function queueState(state) {
        nextState = state;

        if (rafId !== null) {
          return;
        }

        rafId = window.requestAnimationFrame(applyState);
      }

      function resetCard() {
        queueState({
          tiltX: 0,
          tiltY: 0,
          glareX: 50,
          glareY: 50,
          captionX: 14,
          captionY: 14,
          captionOpacity: 0,
          scale: 1
        });
      }

      card.addEventListener("pointermove", function (event) {
        var rect = card.getBoundingClientRect();
        var surfaceRect = surface.getBoundingClientRect();
        var relX = (event.clientX - rect.left) / rect.width;
        var relY = (event.clientY - rect.top) / rect.height;
        var centeredX = relX - 0.5;
        var centeredY = relY - 0.5;
        var tooltipWidth = tooltip ? tooltip.offsetWidth : 0;
        var tooltipHeight = tooltip ? tooltip.offsetHeight : 0;
        var inset = 12;
        var pointerX = event.clientX - surfaceRect.left;
        var pointerY = event.clientY - surfaceRect.top;
        var captionX = pointerX + 18;
        var captionY = pointerY - tooltipHeight - 14;

        if (captionY < inset) {
          captionY = pointerY + 18;
        }

        captionX = clamp(captionX, inset, Math.max(inset, surfaceRect.width - tooltipWidth - inset));
        captionY = clamp(captionY, inset, Math.max(inset, surfaceRect.height - tooltipHeight - inset));

        queueState({
          tiltX: centeredY * -12,
          tiltY: centeredX * 16,
          glareX: relX * 100,
          glareY: relY * 100,
          captionX: captionX,
          captionY: captionY,
          captionOpacity: 1,
          scale: 1.01
        });
      });

      card.addEventListener("pointerenter", function () {
        card.classList.add("is-tilting");
      });

      card.addEventListener("pointerleave", function () {
        card.classList.remove("is-tilting");
        resetCard();
      });

      resetCard();
    });
  }

  function initBlogResearchPage() {
    var articlesFeed = document.querySelector("[data-articles-feed]");
    var iggyFeed = document.querySelector("[data-iggy-feed]");
    var articlesEmpty = document.querySelector("[data-articles-empty]");
    var iggyEmpty = document.querySelector("[data-iggy-empty]");
    var adminPanel = document.querySelector("[data-blog-admin-panel]");
    var unlockForm = document.querySelector("[data-blog-unlock-form]");
    var unlockInput = document.getElementById("blog-admin-password");
    var adminFeedback = document.querySelector("[data-blog-admin-feedback]");
    var composer = document.querySelector("[data-blog-composer]");
    var lockButton = document.querySelector("[data-blog-lock]");
    var tipForm = document.querySelector("[data-tip-form]");
    var formFeedback = document.querySelector("[data-blog-form-feedback]");
    var storedArticles;
    var storedTips;

    if (!articlesFeed && !iggyFeed) {
      return;
    }

    // Paint any cached content immediately so repeat visitors see the feed
    // instantly, then swap in the freshly fetched copy when it arrives.
    storedArticles = getStoredItems(BLOG_ARTICLES_STORAGE_KEY, fallbackArticles, isValidArticle);
    storedTips = getStoredItems(BLOG_IGGY_STORAGE_KEY, fallbackTips, isValidTip);
    renderArticles(storedArticles);
    renderTips(storedTips);
    loadBlogFeedItems(BLOG_ARTICLES_STORAGE_KEY, fallbackArticles, isValidArticle).then(function (items) {
      storedArticles = items;
      renderArticles(storedArticles);
    });
    loadBlogFeedItems(BLOG_IGGY_STORAGE_KEY, fallbackTips, isValidTip).then(function (items) {
      storedTips = items;
      renderTips(storedTips);
    });
    syncAdminState();

    if (unlockForm) {
      unlockForm.addEventListener("submit", function (event) {
        var entered;
        event.preventDefault();
        entered = unlockInput ? unlockInput.value.trim() : "";

        verifyAdminPassword(entered).then(function (res) {
          if (!res.ok) {
            setFeedback(
              adminFeedback,
              res.locked
                ? "Too many attempts. Try again in " + res.waitSec + "s."
                : "Password incorrect. Admin access is still locked.",
              "error"
            );
            return;
          }

          setUnlockedState(true);
          syncAdminState();
          unlockForm.reset();
          clearFeedback(adminFeedback);
          setFeedback(formFeedback, "Admin access unlocked. The article builder is ready on its own page.", "success");
        });
      });
    }

    if (lockButton) {
      lockButton.addEventListener("click", function () {
        setUnlockedState(false);
        syncAdminState();
        clearFeedback(formFeedback);
        setFeedback(adminFeedback, "Admin access locked again.", "success");
        if (unlockInput) { unlockInput.focus(); }
      });
    }

    if (tipForm) {
      tipForm.addEventListener("submit", function (event) {
        var formData, caption, imageFile;
        event.preventDefault();

        if (!getUnlockedState()) {
          setFeedback(formFeedback, "Unlock the admin tools before posting.", "error");
          return;
        }

        formData = new FormData(tipForm);
        caption = normalizeText(formData.get("caption"));
        imageFile = getImageFile(formData.get("image"));

        if (!caption) {
          setFeedback(formFeedback, "A caption is required.", "error");
          return;
        }

        if (!imageFile) {
          setFeedback(formFeedback, "An image is required for Iggy Tips.", "error");
          return;
        }

        clearFeedback(formFeedback);

        preparePostImage(imageFile, caption, function (error, imageData) {
          var now, newTip, next;

          if (error) {
            setFeedback(formFeedback, error, "error");
            return;
          }

          if (!imageData) {
            setFeedback(formFeedback, "Image could not be processed.", "error");
            return;
          }

          now = new Date();
          newTip = {
            id: "tip-" + now.getTime(),
            caption: caption,
            imageSrc: imageData.src,
            imageAlt: imageData.alt,
            isoDate: now.toISOString().slice(0, 10),
            dateLabel: formatDate(now)
          };

          setFeedback(formFeedback, "Publishing tip to GitHub...", "success");
          offloadPayloadImages(newTip, function (done, total) {
            setFeedback(formFeedback, "Uploading image " + done + " of " + total + "\u2026", "success");
          }).then(function (leanTip) {
            newTip = leanTip;
            next = [newTip].concat(storedTips);
            return saveSharedBlogItems(BLOG_IGGY_STORAGE_KEY, next, "Publish Iggy Tip: " + caption);
          }).then(function () {
            storedTips = next;
            if (iggyFeed) {
              iggyFeed.insertBefore(createTipCard(newTip), iggyFeed.firstChild);
            }
            syncEmpty();
            syncAdminState();
            tipForm.reset();
            setFeedback(formFeedback, "Tip published for every visitor.", "success");
          }).catch(function (saveError) {
            setFeedback(formFeedback, getPublishErrorMessage(saveError, "Could not publish the tip."), "error");
          });
        });
      });
    }

    function renderArticles(articles) {
      var fragment;

      if (!articlesFeed) {
        return;
      }

      articlesFeed.innerHTML = "";

      if (!articles.length) {
        syncEmpty();
        return;
      }

      fragment = document.createDocumentFragment();
      articles.forEach(function (article) {
        fragment.appendChild(createArticleCard(article));
      });
      articlesFeed.appendChild(fragment);
      syncEmpty();
    }

    function renderTips(tips) {
      var fragment;

      if (!iggyFeed) {
        return;
      }

      iggyFeed.innerHTML = "";

      if (!tips.length) {
        syncEmpty();
        return;
      }

      fragment = document.createDocumentFragment();
      tips.forEach(function (tip) {
        fragment.appendChild(createTipCard(tip));
      });
      iggyFeed.appendChild(fragment);
      syncEmpty();
    }

    function syncEmpty() {
      if (articlesEmpty && articlesFeed) { articlesEmpty.hidden = articlesFeed.children.length > 0; }
      if (iggyEmpty && iggyFeed) { iggyEmpty.hidden = iggyFeed.children.length > 0; }
    }

    function createArticleCard(post) {
      var article = document.createElement("article");
      var meta = document.createElement("div");
      var date = document.createElement("time");
      var titleEl;
      var image;
      var summary;
      var summaryEl;
      var editLink;
      var deleteBtn;
      var readMoreLink;
      var cardFooter = document.createElement("div");
      var articleUrl = post.id ? "article.html?id=" + encodeURIComponent(post.id) : null;
      var editUrl = post.id ? "article-editor.html?edit=" + encodeURIComponent(post.id) : null;

      article.className = "blog-post-card blog-post-card--local";

      meta.className = "blog-post-meta";
      meta.appendChild(createChip("blog-post-type", "Article"));

      if (post.author) {
        meta.appendChild(createChip("blog-post-topic", post.author));
      }

      date.className = "blog-post-date";
      date.textContent = post.dateLabel;
      if (post.isoDate) { date.setAttribute("datetime", post.isoDate); }
      meta.appendChild(date);

      if (post.imageSrc) { image = createBlogPostImage(post); }

      if (articleUrl) {
        titleEl = document.createElement("a");
        titleEl.href = articleUrl;
        titleEl.className = "blog-post-title blog-post-title-link";
      } else {
        titleEl = document.createElement("h3");
        titleEl.className = "blog-post-title";
      }
      titleEl.textContent = post.title;

      summary = getArticleExcerpt(post);
      if (summary) {
        summaryEl = document.createElement("p");
        summaryEl.className = "blog-post-summary";
        summaryEl.textContent = summary;
      }

      if (articleUrl) {
        readMoreLink = document.createElement("a");
        readMoreLink.href = articleUrl;
        readMoreLink.className = "blog-read-more";
        readMoreLink.textContent = "Read full article \u2192";
      }

      if (editUrl) {
        editLink = document.createElement("a");
        editLink.href = editUrl;
        editLink.className = "blog-read-more blog-edit-link";
        editLink.textContent = "Edit article";
        editLink.style.display = getUnlockedState() ? "" : "none";
      }

      deleteBtn = document.createElement("button");
      deleteBtn.type = "button";
      deleteBtn.className = "blog-delete-btn";
      deleteBtn.textContent = "Delete article";
      deleteBtn.setAttribute("aria-label", "Delete article: " + post.title);
      deleteBtn.style.display = getUnlockedState() ? "" : "none";
      deleteBtn.addEventListener("click", function () {
        if (!getUnlockedState()) { return; }
        if (!window.confirm("Delete \"" + post.title + "\"? This cannot be undone.")) { return; }
        storedArticles = storedArticles.filter(function (articleItem) { return articleItem.id !== post.id; });
        saveSharedBlogItems(BLOG_ARTICLES_STORAGE_KEY, storedArticles, "Delete article: " + post.title).then(function () {
          if (article.parentNode) { article.parentNode.removeChild(article); }
          syncEmpty();
        }).catch(function (saveError) {
          loadBlogFeedItems(BLOG_ARTICLES_STORAGE_KEY, fallbackArticles, isValidArticle).then(function (items) {
            storedArticles = items;
            renderArticles(storedArticles);
          });
          setFeedback(formFeedback, getPublishErrorMessage(saveError, "Could not delete the article."), "error");
        });
      });

      cardFooter.className = "blog-card-footer";
      if (readMoreLink) { cardFooter.appendChild(readMoreLink); }
      if (editLink) { cardFooter.appendChild(editLink); }
      cardFooter.appendChild(deleteBtn);

      article.appendChild(meta);
      article.appendChild(titleEl);
      if (image) { article.appendChild(image); }
      if (summaryEl) { article.appendChild(summaryEl); }
      article.appendChild(cardFooter);

      return article;
    }

    function createTipCard(tip) {
      var card = document.createElement("figure");
      var img = document.createElement("img");
      var caption = document.createElement("figcaption");
      var deleteBtn;

      card.className = "iggy-tip-card";
      img.className = "iggy-tip-image";
      if (isSafeUrl(tip.imageSrc, "src")) {
        img.src = tip.imageSrc;
      }
      img.alt = tip.imageAlt || tip.caption;
      img.loading = "lazy";
      img.decoding = "async";
      img.referrerPolicy = "no-referrer";

      caption.className = "iggy-tip-caption";
      caption.textContent = tip.caption;

      deleteBtn = document.createElement("button");
      deleteBtn.type = "button";
      deleteBtn.className = "blog-delete-btn";
      deleteBtn.textContent = "Delete tip";
      deleteBtn.setAttribute("aria-label", "Delete tip: " + tip.caption);
      deleteBtn.style.display = getUnlockedState() ? "" : "none";
      deleteBtn.addEventListener("click", function () {
        if (!getUnlockedState()) { return; }
        if (!window.confirm("Delete tip \"" + tip.caption + "\"? This cannot be undone.")) { return; }
        storedTips = storedTips.filter(function (tipItem) { return tipItem.id !== tip.id; });
        saveSharedBlogItems(BLOG_IGGY_STORAGE_KEY, storedTips, "Delete Iggy Tip: " + tip.caption).then(function () {
          if (card.parentNode) { card.parentNode.removeChild(card); }
          syncEmpty();
        }).catch(function (saveError) {
          loadBlogFeedItems(BLOG_IGGY_STORAGE_KEY, fallbackTips, isValidTip).then(function (items) {
            storedTips = items;
            renderTips(storedTips);
          });
          setFeedback(formFeedback, getPublishErrorMessage(saveError, "Could not delete the tip."), "error");
        });
      });

      card.appendChild(img);
      card.appendChild(caption);
      card.appendChild(deleteBtn);

      return card;
    }

    function syncAdminState() {
      var isUnlocked = getUnlockedState();
      var adminActions = document.querySelectorAll(".blog-delete-btn, .blog-edit-link");

      if (adminPanel && composer) {
        adminPanel.classList.toggle("is-unlocked", isUnlocked);
        composer.hidden = !isUnlocked;
      }

      adminActions.forEach(function (action) {
        action.style.display = isUnlocked ? "" : "none";
      });
    }
  }

  function initArticleEditorPage() {
    var page = document.querySelector("[data-article-editor-page]");
    var gate = document.querySelector("[data-editor-gate]");
    var workspace = document.querySelector("[data-article-editor]");
    var unlockForm = document.querySelector("[data-editor-unlock-form]");
    var unlockInput = document.getElementById("editor-admin-password");
    var gateFeedback = document.querySelector("[data-editor-gate-feedback]");
    var workspaceTitle = document.querySelector(".article-editor-page-title--workspace");
    var workspaceCopy = workspace ? workspace.querySelector(".article-editor-page-copy") : null;
    var titleInput = document.querySelector("[data-editor-title]");
    var authorInput = document.querySelector("[data-editor-author]");
    var categoryInput = document.querySelector("[data-editor-category]");
    var coverInput = document.querySelector("[data-editor-cover]");
    var coverUrlInput = document.querySelector("[data-editor-cover-url]");
    var coverUrlButton = document.querySelector("[data-editor-cover-url-use]");
    var canvas = document.querySelector("[data-editor-canvas]");
    var feedback = document.querySelector("[data-editor-feedback]");
    var publishButton = document.querySelector("[data-editor-publish]");
    var resetButton = document.querySelector("[data-editor-reset]");
    var blockStyleSelect = document.querySelector("[data-editor-block-style]");
    var fontSelect = document.querySelector("[data-editor-font]");
    var fontSizeSelect = document.querySelector("[data-editor-font-size]");
    var textColorInput = document.querySelector("[data-editor-text-color]");
    var toolButtons = document.querySelectorAll("[data-editor-command]");
    var insertButtons = document.querySelectorAll("[data-editor-insert]");
    var inlineImageInput = document.querySelector("[data-editor-inline-image]");
    var paletteButtons = document.querySelectorAll("[data-palette-block]");
    var activeEditable = null;
    var savedRange = null;
    var draftTimer = null;
    var currentCoverImage = null;
    var restoredDraft = false;
    var pendingImageBlock = null;
    var draggedBlock = null;
    var draggedPaletteType = "";
    var blockSequence = 0;
    var editArticleId = new URLSearchParams(window.location.search).get("edit");
    var editingArticle = null;

    if (!page) {
      return;
    }

    enableEditorStylingMode();
    syncEditorState();

    if (unlockForm) {
      unlockForm.addEventListener("submit", function (event) {
        var entered;
        event.preventDefault();
        entered = unlockInput ? unlockInput.value.trim() : "";

        verifyAdminPassword(entered).then(function (res) {
          if (!res.ok) {
            setFeedback(
              gateFeedback,
              res.locked
                ? "Too many attempts. Try again in " + res.waitSec + "s."
                : "Password incorrect. Admin access is still locked.",
              "error"
            );
            return;
          }

          setUnlockedState(true);
          clearFeedback(gateFeedback);
          unlockForm.reset();
          syncEditorState();
          if (titleInput) { titleInput.focus(); }
        });
      });
    }

    if (!canvas) {
      return;
    }

    [titleInput, authorInput].forEach(function (field) {
      if (!field) { return; }
      field.addEventListener("input", scheduleDraftSave);
    });

    if (categoryInput) {
      categoryInput.addEventListener("change", scheduleDraftSave);
    }

    if (coverInput) {
      coverInput.addEventListener("change", function () {
        var file = getImageFile(coverInput.files && coverInput.files[0]);
        if (!file) {
          currentCoverImage = null;
          scheduleDraftSave();
          return;
        }

        preparePostImage(file, normalizeText(titleInput && titleInput.value) || "Article cover image", function (error, imageData) {
          if (error) {
            setFeedback(feedback, error, "error");
            return;
          }

          currentCoverImage = imageData;
          setFeedback(feedback, "Cover image or GIF ready.", "success");
          scheduleDraftSave();
        });
      });
    }

    if (coverUrlButton) {
      coverUrlButton.addEventListener("click", applyCoverGifUrl);
    }

    if (coverUrlInput) {
      coverUrlInput.addEventListener("keydown", function (event) {
        if (event.key !== "Enter") { return; }
        event.preventDefault();
        applyCoverGifUrl();
      });
    }

    toolButtons.forEach(function (button) {
      button.addEventListener("mousedown", function (event) {
        event.preventDefault();
      });

      button.addEventListener("click", function () {
        runEditorCommand(button.getAttribute("data-editor-command"));
      });
    });

    paletteButtons.forEach(function (button) {
      button.addEventListener("dragstart", function (event) {
        draggedPaletteType = button.getAttribute("data-palette-block") || "";
        if (event.dataTransfer) {
          event.dataTransfer.effectAllowed = "copy";
          event.dataTransfer.setData("text/plain", draggedPaletteType);
        }
      });

      button.addEventListener("dragend", clearDragState);
    });

    insertButtons.forEach(function (button) {
      button.addEventListener("click", function () {
        var type = button.getAttribute("data-editor-insert");
        var block = addBlock(type);

        if (type === "image") {
          startImageSelection(block);
        }
      });
    });

    if (inlineImageInput) {
      inlineImageInput.addEventListener("change", function () {
        var file = getImageFile(inlineImageInput.files && inlineImageInput.files[0]);
        if (!file || !pendingImageBlock) { return; }

        preparePostImage(file, normalizeText(titleInput && titleInput.value) || "Article image", function (error, imageData) {
          if (error) {
            setFeedback(feedback, error, "error");
            return;
          }

          setImageBlockData(pendingImageBlock, imageData);
          pendingImageBlock = null;
          scheduleDraftSave();
          setFeedback(feedback, "Inline image or GIF inserted.", "success");
          inlineImageInput.value = "";
        });
      });
    }

    canvas.addEventListener("dragover", function (event) {
      var afterElement;

      if (!draggedBlock && !draggedPaletteType) {
        return;
      }

      event.preventDefault();
      afterElement = getDropTarget(event.clientY);
      highlightDropTarget(afterElement);
    });

    canvas.addEventListener("drop", function (event) {
      var afterElement;
      var insertedBlock;

      if (!draggedBlock && !draggedPaletteType) {
        return;
      }

      event.preventDefault();
      afterElement = getDropTarget(event.clientY);

      if (draggedBlock) {
        if (afterElement) {
          canvas.insertBefore(draggedBlock, afterElement);
        } else {
          canvas.appendChild(draggedBlock);
        }
      } else if (draggedPaletteType) {
        insertedBlock = addBlock(draggedPaletteType, null, afterElement, true);
        if (draggedPaletteType === "image") {
          startImageSelection(insertedBlock);
        }
      }

      clearDragState();
      scheduleDraftSave();
    });

    canvas.addEventListener("dragleave", function (event) {
      if (!canvas.contains(event.relatedTarget)) {
        clearDropHighlights();
      }
    });

    if (blockStyleSelect) {
      blockStyleSelect.addEventListener("change", function () {
        if (!ensureActiveEditable()) { return; }
        restoreSelection();
        focusEditor(activeEditable);
        document.execCommand("formatBlock", false, "<" + blockStyleSelect.value.toLowerCase() + ">");
        rememberSelection();
        scheduleDraftSave();
      });
    }

    if (fontSelect) {
      fontSelect.addEventListener("change", function () {
        if (!ensureActiveEditable()) { return; }
        restoreSelection();
        focusEditor(activeEditable);
        enableEditorStylingMode();
        document.execCommand("fontName", false, fontSelect.value);
        rememberSelection();
        scheduleDraftSave();
      });
    }

    if (fontSizeSelect) {
      fontSizeSelect.addEventListener("change", function () {
        if (!ensureActiveEditable()) { return; }
        restoreSelection();
        focusEditor(activeEditable);
        enableEditorStylingMode();
        document.execCommand("fontSize", false, fontSizeSelect.value);
        rememberSelection();
        scheduleDraftSave();
      });
    }

    if (textColorInput) {
      textColorInput.addEventListener("input", function () {
        if (!ensureActiveEditable()) { return; }
        restoreSelection();
        focusEditor(activeEditable);
        enableEditorStylingMode();
        document.execCommand("foreColor", false, textColorInput.value);
        rememberSelection();
        scheduleDraftSave();
      });
    }

    if (publishButton) {
      publishButton.addEventListener("click", function () {
        var title = normalizeText(titleInput && titleInput.value);
        var author = normalizeText(authorInput && authorInput.value) || "CyberCritters team";
        var sanitizedBody = serializeCanvasHtml();
        var bodyText = extractPlainTextFromHtml(sanitizedBody);
        var hasBodyContent = hasArticleBodyContent(sanitizedBody);
        var now;
        var articleData;

        if (!getUnlockedState()) {
          setFeedback(feedback, "Unlock the article builder before publishing.", "error");
          return;
        }

        if (!title) {
          setFeedback(feedback, "Article title is required.", "error");
          return;
        }

        if (!hasBodyContent) {
          setFeedback(feedback, "Article body is required.", "error");
          return;
        }

        now = new Date();
        articleData = {
          id: editingArticle && editingArticle.id ? editingArticle.id : "article-" + now.getTime(),
          title: title,
          author: author,
          category: readEditorCategory(),
          body: bodyText,
          bodyHtml: sanitizedBody,
          imageSrc: currentCoverImage ? currentCoverImage.src : "",
          imageAlt: currentCoverImage ? currentCoverImage.alt : title,
          isoDate: editingArticle && editingArticle.isoDate ? editingArticle.isoDate : now.toISOString().slice(0, 10),
          dateLabel: editingArticle && editingArticle.dateLabel ? editingArticle.dateLabel : formatDate(now)
        };

        if (editingArticle && editingArticle.editedAt) {
          articleData.editedAt = editingArticle.editedAt;
        }

        if (editingArticle) {
          articleData.editedAt = now.toISOString();
        }

        setFeedback(feedback, editingArticle ? "Saving article changes to GitHub..." : "Publishing article to GitHub...", "success");
        var imageOffload = offloadPayloadImages(articleData, function (done, total) {
          setFeedback(feedback, "Uploading image " + done + " of " + total + "\u2026", "success");
        });
        var articleLoad = loadBlogFeedItems(BLOG_ARTICLES_STORAGE_KEY, fallbackArticles, isValidArticle);
        Promise.all([imageOffload, articleLoad]).then(function (results) {
          var storedArticles = results[1];
          var articleWasFound = false;
          var nextArticles;
          articleData = results[0];

          if (editingArticle) {
            nextArticles = storedArticles.map(function (articleItem) {
              if (articleItem && articleItem.id === editingArticle.id) {
                articleWasFound = true;
                return articleData;
              }
              return articleItem;
            });

            if (!articleWasFound) {
              throw new Error("The original article could not be found. Refresh the blog and try again.");
            }
          } else {
            nextArticles = [articleData].concat(storedArticles);
          }

          return saveSharedBlogItems(
            BLOG_ARTICLES_STORAGE_KEY,
            nextArticles,
            editingArticle ? "Edit article: " + title : "Publish article: " + title
          );
        }).then(function () {
          if (editingArticle) {
            editingArticle = articleData;
            setFeedback(feedback, "Article changes saved for every visitor.", "success");
            updateDraftStatus("Editing the published article.");
            return;
          }

          clearEditorDraft();
          resetEditor(false);
          addDefaultBlocks();
          setFeedback(feedback, "Article published for every visitor.", "success");
          updateDraftStatus("Draft cleared after publishing.");
        }).catch(function (saveError) {
          setFeedback(feedback, getPublishErrorMessage(saveError, editingArticle ? "Could not save the article changes." : "Could not publish the article."), "error");
        });
      });
    }

    if (resetButton) {
      resetButton.addEventListener("click", function () {
        if (editArticleId) {
          if (!window.confirm("Discard local edits and reload the published article?")) {
            return;
          }

          restoreArticleForEditing(editArticleId);
          return;
        }

        if (!window.confirm("Start a fresh article? This clears the current draft from this browser.")) {
          return;
        }

        clearEditorDraft();
        resetEditor(true);
        addDefaultBlocks();
        updateDraftStatus("Draft cleared.");
        if (titleInput) { titleInput.focus(); }
      });
    }

    function syncEditorState() {
      var isUnlocked = getUnlockedState();

      if (gate) { gate.hidden = isUnlocked; }
      if (workspace) { workspace.hidden = !isUnlocked; }

      if (isUnlocked && !restoredDraft) {
        if (editArticleId) {
          restoreArticleForEditing(editArticleId);
        } else {
          restoreDraft();
        }
        restoredDraft = true;
      }
    }

    function restoreArticleForEditing(articleId) {
      resetEditor(false);
      if (publishButton) { publishButton.textContent = "Save changes"; }
      if (resetButton) { resetButton.textContent = "Reload article"; }
      if (workspaceTitle) { workspaceTitle.textContent = "Edit published article"; }
      if (workspaceCopy) { workspaceCopy.textContent = "Update the article here, then save the changes back to the live blog."; }
      updateDraftStatus("Loading published article...");

      loadBlogFeedItems(BLOG_ARTICLES_STORAGE_KEY, fallbackArticles, isValidArticle).then(function (articles) {
        var matchedArticle = null;

        articles.forEach(function (articleItem) {
          if (articleItem && articleItem.id === articleId) {
            matchedArticle = articleItem;
          }
        });

        if (!matchedArticle) {
          editingArticle = null;
          addDefaultBlocks();
          updateDraftStatus("Published article could not be loaded.");
          setFeedback(feedback, "Could not find that article. Return to the blog and choose Edit article again.", "error");
          return;
        }

        editingArticle = matchedArticle;
        if (titleInput) { titleInput.value = matchedArticle.title || ""; }
        if (authorInput) { authorInput.value = matchedArticle.author || ""; }
        applyEditorCategory(matchedArticle.category);
        if (matchedArticle.imageSrc) {
          currentCoverImage = {
            src: matchedArticle.imageSrc,
            alt: matchedArticle.imageAlt || matchedArticle.title || "Article cover image"
          };
        }

        if (matchedArticle.bodyHtml) {
          addBlock("paragraph", { html: matchedArticle.bodyHtml }, null, true);
        } else if (matchedArticle.body) {
          addBlock("paragraph", { html: textToParagraphHtml(matchedArticle.body) }, null, true);
        } else {
          addDefaultBlocks();
        }

        updateDraftStatus("Editing published article.");
        clearFeedback(feedback);
        if (titleInput) { titleInput.focus(); }
      }).catch(function () {
        editingArticle = null;
        addDefaultBlocks();
        updateDraftStatus("Published article could not be loaded.");
        setFeedback(feedback, "Could not load that article. Check your connection and try again.", "error");
      });
    }

    function restoreDraft() {
      var draft = getStoredDraft();

      resetEditor(false);

      if (!draft) {
        addDefaultBlocks();
        updateDraftStatus("Draft not saved yet.");
        return;
      }

      if (titleInput) { titleInput.value = draft.title || ""; }
      if (authorInput) { authorInput.value = draft.author || ""; }
      applyEditorCategory(draft.category);
      if (draft.coverImageSrc) {
        currentCoverImage = {
          src: draft.coverImageSrc,
          alt: draft.coverImageAlt || draft.title || "Article cover image"
        };
      }

      if (Array.isArray(draft.blocks) && draft.blocks.length) {
        draft.blocks.forEach(function (blockData) {
          addBlock(blockData.type, blockData, null, true);
        });
      } else if (typeof draft.bodyHtml === "string" && draft.bodyHtml) {
        addBlock("paragraph", { html: draft.bodyHtml }, null, true);
      } else {
        addDefaultBlocks();
      }

      updateDraftStatus(draft.savedAt ? "Draft restored from " + formatDateTime(draft.savedAt) + "." : "Draft restored.");
    }

    function resetEditor(clearFeedbackMessage) {
      if (titleInput) { titleInput.value = ""; }
      if (authorInput) { authorInput.value = ""; }
      applyEditorCategory("");
      if (coverInput) { coverInput.value = ""; }
      if (coverUrlInput) { coverUrlInput.value = ""; }
      if (canvas) { canvas.innerHTML = ""; }
      currentCoverImage = null;
      activeEditable = null;
      savedRange = null;
      pendingImageBlock = null;
      draggedBlock = null;
      draggedPaletteType = "";
      clearDropHighlights();
      updateCanvasState();

      if (clearFeedbackMessage) {
        clearFeedback(feedback);
      }
    }

    function rememberSelection() {
      var selection = window.getSelection();

      if (!selection || !selection.rangeCount) {
        return;
      }

      if (!canvas.contains(selection.anchorNode)) {
        return;
      }

      savedRange = selection.getRangeAt(0).cloneRange();
    }

    function restoreSelection() {
      var selection = window.getSelection();

      if (!savedRange || !selection) {
        return;
      }

      selection.removeAllRanges();
      selection.addRange(savedRange);
    }

    function runEditorCommand(commandName) {
      var url;

      if (!ensureActiveEditable()) {
        setFeedback(feedback, "Select a text block first, then apply the formatting.", "error");
        return;
      }

      restoreSelection();
      focusEditor(activeEditable);
      enableEditorStylingMode();

      if (commandName === "createLink") {
        url = window.prompt("Enter the link URL", "https://");
        if (!url) { return; }
        if (!isSafeUrl(url, "href")) {
          setFeedback(feedback, "Use a safe link such as https://example.com.", "error");
          return;
        }
        document.execCommand("createLink", false, url);
      } else {
        document.execCommand(commandName, false, null);
      }

      if (commandName === "removeFormat") {
        document.execCommand("unlink", false, null);
      }

      if (activeEditable) {
        activeEditable.innerHTML = sanitizeArticleMarkup(activeEditable.innerHTML);
      }
      rememberSelection();
      scheduleDraftSave();
    }

    function scheduleDraftSave() {
      updateWritingStats();
      if (editArticleId) {
        updateDraftStatus("Editing published article.");
        return;
      }

      window.clearTimeout(draftTimer);
      draftTimer = window.setTimeout(saveDraft, 220);
    }

    /* ----------------------------------------------------------------
       PILLAR CATEGORY

       Every article belongs to one of the four published pillars. The
       selector is the single source of truth; anything without a stored
       category falls back to the first pillar, which is how the ten
       articles published before this field existed used to behave.
       ---------------------------------------------------------------- */
    var ARTICLE_CATEGORIES = [
      "01. BLOG & RESEARCH",
      "02. SECURITY UPDATES",
      "03. PRACTICAL GUIDANCE",
      "04. AWARENESS & OUTREACH"
    ];

    function categorySelect() {
      return document.querySelector("[data-editor-category]");
    }

    function readEditorCategory() {
      var el = categorySelect();
      var value = el ? normalizeText(el.value) : "";
      for (var i = 0; i < ARTICLE_CATEGORIES.length; i += 1) {
        if (ARTICLE_CATEGORIES[i] === value) { return value; }
      }
      return ARTICLE_CATEGORIES[0];
    }

    function applyEditorCategory(value) {
      var el = categorySelect();
      if (!el) { return; }
      var wanted = ARTICLE_CATEGORIES[0];
      for (var i = 0; i < ARTICLE_CATEGORIES.length; i += 1) {
        if (ARTICLE_CATEGORIES[i] === value) { wanted = value; break; }
      }
      el.value = wanted;
    }

    function saveDraft() {
      var draft = {
        title: normalizeText(titleInput && titleInput.value),
        author: normalizeText(authorInput && authorInput.value),
        category: readEditorCategory(),
        bodyHtml: serializeCanvasHtml(),
        blocks: serializeBlocksToDraft(),
        coverImageSrc: currentCoverImage ? currentCoverImage.src : "",
        coverImageAlt: currentCoverImage ? currentCoverImage.alt : "",
        savedAt: new Date().toISOString()
      };
      var hasContent = draft.title || draft.author || draft.coverImageSrc || draft.blocks.length || extractPlainTextFromHtml(draft.bodyHtml);
      var saved;

      if (!hasContent) {
        clearEditorDraft();
        updateDraftStatus("Draft not saved yet.");
        return;
      }

      saved = saveStoredDraft(draft);
      updateDraftStatus(saved ? "Draft saved at " + formatDateTime(draft.savedAt) + "." : "Draft could not be saved in this browser.");
    }

    function clearEditorDraft() {
      saveStoredDraft(null);
    }

    function addDefaultBlocks() {
      if (canvas.querySelector(".editor-block")) {
        return;
      }

      addBlock("heading", null, null, true);
      addBlock("paragraph", null, null, true);
    }

    function addBlock(type, data, referenceNode, skipSave) {
      var block = createBlock(type, data);
      var firstEditable;

      if (!block) {
        return null;
      }

      if (referenceNode) {
        canvas.insertBefore(block, referenceNode);
      } else {
        canvas.appendChild(block);
      }

      wireBlock(block);
      updateCanvasState();
      firstEditable = block.querySelector("[data-block-editable]");

      if (firstEditable && !skipSave) {
        setActiveEditable(firstEditable);
        focusEditor(firstEditable);
      }

      if (!skipSave) {
        scheduleDraftSave();
      }

      return block;
    }

    function createBlock(type, data) {
      var block = document.createElement("section");
      var blockId = "editor-block-" + (++blockSequence);
      var innerHtml = "";
      var safeType = String(type || "").toLowerCase();

      block.className = "editor-block editor-block--" + safeType;
      block.setAttribute("data-block-type", safeType);
      block.setAttribute("data-block-id", blockId);

      if (safeType === "paragraph") {
        innerHtml =
          "<div class=\"editor-block-chrome\">" +
            "<button type=\"button\" class=\"editor-block-handle\" data-block-handle draggable=\"true\" aria-label=\"Drag block\">::</button>" +
            "<span class=\"editor-block-label\">Paragraph</span>" +
            "<button type=\"button\" class=\"editor-block-move\" data-block-move=\"up\" aria-label=\"Move block up\" title=\"Move block up\">↑</button>" +
            "<button type=\"button\" class=\"editor-block-move\" data-block-move=\"down\" aria-label=\"Move block down\" title=\"Move block down\">↓</button>" +
            "<button type=\"button\" class=\"editor-block-delete\" data-block-delete aria-label=\"Delete block\">Delete</button>" +
          "</div>" +
          "<div class=\"editor-block-surface\">" +
            "<div class=\"editor-block-editable\" data-block-editable data-placeholder=\"Write a paragraph\" contenteditable=\"true\">" +
              sanitizeArticleMarkup(data && data.html ? data.html : "<p>Start writing a new paragraph here.</p>") +
            "</div>" +
          "</div>";
      } else if (safeType === "heading") {
        innerHtml =
          "<div class=\"editor-block-chrome\">" +
            "<button type=\"button\" class=\"editor-block-handle\" data-block-handle draggable=\"true\" aria-label=\"Drag block\">::</button>" +
            "<span class=\"editor-block-label\">Section heading</span>" +
            "<button type=\"button\" class=\"editor-block-move\" data-block-move=\"up\" aria-label=\"Move block up\" title=\"Move block up\">↑</button>" +
            "<button type=\"button\" class=\"editor-block-move\" data-block-move=\"down\" aria-label=\"Move block down\" title=\"Move block down\">↓</button>" +
            "<button type=\"button\" class=\"editor-block-delete\" data-block-delete aria-label=\"Delete block\">Delete</button>" +
          "</div>" +
          "<div class=\"editor-block-surface\">" +
            "<div class=\"editor-block-editable\" data-block-editable data-placeholder=\"Add a section heading\" contenteditable=\"true\">" +
              sanitizeArticleMarkup(data && data.html ? data.html : "<h2>Section heading</h2><p>Add supporting details below this heading.</p>") +
            "</div>" +
          "</div>";
      } else if (safeType === "callout") {
        innerHtml =
          "<div class=\"editor-block-chrome\">" +
            "<button type=\"button\" class=\"editor-block-handle\" data-block-handle draggable=\"true\" aria-label=\"Drag block\">::</button>" +
            "<span class=\"editor-block-label\">Callout</span>" +
            "<button type=\"button\" class=\"editor-block-move\" data-block-move=\"up\" aria-label=\"Move block up\" title=\"Move block up\">↑</button>" +
            "<button type=\"button\" class=\"editor-block-move\" data-block-move=\"down\" aria-label=\"Move block down\" title=\"Move block down\">↓</button>" +
            "<button type=\"button\" class=\"editor-block-delete\" data-block-delete aria-label=\"Delete block\">Delete</button>" +
          "</div>" +
          "<div class=\"editor-block-surface\">" +
            "<div class=\"editor-block-editable\" data-block-editable data-placeholder=\"Highlight a key message\" contenteditable=\"true\">" +
              sanitizeArticleMarkup(data && data.html ? data.html : "<blockquote class=\"article-callout\">Highlight an important quote, warning, or takeaway here.</blockquote>") +
            "</div>" +
          "</div>";
      } else if (safeType === "two-column") {
        innerHtml =
          "<div class=\"editor-block-chrome\">" +
            "<button type=\"button\" class=\"editor-block-handle\" data-block-handle draggable=\"true\" aria-label=\"Drag block\">::</button>" +
            "<span class=\"editor-block-label\">Two-column layout</span>" +
            "<button type=\"button\" class=\"editor-block-move\" data-block-move=\"up\" aria-label=\"Move block up\" title=\"Move block up\">↑</button>" +
            "<button type=\"button\" class=\"editor-block-move\" data-block-move=\"down\" aria-label=\"Move block down\" title=\"Move block down\">↓</button>" +
            "<button type=\"button\" class=\"editor-block-delete\" data-block-delete aria-label=\"Delete block\">Delete</button>" +
          "</div>" +
          "<div class=\"editor-block-surface editor-block-surface--columns\">" +
            "<div class=\"editor-column-shell\">" +
              "<p class=\"editor-column-label\">Left column</p>" +
              "<div class=\"editor-block-editable\" data-block-editable data-column=\"left\" data-placeholder=\"Left column content\" contenteditable=\"true\">" +
                sanitizeArticleMarkup(data && data.columns && data.columns.left ? data.columns.left : "<h3>Left column</h3><p>Add content for the first column.</p>") +
              "</div>" +
            "</div>" +
            "<div class=\"editor-column-shell\">" +
              "<p class=\"editor-column-label\">Right column</p>" +
              "<div class=\"editor-block-editable\" data-block-editable data-column=\"right\" data-placeholder=\"Right column content\" contenteditable=\"true\">" +
                sanitizeArticleMarkup(data && data.columns && data.columns.right ? data.columns.right : "<h3>Right column</h3><p>Add content for the second column.</p>") +
              "</div>" +
            "</div>" +
          "</div>";
      } else if (safeType === "divider") {
        innerHtml =
          "<div class=\"editor-block-chrome\">" +
            "<button type=\"button\" class=\"editor-block-handle\" data-block-handle draggable=\"true\" aria-label=\"Drag block\">::</button>" +
            "<span class=\"editor-block-label\">Divider</span>" +
            "<button type=\"button\" class=\"editor-block-move\" data-block-move=\"up\" aria-label=\"Move block up\" title=\"Move block up\">↑</button>" +
            "<button type=\"button\" class=\"editor-block-move\" data-block-move=\"down\" aria-label=\"Move block down\" title=\"Move block down\">↓</button>" +
            "<button type=\"button\" class=\"editor-block-delete\" data-block-delete aria-label=\"Delete block\">Delete</button>" +
          "</div>" +
          "<div class=\"editor-block-surface\">" +
            "<div class=\"editor-divider-preview\"><span></span></div>" +
          "</div>";
      } else if (safeType === "image") {
        block.setAttribute("data-image-src", data && data.src ? data.src : "");
        block.setAttribute("data-image-alt", data && data.alt ? data.alt : "");
        innerHtml =
          "<div class=\"editor-block-chrome\">" +
            "<button type=\"button\" class=\"editor-block-handle\" data-block-handle draggable=\"true\" aria-label=\"Drag block\">::</button>" +
            "<span class=\"editor-block-label\">Image</span>" +
            "<button type=\"button\" class=\"editor-block-move\" data-block-move=\"up\" aria-label=\"Move block up\" title=\"Move block up\">↑</button>" +
            "<button type=\"button\" class=\"editor-block-move\" data-block-move=\"down\" aria-label=\"Move block down\" title=\"Move block down\">↓</button>" +
            "<button type=\"button\" class=\"editor-block-delete\" data-block-delete aria-label=\"Delete block\">Delete</button>" +
          "</div>" +
          "<div class=\"editor-block-surface editor-block-surface--image\">" +
            "<div class=\"editor-image-frame\" data-image-frame></div>" +
            "<div class=\"editor-image-controls\">" +
              "<button type=\"button\" class=\"blog-button blog-button-secondary editor-image-button\" data-block-image-select>Choose image or GIF</button>" +
              "<div class=\"article-editor-url-row editor-image-url-row\">" +
                "<input type=\"url\" class=\"blog-input\" placeholder=\"https://giphy.com/gifs/...\" data-block-image-url />" +
                "<button type=\"button\" class=\"blog-button blog-button-secondary editor-image-button\" data-block-image-url-use>Use link</button>" +
              "</div>" +
            "</div>" +
            "<div class=\"editor-block-editable editor-block-editable--caption\" data-block-editable data-image-caption data-placeholder=\"Optional caption\" contenteditable=\"true\">" +
              sanitizeArticleMarkup(data && data.captionHtml ? data.captionHtml : "") +
            "</div>" +
          "</div>";
      } else {
        return null;
      }

      block.innerHTML = innerHtml;

      if (safeType === "image") {
        renderImageBlock(block);
      }

      return block;
    }

    function wireBlock(block) {
      var deleteButton = block.querySelector("[data-block-delete]");
      var handle = block.querySelector("[data-block-handle]");
      var moveButtons = block.querySelectorAll("[data-block-move]");
      var imageButton = block.querySelector("[data-block-image-select]");
      var imageUrlInput = block.querySelector("[data-block-image-url]");
      var imageUrlButton = block.querySelector("[data-block-image-url-use]");

      if (deleteButton) {
        deleteButton.addEventListener("click", function () {
          if (block.parentNode) {
            block.parentNode.removeChild(block);
          }
          if (activeEditable && !canvas.contains(activeEditable)) {
            activeEditable = null;
          }
          updateCanvasState();
          scheduleDraftSave();
        });
      }

      if (handle) {
        handle.addEventListener("dragstart", function (event) {
          draggedBlock = block;
          block.classList.add("is-dragging");
          if (event.dataTransfer) {
            event.dataTransfer.effectAllowed = "move";
            event.dataTransfer.setData("text/plain", block.getAttribute("data-block-id") || "");
          }
        });

        handle.addEventListener("dragend", clearDragState);
      }

      Array.prototype.slice.call(moveButtons).forEach(function (button) {
        button.addEventListener("click", function () {
          var direction = button.getAttribute("data-block-move");
          var neighbor = direction === "up" ? block.previousElementSibling : block.nextElementSibling;
          if (!neighbor || !neighbor.classList.contains("editor-block")) { return; }
          if (direction === "up") {
            canvas.insertBefore(block, neighbor);
          } else {
            canvas.insertBefore(neighbor, block);
          }
          updateCanvasState();
          scheduleDraftSave();
          button.focus();
        });
      });

      if (imageButton) {
        imageButton.addEventListener("click", function () {
          startImageSelection(block);
        });
      }

      if (imageUrlButton) {
        imageUrlButton.addEventListener("click", function () {
          applyImageBlockGifUrl(block, imageUrlInput);
        });
      }

      if (imageUrlInput) {
        imageUrlInput.addEventListener("keydown", function (event) {
          if (event.key !== "Enter") { return; }
          event.preventDefault();
          applyImageBlockGifUrl(block, imageUrlInput);
        });
      }

      Array.prototype.slice.call(block.querySelectorAll("[data-block-editable]")).forEach(function (editable) {
        bindEditable(editable);
      });
    }

    function bindEditable(editable) {
      editable.addEventListener("focus", function () {
        setActiveEditable(editable);
        rememberSelection();
      });

      editable.addEventListener("click", function () {
        setActiveEditable(editable);
        rememberSelection();
      });

      editable.addEventListener("keyup", function () {
        setActiveEditable(editable);
        rememberSelection();
      });

      editable.addEventListener("mouseup", function () {
        setActiveEditable(editable);
        rememberSelection();
      });

      editable.addEventListener("input", function () {
        setActiveEditable(editable);
        rememberSelection();
        scheduleDraftSave();
      });

      editable.addEventListener("paste", function (event) {
        var clip = event && event.clipboardData;
        if (!clip) {
          return;
        }
        event.preventDefault();
        var rawHtml = clip.getData("text/html");
        var rawText = clip.getData("text/plain");
        var safeHtml = rawHtml
          ? sanitizeArticleMarkup(rawHtml)
          : escapeHtml(rawText || "").replace(/\r\n?/g, "\n").replace(/\n/g, "<br>");
        if (safeHtml) {
          insertHtmlAtCursor(editable, safeHtml);
        }
        editable.innerHTML = sanitizeArticleMarkup(editable.innerHTML);
        setActiveEditable(editable);
        rememberSelection();
        scheduleDraftSave();
      });
    }

    function setActiveEditable(editable) {
      activeEditable = editable;
      Array.prototype.slice.call(canvas.querySelectorAll(".editor-block")).forEach(function (block) {
        block.classList.toggle("is-active", block.contains(editable));
      });
    }

    function ensureActiveEditable() {
      if (activeEditable && canvas.contains(activeEditable)) {
        return true;
      }

      activeEditable = canvas.querySelector("[data-block-editable]");
      if (activeEditable) {
        setActiveEditable(activeEditable);
      }

      return !!activeEditable;
    }

    function startImageSelection(block) {
      pendingImageBlock = block;
      if (inlineImageInput) {
        inlineImageInput.click();
      }
    }

    function applyCoverGifUrl() {
      var imageData = createRemoteGifImageData(
        coverUrlInput && coverUrlInput.value,
        normalizeText(titleInput && titleInput.value) || "Article cover GIF"
      );

      if (!imageData) {
        setFeedback(feedback, "Paste a Giphy GIF link such as https://giphy.com/gifs/...", "error");
        return;
      }

      currentCoverImage = imageData;
      if (coverInput) { coverInput.value = ""; }
      setFeedback(feedback, "Cover GIF link ready.", "success");
      scheduleDraftSave();
    }

    function applyImageBlockGifUrl(block, input) {
      var imageData = createRemoteGifImageData(
        input && input.value,
        normalizeText(titleInput && titleInput.value) || "Article GIF"
      );

      if (!imageData) {
        setFeedback(feedback, "Paste a Giphy GIF link such as https://giphy.com/gifs/...", "error");
        return;
      }

      setImageBlockData(block, imageData);
      if (input) { input.value = ""; }
      scheduleDraftSave();
      setFeedback(feedback, "Inline GIF link inserted.", "success");
    }

    function setImageBlockData(block, imageData) {
      if (!block || block.getAttribute("data-block-type") !== "image") {
        return;
      }

      block.setAttribute("data-image-src", imageData && imageData.src ? imageData.src : "");
      block.setAttribute("data-image-alt", imageData && imageData.alt ? imageData.alt : normalizeText(titleInput && titleInput.value) || "Article image");
      renderImageBlock(block);
    }

    function renderImageBlock(block) {
      var frame = block.querySelector("[data-image-frame]");
      var src = block.getAttribute("data-image-src") || "";
      var alt = block.getAttribute("data-image-alt") || "Article image";

      if (!frame) {
        return;
      }

      frame.textContent = "";

      if (!src || !isSafeUrl(src, "src")) {
        var placeholder = document.createElement("div");
        placeholder.className = "editor-image-placeholder";
        placeholder.textContent = "Choose an image or GIF for this block.";
        frame.appendChild(placeholder);
        return;
      }

      var img = document.createElement("img");
      img.className = "editor-image-preview";
      img.src = src;
      img.alt = alt;
      img.referrerPolicy = "no-referrer";
      frame.appendChild(img);
    }

    function serializeBlocksToDraft() {
      return Array.prototype.slice.call(canvas.querySelectorAll(".editor-block")).map(function (block) {
        var type = block.getAttribute("data-block-type");
        var draft = { type: type };

        if (type === "paragraph" || type === "heading" || type === "callout") {
          draft.html = sanitizeArticleMarkup(getEditableHtml(block));
        } else if (type === "two-column") {
          draft.columns = {
            left: sanitizeArticleMarkup(getEditableHtml(block, "left")),
            right: sanitizeArticleMarkup(getEditableHtml(block, "right"))
          };
        } else if (type === "image") {
          draft.src = block.getAttribute("data-image-src") || "";
          draft.alt = block.getAttribute("data-image-alt") || "";
          draft.captionHtml = sanitizeArticleMarkup(getCaptionHtml(block));
        }

        return draft;
      });
    }

    function serializeCanvasHtml() {
      return sanitizeArticleMarkup(
        Array.prototype.slice.call(canvas.querySelectorAll(".editor-block"))
          .map(function (block) {
            return serializeBlockHtml(block);
          })
          .filter(Boolean)
          .join("")
      );
    }

    function serializeBlockHtml(block) {
      var type = block.getAttribute("data-block-type");
      var leftHtml;
      var rightHtml;
      var src;
      var alt;
      var captionHtml;

      if (type === "paragraph" || type === "heading" || type === "callout") {
        return sanitizeArticleMarkup(getEditableHtml(block));
      }

      if (type === "two-column") {
        leftHtml = sanitizeArticleMarkup(getEditableHtml(block, "left"));
        rightHtml = sanitizeArticleMarkup(getEditableHtml(block, "right"));
        return (
          "<div class=\"article-layout article-layout-two-column\">" +
            "<div class=\"article-layout-column\">" + leftHtml + "</div>" +
            "<div class=\"article-layout-column\">" + rightHtml + "</div>" +
          "</div>"
        );
      }

      if (type === "divider") {
        return "<hr />";
      }

      if (type === "image") {
        src = block.getAttribute("data-image-src") || "";
        alt = block.getAttribute("data-image-alt") || "Article image";
        captionHtml = sanitizeArticleMarkup(getCaptionHtml(block));

        if (!src) {
          return "";
        }

        return (
          "<figure class=\"article-inline-figure\">" +
            "<img class=\"article-inline-image\" src=\"" + escapeHtmlAttribute(src) + "\" alt=\"" + escapeHtmlAttribute(alt) + "\" />" +
            (captionHtml ? "<figcaption>" + captionHtml + "</figcaption>" : "") +
          "</figure>"
        );
      }

      return "";
    }

    function getEditableHtml(block, columnName) {
      var selector = columnName ? "[data-column=\"" + columnName + "\"]" : "[data-block-editable]";
      var editable = block.querySelector(selector);
      return editable ? editable.innerHTML : "";
    }

    function getCaptionHtml(block) {
      var caption = block.querySelector("[data-image-caption]");
      return caption ? caption.innerHTML : "";
    }

    function getDropTarget(pointerY) {
      var blocks = Array.prototype.slice.call(canvas.querySelectorAll(".editor-block")).filter(function (block) {
        return block !== draggedBlock;
      });
      var closest = { offset: Number.NEGATIVE_INFINITY, element: null };

      blocks.forEach(function (block) {
        var rect = block.getBoundingClientRect();
        var offset = pointerY - rect.top - rect.height / 2;

        if (offset < 0 && offset > closest.offset) {
          closest = { offset: offset, element: block };
        }
      });

      return closest.element;
    }

    function highlightDropTarget(block) {
      clearDropHighlights();

      if (block) {
        block.classList.add("is-drop-target");
      } else {
        canvas.classList.add("is-drop-at-end");
      }
    }

    function clearDropHighlights() {
      canvas.classList.remove("is-drop-at-end");
      Array.prototype.slice.call(canvas.querySelectorAll(".editor-block")).forEach(function (block) {
        block.classList.remove("is-drop-target");
      });
    }

    function clearDragState() {
      if (draggedBlock) {
        draggedBlock.classList.remove("is-dragging");
      }
      draggedBlock = null;
      draggedPaletteType = "";
      clearDropHighlights();
    }

    function updateCanvasState() {
      var blocks = Array.prototype.slice.call(canvas.querySelectorAll(".editor-block"));
      canvas.classList.toggle("is-empty", canvas.querySelectorAll(".editor-block").length === 0);
      blocks.forEach(function (block, index) {
        var moveUp = block.querySelector('[data-block-move="up"]');
        var moveDown = block.querySelector('[data-block-move="down"]');
        if (moveUp) { moveUp.disabled = index === 0; }
        if (moveDown) { moveDown.disabled = index === blocks.length - 1; }
      });
      updateWritingStats();
    }

    function updateWritingStats() {
      var bodyHtml = serializeCanvasHtml();
      var bodyText = extractPlainTextFromHtml(bodyHtml);
      var words = bodyText.match(/\S+/g) || [];
      var title = titleInput ? titleInput.value : "";
      var wordCount = document.querySelector("[data-editor-word-count]");
      var readTime = document.querySelector("[data-editor-read-time]");
      var titleCount = document.querySelector("[data-editor-title-count]");

      if (wordCount) { wordCount.textContent = words.length.toLocaleString(); }
      if (readTime) {
        readTime.textContent = words.length ? Math.max(1, Math.ceil(words.length / 220)) + " min" : "—";
      }
      if (titleCount) { titleCount.textContent = title.length + " / 140"; }

      updateWritingCheck("title", !!normalizeText(title));
      updateWritingCheck("body", hasArticleBodyContent(bodyHtml));
      updateWritingCheck("cover", !!(currentCoverImage && currentCoverImage.src), true);
    }

    function updateWritingCheck(name, isReady, isOptional) {
      var row = page.querySelector('[data-editor-check="' + name + '"]');
      var status;
      if (!row) { return; }
      status = row.querySelector("[data-editor-check-status]");
      row.dataset.state = isReady ? "complete" : isOptional ? "optional" : "missing";
      if (status) {
        status.textContent = isReady ? "Ready" : isOptional ? "Optional" : "Needed";
      }
    }
  }

  function initArticlePage() {
    var shell = document.querySelector("[data-article-page]");
    var params;
    var articleId;
    var articles;
    var post;
    var prefetchedIdentity;
    var prefetchedComments;
    var readerTheme;

    if (!shell) { return; }

    params = new URLSearchParams(window.location.search);
    articleId = params.get("id");

    function renderNotFound() {
      shell.innerHTML =
        "<p class=\"article-page-not-found\">Article not found. It may have been deleted or this link is no longer valid.</p>" +
        "<a href=\"blog.html\" class=\"article-back-link\">\u2190 Back to Blog</a>";
    }

    if (!articleId) {
      renderNotFound();
      return;
    }

    // Start identity + comments fetch on the microtask queue (after var commentsStore initializes)
    // in parallel with articles.json to eliminate the sequential network waterfall.
    prefetchedIdentity = Promise.resolve().then(function () {
      return resolveCommentIdentity();
    });
    prefetchedComments = Promise.resolve().then(function () {
      return commentsStore.list(articleId);
    }).catch(function () { return null; });

    loadBlogFeedItems(BLOG_ARTICLES_STORAGE_KEY, fallbackArticles, isValidArticle).then(function (loadedArticles) {
      articles = loadedArticles;
      post = null;
      articles.forEach(function (articleItem) {
        if (articleItem && articleItem.id === articleId) {
          post = articleItem;
        }
      });

      if (!post) {
        renderNotFound();
        return;
      }

      document.title = post.title + " \u2014 CyberCritters";
      shell.innerHTML = "";

      var backLink = document.createElement("a");
      backLink.href = "blog.html";
      backLink.className = "article-back-link";
      backLink.textContent = "\u2190 Back to Blog";
      shell.appendChild(backLink);

      var readerToolbar = document.createElement("div");
      var readerThemeLabel = document.createElement("span");
      var readerThemeButton = document.createElement("button");
      readerToolbar.className = "article-reader-toolbar";
      readerThemeLabel.className = "article-reader-theme-label";
      readerThemeLabel.textContent = "Reader appearance";
      readerThemeButton.type = "button";
      readerThemeButton.className = "article-reader-theme-toggle";

      function applyReaderTheme(theme) {
        readerTheme = theme === "dark" ? "dark" : "light";
        shell.setAttribute("data-reader-theme", readerTheme);
        document.documentElement.setAttribute("data-article-theme", readerTheme);
        readerThemeButton.textContent = readerTheme === "dark" ? "Use light mode" : "Use dark mode";
        readerThemeButton.setAttribute("aria-label", readerTheme === "dark" ? "Switch reader to light mode" : "Switch reader to dark mode");
        readerThemeButton.setAttribute("aria-pressed", String(readerTheme === "dark"));
        if (canUseLocalStorage) {
          try { window.localStorage.setItem("cybercritters_article_theme", readerTheme); } catch (error) {}
        }
      }

      readerTheme = document.documentElement.getAttribute("data-article-theme") || "light";
      readerThemeButton.addEventListener("click", function () {
        applyReaderTheme(readerTheme === "dark" ? "light" : "dark");
      });
      readerToolbar.appendChild(readerThemeLabel);
      readerToolbar.appendChild(readerThemeButton);
      shell.appendChild(readerToolbar);
      applyReaderTheme(readerTheme);

      var card = document.createElement("article");
      card.className = "article-full-card";

      var titleEl = document.createElement("h1");
      titleEl.className = "article-full-title";
      titleEl.textContent = post.title;
      card.appendChild(titleEl);

      if (post.imageSrc && isSafeUrl(post.imageSrc, "src")) {
        var figure = document.createElement("figure");
        var image = document.createElement("img");
        figure.className = "blog-post-media article-full-media";
        image.className = "blog-post-image";
        image.src = post.imageSrc;
        image.alt = post.imageAlt || post.title;
        image.loading = "eager";
        image.decoding = "async";
        image.fetchPriority = "high";
        if (/^https:\/\//i.test(post.imageSrc)) { image.referrerPolicy = "no-referrer"; }
        figure.appendChild(image);
        card.appendChild(figure);
      }

      var byline = document.createElement("div");
      byline.className = "article-full-byline";

      var authorEl = document.createElement("p");
      authorEl.className = "article-full-author";
      authorEl.textContent = post.author || "CyberCritters team";
      byline.appendChild(authorEl);

      var dateEl = document.createElement("time");
      dateEl.className = "article-full-date";
      dateEl.textContent = post.dateLabel;
      if (post.isoDate) { dateEl.setAttribute("datetime", post.isoDate); }
      byline.appendChild(dateEl);
      card.appendChild(byline);

      var bodyEl = document.createElement("div");
      bodyEl.className = "article-full-body";
      renderArticleBody(bodyEl, post);
      card.appendChild(bodyEl);

      shell.appendChild(card);

      renderArticleComments(shell, articleId, prefetchedIdentity, prefetchedComments);
    }).catch(renderNotFound);
  }

  /* ---------------------------------------------------------------------
   * Anonymous article comments
   *
   * Visitors never sign in. On their first visit the browser mints a random
   * critter nickname plus a private author key; the key is what proves a
   * comment belongs to them, so they can delete their own posts. Site admins
   * (unlocked with the blog password) can delete any comment.
   *
   * Storage goes through commentsStore so the browser-only backing can later
   * be swapped for a shared backend without touching the rendering code.
   * ------------------------------------------------------------------- */

  function renderArticleComments(shell, articleId, identityPromise, initialCommentsPromise) {
    (identityPromise || resolveCommentIdentity()).then(function (identity) {
      buildArticleComments(shell, articleId, identity, initialCommentsPromise);
    }).catch(function () {
      // Signing in anonymously failed, so posting would fail too. Say so
      // rather than showing a composer that cannot work.
      var notice = document.createElement("section");
      var title = document.createElement("h2");
      var msg = document.createElement("p");
      notice.className = "article-comments";
      title.className = "article-comments-title";
      title.textContent = "Share your thoughts";
      msg.className = "article-comments-identity";
      msg.textContent = "Comments are unavailable right now. Please try again later.";
      notice.appendChild(title);
      notice.appendChild(msg);
      shell.appendChild(notice);
    });
  }

  function isSafeCommentMediaUrl(raw, allowDataPic) {
    var trimmed;
    var parsed;
    var host;

    if (typeof raw !== "string") { return false; }
    trimmed = raw.trim();
    if (!trimmed || /[\s\u0000-\u001f\u007f<>"]/.test(trimmed)) { return false; }

    if (allowDataPic && /^data:image\/(?:webp|jpeg|png|gif);base64,[A-Za-z0-9+/]+=*$/i.test(trimmed)) {
      return trimmed.length <= COMMENT_DATA_URL_MAX_CHARS;
    }

    if (trimmed.length > 500) { return false; }

    try {
      parsed = new URL(trimmed);
      if (parsed.protocol !== "https:") { return false; }
      if (parsed.username || parsed.password) { return false; }
      host = String(parsed.hostname || "").toLowerCase().replace(/^\[|\]$/g, "");
      if (!COMMENT_TRUSTED_MEDIA_HOSTS.test(host)) { return false; }
      return true;
    } catch (error) {
      return false;
    }
  }

  function parseCommentContent(rawBody) {
    var lines = String(rawBody || "").replace(/\r\n/g, "\n").split("\n");
    var textLines = [];
    var attachments = [];
    var embeddedPicCount = 0;

    lines.forEach(function (line) {
      var trimmed = line.trim();
      var match = trimmed.match(/^\[(gif|img|pic):([^\]]+)\]$/);
      var kind;
      var src;

      if (match && attachments.length < COMMENT_MAX_ATTACHMENTS) {
        kind = match[1];
        src = match[2].trim();
        if (kind === "pic" && embeddedPicCount >= COMMENT_MAX_UPLOAD_PHOTOS) {
          return;
        }
        if (isSafeCommentMediaUrl(src, kind === "pic")) {
          if (kind === "pic") { embeddedPicCount += 1; }
          attachments.push({ kind: kind, src: src });
          return;
        }
      }

      textLines.push(line);
    });

    return {
      text: textLines.join("\n").replace(/\n{3,}/g, "\n\n").trim().slice(0, COMMENT_MAX_LENGTH),
      attachments: attachments
    };
  }

  function composeCommentBody(captionText, attachments) {
    var cleanText = normalizeCommentBody(captionText);
    var urlAttachments = [];
    var picAttachments = [];
    var parts = [];
    var urlTokenChars = 0;
    var maxPrefixChars;

    (attachments || []).forEach(function (att) {
      if (!att || (att.kind !== "gif" && att.kind !== "img" && att.kind !== "pic")) { return; }
      if (!isSafeCommentMediaUrl(att.src, att.kind === "pic")) { return; }
      if (att.kind === "pic") {
        if (picAttachments.length < COMMENT_MAX_UPLOAD_PHOTOS) {
          picAttachments.push(att);
        }
      } else if (urlAttachments.length < COMMENT_MAX_ATTACHMENTS) {
        urlAttachments.push(att);
      }
    });

    // Cap total attachments to COMMENT_MAX_ATTACHMENTS; keep [pic:...] LAST so
    // Firestore Security Rules can validate the caption prefix and photo payload cleanly.
    if (urlAttachments.length + picAttachments.length > COMMENT_MAX_ATTACHMENTS) {
      urlAttachments = urlAttachments.slice(0, Math.max(0, COMMENT_MAX_ATTACHMENTS - picAttachments.length));
    }

    urlAttachments.forEach(function (att) {
      urlTokenChars += ("[" + att.kind + ":" + att.src + "]").length + 1;
    });

    maxPrefixChars = picAttachments.length ? 1550 : COMMENT_MAX_LENGTH;
    if (cleanText && cleanText.length + urlTokenChars > maxPrefixChars) {
      cleanText = cleanText.slice(0, Math.max(0, maxPrefixChars - urlTokenChars)).trim();
    }

    if (cleanText) { parts.push(cleanText); }
    urlAttachments.forEach(function (att) {
      parts.push("[" + att.kind + ":" + att.src + "]");
    });
    picAttachments.forEach(function (att) {
      parts.push("[" + att.kind + ":" + att.src + "]");
    });

    return parts.join("\n");
  }

  function searchFallbackGifs(query) {
    var q = String(query || "").toLowerCase().trim();
    var tokens;

    if (!q || q === "trending") {
      return COMMENT_FALLBACK_GIFS.filter(function (g) {
        return g.tags.indexOf("trending") !== -1;
      }).map(function (g) {
        return { id: g.id, title: g.title, previewUrl: g.url, url: g.url };
      });
    }

    tokens = q.split(/\s+/).filter(Boolean);
    return COMMENT_FALLBACK_GIFS.filter(function (g) {
      var hay = (g.title + " " + g.tags).toLowerCase();
      return tokens.some(function (t) { return hay.indexOf(t) !== -1; });
    }).map(function (g) {
      return { id: g.id, title: g.title, previewUrl: g.url, url: g.url };
    });
  }

  function fetchCommentGifSearch(query) {
    var cleanQuery = String(query || "").trim().slice(0, 80);
    var endpoint = "/api/gif-search?limit=18" + (cleanQuery ? "&q=" + encodeURIComponent(cleanQuery) : "");

    return window.fetch(endpoint, { headers: { Accept: "application/json" } }).then(function (response) {
      if (!response.ok) { throw new Error("GIF search unavailable"); }
      return response.json();
    }).then(function (payload) {
      var rawItems = (payload && Array.isArray(payload.items)) ? payload.items : [];
      var safeItems = rawItems.filter(function (item) {
        return item && isSafeCommentMediaUrl(item.url, false);
      }).map(function (item) {
        return {
          id: String(item.id || item.url),
          title: String(item.title || "GIF").slice(0, 80),
          previewUrl: isSafeCommentMediaUrl(item.previewUrl, false) ? item.previewUrl : item.url,
          url: item.url
        };
      });
      return {
        provider: String((payload && payload.provider) || "builtin"),
        items: safeItems
      };
    }).catch(function () {
      return {
        provider: "builtin",
        items: searchFallbackGifs(cleanQuery)
      };
    });
  }

  function compressCommentImageFile(file) {
    return new Promise(function (resolve, reject) {
      var allowed = ["image/png", "image/jpeg", "image/webp", "image/gif"];
      var reader;
      var objectUrl;
      var img;

      if (!file || allowed.indexOf(file.type) === -1) {
        reject(new Error("Please choose a PNG, JPG, WebP, or GIF image."));
        return;
      }

      if (file.size > COMMENT_MAX_UPLOAD_BYTES) {
        reject(new Error("That image is larger than 8 MB. Please choose a smaller picture."));
        return;
      }

      // Preserve small animated GIFs directly without flattening frames.
      if (file.type === "image/gif") {
        if (file.size <= 54000) {
          reader = new FileReader();
          reader.onload = function () {
            var dataUrl = String(reader.result || "");
            if (isSafeCommentMediaUrl(dataUrl, true)) {
              resolve({ kind: "pic", src: dataUrl, label: file.name || "GIF" });
            } else {
              reject(new Error("That GIF could not be attached. Try the GIF search or paste an https:// GIF link."));
            }
          };
          reader.onerror = function () { reject(new Error("Could not read that GIF file.")); };
          reader.readAsDataURL(file);
          return;
        }
        reject(new Error("Uploaded GIFs must be under 52 KB to stay animated. Use the GIF search button or paste an https:// GIF link instead!"));
        return;
      }

      if (!window.URL || !window.URL.createObjectURL) {
        reject(new Error("This browser cannot process local image uploads."));
        return;
      }

      objectUrl = window.URL.createObjectURL(file);
      img = new Image();

      img.onload = function () {
        var maxDim = 640;
        var w = img.naturalWidth || img.width || 1;
        var h = img.naturalHeight || img.height || 1;
        var scale;
        var canvas = document.createElement("canvas");
        var ctx;
        var qualities = [0.82, 0.7, 0.56, 0.44];
        var mimeTypes = ["image/webp", "image/jpeg"];
        var best = "";
        var dIdx;
        var mIdx;
        var qIdx;
        var candidate;
        var dims = [640, 480, 360];

        try {
          window.URL.revokeObjectURL(objectUrl);
        } catch (e) { /* ignore */ }

        if (w * h > COMMENT_MAX_IMAGE_PIXELS) {
          reject(new Error("That image resolution is too large (over 40 MP). Please choose a smaller picture."));
          return;
        }

        try {
          for (dIdx = 0; dIdx < dims.length && !best; dIdx += 1) {
            maxDim = dims[dIdx];
            scale = Math.min(1, maxDim / Math.max(w, h));
            canvas.width = Math.max(1, Math.round(w * scale));
            canvas.height = Math.max(1, Math.round(h * scale));
            ctx = canvas.getContext("2d");
            if (!ctx) { break; }
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

            for (mIdx = 0; mIdx < mimeTypes.length && !best; mIdx += 1) {
              for (qIdx = 0; qIdx < qualities.length; qIdx += 1) {
                candidate = canvas.toDataURL(mimeTypes[mIdx], qualities[qIdx]);
                if (candidate && candidate.indexOf("data:image/png") === 0 && mimeTypes[mIdx] === "image/webp") {
                  break; // Browser does not encode WebP; fall through to JPEG.
                }
                if (candidate && candidate.length <= 58000 && isSafeCommentMediaUrl(candidate, true)) {
                  best = candidate;
                  break;
                }
              }
            }
          }
        } catch (err) {
          reject(new Error("Could not process that picture."));
          return;
        }

        if (!best) {
          reject(new Error("That picture is still too large after compression. Try a simpler photo or paste an https:// image link."));
          return;
        }

        resolve({ kind: "pic", src: best, label: file.name || "Photo" });
      };

      img.onerror = function () {
        try { window.URL.revokeObjectURL(objectUrl); } catch (e) { /* ignore */ }
        reject(new Error("That file does not appear to be a valid image."));
      };

      img.src = objectUrl;
    });
  }

  function verifyRemoteImageUrl(url) {
    return new Promise(function (resolve, reject) {
      var probe;
      var settled = false;
      var timer;

      if (!isSafeCommentMediaUrl(url, false)) {
        reject(new Error("To protect visitors' privacy, links must use https:// from trusted hosts (GIPHY, KLIPY, Tenor, Wikimedia, Imgur, or Unsplash). You can upload any photo directly from your device!"));
        return;
      }

      probe = new Image();
      probe.referrerPolicy = "no-referrer";

      function finish(ok, errMsg) {
        if (settled) { return; }
        settled = true;
        clearTimeout(timer);
        if (ok) { resolve(url.trim()); } else { reject(new Error(errMsg)); }
      }

      timer = window.setTimeout(function () {
        finish(false, "That image link timed out or blocked hotlinking.");
      }, 7000);

      probe.onload = function () { finish(true); };
      probe.onerror = function () { finish(false, "Could not load an image from that link."); };
      probe.src = url.trim();
    });
  }

  function openCommentMediaLightbox(src, altText, triggerEl) {
    var existing = document.getElementById("article-media-lightbox");
    var backdrop;
    var dialog;
    var closeBtn;
    var img;
    var rect;

    if (existing) { existing.remove(); }

    backdrop = document.createElement("div");
    backdrop.id = "article-media-lightbox";
    backdrop.className = "article-media-lightbox";
    backdrop.setAttribute("role", "dialog");
    backdrop.setAttribute("aria-modal", "true");
    backdrop.setAttribute("aria-label", altText || "Attached media preview");

    dialog = document.createElement("div");
    dialog.className = "article-media-lightbox-inner";

    if (document.documentElement.classList.contains("is-embedded") && triggerEl && triggerEl.getBoundingClientRect) {
      backdrop.classList.add("is-embedded-lightbox");
      rect = triggerEl.getBoundingClientRect();
      dialog.style.marginTop = Math.max(16, Math.round(rect.top + window.scrollY - 80)) + "px";
    }

    closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "article-media-lightbox-close";
    closeBtn.setAttribute("aria-label", "Close preview");
    closeBtn.textContent = "\u00d7";

    img = document.createElement("img");
    img.className = "article-media-lightbox-img";
    img.src = src;
    img.alt = altText || "Comment attachment";
    img.referrerPolicy = "no-referrer";

    dialog.appendChild(closeBtn);
    dialog.appendChild(img);
    backdrop.appendChild(dialog);
    document.body.appendChild(backdrop);

    function closeLightbox() {
      document.removeEventListener("keydown", onKey);
      backdrop.remove();
    }

    function onKey(event) {
      if (event.key === "Escape" || event.key === "Esc") {
        event.preventDefault();
        closeLightbox();
      }
    }

    closeBtn.addEventListener("click", closeLightbox);
    backdrop.addEventListener("click", function (event) {
      if (event.target === backdrop) { closeLightbox(); }
    });
    document.addEventListener("keydown", onKey);
    closeBtn.focus();
  }

  function renderAttachmentPreviewStrip(container, attachments, onRemove) {
    container.innerHTML = "";
    container.hidden = !attachments.length;

    attachments.forEach(function (att, index) {
      var card = document.createElement("div");
      var img = document.createElement("img");
      var tag = document.createElement("span");
      var removeBtn = document.createElement("button");

      card.className = "article-comment-attachment-card";

      img.className = "article-comment-attachment-thumb";
      img.src = att.src;
      img.alt = att.label || (att.kind === "gif" ? "Attached GIF" : "Attached picture");
      img.referrerPolicy = "no-referrer";
      img.decoding = "async";

      tag.className = "article-comment-attachment-tag";
      tag.textContent = att.kind === "gif" ? "GIF" : "PHOTO";

      removeBtn.type = "button";
      removeBtn.className = "article-comment-attachment-remove";
      removeBtn.setAttribute("aria-label", "Remove attachment");
      removeBtn.textContent = "\u00d7";
      removeBtn.addEventListener("click", function () {
        onRemove(index);
      });

      card.appendChild(img);
      card.appendChild(tag);
      card.appendChild(removeBtn);
      container.appendChild(card);
    });
  }

  function buildArticleComments(shell, articleId, identity, initialCommentsPromise) {
    var section = document.createElement("section");
    var heading = document.createElement("h2");
    var identityLine = document.createElement("p");
    var identityName = document.createElement("strong");
    var form = document.createElement("form");
    var textarea = document.createElement("textarea");
    var composer = document.createElement("div");
    var composerFields = document.createElement("div");
    var attachmentsStrip = document.createElement("div");
    var formRow = document.createElement("div");
    var toolbar = document.createElement("div");
    var gifToggleBtn = document.createElement("button");
    var photoToggleBtn = document.createElement("button");
    var submit = document.createElement("button");
    var pickerHost = document.createElement("div");
    var feedback = document.createElement("p");
    var list = document.createElement("ul");
    var pendingAttachments = [];
    var activePicker = null; // "gif" | "photo" | null
    var gifPickerEl = null;
    var photoPickerEl = null;
    var gifSearchInput = null;
    var gifGridEl = null;
    var gifStatusEl = null;
    var gifProviderEl = null;
    var gifChipsWrap = null;
    var gifSearchTimer = null;
    var gifRequestSeq = 0;
    var gifInitialized = false;

    section.className = "article-comments";
    section.setAttribute("aria-labelledby", "article-comments-title");

    heading.className = "article-comments-title";
    heading.id = "article-comments-title";
    heading.textContent = "Share your thoughts";
    section.appendChild(heading);

    identityLine.className = "article-comments-identity";
    identityLine.appendChild(document.createTextNode("You are posting anonymously as "));
    identityName.textContent = identity.name;
    identityLine.appendChild(identityName);
    identityLine.appendChild(document.createTextNode(". Attach a GIF or picture if you like!"));
    section.appendChild(identityLine);

    var moderationNote = document.createElement("p");
    moderationNote.className = "article-comments-identity article-comments-moderation-note";
    moderationNote.textContent = commentsBackendEnabled()
      ? "Hateful, harassing, threatening, and obvious spam comments are filtered. Ordinary comments are welcome."
      : "This local-only comment preview is not shared with other visitors.";
    section.appendChild(moderationNote);

    if (getUnlockedState() && commentsBackendEnabled()) {
      var moderatorLine = document.createElement("p");
      var moderatorId = document.createElement("code");
      moderatorLine.className = "article-comments-identity";
      moderatorId.textContent = identity.key;
      moderatorLine.appendChild(document.createTextNode("Moderator ID for this browser: "));
      moderatorLine.appendChild(moderatorId);
      section.appendChild(moderatorLine);
    }

    form.className = "article-comment-form";
    form.setAttribute("novalidate", "novalidate");

    composer.className = "article-comment-composer";
    composer.appendChild(createCommentAvatar(identity.name));

    composerFields.className = "article-comment-composer-fields";

    textarea.className = "article-comment-input";
    textarea.setAttribute("aria-label", "Your comment");
    textarea.setAttribute("maxlength", String(COMMENT_MAX_LENGTH));
    textarea.placeholder = "Write a comment, search a GIF, or paste/attach a picture\u2026";
    composerFields.appendChild(textarea);

    attachmentsStrip.className = "article-comment-attachments";
    attachmentsStrip.hidden = true;
    composerFields.appendChild(attachmentsStrip);

    function syncAttachmentsUI() {
      renderAttachmentPreviewStrip(attachmentsStrip, pendingAttachments, function (removeIdx) {
        pendingAttachments.splice(removeIdx, 1);
        syncAttachmentsUI();
        window.dispatchEvent(new Event("resize"));
      });
      var atLimit = pendingAttachments.length >= COMMENT_MAX_ATTACHMENTS;
      gifToggleBtn.classList.toggle("is-capped", atLimit);
      photoToggleBtn.classList.toggle("is-capped", atLimit);
    }

    function addAttachment(att) {
      var uploadedPhotoCount = pendingAttachments.filter(function (item) { return item.kind === "pic"; }).length;
      clearFeedback(feedback);
      if (pendingAttachments.length >= COMMENT_MAX_ATTACHMENTS) {
        setFeedback(feedback, "You can attach up to " + COMMENT_MAX_ATTACHMENTS + " GIFs or pictures per comment.", "error");
        return false;
      }
      if (att.kind === "pic" && uploadedPhotoCount >= COMMENT_MAX_UPLOAD_PHOTOS) {
        setFeedback(feedback, "You can upload 1 picture from your device per comment (plus an optional GIF).", "error");
        return false;
      }
      pendingAttachments.push(att);
      syncAttachmentsUI();
      closePickers();
      window.dispatchEvent(new Event("resize"));
      return true;
    }

    function closePickers() {
      activePicker = null;
      if (gifPickerEl) { gifPickerEl.hidden = true; }
      if (photoPickerEl) { photoPickerEl.hidden = true; }
      gifToggleBtn.setAttribute("aria-expanded", "false");
      photoToggleBtn.setAttribute("aria-expanded", "false");
      gifToggleBtn.classList.remove("is-active");
      photoToggleBtn.classList.remove("is-active");
      document.removeEventListener("click", onOutsidePickerClick, true);
      document.removeEventListener("keydown", onPickerKeyDown, true);
      window.dispatchEvent(new Event("resize"));
    }

    function onOutsidePickerClick(event) {
      if (!composerFields.contains(event.target)) {
        closePickers();
      }
    }

    function onPickerKeyDown(event) {
      if (event.key === "Escape" || event.key === "Esc") {
        var returnTo = activePicker === "gif" ? gifToggleBtn : photoToggleBtn;
        event.preventDefault();
        closePickers();
        if (returnTo) { returnTo.focus(); }
      }
    }

    function runGifQuery(queryText) {
      var reqId = ++gifRequestSeq;
      var q = String(queryText || "").trim();

      gifStatusEl.textContent = q ? 'Searching GIFs for "' + q + '"\u2026' : "Loading trending GIFs\u2026";
      gifStatusEl.hidden = false;

      fetchCommentGifSearch(q).then(function (result) {
        var providerLabel =
          result.provider === "klipy" ? "Powered by KLIPY" :
          result.provider === "giphy" ? "Powered by GIPHY" :
          result.provider === "openverse" ? "CyberCritters + Openverse GIFs" :
          "CyberCritters GIFs";

        if (reqId !== gifRequestSeq) { return; }

        gifProviderEl.textContent = providerLabel;
        gifGridEl.innerHTML = "";

        if (!result.items.length) {
          gifStatusEl.textContent = 'No GIFs found for "' + q + '". Try another word or paste a direct .gif link below.';
          gifStatusEl.hidden = false;
          return;
        }

        gifStatusEl.hidden = true;

        result.items.forEach(function (item) {
          var tile = document.createElement("button");
          var img = document.createElement("img");
          var caption = document.createElement("span");

          tile.type = "button";
          tile.className = "article-gif-tile";
          tile.title = item.title;
          tile.setAttribute("aria-label", "Attach GIF: " + item.title);

          img.src = item.previewUrl;
          img.alt = item.title;
          img.loading = "lazy";
          img.decoding = "async";
          img.referrerPolicy = "no-referrer";
          img.addEventListener("error", function () {
            tile.remove();
          });

          caption.className = "article-gif-tile-label";
          caption.textContent = item.title;

          tile.appendChild(img);
          tile.appendChild(caption);

          tile.addEventListener("click", function () {
            addAttachment({ kind: "gif", src: item.url, label: item.title });
          });

          gifGridEl.appendChild(tile);
        });

        window.dispatchEvent(new Event("resize"));
      });
    }

    function ensureGifPicker() {
      var header;
      var headerTitle;
      var closeBtn;
      var searchRow;
      var searchBtn;
      var urlRow;
      var urlInput;
      var urlAddBtn;
      var urlFeedback;

      if (gifPickerEl) { return gifPickerEl; }

      gifPickerEl = document.createElement("div");
      gifPickerEl.className = "article-comment-picker article-gif-picker";
      gifPickerEl.setAttribute("role", "dialog");
      gifPickerEl.setAttribute("aria-label", "GIF search");
      gifPickerEl.hidden = true;

      header = document.createElement("div");
      header.className = "article-picker-header";

      headerTitle = document.createElement("div");
      headerTitle.className = "article-picker-title-wrap";
      var gifHeaderBadge = document.createElement("span");
      gifHeaderBadge.className = "article-picker-badge";
      gifHeaderBadge.textContent = "GIF";
      var gifHeaderLabel = document.createElement("strong");
      gifHeaderLabel.className = "article-picker-title";
      gifHeaderLabel.textContent = "Search GIFs";
      headerTitle.appendChild(gifHeaderBadge);
      headerTitle.appendChild(gifHeaderLabel);

      gifProviderEl = document.createElement("span");
      gifProviderEl.className = "article-picker-provider";
      gifProviderEl.textContent = "CyberCritters GIFs";
      headerTitle.appendChild(gifProviderEl);

      closeBtn = document.createElement("button");
      closeBtn.type = "button";
      closeBtn.className = "article-picker-close";
      closeBtn.setAttribute("aria-label", "Close GIF search");
      closeBtn.textContent = "\u00d7";
      closeBtn.addEventListener("click", closePickers);

      header.appendChild(headerTitle);
      header.appendChild(closeBtn);
      gifPickerEl.appendChild(header);

      searchRow = document.createElement("div");
      searchRow.className = "article-gif-search-row";

      gifSearchInput = document.createElement("input");
      gifSearchInput.type = "search";
      gifSearchInput.className = "article-picker-input";
      gifSearchInput.placeholder = "Search GIFs (party, cat, mind blown, thumbs up)\u2026";
      gifSearchInput.setAttribute("aria-label", "Search GIFs");
      gifSearchInput.autocomplete = "off";

      searchBtn = document.createElement("button");
      searchBtn.type = "button";
      searchBtn.className = "article-picker-go-btn";
      searchBtn.textContent = "Search";

      searchRow.appendChild(gifSearchInput);
      searchRow.appendChild(searchBtn);
      gifPickerEl.appendChild(searchRow);

      gifChipsWrap = document.createElement("div");
      gifChipsWrap.className = "article-gif-chips";
      gifChipsWrap.setAttribute("aria-label", "Quick GIF categories");

      COMMENT_GIF_CHIPS.forEach(function (chip, idx) {
        var chipBtn = document.createElement("button");
        chipBtn.type = "button";
        chipBtn.className = "article-gif-chip" + (idx === 0 ? " is-selected" : "");
        chipBtn.textContent = chip.label;
        chipBtn.addEventListener("click", function () {
          Array.prototype.forEach.call(gifChipsWrap.querySelectorAll(".article-gif-chip"), function (el) {
            el.classList.remove("is-selected");
          });
          chipBtn.classList.add("is-selected");
          gifSearchInput.value = chip.query;
          runGifQuery(chip.query);
        });
        gifChipsWrap.appendChild(chipBtn);
      });
      gifPickerEl.appendChild(gifChipsWrap);

      gifStatusEl = document.createElement("p");
      gifStatusEl.className = "article-picker-status";
      gifStatusEl.textContent = "Loading trending GIFs\u2026";
      gifPickerEl.appendChild(gifStatusEl);

      gifGridEl = document.createElement("div");
      gifGridEl.className = "article-gif-grid";
      gifPickerEl.appendChild(gifGridEl);

      urlRow = document.createElement("div");
      urlRow.className = "article-picker-url-row";

      urlInput = document.createElement("input");
      urlInput.type = "url";
      urlInput.className = "article-picker-input article-picker-input--compact";
      urlInput.placeholder = "Or paste a GIPHY / KLIPY / Wikimedia https:// GIF link\u2026";
      urlInput.setAttribute("aria-label", "Direct GIF URL");

      urlAddBtn = document.createElement("button");
      urlAddBtn.type = "button";
      urlAddBtn.className = "article-picker-go-btn";
      urlAddBtn.textContent = "Add";

      urlFeedback = document.createElement("p");
      urlFeedback.className = "article-picker-error";
      urlFeedback.hidden = true;

      function attachGifFromUrl() {
        var rawUrl = urlInput.value.trim();
        urlFeedback.hidden = true;
        if (!rawUrl) { return; }
        urlAddBtn.disabled = true;
        verifyRemoteImageUrl(rawUrl).then(function (safeUrl) {
          urlInput.value = "";
          addAttachment({ kind: "gif", src: safeUrl, label: "GIF" });
        }).catch(function (err) {
          urlFeedback.textContent = err.message || "Could not load that GIF link.";
          urlFeedback.hidden = false;
        }).then(function () {
          urlAddBtn.disabled = false;
        });
      }

      urlAddBtn.addEventListener("click", attachGifFromUrl);
      urlInput.addEventListener("keydown", function (event) {
        if (event.key === "Enter") {
          event.preventDefault();
          attachGifFromUrl();
        }
      });

      urlRow.appendChild(urlInput);
      urlRow.appendChild(urlAddBtn);
      gifPickerEl.appendChild(urlRow);
      gifPickerEl.appendChild(urlFeedback);

      gifSearchInput.addEventListener("input", function () {
        Array.prototype.forEach.call(gifChipsWrap.querySelectorAll(".article-gif-chip"), function (el) {
          el.classList.remove("is-selected");
        });
        window.clearTimeout(gifSearchTimer);
        gifSearchTimer = window.setTimeout(function () {
          runGifQuery(gifSearchInput.value);
        }, 280);
      });

      gifSearchInput.addEventListener("keydown", function (event) {
        if (event.key === "Enter") {
          event.preventDefault();
          window.clearTimeout(gifSearchTimer);
          runGifQuery(gifSearchInput.value);
        }
      });

      searchBtn.addEventListener("click", function () {
        window.clearTimeout(gifSearchTimer);
        runGifQuery(gifSearchInput.value);
      });

      pickerHost.appendChild(gifPickerEl);
      return gifPickerEl;
    }

    function handlePhotoFileSelection(file, statusTarget) {
      if (!file) { return; }
      if (statusTarget) {
        statusTarget.textContent = "Optimizing picture & stripping EXIF metadata\u2026";
        statusTarget.classList.remove("is-error");
        statusTarget.hidden = false;
      }
      compressCommentImageFile(file).then(function (att) {
        if (statusTarget) { statusTarget.hidden = true; }
        addAttachment(att);
      }).catch(function (err) {
        if (statusTarget) {
          statusTarget.textContent = err.message || "Could not attach that picture.";
          statusTarget.classList.add("is-error");
          statusTarget.hidden = false;
        } else {
          setFeedback(feedback, err.message || "Could not attach that picture.", "error");
        }
      });
    }

    function ensurePhotoPicker() {
      var header;
      var headerTitle;
      var closeBtn;
      var dropzone;
      var fileInput;
      var uploadBtn;
      var dropHint;
      var divider;
      var urlRow;
      var urlInput;
      var urlAddBtn;
      var photoStatus;

      if (photoPickerEl) { return photoPickerEl; }

      photoPickerEl = document.createElement("div");
      photoPickerEl.className = "article-comment-picker article-photo-picker";
      photoPickerEl.setAttribute("role", "dialog");
      photoPickerEl.setAttribute("aria-label", "Attach a picture");
      photoPickerEl.hidden = true;

      header = document.createElement("div");
      header.className = "article-picker-header";

      headerTitle = document.createElement("div");
      headerTitle.className = "article-picker-title-wrap";
      var photoHeaderBadge = document.createElement("span");
      photoHeaderBadge.className = "article-picker-badge article-picker-badge--photo";
      photoHeaderBadge.textContent = "IMG";
      var photoHeaderLabel = document.createElement("strong");
      photoHeaderLabel.className = "article-picker-title";
      photoHeaderLabel.textContent = "Attach a Picture";
      headerTitle.appendChild(photoHeaderBadge);
      headerTitle.appendChild(photoHeaderLabel);

      closeBtn = document.createElement("button");
      closeBtn.type = "button";
      closeBtn.className = "article-picker-close";
      closeBtn.setAttribute("aria-label", "Close picture picker");
      closeBtn.textContent = "\u00d7";
      closeBtn.addEventListener("click", closePickers);

      header.appendChild(headerTitle);
      header.appendChild(closeBtn);
      photoPickerEl.appendChild(header);

      dropzone = document.createElement("div");
      dropzone.className = "article-photo-dropzone";

      fileInput = document.createElement("input");
      fileInput.type = "file";
      fileInput.accept = "image/png,image/jpeg,image/webp,image/gif";
      fileInput.className = "article-photo-file-input";
      fileInput.setAttribute("aria-label", "Choose a picture from your device");

      uploadBtn = document.createElement("button");
      uploadBtn.type = "button";
      uploadBtn.className = "article-picker-go-btn";
      uploadBtn.textContent = "Choose picture from device";
      uploadBtn.addEventListener("click", function () {
        fileInput.value = "";
        fileInput.click();
      });

      dropHint = document.createElement("p");
      dropHint.className = "article-photo-drop-hint";
      dropHint.textContent = "Drop a PNG, JPG, WebP, or paste an image (Ctrl+V). EXIF location data is stripped automatically.";

      photoStatus = document.createElement("p");
      photoStatus.className = "article-picker-status";
      photoStatus.hidden = true;

      fileInput.addEventListener("change", function () {
        if (fileInput.files && fileInput.files[0]) {
          handlePhotoFileSelection(fileInput.files[0], photoStatus);
        }
      });

      dropzone.addEventListener("dragover", function (event) {
        event.preventDefault();
        dropzone.classList.add("is-dragover");
      });

      dropzone.addEventListener("dragleave", function () {
        dropzone.classList.remove("is-dragover");
      });

      dropzone.addEventListener("drop", function (event) {
        var dropped = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0];
        event.preventDefault();
        dropzone.classList.remove("is-dragover");
        if (dropped) {
          handlePhotoFileSelection(dropped, photoStatus);
        }
      });

      dropzone.appendChild(fileInput);
      dropzone.appendChild(uploadBtn);
      dropzone.appendChild(dropHint);
      photoPickerEl.appendChild(dropzone);

      divider = document.createElement("div");
      divider.className = "article-picker-divider";
      divider.textContent = "or paste an image link";
      photoPickerEl.appendChild(divider);

      urlRow = document.createElement("div");
      urlRow.className = "article-picker-url-row";

      urlInput = document.createElement("input");
      urlInput.type = "url";
      urlInput.className = "article-picker-input article-picker-input--compact";
      urlInput.placeholder = "https://upload.wikimedia.org/... or i.imgur.com/...";
      urlInput.setAttribute("aria-label", "Picture HTTPS URL");

      urlAddBtn = document.createElement("button");
      urlAddBtn.type = "button";
      urlAddBtn.className = "article-picker-go-btn";
      urlAddBtn.textContent = "Attach";

      function attachPhotoFromUrl() {
        var rawUrl = urlInput.value.trim();
        photoStatus.hidden = true;
        photoStatus.classList.remove("is-error");
        if (!rawUrl) { return; }
        urlAddBtn.disabled = true;
        photoStatus.textContent = "Checking image link\u2026";
        photoStatus.hidden = false;
        verifyRemoteImageUrl(rawUrl).then(function (safeUrl) {
          photoStatus.hidden = true;
          urlInput.value = "";
          addAttachment({ kind: "img", src: safeUrl, label: "Photo" });
        }).catch(function (err) {
          photoStatus.textContent = err.message || "Could not load that image link.";
          photoStatus.classList.add("is-error");
          photoStatus.hidden = false;
        }).then(function () {
          urlAddBtn.disabled = false;
        });
      }

      urlAddBtn.addEventListener("click", attachPhotoFromUrl);
      urlInput.addEventListener("keydown", function (event) {
        if (event.key === "Enter") {
          event.preventDefault();
          attachPhotoFromUrl();
        }
      });

      urlRow.appendChild(urlInput);
      urlRow.appendChild(urlAddBtn);
      photoPickerEl.appendChild(urlRow);
      photoPickerEl.appendChild(photoStatus);

      pickerHost.appendChild(photoPickerEl);
      return photoPickerEl;
    }

    function openPicker(type) {
      if (activePicker === type) {
        closePickers();
        return;
      }

      if (pendingAttachments.length >= COMMENT_MAX_ATTACHMENTS) {
        setFeedback(feedback, "Remove an attachment first (max " + COMMENT_MAX_ATTACHMENTS + " per comment).", "error");
        return;
      }

      closePickers();
      activePicker = type;

      if (type === "gif") {
        ensureGifPicker().hidden = false;
        gifToggleBtn.setAttribute("aria-expanded", "true");
        gifToggleBtn.classList.add("is-active");
        if (!gifInitialized) {
          gifInitialized = true;
          runGifQuery("");
        }
        gifSearchInput.focus();
      } else {
        ensurePhotoPicker().hidden = false;
        photoToggleBtn.setAttribute("aria-expanded", "true");
        photoToggleBtn.classList.add("is-active");
      }

      document.addEventListener("click", onOutsidePickerClick, true);
      document.addEventListener("keydown", onPickerKeyDown, true);
      window.dispatchEvent(new Event("resize"));
    }

    // Allow pasting screenshots or copied images straight into the comment box.
    textarea.addEventListener("paste", function (event) {
      var items = event.clipboardData && event.clipboardData.items;
      var i;
      var file;

      if (!items) { return; }
      for (i = 0; i < items.length; i += 1) {
        if (items[i].type && items[i].type.indexOf("image/") === 0) {
          file = items[i].getAsFile();
          if (file) {
            event.preventDefault();
            handlePhotoFileSelection(file, null);
            return;
          }
        }
      }
    });

    formRow.className = "article-comment-form-row";

    toolbar.className = "article-comment-toolbar";

    gifToggleBtn.type = "button";
    gifToggleBtn.className = "article-comment-tool-btn";
    gifToggleBtn.setAttribute("aria-expanded", "false");
    gifToggleBtn.setAttribute("aria-label", "Search and attach a GIF");
    gifToggleBtn.innerHTML =
      '<span class="article-tool-gif-badge" aria-hidden="true">GIF</span>' +
      '<span>GIF</span>';
    gifToggleBtn.addEventListener("click", function (event) {
      event.stopPropagation();
      openPicker("gif");
    });

    photoToggleBtn.type = "button";
    photoToggleBtn.className = "article-comment-tool-btn";
    photoToggleBtn.setAttribute("aria-expanded", "false");
    photoToggleBtn.setAttribute("aria-label", "Attach a picture");
    photoToggleBtn.innerHTML =
      '<svg class="article-tool-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<rect x="3" y="4" width="18" height="16" rx="3"></rect>' +
      '<circle cx="9" cy="10" r="1.5"></circle>' +
      '<path d="m21 16-5-5-6 6-2-2-5 5"></path>' +
      "</svg>" +
      '<span>Picture</span>';
    photoToggleBtn.addEventListener("click", function (event) {
      event.stopPropagation();
      openPicker("photo");
    });

    toolbar.appendChild(gifToggleBtn);
    toolbar.appendChild(photoToggleBtn);
    formRow.appendChild(toolbar);

    submit.className = "blog-button";
    submit.type = "submit";
    submit.textContent = "Post";
    formRow.appendChild(submit);
    composerFields.appendChild(formRow);

    pickerHost.className = "article-comment-picker-host";
    composerFields.appendChild(pickerHost);

    composer.appendChild(composerFields);
    form.appendChild(composer);

    feedback.className = "blog-feedback";
    feedback.setAttribute("role", "status");
    feedback.hidden = true;
    form.appendChild(feedback);
    section.appendChild(form);

    list.className = "article-comment-list";
    section.appendChild(list);

    shell.appendChild(section);

    function renderList(comments) {
      list.innerHTML = "";

      comments.forEach(function (comment) {
        list.appendChild(createCommentItem(comment, identity, refresh));
      });
    }

    function refresh() {
      return commentsStore.list(articleId).then(renderList);
    }

    form.addEventListener("submit", function (event) {
      var composedBody = composeCommentBody(textarea.value, pendingAttachments);
      var hasDevicePhoto = pendingAttachments.some(function (att) { return att.kind === "pic"; });

      event.preventDefault();
      clearFeedback(feedback);

      if (!composedBody) {
        setFeedback(feedback, "Write a comment or attach a GIF/picture before posting.", "error");
        textarea.focus();
        return;
      }

      submit.disabled = true;

      commentsStore.add({
        id: createCommentId(),
        articleId: articleId,
        author: identity.name,
        authorKey: identity.key,
        body: composedBody,
        isoDate: new Date().toISOString()
      }).then(function () {
        textarea.value = "";
        pendingAttachments = [];
        syncAttachmentsUI();
        closePickers();
        setFeedback(feedback, "Comment posted.", "success");
        return refresh();
      }).catch(function (error) {
        var msg = getPublishErrorMessage(error, "Your comment could not be saved.");
        if (hasDevicePhoto && composedBody.length > COMMENT_MAX_LENGTH && /rejected/i.test(msg)) {
          msg = "Device photo uploads need the hardened Firestore comment rule published in Firebase Console (see FIREBASE_COMMENTS.md). GIF search and trusted https:// links work right now!";
        }
        setFeedback(feedback, msg, "error");
      }).then(function () {
        submit.disabled = false;
      });
    });

    if (initialCommentsPromise) {
      initialCommentsPromise.then(function (prefetched) {
        if (Array.isArray(prefetched)) {
          renderList(prefetched);
        } else {
          refresh();
        }
      });
    } else {
      refresh();
    }
  }

  function createCommentItem(comment, identity, refresh) {
    var item = document.createElement("li");
    var main = document.createElement("div");
    var bubbleRow = document.createElement("div");
    var bubble = document.createElement("div");
    var author = document.createElement("p");
    var parsed = parseCommentContent(comment.body);
    var bodyEl;
    var mediaList;
    var meta = document.createElement("div");
    var date = document.createElement("time");
    var isOwn = comment.authorKey === identity.key;
    var isAdmin = getUnlockedState();
    var badge;

    item.className = "article-comment";
    item.appendChild(createCommentAvatar(comment.author));

    main.className = "article-comment-main";
    bubbleRow.className = "article-comment-bubble-row";
    bubble.className = "article-comment-bubble";

    author.className = "article-comment-author";
    author.textContent = comment.author;

    if (isOwn) {
      badge = document.createElement("span");
      badge.className = "article-comment-badge";
      badge.textContent = "You";
      author.appendChild(document.createTextNode(" "));
      author.appendChild(badge);
    }

    bubble.appendChild(author);

    // textContent (never innerHTML) keeps visitor-written markup inert.
    if (parsed.text) {
      bodyEl = document.createElement("p");
      bodyEl.className = "article-comment-body";
      bodyEl.textContent = parsed.text;
      bubble.appendChild(bodyEl);
    }

    if (parsed.attachments.length) {
      mediaList = document.createElement("div");
      mediaList.className = "article-comment-media-list";

      parsed.attachments.forEach(function (att) {
        var figure = document.createElement("figure");
        var zoomBtn = document.createElement("button");
        var img = document.createElement("img");
        var label = att.kind === "gif" ? "Attached GIF" : "Attached picture";

        figure.className = "article-comment-media";

        zoomBtn.type = "button";
        zoomBtn.className = "article-comment-media-btn";
        zoomBtn.setAttribute("aria-label", "View " + label.toLowerCase() + " larger");

        img.className = "article-comment-media-img";
        img.src = att.src;
        img.alt = label;
        img.loading = "lazy";
        img.decoding = "async";
        img.referrerPolicy = "no-referrer";
        img.addEventListener("load", function () {
          window.dispatchEvent(new Event("resize"));
        });

        zoomBtn.appendChild(img);
        zoomBtn.addEventListener("click", function () {
          openCommentMediaLightbox(att.src, label, zoomBtn);
        });

        figure.appendChild(zoomBtn);
        mediaList.appendChild(figure);
      });

      bubble.appendChild(mediaList);
    }

    bubbleRow.appendChild(bubble);

    if (isOwn || isAdmin) {
      bubbleRow.appendChild(createCommentMenu(comment, identity, isOwn, refresh, startEditing));
    }

    main.appendChild(bubbleRow);

    meta.className = "article-comment-meta";
    date.className = "article-comment-date";
    date.textContent = formatRelativeTime(comment.isoDate);
    date.setAttribute("datetime", comment.isoDate);
    date.title = formatDateTime(comment.isoDate);
    meta.appendChild(date);

    if (comment.editedAt) {
      var editedMark = document.createElement("span");
      editedMark.className = "article-comment-edited";
      editedMark.textContent = "edited";
      editedMark.title = "Edited " + formatDateTime(comment.editedAt);
      meta.appendChild(editedMark);
    }

    main.appendChild(meta);

    // Swaps the bubble for an inline editor. Cancelling restores the original
    // text and attachments, so a mistyped edit never destroys what was there.
    function startEditing() {
      var editForm = document.createElement("form");
      var editInput = document.createElement("textarea");
      var editAttachmentsStrip = document.createElement("div");
      var editAttachments = parsed.attachments.slice();
      var editRow = document.createElement("div");
      var saveButton = document.createElement("button");
      var cancelButton = document.createElement("button");

      if (item.classList.contains("is-editing")) { return; }
      item.classList.add("is-editing");

      editForm.className = "article-comment-edit-form";
      editForm.setAttribute("novalidate", "novalidate");

      editInput.className = "article-comment-input";
      editInput.setAttribute("aria-label", "Edit your comment");
      editInput.setAttribute("maxlength", String(COMMENT_MAX_LENGTH));
      editInput.value = parsed.text;
      editForm.appendChild(editInput);

      editAttachmentsStrip.className = "article-comment-attachments";
      function syncEditAttachments() {
        renderAttachmentPreviewStrip(editAttachmentsStrip, editAttachments, function (idx) {
          editAttachments.splice(idx, 1);
          syncEditAttachments();
        });
      }
      syncEditAttachments();
      editForm.appendChild(editAttachmentsStrip);

      editRow.className = "article-comment-edit-actions";

      saveButton.type = "submit";
      saveButton.className = "blog-button article-comment-edit-save";
      saveButton.textContent = "Save";

      cancelButton.type = "button";
      cancelButton.className = "article-comment-edit-cancel";
      cancelButton.textContent = "Cancel";

      editRow.appendChild(cancelButton);
      editRow.appendChild(saveButton);
      editForm.appendChild(editRow);

      function stopEditing() {
        item.classList.remove("is-editing");
        editForm.remove();
        bubbleRow.hidden = false;
        meta.hidden = false;
      }

      cancelButton.addEventListener("click", stopEditing);

      editInput.addEventListener("keydown", function (event) {
        if (event.key === "Escape" || event.key === "Esc") {
          event.preventDefault();
          stopEditing();
        }
      });

      editForm.addEventListener("submit", function (event) {
        var nextBody = composeCommentBody(editInput.value, editAttachments);

        event.preventDefault();

        if (!nextBody) {
          editInput.focus();
          return;
        }

        if (nextBody === comment.body) {
          stopEditing();
          return;
        }

        saveButton.disabled = true;

        commentsStore.update(comment.id, identity, nextBody).then(function () {
          stopEditing();
          return refresh();
        }).catch(function (error) {
          saveButton.disabled = false;
          window.alert(getPublishErrorMessage(error, "That edit could not be saved."));
        });
      });

      bubbleRow.hidden = true;
      meta.hidden = true;
      main.insertBefore(editForm, meta);
      editInput.focus();
      editInput.setSelectionRange(editInput.value.length, editInput.value.length);
    }

    item.appendChild(main);

    return item;
  }

  // The delete control lives behind a "..." menu rather than sitting on the
  // comment, so the card reads as a conversation instead of a moderation queue.
  function createCommentMenu(comment, identity, isOwn, refresh, onEdit) {
    var wrapper = document.createElement("div");
    var toggle = document.createElement("button");
    var panel = document.createElement("div");
    var editItem;
    var deleteItem = document.createElement("button");

    wrapper.className = "article-comment-menu";

    toggle.type = "button";
    toggle.className = "article-comment-menu-toggle";
    toggle.setAttribute("aria-haspopup", "true");
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", "Comment options");
    toggle.innerHTML =
      '<svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">' +
      '<circle cx="4" cy="10" r="1.7" /><circle cx="10" cy="10" r="1.7" /><circle cx="16" cy="10" r="1.7" />' +
      "</svg>";

    panel.className = "article-comment-menu-panel";
    panel.hidden = true;

    // Only the author may reword a comment; a moderator can remove it but
    // must not put words in someone else's mouth.
    if (isOwn) {
      editItem = document.createElement("button");
      editItem.type = "button";
      editItem.className = "article-comment-menu-item";
      editItem.textContent = "Edit";
      editItem.addEventListener("click", function () {
        closeMenu();
        onEdit();
      });
      panel.appendChild(editItem);
    }

    deleteItem.type = "button";
    deleteItem.className = "article-comment-menu-item article-comment-menu-item--danger";
    deleteItem.textContent = isOwn ? "Delete" : "Delete as admin";
    panel.appendChild(deleteItem);

    function closeMenu() {
      panel.hidden = true;
      toggle.setAttribute("aria-expanded", "false");
      document.removeEventListener("click", onDocumentClick, true);
      document.removeEventListener("keydown", onKeyDown, true);
    }

    function onDocumentClick(event) {
      if (!wrapper.contains(event.target)) { closeMenu(); }
    }

    function onKeyDown(event) {
      if (event.key === "Escape" || event.key === "Esc") {
        closeMenu();
        toggle.focus();
      }
    }

    function openMenu() {
      // Only one comment menu stays open at a time.
      closeOpenCommentMenus();
      panel.hidden = false;
      toggle.setAttribute("aria-expanded", "true");
      document.addEventListener("click", onDocumentClick, true);
      document.addEventListener("keydown", onKeyDown, true);
      (editItem || deleteItem).focus();
    }

    toggle.addEventListener("click", function (event) {
      event.stopPropagation();
      if (panel.hidden) { openMenu(); } else { closeMenu(); }
    });

    deleteItem.addEventListener("click", function () {
      var confirmMessage = isOwn
        ? "Delete your comment? This cannot be undone."
        : "Delete this visitor's comment? This cannot be undone.";

      if (!window.confirm(confirmMessage)) {
        closeMenu();
        return;
      }

      deleteItem.disabled = true;

      commentsStore.remove(comment.id, identity, getUnlockedState()).then(function () {
        closeMenu();
        return refresh();
      }).catch(function () {
        deleteItem.disabled = false;
        closeMenu();
        window.alert("That comment could not be deleted.");
      });
    });

    wrapper.appendChild(toggle);
    wrapper.appendChild(panel);

    return wrapper;
  }

  function closeOpenCommentMenus() {
    var openToggles = document.querySelectorAll('.article-comment-menu-toggle[aria-expanded="true"]');

    Array.prototype.forEach.call(openToggles, function (openToggle) {
      openToggle.click();
    });
  }

  function createCommentAvatar(name) {
    var avatar = document.createElement("span");

    avatar.className = "article-comment-avatar";
    avatar.setAttribute("aria-hidden", "true");
    avatar.style.setProperty("--avatar-hue", String(hashToHue(name)));
    avatar.textContent = getCommentInitials(name);

    return avatar;
  }

  function getCommentInitials(name) {
    var capitals = String(name || "").replace(/[^A-Za-z]/g, "").match(/[A-Z]/g);

    if (capitals && capitals.length >= 2) {
      return capitals[0] + capitals[1];
    }

    return String(name || "?").slice(0, 2).toUpperCase();
  }

  function hashToHue(value) {
    var text = String(value || "");
    var hash = 0;
    var index;

    for (index = 0; index < text.length; index += 1) {
      hash = (hash * 31 + text.charCodeAt(index)) % 360;
    }

    return hash;
  }

  function formatRelativeTime(isoString) {
    var parsedDate = new Date(isoString);
    var seconds;
    var minutes;
    var hours;
    var days;

    if (Number.isNaN(parsedDate.getTime())) {
      return "a recent moment";
    }

    seconds = Math.max(0, Math.round((Date.now() - parsedDate.getTime()) / 1000));

    if (seconds < 60) { return "Just now"; }

    minutes = Math.floor(seconds / 60);
    if (minutes < 60) { return minutes + "m"; }

    hours = Math.floor(minutes / 60);
    if (hours < 24) { return hours + "h"; }

    days = Math.floor(hours / 24);
    if (days < 7) { return days + "d"; }

    return formatDate(parsedDate);
  }

  /* ---------------------------------------------------------------------
   * Shared comment backend (Firebase Firestore over REST, no SDK)
   *
   * Visitors are signed in with Firebase Anonymous Auth. That is invisible
   * to them -- no prompt, no account -- but it hands every browser a stable
   * uid the security rules can check, so "only the author may delete this"
   * is enforced by the server rather than merely hidden in the UI.
   * ------------------------------------------------------------------- */

  function commentsBackendEnabled() {
    return !!(COMMENTS_REMOTE_CONFIG.projectId && COMMENTS_REMOTE_CONFIG.apiKey);
  }

  function firestoreDocumentsUrl(suffix) {
    return (
      "https://firestore.googleapis.com/v1/projects/" +
      encodeURIComponent(COMMENTS_REMOTE_CONFIG.projectId) +
      "/databases/(default)/documents" +
      (suffix || "")
    );
  }

  function getStoredCommentAuth() {
    var raw;
    var parsed;

    if (!canUseLocalStorage) { return null; }

    try {
      raw = window.localStorage.getItem(COMMENT_AUTH_KEY);
      parsed = raw ? JSON.parse(raw) : null;
    } catch (error) {
      return null;
    }

    if (!parsed || typeof parsed.refreshToken !== "string" || typeof parsed.uid !== "string") {
      return null;
    }

    return parsed;
  }

  function storeCommentAuth(auth) {
    if (!canUseLocalStorage) { return; }

    try {
      window.localStorage.setItem(
        COMMENT_AUTH_KEY,
        JSON.stringify({ refreshToken: auth.refreshToken, uid: auth.uid })
      );
    } catch (error) {}
  }

  // Cached access token for this page view; Firebase ID tokens last an hour.
  var commentAuthSession = null;
  var commentAuthPending = null;

  function getCommentAuth() {
    var stored;

    if (commentAuthSession && commentAuthSession.expiresAt > Date.now() + 60000) {
      return Promise.resolve(commentAuthSession);
    }

    if (commentAuthPending) { return commentAuthPending; }

    stored = getStoredCommentAuth();

    commentAuthPending = (stored ? refreshCommentAuth(stored) : Promise.reject(new Error("no token")))
      .catch(function () {
        // No usable refresh token yet (or it was revoked) - mint a new
        // anonymous identity for this browser.
        return signUpAnonymously();
      })
      .then(function (auth) {
        commentAuthSession = auth;
        commentAuthPending = null;
        storeCommentAuth(auth);
        return auth;
      })
      .catch(function (error) {
        commentAuthPending = null;
        throw error;
      });

    return commentAuthPending;
  }

  function signUpAnonymously() {
    return window.fetch(
      "https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=" +
        encodeURIComponent(COMMENTS_REMOTE_CONFIG.apiKey),
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ returnSecureToken: true })
      }
    ).then(function (response) {
      if (!response.ok) {
        throw new Error("Anonymous sign-in was refused.");
      }
      return response.json();
    }).then(function (data) {
      return {
        idToken: data.idToken,
        refreshToken: data.refreshToken,
        uid: data.localId,
        expiresAt: Date.now() + Number(data.expiresIn || 3600) * 1000
      };
    });
  }

  function refreshCommentAuth(stored) {
    return window.fetch(
      "https://securetoken.googleapis.com/v1/token?key=" +
        encodeURIComponent(COMMENTS_REMOTE_CONFIG.apiKey),
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body:
          "grant_type=refresh_token&refresh_token=" +
          encodeURIComponent(stored.refreshToken)
      }
    ).then(function (response) {
      if (!response.ok) {
        throw new Error("Could not refresh the anonymous session.");
      }
      return response.json();
    }).then(function (data) {
      return {
        idToken: data.id_token,
        refreshToken: data.refresh_token,
        uid: data.user_id || stored.uid,
        expiresAt: Date.now() + Number(data.expires_in || 3600) * 1000
      };
    });
  }

  function firestoreRequest(suffix, options) {
    var settings = options || {};
    var needsAuth = settings.publicRead !== true;
    var authStep = needsAuth ? getCommentAuth() : Promise.resolve(null);

    return authStep.then(function (auth) {
      var headers = { "Content-Type": "application/json" };

      if (auth && auth.idToken) {
        headers.Authorization = "Bearer " + auth.idToken;
      }

      return window.fetch(
        firestoreDocumentsUrl(suffix) +
          (suffix.indexOf("?") === -1 ? "?" : "&") +
          "key=" + encodeURIComponent(COMMENTS_REMOTE_CONFIG.apiKey),
        {
          method: settings.method || "GET",
          headers: headers,
          body: settings.body ? JSON.stringify(settings.body) : undefined
        }
      );
    }).then(function (response) {
      if (response.status === 403) {
        throw new Error("The comment database rejected that action.");
      }

      if (!response.ok) {
        throw new Error("The comment database is not reachable right now.");
      }

      return response.status === 200 ? response.json() : null;
    });
  }

  function fromFirestoreDocument(document) {
    var fields = (document && document.fields) || {};
    var parsed = {};

    Object.keys(fields).forEach(function (key) {
      parsed[key] = typeof fields[key].stringValue === "string" ? fields[key].stringValue : "";
    });

    parsed.id = String((document && document.name) || "").split("/").pop();

    return parsed;
  }

  function fetchRemoteComments(articleId) {
    return firestoreRequest(":runQuery", {
      method: "POST",
      publicRead: true,
      body: {
        structuredQuery: {
          from: [{ collectionId: COMMENTS_COLLECTION }],
          where: {
            fieldFilter: {
              field: { fieldPath: "articleId" },
              op: "EQUAL",
              value: { stringValue: articleId }
            }
          },
          limit: 500
        }
      }
    }).then(function (rows) {
      var comments = [];

      (rows || []).forEach(function (row) {
        if (row && row.document) {
          comments.push(fromFirestoreDocument(row.document));
        }
      });

      return comments.filter(isValidComment);
    });
  }

  function createRemoteComment(comment) {
    return commentApiRequest("create", {
      id: comment.id,
      articleId: comment.articleId,
      author: comment.author,
      body: comment.body,
      isoDate: comment.isoDate
    });
  }

  function updateRemoteComment(commentId, body) {
    return commentApiRequest("update", { id: commentId, body: body });
  }

  function deleteRemoteComment(commentId) {
    return commentApiRequest("delete", { id: commentId });
  }

  function commentApiRequest(action, data) {
    return getCommentAuth().then(function (auth) {
      return window.fetch("/api/comments", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + auth.idToken
        },
        body: JSON.stringify(Object.assign({ action: action }, data))
      });
    }).then(function (response) {
      return response.json().catch(function () { return {}; }).then(function (result) {
        if (!response.ok) {
          throw new Error(result && result.error ? result.error : "The moderation service could not save this comment.");
        }
        return result;
      });
    });
  }

  var commentsStore = {
    list: function (articleId) {
      var loader = commentsBackendEnabled()
        ? fetchRemoteComments(articleId)
        : Promise.resolve(readStoredComments().filter(function (comment) {
            return comment.articleId === articleId;
          }));

      return loader.then(function (comments) {
        // Newest first. Sorting here keeps Firestore from needing a
        // composite index for the articleId filter.
        return comments.slice().sort(function (a, b) {
          return new Date(b.isoDate).getTime() - new Date(a.isoDate).getTime();
        });
      });
    },

    add: function (comment) {
      var comments;

      if (commentsBackendEnabled()) {
        return createRemoteComment(comment).then(function () {
          return comment;
        });
      }

      comments = readStoredComments();
      comments.push(comment);

      if (!writeStoredComments(comments)) {
        return Promise.reject(new Error("This browser is not allowing comments to be stored."));
      }

      return Promise.resolve(comment);
    },

    update: function (commentId, identity, body) {
      var editedAt = new Date().toISOString();
      var comments;
      var target = null;
      var saved = false;

      if (commentsBackendEnabled()) {
        return updateRemoteComment(commentId, body, editedAt);
      }

      comments = readStoredComments();

      comments.forEach(function (comment) {
        if (comment.id === commentId) { target = comment; }
      });

      if (!target) {
        return Promise.reject(new Error("That comment no longer exists."));
      }

      // Editing is author-only; admins may remove a comment but never reword it.
      if (target.authorKey !== identity.key) {
        return Promise.reject(new Error("You can only edit your own comments."));
      }

      target.body = body;
      target.editedAt = editedAt;
      saved = writeStoredComments(comments);

      if (!saved) {
        return Promise.reject(new Error("This browser is not allowing comments to be stored."));
      }

      return Promise.resolve(target);
    },

    remove: function (commentId, identity, isAdmin) {
      var comments;
      var target = null;
      var remaining;

      // With the shared backend the security rules are the real gate: they
      // only allow a delete from the comment's author or a listed moderator.
      if (commentsBackendEnabled()) {
        return deleteRemoteComment(commentId);
      }

      comments = readStoredComments();

      comments.forEach(function (comment) {
        if (comment.id === commentId) { target = comment; }
      });

      if (!target) {
        return Promise.reject(new Error("That comment no longer exists."));
      }

      if (!isAdmin && target.authorKey !== identity.key) {
        return Promise.reject(new Error("You can only delete your own comments."));
      }

      remaining = comments.filter(function (comment) {
        return comment.id !== commentId;
      });

      if (!writeStoredComments(remaining)) {
        return Promise.reject(new Error("This browser is not allowing comments to be stored."));
      }

      return Promise.resolve(true);
    }
  };

  function readStoredComments() {
    return getStoredItems(COMMENTS_STORAGE_KEY, fallbackComments, isValidComment);
  }

  function writeStoredComments(comments) {
    return saveStoredItems(COMMENTS_STORAGE_KEY, comments, fallbackComments);
  }

  function isValidComment(comment) {
    return (
      !!comment &&
      typeof comment.id === "string" &&
      typeof comment.articleId === "string" &&
      typeof comment.author === "string" &&
      typeof comment.authorKey === "string" &&
      typeof comment.body === "string" &&
      typeof comment.isoDate === "string" &&
      (typeof comment.editedAt === "undefined" || typeof comment.editedAt === "string")
    );
  }

  function normalizeCommentBody(value) {
    // Collapse runaway blank lines but keep the visitor's own paragraphing.
    return String(value || "")
      .replace(/\r\n/g, "\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim()
      .slice(0, COMMENT_MAX_LENGTH);
  }

  function resolveCommentIdentity() {
    var identity = getCommentIdentity();

    if (!commentsBackendEnabled()) {
      return Promise.resolve(identity);
    }

    return getCommentAuth().then(function (auth) {
      if (identity.key !== auth.uid) {
        identity.key = auth.uid;
        writeCommentIdentity(identity);
      }

      return identity;
    });
  }

  function getCommentIdentity() {
    var stored = readCommentIdentity();
    var identity;

    if (stored) { return stored; }

    identity = { name: buildAnonymousName(), key: createCommentId() };
    writeCommentIdentity(identity);
    return identity;
  }

  function readCommentIdentity() {
    var raw;
    var parsed;

    if (!canUseLocalStorage) {
      return fallbackIdentity;
    }

    try {
      raw = window.localStorage.getItem(COMMENT_IDENTITY_KEY);
      parsed = raw ? JSON.parse(raw) : null;
    } catch (error) {
      return null;
    }

    if (!parsed || typeof parsed.name !== "string" || typeof parsed.key !== "string") {
      return null;
    }

    return parsed;
  }

  function writeCommentIdentity(identity) {
    if (!canUseLocalStorage) {
      fallbackIdentity = identity;
      return;
    }

    try {
      window.localStorage.setItem(COMMENT_IDENTITY_KEY, JSON.stringify(identity));
    } catch (error) {
      fallbackIdentity = identity;
    }
  }

  function buildAnonymousName() {
    var adjective = COMMENT_NAME_ADJECTIVES[Math.floor(Math.random() * COMMENT_NAME_ADJECTIVES.length)];
    var critter = COMMENT_NAME_CRITTERS[Math.floor(Math.random() * COMMENT_NAME_CRITTERS.length)];
    var suffix = String(Math.floor(Math.random() * 9000) + 1000);

    return adjective + critter + suffix;
  }

  function createCommentId() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      return window.crypto.randomUUID();
    }

    return "c" + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  }

  function supportsStorage(storageName) {
    var storage;
    var probe = "__cybercritters_probe__";

    try {
      storage = window[storageName];
      storage.setItem(probe, probe);
      storage.removeItem(probe);
      return true;
    } catch (error) {
      return false;
    }
  }

  function getStoredItems(key, fallback, validator) {
    var raw;
    var parsed;

    if (!canUseLocalStorage) {
      return fallback.slice();
    }

    try {
      raw = window.localStorage.getItem(key);
      parsed = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(parsed)) {
        return [];
      }
      return parsed.filter(validator);
    } catch (error) {
      return [];
    }
  }

  function saveStoredItems(key, items, fallback) {
    if (!canUseLocalStorage) {
      fallback.length = 0;
      items.forEach(function (item) {
        fallback.push(item);
      });
      return true;
    }

    try {
      window.localStorage.setItem(key, JSON.stringify(items));
      return true;
    } catch (error) {
      return false;
    }
  }

  function loadBlogFeedItems(key, fallback, validator) {
    var localItems = getStoredItems(key, fallback, validator);

    return fetchSharedBlogItems(key, validator).then(function (remoteItems) {
      // Warm the local cache so the next visit can paint instantly.
      saveStoredItems(key, remoteItems, fallback);
      return remoteItems;
    }).catch(function () {
      return localItems;
    });
  }

  function fetchSharedBlogItems(key, validator) {
    var path = getSharedBlogPath(key);

    if (!path || typeof window.fetch !== "function") {
      return Promise.reject(new Error("Shared blog storage is unavailable."));
    }

    // Revalidate against the server (conditional request) instead of forcing a
    // full re-download every time. When the file is unchanged the browser gets
    // a fast 304 and reuses the cached body; when an admin publishes, the ETag
    // changes and fresh content is fetched — so content is never stale.
    return window.fetch(path, { cache: "no-cache" }).then(function (response) {
      if (!response.ok) {
        throw new Error("Shared blog file could not be loaded.");
      }
      return response.json();
    }).then(function (items) {
      if (!Array.isArray(items)) {
        return [];
      }
      return items.filter(validator);
    });
  }

  /* ---------------------------------------------------------------------
   * Image offloading
   *
   * Images used to be embedded in data/articles.json as base64 data URIs.
   * That file reached 38 MB, and publishing it meant PUTting a ~51 MB body
   * to the GitHub Contents API, which GitHub refuses -- so publishing broke
   * entirely.
   *
   * Now each image is uploaded once as its own file under images/articles/,
   * named by a hash of its content, and the JSON keeps only the path. The
   * JSON stays small no matter how many articles are published, and an image
   * reused across articles is stored once.
   * ------------------------------------------------------------------- */

  var ARTICLE_IMAGE_DIR = "images/articles/";
  var DATA_URI_PATTERN = /data:(image\/[a-zA-Z0-9.+-]+);base64,([A-Za-z0-9+/=]+)/g;
  var IMAGE_EXTENSIONS = {
    "image/png": "png",
    "image/jpeg": "jpg",
    "image/jpg": "jpg",
    "image/gif": "gif",
    "image/webp": "webp",
    "image/avif": "avif"
  };

  // Replaces every embedded image in `payload` with a repo path, uploading
  // any the repo does not already hold. Resolves to the rewritten payload.
  function offloadPayloadImages(payload, onProgress) {
    var serialized = JSON.stringify(payload);
    var matches = [];
    var seen = {};
    var match;
    var nextIndex = 0;
    var completed = 0;
    var uploadError = null;

    DATA_URI_PATTERN.lastIndex = 0;
    while ((match = DATA_URI_PATTERN.exec(serialized)) !== null) {
      if (!seen[match[0]]) {
        seen[match[0]] = true;
        matches.push({ uri: match[0], mime: match[1], base64: match[2] });
      }
    }

    if (!matches.length) {
      return Promise.resolve(payload);
    }

    function uploadNextImage() {
      if (uploadError || nextIndex >= matches.length) {
        return Promise.resolve();
      }

      var item = matches[nextIndex];
      nextIndex += 1;
      return uploadArticleImage(item.mime, item.base64).then(function (path) {
        serialized = serialized.split(item.uri).join(path);
        completed += 1;
        if (onProgress) {
          onProgress(completed, matches.length);
        }
        return uploadNextImage();
      }).catch(function (error) {
        uploadError = uploadError || error;
      });
    }

    // Keep requests bounded to avoid overwhelming GitHub's API rate limit.
    var workers = [];
    var workerCount = Math.min(3, matches.length);
    var workerIndex;
    for (workerIndex = 0; workerIndex < workerCount; workerIndex += 1) {
      workers.push(uploadNextImage());
    }

    return Promise.all(workers).then(function () {
      if (uploadError) {
        throw uploadError;
      }
      return JSON.parse(serialized);
    });
  }

  function uploadArticleImage(mime, base64) {
    var normalizedMime = String(mime || "").toLowerCase();
    var extension = IMAGE_EXTENSIONS[normalizedMime];
    if (!extension) {
      return Promise.reject(new Error("Unsupported image format. Use PNG, JPG, GIF, WEBP, or AVIF."));
    }
    return sha1Hex(base64).then(function (digest) {
      var path = ARTICLE_IMAGE_DIR + digest.slice(0, 16) + "." + extension;
      var token = getPublishToken();
      var apiUrl =
        "https://api.github.com/repos/" +
        encodeURIComponent(BLOG_REMOTE_CONFIG.owner) +
        "/" +
        encodeURIComponent(BLOG_REMOTE_CONFIG.repo) +
        "/contents/" +
        path;

      if (!token) {
        return Promise.reject(new Error("GitHub token is required to upload images."));
      }

      // Named by content hash, so a file that already exists is byte-identical
      // and there is nothing to re-upload.
      return window.fetch(apiUrl + "?ref=" + encodeURIComponent(BLOG_REMOTE_CONFIG.branch), {
        cache: "no-store",
        headers: createGitHubHeaders(token)
      }).then(function (response) {
        if (response.ok) {
          return path;
        }

        if (response.status !== 404) {
          throw new Error("GitHub could not check for an existing image.");
        }

        return window.fetch(apiUrl, {
          method: "PUT",
          headers: createGitHubHeaders(token),
          body: JSON.stringify({
            message: "Add article image " + path,
            content: base64,
            branch: BLOG_REMOTE_CONFIG.branch
          })
        }).then(function (putResponse) {
          if (putResponse.status === 401 || putResponse.status === 403) {
            clearPublishToken();
            throw new Error("GitHub rejected the publishing token.");
          }

          if (putResponse.status === 422) {
            // Another publish uploaded the same image a moment ago.
            return path;
          }

          if (!putResponse.ok) {
            throw new Error("GitHub could not save an image (" + putResponse.status + ").");
          }

          return path;
        });
      });
    });
  }

  function sha1Hex(value) {
    var bytes = new TextEncoder().encode(String(value));

    return window.crypto.subtle.digest("SHA-1", bytes).then(function (buffer) {
      var out = "";
      var view = new Uint8Array(buffer);
      var index;

      for (index = 0; index < view.length; index += 1) {
        out += view[index].toString(16).padStart(2, "0");
      }

      return out;
    });
  }

  function saveSharedBlogItems(key, items, message) {
    var token = getPublishToken();
    var path = getSharedBlogPath(key);
    var apiUrl;

    if (!token) {
      return Promise.reject(new Error("GitHub token is required to publish shared blog content."));
    }

    if (!path || typeof window.fetch !== "function") {
      return Promise.reject(new Error("Shared blog storage is unavailable."));
    }

    apiUrl =
      "https://api.github.com/repos/" +
      encodeURIComponent(BLOG_REMOTE_CONFIG.owner) +
      "/" +
      encodeURIComponent(BLOG_REMOTE_CONFIG.repo) +
      "/contents/" +
      path;

    return saveSharedBlogItemsAttempt(apiUrl, token, key, items, message, 0);
  }

  function saveSharedBlogItemsAttempt(apiUrl, token, key, items, message, retryCount) {
    return window.fetch(apiUrl + "?ref=" + encodeURIComponent(BLOG_REMOTE_CONFIG.branch), {
      cache: "no-store",
      headers: createGitHubHeaders(token)
    }).then(function (response) {
      if (response.status === 404) {
        return null;
      }

      if (!response.ok) {
        throw new Error("GitHub could not read the current blog file.");
      }

      return response.json();
    }).then(function (currentFile) {
      var body = {
        message: message || "Update CyberCritters blog content",
        content: utf8ToBase64(JSON.stringify(items, null, 2) + "\n"),
        branch: BLOG_REMOTE_CONFIG.branch
      };

      if (currentFile && currentFile.sha) {
        body.sha = currentFile.sha;
      }

      return window.fetch(apiUrl, {
        method: "PUT",
        headers: createGitHubHeaders(token),
        body: JSON.stringify(body)
      });
    }).then(function (response) {
      if (response.status === 401 || response.status === 403) {
        clearPublishToken();
        throw new Error("GitHub rejected the publishing token.");
      }

      if (response.status === 409) {
        if (retryCount < 1) {
          return saveSharedBlogItemsAttempt(apiUrl, token, key, items, message, retryCount + 1);
        }

        throw new Error("The blog file changed on GitHub. Refresh the page and try again.");
      }

      if (!response.ok) {
        throw new Error("GitHub could not save the blog file.");
      }

      saveStoredItems(key, items, key === BLOG_ARTICLES_STORAGE_KEY ? fallbackArticles : fallbackTips);
      return response.json();
    });
  }

  function getSharedBlogPath(key) {
    if (key === BLOG_ARTICLES_STORAGE_KEY) {
      return BLOG_REMOTE_CONFIG.articlesPath;
    }

    if (key === BLOG_IGGY_STORAGE_KEY) {
      return BLOG_REMOTE_CONFIG.tipsPath;
    }

    return "";
  }

  function createGitHubHeaders(token) {
    return {
      "Accept": "application/vnd.github+json",
      "Authorization": "Bearer " + token,
      "Content-Type": "application/json",
      "X-GitHub-Api-Version": "2022-11-28"
    };
  }

  function getPublishToken() {
    var token = "";

    if (canUseSessionStorage) {
      try {
        token = window.sessionStorage.getItem(BLOG_PUBLISH_TOKEN_KEY) || "";
      } catch (error) {
        token = "";
      }
    }

    if (!token) {
      token = window.prompt(
        "Paste a GitHub fine-grained token with Contents: Read and write access for CyberCrittersWebsite. It will only be kept for this browser tab."
      ) || "";
      token = token.trim();

      if (token && canUseSessionStorage) {
        try {
          window.sessionStorage.setItem(BLOG_PUBLISH_TOKEN_KEY, token);
        } catch (error) {}
      }
    }

    return token;
  }

  function clearPublishToken() {
    if (!canUseSessionStorage) {
      return;
    }

    try {
      window.sessionStorage.removeItem(BLOG_PUBLISH_TOKEN_KEY);
    } catch (error) {}
  }

  function getPublishErrorMessage(error, fallbackMessage) {
    var detail = error && error.message ? " " + error.message : "";
    return fallbackMessage + detail;
  }

  function utf8ToBase64(value) {
    var bytes = new TextEncoder().encode(String(value || ""));
    var binary = "";
    var chunkSize = 0x8000;
    var index;

    for (index = 0; index < bytes.length; index += chunkSize) {
      binary += String.fromCharCode.apply(null, bytes.subarray(index, index + chunkSize));
    }

    return window.btoa(binary);
  }

  function getStoredDraft() {
    var raw;
    var parsed;

    if (!canUseLocalStorage) {
      return isValidArticleDraft(fallbackDraft) ? fallbackDraft : null;
    }

    try {
      raw = window.localStorage.getItem(ARTICLE_DRAFT_STORAGE_KEY);
      parsed = raw ? JSON.parse(raw) : null;
      return isValidArticleDraft(parsed) ? parsed : null;
    } catch (error) {
      return null;
    }
  }

  function saveStoredDraft(value) {
    if (!canUseLocalStorage) {
      fallbackDraft = value;
      return true;
    }

    try {
      if (!value) {
        window.localStorage.removeItem(ARTICLE_DRAFT_STORAGE_KEY);
      } else {
        window.localStorage.setItem(ARTICLE_DRAFT_STORAGE_KEY, JSON.stringify(value));
      }
      return true;
    } catch (error) {
      return false;
    }
  }

  function getUnlockedState() {
    if (!canUseSessionStorage) {
      return fallbackUnlocked;
    }

    try {
      return window.sessionStorage.getItem(BLOG_UNLOCK_KEY) === "true";
    } catch (error) {
      return false;
    }
  }

  function setUnlockedState(value) {
    if (!value) {
      clearPublishToken();
    }

    if (!canUseSessionStorage) {
      fallbackUnlocked = value;
      return;
    }

    try {
      if (value) {
        window.sessionStorage.setItem(BLOG_UNLOCK_KEY, "true");
      } else {
        window.sessionStorage.removeItem(BLOG_UNLOCK_KEY);
      }
    } catch (error) {
      fallbackUnlocked = value;
    }
  }

  function isValidArticle(post) {
    return (
      !!post &&
      typeof post.title === "string" &&
      typeof post.dateLabel === "string" &&
      (typeof post.body === "string" || typeof post.bodyHtml === "string")
    );
  }

  function isValidTip(tip) {
    return tip && typeof tip.caption === "string" && typeof tip.imageSrc === "string" && typeof tip.dateLabel === "string";
  }

  function isValidArticleDraft(draft) {
    return (
      !!draft &&
      typeof draft.title === "string" &&
      typeof draft.author === "string" &&
      typeof draft.coverImageSrc === "string" &&
      typeof draft.coverImageAlt === "string" &&
      typeof draft.savedAt === "string" &&
      (
        typeof draft.bodyHtml === "string" ||
        Array.isArray(draft.blocks)
      )
    );
  }

  function normalizeText(value) {
    return String(value || "").replace(/\s+/g, " ").trim();
  }

  function getImageFile(value) {
    if (!value || typeof value !== "object") { return null; }
    if (typeof value.name !== "string" || !value.name) { return null; }
    if (typeof value.size === "number" && value.size <= 0) { return null; }
    return value;
  }

  function preparePostImage(file, label, callback) {
    var reader;

    if (!file) {
      callback(null, null);
      return;
    }

    var fileType = typeof file.type === "string" ? file.type.toLowerCase() : "";
    var fileName = typeof file.name === "string" ? file.name.toLowerCase() : "";
    if (!IMAGE_EXTENSIONS[fileType] || /\.svgz?$/i.test(fileName)) {
      callback("Choose a PNG, JPG, GIF, WEBP, or AVIF image (SVG files are blocked for security).", null);
      return;
    }

    if (typeof FileReader === "undefined") {
      callback("This browser cannot read image files.", null);
      return;
    }

    reader = new FileReader();
    reader.onload = function () {
      var imageSrc = String(reader.result || "");
      var preview = new Image();

      if (isGifFile(file, imageSrc)) {
        callback(null, { src: imageSrc, alt: label });
        return;
      }

      preview.onload = function () {
        var result = resizeImageData(preview, file);
        if (!result) {
          callback("Image could not be processed.", null);
          return;
        }

        callback(null, { src: result, alt: label });
      };

      preview.onerror = function () {
        callback("Image could not be opened.", null);
      };

      preview.src = imageSrc;
    };

    reader.onerror = function () {
      callback("Image could not be read.", null);
    };

    reader.readAsDataURL(file);
  }

  function createRemoteGifImageData(value, label) {
    var src = normalizeGiphyImageUrl(value);

    if (!src || !isSafeUrl(src, "src")) {
      return null;
    }

    return {
      src: src,
      alt: label || "Article GIF"
    };
  }

  function normalizeGiphyImageUrl(value) {
    var raw = String(value || "").trim();
    var parsed;
    var host;
    var path;
    var match;
    var gifId;

    if (!raw) {
      return "";
    }

    if (/^https?:\/\/[^?#]+\.(gif|webp|png|jpe?g)(\?[^#]*)?(#.*)?$/i.test(raw)) {
      try {
        parsed = new URL(raw);
        if ((parsed.protocol === "https:" || parsed.protocol === "http:") && !parsed.username && !parsed.password) {
          return parsed.href;
        }
      } catch (err) {}
      return "";
    }

    try {
      parsed = new URL(raw);
    } catch (error) {
      return "";
    }

    host = parsed.hostname.toLowerCase().replace(/^www\./, "");
    path = parsed.pathname || "";

    if (host === "media.giphy.com" || host === "i.giphy.com") {
      match = path.match(/\/media\/([^/]+)\//i);
      if (match && match[1]) {
        return "https://media.giphy.com/media/" + encodeURIComponent(match[1]) + "/giphy.gif";
      }
    }

    if (host === "giphy.com") {
      match =
        path.match(/\/gifs\/([^/]+)/i) ||
        path.match(/\/stickers\/([^/]+)/i) ||
        path.match(/\/media\/([^/]+)/i) ||
        path.match(/\/embed\/([^/]+)/i);
      if (match && match[1]) {
        gifId = match[1].split("-").pop();
        if (/^[a-z0-9]+$/i.test(gifId)) {
          return "https://media.giphy.com/media/" + encodeURIComponent(gifId) + "/giphy.gif";
        }
      }
    }

    return "";
  }

  function isGifFile(file, dataUrl) {
    var fileType = file && typeof file.type === "string" ? file.type.toLowerCase() : "";
    var fileName = file && typeof file.name === "string" ? file.name.toLowerCase() : "";
    var source = String(dataUrl || "").toLowerCase();

    return fileType === "image/gif" || /\.gif$/.test(fileName) || source.indexOf("data:image/gif") === 0;
  }

  function resizeImageData(image, file) {
    var canvas;
    var context;
    var width = image.naturalWidth || image.width;
    var height = image.naturalHeight || image.height;
    var scale;
    var type = file && file.type === "image/png" ? "image/png" : "image/jpeg";

    if (!width || !height) {
      return "";
    }

    scale = Math.min(1, 1280 / width, 960 / height);
    width = Math.max(1, Math.round(width * scale));
    height = Math.max(1, Math.round(height * scale));
    canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    context = canvas.getContext("2d");

    if (!context) {
      return "";
    }

    if (type === "image/jpeg") {
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, width, height);
    }

    context.drawImage(image, 0, 0, width, height);

    try {
      return type === "image/png" ? canvas.toDataURL(type) : canvas.toDataURL(type, 0.84);
    } catch (error) {
      return "";
    }
  }

  function createBlogPostImage(post) {
    if (!post || !isSafeUrl(post.imageSrc, "src")) {
      return null;
    }
    var media = document.createElement("figure");
    var image = document.createElement("img");

    media.className = "blog-post-media";
    image.className = "blog-post-image";
    image.src = post.imageSrc;
    image.alt = post.imageAlt || post.title;
    image.loading = "lazy";
    image.decoding = "async";
    image.referrerPolicy = "no-referrer";
    media.appendChild(image);

    return media;
  }

  function createChip(className, text) {
    var chip = document.createElement("span");
    chip.className = className;
    chip.textContent = text;
    return chip;
  }

  function formatDate(date) {
    return dateFormatter ? dateFormatter.format(date) : date.toDateString();
  }

  function formatDateTime(isoString) {
    var parsedDate = new Date(isoString);

    if (Number.isNaN(parsedDate.getTime())) {
      return "a recent moment";
    }

    return parsedDate.toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit"
    });
  }

  function getArticleExcerpt(post) {
    var source = typeof post.bodyHtml === "string" && post.bodyHtml ? post.bodyHtml : post.body;
    var text = typeof source === "string" ? extractPlainTextFromHtml(source) : "";

    if (!text) {
      return "";
    }

    if (text.length <= 180) {
      return text;
    }

    return text.slice(0, 177).trim() + "...";
  }

  function extractPlainTextFromHtml(value) {
    var source = String(value || "");

    if (source.indexOf("<") !== -1 && source.indexOf(">") !== -1) {
      try {
        var parsedDoc = new DOMParser().parseFromString(source, "text/html");
        return normalizeText((parsedDoc && parsedDoc.body && parsedDoc.body.textContent) || "");
      } catch (e) {
        return normalizeText(source.replace(/<[^>]*>/g, " "));
      }
    }

    return normalizeText(source);
  }

  function hasArticleBodyContent(value) {
    var source = String(value || "");
    var container;

    if (!source) {
      return false;
    }

    if (extractPlainTextFromHtml(source)) {
      return true;
    }

    if (source.indexOf("<") === -1 || source.indexOf(">") === -1) {
      return false;
    }

    container = document.createElement("div");
    container.innerHTML = sanitizeArticleMarkup(source);

    return !!container.querySelector("img[src], hr");
  }

  function textToParagraphHtml(value) {
    var paragraphs = String(value || "")
      .replace(/\r\n/g, "\n")
      .trim()
      .split(/\n\s*\n/)
      .map(function (paragraph) { return paragraph.replace(/\s*\n+\s*/g, " ").trim(); })
      .filter(Boolean);

    return paragraphs.map(function (paragraph) {
      return "<p>" + escapeHtml(paragraph) + "</p>";
    }).join("");
  }

  function renderArticleBody(target, post) {
    var sanitizedHtml = typeof post.bodyHtml === "string" ? sanitizeArticleMarkup(post.bodyHtml) : "";
    var paragraphs;

    target.innerHTML = "";

    if (sanitizedHtml) {
      target.innerHTML = sanitizedHtml;
      target.querySelectorAll("img").forEach(function (imgEl) {
        if (!imgEl.getAttribute("loading")) { imgEl.setAttribute("loading", "lazy"); }
        if (!imgEl.getAttribute("decoding")) { imgEl.setAttribute("decoding", "async"); }
        if (/^https:\/\//i.test(imgEl.getAttribute("src") || "")) {
          imgEl.setAttribute("referrerpolicy", "no-referrer");
        }
      });
      return;
    }

    paragraphs = String(post.body || "")
      .replace(/\r\n/g, "\n")
      .trim()
      .split(/\n\s*\n/)
      .map(function (paragraph) { return paragraph.replace(/\s*\n+\s*/g, " ").trim(); })
      .filter(Boolean);

    paragraphs.forEach(function (text) {
      var paragraph = document.createElement("p");
      paragraph.textContent = text;
      target.appendChild(paragraph);
    });
  }

  function sanitizeArticleMarkup(markup) {
    var template = document.createElement("template");

    template.innerHTML = String(markup || "");
    sanitizeNodeChildren(template.content);

    return template.innerHTML;
  }

  function sanitizeNodeChildren(parentNode) {
    Array.prototype.slice.call(parentNode.childNodes).forEach(function (childNode) {
      sanitizeNode(childNode);
    });
  }

  function sanitizeNode(node) {
    var blockedTags = {
      SCRIPT: true, STYLE: true, IFRAME: true, OBJECT: true, EMBED: true,
      LINK: true, META: true, SVG: true, MATH: true, FORM: true, INPUT: true,
      BUTTON: true, TEXTAREA: true, SELECT: true, BASE: true, NOSCRIPT: true, TEMPLATE: true
    };
    var allowedTags = {
      A: true,
      B: true,
      BLOCKQUOTE: true,
      BR: true,
      DIV: true,
      EM: true,
      FIGCAPTION: true,
      FIGURE: true,
      FONT: true,
      H2: true,
      H3: true,
      HR: true,
      I: true,
      IMG: true,
      LI: true,
      OL: true,
      P: true,
      SPAN: true,
      STRONG: true,
      U: true,
      UL: true
    };
    var tagName;

    if (!node || !node.parentNode) {
      return;
    }

    if (node.nodeType === 3) {
      node.textContent = String(node.textContent || "").replace(/\u200b/g, "");
      return;
    }

    if (node.nodeType !== 1) {
      node.parentNode.removeChild(node);
      return;
    }

    tagName = node.tagName.toUpperCase();

    if (tagName === "FONT") {
      node = normalizeLegacyFontNode(node);
      tagName = node.tagName.toUpperCase();
    }

    if (blockedTags[tagName]) {
      node.parentNode.removeChild(node);
      return;
    }

    if (!allowedTags[tagName]) {
      sanitizeNodeChildren(node);
      unwrapNode(node);
      return;
    }

    sanitizeElementAttributes(node, tagName);
    sanitizeNodeChildren(node);

    if (tagName === "A") {
      if (!node.getAttribute("href")) {
        unwrapNode(node);
        return;
      }
      node.setAttribute("target", "_blank");
      node.setAttribute("rel", "noopener noreferrer");
    }

    if (tagName === "IMG" && !node.getAttribute("src")) {
      node.parentNode.removeChild(node);
    }
  }

  function sanitizeElementAttributes(node, tagName) {
    var allowedClassNames = {
      "article-callout": true,
      "article-inline-figure": true,
      "article-inline-image": true,
      "article-layout": true,
      "article-layout-column": true,
      "article-layout-two-column": true
    };

    Array.prototype.slice.call(node.attributes).forEach(function (attribute) {
      var attrName = attribute.name.toLowerCase();
      var attrValue = attribute.value;

      if (attrName === "class") {
        var cleanClasses = attrValue
          .split(/\s+/)
          .filter(function (className) { return !!allowedClassNames[className]; })
          .join(" ");

        if (cleanClasses) {
          node.setAttribute("class", cleanClasses);
        } else {
          node.removeAttribute("class");
        }

        return;
      }

      if (attrName === "style") {
        var cleanStyle = sanitizeInlineStyle(attrValue);
        if (cleanStyle) {
          node.setAttribute("style", cleanStyle);
        } else {
          node.removeAttribute("style");
        }
        return;
      }

      if (tagName === "A" && attrName === "href") {
        if (isSafeUrl(attrValue, "href")) {
          node.setAttribute("href", attrValue);
        } else {
          node.removeAttribute("href");
        }
        return;
      }

      if (tagName === "IMG" && attrName === "src") {
        if (isSafeUrl(attrValue, "src")) {
          node.setAttribute("src", attrValue);
        } else {
          node.removeAttribute("src");
        }
        return;
      }

      if (tagName === "IMG" && attrName === "alt") {
        node.setAttribute("alt", attrValue);
        return;
      }

      node.removeAttribute(attribute.name);
    });
  }

  function sanitizeInlineStyle(styleValue) {
    var allowedProperties = {
      "background-color": true,
      "color": true,
      "font-family": true,
      "font-size": true,
      "text-align": true
    };

    return String(styleValue || "")
      .split(";")
      .map(function (part) {
        var pieces = part.split(":");
        var property = normalizeText(pieces.shift()).toLowerCase();
        var value = normalizeText(pieces.join(":"));

        if (!property || !value || !allowedProperties[property]) {
          return "";
        }

        if (!isSafeStyleValue(property, value)) {
          return "";
        }

        return property + ": " + value;
      })
      .filter(Boolean)
      .join("; ");
  }

  function isSafeStyleValue(property, value) {
    var cleanValue = String(value || "").trim();

    if (!cleanValue) {
      return false;
    }

    if (/url\s*\(|expression|javascript:/i.test(cleanValue)) {
      return false;
    }

    if (property === "text-align") {
      return /^(left|center|right|justify)$/i.test(cleanValue);
    }

    if (property === "font-size") {
      return /^(\d+(\.\d+)?(px|rem|em|%)|xx-small|x-small|small|medium|large|x-large|xx-large)$/i.test(cleanValue);
    }

    if (property === "font-family") {
      return /^[a-z0-9 ,"'_-]+$/i.test(cleanValue);
    }

    if (property === "color" || property === "background-color") {
      return /^#[0-9a-f]{3,8}$/i.test(cleanValue) || /^rgba?\([\d\s.,%]+\)$/i.test(cleanValue) || /^[a-z]+$/i.test(cleanValue);
    }

    return false;
  }

  function isSafeUrl(url, type) {
    var value = String(url || "").replace(/[\u0000-\u001f\u007f]/g, "").trim();
    var relativePathPattern = /^[a-z0-9][a-z0-9._/-]*$/i;
    var parsed;

    if (!value || /^\/\//.test(value)) {
      return false;
    }

    if (/^https?:\/\//i.test(value)) {
      try {
        parsed = new URL(value);
        if (parsed.username || parsed.password) {
          return false;
        }
        // Require HTTPS for embedded images to prevent mixed content / MITM injection.
        if (type === "src") {
          return parsed.protocol === "https:";
        }
        return parsed.protocol === "https:" || parsed.protocol === "http:";
      } catch (error) {
        return false;
      }
    }

    if (type === "src") {
      return /^(data:image\/(?:png|jpe?g|gif|webp|avif);base64,|\/(?!\/)|\.\/|\.\.\/)/i.test(value) || relativePathPattern.test(value);
    }

    return /^(mailto:|tel:|#|\/(?!\/)|\.\/|\.\.\/)/i.test(value) || relativePathPattern.test(value);
  }

  function normalizeLegacyFontNode(fontNode) {
    var span = document.createElement("span");
    var face = fontNode.getAttribute("face");
    var color = fontNode.getAttribute("color");
    var size = fontNode.getAttribute("size");
    var sizeMap = {
      "1": "0.75rem",
      "2": "0.875rem",
      "3": "1rem",
      "4": "1.15rem",
      "5": "1.35rem",
      "6": "1.7rem",
      "7": "2rem"
    };

    if (face) {
      span.style.fontFamily = face;
    }

    if (color) {
      span.style.color = color;
    }

    if (size && sizeMap[size]) {
      span.style.fontSize = sizeMap[size];
    }

    while (fontNode.firstChild) {
      span.appendChild(fontNode.firstChild);
    }

    fontNode.parentNode.replaceChild(span, fontNode);
    return span;
  }

  function unwrapNode(node) {
    var parent = node.parentNode;

    if (!parent) {
      return;
    }

    while (node.firstChild) {
      parent.insertBefore(node.firstChild, node);
    }

    parent.removeChild(node);
  }

  function enableEditorStylingMode() {
    try {
      document.execCommand("styleWithCSS", false, true);
    } catch (error) {
      return;
    }
  }

  function focusEditor(editor) {
    if (!editor) {
      return;
    }

    editor.focus();
  }

  function insertEditorSnippet(editor, type) {
    var html = "";

    if (type === "paragraph") {
      html = "<p>Start writing a new paragraph here.</p>";
    } else if (type === "heading") {
      html = "<h2>Section heading</h2><p>Add supporting details below this heading.</p>";
    } else if (type === "callout") {
      html = "<blockquote class=\"article-callout\">Highlight an important quote, warning, or takeaway here.</blockquote>";
    } else if (type === "two-column") {
      html =
        "<div class=\"article-layout article-layout-two-column\">" +
          "<div class=\"article-layout-column\"><h3>Left column</h3><p>Add content for the first column.</p></div>" +
          "<div class=\"article-layout-column\"><h3>Right column</h3><p>Add content for the second column.</p></div>" +
        "</div>";
    } else if (type === "divider") {
      html = "<hr />";
    }

    if (!html) {
      return;
    }

    insertHtmlAtCursor(editor, html);
  }

  function insertEditorImage(editor, imageData) {
    var html;

    if (!imageData || !imageData.src || !isSafeUrl(imageData.src, "src")) {
      return;
    }

    html =
      "<figure class=\"article-inline-figure\">" +
        "<img class=\"article-inline-image\" src=\"" + escapeHtmlAttribute(imageData.src) + "\" alt=\"" + escapeHtmlAttribute(imageData.alt || "Article image") + "\" />" +
      "</figure>";

    insertHtmlAtCursor(editor, html);
  }

  function insertHtmlAtCursor(editor, html) {
    var safeHtml = sanitizeArticleMarkup(html);
    var selection = window.getSelection();
    var range;
    var fragment;
    var lastNode;

    if (!safeHtml) {
      return;
    }

    focusEditor(editor);

    if (!selection || !selection.rangeCount || !editor.contains(selection.anchorNode)) {
      editor.insertAdjacentHTML("beforeend", safeHtml);
      return;
    }

    range = selection.getRangeAt(0);
    range.deleteContents();
    fragment = range.createContextualFragment(safeHtml);
    lastNode = fragment.lastChild;
    range.insertNode(fragment);

    if (lastNode) {
      range = document.createRange();
      range.setStartAfter(lastNode);
      range.collapse(true);
      selection.removeAllRanges();
      selection.addRange(range);
    }
  }

  function escapeHtmlAttribute(value) {
    return String(value || "")
      .replace(/&/g, "&amp;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function escapeHtml(value) {
    return String(value || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function clearFeedback(target) {
    if (!target) { return; }
    target.textContent = "";
    target.classList.remove("is-error", "is-success");
  }

  function setFeedback(target, message, tone) {
    if (!target) { return; }
    target.textContent = message;
    target.classList.remove("is-error", "is-success");
    if (tone === "error") { target.classList.add("is-error"); }
    if (tone === "success") { target.classList.add("is-success"); }
  }

  function updateDraftStatus(message) {
    var status = document.querySelector("[data-editor-draft-status]");
    if (!status) { return; }
    status.textContent = message;
  }

});

(function initClickSpark() {
  if (typeof document === "undefined") { return; }
  var SPARK_COUNT = 8;
  var DURATION = 400;
  var START_RADIUS = 15;
  var EXTRA = 15;
  var LENGTH = 10;
  var STROKE = 2;
  var COLOR = "#ffd35f";
  var SVG_NS = "http://www.w3.org/2000/svg";

  function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }

  function spawn(x, y) {
    var size = (START_RADIUS + EXTRA + LENGTH) * 2 + STROKE * 2;
    var svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("width", size);
    svg.setAttribute("height", size);
    svg.setAttribute("viewBox", "0 0 " + size + " " + size);
    svg.style.position = "fixed";
    svg.style.left = (x - size / 2) + "px";
    svg.style.top = (y - size / 2) + "px";
    svg.style.pointerEvents = "none";
    svg.style.zIndex = "9999";

    var lines = [];
    for (var i = 0; i < SPARK_COUNT; i++) {
      var line = document.createElementNS(SVG_NS, "line");
      line.setAttribute("stroke", COLOR);
      line.setAttribute("stroke-width", String(STROKE));
      line.setAttribute("stroke-linecap", "round");
      svg.appendChild(line);
      lines.push(line);
    }
    document.body.appendChild(svg);

    var cx = size / 2;
    var cy = size / 2;
    var start = null;

    function frame(ts) {
      if (start === null) { start = ts; }
      var t = Math.min(1, (ts - start) / DURATION);
      var eased = easeOutCubic(t);
      var offset = eased * EXTRA;
      var segLen = LENGTH * (1 - eased);
      var opacity = 1 - eased;

      for (var i = 0; i < SPARK_COUNT; i++) {
        var a = (i / SPARK_COUNT) * Math.PI * 2;
        var cos = Math.cos(a);
        var sin = Math.sin(a);
        var r1 = START_RADIUS + offset;
        var r2 = r1 + segLen;
        lines[i].setAttribute("x1", cx + cos * r1);
        lines[i].setAttribute("y1", cy + sin * r1);
        lines[i].setAttribute("x2", cx + cos * r2);
        lines[i].setAttribute("y2", cy + sin * r2);
        lines[i].setAttribute("stroke-opacity", opacity);
      }

      if (t < 1) {
        requestAnimationFrame(frame);
      } else {
        svg.remove();
      }
    }
    requestAnimationFrame(frame);
  }

  document.addEventListener("click", function (e) {
    spawn(e.clientX, e.clientY);
  }, { passive: true });
})();
