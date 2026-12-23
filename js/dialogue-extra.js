/* Grand Theft Vibecode — extra talk.
   Story beats, shop-floor trash talk, and the ugly version of V's jobs.
   Hidden scenes open from Talk shit and Say it ugly. Once scenes play
   one story beat, then the standing line comes back with its choices.
*/
(function (G) {
  'use strict';

  function scene(id, o) {
    var sc = {
      id: id,
      title: o.title || 'Talk',
      where: o.where || 'On the block',
      lines: o.lines,
      choices: o.choices || [{ label: 'Leave it.' }]
    };
    if (o.rank) sc.rank = o.rank;
    if (o.once) sc.once = true;
    if (o.hidden) sc.hidden = true;
    if (o.done) sc.done = o.done;
    if (o.hired) sc.hired = o.hired;
    if (o.notHired) sc.notHired = o.notHired;
    if (o.roasts) sc.roasts = o.roasts;
    return sc;
  }

  function L(who, text) {
    return { who: who, text: text };
  }

  function shitPair(id, title, where, roasts) {
    var pack = [];
    var i;
    for (i = 0; i < roasts.length; i++) {
      pack.push({ you: roasts[i].you, them: roasts[i].them, who: title });
    }
    var back = id === 'v'
      ? [{ label: 'Back to the job.', go: 'mission:current' }, { label: 'I have heard enough.' }]
      : [{ label: 'I have heard enough.' }];
    var open = [
      { who: 'you', text: pack[0].you },
      { who: title, text: pack[0].them }
    ];
    var next = pack[1] || pack[0];
    return [
      scene(id + '-shit', {
        hidden: true,
        title: title,
        where: where,
        roasts: pack,
        lines: open,
        choices: [
          { label: 'Worse.', go: id + '-shit2' },
          { label: 'That is enough.' }
        ]
      }),
      scene(id + '-shit2', {
        hidden: true,
        title: title,
        where: where,
        roasts: pack,
        lines: [
          { who: 'you', text: next.you },
          { who: title, text: next.them }
        ],
        choices: back
      })
    ];
  }

  function beat(id, rank, who, where, done, hired, lines) {
    var o = {
      once: true,
      rank: rank,
      title: who,
      where: where,
      done: done,
      lines: lines,
      choices: [{ label: 'Keep walking.' }]
    };
    if (hired) o.hired = hired;
    return scene(id, o);
  }

  var EXTRA = {
    v: [
      scene('v-more-s1', {
        hidden: true, title: 'First Blood', where: 'V, ungentle',
        lines: [
          L('V', 'Tony Two-Times. Counts money like a retard counting fingers. Two mutts think a chain is a 401k and a pitbull is dental. Morons with jewelry and dicks the size of peanuts.'),
          L('you', 'And the corner?'),
          L('V', 'Corner feeds us, Tony feeds his ego. Ego\'s bigger than his coffin and smaller than his dick. Take the corner back and make him stop saying synergy like he went to business school. He went to Rikers.'),
          L('you', 'You want a speech or a mess?'),
          L('V', 'A mess. The Kings are leftover noise on a corner that pays our rent. Delete the noise. Skip the Scarface speech about the world being yours. The world heard that shit and yawned.'),
          L('you', 'Try not to applaud from the doorway like a theatre critic with a bladder problem.')
        ],
        choices: [
          { label: 'Back to the job.', go: 'mission:current' },
          { label: 'Ugly enough.' }
        ]
      }),
      scene('v-more-s1a', {
        hidden: true, title: 'Seventh Street', where: 'V, ungentle',
        lines: [
          L('V', 'Spike put a knife on Roxy cause she wouldn\'t shut the fuck up about the Kings. Man who smiles while he checks a blade is why this block smells like piss and broken dreams.'),
          L('you', 'You sent me, or the block did.'),
          L('V', 'I sent you cause a mouth that don\'t scare is useful, and cause watching her die behind a diner is bad for my appetite. Bring her back breathing and rude. She don\'t do polite.'),
          L('you', 'And Spike?'),
          L('V', 'Spike can stay where the specials used to be. Seventh is loud. Keep it loud. Quiet streets are where cowards do their bookkeeping and their mothers do their laundry.')
        ],
        choices: [
          { label: 'Back to the job.', go: 'mission:current' },
          { label: 'Ugly enough.' }
        ]
      }),
      scene('v-more-s2', {
        hidden: true, title: 'The Collector', where: 'V, ungentle',
        lines: [
          L('V', 'Fat Vinny lends, then breaks the legs that can\'t pay. Two of those legs still owe me work. Rude even by our standards. Vinny\'s eighty percent velour by weight and a hundred percent bitch by nature.'),
          L('you', 'Cancel the debt, or cancel Vinny?'),
          L('V', 'The man. The book comes home. A book of names is worth more than a tracksuit full of excuses. Vinny saw Goodfellas once and bought a whole personality off the rerun. The rerun was edited and so was his education.'),
          L('you', 'He will cry.'),
          L('V', 'Good. Crying is the only interest he ever paid on time. Don\'t get sentimental about a man who bills people for kneecaps and calls it a family business. His family\'s in the can and his business is in the gutter.')
        ],
        choices: [
          { label: 'Back to the job.', go: 'mission:current' },
          { label: 'Ugly enough.' }
        ]
      }),
      scene('v-more-s2a', {
        hidden: true, title: 'The Wheel', where: 'V, ungentle',
        lines: [
          L('V', 'Vince stole a Kings car and ran out of talent. Wrench has him in the yard and wants the keys back in blood. Very Kings way to discuss a lease.'),
          L('you', 'You want the driver or the car?'),
          L('V', 'The driver. Cars are a catalog, they print more. A man who can make a light change its mind ain\'t a catalog. Tell Wrench the yard is not a courtroom and he is not the judge. Nobody made him a judge and his face ain\'t built for it.'),
          L('you', 'Vince says he still makes the lights.'),
          L('V', 'He will, if you get there before Wrench turns him into a hood ornament. I hate hood ornaments. Jewelry for men with no neck and worse taste.')
        ],
        choices: [
          { label: 'Back to the job.', go: 'mission:current' },
          { label: 'Ugly enough.' }
        ]
      }),
      scene('v-more-s3', {
        hidden: true, title: 'Dockside', where: 'V, ungentle',
        lines: [
          L('V', 'Dockside Crew took the shipment and sold the route to Reyes. Marlow called the harbor quiet. Quiet is what a pier says when it\'s already been bought and paid for with somebody else\'s blood.'),
          L('you', 'So we take the docks.'),
          L('V', 'We take the docks, the crates, and whatever dignity Reyes thought a captain\'s hat was handing him. Hats are not armor. I keep telling this city and it keeps buying hats like they\'re going out of style. They did. In 1930.'),
          L('you', 'And if he floats?'),
          L('V', 'Then the tide did a job I would\'ve billed for. Don\'t let the crew clap. Clapping is how amateurs get shot, and this crew claps like a church choir with guns and no rhythm and no brains.')
        ],
        choices: [
          { label: 'Back to the job.', go: 'mission:current' },
          { label: 'Ugly enough.' }
        ]
      }),
      scene('v-more-s3a', {
        hidden: true, title: 'The Quiet Roof', where: 'V, ungentle',
        lines: [
          L('V', 'Reyes is done spending. Pell, the man who paid him, is still eating downtown like a booth makes him invisible. It don\'t. Jess can see a lie from a roof, and Pell is a lie in a good jacket with a bad haircut.'),
          L('you', 'You want the buyer.'),
          L('V', 'I want the list in his pocket and the smile off his face. Men like Pell think money is a costume. Take the costume, leave the lecture, don\'t tip the waiter.'),
          L('you', 'Marlow wants the room over the slip empty.'),
          L('V', 'Then empty it. I am tired of renting courage to people who already paid for cowardice and want a receipt for the difference.')
        ],
        choices: [
          { label: 'Back to the job.', go: 'mission:current' },
          { label: 'Ugly enough.' }
        ]
      }),
      scene('v-more-s3b', {
        hidden: true, title: 'The Night Bell', where: 'V, ungentle',
        lines: [
          L('V', 'Bell sits a roof and sells the timetable like a bus schedule with a gun on it. Pell paid him. Kings still do. Ironwood would love a list of who\'s still watching, and I ain\'t in the mood to be punctual for them.'),
          L('you', 'You want the radio.'),
          L('V', 'I want the radio quiet and the list in Jess\'s pocket. Bell thinks a roof makes him safe. A roof makes him a target with a nice view and a long walk down and a short life.')
        ],
        choices: [
          { label: 'Back to the job.', go: 'mission:current' },
          { label: 'Ugly enough.' }
        ]
      }),
      scene('v-more-s4', {
        hidden: true, title: 'Ironwood', where: 'V, ungentle',
        lines: [
          L('V', 'Bishop\'s been telling Ironwood how he\'ll finish you. Talks like the yard is a church and he\'s the only one allowed to shout. Old business. Close it. Close it ugly.'),
          L('you', 'How old?'),
          L('V', 'Older than your name on this block, which ain\'t a compliment. He thinks the Vultures still own the steel. Steel doesn\'t have politics. Bishop does, and his are stupid and loud and come with a collection plate.'),
          L('you', 'You could\'ve told me earlier.'),
          L('V', 'I could\'ve told you a lot of shit. You would\'ve made a speech and we\'d both be a week older and more annoyed. Do the work. Tell Bishop the yard is closed for refurbishment and he is the refurbishment.')
        ],
        choices: [
          { label: 'Back to the job.', go: 'mission:current' },
          { label: 'Ugly enough.' }
        ]
      }),
      scene('v-more-s4a', {
        hidden: true, title: 'St. Mary\'s', where: 'V, ungentle',
        lines: [
          L('V', 'Vultures are shaking St. Mary\'s for Bishop\'s last cut. Maria won\'t hand over patients, Marco won\'t let them ask twice, and Crowe is the one smiling. Fix the smile. Preferably with a hammer.'),
          L('you', 'The ward stays standing.'),
          L('V', 'Yes. We still need somewhere to bleed that ain\'t a gutter. Burn the alley if you must, don\'t burn the gauze. I ain\'t made of bandages, despite what my evenings suggest. Bandages cost more than bullets and more than coffee.'),
          L('you', 'You sound almost fond of them.'),
          L('V', 'I am fond of not dying in a hallway that smells like lemons and regret. Don\'t quote me. Fond is a word that gets men killed and then quoted at the funeral by somebody who didn\'t know them and didn\'t like them.')
        ],
        choices: [
          { label: 'Back to the job.', go: 'mission:current' },
          { label: 'Ugly enough.' }
        ]
      }),
      scene('v-more-s4b', {
        hidden: true, title: 'Past the Gate', where: 'V, ungentle',
        lines: [
          L('V', 'Downtown is open, which means Harlan is already charging a toll on Mercer like the ward is a rumor that stops at the paint. Correct him. First block past the gate is the one the whole street watches.'),
          L('you', 'He thinks we won\'t cross.'),
          L('V', 'Then he\'s about to learn what a gate is for. It ain\'t a wall, it\'s a door with a number on it, and the number just changed to yours.')
        ],
        choices: [
          { label: 'Back to the job.', go: 'mission:current' },
          { label: 'Ugly enough.' }
        ]
      }),
      scene('v-more-s4c', {
        hidden: true, title: 'The Velvet Marker', where: 'V, ungentle',
        lines: [
          L('V', 'Ivo works the Velvet door and writes down every ward face that walks through it. By midnight the list has a buyer. Take the pen. Leave the room. I still like the drinks and I won\'t have a doorman inventorying my people like a librarian with a side hustle.'),
          L('you', 'Who\'s paying?'),
          L('V', 'Whoever wants a map. Maps get men killed. So does Ivo, if you do this right. Do it right, I like the drinks, and I like the quiet that comes after Ivo stops writing and stops breathing.')
        ],
        choices: [
          { label: 'Back to the job.', go: 'mission:current' },
          { label: 'Ugly enough.' }
        ]
      }),
      scene('v-more-s4d', {
        hidden: true, title: 'Glass on Mercer', where: 'V, ungentle',
        lines: [
          L('V', 'Nia Voss bought what was left of that list and she\'s walking it to a Santos runner. Mateo don\'t get those names before the sit-down. A window ain\'t cover. A fixer ain\'t a secret, she\'s a liability with a nice coat.'),
          L('you', 'The handoff dies on Mercer.'),
          L('V', 'Yes. Downtown can keep one secret for one more night. After that Mateo can brag to a table that don\'t know our faces and tell them all about the king he invented in his head and the kingdom he invented in his ass.')
        ],
        choices: [
          { label: 'Back to the job.', go: 'mission:current' },
          { label: 'Ugly enough.' }
        ]
      }),
      scene('v-more-s5', {
        hidden: true, title: 'Santos', where: 'V, ungentle',
        lines: [
          L('V', 'Santos put a price on your head and Mateo\'s throwing a sit-down to brag about it. Sit-downs are where cowards feel tall and short men feel important. Crash the party. Bring the ugly. Bring the blood.'),
          L('you', 'A price means somebody thinks I\'m worth counting.'),
          L('V', 'It means they can spell your name and still can\'t fight. Mateo will die surrounded by people who couldn\'t save him and wouldn\'t, which is the family motto if the family ever told the truth once in their miserable fucking lives.'),
          L('you', 'You want the table empty.'),
          L('V', 'I want the bragging to stop. Bragging is a tell. This whole city telegraphs and then acts surprised when the punch lands, like they never saw a fight or a body or a bullet.')
        ],
        choices: [
          { label: 'Back to the job.', go: 'mission:current' },
          { label: 'Ugly enough.' }
        ]
      }),
      scene('v-more-s5a', {
        hidden: true, title: 'The Long Glass', where: 'V, ungentle',
        lines: [
          L('V', 'Silvio walked out of the reckoning through the kitchen like a rat with a catering budget. He\'s putting the price back up a thousand at a time. Nikki kept the glass on him.'),
          L('you', 'She waited.'),
          L('V', 'She waits until the shot means something. Rarer than loyalty and less annoying than you. Let her call the roof. She hasn\'t been wrong yet, which offends me professionally and personally and spiritually.'),
          L('you', 'And if she misses?'),
          L('V', 'Then we\'re having a shorter conversation and a longer funeral. She won\'t miss. Try to deserve the rifle, and don\'t stand in the one window she told you about, you beautiful idiot.')
        ],
        choices: [
          { label: 'Back to the job.', go: 'mission:current' },
          { label: 'Ugly enough.' }
        ]
      }),
      scene('v-more-s6', {
        hidden: true, title: 'Mr. Gray', where: 'V, ungentle',
        lines: [
          L('V', 'Someone\'s been feeding the cops our schedules. A fixer. Calls himself Mr. Gray, which is what you name yourself when your real name is Disappointment and your father was a filing cabinet.'),
          L('you', 'Hale?'),
          L('V', 'Hale takes cash and looks away. Gray takes cash and writes it down. Notes are how men like Doyle sleep at night. Find Gray before the next sweep and burn the handwriting and the hand that wrote it and the pen.'),
          L('you', 'Jess says a garage. Dahlia says a suburb account.'),
          L('V', 'Then both of them are earning their keep, unlike the last three people who promised me a quiet week. Quiet weeks are a lie sold by calendars and guys with clipboards and bad breath.')
        ],
        choices: [
          { label: 'Back to the job.', go: 'mission:current' },
          { label: 'Ugly enough.' }
        ]
      }),
      scene('v-more-s6a', {
        hidden: true, title: 'Clean Books', where: 'V, ungentle',
        lines: [
          L('V', 'Gray is ash. The woman who kept his numbers is alive and she kept copies, cause accountants think paper is immortality. They\'re wrong and they\'re stupid and they\'re persistent. She\'s got a detective on a retainer. How modern. How annoying.'),
          L('you', 'The Ledger.'),
          L('V', 'She likes the name. She shouldn\'t have liked the copies. Drop the detective where Hale don\'t have to file it. Hale\'s filing system is a grave with tabs and a bad attitude.'),
          L('you', 'Dahlia wants the columns stopped.'),
          L('V', 'Then let her close the book herself. I hire fixers so I don\'t have to pretend I enjoy arithmetic. Bring the quiet and leave the sermon and the receipt and the sigh.')
        ],
        choices: [
          { label: 'Back to the job.', go: 'mission:current' },
          { label: 'Ugly enough.' }
        ]
      }),
      scene('v-more-s7', {
        hidden: true, title: 'The Suburbs', where: 'V, ungentle',
        lines: [
          L('V', 'Syndicate sent Viktor. Runs the quiet money behind the hedges and thinks a lawn makes him untouchable. Rich streets still bleed. They just tip the stain and call it a landscaping fee.'),
          L('you', 'Prove the hedges wrong.'),
          L('V', 'His lawn service is three guns in coveralls. Real safe is in the garage, next to a car that\'s never seen a curb. Take the safe. Ruin the grass. I hate that grass with a passion I usually reserve for people and bad coffee.'),
          L('you', 'You hate a lawn.'),
          L('V', 'I hate people who mow their crimes into stripes and call it taste. Viktor meets the curb like everybody else. Tell him I said the hedges were tacky and the stripes were worse and his mother dresses him funny.')
        ],
        choices: [
          { label: 'Back to the job.', go: 'mission:current' },
          { label: 'Ugly enough.' }
        ]
      }),
      scene('v-more-s7a', {
        hidden: true, title: 'The Service Entrance', where: 'V, ungentle',
        lines: [
          L('V', 'Viktor is fertilizer and his cousin Pim still has a key to the service door. Dahlia wants that door shut before Doyle learns the address. I want it shut before I have to say the word hedges again. It\'s beneath me.'),
          L('you', 'A back way into the suburbs.'),
          L('V', 'And a back way out. Two guns, then Pim. The key comes home or it stays in the hedge with him. City Hall can knock. Knocking is free. A key is not, and neither is silence.')
        ],
        choices: [
          { label: 'Back to the job.', go: 'mission:current' },
          { label: 'Ugly enough.' }
        ]
      }),
      scene('v-more-s8', {
        hidden: true, title: 'City Hall', where: 'V, ungentle',
        lines: [
          L('V', 'Commissioner Doyle is coming for everything we built. A badge with SWAT on a leash is a crew that files overtime and bites. We hit him first, at City Hall, while he\'s still proud of his parking space and his pension and his prostate.'),
          L('you', 'That\'s a building full of cameras.'),
          L('V', 'Cameras love a commissioner until the commissioner stops moving. Hale won\'t stop him. Hale will survive him, which is Hale\'s only true religion and a cheap one with bad hymns.'),
          L('you', 'Maria says his men have been listening in the ward.'),
          L('V', 'Then the ward gets a lock and City Hall learns whose calls to take. Don\'t salute anything. Saluting is how this town got Doyle in the first place, and saluting is how they\'ll get the next one.')
        ],
        choices: [
          { label: 'Back to the job.', go: 'mission:current' },
          { label: 'Ugly enough.' }
        ]
      }),
      scene('v-more-s9', {
        hidden: true, title: 'La Viuda', where: 'V, ungentle',
        lines: [
          L('V', 'Cartel is sending La Viuda. She buried three crews and came here to bury a fourth. My hands aren\'t shaking. The coffee is shaking. Don\'t look at me like that. I don\'t admit shit.'),
          L('you', 'Your hands are shaking.'),
          L('V', 'I\'ve buried people too. I\'d prefer not to be next and I\'d prefer not to be narrated. She\'ll use the airport road if Nikki\'s right, and Nikki\'s usually right, which is intolerable and also why I keep her and also why I fear her.'),
          L('you', 'She doesn\'t get the city.'),
          L('V', 'She gets a hole. If you make a speech over it I\'ll climb in just to avoid the speech. One name left after her. All eyes on you, like the song says. Try to still be it and not a corpse with a nice obituary and a bad photo.')
        ],
        choices: [
          { label: 'Back to the job.', go: 'mission:current' },
          { label: 'Ugly enough.' }
        ]
      }),
      scene('v-more-s10', {
        hidden: true, title: 'The Chair', where: 'V, ungentle',
        lines: [
          L('V', 'I always answered to somebody. Don Salvatore\'s run this city from a dark room for decades, like a man afraid of his own name and his own shadow and his own dick. End him, or there\'s no city left to take and no name left to take it.'),
          L('you', 'You pointed me at everyone but him.'),
          L('V', 'I pointed you at the chair. If that feels like a trick, good. Tricks are how chairs change owners. Roxy\'ll ask if this is a setup. Tell her the guns are real even if I\'m not finished with the truth.'),
          L('you', 'You don\'t look like a man who\'s done.'),
          L('V', 'I look like a man who intends to drink your coffee tomorrow and complain about it. Salvatore falls. Then we talk about the rest, and you won\'t like the rest. Nobody does. That\'s why it works.')
        ],
        choices: [
          { label: 'Back to the job.', go: 'mission:current' },
          { label: 'Ugly enough.' }
        ]
      }),
      scene('v-more-s11', {
        hidden: true, title: 'What V Kept', where: 'V, ungentle',
        lines: [
          L('V', 'Salvatore paid for the first jobs. The corner. Vinny. I took the money and I pointed you. There. The confession. Try not to swoon, it\'s unbecoming and the floor is filthy and I just mopped it badly.'),
          L('you', 'You aimed me at your own boss.'),
          L('V', 'I aimed you at the chair. Aldo still thinks it passes by blood, which is a fairy tale for men who can\'t win a vote or a fight or an argument. He\'s coming with the old guard. They\'re old. That\'s the best thing I can say about them and the only thing.'),
          L('you', 'You don\'t give the orders anymore.'),
          L('V', 'Correct. I stand where you can see me, which is more honesty than this city\'s earned. Aldo dies, or he puts you in the ground I dug for Salvatore. I\'d prefer he dies. The ground was expensive and the digger charged me and complained and charged more for the complaint.')
        ],
        choices: [
          { label: 'Back to the job.', go: 'mission:current' },
          { label: 'Ugly enough.' }
        ]
      }),
      scene('v-more-s12', {
        hidden: true, title: 'The Table', where: 'V, ungentle',
        lines: [
          L('V', 'Hale, Goldie, and whoever\'s still stupid enough to love you are sitting down to count the city. The Remainder is crashing the room. Their spokesman calls himself the Chair. I hate a metaphor that can shoot and I hate a chair that can talk and I hate both.'),
          L('you', 'Apology later. Guns first.'),
          L('V', 'That\'s the first smart order you\'ve given that I didn\'t write for you. The Chair brought a SWAT ghost and a speech. End both. Speeches from men named after furniture don\'t deserve a second draft or a first draft or a draft of any kind.'),
          L('you', 'You came to watch.'),
          L('V', 'I came to see if the table holds when I\'m not the one holding it. If it does, I\'ll sit at the side and I\'ll still insult the coffee. That\'s the only apology I have. Take it before I spend it on somebody nicer and meaner and better.')
        ],
        choices: [
          { label: 'Back to the job.', go: 'mission:current' },
          { label: 'Ugly enough.' }
        ]
      }),
      scene('v-more-s13', {
        hidden: true, title: 'The Edition', where: 'V, ungentle',
        lines: [
          L('V', 'Edie\'s printing who runs New Carthage. Cousin Ruiz wants the Herald silent and the name buried with the presses. He thinks a dead paper is a quiet city. He hasn\'t met Edie. Or you. God help the ink and the idiot and the paper and the city.'),
          L('you', 'Print it. I\'m done being a rumor.'),
          L('V', 'Rumors were cheaper. A name in the morning edition means every idiot with a rifle learns to spell. Nikki\'s got the opposite roof. Jess has the dock. You\'ve got the part where you don\'t freeze for a photograph like a tourist and a dumbass.'),
          L('you', 'You asked her to bury it.'),
          L('V', 'I asked in the voice I use when I want to sound like a suggestion. She told me suggestions don\'t run a press. I almost respected it. Don\'t tell her. Respect goes to her head and her head is near a window and a rifle and a bad mood.')
        ],
        choices: [
          { label: 'Back to the job.', go: 'mission:current' },
          { label: 'Ugly enough.' }
        ]
      })
    ],

    roxy: [
      beat('r-beat-s1', 71, 'Roxy', 'After Tony', 's1', 'roxy', [
        L('Roxy', 'Tony\'s done counting and done with the little notebook. He swung like a comment section and you stepped inside it. I\'m almost impressed. I\'ll deny that in court, under oath, twice, and then I\'ll deny the court and the oath and the judge and the bailiff.'),
        L('you', 'You watched.'),
        L('Roxy', 'I watched him, not you. He thought the corner made him somebody. Corner just made him loud and dead. Don\'t get comfortable out there, {you}. Comfortable is how men start wearing cologne and talking about their brand and their feelings and their dick.')
      ]),
      beat('r-beat-s4', 77, 'Roxy', 'After Ironwood', 's4', 'roxy', [
        L('Roxy', 'Bishop preached and you ended the sermon with a busted nose and a quiet yard. Men like that always think the next girl\'ll be quieter. Wrong about me, wrong about you, dead about him. Three for three, like a bad free throw and a worse shooter and a worse man.'),
        L('you', 'Stay loud.'),
        L('Roxy', 'I was gonna. You don\'t get to assign my volume. You get to stand where the knife ain\'t and be grateful, like a dog with a spot by the fire and no opinions and no sense and no balls.')
      ]),
      beat('r-beat-s11', 87, 'Roxy', 'After the lie', 's11', 'roxy', [
        L('Roxy', 'V aimed you at his own boss and called it loyalty. I\'ve stayed through worse lies, but I charge interest now, and the interest is me saying it to his wrinkled face in front of everybody and not caring who cries and who leaves and who stays.'),
        L('you', 'The chair is mine. You\'re not a tool in his story.'),
        L('Roxy', 'Pretty. Get soft and I\'ll put a knife in the table between us so we both remember what this is. It ain\'t a book club. There\'s no snacks and nobody brings a casserole and nobody reads poetry, thank god and thank me and thank the knife.')
      ]),
      beat('r-beat-s13', 89, 'Roxy', 'After the edition', 's13', 'roxy', [
        L('Roxy', 'Your name\'s in the paper. Half the city\'ll mispronounce it and the other half\'ll try to shoot it. I\'ll be beside you, complaining the whole time, mostly about the price of coffee and your face and your dumb decisions and your worse aim.'),
        L('you', 'That\'s the job.'),
        L('Roxy', 'The job is not dying for a headline, it\'s making sure the headline was worth the bodies. Don\'t make me regret Seventh. I already regret the coffee and the coffee was yours and it was a crime against beans and against taste and against me.')
      ])
    ],

    vince: [
      beat('vince-beat-s2a', 74, 'Vince', 'After Wrench', 's2a', 'vince', [
        L('Vince', 'Wrench wanted the keys back in blood. You wanted a driver. I\'m still ugly, but I\'m a driver, so everybody wins except Wrench and his little yard shoes and his whole attitude and his worse face.'),
        L('you', 'You come home.'),
        L('Vince', 'That was the deal. Next time you point at a wall I drive through it and send you the bill. Walls are cheaper than funerals and a hell of a lot quieter than your cousin at Christmas and your mother at Thanksgiving and your ex at the door.')
      ]),
      beat('vince-beat-s3', 75, 'Vince', 'After the docks', 's3', 'vince', [
        L('Vince', 'Reyes floats. Routes are yours. I want the night runs, not a speech about the romance of the harbor. Harbors smell like fish, diesel, and bad decisions, and the bad decisions are usually the cargo and the romance is a lie.'),
        L('you', 'You\'ve got the wheel.'),
        L('Vince', 'Tell Jess if she\'s up top. I don\'t like surprises on a wet road and I don\'t like bosses who lie about the exit. You got one chance to not be that boss and it started five minutes ago, capisce, you dumb fuck?')
      ]),
      beat('vince-beat-s10', 86, 'Vince', 'After the chair', 's10', 'vince', [
        L('Vince', 'A king needs a driver who don\'t ask where the body goes. I asked once. You said V stays in the car where you can hear him. So the trunk stays empty. For now and for the moment and for the minute.'),
        L('you', 'Keep it empty.'),
        L('Vince', 'Empty trunks are how I sleep at night. If he lies again I\'ll measure him for the spare and put a blanket on him, like a gentleman. I\'m very good at measuring and the blanket\'s in the back. I planned ahead like a boy scout with a body bag and a conscience.')
      ])
    ],

    jess: [
      beat('jess-beat-s3', 75, 'Jess', 'After Reyes', 's3', 'jess', [
        L('Jess', 'I watched the handoff from the roof. Reyes counted the crates himself, like a man who don\'t trust math or people or his own dick. He was right not to trust the second one, and the first one, and the third one, and any of them.'),
        L('you', 'You called it.'),
        L('Jess', 'I call it, you don\'t improvise a hero speech on a dock. Heroes are a noise I can hear from a block away and the noise sounds like your shoes on purpose and it sounds stupid and it sounds dead.')
      ]),
      beat('jess-beat-s3a', 76, 'Jess', 'After Pell', 's3a', 'jess', [
        L('Jess', 'Pell thought a booth was invisibility. I got bad news about booths, roofs, and men who chew with the whole mouth while buying a city and pretending nobody sees them and nobody smells them and nobody hears them.'),
        L('you', 'The list?'),
        L('Jess', 'In my pocket and folded twice. There\'re more buyers. Not tonight. Tonight you get to feel clever, tomorrow you get to be shot at. Balance, like a bad diet and a worse plan and a worse life.')
      ]),
      beat('jess-beat-s6', 81, 'Jess', 'After Gray', 's6', 'jess', [
        L('Jess', 'Gray met a detective, not Hale. I watched the garage through a drainpipe for two hours and my knees are still suing me for damages and pain and suffering and a bad date and a worse boyfriend. Hale takes cash. Gray was writing your name in a book like a recipe with measurements and a bad ending.'),
        L('you', 'The book burned.'),
        L('Jess', 'Copies don\'t always burn, paper has cousins. If Dahlia\'s with us, ask her who still has the math. If she ain\'t, I\'ll keep standing on garages until my feet file a complaint and a lawsuit and a grievance.')
      ]),
      beat('jess-beat-s13', 89, 'Jess', 'After the edition', 's13', 'jess', [
        L('Jess', 'The whole city can look up and see you now. I hated being a secret for men like V, kept in a pocket with the dry cleaning slips and the condom wrappers and the parking tickets. A name in the paper is just another roof and another target and another way to die.'),
        L('you', 'Watch it with me.'),
        L('Jess', 'I was already going to. You noticing is the part I\'ll pretend was your idea, and then I\'ll wave at Nikki by accident and she\'ll hate it and threaten me again and I\'ll enjoy the threat and the wave and the accident.')
      ])
    ],

    marco: [
      beat('marco-beat-s4', 77, 'Marco', 'After Bishop', 's4', 'marco', [
        L('Marco', 'Bishop talked big while his boys were close. You took the boys first, that\'s the whole trick. Everything else is adjectives and I don\'t do adjectives, they\'re for people with smaller fists and bigger mouths and worse plans.'),
        L('you', 'You wanted in the room.'),
        L('Marco', 'I want in the room where the hitting is. Sit-downs make cowards feel tall, and I\'m already tall. It\'s disgusting how often I have to prove it with chairs around and guys who talk too much and hit too little.')
      ]),
      beat('marco-beat-s5', 79, 'Marco', 'After Mateo', 's5', 'marco', [
        L('Marco', 'Mateo died in a room full of people who couldn\'t save him and wouldn\'t stand up. Sit-downs. Funerals that start with chairs and free coffee and a guy checking his watch and a worse guy making a speech.'),
        L('you', 'The next one, you\'re in the room.'),
        L('Marco', 'Then it ain\'t a sit-down, it\'s a warning that can stand up and break a jaw. Maria\'ll stitch whoever I leave breathing and she\'ll scold me. I accept the scolding. I\'m brave and dumb, it\'s a combo and a bad one and a good one.')
      ]),
      beat('marco-beat-s11', 87, 'Marco', 'After V talks', 's11', 'marco', [
        L('Marco', 'If V lied, say it plain. I don\'t do riddles and I don\'t work for a man who aims his own people at a grave and then offers coffee like a waiter with a guilty face and a bad tip and a worse conscience and a worse mother.'),
        L('you', 'He lied about who paid. He doesn\'t give orders now.'),
        L('Marco', 'Plain enough. I stay. I don\'t drink with him. Maria can stitch him if you say he\'s ours. She don\'t have to like it. Neither do I. We\'re a joyful crew, allegedly, and the allegation is generous and the joy is a lie.')
      ])
    ],

    maria: [
      beat('maria-beat-s4a', 78, 'Maria', 'After the alley', 's4a', 'maria', [
        L('Maria', 'Crowe stopped smiling in the alley and the patients stayed inside. You did one thing right. I\'m writing it down, cause it may never happen again and I want it on the record and on the wall and on your stupid face.'),
        L('you', 'The ward stays a ward.'),
        L('Maria', 'It stays a ward if you stop treating your ribs like a suggestion. I patch you, I don\'t patch your excuses. V could learn that, and so could everyone with a gun and an opinion and no sense and no brain.')
      ]),
      beat('maria-beat-s8', 84, 'Maria', 'After Doyle', 's8', 'maria', [
        L('Maria', 'Doyle\'s men came through my ward dressed as patients and listened for your name. The badge is a souvenir. The listening don\'t stop cause you hung a piece of metal on a shelf, pendejo. It don\'t stop and it don\'t sleep and it don\'t quit.'),
        L('you', 'Lock the door.'),
        L('Maria', 'I lock it cause I decided to, not cause Hale keeps whatever you pay him to keep. Bleed on my floor tonight and I\'ll charge you double and insult you free of charge. It\'s a package deal and the package is heavy and the deal is final.')
      ]),
      beat('maria-beat-s11', 87, 'Maria', 'After the confession', 's11', 'maria', [
        L('Maria', 'I\'ll still stitch V. I won\'t drink with him. He spent your early blood like a line on a budget and budgets are for buildings, not people, and he don\'t know the difference and never did and never will and never could.'),
        L('you', 'Stitch him if I say he\'s still ours.'),
        L('Maria', 'That I can do. Don\'t ask me to call it forgiveness. Forgiveness is a story people tell so they can skip the stitches and the arguing and the bill. I don\'t skip bills and I don\'t skip stitches and I don\'t skip the arguing and I don\'t skip the insult.')
      ])
    ],

    nikki: [
      beat('nikki-beat-s5', 79, 'Nikki', 'After the sit-down', 's5', 'nikki', [
        L('Nikki', 'Mateo bragged to a room and left the west window open. I could see his chair from the roof, the chair was nicer than the speech. You went in anyway, cause you like rooms and you like risk and you like the sound of your own fucking voice.'),
        L('you', 'The shot was yours if you wanted it.'),
        L('Nikki', 'I take the shot when it means something. A brag ain\'t a reason. A price on your head is. Let the glass do the talking, your mouth has a quota and you\'re over it and have been for weeks and for months and for years.')
      ]),
      beat('nikki-beat-s5a', 80, 'Nikki', 'After Silvio', 's5a', 'nikki', [
        L('Nikki', 'Silvio left through the kitchen with a napkin still in his hand. I waited until the shot meant the price came down for good. He ain\'t spelling your name anymore, he ain\'t spelling anything, he ain\'t breathing and he ain\'t bragging.'),
        L('you', 'That was the last Santos who could spell it.'),
        L('Nikki', 'There\'s always another man who thinks he can spell. I\'ll be on the glass, you\'ll be in the way. Try to be a smaller way, you take up a lot of room for a man who keeps saying he\'s quiet and keeps being loud and keeps being wrong.')
      ]),
      beat('nikki-beat-s9', 85, 'Nikki', 'After La Viuda', 's9', 'nikki', [
        L('Nikki', 'I wanted the airport road. You took her up close, like a man who enjoys risk the way other people enjoy bread. It worked. I still wanted the shot. Both things are true, like a Wu-Tang cut and a bad day and a worse night.'),
        L('you', 'Next roof is yours if the range is true.'),
        L('Nikki', 'Edie\'s roof\'ll matter before this is done. Remember you said that. I remember everything, it ain\'t a gift, it\'s a weapon I keep oiled and fed and pointed at the next man who thinks he\'s clever and thinks he\'s fast and thinks he\'s safe.')
      ]),
      beat('nikki-beat-s13', 89, 'Nikki', 'Opposite the Herald', 's13', 'nikki', [
        L('Nikki', 'Ruiz liked the skyline. He ain\'t liking anything now except a lid. Edie owes this roof a quiet night and I\'m here to collect it with interest and a little list and a bad mood and a worse plan.'),
        L('you', 'No waving.'),
        L('Nikki', 'Good. A wave in a scope is an invitation. I decline invitations, I send receipts, and Jess is gonna wave anyway cause she can\'t help herself and it\'s a problem and it\'s a habit and it\'s a death wish.')
      ])
    ],

    dahlia: [
      beat('dahlia-beat-s6', 81, 'Dahlia', 'After Gray', 's6', 'dahlia', [
        L('Dahlia', 'Gray\'s money had a shape and I showed you the last three payments. Then you burned the man, which is a blunt way to balance a book. I respect blunt. I prefer totals, they\'re cleaner and quieter and better.'),
        L('you', 'The leak is plugged.'),
        L('Dahlia', 'The leak had a cousin with a pen. There\'s always a cousin with a pen. That\'s the whole history of this city, plus guns, plus your inability to read a column without sighing like a kettle and a baby and a bad boiler.')
      ]),
      beat('dahlia-beat-s7', 83, 'Dahlia', 'After Viktor', 's7', 'dahlia', [
        L('Dahlia', 'Viktor\'s lawn service was three guns in coveralls. The safe was in the garage as I said, cause rich men hide money where they hide the cars. It ain\'t subtle, and neither are you and neither is the plan and neither is the heist.'),
        L('you', 'The suburbs slipped.'),
        L('Dahlia', 'They slipped into your hand, which means new columns for me and new enemies with better shoes for you. Try not to track blood on the marble. Ms. Cho notices and invoices the noticing and the invoice is itemized and the itemization is cruel.')
      ]),
      beat('dahlia-beat-s8', 84, 'Dahlia', 'After City Hall', 's8', 'dahlia', [
        L('Dahlia', 'Doyle\'s office spent like a crew and filed like a church. The badge is a souvenir. The accounts are the body. I moved what we can use and Hale pretended not to watch, which is his art and his religion and his whole deal.'),
        L('you', 'We both eat.'),
        L('Dahlia', 'We eat if you stop treating cash like a mood. I tell you when a fixer\'s math is still warm and you listen. That\'s the arrangement. The arrangement is not a suggestion from a friend, it\'s a contract and a threat and a promise.')
      ]),
      beat('dahlia-beat-s12', 88, 'Dahlia', 'After the table', 's12', 'dahlia', [
        L('Dahlia', 'I set the chairs. Goldie counted. Hale sat at the end like a man hoping not to be introduced. The Chair didn\'t get a seat and took it personally on the way down, like furniture with a grudge and a gun and a bad attitude and a worse tailor.'),
        L('you', 'Leave them poorer.'),
        L('Dahlia', 'That was the plan before you said it out loud. Saying it out loud is your hobby. Mine is being correct. We\'re both insufferable and mine pays the light bill and yours pays for the bullets and the blood and the bad decisions.')
      ])
    ],

    hale: [
      beat('hale-beat-s6', 81, 'Hale', 'After Gray', 's6', null, [
        L('Hale', 'Gray had a badge in his pocket and it wasn\'t mine. If you think I wrote your schedule down you\'re paying the wrong sinner and you\'re bad at this, which is charming in a sad, expensive, stupid way and a worse way.'),
        L('you', 'You take cash to look away.'),
        L('Hale', 'I take cash to look away, I don\'t take notes. Notes get men like me killed by men like Doyle and I intend to die of something more original. Coffee, probably. Or you, which is looking likely and looking bad and looking soon.')
      ]),
      beat('hale-beat-s8', 84, 'Hale', 'After Doyle', 's8', null, [
        L('Hale', 'Doyle\'s a souvenir on your shelf. Some of this building\'s glad and none of us\'ll write the glad part down. Don\'t make me salute you, I salute a pension, not a nickname with a gun and a bad attitude and a worse haircut and a worse partner.'),
        L('you', 'You survive him. That was V\'s line and he charged me for it.'),
        L('Hale', 'V\'s right about survival and wrong about everything that makes it worth doing. You bought both halves of that. Try not to track commissioner all over my floor, I just had it mopped and the mop is expensive and the mopper is meaner.')
      ]),
      beat('hale-beat-s12', 88, 'Hale', 'After the table', 's12', null, [
        L('Hale', 'The Chair brought a SWAT ghost and a speech and left with neither. That saves me a report and costs me a night of sleep. Reports I can fake. Sleep I cannot. You owe me the sleep and the sleep is expensive and the interest is high.'),
        L('you', 'The report will be thin.'),
        L('Hale', 'Thin is how this town survives. Don\'t get thick, {you}. Thick is how Doyle ended up a paperweight with a parking space and a bad reputation and a worse ending and a closed casket and a sad wife and a sadder mistress.')
      ])
    ],

    goldie: [
      beat('g-beat-s2', 73, 'Goldie', 'After Vinny', 's2', null, [
        L('Goldie', 'Vinny\'s little book is a menu of people who thought a tracksuit was collateral. I\'ll buy one name. Not the whole diner. I got standards, a ceiling, and a neck I enjoy and intend to keep and intend to protect and intend to keep attached.'),
        L('you', 'The book stays mine unless I say otherwise.'),
        L('Goldie', 'Look at you, drawing a line with a straight face. Seventy cents still stands on everything else, and the rest is my cut. You already know that, you\'re just being tall about it and tall don\'t impress me and tall don\'t scare me and tall don\'t pay me.')
      ]),
      beat('g-beat-s6', 81, 'Goldie', 'After Gray', 's6', null, [
        L('Goldie', 'I moved a piece of Gray\'s cash once, before I knew it came with a leash. I don\'t repeat a leash. Leashes chafe and get people killed and I\'m not interested in any of those outcomes and none of those leashes.'),
        L('you', 'Your neck stays yours.'),
        L('Goldie', 'That\'s the nicest threat you\'ve managed all week, keep practicing. Fame makes fences poor or dead and I refuse both. I got coats to buy and a chair to sit in and a door that locks and a cat that don\'t ask questions and a dog that don\'t bark.')
      ]),
      beat('g-beat-s13', 89, 'Goldie', 'After the edition', 's13', null, [
        L('Goldie', 'Your name\'s in ink and prices go up when a name\'s famous. I\'m raising mine a polite amount. Politely rude, which is the same thing with a smile and better teeth and a worse disposition and a sharper knife.'),
        L('you', 'Charge what the name\'s worth.'),
        L('Goldie', 'The name\'s worth a headache and a nicer coat. You can still fence here, {you}. You just can\'t pretend we\'re poor. Poverty was a costume and it was always short in the arm and tight in the shoulder and it smelled like piss and regret.')
      ])
    ],

    marlow: [
      beat('m-beat-s3', 75, 'Marlow', 'After Reyes', 's3', null, [
        L('Marlow', 'Reyes floats. The pier answers to you. I want a cut of the quiet, not a cut of the speech. Speeches don\'t fuel a winch and they don\'t keep a hull off a pylon and they don\'t pay my bar tab and they don\'t pay my ex.'),
        L('you', 'Boring pays.'),
        L('Marlow', 'Boring is the whole product. Jess sees the roof, Vince takes the road, I want the water to stay water and not a metaphor. This city\'s got enough metaphors and they\'re all armed and annoying and full of shit and full of themselves.')
      ]),
      beat('m-beat-s9', 85, 'Marlow', 'Cartel tide', 's9', null, [
        L('Marlow', 'La Viuda\'s boats turned around. The ones that didn\'t are scrap with opinions. Don\'t let the next cousin rent my slip with a smile. Smiles are how I got Reyes and I\'m still rinsing him off the pylons and the pylons are still sticky and still smelly.'),
        L('you', 'If Ruiz asks, you never had a slip.'),
        L('Marlow', 'I can forget a dock. I can\'t forget a gun in a visitor\'s belt. Send Nikki if you got her, roofs work on water. So does drowning, but drowning is Reyes\'s hobby now and he\'s welcome to it and the fish are welcome to him and the tide is welcome to both.')
      ]),
      beat('m-beat-s11', 87, 'Marlow', 'After Aldo', 's11', null, [
        L('Marlow', 'Aldo\'s people asked who you sleep near. I charged them and told them nothing, which is my love language and my whole personality and my whole deal. Then you stopped them. Less profitable and more alive. I\'ll allow it, grudgingly and with a sigh and a bad mood.'),
        L('you', 'Find me. Not V.'),
        L('Marlow', 'V was harder to find, that used to be a compliment. Now it\'s a warning label with legs. You\'re easy to find, {you}. Try to make that a good idea and not a funeral with catering and a sad band and a worse eulogy and a closed casket.')
      ])
    ],

    edie: [
      beat('e-beat-s8', 84, 'Edie', 'After City Hall', 's8', null, [
        L('Edie', 'Doyle\'s a headline that writes itself, which is lucky, most of this city can\'t spell and the ones who can lie about it. I want one line from you that ain\'t V\'s. The city can smell a handler\'s grammar like bad cologne and worse breath and a worse suit.'),
        L('you', 'You want a quote, or a corpse.'),
        L('Edie', 'I want to know if the person holding that souvenir can speak without lying in whole sentences. Both, if I\'m honest. Honesty\'s my vice, don\'t tell the other reporters, they think I\'m mean for sport and they\'re half right and half wrong and half dead.')
      ]),
      beat('e-beat-s10', 86, 'Edie', 'Before the roof', 's10', null, [
        L('Edie', 'They\'re coming for the presses. A cousin with a cartel smile and two men who don\'t read. If you want your name in the morning, the building has to be standing tonight. I don\'t print from a crater, the font is wrong and the ink is worse and the crater is worse still.'),
        L('you', 'Hold the edition.'),
        L('Edie', 'I hold it until you give me a reason to spend it. V\'ll suggest I bury you. Suggestions ain\'t an editor. You\'re barely a source. Be a better one and bring a broom and a better attitude and a worse enemy and a better friend.')
      ]),
      beat('e-beat-s13', 89, 'Edie', 'The morning edition', 's13', null, [
        L('Edie', 'I printed your name. The city can choke on it or learn to say it. I don\'t pick the readers, I pick the type, and the type went in before breakfast with my hands still shaking and my flask still empty and my mood still worse and my editor still worse.'),
        L('you', 'If he asks again, send him to me.'),
        L('Edie', 'I send him with a copy and a bill. Fame is a weapon that don\'t know whose hand it\'s in, {you}. Try not to cut the press, we\'re the only adults in your scrapbook and the only ones who spell your name right and the only ones who care and the only ones who print.')
      ])
    ],

    dizzy: [
      beat('d-beat-s1', 71, 'Dizzy', 'After Tony', 's1', null, [
        L('Dizzy', 'Kings went quiet on this block. Tony won\'t be counting, which is a mercy for arithmetic and for the rest of us and for the block. The rhythm changed, it didn\'t stop, and the customers didn\'t either, like water around a dead fish and a dead king.'),
        L('you', 'If Spike leans on the sellers, you tell me.'),
        L('Dizzy', 'I tell whoever\'s close enough to swing. Don\'t be far and don\'t be proud. Pride blocks the sidewalk and the sidewalk is my office. I even sweep it, which is more than the city does and more than the king does and more than the cops do.')
      ]),
      beat('d-beat-s7', 83, 'Dizzy', 'Suburb money', 's7', null, [
        L('Dizzy', 'Suburb money\'s walking down here in clean shoes asking for product like it\'s a reservation at a place with a view. Viktor\'s people, or the sad part of what\'s left of the hedge set and their little sweaters and their big dogs and their worse wives.'),
        L('you', 'Same corner price. Crowns don\'t get a friends-and-family rate.'),
        L('Dizzy', 'Look at you, almost a local. Don\'t pave this spot and call it a legacy. Legacies are what dead men leave behind when the product runs out and the shoes get clean and the block gets a plaque and the plaque is ugly and the pigeons are worse.')
      ]),
      beat('d-beat-s10', 86, 'Dizzy', 'The same corner', 's10', null, [
        L('Dizzy', 'People say king now. I still say the corner, quietly, when the customers ain\'t looking. You can have both if you don\'t put a plaque up. Plaques are how blocks die of embarrassment and pigeons and piss and bad memories and worse tourists.'),
        L('you', 'The corner stays a corner.'),
        L('Dizzy', 'Then we ain\'t enemies. Buy something or move, {you}. You\'re blocking the rhythm and your crown don\'t pay my rent, the rhythm does, and the rhythm is rude and reliable and doesn\'t make speeches and doesn\'t lie and doesn\'t die and doesn\'t care.')
      ])
    ],

    lefty: [
      beat('l-beat-s4', 77, 'Lefty', 'After Bishop', 's4', null, [
        L('Lefty', 'Bishop\'s boys are off my table and the felt\'s lighter. The drinks are the same, watered, like always. It\'s how a room stays a room and not a morgue with coasters and a bad smell and a worse clientele.'),
        L('you', 'If Ironwood comes to mourn, water them and send them home.'),
        L('Lefty', 'I was gonna. Mourning\'s bad for the take and these men mourn like they\'re owed a parade and a drum and a little speech and a free round and a handjob and I don\'t do any of those and I don\'t do free rounds and I don\'t do handjobs.')
      ]),
      beat('l-beat-s10', 86, 'Lefty', 'A challenge', 's10', null, [
        L('Lefty', 'The Shark wants a game with the king. I told him to bring more than pride. Pride don\'t pay the light bill and yours has a body count now, which makes it worse for everybody fun and every bookie in the back and every bet in the book and every drink in the bar.'),
        L('you', 'If I sit, I sit as myself. Not as V\'s story.'),
        L('Lefty', 'Good. The table hates a ghost and a cheat, in that order. Come by when you want to lose honestly, {you}, or win dishonestly. I get paid either way and I sleep like a man who waters the whiskey and doesn\'t apologize and doesn\'t dream and doesn\'t care.')
      ])
    ],

    beatcop: [
      beat('b-beat-s8', 84, 'Beat cop', 'After Doyle', 's8', null, [
        L('Beat cop', 'Doyle\'s gone. Some of us are glad, none of us are writing it down. Don\'t make me salute you, I salute a route and a pension, not a nickname with a gun and a jacket and a bad attitude and a worse haircut and a worse partner.'),
        L('you', 'Hale still has the desk.'),
        L('Beat cop', 'Hale\'s got whatever the night leaves him and a chair that leans. I got eight blocks and a pen that works. Stay off my route when you\'re loud, loud gets me paperwork and the sergeant gets loud back and the wife gets louder and the cat leaves and the dog bites.')
      ]),
      beat('b-beat-s12', 88, 'Beat cop', 'After the sit-down', 's12', null, [
        L('Beat cop', 'Hale says the table held. I say keep walking. A SWAT ghost in a back room is still my problem when the report lands, and the report always lands on the guy who can spell and the guy who didn\'t run and the guy who didn\'t die.'),
        L('you', 'The report will be thin.'),
        L('Beat cop', 'Thin is how this town survives. Don\'t get thick, {you}. Thick is a commissioner and we just buried one of those. The shelf is full and the shelf leans and the sergeant reads and the wife sighs and the cat don\'t care and the dog don\'t bark.')
      ])
    ],

    sal: [
      beat('sal-beat-s1', 71, 'Sal', 'After Tony', 's1', null, [
        L('Sal', 'Tony complained about the onions and then became a lesson. I told him picky men make loud corpses, he thought it was a joke. The grill wasn\'t joking and neither was the mustard or the health inspector or the morgue.'),
        L('you', 'Save me one that\'s not a metaphor.'),
        L('Sal', 'Five, if your hands are steady. King eats free once, later, if you live. Until then you pay like everybody else. Crowns don\'t get a condiment discount, this is a business and not a church and not a charity and not a favor.')
      ]),
      beat('sal-beat-s10', 86, 'Sal', 'The grill', 's10', null, [
        L('Sal', 'King eats free once. Then it\'s five again. I run a grill, not a coronation, and the bench outside is not a throne, it\'s a bench with a nail in it and a view of the street and the pigeons and the piss and the bad parking.'),
        L('you', 'I\'ll tell her.'),
        L('Sal', 'Tell her I still got the scar from the last debate about relish. You\'re the king of a city that argues about relish. Try to deserve even that. It\'s a low bar and you trip on low bars and blame the bar and the bar don\'t care and the bar don\'t move.')
      ])
    ],

    anton: [
      beat('an-beat-s5', 79, 'Anton', 'After Santos', 's5', null, [
        L('Anton', 'Santos colors are last season. I pulled them off the model this morning and he looked relieved, like a man out of a cast and a bad marriage and a worse mortgage. Mateo can be buried in something less ambitious. Ambition in a dead man\'s lapel is just clutter and bad taste and a worse tailor.'),
        L('you', 'Dress the living.'),
        L('Anton', 'You\'re getting taste, how alarming. {you} might even survive a fitting if you stop walking in dressed like a warrant with pockets and an opinion and a shirt that\'s given up on itself and on you and on the whole industry.')
      ]),
      beat('an-beat-s10', 86, 'Anton', 'After the chair', 's10', null, [
        L('Anton', 'A king who dresses like a corner is a punchline. I can fix the punchline. The posture says you still expect to be shot, which is honest and terrible for the drape and the silhouette and the whole look and the whole man.'),
        L('you', 'Make it look like I meant it.'),
        L('Anton', 'Intention is expensive and so is silk. Pay for one and I fake the other. Don\'t wear a dead crew\'s palette in my shop. I got a reputation and it\'s meaner than yours, and better cut and better pressed and better ironed and better kept.')
      ])
    ],

    nix: [
      beat('nix-beat-s3', 75, 'Nix', 'After the pier', 's3', null, [
        L('Nix', 'Reyes ain\'t watching the water anymore. If you are, say so to the crews that still flinch at his name. They work cleaner. Fear is a schedule and you\'re the new one, so don\'t be late and don\'t be weak and don\'t be stupid.'),
        L('you', 'Tell them the pier has a new count.'),
        L('Nix', 'I tell them once. After that they watch you walk it, {you}. Water don\'t take a bribe, it just kills you for free. It\'s the only honest deal left in this city and the only one that keeps its word and the only one that don\'t charge interest.')
      ]),
      beat('nix-beat-s5a', 80, 'Nix', 'After Silvio', 's5a', null, [
        L('Nix', 'Silvio\'s people are shopping for a new price and a new crate. I don\'t sell warnings, I sell endings and things that fit in a box. If your name\'s on a crate I want cash before I want your feelings and before I want your story and before I want your bullshit.'),
        L('you', 'No names.'),
        L('Nix', 'That\'s the rule you keep forgetting in public. Say it in here where it counts. Out there you can be a headline, in here you\'re a transaction, and transactions don\'t monologue and don\'t cry and don\'t lie and don\'t die.')
      ])
    ],

    rico: [
      beat('rico-beat-s2a', 74, 'Rico', 'After the yard', 's2a', null, [
        L('Rico', 'Wrench is done arguing about keys. The shell still has five bolts and the same bad mood. Torch the white one. Heroes who rush a shell end up part of it and I don\'t pay overtime to scrape heroes off a frame and off a wall and off a floor.'),
        L('you', 'I\'m not rushing.'),
        L('Rico', 'You say that with your whole chest, which is how I know you rush. Slow down. Metal don\'t care about your narrative. The narrative is why the Kings keep dying confused and owing money and owing me and owing everybody and owing the bank.')
      ]),
      beat('rico-beat-s4', 77, 'Rico', 'After Bishop', 's4', null, [
        L('Rico', 'Ironwood steel was Bishop\'s sermon and now it\'s just steel. Better. Metal shouldn\'t have politics, people got enough and theirs are embarrassing and loud and come with a newsletter and a bad attitude and a worse subscription.'),
        L('you', 'If his boys come for the stock, send them uphill.'),
        L('Rico', 'You\'re uphill now, congratulations, I think. Don\'t make me explain a torch to a mourner, mourners grab. It ain\'t a debate, {you}, it\'s physics and physics is meaner than you and doesn\'t take feedback and doesn\'t take complaints and doesn\'t take shit.')
      ])
    ],

    vega: [
      beat('vega-beat-s1', 71, 'Coach Vega', 'The bag', 's1', null, [
        L('Coach Vega', 'Tony telegraphed. That\'s why we speak of him in the past tense if you done the work, and in the future tense if you ain\'t. The bag don\'t care what your name is. The bag has beaten better and the bag is undefeated and the bag don\'t care and the bag don\'t lose.'),
        L('you', 'I\'m still swinging.'),
        L('Coach Vega', 'Then the points on the board ain\'t jewelry. Spend them before a real fight spends you, {you}. Your mouth is not a combo, stop leading with it. Hands up, jaw shut, that\'s the whole religion and the whole sermon and the whole point.')
      ]),
      beat('vega-beat-s4', 77, 'Coach Vega', 'After Ironwood', 's4', null, [
        L('Coach Vega', 'Bishop thought size was a strategy. You took the boys first. That\'s a combo, even if you did it ugly. Ugly and correct beats pretty and dead. Remember that next time you pose for the paper and the camera and the obituary and the mugshot.'),
        L('you', 'The yard is quiet.'),
        L('Coach Vega', 'Quiet is not trained. Hit the bag until your shoulders file a complaint. Learn from the people still swinging and not from the speeches of men who are now fertilizer with good posture and a nice tombstone and a worse epitaph.')
      ])
    ],

    marla: [
      beat('marla-beat-s3', 75, 'Marla', 'Your crane', 's3', null, [
        L('Marla', 'The hook is yours now. Don\'t drop it on my crew to prove a point to a dead captain. Reyes timed this yard like he owned the crane. He owns the harbor floor. Try not to join him, the paperwork is mine and the paperwork is long and the paperwork is worse than the drowning.'),
        L('you', 'Your people stay clear. The work stays paid.'),
        L('Marla', 'Then we get along. Vince can park off my lines, I got enough heroes in cars. Heroes miss the strap, hit the truck and then want a story and a hug and a bandage and a handjob. The story is, you missed. Pay the night rate or get off my dock and get off my hook and get off my nerves.')
      ]),
      beat('marla-beat-s4a', 78, 'Marla', 'After the ward', 's4a', null, [
        L('Marla', 'Crowe\'s people were shaking a hospital like it was a till. If any of them come through my yard looking for a cut, I introduce them to the hook and then to a form. The form is shorter and the hook is faster and the hook is meaner.'),
        L('you', 'Send trouble uphill.'),
        L('Marla', 'You\'re uphill, enjoy the view and the liability. My crew is not a soft place to land a mistake. Timing is the wage, hearing is cheap, and you do a lot of hearing and not enough timing and not enough paying and not enough leaving.')
      ])
    ],

    dee: [
      beat('dee-beat-s3', 75, 'Dee', 'After the docks', 's3', null, [
        L('Dee', 'The docks need a van that don\'t stall and a coupe that don\'t announce itself to every badge Hale failed to pay. Quiet is extra and leaving is the whole product. Don\'t cheap out on leaving, cheap leaving is a coffin with a gear shift and a worse transmission.'),
        L('you', 'Build for quiet and for gone.'),
        L('Dee', 'Vince likes a confession on wheels, I like him alive at the end of the block. Different tastes, I can tune either one. I can\'t tune your judgment, that costs more than the Ghost Widebody and you\'ll wreck it anyway and then cry about it and then blame me.')
      ]),
      beat('dee-beat-s10', 86, 'Dee', 'After the chair', 's10', null, [
        L('Dee', 'A king in a Rustbucket is a joke the whole ward can see. Upgrade, or own the joke so hard the joke gets scared and leaves. I sell both. The joke is cheaper, the coupe is honest and the coupe is faster and the coupe don\'t laugh.'),
        L('you', 'Show me what leaves.'),
        L('Dee', 'Everything on the peg leaves, some of it leaves you stranded. You don\'t want stranded when Ruiz is pricing your obituary. Buy the exit, {you}. The exit is the only luxury that matters and the only one that lasts and the only one that saves your ass.')
      ])
    ],

    lola: [
      scene('lola-rail', {
        rank: 1, title: 'Lola', where: 'The rail',
        lines: [
          L('Lola', 'The song is the conversation. Your mouth is not invited unless it\'s buying, and even then it should be brief, like a doctor visit, with the same fear and the same bill and the same bad news.'),
          L('you', 'I can be brief.'),
          L('Lola', 'You say that like a man who never met himself. Hands on your side of the rail. I\'ve stabbed people for less and bored people for longer. Boredom is the worse crime and the more common one and the more punishable one.')
        ],
        choices: [
          { label: 'Buy a drink instead.', go: 'lola-drink' },
          { label: 'I\'ll keep my hands.' }
        ]
      }),
      scene('lola-drink', {
        hidden: true, title: 'Lola', where: 'The rail',
        lines: [
          L('Lola', 'The bar is behind you, genius. I am not the menu. The menu has prices. I have standards, which is a kind of price you can\'t cover by staring at it and hoping and praying and wishing and being a dumbass.'),
          L('you', 'Fair.'),
          L('Lola', 'Fair ain\'t the word. The word is pay, or leave, or dance like you mean it. Right now you look like a man waiting for permission to stand in his own shoes and the shoes are ugly and the man is uglier and the permission is denied.')
        ],
        choices: [{ label: 'Back off the rail.' }]
      })
    ],

    rae: [
      scene('rae-rail', {
        rank: 1, title: 'Rae', where: 'Center stage',
        lines: [
          L('Rae', 'Eyes up. Hands on your side of the rail or I start charging for the view, and the view is generous tonight, so watch it and watch yourself and watch your hands and watch your mouth.'),
          L('you', 'I came in for the noise.'),
          L('Rae', 'The noise is the point and you\'re the interruption. If your partner\'s with you, tell them the same rule. Two of you staring ain\'t co-op, it\'s a complaint waiting for a bouncer and a bad review and a worse night.')
        ],
        choices: [
          { label: 'What is the rule, exactly?', go: 'rae-rule' },
          { label: 'Eyes up. Hands home.' }
        ]
      }),
      scene('rae-rule', {
        hidden: true, title: 'Rae', where: 'Center stage',
        lines: [
          L('Rae', 'Simple, which is why you\'ll forget it. You don\'t touch what you didn\'t pay to touch. You don\'t pitch me a story. You don\'t ask if the song is about you. It ain\'t. Nothing in this room is about you except the exit and the bill.'),
          L('you', 'Understood.'),
          L('Rae', 'You say understood like Doyle said reform. I believe the hands. The mouth already spent its credibility on the way in and it ain\'t getting it back, it\'s spent and it\'s gone and it\'s dead and it\'s buried.')
        ],
        choices: [{ label: 'Hands stay home.' }]
      })
    ],

    noor: [
      scene('noor-rail', {
        rank: 1, title: 'Noor', where: 'The far pole',
        lines: [
          L('Noor', 'Buy a drink or keep walking. I\'ve seen that look all night. It needs a glass and less of my time, in that order and with a sense of urgency and a sense of shame and a sense of direction.'),
          L('you', 'I can pay.'),
          L('Noor', 'Paying is the minimum, like pants. You ain\'t interesting cause the paper might print you, Edie prints potholes too and they\'re more interesting than your face and your story and your shoes and your whole deal.')
        ],
        choices: [
          { label: 'One question.', go: 'noor-q' },
          { label: 'I\'ll buy the drink.' }
        ]
      }),
      scene('noor-q', {
        hidden: true, title: 'Noor', where: 'The far pole',
        lines: [
          L('Noor', 'One question, then you go to the bar like a person raised indoors and not in a barn and not in a ditch and not in a dumpster.'),
          L('you', 'Who actually runs the room?'),
          L('Noor', 'Madam Joy runs the light. The stage runs the money. You run your mouth. Only one of those is good at the job and it ain\'t you and it ain\'t the mouth. Question spent. Go be furniture somewhere prettier and quieter and dumber.')
        ],
        choices: [{ label: 'Question spent.' }]
      })
    ],

    porter: [
      scene('porter-line', {
        rank: 1, title: 'Porter', where: 'Downtown',
        lines: [
          L('Porter', 'Downtown is a dress code with a body count. You cleared level ten, so the gate let a rumor in. Don\'t touch the marble, Ms. Cho counts fingerprints and the count is short by nine already, pendejo, and the tenth is you.'),
          L('you', 'I am just walking.'),
          L('Porter', 'Walking is how ward rats case a block. If you\'re here for Helvetia, Laurent\'ll smell the ward on your wallet. If you\'re here for trouble, Caliber sells it cleaner than Mike. Mike sells trouble that jams. Welcome, I suppose. Wipe both shoes, I can see the pier on the left one and the bullshit on the right.')
        ],
        choices: [{ label: 'I\'ll wipe them.' }]
      })
    ],

    celine: [
      scene('celine-line', {
        rank: 1, title: 'Celine', where: 'Downtown',
        lines: [
          L('Celine', 'The ward called, it wants its shoes back. You brought the shoes and a reputation. A reputation ain\'t an invitation, it ain\'t even a napkin, it\'s a warning with laces and a bad sole and a worse smell.'),
          L('you', 'I did not ask for an invitation.'),
          L('Celine', 'That\'s the problem with kings, they think a headline is a key. Colette\'ll take your money, Vale\'ll take your measurements, I take nothing cause you ain\'t offered anything I can\'t buy quieter and cheaper and better. Move, you\'re blocking a woman with somewhere to be and better shoes and a worse mood.')
        ],
        choices: [{ label: 'Move along.' }]
      })
    ],

    marcus: [
      scene('marcus-line', {
        rank: 1, title: 'Marcus', where: 'Downtown',
        lines: [
          L('Marcus', 'If you\'re here for culture, the culture is money. Try to keep up. The Velvet Room is for people who can sit still, and you look like a warrant that learned to wear a coat and stand up straight and pretend it has taste.'),
          L('you', 'I sit when the job is sitting.'),
          L('Marcus', 'The job downtown is pretending you was never anywhere else. Hale can teach that, he\'s a master and he charges. Everybody here charges. The free thing is my opinion and you ain\'t gonna like the rest of it. Good. Discomfort builds character, you need a whole subdivision and a permit and a worse attitude and a better tailor.')
        ],
        choices: [{ label: 'Opinion received.' }]
      })
    ]
  };

  function addPair(id, title, where, roasts) {
    if (!EXTRA[id]) EXTRA[id] = [];
    shitPair(id, title, where, roasts).forEach(function (sc) { EXTRA[id].push(sc); });
  }

  addPair('v', 'V', 'The den', [
    { you: 'You pour coffee like the cup\'s the only thing in this city that listens to you. It is, and it looks sick of the job and sick of you and sick of the smell and sick of the coat.', them: 'The cup don\'t talk back. You do, all day, like a man getting paid by the word and the word is bullshit. Sit down before it goes cold and quit quoting Goodfellas like you wrote the thing and lived it and died for it. You watched it on a tape and the tape was a copy and the copy was a bootleg.' },
    { you: 'That coat sat through every bad call you ever made. It\'s a witness, V. A tired old witness with a dead man\'s funeral in the lining and a stain on the lapel and a worse stain on the collar and a worse stain on the crotch.', them: 'The coat\'s older than your hustle and warmer than your personality. Shut up and drink. Don\'t spill on the witness, it\'s the only one still talking to me and the only one that doesn\'t lie and the only one that doesn\'t leave and the only one that doesn\'t cheat.' },
    { you: 'Twenty years in and you still get wet over a corner. That\'s bragging about the free bread, V. Free bread and a little speech and a bad attitude and a worse coffee.', them: 'The bread fed people before your name meant anything and it\'ll feed them after. Talk to me when your mouth does something besides run. Say hello to my little friend, it\'s the coffee and it\'s cold and it\'s done with you and so am I and so is the bread and so is the corner.' },
    { you: 'You preach loyalty with somebody else\'s money in your mouth. That ain\'t a boss, that\'s a middle manager with a gun and a decent chair and a worse plan and a worse prostate.', them: 'A middle manager dragged you out the dirt and put you in the chair, so mind how you talk to middle management. As far back as I can remember I always wanted a crew that could count past Tuesday, and I\'m still looking and the crew is still short and the Tuesday is still far.' },
    { you: 'You say family like a credit card. Family, family, family. My uncle says family too, right before he borrows something and forgets and then cries about it and then borrows more and then cries more.', them: 'Your uncle don\'t pay wages. Family is who shows up when the cops come and the money don\'t. Leave the gun, take the coffee, and stop crying on my rug, the rug\'s older than your grief and it\'s seen worse and it\'s seen more and it\'s seen everybody and it\'s seen your uncle too and he still owes it money.' },
    { you: 'You still got that walk. Chest out, hat on, like the sidewalk owes you an apology and a pension. Mafia-ass grandpa with a limp and a story and a worse ending.', them: 'The walk kept me breathing while you were still in a school chair learning to spell your own name wrong. Sit down, shut up, let the grown man drink his coffee. You\'re a funny guy. Funny how, like a clown? I\'m here to amuse you? I amuse you, I make you laugh, I\'m here to fucking amuse you? What\'s so funny about me?' }
  ]);

  addPair('roxy', 'Roxy', 'At your shoulder', [
    { you: 'You swing that knife like it owes you money. Half the girls on Seventh carry bigger steel and half of them can throw it straight and the other half can throw it better and farther and harder.', them: 'Half of them are under the specials board, big man. Say the next thing with your chest, your hands are shaking from here and it\'s embarrassing us both and the knife and the block and the whole fucking city.' },
    { you: 'You check that door every eight seconds. It ain\'t going nowhere, it\'s a door. Get your paranoia a hobby and a leash and a treat and a nap and a pill.', them: 'The door is how I ain\'t in a bag tonight. You get shot at one time and start talking like a veteran with a pension and a story. Relax, hero, you bleed like everybody and you cry like it\'s a talent and a hobby and a career and a calling.' },
    { you: 'Spike had you crying behind that diner. Him and you both, a couple of shakes with legs and bad luck and worse aim and worse bladders.', them: 'Spike\'s a stain on the specials board and you\'re up here doing stand-up. Funny don\'t stop a blade, {you}. Get closer and find out, I dare you, I double dare you, motherfucker, I triple dog dare you and the dog is mean and the dog bites and the dog don\'t miss.' },
    { you: 'You talk loyal all night and count exits the whole time. Pick one, Roxy, or somebody picks it for you and it ain\'t the one you want and it ain\'t the one you like and it ain\'t the one you love.', them: 'I count exits cause of guys like you. The ones who show up on time and leave in somebody else\'s jacket. The minute I stop counting is the minute you start losing people and I start counting bodies and I start counting tears and I start counting everything.' },
    { you: 'You got a mouth like a knife fight and a coffee order like a divorce lawyer. Two sugars, no foam, no joy, no taste, no soul, no nothing.', them: 'The coffee\'s the only sweet thing down here, so yeah, I take it personal. You drink mud and call it character. That\'s why your face does that at six in the morning and nobody wants to see it and nobody wants to be it and nobody wants to fuck it.' },
    { you: 'You\'re the toughest thing on Seventh and you still hold that knife like a girl who just got it for Christmas. Guard your grip, darling, before you cut yourself and cry about it and bleed on the rug.', them: 'Darling? Say it again and I\'ll show you the grip up close and personal. Rakim said it best, ain\'t no joke. Move, you\'re in my light and my light\'s the only nice thing I got and the only nice thing I keep and the only nice thing I like and the only nice thing I want.' }
  ]);

  addPair('vince', 'Vince', 'The wheel', [
    { you: 'You drive like the curb is your girl and you\'re still mad at her from last week and the week before that and the week before that and the week before that.', them: 'The curb never bought me dinner and never pointed at the right street. Sit back and let the grown-up work, boss, and quit backseat driving like my mother and my ex and my worse teacher and my worse priest.' },
    { you: 'That car smells like a bad decision with a payment plan. There\'s hope in here, Vince, and hope smells like old fries and regret and a worse future.', them: 'Hope got us out of three counties while you ate the fries and complained. The car starts on the first turn, which is more than your plans do. Fuhgeddaboudit, I\'m working here and you\'re eating and talking and both are bad and both are worse.' },
    { you: 'Three exits, one sign, and you read it like a menu in a language you don\'t speak. With a finger. Out loud. Like a tourist and a dumb tourist at that and a worse tourist after that.', them: 'You change the address halfway down the block and holler like the map lied. Free advice: point first, complain second, and hold something that ain\'t my headrest and ain\'t my patience and ain\'t my good mood and ain\'t my anything.' },
    { you: 'You say I got you and we end up at the same laundromat twice in a week. That ain\'t driving, that\'s sightseeing with a fare and a bad attitude and a worse guide.', them: 'We got out both times with the money and the same four tires. You want scenery, take the bus. You want to live, belt up and stop gasping at corners like it\'s your first time in a car and your first time alive and your first time everything.' },
    { you: 'Ten and two, like a driving instructor\'s watching through the window. Relax, Vince, nobody\'s grading you and nobody cares and nobody\'s watching.', them: 'Ten and two is why your ribs still line up. Dom in that movie drove with one elbow and a cigarette and still ate a tree. I like my teeth where they are and I like my face the way it is, which is ugly but mine and mine alone and mine forever.' },
    { you: 'That tape has one side and it\'s been the same side since Tuesday. You a driver or a DJ with a grudge and a bad ear and a worse collection?', them: 'It\'s a good tape and you don\'t get a vote from the passenger seat. Next time bring your own, and bring one that ain\'t just a man crying over a synth and a bad breakup and a worse chorus and a worse bridge and a worse fade-out.' }
  ]);

  addPair('jess', 'Jess', 'The roof', [
    { you: 'You hide on a roof and call it a career. Pigeons do the same job and they don\'t ask for a cut or a windbreaker or a performance review or a raise or a blowjob.', them: 'Pigeons don\'t call you a block out. You walk like a shopping cart with a limp. Tie the shoes and let me see them once before dark, and I mean once, not twice, not three times, once, just once, one time, a single time.' },
    { you: 'Every time you whisper abort there\'s a little joy in that voice. Somebody enjoys ruining the night and it\'s you and it\'s obvious and it\'s loud and it\'s constant.', them: 'Joy is a big word. Relief is closer. Relief that you finally stopped strolling into the open like a tourist from Ohio with a camera and a death wish and a worse hat and a worse everything.' },
    { you: 'You watch the whole street and still miss the joke, and the joke is you up there freezing in a good coat like a rent-a-cop with a view and a bad attitude.', them: 'I miss nothing. You announce yourself from the corner, you\'re a siren with sneakers. Have you ever been quiet, ever, once, for eight seconds? I\'m asking for the block and the block is asking and the block is tired and the block is done.' },
    { you: 'Nikki shoots from three blocks and you sit up there doing birds. Decoy with a nice coat, Jess. A decoy with a clipboard and a bad mood and a worse job.', them: 'Decoy is a compliment from a man whose whole plan is walk in the front. Nikki is glass, I am ears. You are a mouth. It\'s a whole department and you\'re the weakest one and the loudest one and the worst one and the dumbest one.' },
    { you: 'You talk like a radio dispatcher with a grudge. Roof this, abort that, mind the third stair. That\'s a lot of orders from a woman in a windbreaker and bad shoes and a worse mood.', them: 'The third stair squeaks and you\'d find that out the loud way. Take the orders or take the stairs wrong. I get paid either way and I complain either way, it\'s a package deal and the package is heavy and the deal is final.' },
    { you: 'You\'re the only person in this city who says copy with a straight face. Eye in the sky, over. Ten-four, roof rat, over and out and over again.', them: 'Ten-four. Now shut up and move. When it goes bad you want the roof rat, and the roof rat\'s up there with the scope and a little smug look and a grudge and a plan and a worse attitude and a better view.' }
  ]);

  addPair('marco', 'Marco', 'The alley', [
    { you: 'Big man, small plan. You hit first cause the second thought takes the bus and you can\'t cover the fare and never could and never will and never would.', them: 'The second thought gets people killed. The first hit got us out of four rooms while you were still describing the door. Swing, professor, and quit lecturing and quit talking and quit thinking and quit everything.' },
    { you: 'You stand in that alley like a fridge somebody left at the curb. People walk around you, Marco. Around. You\'re furniture with fists and a bad smell and a worse attitude.', them: 'Furniture that hits back. The clinic knows my name and the morgue knows yours a little. You want lunch, or you want to keep going? I can do both, I\'m hungry and I\'m mean and I\'m patient and I\'m not.' },
    { you: 'You make Maria explain the room to you like a translator. Two words a sentence, buddy, we\'re all trying here and we\'re all tired and we\'re all done.', them: 'She explains it good. You need it twice and still walk into the wrong side of the room. Move, the wall ain\'t a plan and the wall ain\'t your friend and the wall ain\'t your ally and the wall ain\'t your anything.' },
    { you: 'Simple ain\'t a personality, it\'s a defense. Big man, small plan, louder feet than a delivery truck with a bad axle and a worse driver and a worse route.', them: 'Simple kept me breathing twenty years. The clever ones got buried with a poem in the pocket and a stupid look on. Step off or swing, pick one, I\'m patient but not that patient and not that kind and not that smart.' },
    { you: 'You answer every question with your shoulders. Somebody asks the time, you square up. It\'s three o\'clock, Marco, relax your back and your face and your whole deal.', them: 'It was three fifteen. I checked. You want a watch, buy one, and while you\'re out buy a jaw that don\'t flap on the door and a mouth that knows when to stop and a brain that knows when to quit.' },
    { you: 'You got a face like a closed door and the vocabulary of a parking ticket. But you\'re loyal. I\'ll give you loyal, it\'s about all you got and all you are.', them: 'Loyal is a word for dogs and soldiers and that\'s fine. When it goes loud you want the door that closes and the parking ticket. Both of them hit and both of them stay and both of them don\'t run and both of them don\'t cry.' }
  ]);

  addPair('maria', 'Maria', 'The ward', [
    { you: 'You stitch a man up and then scold him like the thread is the medicine. The thread is thread, Maria. Good thread, but thread and nothing more and nothing better.', them: 'The thread is thread. The scolding is the follow-up visit you\'d skip. Sit down and bleed where I can see it, not on my clean floor, I just mopped and I\'ll charge you for the mop and the mopping and the mood.' },
    { you: 'St. Mary\'s would be a quiet place if you stopped adopting idiots with guns. Quiet, restful, boring. Nice and clean and empty of fools and full of silence.', them: 'The idiots pay in cash and in stories. You pay in smart remarks and a leak. Shirt off, and the good jacket off first, like a grown man and not a child with a bandage and a bad attitude and a worse excuse.' },
    { you: 'You look at us like a disappointed aunt. Every time. The mouth, the eyebrows, the whole performance, it\'s a lot and it\'s constant.', them: 'The aunt learned it from me and I learned it from twenty years of men who couldn\'t follow the first instruction. Hold still. Hold still, then, I\'m not asking twice and I\'m not asking nice and I\'m not asking again.' },
    { you: 'Every stitch comes with a lecture. I already paid in blood, that should buy me some quiet and a lollipop and a thank you and a cookie and a nap.', them: 'Blood is the mess, the lecture is the bill. Say another word and I\'ll sew the lecture in, and the next nurse\'ll read it to you out loud. With feeling and with volume and with a bad accent and a worse temper.' },
    { you: 'You got that look like you\'re deciding whether to save me or bill me. Bill me, doc, I can take it and I can pay it and I can owe it and I can carry it.', them: 'You take both and you say thank you. And it\'s nurse, not doc. Doc is the one with the boat and the gambling problem and the ex-wife and the bad tan and the worse putt and the worst alimony.' },
    { you: 'You keep this ward running on spite and thread and one bad pot of coffee. The coffee is the real medicine, right? The coffee is what keeps you going and keeps you mean.', them: 'The coffee is a war crime. The spite is the medicine. And the thread, and the fact that I don\'t sleep. So shut up and hold still, I\'m working here and you\'re talking and both are bad and one is worse and the worse is you.' }
  ]);

  addPair('nikki', 'Nikki', 'The long glass', [
    { you: 'You wait so long the shot gets bored and leaves. Little rifle, little patience, and a little blanket to match and a little ego.', them: 'The shot leaves when you walk in the frame and start telling the block about your day. Be small. Be quiet. Be somewhere that ain\'t my glass, you\'re a distraction with legs and a mouth and a worse aim.' },
    { you: 'All that quiet and you still want credit. There\'s a number for that and the number ain\'t yours and never was and never will be and never could be.', them: 'I don\'t want credit, I want clean glass. You\'re a leaf blowing through it at the wrong second. A leaf with a mouth and opinions and a bad sense of timing and a worse sense of direction.' },
    { you: 'A rifle doesn\'t make you mysterious, it makes you far away. Anybody can be far away. Be creepy up close for once and see how that goes and how that ends.', them: 'Far away is why you still got a head, genius. Come closer, insult the work, and I\'ll show you the difference in person. Bring a hat and a will and a witness, you\'ll need all three and the witness is optional and the hat is everything.' },
    { you: 'You talk like every word costs a dollar. Spend one that ain\'t about the roof. One word. Anything. Weather, Nikki, the weather, one word, one syllable, one breath.', them: 'It\'s raining. Roofs are slippery. That\'s three words and you owe me three dollars, and the rain is why your shoes squelch like a bad verse and a worse decision and a worse walk.' },
    { you: 'You got the personality of a scope cap. Good glass, no chat. Somebody in your life must\'ve told you a joke once and you probably shot them and shot them twice.', them: 'Once. It was about a loud man on a roof with no helmet. It was you. Now stop moving, I can\'t shoot a man doing a monologue and I don\'t want to, it\'s a waste of a round and a waste of a life and a waste of a joke.' },
    { you: 'You\'d rather have your eye in a scope than a friend on this block. That\'s a choice. A cold one, with straps and a trigger and no hugs and no warmth and no nothing.', them: 'A friend can\'t put a round through a Santos at four hundred. You\'re all the friend I need and you\'re mostly a job with legs. Deck. Now. I said deck, not talk, not breathe, not think, deck.' }
  ]);

  addPair('dahlia', 'Dahlia', 'The books', [
    { you: 'You hide behind columns of numbers like they\'re bodyguards. They\'re numbers, Dahlia. Very brave numbers in a book and a nice font and a worse binding.', them: 'Numbers are why the lights stay on. Your bravery is why the columns scream. I priced the scream, it\'s on the sheet, and the sheet has your name on it in red and in bold and in underline.' },
    { you: 'Every question gets a ledger and a sigh. I ask the time and you hand me a receipt, itemized, with tax and a surcharge for the sigh and a worse surcharge for the attitude.', them: 'You never ask the time. You ask the clock like it owes you an explanation. Read the line or stop burning the hour I bill for, the hour is money and the money is mine and the hour is mine.' },
    { you: 'You talk totals like the rest of us can\'t count to ten. Some of us can count to twelve with a shoe on, Dale, and some of us can count higher and count faster and count better.', them: 'Then spend like the man with the shoe. Most of you count to twelve and buy a thirteenth on credit and call it a season. It\'s not a season, it\'s a problem and a bill and a worse habit.' },
    { you: 'Clean books, dirty city. You just pick which ink looks prettier on the way down. A neat little funeral with a nice font and a worse ending and a worse eulogy.', them: 'I pick the ink so you don\'t owe a stranger by Friday with a face on him and a gun. Mock the work once more and the insult gets invoiced, with tax and with interest and with a bad mood.' },
    { you: 'You got a calculator for a heart and a pen for a backbone. The pen leaks, by the way. Like everything else here and everyone else here and every day here.', them: 'The pen leaks cause I press hard. You\'d know about pressing hard and getting nowhere. Sign here and stop auditing my soul, the audit is extra and the soul is not for sale and the sale is not for you.' },
    { you: 'You call it a total and wave it around like a warrant. Numbers fold, Dale. Somebody moves a decimal and you\'re a woman with a bad mood and a stapler and a worse attitude.', them: 'A decimal moved by me is a city block bought by you. Do not test the stapler. The stapler has never lost an argument and it\'s been through worse men and worse meetings and worse Mondays and worse Tuesdays.' }
  ]);

  addPair('hale', 'Hale', 'The desk', [
    { you: 'You take cash to look away and still strut like the badge means something. It\'s a little shield, Hale. A keychain with a number and a bad attitude and a worse shine.', them: 'The shield is how the paperwork lands where it should instead of on your neck. Bring the money and stop hugging the desk with your elbows, the desk is not your friend and the desk is not your ally and the desk is not your mother.' },
    { you: 'A desk cop with a price list is a thief in a chair. Same hustle as the corner, nicer shoes, worse hips, and a worse sense of humor about it.', them: 'A thief in a chair is why you\'re not in a cell picking a bunkmate and a nickname. You\'re welcome. Gratitude costs extra, but I\'m patient and I take installments and I take cash and I take checks and I take everything.' },
    { you: 'You file the night away so it can\'t file you. Coward paperwork, laminated and sorted by hour and by fear and by excuse and by worse excuse.', them: 'Heroics put men in drawers. I\'ve seen the drawer. It\'s full of guys who laughed at my rate and one who\'s still laughing, but not with his mouth, if you catch my meaning and if you don\'t I\'ll draw you a diagram.' },
    { you: 'Smile smaller, sweetheart. Everybody on this floor knows what Tuesday costs and you still do the little surprised face like you don\'t and like you didn\'t and like you won\'t.', them: 'Then stop performing shock like a bus tourist. Tuesday is twenty-five and it went up, cause you talk. Put the money down. It\'s a rate, not a debate and not a discussion and not a dialogue and not a democracy.' },
    { you: 'You say sweetheart like it\'s a bill. Everything is a bill with you. Hello is a bill and a handshake is a bill and a nod is two bills and a smile is three.', them: 'Hello is free. Tuesday is twenty-five. A hello on a Tuesday is thirty, and you\'ve been buying hello on Tuesdays for a month. That\'s arithmetic, not cruelty, and it\'s correct and it\'s final and it\'s mine.' },
    { you: 'You keep the chair warm, the pen dry, and the conscience in a drawer with the tax forms. Cop math, Hale, it\'s a whole religion and a bad one and a worse god.', them: 'Cop math keeps the ward from eating itself. You want a clean conscience, go to church. You want a night where nobody kicks your door, come here with cash and no story and no attitude and no mouth and no nothing.' }
  ]);

  addPair('goldie', 'Goldie', 'The counter', [
    { you: 'Seventy cents and a smile. You\'ve been running that same smile since the reruns and the smile\'s still the insult and the rate\'s still the robbery and the robbery\'s still polite.', them: 'The smile is free. The other thirty is my time and you\'re already overdrawn on both. Goods on the counter, smile back on, please, and don\'t take all day and don\'t take all night and don\'t take all week.' },
    { you: 'You fence like it\'s a favor to the neighborhood. Average favor. Frustrated-artist favor, with a sigh on top and a little eye roll for flavor and a worse sigh for aftertaste.', them: 'Average pays my rent and your taste does not and never has. Next piece, try not to bring me something a beat cop\'d laugh at in his car and then impound and then laugh at again and then impound again.' },
    { you: 'Famous name, same counter, worse rate. Somebody got greedy in her old age and started counting on her fingers and her fingers are sticky and her math is worse.', them: 'I count accurate, which is different. Fame makes a piece hot and makes you sloppy, and I charge for both. Go cry at a cheaper fence, there\'s one on every corner and they\'re all worse and they\'re all meaner and they\'re all cheaper.' },
    { you: 'You love your neck more than the people who bring you work. Nice neck, Goldie. Snitch neck. Neck that votes no and calls it principle and calls it survival and calls it smart.', them: 'Correct. Necks don\'t grow back, customers do, and they come back with better jewelry and worse breath. Do not make me say it twice, I don\'t repeat and I don\'t blink and I don\'t care and I don\'t miss.' },
    { you: 'A magnifying glass, a grudge, and a chair that swivels. Somebody\'s aunt runs a pawn shop and it\'s you and the aunt is mean and the aunt is right and the aunt is old.', them: 'Somebody\'s aunt fences better than half the boys with the little scales and the big mouths. The aunt takes seventy and doesn\'t call you my man and doesn\'t call you twice and doesn\'t call you at all and doesn\'t call you anything.' },
    { you: 'Every ring you touch gets a story and every story ends with you winning thirty percent. Nice work if you can get it and keep it and sleep at night and sleep at all and sleep ever.', them: 'Nice work is why I got a door and a lock and a chair and a good night\'s sleep. Take your thirty, take the receipt, and let the door hit what the door has to hit on the way out and the way out is now.' }
  ]);

  addPair('marlow', 'Marlow', 'The slip', [
    { you: 'You stare at the water like it owes you a pension. Water has no pension, Marlow. It has a smell and a bad attitude and a body count and a worse memory.', them: 'The smell is honest. Wipe your shoes and stop explaining the harbor to a man who sleeps on it with his eyes open and his ears working and his patience gone.' },
    { you: 'Every crate is a secret with you. Half of them smell like bait and the other half smell like bait with a story attached and a bad ending and a worse beginning.', them: 'Bait moves, bait pays, bait doesn\'t argue. Tonight the tide is wrong and so are you, and I\'ll say both before you get comfortable and before you get loud and before you get worse.' },
    { you: 'You talk slow so people think you\'re wise. It works on tourists and cops. It\'s never worked on me once and it never will and it never could and it never should.', them: 'Slow is alive. Fast is Reyes, and Reyes is a headstone with a nice wife and a bad boat. You can have the speech or the pier, and the pier is quieter and pays better and smells worse and kills slower.' },
    { you: 'Harbor mystic. All that fog and mystery, and then you charge like a landlord with a wet rope and a grudge and a bad haircut and a worse attitude.', them: 'Landlords don\'t haul bodies off pylons at four in the morning. I have, twice. Mock the rate after your first pylon. Bring gloves and a strong stomach and a will and a witness and a worse attitude.' },
    { you: 'You got knots in your hands like old money and a face like weather. Somebody should put you on a boat and leave you there and forget the boat and forget you and forget the whole thing.', them: 'Somebody did. Thirty years. The boat came back and so did I, and the boat\'s still uglier and still floating and still mine. Now mind the rope or wear it, your choice and your neck and your problem.' },
    { you: 'You say a crate is a secret and then you tell me the price. That ain\'t a secret, Marlow. That\'s a menu with a rope on it and a bad one and a worse deal.', them: 'The price is the part you earn. The secret is which crate. You keep confusing the two and loading the wrong one, and I keep forgiving it and charging you for the forgiveness and the loading and the confusion and the wrong.' }
  ]);

  addPair('edie', 'Edie', 'The Herald', [
    { you: 'You print names like a public service. It\'s a byline with a hero complex, Edie, and the hero is you in a good coat and a worse mood and a worse flask.', them: 'The byline is how the story lands on a doorstep. Your hurt feelings are not a source. Give me a fact or get your shoes off my copy and off my floor and off my desk.' },
    { you: 'Every question you ask already has the answer you wanted in it. That\'s not journalism, that\'s a survey with a bow on it and a trap under it and a worse trap under that.', them: 'The answer I want is the one that holds by Thursday. Yours folds in the second paragraph. Try a sentence that\'s not a pose and not a plea and not a lie and not a worse lie.' },
    { you: 'You hide behind the press and call it courage. The press has the guts. You have a notebook and cheap ink and a flask and a bad attitude and a worse deadline.', them: 'Cheap ink is why Ruiz doesn\'t own the building. Remember who held the edition while you were being brave at the bar with your collar up and your mouth running and your flask empty and your courage full.' },
    { you: 'Ink on your hands and you still sound like a cop with a hobby. A cop with a hobby and a deadline and a little flask and a bigger grudge and a worse everything.', them: 'Cops file, I publish, drunks compare. If you can\'t tell the difference, that\'s why your quotes read like a man ordering a phone book and calling it literature and calling it art and calling it something.' },
    { you: 'A newsroom cough and a stare like a bill collector. Two packs a day and a grudge against adjectives and a worse grudge against verbs and a worse grudge against everything.', them: 'Adjectives lie. Verbs get people paid. The cough is older than you and better company. Say something with a verb in it or move, I\'m on deadline and you\'re on my nerves and you\'re on my floor.' },
    { you: 'You ever write one nice thing? One. A nice line about a dog or a sunrise, so the city can read without flinching and without crying and without dying a little.', them: 'I wrote a nice line about a dog once. It died the next week and ruined the piece. Nice is a trap. Throw it in and see what it costs you, it costs you everything and it costs you more and it costs you forever.' }
  ]);

  addPair('dizzy', 'Dizzy', 'The corner', [
    { you: 'You call it a rhythm so you don\'t have to call it standing around. It\'s standing around with a bag and a handshake and a bad excuse and a worse alibi.', them: 'Standing around pays the light bill. Move your feet, you\'re in the lane and you look like a soft badge from here. A soft one with a soft walk and a softer plan.' },
    { you: 'Same corner, same speech, worse product. The block noticed, Dizzy. The block talks and it\'s not kind and it\'s not quiet and it\'s not nice and it\'s not done.', them: 'The block buys, you lecture. One of those pays, hint, it\'s not the lecture and it\'s not the man giving it with his hands in his pockets and his nose in the air and his product in his bag.' },
    { you: 'You size people up like a doorman who failed the interview. Shoulders back, you\'re not that big and neither is the corner and neither is the speech and neither is the man.', them: 'I size them up so I don\'t sell to a cop or a clown. This week you made a strong case for both. Walk it off, funny man, the corner is not impressed and the corner is not amused and the corner is not laughing.' },
    { you: 'King this, corner that. You like hearing yourself sell. The corner ain\'t even a corner, it\'s a curb with a dream and a bad one and a worse one.', them: 'It\'s a curb with rent and regulars and a curb that doesn\'t need a speech from a man in yesterday\'s shirt with a ketchup spot on it and a story about it and a worse excuse for it.' },
    { you: 'A bag, a nod, and a whole routine. It\'s like watching a traffic light work a room and call it a career and a calling and a craft.', them: 'The light doesn\'t get robbed in the face. Nod back when you pass, it costs nothing, and one day the nod is how you don\'t get got on this block, I promise and I swear and I mean it and I nod it.' },
    { you: 'You say the rhythm like it\'s church. It\'s people buying dope on a curb, Dizzy. Lovely curb, but a curb and a crime and a living and a worse living and a worse curb.', them: 'Church is people buying hope in a building. This is people buying hope on a curb and getting it today. Same thing, less hat, faster service, and the preacher is shorter and meaner and cheaper and worse and better.' }
  ]);

  addPair('lefty', 'Lefty', 'Rusty Nail', [
    { you: 'You water the whiskey and act like the room\'s a church. It\'s a dump with felt on the tables and a smell in the carpet and a stain on the ceiling and a worse stain on the walls.', them: 'The dump pays the light bill, your pride does not and never did. Sit, lose honestly, or go bother a bartender who likes you. I\'m not him and never was and never will be and never could be.' },
    { you: 'The Shark eats louder gamblers than you. You just pour and gossip like a widow at a wake with a rag and a story and a bad attitude and a worse drink.', them: 'Gossip is how I know who not to let near the felt. You\'re on that list tonight, right at the top, laminated and underlined and circled in red and starred and highlighted.' },
    { you: 'Every story in here ends with you being right and the drink being weak. Convenient. Very convenient and very consistent and very boring and very wrong.', them: 'The drink is weak so the story stays short. You\'re making it long, that costs extra, and I don\'t like you enough to warn you twice and I barely liked you once and I won\'t like you again.' },
    { you: 'You\'ve been behind that bar so long the wood has more spine than the man pouring. The wood is better company too and it doesn\'t talk and it doesn\'t lie and it doesn\'t water.', them: 'The wood doesn\'t talk back and the wood has never lost three hands in a row. Order something or leave, and take the opinions with you and the breath and the cologne and the bad attitude.' },
    { you: 'You keep a rag on your shoulder like a badge of office. Mayor of a puddle. Chief of the damp corner and the bad lighting and the worse whiskey.', them: 'The rag has soaked up more money than you\'ll ever hold. Say hello to the mayor, buy a drink, and quit leaning where the drinks sit, the drinks don\'t like you either and neither do I and neither does the rag.' },
    { you: 'You count the house money like it\'s a hymn and then charge a man six bucks for ice in a glass and call it a service and a tradition and a sacrament and a worse sacrament.', them: 'The ice is older than your haircut and colder. Six is fair. You want free ice, go stand in the rain and hold a glass, then come tell me how it went and how cold it was and how wet you got and how sorry you are.' }
  ]);

  addPair('beatcop', 'Beat cop', 'The sidewalk', [
    { you: 'Eight blocks and a frown. They scraped the bottom of the academy barrel for you and the barrel was empty and so was the academy and so are you and so is the frown.', them: 'Keep talking. I got a pen, a full pen, and a sergeant who loves a mouthy idiot. You\'re working on both and the pen is willing and the sergeant is eager and the cell is ready.' },
    { you: 'You look at traffic like it might write the report for you. It won\'t. Traffic doesn\'t like you either and neither does the sergeant and neither do I and neither does the traffic.', them: 'Traffic doesn\'t talk back. You do, which is why you\'re the problem on this sidewalk. Move, or be the report. Pick one, I\'m patient but not that patient and not that kind and not that smart.' },
    { you: 'Badge, belly, and a speech about paperwork. Inspiring. Where do they keep the good cops, in the back, in a box, in a drawer with a tag and a worse tag and a worse label?', them: 'The good cops are downtown on the marble with the coffee. Paperwork is what happens after I stop being polite. We\'re close to after and you\'re close to the report and the report is close to you.' },
    { you: 'You couldn\'t catch a cold on this route, let alone a crew. Somebody should clock you in and out for the practice and the exercise and the joke and the worse joke.', them: 'I don\'t need to catch you, I need you off the block before you become a form. Forms ruin my evening. So do you and your little walk and your little mouth and your little everything.' },
    { you: 'A radio that squawks and a partner who calls you twenty minutes late. It\'s like a buddy movie nobody rented and nobody wrote and nobody watched and nobody liked.', them: 'My partner\'s at the hospital with a drunk. It\'s a Tuesday. Every shift is a buddy movie and I\'m the guy who dies at the end of the second act and knows it and hates it and lives it anyway.' },
    { you: 'You write in that pad like the pen owes you. What is it, my name, my height, my attitude, my shoe size, my whole deal, my whole everything, my whole nothing?', them: 'Height, name, and smart. Attitude goes in the comments and the comments are long and detailed and mean. Stand there and look like a description, you\'re good at that and only that and nothing else.' }
  ]);

  addPair('sal', 'Sal', 'Lucky Dog', [
    { you: 'Those onions have committed crimes against the public. You\'re an accomplice. A fifty-year accomplice with a spatula and a grudge and a bad apron and a worse hat.', them: 'Tony complained about the onions too, and you saw how that went for him. Order, or get off the counter with the pointing and the attitude and the breath and the worse everything.' },
    { you: 'Five dollars and a lecture. The dog is the cheap part and the lecture is the markup on being you and being here and being loud about it and being worse about it.', them: 'The lecture is free cause you earned it and the dog is five. Steady hands or you get neither and I keep the change for the stress and the talking and the aggravation and the worse everything.' },
    { you: 'You run a grill like a courtroom and you\'re the only judge, jury, and guy with a personal grudge against ketchup and the people who use it and the people who like it.', them: 'Somebody has to stop you people drowning a mistake in red. That somebody is me and I\'m very good at it. Napkins are on the left, ketchup is on the right, don\'t mix them up and don\'t mix me up and don\'t mix up the dog.' },
    { you: 'King eats free, my ass. You just want the story for the regulars. King ate one hot dog, big deal, it was a small dog and a small moment and a smaller king.', them: 'Once. Then he paid like everybody else and didn\'t make a speech. Crowns don\'t get a condiment discount. Next insult costs mustard and I charge for mustard now and I charge for the relish and I charge for the napkin.' },
    { you: 'A griddle, a grudge, and a picture of a boxer on the wall that nobody can name. Classic. Very classic and very sad and very dusty and very forgotten.', them: 'That\'s Buster. He fought twelve on the pier and won nine and he\'s not a decoration. Ask about him some time, it\'ll surprise you to learn a thing and learn it from a wall and learn it from a picture and learn it from a dead man.' },
    { you: 'You stand in that steam all day like a man in a sauna with a spatula and a debt. Any regrets, Sal, any at all, any ever, any never, any nothing?', them: 'I got a grill, a dog, and a door that locks. Regret is for men with options and better shoes. Now order like you got somewhere and not like you\'re marrying the counter and the stool and the napkin and the dog.' }
  ]);

  addPair('anton', 'Anton', 'Silk and Iron', [
    { you: 'You talk about cloth like the rest of us showed up naked on purpose. Some of us did, and some of us can\'t tell and don\'t care and never will and never did.', them: 'Some of you should have. The bomber down the street is still available. I mention it cause the noise your jacket makes is a cry for help and a loud one and a worse one.' },
    { you: 'Tape measure and a sneer. Tailoring for people who hate joy and love being told where to stand by a thin man with a thinner patience and a worse attitude.', them: 'Joy wrinkles and so do you. Stand up straight, shoulders back, or take the sneer as the fitting. I get paid by the hour and the hour is thin too and so is my patience and so is my mood.' },
    { you: 'Santos colors, your colors, everybody\'s colors. You just like being mean in a nice room with the door shut behind you and the light low and the attitude high.', them: 'Mean is the service, the room is extra. If you wanted a friend you walked into the wrong shop, and the shop agrees with me loudly and in writing and in needlepoint.' },
    { you: 'That lapel costs more than your personality. Bad trade. Somebody got robbed in here and it wasn\'t the tailor and it wasn\'t the fabric and it wasn\'t the thread.', them: 'The lapel\'ll still look right when you stop talking, your outfit won\'t. Take it off the mannequin and go, quietly, with the bag and the receipt and the shame.' },
    { you: 'A shop that smells like money and a mouth that smells like a mean review. Everything here is pressed except you and your attitude and your shirt.', them: 'I am pressed, I\'m just not pressed in your direction. Try the grey, then try a mirror and a little honesty. The coat does the rest and the mirror does the rest of the rest and the honesty does the rest of the rest of the rest.' },
    { you: 'You measure a man and then look at the number like he disappointed you. I haven\'t even moved and you already look sad and angry about it and worse about it and meaner about it.', them: 'You moved twice. Everybody moves twice and thinks they\'re a statue. Stand still, breathe in, and stop trying to win a fitting like it\'s a fight and a duel and a debate.' }
  ]);

  addPair('nix', 'Nix', 'The crate row', [
    { you: 'You whisper like the crates are listening. They\'re wood, Nix. Wood is famously deaf and famously patient and famously not impressed by you and your whisper and your whole deal.', them: 'The guard is not wood. You are loud. Slide it when he turns, or get off my row before you drown both of us and a good crate and a good night and a good deal.' },
    { you: 'No names, no speeches, and here you are, speeching. Everybody\'s a poet in the dark with a wet shoe and a bad line and a worse metaphor.', them: 'I\'m telling you the rule you forget in public: cash, quiet, leave. You\'re bad at two of those and the loud one is always you and it\'s always a problem.' },
    { you: 'Every job with you feels like a dare you already regret. It\'s the shoes. It\'s always the shoes with you and the regret and the noise.', them: 'Regret is for people who rush and you rush like the water has your address and your name and your next of kin. I don\'t rush, that\'s why I still have shoes and a business and a pulse and a plan.' },
    { you: 'Water doesn\'t take a bribe, you do. That wasn\'t a compliment, Nix, that was a diagnosis and a bad one and a true one and a worse one and a real one.', them: 'Then write it down and bill me later. Pay, move the crate, and stop auditioning for a lookout job you\'d fail by talking through it and through the guard and through the night.' },
    { you: 'You got a hand signal for everything except the one that means shut up. Work on that one and practice it and use it on yourself and use it now and use it forever.', them: 'You\'d miss it anyway. It\'s one finger and every man in this city thinks it\'s for him. The signal is for you, from now until the crate is on the boat and you\'re gone and the boat is gone.' },
    { you: 'You count crates like a choir counting hymnals. It\'s dope, Nix, not scripture. Lovely dope, but dope and not a psalm and not a prayer and not a hymn.', them: 'Scripture pays in heaven, this pays tonight. Count with me or count the guard, and if you count the guard, count him in fingers and not out loud and not twice and not ever and not once.' }
  ]);

  addPair('rico', 'Rico', 'The shell', [
    { you: 'You and that torch have the same personality. Hot, loud, and bad at taking instructions from anybody and everybody and especially me and especially now.', them: 'The torch does what I tell it, which puts it ahead of you. White bolt, slow. I\'m not scraping you off a frame for minimum and for a medal and for a story I don\'t want to tell.' },
    { you: 'Five bolts and a sermon. The sermon is the part that rusts. Real mechanics keep it in the hand and not the mouth and not the lecture and not the worse lecture.', them: 'The sermon is so you don\'t die stupid, and you keep trying anyway. Metal doesn\'t care about your hurry, your name, or your haircut, and neither do I, and I\'m being generous and I\'m being kind and I\'m being neither.' },
    { you: 'Chop shop poet. The cars deserve a better eulogy. A little respect for the dead fenders, Rico, a little respect and a little silence and a little worse silence.', them: 'They ain\'t dead, they\'re paying. Mock the work when you can pull a manifold without asking twice and without crying. Hand me the wrench and step left and step quiet and step now.' },
    { you: 'Uphill, downhill, you just like sending trouble to somebody else. Preferably somebody slow in clean shoes and a bad mood and a worse plan.', them: 'I send it to you cause you asked to be uphill. Enjoy the liability, genius, and move your feet off the spark line before you glow and before you burn and before you cry and before you die.' },
    { you: 'This shell\'s been here since two wars and you talk to it like a patient. It\'s a rust bucket with a grudge and a bad frame and a worse axle.', them: 'You talk to a shell like it\'s dead and then it bites you. It\'s got more bolts than you got teeth and it\'s not going anywhere. Neither are you, so get the torch and get to work and get to it now.' },
    { you: 'You keep a Mexican station on and sing along to words you don\'t know. Bold little shop and a bold little man and a bad accent and a worse voice.', them: 'I know four of the words. The rest is feeling, and the feeling is get out of my light. Bolt two, white, now. Feel it, don\'t discuss it, and don\'t sing it and don\'t hum it and don\'t whistle it.' }
  ]);

  addPair('vega', 'Coach Vega', 'Iron Gym', [
    { you: 'You talk to a bag like it\'s a pupil. The bag has heard better and it\'s not even nodding at you and it\'s not impressed and it\'s not learning and it\'s not caring.', them: 'The bag has beaten better too, so it\'s ahead of you on both counts. Hands up, your mouth is not a combo. Stop leading with it and stop leading with your chin and stop leading with your face.' },
    { you: 'Coach is a big word for a man who watches other people sweat and keeps a chart like a weatherman on TV with a bad tie and a worse forecast.', them: 'The chart is so the fight doesn\'t kill you. Spend the points. You\'re not buying a house, you\'re buying a jab. Two of them, and then a cross, and then a nap, and then a worse nap.' },
    { you: 'Telegraph, telegraph. You got one note and it\'s annoying, and it\'s the note that gets people buried early and buried often and buried quiet and buried worse.', them: 'It got four men paid and one a title and a little van. Borrow it, use it, give it back clean. The bag doesn\'t care about your feelings and neither does the canvas and neither does the floor.' },
    { you: 'Points on a board. You love a chart more than a fight. Somewhere in this gym there\'s a man who can actually do it and it\'s not you and it\'s not the chart.', them: 'There is, and he\'s not you yet, and he knows it and you know it. Do the drills, do them again, then tell me the chart is silly with your hands up and your mouth shut and your face closed.' },
    { you: 'That old coach voice, all gravel and homework. Rocky ran up some stairs and you\'d have had him filling out forms and doing laps and crying and worse.', them: 'Rocky got hit in the head for ten rounds in every movie and made a speech after. You make the speech before. Put the mouth to bed and jab, one-two, and then do it again and again and again.' },
    { you: 'Half this gym is a poster and the other half is rust. You keep it going on a mop and a bad mood and a worse budget and a worse attitude.', them: 'The mop is how the rust stays outside and the poster stays up. That poster has seen more heartbreak than your whole block, now get under it and work and stop talking and stop complaining.' }
  ]);

  addPair('marla', 'Marla', 'Dock Yard', [
    { you: 'You run that crane like the rest of us are late to your shift. We\'re not on your clock, we\'re on your nerves and your bad mood and your clipboard.', them: 'On my dock you\'re on both. Hit the strap, not the truck, and I won\'t write you up for the little story you were building and the little speech you were rehearsing.' },
    { you: 'Paperwork and a hard hat. Thrilling leadership. The hook does the actual work and the hook doesn\'t even file and doesn\'t even talk and doesn\'t even complain.', them: 'The hook does what I tell it, which is more than most of the crew and all of the visitors. You\'d drop it on my men to make a point and I\'d drop you for it and I\'d drop you hard.' },
    { you: 'Every warning you give sounds like you already expect me to miss. Faith like that is rare, Marla. Rare and rude and constant and loud and worse.', them: 'Cause you rush and rushing hits the truck. Timing is the wage. Hearing is cheap and you\'ve been cheap since the gate and since the first day and since the first word.' },
    { you: 'Dock boss with a clipboard. The clipboard is the scary part, sadly. The clipboard and the frown, that\'s the empire and the whole operation and the whole deal.', them: 'The clipboard is how you still have a job here. Mock it again and explain the dent to the owner yourself, out loud, without crying and without me holding your hand and without me holding anything.' },
    { you: 'A vest with your name on it and a face that says sign here. You never laugh, you just write the time down and frown and sigh and write more and frown more and sigh more.', them: 'I laughed in ninety-four. It was a good year. You want a laugh, hit the strap clean twice and I\'ll consider a small one, quiet, so nobody sees and nobody hears and nobody knows and nobody tells.' },
    { you: 'You talk to a grown man like a school bus driver. Belts, straps, watch the line. Yes, ma\'am, and then he does it wrong anyway and you sigh again and you frown again and you write again.', them: 'Yes, ma\'am, and then he does it wrong anyway. Now watch the line. The line is what keeps the crate off your head and my name out the report and the report is long enough and the report is worse enough.' }
  ]);

  addPair('dee', 'Dee', 'Lot 9', [
    { you: 'You sell exits like you invented leaving. The lot is cars, Dee. Some of us can walk out on purpose and everything and without a sales pitch and without a worse pitch.', them: 'The lot is cars that start. Yours is a confession on a flat tire. I can sell you better, I can\'t sell you taste, you brought none and you borrowed none and you stole none and you bought none.' },
    { you: 'Fast car, slow pitch. I aged a year standing here. A whole year and a bad knee and a sunburn and a worse attitude and a worse cup of coffee.', them: 'You\'ll age faster in the thing you drove in. I\'m trying to help, so stop interrupting the help with jokes about my lot and my sign and my patience and my mood.' },
    { you: 'Quiet is extra, leaving is the product. You practiced that one in a mirror, sideways, with the shrug and the squint and the smile and the worse everything.', them: 'I practiced it on customers who died cheap and one who died expensive. Buy the van that doesn\'t stall, or keep the joke and the bus fare and the bad attitude and the worse everything.' },
    { you: 'Vince likes a loud car. You like a commission. I see the family resemblance, same nervous hands, same cologne, same bad taste and worse timing.', them: 'Vince likes being alive, I like being paid, you like talking. One of those is not a business, have a guess and take your time with it and take all day if you need and take all week if you must.' },
    { you: 'Every car on this lot has a little sign with the year and the miles and a lie in the middle. Very honest, Dee, very honest and very shiny and very fake.', them: 'The miles are honest, the year is honest, the price is the part with a little hope in it. Hope is not a lie, it\'s a markup. Want the wagon? The wagon has a story and the story is sad and the wagon is sadder.' },
    { you: 'A clipboard, a coffee, and a lot full of ghosts. Somebody\'s whole life is on that row and you sell it by the month and call it a business and a living and a worse living.', them: 'Somebody\'s whole life is why I don\'t take the lowball. That row has a sedan a nurse drove to a night shift for nine years. Respect the sedan and respect the nurse and respect the row.' }
  ]);

  addPair('lola', 'Lola', 'The rail', [
    { you: 'You dance like the song owes you rent. The song is fine, Lola. The song is doing the heavy lifting in this arrangement and you know it and I know it and the song knows it.', them: 'And you\'re staring like the rail is a suggestion. Hands on your side. I\'ve ended nights for less and those men were quieter men and smarter men and deader men and worse men.' },
    { you: 'The mouth is not invited. You said it like it was deep. It was a sign with legs and a light behind it and a bad attitude and a worse tip jar.', them: 'It was a rule. You\'re bad at rules. Buy a drink or leave. I am not the menu and you are not charming, you\'re just tall and in the way and in the wrong and in the worse.' },
    { you: 'All that hip and you still talk to paying customers like they tracked mud in. One of them did, and you\'re still mad about it and still talking about it and still worse about it.', them: 'He did track it in, all over my stage. The mud is your attention, take it to the bar. I\'m working, you\'re loitering with a mouth and a glass and a bad line and a worse everything.' },
    { you: 'Brief, you said. Then you gave me a paragraph. Hypocrite with a spotlight, that\'s a new one on me and a new one on this block and a new one on this rail.', them: 'The paragraph was for slow learners. You needed the long one and a diagram. Next time I\'ll point at the door and save us both the breath and the time and the argument.' },
    { you: 'A look that could knock a man off his barstool and you use it on the tip jar. Waste of a weapon and a waste of a glare and a waste of a face.', them: 'The tip jar pays the light. The look is on you for free and look what it got me, a man with opinions and a wet glass and a bad sense of timing. Bring the glass back, use a coaster, use a napkin, use a something.' },
    { you: 'You keep time with your hip and never once with the drummer. The drummer is right there, Lola, and he\'s sweating and he\'s off and so are you and so is the beat.', them: 'The drummer is on the beat, I\'m on the money, you\'re on the rail. Three different jobs. Only one of us gets paid and it\'s not the rail and it\'s not you and it\'s not the drummer.' }
  ]);

  addPair('rae', 'Rae', 'Center stage', [
    { you: 'Eyes up, hands home. You run this rail like a toll booth with better lighting and a worse attitude and a higher rate and a longer line.', them: 'The toll is not touching what you didn\'t pay for. You\'re over the line in your head already. Keep it there or call the door and the bouncer and the bill.' },
    { you: 'Two people looking is not a crime. You charge like it is, with interest and a scowl and a little sigh and a bigger bill and a worse attitude.', them: 'Looking is free until it gets sticky. Yours is sticky, that\'s the charge. Pay it in distance, in inches, backwards, toward the bar and away from me and my stage.' },
    { you: 'You think every song is a boundary lesson. Some of us came for the noise. The noise was doing fine today until you started the lecture and the worse lecture.', them: 'The noise is the point and you\'re the interruption. If you wanted conversation the bar is behind you and the bartender is nicer and cheaper and more patient and better and worse.' },
    { you: 'Center stage and still time to scold. Impressive waste of a spotlight, Rae. Somebody should invoice you for the scowl and the sigh and the speech.', them: 'Scolding is fast, carrying you out is slower, and I prefer fast. Move the hands and we both get back to work before the chorus and before the bouncer and before the bill.' },
    { you: 'Eyes on the whole room and a smile you keep for the tip line. Everybody here thinks they\'re your favorite and they\'re all wrong and you know it and they know it and I know it.', them: 'Everybody here is my favorite for about four minutes. You got two of them left. Use them on a drink and not on the staring and not on the speech and not on the hands.' },
    { you: 'You can\'t hear a compliment, can you. Say something nice and you squint like it might be a bill and a trap and a setup and a con and a worse con.', them: 'Most of them are bills. Try one that isn\'t. Say something about the song, the room, anything but these four feet of rail all night and all week and all month.' }
  ]);

  addPair('noor', 'Noor', 'The far pole', [
    { you: 'Buy a drink or keep walking. You say it to everybody. Original is a strong word for it, but fine, it\'s a living and a bad one and a repetitive one and a worse one.', them: 'It stays true. You\'re not special enough for a new sentence. Bar is that way, your face is not, but the bar is, and it pours and it listens and it doesn\'t talk back.' },
    { you: 'One question and you act like I asked for the company books. I asked who runs the room. Not the combination, Noor, not the safe, not the whole operation.', them: 'That question comes from a man casing the room. Joy runs the light. You run your mouth. Only one of those has ever paid rent and it\'s not you and it\'s not the mouth.' },
    { you: 'Staring is not a personality. You\'ve said it twice now. So is repeating yourself, so that\'s two people with nothing and nothing to say and nothing to do.', them: 'I stop when you stop doing it, and you haven\'t. So here we are, you being dull, me being paid to notice the dull in a nice light and a bad mood and a worse outfit.' },
    { you: 'Far pole, far attitude. The pole is doing more work than you and the pole is not even breathing hard and the pole is not even complaining.', them: 'The pole doesn\'t have to tell you to leave, I do. That\'s the work. You\'re the reason it\'s annoying. Tip the pole on the way out, it earned it and you didn\'t and you won\'t and you can\'t.' },
    { you: 'A face for a coat check and a voice for a fire drill. Efficient. Cold, but efficient and fast and mean and done with you and done with this.', them: 'Efficient gets the line moved. Cold keeps the hands off. Warm faces get touched and then they have to work twice as hard for the same money and the same grief.' },
    { you: 'You count the room like a bouncer counting exits. Nothing gets past you and nothing gets a laugh either and nothing gets a smile and nothing gets a break.', them: 'The exits are four and the laugh is one, and you met it and didn\'t earn it. Ask Joy if you want. Joy laughs at you already, it\'s a start and it\'s the only one you get and it\'s the only one you deserve.' }
  ]);

  addPair('porter', 'Porter', 'Downtown', [
    { you: 'You watch shoes like a cop who failed the exam and kept the stare anyway. Mud sommelier. Ward mud, ward mud, and a bad vintage and a worse nose.', them: 'Mud gets on Ms. Cho\'s marble and then I hear about it for a week in a loud voice and a long letter. Wipe both. The left one is a disgrace and a wet one and a crime.' },
    { you: 'Dress code with a body count. You rehearsed that little line for the tourists, did you not? In a mirror, sideways, with the squint and the whole performance.', them: 'Tourists don\'t argue, you do. That\'s how I know you\'re not just walking through this time. Keep moving or find a block that wants you and your shoes and your mouth.' },
    { you: 'Downtown doorman. The door does the impressive part, you just frown at shoes and breathe through your nose at people and call it a job and a career.', them: 'The frown is the job, the door is a hinge, and you\'re a problem with pockets. I\'ve asked you once to be less of one. Once, and I don\'t ask twice and I don\'t blink.' },
    { you: 'Level ten and you still talk like the gate was a personality test you wrote yourself. Easy, doorman, easy with the whole act and the whole attitude.', them: 'The gate let you in, it didn\'t endorse you. Stand off the marble, you lean like you own it, and you don\'t own the marble and you don\'t own the gate and you don\'t own the block.' },
    { you: 'White gloves at night. White gloves. Somebody irons those and it\'s not you, is it, and it\'s not your mother and it\'s not your wife.', them: 'I iron them myself and I use starch. You came up here in shoes with a story on them. That\'s the whole city in one little exchange, now wipe and now leave and now go.' },
    { you: 'You say Ms. Cho like a man saying a prayer and a warning at the same time. Whipped, son, whipped and proud of it and loud about it and wrong about it.', them: 'Ms. Cho pays the wage and notices dust. That\'s not whipped, that\'s a career. Whipped is a man arguing with a doorman about the marble he\'s standing on and the shoes he\'s ruining.' }
  ]);

  addPair('celine', 'Celine', 'Downtown', [
    { you: 'You walk like the sidewalk is late and we\'re all standing in your way. Some of us have been here years, Celine, and we\'ll be here after and we\'ll be here during and we\'ll be here always.', them: 'Then be here quieter. I got a room to get to and you got a speech. One of those can wait, and it\'s not the room and it\'s not me and it\'s not the table.' },
    { you: 'Reputation is not an invitation. You say it like I asked you to dinner and showed up with flowers and wet hair and a bad line and a worse suit.', them: 'You\'re standing in my path, which is closer than dinner and less welcome. Move. Colette can take your money, I will not, and neither will the sidewalk and neither will anything.' },
    { you: 'All that hurry and still time to insult a man\'s shoes. Priorities, Celine. You\'ve got them, in order, and the order is wrong and the shoes are fine.', them: 'The shoes earned it and so did the blocking. I can do both while walking. You need a full stop to think, so here it is. Go, and go now, and go quiet.' },
    { you: 'Somewhere to be that\'s not my plot. Cute. And yet here you are, still talking, still late, still shaped like a delay and a bad one and a loud one.', them: 'Cause you won\'t step aside. This is not a conversation, it\'s traffic. Be traffic, and be traffic in the other direction and the other lane and the other street.' },
    { you: 'A coat that costs a month of my rent and the walk of a woman with three more coats at home and a fourth in storage and a fifth in the dry cleaner.', them: 'Four. The fourth is the good one and the good one is not for you. It\'s for a table at eight and it\'s already picked out. Now, the sidewalk, and now, the move, and now, the quiet.' },
    { you: 'You say the ward like it\'s a smell you can get off with a napkin. The ward built this city, Celine, and the ward built you and the ward built the block.', them: 'The ward built the west side and now the west side bills it. That\'s the city, not a smell. The napkin is for the shoes and the shoes are in the way and the shoes are a crime.' }
  ]);

  addPair('marcus', 'Marcus', 'Downtown', [
    { you: 'Culture is money. You said a slogan and waited for applause. Nobody clapped, Marcus. The room didn\'t clap and the bar didn\'t clap and I didn\'t clap and nothing clapped.', them: 'I wasn\'t waiting on applause, I was warning you. The Velvet Room is for people who can sit. You fidget like a man about to steal a coat and a wallet and a drink.' },
    { you: 'You price the whole street and still act surprised when nobody thanks you. It\'s a street and you\'re not a curator and you\'re not a saint and you\'re not a hero and you\'re not anything.', them: 'Thanks are not on the menu and neither is your opinion of my coat. Spend at somebody who wants it, I want you further away and quieter and gone.' },
    { you: 'Pretend you were never anywhere else. That\'s the whole advice. Thin, Marcus. Thin like a brochure nobody took and nobody read and nobody kept.', them: 'Thin keeps you from getting priced as a problem, and you\'re failing that in public. Hale charges to teach the rest and this is free and this is all you get.' },
    { you: 'Sit still, pay up, stop talking. You could print it on a card and retire. One card, two sides, and we\'re all saved and all quiet and all done.', them: 'I could. You\'d still stand here reading it out loud, which is the complaint, and which is why Joy calls you a spill and a noise and a problem with a wallet.' },
    { you: 'A watch worth more than the block and you check it at people like it\'s a verdict and a sentence and a warning and a bill all at once.', them: 'The time is two twenty and the verdict is late enough. Two twenty is when the good tables go and the good coat comes down. Check yours, you\'re behind and you\'re slow.' },
    { you: 'You say the room like it has a heartbeat. It\'s a bar, Marcus. Velvet on the walls and ice in a bucket and a bad band and a worse bill and a worse attitude.', them: 'It\'s a room that decides who eats downtown. You mock it, it remembers. Velvet remembers. Now get the coat, the good one, and don\'t wear the shoes and don\'t wear the attitude.' }
  ]);

  if (G.registerDialogue) G.registerDialogue(EXTRA);
})(window.Glaia = window.Glaia || {});
