// Shared browser record. Only the article page authenticates or refreshes tokens.
const canUseLocalStorage = (() => {
  try { return !!window.localStorage; } catch { return false; }
})();
var COMMENT_AUTH_KEY = "cybercritters_comment_auth_v2";
var COMMENT_IDENTITY_KEY = "cybercritters_anon_identity";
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
var fallbackIdentity = null;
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

function getCommentIdentity() {
  var stored = readCommentIdentity();
  var identity;

  if (stored) { return stored; }

  const auth = getStoredCommentAuth();
  identity = { name: buildAnonymousName(), key: auth?.uid || createCommentId() };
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
    return fallbackIdentity;
  }

  if (!parsed && fallbackIdentity) return fallbackIdentity;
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
    fallbackIdentity = null;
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


export { getStoredCommentAuth, storeCommentAuth, createCommentId };

function locked(callback) {
  return navigator.locks?.request
    ? navigator.locks.request(COMMENT_IDENTITY_KEY, callback)
    : Promise.resolve(callback());
}

// Resolve again inside the lock after asynchronous authentication. Never replace
// a nickname picked in another tab while the network request was in flight.
export function commentVisitor(uid) {
  return locked(() => {
    const identity = getCommentIdentity();
    if (uid && identity.key !== uid) {
      identity.key = uid;
      writeCommentIdentity(identity);
    }
    return identity;
  });
}

export async function visitorName() {
  return (await commentVisitor()).name;
}
