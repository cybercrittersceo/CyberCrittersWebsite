# Article Comments Setup

Visitors comment on articles with an auto-generated anonymous nickname. There is
no sign-up, no password, and no email. Comments are stored in Firebase Firestore
so every visitor sees the same conversation. New posts and edits are checked by
the server-side moderation endpoint before Firebase accepts them.

Until the two config values below are filled in, comments fall back to the
visitor's own browser only — useful for local testing, but not shared.

## One-time Firebase setup

**1. Create the project**

Go to <https://console.firebase.google.com>, click **Add project**, name it
something like `cybercritters-comments`. Google Analytics is not needed — turn
it off.

**2. Create the database**

In the left sidebar: **Build → Firestore Database → Create database**. Choose
**Production mode** and pick the region closest to your readers
(`us-east1` for the US East Coast).

**3. Turn on anonymous sign-in**

In the left sidebar: **Build → Authentication → Get started → Anonymous →
Enable → Save**.

This is invisible to visitors — nobody sees a login screen. It exists so the
server can tell one browser from another and enforce "only the author may
delete this comment". Without it, anyone could delete anyone's comment.

**4. Copy the two config values**

Click the gear icon → **Project settings → General**. Scroll to **Your apps** and
click the web icon (`</>`) to register a web app (any nickname, no hosting
needed). You will be shown a snippet containing `projectId` and `apiKey`.

Put those two values in `site.js`, near the top:

```js
var COMMENTS_REMOTE_CONFIG = {
  projectId: "cybercritters-comments",
  apiKey: "AIza..."
};
```

The API key is not a secret — it identifies the project and is safe in public
client code. The security rules below are what actually protect the data.

**5. Deploy the Firestore security rules**

The repository includes `firestore.rules` and `firebase.json`. From the
repository root, deploy the rules with the Firebase CLI:

```sh
firebase deploy --only firestore:rules
```

The rules leave comments publicly readable but deny every client-side write.
The Vercel endpoint uses Firebase Admin, which bypasses those rules only after
checking the visitor's anonymous Firebase token, moderation result, and
author/moderator permissions. Complete the server moderation setup below and
redeploy Vercel before running this command so visitors do not see a temporary
posting outage.

## Configure server-side moderation

The `/api/comments` Vercel Function uses server-only environment variables.
Add them in **Vercel → Project Settings → Environment Variables**, then
redeploy:

- `FIREBASE_SERVICE_ACCOUNT`: the complete service-account JSON for the same
  Firebase project used by `site.js`. Store it as a secret; never commit it.
- `OPENAI_API_KEY` (optional): an API key for the OpenAI Moderation API.

When `OPENAI_API_KEY` is configured, the endpoint checks comment text and
attached images with OpenAI's current moderation model. It rejects hateful,
harassing, threatening, and child-sexual content. Without the key, it falls
back to local checks for common spam phrases, repetitive content, and
link-heavy spam; this fallback is less comprehensive and does not check image
content. Other flagged categories do not block an otherwise acceptable
comment. Accepted comments are rate-limited per anonymous Firebase identity
and exact repeats are rejected. Firebase credentials are required for new
comments and edits; keep them configured before enabling the Firestore
write-denial rules. The UI displays the rejection or service error.

Automated moderation is not a guarantee: coded language, context, new slurs,
spam campaigns across multiple anonymous identities, and some trolling can
evade detection; benign discussion can also be flagged. The model checks images
and GIF links when supplied, but media-provider or format failures reject the
post rather than bypassing moderation. Continue to use the moderator delete
tools for content that gets through.

## Giving yourself moderator powers

A moderator can delete **any** comment, not just their own. This is granted per
browser, because anonymous visitors have no account to attach it to.

1. On the live site, unlock the admin console as usual (the blog password).
2. Open any article and scroll to the comments. While unlocked you will see
   **"Moderator ID for this browser: ..."** — copy that ID.
3. In the Firebase console: **Firestore Database → Start collection**, collection
   ID `moderators`, document ID = the ID you copied. Add any field at all
   (e.g. `name` = `"Sai"`) since Firestore needs one. Save.
4. Reload the article. You can now delete any comment; the menu reads
   **"Delete as admin"**.

Repeat for each person and each browser that needs to moderate. To revoke,
delete that document.

The server endpoint retains author-only edit/delete and moderator delete
permissions; direct Firestore writes stay disabled for every browser.

## What a visitor sees

- A nickname like `CuriousOtter4821`, generated on first visit and remembered in
  that browser. Roughly 3.6 million combinations.
- A `...` menu on their own comments, containing **Edit** and **Delete**.
- No menu at all on anyone else's comments.
- An edited comment is marked **edited** next to its timestamp.

Moderators see **Delete as admin** on every comment, but no **Edit** — a
moderator can remove a comment, never reword someone else's.

The nickname is per browser, not per person, so the same visitor on a phone and
a laptop will have two different names. That is unavoidable without accounts.

## Costs

Firestore's free tier covers 50,000 reads, 20,000 writes and 1 GiB of storage
per day. A comment section on a site this size will not come close. No billing
account is required to stay on the free tier.

## Turning the backend off

Blank out `projectId` and `apiKey` in `site.js`. Comments then live only in each
visitor's browser again and are not moderated or shared. Do not disable the
backend on a production site that needs server-enforced comment moderation.

## GIF search & picture attachments

Commenters can attach up to **2 GIFs or pictures** per comment:

- **GIF Search (`/api/gif-search`):** Works out of the box with zero API keys using
  a family-friendly built-in reaction GIF library plus live Openverse GIF search.
  To upgrade to millions of pop-culture GIFs (the same style as Microsoft Teams),
  add a free `KLIPY_API_KEY` or `GIPHY_API_KEY` in **Vercel → Project Settings →
  Environment Variables** and redeploy. Never put API keys in client-side JS.
- **Direct HTTPS image / GIF links:** Restricted to trusted media CDNs
  (`upload.wikimedia.org`, `fonts.gstatic.com`, `*.giphy.com`, `*.klipy.com`,
  `*.tenor.com`, `images.unsplash.com`, `i.imgur.com`, `cybercritters.net`) to
  prevent IP-grabber / tracking-pixel abuse against blog readers. Stored compactly
  inside `body` as `[gif:https://...]` or `[img:https://...]` and rendered safely
  with `referrerPolicy="no-referrer"`.
- **Device photo uploads (file picker, drag-and-drop, or Ctrl+V paste):** Automatically
  re-encoded on `<canvas>` to compressed WebP/JPEG (stripping EXIF GPS/camera metadata
  and blocking SVG/script payloads and >40 MP image bombs). The server endpoint
  accepts one compressed raster photo within the existing 66 KB limits, while
  keeping plain text comments strictly <= 1500 characters.
