# Fat Stacks

First-person money grab for 5 players, in the browser. Bots fill empty seats.

## Play with friends
1. Open the site and press **Play with friends**.
2. Press Esc, then **Copy invite**, and send the link.
3. Friends open it and press **Join a room**.

`fat-stacks.html` is the same game as a single file. Opened from disk, it uses the 4-letter room code instead of a link.

Free services it relies on: GitHub Pages for the page, jsDelivr for the 3D library, Google Fonts, and the public PeerJS server to introduce players. Play itself runs between the players' computers. Some strict school or work networks block that.

## Change the game
Edit files in `src/`, then run `node build.mjs`. Prices, loot values, events and round length are at the top of `src/00-core.js`.
