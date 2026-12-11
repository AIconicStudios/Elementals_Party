'use strict';
// Final pass on texts: every how-to fits its box. Loaded last, after howshort.js.
(() => {
  const H = {
    shadowrun: 'Stealth race over 4 levels — first out of the vault wins. DOWN crawls (quiet, fits vents), UP at a dark door hides you. B knocks out a guard from behind, X fires a sleep dart, Y night vision shows traps. Spotted = back to the checkpoint.',
    prankhouse: 'Grab a prank item (A), take it to the spot that shows it and HOLD A to set it (+1). When the grump uses it: +3. His routine is top-left. If he sees you, run or hide (B) — caught = −1.',
    junglecommandos: '5-zone marathon. Run right, aim with the stick, hold B to fire. Shoot flying capsules for guns: S spread, L laser, F flame, H homing. Each zone has its own dangers and boss: Fortress Gate, Sky Breaker jet, Frost Titan, Magma Serpent, Hive Monarch. Final boss hit +5. Hit −1, pit −2. Most points.',
    islanddash: 'Race the island. Energy drains — grab fruit. A jumps rocks, fires and pits, B throws your axe at snails and birds. A skateboard is faster and takes one hit. First to the end.',
    harborchase: 'RUNNER: grab stars (+1), punch a ⚙️ crank to drop a sandbag, eat 🥬 then punch the Brute into the sea (+5). BRUTE: catch the Runner (+3); UP/DOWN + A punches through floors, B throws. Roles swap.',
    numclimb: 'Climb and press B on a number to grab it. Step on a sign (+ − × ÷) to use it, then grab another number. Hit the target exactly to win the round.',
    survivor: 'Island marathon: Tiki Toss, Torch Relay, Puzzle Dig, then unscramble the word. Puzzle bags from the dig cut time off the final.',
    traitors: 'A waves — if YOU don\'t wave, you\'re the Traitor. Bring Alin gems (A grab, A give). The Traitor has one trick: B poison gem or Y dagger. Then vote the Traitor out!',
    mudmoto: 'A throttle, B brake, ← → lean. Climbs heat your engine fast — overheat and you stall and roll back! Ease off or coast downhill to cool off.',
    lanternmaze: 'Grab keys and carry them to your 🏠 corner to bank them. Ghosts or a rival\'s lantern (A up close) make you drop one. B flare stuns ghosts. Most keys.',
    fairslice: 'Share a knife: player 1 slides the TOP end, player 2 the BOTTOM. Cut the treat into two EQUAL halves — by eye. A = ready. Closest to 50 : 50 wins the round.',
    beam: '← → to stay balanced on a windy beam or a bucking bull. The bull warns you (it hisses and dips its head) — lean against it. It gets wilder over time. Fall = out.',
    gotmail: 'Find the person in YOUR letter — everyone gets their own. Walk up and press A. B dashes. Wrong person = stuck a moment. No find before time runs out = 0.',
    squadron: 'Hold A to fire. Capsules move your power bar; B takes the lit power (speed, missile, laser, drones, shield). Get shot = lose it all. Most points.',
    yearspassed: 'Hold → to ride, A refuels at stations. Roadblock: smash it (smaller tank) or B hop off and hold A to clear it for a full, bigger tank.',
    skycourier: 'A throttle, B slow, up/down climb. Land on the glowing pad: slow and level = +3, faster = +2/+1, too fast = crash. Dodge the birds!',
    balloonjoust: 'Hold A to flap, let go to sink. Bump rivals from ABOVE to pop a balloon. Storm clouds zap, the fish bites. Most points.',
    masquerade: '1 vs 3. Maskers: blend in with the guests. Seeker: A unmasks a guest — catch ALL 3 maskers. A wrong pick sets one caught masker free!',
    timingmarathon: 'Four one-button events in a row: Lightning Rod, Perfect Pour, Metronome Monk and Bellringer. 4 / 3 / 2 / 1 points each.',
    tide: 'Jump (A) up the ledges to beat the rising water. A ledge cracks when stood on and shatters a second later — keep moving!',
    raft: '2v2 on one raft. HOLD A to paddle your side. Both paddle = fast and straight; one side alone turns the raft. Dodge rocks and logs!',
    summit: 'Jump (A) to smash the ice above, then jump through. Dark ice takes 2 hits, grey rock never breaks. Dodge critters and birds. First to the flag!',
    hoopduel: 'HOLD B, let go in the green to shoot (far or guarded = smaller green). Jump at the rim + B = DUNK. Defence: B swipe, A jump. First to 5.',
    paperroute: 'Steer your bike. A throws left, B throws right — hit the mailbox of a house with a lit 🏠 sign (+2). Grab bundles for papers. Dodge cones, dogs and cars.',
  };
  Object.entries(H).forEach(([id, s]) => { const g = MG.byId[id]; if (g) { if (!g.howLong) g.howLong = g.how; g.how = s; } });
  const C = { shadowrun: 'Move · ↓ crawl · A jump · B takedown · X dart · Y night vision', prankhouse: 'Walk · ↑↓ stairs · A grab/set · B hide' };
  Object.entries(C).forEach(([id, s]) => { if (MG.byId[id]) MG.byId[id].controls = s; });
  if (MG.byId.timingmarathon) MG.byId.timingmarathon.how = H.timingmarathon;
})();
