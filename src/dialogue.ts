// All story scripts: Fenn's dialogue, item confrontations, midnight resolutions.

import type { Choice, Ctx, ItemId, Line } from './state';

// ------------------------------------------------------------- loop openings

export function loopOpening(g: Ctx): void {
  if (g.loop === 1) {
    g.say([
      { s: 'narrator', t: 'GREYMOOR LIGHT. October 9th. Ten minutes to midnight.' },
      { s: 'you', t: 'The lamp is dark. Why is the lamp dark? I wound it at dusk — I always wind it at dusk.' },
      { s: 'you', t: 'There will be ships running for the strait in this weather. I need that light burning before midnight.' },
    ]);
  } else if (g.loop === 2) {
    g.say([
      { s: 'narrator', t: '23:50. The same rain on the same glass.' },
      { s: 'you', t: 'I was... the water — the clock says ten to midnight. It said that before. I remember it saying that before.' },
      { s: 'you', t: 'Whatever this is, I keep what I learn. I can feel it. Like stones in my pockets.' },
    ]);
  } else if (g.loop === 3) {
    g.say([
      { s: 'narrator', t: '23:50. Again.' },
      { s: 'you', t: 'Ten minutes. Use them better this time.' },
    ]);
  } else if (g.knows('truth')) {
    g.say([
      { s: 'narrator', t: '23:50. The tide is low tonight.' },
      { s: 'you', t: 'I know what I am. I know what this is. Martin will knock, and this time I will be ready.' },
    ]);
  } else {
    g.say([{ s: 'narrator', t: '23:50.' }]);
  }
}

// ------------------------------------------------------------------ meeting

export function fennIntro(g: Ctx): void {
  g.L.metFenn = true;
  g.setFenn('inside');
  g.say(
    [
      { s: 'narrator', t: 'The wind throws the door wide. A tall man stands in the rain, hat streaming, coat black with water.' },
      { s: 'fenn', t: 'Fenn. Inspector of lights, Trinity House. My boat has taken water at your landing.' },
      { s: 'fenn', t: 'Might I trouble you for your fire until the weather turns?' },
      { s: 'you', t: 'An inspector. At ten to midnight, in the worst blow of the season.' },
      { s: 'fenn', t: 'The service does not consult the weather, keeper. Nor, it seems, do you — your lamp is dark.' },
      { s: 'you', t: 'I know. I am mending it. Sit, then. Drip on the floor, not the charts.' },
      { s: 'narrator', t: 'He folds himself into the chair by the table like a man who has sat there before.' },
      { s: 'fenn', t: 'Cold as charity tonight. A nip of something warm would not go amiss — if a keeper keeps such things.' },
    ],
    () => {
      if (g.loop >= 2 && !g.knows('name')) {
        g.say([{ s: 'you', t: '(Something about him. As if I have opened that door a hundred times.)' }]);
      }
    },
  );
}

// -------------------------------------------------------------- talk to Fenn

export function talkFenn(g: Ctx): void {
  const choices: Choice[] = [];

  if (g.knows('lampBroken') && !g.knows('spares')) {
    choices.push({
      label: 'The lamp — the governor is missing from the works.',
      then: (g: Ctx) =>
        g.say(
          [
            { s: 'fenn', t: 'Missing? A governor does not walk off, keeper. Gears keep their places better than men do.' },
            { s: 'fenn', t: 'Your father — the old keeper — he kept spares for every part of that mechanism. Below, in the cellar. Wrapped in oilcloth, in the crates.' },
            { s: 'you', t: 'How would an inspector know what my father kept in his cellar?' },
            { s: 'fenn', t: '...It is in the station records. Everything is in the records, Eddie.' },
          ],
          () => {
            g.learn('spares');
            if (!g.knows('name')) {
              g.say([{ s: 'you', t: '(Eddie. He called me Eddie. I never gave him my name.)' }], () => {
                g.learn('name');
                talkFenn(g);
              });
            } else {
              talkFenn(g);
            }
          },
        ),
    });
  }

  if (g.knows('spares') && !g.L.cellarUnlocked && !g.has('cellarKey') && !g.knows('coatKey')) {
    choices.push({
      label: 'The cellar is padlocked. Where is the iron key?',
      then: (g: Ctx) =>
        g.say(
          [
            { s: 'fenn', t: 'A keeper who has lost his own keys. The service would take a dim view.' },
            { s: 'narrator', t: 'His hand moves — barely — toward his coat pocket. Then he folds his arms.' },
            { s: 'fenn', t: 'It will turn up. Things do, in this house. Round and round.' },
            { s: 'you', t: '(His coat. He is guarding that coat. But he will not doze with me staring at him... a drink might help him along.)' },
          ],
          () => talkFenn(g),
        ),
    });
  }

  if (!g.knows('name')) {
    choices.push({
      label: 'Have we met before, inspector?',
      then: (g: Ctx) =>
        g.say(
          [
            { s: 'fenn', t: 'Every keeper asks me that. Lonely men remember faces that were never there.' },
            { s: 'fenn', t: 'No, keeper. We have never met. Not... as such.' },
            { s: 'narrator', t: 'He looks at the dark window when he says it.' },
          ],
          () => talkFenn(g),
        ),
    });
  } else if (!g.knows('martin')) {
    choices.push({
      label: 'You knew my name. I never told you my name.',
      then: (g: Ctx) =>
        g.say(
          [
            { s: 'fenn', t: 'Edwin Vale, keeper of Greymoor Light. It is painted on the station board by the door.' },
            { s: 'you', t: 'You called me Eddie. The board does not say Eddie. Nobody has called me Eddie since—' },
            { s: 'fenn', t: 'Since. Yes.' },
            { s: 'narrator', t: 'He turns his glass in slow circles and offers nothing more. Whatever he is, he is a poor liar and knows it.' },
            { s: 'you', t: '(He wants me to catch him. He is waiting for me to bring him proof.)' },
          ],
          () => talkFenn(g),
        ),
    });
  }

  if (g.knows('boat') && !g.knows('martin')) {
    choices.push({
      label: 'That boat at my landing was not built in any year I know.',
      then: (g: Ctx) =>
        g.say(
          [
            { s: 'fenn', t: 'No. It was not.' },
            { s: 'you', t: 'That is all? "No, it was not"?' },
            { s: 'fenn', t: 'You are close to it now, Eddie. Look at the year on everything in this house. Look at the year on yourself.' },
          ],
          () => talkFenn(g),
        ),
    });
  }

  if (g.loop >= 3 && !g.knows('loopKnown')) {
    choices.push({
      label: 'This night has happened before. Again and again.',
      then: (g: Ctx) =>
        g.say(
          [
            { s: 'narrator', t: 'For the first time, he looks straight at you. His eyes are old and red-rimmed and terribly kind.' },
            { s: 'fenn', t: 'I know, Eddie. Why do you think I keep rowing out here?' },
            { s: 'fenn', t: 'I cannot say it plainly — you would not hear it. You never hear it. The night folds up and you forget my face.' },
            { s: 'fenn', t: 'So look for yourself. Look hard at the cellar. Look hard at your own face in the glass. And then come and say it to me.' },
          ],
          () => {
            g.learn('loopKnown');
            talkFenn(g);
          },
        ),
    });
  }

  if (!g.knows('martin') && g.knows('photo') && g.knows('clipping')) {
    choices.push({
      label: 'Two boys in a photograph. A drowned boy in a newspaper. Say your real name.',
      then: (g: Ctx) => martinAdmission(g),
    });
  }

  if (g.knows('martin') && !g.knows('truth')) {
    choices.push({
      label: 'Martin. Tell me the truth. All of it. I can bear it.',
      then: (g: Ctx) => truthSequence(g),
    });
  }

  choices.push({
    label: '(Say nothing.)',
    then: (g: Ctx) => {
      g.say([{ s: 'narrator', t: 'The rain fills the silence. The clock does not stop for either of you.' }]);
    },
  });

  g.say([{ s: 'fenn', t: g.knows('martin') ? 'Eddie.' : 'Keeper.' }], () => g.choose(choices));
}

// -------------------------------------------------- items used on the stranger

export function itemOnFenn(g: Ctx, item: ItemId): boolean {
  if (item === 'whisky') {
    g.take('whisky');
    g.deselect();
    g.L.whiskyAt = g.loopT;
    g.say([
      { s: 'you', t: 'Here. Against the cold.' },
      { s: 'fenn', t: 'Bless you, keeper. The first mercy this coast has shown me.' },
      { s: 'narrator', t: 'He drinks like a man twice his size. His eyelids are heavy before the glass is empty.' },
    ]);
    return true;
  }

  if (item === 'photo') {
    g.deselect();
    g.L.shownPhoto = true;
    const lines: Line[] = [
      { s: 'you', t: 'Look at this. Two boys, on my landing, in 1930. The tall one is me. Who is the small one, inspector?' },
      { s: 'narrator', t: 'His hands shake so badly the photograph rattles like a moth.' },
      { s: 'fenn', t: 'Where — put it away. Put it AWAY, Eddie. Please.' },
    ];
    if (g.knows('clipping')) {
      g.say(lines, () => martinAdmission(g));
    } else {
      g.say(
        [
          ...lines,
          { s: 'you', t: '(He knows that photograph. This is not an inspector. But I need more than a picture to corner him.)' },
        ],
      );
    }
    return true;
  }

  if (item === 'locket') {
    g.deselect();
    g.say(
      [
        { s: 'you', t: 'A tin locket. E.V., 1920. It was in the pocket of a child\'s coat, hanging in my cellar, dry as bone.' },
        { s: 'narrator', t: 'He does not touch it. He looks at it the way men look at the sea that took someone.' },
        { s: 'fenn', t: 'You wore it that night. You gave it to me on the stair. You said — you said "mind this, Marty, it rattles when I climb."' },
      ],
      () => martinAdmission(g),
    );
    return true;
  }

  return false;
}

function martinAdmission(g: Ctx): void {
  if (g.knows('martin')) return;
  g.say(
    [
      { s: 'fenn', t: 'My name is not Fenn. There is no inspector. There has been no inspector here for forty years.' },
      { s: 'fenn', t: 'My name is Martin Vale. I am your brother, Eddie.' },
      { s: 'you', t: 'My brother is eight years old.' },
      { s: 'fenn', t: 'Your brother is sixty-two. He has bad knees and a house on the mainland and he rows out to this rock every ninth of October, whatever the weather.' },
      { s: 'fenn', t: 'Ask me the rest when you are ready to hear it. Not before. It has gone badly before.' },
    ],
    () => g.learn('martin'),
  );
}

function truthSequence(g: Ctx): void {
  g.say(
    [
      { s: 'narrator', t: 'He takes off his hat. Under it he is old, and he is unmistakably the boy from the photograph.' },
      { s: 'fenn', t: 'The ninth of October, 1932. Father was down with fever. You said WE are the keepers tonight, Marty. You were twelve.' },
      { s: 'fenn', t: 'The governor failed at dusk. The lamp would not turn. And there was a ship, running dark for the strait.' },
      { s: 'fenn', t: 'You took the storm lantern out along the rocks to wave her off the shoals. I held the door. You told me to hold the door.' },
      { s: 'fenn', t: 'The wave came at midnight. I held the door, Eddie. I held it all night. You never came back up.' },
      { s: 'you', t: '...The boy in the clipping.' },
      { s: 'fenn', t: 'The ship cleared the rocks. Eleven men breathing because of a boy with a hand lantern. The paper never printed that part.' },
      { s: 'fenn', t: 'It is 1972. The light was decommissioned the year after. There is no oil in the lamp. There is no keeper on Greymoor.' },
      { s: 'fenn', t: 'There is only you, every ninth of October, keeping ten minutes that ended forty years ago.' },
      { s: 'you', t: 'Then the midnight wave. Every night. That is me — that is me drowning.' },
      { s: 'fenn', t: 'I am too old to row this passage many more years, Eddie. Let it be tonight.' },
      { s: 'fenn', t: 'Come down to the landing before the bell. Bring a light with you — you were never afraid when you carried a light.' },
      { s: 'narrator', t: 'He stands, sets his hat on, and walks out into the rain like it is nothing at all.' },
    ],
    () => {
      g.learn('truth');
      g.L.truthActive = true;
      g.setFenn('dock');
    },
  );
}

// -------------------------------------------------------------- dock finale

export function talkFennDock(g: Ctx): void {
  if (!g.L.truthActive) return;
  if (!g.has('lanternLit')) {
    g.say([
      { s: 'fenn', t: 'No light in your hand, Eddie. You went out with a light. You must come back with one.' },
      { s: 'fenn', t: 'The storm lantern still hangs by the door. Light it at the stove, like always.' },
    ]);
    return;
  }
  g.say(
    [
      { s: 'narrator', t: 'Martin stands at the end of the landing. The sea behind him has gone strangely still, like held breath.' },
      { s: 'fenn', t: 'There he is. There is my brother.' },
      { s: 'fenn', t: 'The tide is low. It only wants you to walk out the way you walked out then — and this time, take my hand at the end of it.' },
    ],
    () =>
      g.choose([
        {
          label: 'Take his hand.',
          then: (g: Ctx) => g.winGame(),
        },
        {
          label: 'Not yet.',
          then: (g: Ctx) =>
            g.say([{ s: 'fenn', t: 'When you are ready. We have — well. We have all the time there is.' }]),
        },
      ]),
  );
}

// ----------------------------------------------------------------- midnight

export function midnight(g: Ctx): void {
  if (g.L.midnightDone) return;
  g.L.midnightDone = true;
  g.sfx('foghorn');

  // Waiting brother, hand not taken.
  if (g.L.truthActive) {
    g.say(
      [
        { s: 'narrator', t: 'Midnight. Out on the landing, an old man closes his eyes against the spray.' },
        { s: 'fenn', t: 'Not tonight, then. I will row out again, Eddie. I always do.' },
        { s: 'narrator', t: 'The wave comes.' },
      ],
      () => g.reset(),
    );
    return;
  }

  // The lamp burns.
  if (g.L.lampLit) {
    const lines: Line[] = [
      { s: 'narrator', t: 'Midnight. The beam sweeps the strait, white and steady. Out on the water, a dark ship heels away from the shoals and passes safe.' },
    ];
    if (g.fennState === 'inside' || g.fennState === 'dozing') {
      lines.push(
        { s: 'narrator', t: 'The stranger stands. He watches the beam go round with his hat against his chest.' },
        { s: 'fenn', t: 'It is burning. Forty ye— ...well done, keeper. Well done, Eddie.' },
      );
    }
    lines.push({ s: 'narrator', t: 'And then the wave comes anyway. It was never about the ship.' });
    g.say(lines, () => {
      g.learn('litLamp');
      if (!g.knows('name') && (g.fennState === 'inside' || g.fennState === 'dozing')) g.learn('name');
      g.reset();
    });
    return;
  }

  // Door kept shut all night.
  if (g.L.knockStarted && !g.L.doorOpened) {
    g.say(
      [
        { s: 'narrator', t: 'Midnight. The knocking stopped some time ago. You never opened the door.' },
        { s: 'narrator', t: 'It does not matter. Black water comes in under the door, quiet as a cat, and rises without hurry.' },
        { s: 'narrator', t: 'The last thing you hear is a voice through the wood: "Goodnight, Eddie."' },
      ],
      () => {
        g.learn('sea');
        if (!g.knows('name')) g.learn('name');
        g.reset();
      },
    );
    return;
  }

  // Stranger in the kitchen, lamp dark.
  if ((g.fennState === 'inside' || g.fennState === 'dozing') && g.scene === 'kitchen') {
    g.say(
      [
        { s: 'narrator', t: 'Midnight. Far out, a foghorn. Then a sound like a hill breaking — a ship, on the shoals, in the dark.' },
        { s: 'narrator', t: 'The stranger does not go to the window. He already knows what it sounds like.' },
        { s: 'fenn', t: 'Same as ever. Goodnight, Eddie.' },
        { s: 'narrator', t: 'The wave comes.' },
      ],
      () => {
        if (!g.knows('name')) g.learn('name');
        g.reset();
      },
    );
    return;
  }

  // Generic dark midnight.
  g.sfx('crash');
  g.say(
    [
      { s: 'narrator', t: 'Midnight. The lamp stands dark. Out in the strait, iron meets rock, and the sea swallows the sound of it.' },
      { s: 'narrator', t: 'The wave comes up the landing, over the door sill, up the stairs, everywhere, all at once.' },
    ],
    () => g.reset(),
  );
}
