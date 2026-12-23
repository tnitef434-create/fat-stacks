# Fat Stacks

A first-person money grab in the browser. One city, 20 players, ten minutes.

**Play:** https://tnitef434-create.github.io/fat-stacks/

Break into cash machines, deliver cases for ringing payphones, crack safes, rob the armored truck, clear out the Vault. Money in your bag is at risk until you extract. Hold an extraction point for 20 seconds while its alarm rings, and you leave the city with everything you carry. The bigger the bag, the bigger the bonus.

- **Public server.** Press Play and you land on P1. If P1 is full you go to P2, and so on. Private rooms work too: open one and send the link.
- **20 seats.** 18 for people, 2 always filled by bots. Bots loot, shop, shoot and extract like players do.
- **Cash machines.** Hold E to break one open, then take the bundles one by one while the alarm rings and shows everyone where you are.
- **Payphones.** Answer one that rings and carry a case to a parked car before the time runs out. Everyone sees you on the map, and if you get busted the case bursts open.
- **The police.** A crime only earns a star once somebody reports it: a witness phoning, an alarm getting through or an officer who saw you. A car is sent several seconds later. At one star officers chase you on foot and tase you; if one grabs you, hammer E to break free or lose half your bag. At two they shoot, at four SWAT and a helicopter with a searchlight join in. Every star also adds 8% to the cash you grab. They search the red circle on the map: get out of it and stay out of sight.
- **Stealth.** Crouch with C and every job has a quiet way: pick a cash machine's lock, crack a safe by its dial, empty the cash truck from behind while it stands still, lift wallets and bags, take someone down from behind, call a pick-up nobody hears. A silencer from the workbench (X) keeps shots to about 10 to 20 metres. Aim at a witness on the phone and they hang up. Never earn a star and you leave with 15% extra.
- **Three extraction points.** Helipad, rail yard and dock. Each getaway is filmed: you run for the helicopter, jump a moving freight train or take the wheel of a speedboat while the police arrive too late.
- **The street fights back.** Trees splinter, car windows shatter and alarms go off, hydrants burst, street lamps go dark, and red fuel barrels, gas pumps and shot-up cars explode. Everyone on the server sees the same damage, and it is put right after a while or at the next round.
- **Fountain Park.** A stone fountain among cherry blossom, flower beds and rose arches. People read, nap, picnic, juggle and play guitar there, run when shots are fired, and open umbrellas in the rain.
- **Safehouses.** Spend banked money on weapons and upgrades. They stay with you between visits.
- **The Casino.** Slots, blackjack and roulette, with play money only, in a smoky 1990s room full of people gambling, smoking and drinking.

## How it runs
There is no game server. The first player on a server hosts it from their browser, and someone else takes over if they leave. The page comes from GitHub Pages, the 3D library from jsDelivr, the fonts from Google Fonts, and the free public PeerJS server introduces players to each other. Some school and work networks block direct connections; the game then plays offline with bots.

It needs a desktop browser with a real graphics card for the high settings. Graphics on Auto and High aim for 60 frames a second and draw a little softer when the graphics card falls behind. On a laptop with two graphics chips, set your browser to use the fast one; the menu tells you if it is on the slow one. Auto also lowers the detail if that is not enough. Ultra never adapts.

## Change the game
Edit files in `src/`, then run `node build.mjs`. Prices, loot values, events and round length are at the top of `src/00-core.js`. To try it locally, serve this folder with any web server and open `index.html`. Add `?solo` to play offline.

The vehicle and street models in `assets/kit.bin` and `assets/cars.bin` come from the Python scripts in `tools/blender`, which run in Blender 5 without opening its window.

Credits and licences are in [CREDITS.md](CREDITS.md).
