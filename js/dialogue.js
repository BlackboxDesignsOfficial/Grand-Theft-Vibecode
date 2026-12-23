/* Glaia - dialogue.js
 * Street talk. Beats move with the main jobs and with who you have hired.
 * Each player keeps their own flags, because story lives on the body.
 */
(function (G) {
  'use strict';

  var DIALOGUE = {
    v: [
      {
        id: 'v-crew',
        hidden: true,
        title: 'The crew',
        where: 'V counts names',
        lines: [
          { who: 'V', text: 'If a name ain\'t on this list, they ain\'t yours. This city is full of people who\'ll watch you bleed and film that shit for free. Like a wedding, but the bride\'s a bullet and the catering is garbage.' },
          { who: 'Roxy', text: 'I\'m on the list. Seventh already tried to shut me the fuck up and I\'m still loud as hell, so check the name and move on before I get bored and start stabbing dicks.', ifHired: 'roxy' },
          { who: 'Vince', text: 'I drive, you point. That\'s the whole fucking deal and it\'s better than you deserve, so don\'t get creative, capisce?', ifHired: 'vince' },
          { who: 'Jess', text: 'I tell you who\'s on the roof before the roof tells you. I say abort, you abort. It ain\'t a fucking discussion, it\'s how you live to see Tuesday.', ifHired: 'jess' },
          { who: 'Marco', text: 'Point me at the loud one. I don\'t do paperwork, I don\'t do the little fucking speech after. I hit people and I leave. That\'s the gig, fuck the rest.', ifHired: 'marco' },
          { who: 'Maria', text: 'I keep the living living. Try not to make it a fucking hobby. I\'ve mopped enough of your blood already, pendejo, stop bleeding on my goddamn floor.', ifHired: 'maria' },
          { who: 'Nikki', text: 'I take the shot you can\'t walk into. You keep walking into them like a dumbass, so we\'re both busy and one of us is doing the real fucking work.', ifHired: 'nikki' },
          { who: 'Dahlia', text: 'I keep the books. The books keep the city and the city don\'t say thank you, it sends guys like you to sigh at me like I\'m the fucking help. I\'m not the help, I\'m the reason the lights stay on.', ifHired: 'dahlia' },
          { who: 'you', text: 'Then we move when I say. Not when the block gets nervous, and not while V\'s still running his fucking mouth. Write that shit down.' }
        ],
        choices: [
          { label: 'Back to the job.', go: 'mission:current' },
          { label: 'That is enough.' }
        ]
      },
      {
        id: 'v-crown',
        rank: 10,
        done: 's13',
        title: 'After the paper',
        where: 'The den, morning',
        lines: [
          { who: 'V', text: 'The paper ran your name. Aldo went quiet, Ruiz is a rumor, and I got nothing left to point you at. It\'s restful and I hate the shit out of it. I keep reaching for a job like an old man patting his pockets for keys that ain\'t there.' },
          { who: 'you', text: 'Then sit the fuck down. The city ain\'t a job anymore, V. You\'re not a fixer, you\'re a grandfather with a coffee problem and a coat that smells like mothballs and regret.' },
          { who: 'Roxy', text: 'He still pours coffee like it might be poisoned. I drink it anyway, out of spite, and cause it\'s the only coffee in this den that doesn\'t taste like piss.', ifHired: 'roxy' },
          { who: 'Dahlia', text: 'The books balance. Don\'t make me say it twice, I charge for twice and you can afford it now, so shut the fuck up and pay.', ifHired: 'dahlia' },
          { who: 'V', text: 'It\'s yours. I said that before, and this time I mean the mornings too, not just the gun and the scary voice and the fucking coat.' }
        ],
        choices: [
          { label: 'We keep the table.', flag: 'table_kept', go: 'v-morning' },
          { label: 'Leave him with the coffee.' }
        ]
      },
      {
        id: 'v-morning',
        rank: 20,
        done: 's13',
        flag: 'table_kept',
        title: 'The morning table',
        where: 'Same chairs',
        lines: [
          { who: 'V', text: 'You kept the chair I lied my way toward. I\'ll sit at the side and I won\'t point unless you ask. Nobody believes either of us, including me, and I\'m the one doing the lying.' },
          { who: 'you', text: 'Ask is the right word. Remember it and chew it slowly, like the coffee that tastes like regret and asshole.' },
          { who: 'Hale', text: 'I keep the desk. You keep the nights quieter than Doyle kept them. Low bar and he\'s under it, face down, holding a parking pass and a bad attitude.' },
          { who: 'you', text: 'Then New Carthage wakes up with one name. Mine, in black and white, next to the weather and the crossword nobody finishes.' }
        ],
        choices: [
          { label: 'Leave it there.' }
        ]
      }
    ],

    roxy: [
      {
        id: 'r-pitch',
        rank: 1,
        notHired: 'roxy',
        title: 'Roxy',
        where: 'Seventh Street',
        lines: [
          { who: 'Roxy', text: 'You look like you skipped the knife and the shower, in that order. Seventh eats men shaped like that. Chews them up, spits the jacket, keeps the shoes, sells the wallet for beer money and a handjob behind the dumpster.' },
          { who: 'you', text: 'And you?' },
          { who: 'Roxy', text: 'I owe a crew that calls a knife family and a cousin collateral. V\'s got a job. Staying with you is a worse idea, which is how you know I\'m considering it, cold and slow.' },
          { who: 'you', text: 'Say it plain. I\'m up to my throat in poems today.' },
          { who: 'Roxy', text: 'Pull me out, then I throw in. I don\'t do half and I don\'t do feelings. You want feelings, Marco\'ll hug you and it\'ll be terrible and he\'ll cry. Don\'t make him cry, he\'s an ugly crier.' }
        ],
        choices: [
          { label: 'Pull her out.', recruit: 'roxy' },
          { label: 'What did Spike want?', go: 'r-seventh' },
          { label: 'Not tonight.' }
        ]
      },
      {
        id: 'r-seventh',
        hidden: true,
        title: 'Roxy',
        where: 'Seventh Street',
        lines: [
          { who: 'Roxy', text: 'Spike wanted my mouth shut about the Kings. He\'s one of those smiling motherfuckers who checks a blade mid-sentence like it\'s a watch. Smile, blade, smile, like a dentist with a grudge and a tiny dick.' },
          { who: 'you', text: 'If he\'s still walking, that\'s temporary.' },
          { who: 'Roxy', text: 'Talk to V if you want it official. Or just pull me out from under them. I\'m sick of owing people who bleed me for the privilege and call it family. Family ain\'t a debt, it\'s a fucking trap with a group photo.' }
        ],
        choices: [
          { label: 'Pull her out.', recruit: 'roxy' },
          { label: 'I will see V.' }
        ]
      },
      {
        id: 'r-with',
        rank: 5,
        hired: 'roxy',
        title: 'Roxy',
        where: 'At your shoulder',
        lines: [
          { who: 'Roxy', text: 'I threw in. Congratulations, now there\'s two of us and only one of us can be funny. Don\'t make me regret Seventh, it was a nice slum and the food was close.' },
          { who: 'you', text: 'You watch my off side. I watch yours.' },
          { who: 'Roxy', text: 'V talks like the city\'s a chalkboard with a plan. I talk like it bites. Believe me when we disagree, and we will disagree in front of him, loudly, and he\'ll hate it.' }
        ],
        choices: [
          { label: 'I hear you.' }
        ]
      },
      {
        id: 'r-iron',
        rank: 12,
        hired: 'roxy',
        done: 's4',
        title: 'Roxy',
        where: 'After Ironwood',
        lines: [
          { who: 'Roxy', text: 'Bishop talked about that yard like it was a church and he had the only pulpit. You ended the sermon in the parking lot with his own nose. God, it was satisfying. I almost clapped and I don\'t clap for shit.' },
          { who: 'you', text: 'You knew him.' },
          { who: 'Roxy', text: 'I knew the sound of him. Men like that always think the next girl\'ll be quieter. Wrong about me, wrong about you, dead about him. I love being right. It\'s my worst quality and my best cardio.' }
        ],
        choices: [
          { label: 'Stay loud.' }
        ]
      },
      {
        id: 'r-king',
        rank: 22,
        hired: 'roxy',
        done: 's10',
        notDone: 's11',
        title: 'Roxy',
        where: 'After Salvatore',
        lines: [
          { who: 'Roxy', text: 'You took the chair. Don\'t get soft, and don\'t let V pour the wine. He pours like a man building an alibi, one glass at a time, watching your hands.' },
          { who: 'you', text: 'You don\'t trust him.' },
          { who: 'Roxy', text: 'I trust him to survive a fire. That ain\'t trust, that\'s a roach rating. Watch his hands when he says the city\'s yours. Hands always tell the truth when the mouth is selling bullshit.' }
        ],
        choices: [
          { label: 'I am watching.' }
        ]
      },
      {
        id: 'r-lie',
        rank: 32,
        hired: 'roxy',
        done: 's11',
        noFlags: ['roxy_stays', 'roxy_doubt'],
        title: 'Roxy',
        where: 'After the lie',
        lines: [
          { who: 'Roxy', text: 'He aimed you at his own boss and called it loyalty. Cute. I stayed through Seventh, so I earned the right to ask if I\'m staying through this. Ask yourself the same thing before you answer me.' },
          { who: 'you', text: 'The lie was his. The chair is mine. You\'re not a tool in either story, Roxy.' },
          { who: 'Roxy', text: 'Pretty. Say it plainer, like a man and not a market stall with a sign out front.' }
        ],
        choices: [
          { label: 'Stay. I want you here.', flag: 'roxy_stays', go: 'r-stay' },
          { label: 'I will not beg.', flag: 'roxy_doubt', go: 'r-doubt' }
        ]
      },
      {
        id: 'r-stay',
        rank: 36,
        hired: 'roxy',
        flag: 'roxy_stays',
        title: 'Roxy',
        where: 'Still here',
        lines: [
          { who: 'Roxy', text: 'Then I stay. If V lies again I say it to his face in front of the whole den, and you don\'t tell me to be polite. Not once. Not even when his hands shake like a junkie on a bad Tuesday.' },
          { who: 'you', text: 'I would not dare.' },
          { who: 'Roxy', text: 'Good. {you} sounds like somebody I can bleed next to, and I\'ve bled next to worse. Much worse. One of them cried and then wanted a nap. Bitch had the sandwich ready.' }
        ],
        choices: [
          { label: 'Then we keep walking.' }
        ]
      },
      {
        id: 'r-doubt',
        rank: 36,
        hired: 'roxy',
        flag: 'roxy_doubt',
        title: 'Roxy',
        where: 'A step back',
        lines: [
          { who: 'Roxy', text: 'Fine. I still throw a knife for you. I just won\'t pretend the den\'s a home, and I won\'t put a picture up. Pictures are a promise with a frame on it and I don\'t make promises to furniture.' },
          { who: 'you', text: 'That is fair.' },
          { who: 'Roxy', text: 'Don\'t get killed proving a point to a man who already sold the early rounds and called it strategy. Die for something good. Or for me, I\'m good.' }
        ],
        choices: [
          { label: 'Watch the door anyway.' }
        ]
      }
    ],

    vince: [
      {
        id: 'vince-pitch',
        rank: 1,
        notHired: 'vince',
        title: 'Vince',
        where: 'By a stolen car',
        lines: [
          { who: 'Vince', text: 'I drive like the lights are a rumor and the speed limit is a suggestion from a guy who never met me. The Kings took it personal, cause they got no sense of humor and worse cars and tiny dicks to match.' },
          { who: 'you', text: 'Wrench?' },
          { who: 'Vince', text: 'If he still has me, that\'s V\'s paperwork. Riding with you is the other mess. I want out of a yard that thinks a cousin is collateral and a wall is a plan. Fuhgeddaboudit, I\'m done with those fucks.' },
          { who: 'you', text: 'You drive for me, you come home. The trunk is not a plan and the trunk stays empty.' }
        ],
        choices: [
          { label: 'Pull him out.', recruit: 'vince' },
          { label: 'Keep the engine warm.' }
        ]
      },
      {
        id: 'vince-wheel',
        rank: 5,
        hired: 'vince',
        title: 'Vince',
        where: 'Driver\'s seat',
        lines: [
          { who: 'Vince', text: 'You point. I put the car where the guns ain\'t yet. That\'s the whole religion and it\'s kept me out of a bag, a trunk, and one river. Two rivers, but the second one was shallow and I don\'t count it.' },
          { who: 'you', text: 'Jess sees it first when she\'s with us. You move when she says.' },
          { who: 'Vince', text: 'I can live with a lookout. I can\'t live with a boss who lies about the exit. I\'ve died a little in both kinds of car, and the lying kind hurts more and smells worse.' }
        ],
        choices: [
          { label: 'The exit is real.' }
        ]
      },
      {
        id: 'vince-docks',
        rank: 12,
        hired: 'vince',
        done: 's3',
        title: 'Vince',
        where: 'The harbor road',
        lines: [
          { who: 'Vince', text: 'Reyes is in the water. The routes are yours. I want the night runs, not a speech about the romance of the harbor. It smells like fish and bail down there and the romance is a lie.' },
          { who: 'you', text: 'You have them. Marlow keeps the slip. You keep the wheel.' },
          { who: 'Vince', text: 'Tell Jess if she\'s up top. I don\'t like surprises on a wet road and I don\'t like a quiet passenger with a story and a hand on the dash. That hand gets you left at the curb.' }
        ],
        choices: [
          { label: 'She will know.' }
        ]
      },
      {
        id: 'vince-king',
        rank: 22,
        hired: 'vince',
        done: 's10',
        title: 'Vince',
        where: 'After the chair',
        lines: [
          { who: 'Vince', text: 'A king needs a driver who don\'t ask where the body goes. I ask once, like a professional. Is V in the car or in the trunk? And don\'t lie to me, it\'s a small car and I can hear him breathing.' },
          { who: 'you', text: 'In the car. Where I can hear him.' },
          { who: 'Vince', text: 'Then the trunk stays empty. For now. If he lies again I measure him for the spare and put a blanket on him, like a gentleman. I\'m very good at measuring.' }
        ],
        choices: [
          { label: 'Keep it empty.' }
        ]
      },
      {
        id: 'vince-table',
        rank: 32,
        hired: 'vince',
        done: 's12',
        title: 'Vince',
        where: 'Three exits',
        lines: [
          { who: 'Vince', text: 'I parked on three exits before that sit-down. The Chair never got a fourth. He brought a speech and a ghost and no parking, like a tourist at a wedding.' },
          { who: 'you', text: 'You kept us a way out.' },
          { who: 'Vince', text: 'That\'s the job. Next time Hale wants a meeting, I want the route before Dahlia prints the place cards. Place cards are how men get comfy and comfy is how they get got.' }
        ],
        choices: [
          { label: 'You will have it.' }
        ]
      }
    ],

    jess: [
      {
        id: 'jess-pitch',
        rank: 1,
        notHired: 'jess',
        title: 'Jess',
        where: 'A roof you did not notice',
        lines: [
          { who: 'Jess', text: 'I clocked you a block out. Your shoes are a siren somebody duct-taped. Most crews want a lookout they can ignore, and that\'s how most crews end up a stain on a stairwell with a nice outline.' },
          { who: 'you', text: 'I don\'t ignore what keeps me alive. I ignore plenty else. Ask my ribs.' },
          { who: 'Jess', text: 'Then pull me off the crew that uses me as a doorbell. I watch the roofs, and I tell you when V is editing the truth for your own good. It\'s a package, you take both or you take nothing.' }
        ],
        choices: [
          { label: 'Pull her out.', recruit: 'jess' },
          { label: 'Keep watching.' }
        ]
      },
      {
        id: 'jess-roof',
        rank: 5,
        hired: 'jess',
        title: 'Jess',
        where: 'Above the street',
        lines: [
          { who: 'Jess', text: 'Vince can have the wheel. I want the roof. If we\'re both yours the city gets smaller and a lot ruder, which suits me fine and terrifies everybody else. Good. They should be terrified, the fucks.' },
          { who: 'you', text: 'Call the exits. He\'ll drive them.' },
          { who: 'Jess', text: 'And if I say abort, you abort. Heroes are a noise I hear coming from two blocks and the noise is usually expensive and always your size.' }
        ],
        choices: [
          { label: 'Abort means abort.' }
        ]
      },
      {
        id: 'jess-gray',
        rank: 16,
        hired: 'jess',
        done: 's6',
        title: 'Jess',
        where: 'After Gray',
        lines: [
          { who: 'Jess', text: 'Gray met a detective, not Hale. I watched the garage from a drainpipe for two hours and my knees are still suing me. Hale takes cash. Gray was writing your name in a book like a recipe, with measurements.' },
          { who: 'you', text: 'The book burned.' },
          { who: 'Jess', text: 'Copies don\'t always burn and paper has cousins. Ask Dahlia who still has the math. If she ain\'t with us, I keep standing on garages until my knees file a complaint with the city.' }
        ],
        choices: [
          { label: 'Keep standing.' }
        ]
      },
      {
        id: 'jess-press',
        rank: 34,
        hired: 'jess',
        done: 's13',
        title: 'Jess',
        where: 'After the edition',
        lines: [
          { who: 'Jess', text: 'Edie printed it. The whole city can look up and see you now. I can live with that. It\'s a better view than a rumor and a rumor\'s what you were last week.' },
          { who: 'you', text: 'You hated the attention.' },
          { who: 'Jess', text: 'I hated being a secret for men like V, kept in a pocket with the dry cleaning receipts and the condom wrappers. A name in the paper is just another roof. I watch it. Try not to wave, waving is how people get scoped.' }
        ],
        choices: [
          { label: 'Watch it with me.' }
        ]
      }
    ],

    marco: [
      {
        id: 'marco-pitch',
        rank: 1,
        notHired: 'marco',
        title: 'Marco',
        where: 'A loud corner',
        lines: [
          { who: 'Marco', text: 'My old crew wants me back so they can point me at their mess and call it teamwork. I hit first. I\'m done hitting for men who talk in circles and then send me inside the circle with no backup and no fucking plan.' },
          { who: 'you', text: 'Maria?' },
          { who: 'Marco', text: 'She keeps people breathing, I keep the door. Pull me out and you get both truths. I\'m simple and I ain\'t stupid. Speeches bore me, and bored is when furniture gets broken and somebody\'s uncle starts crying and shit.' }
        ],
        choices: [
          { label: 'Pull him out.', recruit: 'marco' },
          { label: 'Stay mean.' }
        ]
      },
      {
        id: 'marco-clinic',
        rank: 5,
        hired: 'marco',
        title: 'Marco',
        where: 'Outside the ward',
        lines: [
          { who: 'Marco', text: 'Maria don\'t want guns in the hall. So I stand in the alley and let it rain on me like a dog with a job. She don\'t have to say it twice, she says it once with the eyebrow and I move.' },
          { who: 'you', text: 'If the Vultures come back, you call me before you call V.' },
          { who: 'Marco', text: 'V talks. I don\'t need a speech to smell a shakedown. I call you and you hear me breathing, and you know it\'s the breathing before a door comes off and somebody gets fucked up.' }
        ],
        choices: [
          { label: 'Good.' }
        ]
      },
      {
        id: 'marco-sit',
        rank: 14,
        hired: 'marco',
        done: 's5',
        title: 'Marco',
        where: 'After the sit-down',
        lines: [
          { who: 'Marco', text: 'Mateo died in a room full of people who couldn\'t save him and wouldn\'t stand up. Sit-downs, man. Funerals that start with chairs and free coffee and a guy checking his watch.' },
          { who: 'you', text: 'The next one, you\'re in the room with me.' },
          { who: 'Marco', text: 'Then it ain\'t a sit-down. It\'s a warning that can stand up and break a jaw. I like warnings. They\'re my best subject and I got a good grip on the chair.' }
        ],
        choices: [
          { label: 'Stand up with me.' }
        ]
      },
      {
        id: 'marco-plain',
        rank: 32,
        hired: 'marco',
        done: 's11',
        title: 'Marco',
        where: 'After V talks',
        lines: [
          { who: 'Marco', text: 'If V lied, say it plain. No riddles. I don\'t work for a man who aims his own people at a grave and then offers coffee and a story like a waiter with a guilty face.' },
          { who: 'you', text: 'He lied about who paid for the early jobs. He doesn\'t give orders now.' },
          { who: 'Marco', text: 'Plain enough. I stay. Maria can stitch him if he bleeds. Nobody drinks with him. The coffee\'s bad anyway, tastes like a filing cabinet somebody wiped down with piss.' }
        ],
        choices: [
          { label: 'That is the line.' }
        ]
      }
    ],

    maria: [
      {
        id: 'maria-pitch',
        rank: 1,
        notHired: 'maria',
        title: 'Maria',
        where: 'St. Mary\'s alley',
        lines: [
          { who: 'Maria', text: 'If you\'re bleeding, say so. If you\'re hiring, say that. If you\'re here to tell me the city\'s a poem, get off my floor. I\'m up to here with crews that treat a clinic like a stash with better lighting and a nurse they want to fuck.' },
          { who: 'you', text: 'I need somebody who keeps us breathing. The rest of us are amateurs at it, and it shows.' },
          { who: 'Maria', text: 'Then pull me out of the hands leaning on that door. Marco worries, I work. Different jobs, and yours so far is bleeding on a schedule, like a leaky faucet with a nickname and a chain.' }
        ],
        choices: [
          { label: 'Pull her out.', recruit: 'maria' },
          { label: 'I will come back unbloodied.' }
        ]
      },
      {
        id: 'maria-ward',
        rank: 5,
        hired: 'maria',
        title: 'Maria',
        where: 'The ward',
        lines: [
          { who: 'Maria', text: 'I patch you. I don\'t patch your excuses. Marco can glare at the alley. You can try not needing me every single night like a stray cat with a knife in his sock.' },
          { who: 'you', text: 'I\'ll try. No promise.' },
          { who: 'Maria', text: 'Honest. V could learn that tone and a little of the stitching. He thinks a bandage is a personal insult and a stitch is a sermon about his habits. Pendejo bleeds like everybody.' }
        ],
        choices: [
          { label: 'I will tell him you said so.' }
        ]
      },
      {
        id: 'maria-doyle',
        rank: 20,
        hired: 'maria',
        done: 's8',
        title: 'Maria',
        where: 'After City Hall',
        lines: [
          { who: 'Maria', text: 'Doyle\'s men came through my ward dressed as patients and listened for who screamed your name. The badge is yours now. The listening don\'t stop by itself, it only changes hats and gets politer.' },
          { who: 'you', text: 'Hale keeps the desk. You keep the door locked.' },
          { who: 'Maria', text: 'Hale keeps whatever you pay him to keep. I lock the door because I decided to, and nobody paid me a cent. That\'s the difference between the two of us and it\'s not small, it\'s the whole fucking building.' }
        ],
        choices: [
          { label: 'Lock it.' }
        ]
      },
      {
        id: 'maria-stitch',
        rank: 32,
        hired: 'maria',
        done: 's11',
        title: 'Maria',
        where: 'After the confession',
        lines: [
          { who: 'Maria', text: 'I\'ll still stitch V. I won\'t drink with him. He spent your early blood like a line on a budget and called it a plan, and plans are cheaper than people.' },
          { who: 'you', text: 'Stitch him if I say he\'s still ours.' },
          { who: 'Maria', text: 'That I can do. Don\'t ask me to call it forgiveness. Forgiveness is a story people tell so they can skip the stitches and the arguing and the bill.' }
        ],
        choices: [
          { label: 'I will not.' }
        ]
      }
    ],

    nikki: [
      {
        id: 'nikki-pitch',
        rank: 1,
        notHired: 'nikki',
        title: 'Nikki',
        where: 'Under a long window',
        lines: [
          { who: 'Nikki', text: 'I don\'t talk for fun. You do. That\'s the difference between a rifle and a toast. I talk when the shot is real and the glass is clean and the wind is lying to everybody else.' },
          { who: 'you', text: 'I need that eye. The rest of us squint and call it tactics.' },
          { who: 'Nikki', text: 'Then get me out from under a crew that spends me on warnings. I don\'t do warnings. I do endings. Pull me, or walk on and keep squinting.' }
        ],
        choices: [
          { label: 'Pull her out.', recruit: 'nikki' },
          { label: 'Walk on.' }
        ]
      },
      {
        id: 'nikki-glass',
        rank: 5,
        hired: 'nikki',
        title: 'Nikki',
        where: 'The long glass',
        lines: [
          { who: 'Nikki', text: 'When a Santos is left breathing, I say so. You don\'t get to call it mercy unless you looked through the glass yourself and saw the little dot and the hands doing nothing like a coward and a bitch.' },
          { who: 'you', text: 'If you have the shot and it matters, take it. Tell me after.' },
          { who: 'Nikki', text: 'That\'s the first order I liked. Most of them are decoration with a nice voice on them, like a bow on a coffin.' }
        ],
        choices: [
          { label: 'Keep the glass.' }
        ]
      },
      {
        id: 'nikki-widow',
        rank: 24,
        hired: 'nikki',
        done: 's9',
        title: 'Nikki',
        where: 'After La Viuda',
        lines: [
          { who: 'Nikki', text: 'The Widow came in loud like a funeral with a band. I wanted her on the airport road. You took her up close instead, like a man ordering at a counter. It worked. I still wanted the shot.' },
          { who: 'you', text: 'Next roof is yours if the range is true.' },
          { who: 'Nikki', text: 'Edie\'s roof will matter before this is done. Remember you said it. I ain\'t repeating myself for free and you ain\'t paying me for repeats.' }
        ],
        choices: [
          { label: 'I remember.' }
        ]
      },
      {
        id: 'nikki-roof',
        rank: 36,
        hired: 'nikki',
        done: 's13',
        title: 'Nikki',
        where: 'Opposite the Herald',
        lines: [
          { who: 'Nikki', text: 'Ruiz liked the skyline. He ain\'t liking anything now except a lid. Edie owes this roof a quiet night and I\'m here to collect it, with interest and a little list.' },
          { who: 'you', text: 'You have it. Jess can take the dock side if she\'s with us.' },
          { who: 'Nikki', text: 'Tell her not to wave. A wave in a scope is an invitation and I decline invitations. I send receipts and one of them is shaped like a hole.' }
        ],
        choices: [
          { label: 'No waving.' }
        ]
      }
    ],

    dahlia: [
      {
        id: 'dahlia-pitch',
        rank: 1,
        notHired: 'dahlia',
        title: 'Dahlia',
        where: 'A clean ledger',
        lines: [
          { who: 'Dahlia', text: 'Everything in this city has a number. So do you, and yours ain\'t flattering. The crew holding me thinks the number is theirs. They\'re bad at math, which is how you know they carry guns instead of calculators and tiny dicks instead of brains.' },
          { who: 'you', text: 'I want the books, not a performance. I get plenty of performance elsewhere.' },
          { who: 'Dahlia', text: 'Then pull me out. I lift what you own at dawn and tell you when a fixer\'s math is still warm. You will sigh at a column. I priced the sigh in. It\'s not expensive and it\'s not optional.' }
        ],
        choices: [
          { label: 'Pull her out.', recruit: 'dahlia' },
          { label: 'Show me later.' }
        ]
      },
      {
        id: 'dahlia-books',
        rank: 5,
        hired: 'dahlia',
        title: 'Dahlia',
        where: 'The books',
        lines: [
          { who: 'Dahlia', text: 'Gray\'s money had a shape. Hale\'s bribes have a smell. I can tell them apart across a room and V would rather you couldn\'t, because a man who reads columns asks better questions.' },
          { who: 'you', text: 'Tell me anyway.' },
          { who: 'Dahlia', text: 'I will. That\'s why you hired a fixer instead of another gun with a nickname. Guns don\'t read a column and they got opinions about the decimal, loud ones, like drunks at a wedding.' }
        ],
        choices: [
          { label: 'Keep the books honest.' }
        ]
      },
      {
        id: 'dahlia-hall',
        rank: 20,
        hired: 'dahlia',
        done: 's8',
        title: 'Dahlia',
        where: 'After City Hall',
        lines: [
          { who: 'Dahlia', text: 'Doyle\'s office spent like a crew and filed like a church. The badge is a souvenir. The accounts are the real body, and the body was fat and sweating and had a parking space and a bad attitude.' },
          { who: 'you', text: 'Move what we can use. Burn the rest where Hale can pretend he didn\'t see.' },
          { who: 'Dahlia', text: 'He\'s very good at pretending, it\'s his only art and he\'s got a diploma in it. I\'m better at totals. We both eat, and one of us don\'t blink.' }
        ],
        choices: [
          { label: 'Do it.' }
        ]
      },
      {
        id: 'dahlia-table',
        rank: 33,
        hired: 'dahlia',
        done: 's12',
        title: 'Dahlia',
        where: 'After the table',
        lines: [
          { who: 'Dahlia', text: 'I set the chairs. Goldie counted. Hale sat at the end like a man hoping not to be introduced to anybody. The Chair didn\'t get a seat and took it personal on the way down, like furniture.' },
          { who: 'you', text: 'Who didn\'t come?' },
          { who: 'Dahlia', text: 'The ones who wanted you to fail and didn\'t want to watch it happen. I got their names. They\'re poorer already, and one of them is about to be sorrier with a nice pen.' }
        ],
        choices: [
          { label: 'Leave them poorer.' }
        ]
      }
    ],

    hale: [
      {
        id: 'hale-clean',
        rank: 1,
        title: 'Hale',
        where: 'The desk',
        lines: [
          { who: 'Hale', text: 'Walk in clean or pay double for the mess you drag across my floor. Charm ain\'t currency here. You didn\'t bring any, so we\'re spared the experiment and the paperwork.' },
          { who: 'you', text: 'And if the mess is already wearing a badge?' },
          { who: 'Hale', text: 'Then you still pay, sweetheart. I\'m not your friend, I\'m the man who files the night so it don\'t file you. Friends get you killed. Invoices get you Tuesday, and Tuesday gets you home.' }
        ],
        choices: [
          { label: 'I will pay when I must.' }
        ]
      },
      {
        id: 'hale-gray',
        rank: 10,
        done: 's6',
        title: 'Hale',
        where: 'After Gray',
        lines: [
          { who: 'Hale', text: 'Gray had a badge in his pocket and it wasn\'t mine. If you think I wrote your schedule down you\'re paying the wrong sinner and you\'re bad at this, which is charming in a sad way.' },
          { who: 'you', text: 'Jess saw a detective. Dahlia saw the math.' },
          { who: 'Hale', text: 'Then ask the two who are paid to look. I take cash to look away. I don\'t take notes. Notes get men like me killed by men like Doyle, and Doyle has a longer arm than my pencil and better shoes.' }
        ],
        choices: [
          { label: 'Keep looking away.' }
        ]
      },
      {
        id: 'hale-doyle',
        rank: 16,
        done: 's8',
        title: 'Hale',
        where: 'After Doyle',
        lines: [
          { who: 'Hale', text: 'Doyle\'s a souvenir on your shelf now, right next to the mug. Some of this building is glad. Don\'t make me write the glad part down, the glad part goes on a form.' },
          { who: 'you', text: 'You survive him. That was V\'s line, and he charged me for it.' },
          { who: 'Hale', text: 'V\'s right about survival and wrong about everything that makes it worth doing. Remember which half of him you bought, and keep the receipt. He don\'t do refunds.' }
        ],
        choices: [
          { label: 'I remember.' }
        ]
      },
      {
        id: 'hale-table',
        rank: 28,
        done: 's12',
        noFlags: ['hale_kept', 'hale_out'],
        title: 'Hale',
        where: 'The end of the table',
        lines: [
          { who: 'Hale', text: 'I sat where Dahlia put me, like a coat on a chair. The Chair brought a SWAT ghost and a speech. You ended both. Now you decide what I am, and you decide out loud like a man, not a memo.' },
          { who: 'you', text: 'A desk, or a man walking out of the building.' },
          { who: 'Hale', text: 'Say it. I\'ll live with either one. I won\'t live with a hint. Hints are for people with better pensions and nicer floors.' }
        ],
        choices: [
          { label: 'Keep the desk.', flag: 'hale_kept', go: 'hale-kept' },
          { label: 'Turn the badge in.', flag: 'hale_out', go: 'hale-out' }
        ]
      },
      {
        id: 'hale-kept',
        hidden: true,
        title: 'Hale',
        where: 'The desk stays',
        lines: [
          { who: 'Hale', text: 'Then I keep it. You get the nights I can cool and the names I can lose in a drawer. Don\'t ask me to love the work. Love ain\'t on the rate card and the rate card is laminated.' },
          { who: 'you', text: 'I asked you to stay. That\'s all.' },
          { who: 'Hale', text: 'All is a big word in this building and it don\'t get any smaller. Fine. Wipe your feet on the way in, like a taxpayer with a future.' }
        ],
        choices: [
          { label: 'Go back to the floor.' }
        ]
      },
      {
        id: 'hale-out',
        hidden: true,
        title: 'Hale',
        where: 'The badge on the desk',
        lines: [
          { who: 'Hale', text: 'Then I put it down. Find another sinner. I\'ll be a civilian who knows too much and says too little, with a garden I\'ll neglect and a gate that sticks.' },
          { who: 'you', text: 'If somebody comes for you, the city still answers to me.' },
          { who: 'Hale', text: 'That\'s the first kind thing you said in this room. Don\'t get used to needing one, kindness is a loan with a bad interest rate.' }
        ],
        choices: [
          { label: 'Leave him the quiet.' }
        ]
      },
      {
        id: 'hale-kept-late',
        rank: 32,
        flag: 'hale_kept',
        notDone: 's13',
        title: 'Hale',
        where: 'The desk',
        lines: [
          { who: 'Hale', text: 'The desk is still mine and the chair still squeaks. Try not to make the next edition my obituary. I saw how Edie does them and she\'s cruel about the weight and the hairline.' },
          { who: 'you', text: 'Edie prints what she prints.' },
          { who: 'Hale', text: 'Then tell her my name ain\'t a favor she\'s doing you. Tell her with the little smile you use on people. It works on women, dogs, and one sergeant.' }
        ],
        choices: [
          { label: 'I will tell her.' }
        ]
      },
      {
        id: 'hale-out-late',
        rank: 32,
        flag: 'hale_out',
        notDone: 's13',
        title: 'Hale',
        where: 'Off the clock',
        lines: [
          { who: 'Hale', text: 'I don\'t have the desk anymore. If you came to bribe me you\'re late, and I\'m expensive in a different way now, with a garden and a bad back and nowhere to be.' },
          { who: 'you', text: 'Go home.' }
        ],
        choices: [
          { label: 'Let him go.' }
        ]
      },
      {
        id: 'hale-paper',
        rank: 40,
        done: 's13',
        title: 'Hale',
        where: 'After the edition',
        lines: [
          { who: 'Hale', text: 'The paper used a city that still has my fingerprints on it. I bill you for the headache. Not the soul, the soul was spent years ago on a mortgage and a car that leaked oil.' },
          { who: 'you', text: 'Bill the desk, or bill the quiet, whichever one you kept.' },
          { who: 'Hale', text: 'I kept what you told me to keep. {you} should try giving fewer orders that sound like mercy. Mercy gets people hopeful and hopeful people do stupid, brave things and get killed.' }
        ],
        choices: [
          { label: 'Pay the headache when it comes.' }
        ]
      }
    ],

    goldie: [
      {
        id: 'g-fence',
        rank: 1,
        title: 'Goldie',
        where: 'The fence counter',
        lines: [
          { who: 'Goldie', text: 'I fence clean. Seventy cents on the dollar, no questions, unless the question\'s worth more than the goods. Almost nothing is, and you ain\'t the exception you think you are.' },
          { who: 'you', text: 'And if the name is the goods?' },
          { who: 'Goldie', text: 'Then I pay once and get sentimental about nobody. Sentimental is expensive and my neck is the only collateral I trust, and the neck votes no.' }
        ],
        choices: [
          { label: 'I will remember the rate.' }
        ]
      },
      {
        id: 'g-book',
        rank: 8,
        done: 's2',
        noFlag: 'goldie_name',
        title: 'Goldie',
        where: 'Vinny\'s names',
        lines: [
          { who: 'Goldie', text: 'Vinny\'s little book is a menu of people who thought a tracksuit was collateral. I buy one name off it. One. Not the whole diner. I got a ceiling, a bad ankle, and a limit on how much walking I\'ll do for you.' },
          { who: 'you', text: 'One name.' },
          { who: 'Goldie', text: 'Four hundred. I forget which mouth I heard it from. You forget you sold it. Then we both sleep like honest women with a little money under the mattress.' }
        ],
        choices: [
          { label: 'Sell her one name.', flag: 'goldie_name', cash: 400, go: 'g-paid' },
          { label: 'The book stays mine.' }
        ]
      },
      {
        id: 'g-paid',
        hidden: true,
        title: 'Goldie',
        where: 'The fence counter',
        lines: [
          { who: 'Goldie', text: 'Pleasure. If the name kicks, it ain\'t my ankle. Seventy cents still stands on everything else, and it stands on Tuesdays too, and on rainy days, and on your birthday, which I don\'t remember.' },
          { who: 'you', text: 'Count it twice. You always do.' },
          { who: 'Goldie', text: 'I count it three times and one of the times is for spite. Now go, before somebody sees me being pleasant and starts expecting it.' }
        ],
        choices: [
          { label: 'Leave the counter.' }
        ]
      },
      {
        id: 'g-gray',
        rank: 14,
        done: 's6',
        title: 'Goldie',
        where: 'After Gray',
        lines: [
          { who: 'Goldie', text: 'I moved a piece of Gray\'s cash once, before I knew it came with a leash and a cop on the other end of it. I don\'t repeat a leash. Leashes chafe and the chafing is always on my neck.' },
          { who: 'you', text: 'Dahlia says the math had a shape.' },
          { who: 'Goldie', text: 'Dahlia would say that, she can hear a decimal across a room and she\'s usually right, which is irritating. Tell her the shape that passed my counter is done. I like my neck and it\'s never once complained.' }
        ],
        choices: [
          { label: 'Your neck stays yours.' }
        ]
      },
      {
        id: 'g-table',
        rank: 28,
        done: 's12',
        title: 'Goldie',
        where: 'After the count',
        lines: [
          { who: 'Goldie', text: 'I came to the table to say the numbers out loud, because numbers said quiet get stolen. The Chair thought volume was a claim on the room. It ain\'t. It\'s noise with a jaw and a nice watch.' },
          { who: 'you', text: 'You counted us richer than him.' },
          { who: 'Goldie', text: 'I counted you alive, which spends better than rich. Don\'t make me a partner. Partners get shot, fences get paid and go home to a nice chair and a locked door.' }
        ],
        choices: [
          { label: 'You get paid.' }
        ]
      },
      {
        id: 'g-ink',
        rank: 40,
        done: 's13',
        title: 'Goldie',
        where: 'After the edition',
        lines: [
          { who: 'Goldie', text: 'Your name\'s in ink. Prices go up when a name\'s famous. That ain\'t greed, that\'s heat. I\'m raising mine a polite amount and the polite part is for you.' },
          { who: 'you', text: 'Polite.' },
          { who: 'Goldie', text: 'You can still fence here, {you}. You just can\'t pretend we\'re poor anymore. Poverty was a costume and it never fit either of us, it was always short in the arm and tight in the shoulder and it smelled like piss.' }
        ],
        choices: [
          { label: 'Charge what the name is worth.' }
        ]
      }
    ],

    marlow: [
      {
        id: 'm-quiet',
        rank: 1,
        title: 'Marlow',
        where: 'The slip',
        lines: [
          { who: 'Marlow', text: 'Harbor\'s quiet tonight. That never lasts. Quiet here is either Reyes holding his breath or a buyer holding ours, and a buyer holding his breath is worse.' },
          { who: 'you', text: 'If a crate moves, you tell me before the tide does.' },
          { who: 'Marlow', text: 'I tell whoever\'s still standing at dawn, and I\'ve told a few over the years. Be that person. Dawn is picky and it don\'t take messages.' }
        ],
        choices: [
          { label: 'I plan to be.' }
        ]
      },
      {
        id: 'm-pier',
        rank: 10,
        done: 's3',
        title: 'Marlow',
        where: 'After Reyes',
        lines: [
          { who: 'Marlow', text: 'Reyes floats. The pier answers to you now. I want a cut of the quiet, not a cut of the speech. The speech don\'t fuel the winch and the winch don\'t laugh.' },
          { who: 'you', text: 'Keep the slip honest and the nights boring. Boring pays.' },
          { who: 'Marlow', text: 'Jess sees the roof, Vince takes the road, I just want the water to stay water and not a metaphor. This city\'s got enough metaphors and every one of them is armed.' }
        ],
        choices: [
          { label: 'Keep it water.' }
        ]
      },
      {
        id: 'm-boats',
        rank: 22,
        done: 's9',
        title: 'Marlow',
        where: 'Cartel tide',
        lines: [
          { who: 'Marlow', text: 'La Viuda\'s boats turned around. The ones that didn\'t are scrap with opinions. Don\'t let the next cousin rent my slip with a smile. Smiles are how I got Reyes and I\'m still rinsing him off the pylons.' },
          { who: 'you', text: 'If Ruiz or anyone like him asks, you never had a slip.' },
          { who: 'Marlow', text: 'I can forget a dock. I can\'t forget a gun in a visitor\'s belt. Send Nikki if you got her. Roofs work on water. So does drowning, but drowning is Reyes\'s hobby now and he\'s welcome to it.' }
        ],
        choices: [
          { label: 'The slip stays dark.' }
        ]
      },
      {
        id: 'm-aldo',
        rank: 32,
        done: 's11',
        title: 'Marlow',
        where: 'After Aldo',
        lines: [
          { who: 'Marlow', text: 'Aldo\'s people asked who you sleep near. I charged them and told them nothing, which is my love language. Then you stopped them. Less profitable and more alive. I\'ll allow it.' },
          { who: 'you', text: 'If they had paid you more?' },
          { who: 'Marlow', text: 'I still like breathing in a city with a king I can find. V was harder to find. That used to be a compliment and now it\'s a warning label with legs and a nice coat.' }
        ],
        choices: [
          { label: 'Find me. Not him.' }
        ]
      }
    ],

    edie: [
      {
        id: 'e-edition',
        rank: 1,
        title: 'Edie',
        where: 'The Herald',
        lines: [
          { who: 'Edie', text: 'Evening edition. Porches want a paper, dogs want your ankle, I want a lead that ain\'t a lie in a hat. So far the dogs are winning.' },
          { who: 'you', text: 'The street lies for a living.' },
          { who: 'Edie', text: 'Then I print the lie that moves money and the correction that moves bodies. Try to be the second one less often. Corrections are cheap, funerals aren\'t, and neither is the whisky after.' }
        ],
        choices: [
          { label: 'I will try.' }
        ]
      },
      {
        id: 'e-hall',
        rank: 12,
        done: 's8',
        notDone: 's10',
        noFlags: ['edie_quote', 'edie_no'],
        title: 'Edie',
        where: 'After City Hall',
        lines: [
          { who: 'Edie', text: 'Doyle\'s a headline that writes itself, which is lucky in a town where half the sources can\'t spell and the other half want paying. I want one line from you that ain\'t V\'s. The city can smell a handler\'s grammar.' },
          { who: 'you', text: 'You want a quote.' },
          { who: 'Edie', text: 'I want to know if the person holding that souvenir can talk without lying in complete sentences. Give me something, or give me a good reason you\'re dull and I\'ll write around you.' }
        ],
        choices: [
          { label: 'The city takes my calls now.', flag: 'edie_quote', go: 'e-quote' },
          { label: 'No quote.', flag: 'edie_no', go: 'e-silent' }
        ]
      },
      {
        id: 'e-quote',
        hidden: true,
        title: 'Edie',
        where: 'Her notebook',
        lines: [
          { who: 'Edie', text: 'Good. Short. I keep it in the drawer until it\'s safe to spend. Drawers get robbed and so do sources, sometimes by the same man with the same hat.' },
          { who: 'you', text: 'Spend it when it helps the city more than it helps a funeral.' },
          { who: 'Edie', text: 'You sound like a person. How inconvenient for the both of us. Now get out, I got a paper to pretend to write and a flask to ignore.' }
        ],
        choices: [
          { label: 'Keep the drawer locked.' }
        ]
      },
      {
        id: 'e-silent',
        hidden: true,
        title: 'Edie',
        where: 'Her notebook',
        lines: [
          { who: 'Edie', text: 'Fine. I write around you. Gaps are also a story, a lazy one. V will love the gap. I won\'t, and I\'ll say so to people, loudly, in a bar with a pen out.' },
          { who: 'you', text: 'V does not edit you.' },
          { who: 'Edie', text: 'Everybody tries once. He tried with coffee and a sad face and a little shrug. It nearly worked. That\'s the embarrassing part and the coffee was terrible.' }
        ],
        choices: [
          { label: 'Let her work.' }
        ]
      },
      {
        id: 'e-drawer',
        rank: 18,
        flag: 'edie_quote',
        notDone: 's13',
        title: 'Edie',
        where: 'The drawer',
        lines: [
          { who: 'Edie', text: 'Your line\'s still in the drawer and the city\'s getting loud enough that I may have to spend it before it goes stale, like bread.' },
          { who: 'you', text: 'Spend it if they come for the presses. Not before.' },
          { who: 'Edie', text: 'Not before. You keep saying it like a man who never met a deadline with a gun on it and a cousin with a smile.' }
        ],
        choices: [
          { label: 'Not before.' }
        ]
      },
      {
        id: 'e-gap',
        rank: 18,
        flag: 'edie_no',
        notDone: 's13',
        title: 'Edie',
        where: 'The gap',
        lines: [
          { who: 'Edie', text: 'I\'m still writing around you and it gets harder every week. Famous silences look like guilt, {you}, and guilt sells papers to people who never met either.' },
          { who: 'you', text: 'Let them look. The work is louder than a quote.' }
        ],
        choices: [
          { label: 'Keep the gap.' }
        ]
      },
      {
        id: 'e-press',
        rank: 20,
        done: 's10',
        notDone: 's13',
        title: 'Edie',
        where: 'Before the roof',
        lines: [
          { who: 'Edie', text: 'They\'re coming for the presses. A cousin with a cartel smile and two men who don\'t read, which is the worst combination in a print shop and the worst in a doorway. If you want your name in the morning, keep the building up tonight.' },
          { who: 'you', text: 'Talk to V. That job has a shape now.' },
          { who: 'Nikki', text: 'I can see her roof from mine. It\'s a nice roof. It deserves better shoes and a man who don\'t wave.', ifHired: 'nikki' },
          { who: 'Edie', text: 'Then put the rifle where the smile is and I put the ink where the truth is. Try not to hit the press. She\'s older than us and better liked and she\'s never once lied.' }
        ],
        choices: [
          { label: 'Hold the edition.' }
        ]
      },
      {
        id: 'e-ran',
        rank: 40,
        done: 's13',
        title: 'Edie',
        where: 'The morning edition',
        lines: [
          { who: 'Edie', text: 'I printed your name. The city can choke on it or learn to say it. I don\'t pick the readers, I pick the type, and the type went in before breakfast with my hands still shaking.' },
          { who: 'you', text: 'You didn\'t bury it.' },
          { who: 'Edie', text: 'V asked, in that soft voice he uses when he wants to sound optional, like a suggestion in a coat. I told him optional don\'t run a press. You told me to print. I printed, and I enjoyed it more than the coffee and the coffee was mine.' },
          { who: 'you', text: 'If he asks again, send him to me.' }
        ],
        choices: [
          { label: 'Leave her the presses.' }
        ]
      }
    ],

    dizzy: [
      {
        id: 'd-rhythm',
        rank: 1,
        title: 'Dizzy',
        where: 'The corner',
        lines: [
          { who: 'Dizzy', text: 'The corner\'s a rhythm. Sell to hands, not to badges, and never to a man holding a phone like it\'s a warrant with a camera on it. You walk like you\'re still learning the beat.' },
          { who: 'you', text: 'Teach it, or move aside.' },
          { who: 'Dizzy', text: 'I teach it until a king shows up and calls the corner an asset, and then I\'m still here. Corners outlive names. They outlive a lot of loud names with nice chains.' }
        ],
        choices: [
          { label: 'Keep the beat.' }
        ]
      },
      {
        id: 'd-kings',
        rank: 6,
        done: 's1',
        title: 'Dizzy',
        where: 'After Tony',
        lines: [
          { who: 'Dizzy', text: 'Kings went quiet on this block. Tony won\'t be counting anything, which is a mercy for arithmetic. The rhythm changed, it didn\'t stop, and the customers kept coming through the change like water.' },
          { who: 'you', text: 'If Spike or anybody like him leans on the sellers, you tell Roxy or you tell me.' },
          { who: 'Dizzy', text: 'I tell whoever\'s close enough to swing. Don\'t be far and don\'t be proud. Pride blocks the sidewalk and the sidewalk is my office and I sweep it every morning.' }
        ],
        choices: [
          { label: 'I am close.' }
        ]
      },
      {
        id: 'd-suburb',
        rank: 16,
        done: 's7',
        title: 'Dizzy',
        where: 'Suburb money',
        lines: [
          { who: 'Dizzy', text: 'Suburb money\'s walking down here in clean shoes asking for product like it\'s a reservation at a place with a view and a man at the door. Viktor\'s people, or what\'s left of the hedge set and their little sweaters.' },
          { who: 'you', text: 'Sell them the same corner price. Crowns don\'t get a discount.' },
          { who: 'Dizzy', text: 'Look at you. Almost a local. Don\'t pave this spot and call it a legacy. Legacies are what dead men leave when the product runs out and the shoes get clean.' }
        ],
        choices: [
          { label: 'Same price.' }
        ]
      },
      {
        id: 'd-king',
        rank: 24,
        done: 's10',
        title: 'Dizzy',
        where: 'The same corner',
        lines: [
          { who: 'Dizzy', text: 'People say king now. I still say the corner, quietly, when the customers ain\'t looking. You can have both if you don\'t put a plaque up. Plaques are how blocks die of embarrassment and pigeons.' },
          { who: 'you', text: 'The corner stays a corner. The name can do what it wants.' },
          { who: 'Dizzy', text: 'Then we ain\'t enemies. Buy something or move, {you}. You\'re blocking the rhythm and the rhythm pays my rent. The crown don\'t.' }
        ],
        choices: [
          { label: 'Move along.' }
        ]
      }
    ],

    lefty: [
      {
        id: 'l-table',
        rank: 1,
        title: 'Lefty',
        where: 'Rusty Nail',
        lines: [
          { who: 'Lefty', text: 'Rusty Nail after dark. I got a table if you got cash, and a chair if you got manners. The Shark eats men who talk over a shot and keeps the change and the lime.' },
          { who: 'you', text: 'I came to hear the room, not to donate.' },
          { who: 'Lefty', text: 'Hearing\'s free until it ain\'t. Bishop\'s boys drank here and some rooms remember better than the people in them. This room remembers everything and holds it against you.' }
        ],
        choices: [
          { label: 'I will bring cash when I play.' }
        ]
      },
      {
        id: 'l-bishop',
        rank: 10,
        done: 's4',
        title: 'Lefty',
        where: 'After Bishop',
        lines: [
          { who: 'Lefty', text: 'Bishop\'s boys are off my table. You did that, so the felt\'s lighter and the tips are worse. The drinks are the same, watered, like always, and the ice is older than both of us.' },
          { who: 'you', text: 'If Ironwood comes in to mourn, you water their whiskey and send them home.' },
          { who: 'Lefty', text: 'I water everybody. That\'s how a room stays a room and not a morgue with coasters. Mourning\'s bad for the take and these men mourn like they\'re owed a parade and a drum and a little speech.' }
        ],
        choices: [
          { label: 'Keep the felt clear.' }
        ]
      },
      {
        id: 'l-shark',
        rank: 22,
        done: 's10',
        title: 'Lefty',
        where: 'A challenge',
        lines: [
          { who: 'Lefty', text: 'The Shark wants a game with the king. I told him to bring more than pride. Pride don\'t pay the light bill and yours has a body count now, which ruins the odds for everybody fun and every bookie in the back.' },
          { who: 'you', text: 'If I sit, I sit as myself. Not as V\'s story.' },
          { who: 'Lefty', text: 'Good. The table hates a ghost and a cheat, in that order. Come by when you want to lose honestly, {you}, or win dishonestly. I get paid either way and I sleep like a man who waters the whiskey.' }
        ],
        choices: [
          { label: 'Maybe after the war.' }
        ]
      }
    ],

    beatcop: [
      {
        id: 'b-paper',
        rank: 1,
        title: 'Beat cop',
        where: 'The sidewalk',
        lines: [
          { who: 'Beat cop', text: 'Keep moving. I don\'t want paperwork. Paperwork has your name and my sergeant on the same line and the sergeant reads for fun, out loud, to his wife.' },
          { who: 'you', text: 'Then look at the traffic.' },
          { who: 'Beat cop', text: 'I\'m looking at you until you stop being the most interesting thing on the block. It\'s a low bar. The bar\'s on the ground and you tripped on it and apologized to it.' }
        ],
        choices: [
          { label: 'Keep moving.' }
        ]
      },
      {
        id: 'b-doyle',
        rank: 16,
        done: 's8',
        title: 'Beat cop',
        where: 'After Doyle',
        lines: [
          { who: 'Beat cop', text: 'Doyle\'s gone. Some of us are glad, none of us are writing it down. Don\'t make me salute you. I salute a route and a pension, not a nickname with a gun and a jacket.' },
          { who: 'you', text: 'Hale still has the desk.' },
          { who: 'Beat cop', text: 'Hale has whatever the night leaves him and a chair that leans. I got eight blocks and a pen that works. Stay off my route when you\'re loud, loud gets me paperwork and the sergeant gets loud back.' }
        ],
        choices: [
          { label: 'I can be quiet.' }
        ]
      },
      {
        id: 'b-table',
        rank: 30,
        done: 's12',
        title: 'Beat cop',
        where: 'After the sit-down',
        lines: [
          { who: 'Beat cop', text: 'Hale says the table held. I say keep walking. A SWAT ghost in a back room is still my problem when the report lands, and the report always lands on the guy who can spell.' },
          { who: 'you', text: 'The report will be thin.' },
          { who: 'Beat cop', text: 'Thin is how this town survives. Don\'t get thick, {you}. Thick is a commissioner and we just buried one of those. The shelf is full and the shelf leans and the sergeant reads.' }
        ],
        choices: [
          { label: 'Keep walking.' }
        ]
      }
    ],

    sal: [
      {
        id: 'sal-hot',
        rank: 1,
        title: 'Sal',
        where: 'Lucky Dog',
        lines: [
          { who: 'Sal', text: 'Lucky Dog\'s still hot. Five off the grill if your hands are steady. Kings or not, everybody eats, and everybody eats standing up with a napkin and no opinions.' },
          { who: 'you', text: 'Even Tony?' },
          { who: 'Sal', text: 'Tony complained about the onions. That\'s how I knew he wouldn\'t last. Picky men make loud corpses and quiet customers, and the quiet ones tip.' }
        ],
        choices: [
          { label: 'Save me one.' }
        ]
      },
      {
        id: 'sal-king',
        rank: 20,
        done: 's10',
        title: 'Sal',
        where: 'The grill',
        lines: [
          { who: 'Sal', text: 'King eats free once, then it\'s five again. I run a grill, not a coronation. If you want a throne, the bench outside is wood and it\'s got a nail in it.' },
          { who: 'you', text: 'Once is fair.' },
          { who: 'Sal', text: 'Roxy still wants hers angry and burnt. If she\'s yours, tell her the onions ain\'t a negotiation. Nobody negotiates with the onions and wins. Not bishops, not kings, nobody.' }
        ],
        choices: [
          { label: 'I will tell her.' }
        ]
      }
    ],

    anton: [
      {
        id: 'an-silk',
        rank: 1,
        title: 'Anton',
        where: 'Silk and Iron',
        lines: [
          { who: 'Anton', text: 'If you gotta ask the price, buy the bomber down the street. My rail\'s for people who already decided who they are, and decided it in a mirror, sober, with the door shut.' },
          { who: 'you', text: 'I am deciding in public.' },
          { who: 'Anton', text: 'Then don\'t do it in Santos colors. I don\'t press a dead crew\'s palette. The dead don\'t come in for a second fitting and they don\'t pay for the first one either.' }
        ],
        choices: [
          { label: 'Show me what fits.' }
        ]
      },
      {
        id: 'an-colors',
        rank: 14,
        done: 's5',
        title: 'Anton',
        where: 'After Santos',
        lines: [
          { who: 'Anton', text: 'Santos colors are last season. I pulled them off the model this morning and he looked relieved, like a man out of a cast. Mateo can be buried in something less ambitious. Ambition in a dead man\'s lapel is just clutter.' },
          { who: 'you', text: 'Dress the living. The dead already picked a look.' },
          { who: 'Anton', text: 'You\'re getting taste. How alarming. {you} might even survive a fitting if you stop walking in here dressed like a warrant with pockets and an opinion.' }
        ],
        choices: [
          { label: 'Another day.' }
        ]
      }
    ],

    nix: [
      {
        id: 'nix-crate',
        rank: 1,
        title: 'Nix',
        where: 'The crate row',
        lines: [
          { who: 'Nix', text: 'Slide the crate when the guard faces the water. Not before. Reyes paid that guard, or he did, so check the habit before you trust it and check it twice.' },
          { who: 'you', text: 'I trust the water more than the guard.' },
          { who: 'Nix', text: 'Smart. Water don\'t take a bribe, it just drowns you for free. It\'s the only honest deal in this city and the only one that keeps its word.' }
        ],
        choices: [
          { label: 'I know the timing.' }
        ]
      },
      {
        id: 'nix-reyes',
        rank: 12,
        done: 's3',
        title: 'Nix',
        where: 'After the pier',
        lines: [
          { who: 'Nix', text: 'Reyes ain\'t the one watching the water anymore. If you are, say so to the crews that still flinch at his name. They work cleaner and quieter when they know whose shadow they\'re in.' },
          { who: 'you', text: 'Tell them the pier has a new count.' },
          { who: 'Nix', text: 'I tell them once. After that they can watch you walk it, {you}. Fear is a schedule and you\'re the new schedule. Don\'t be late. Late gets people drowned and it gets me paperwork.' }
        ],
        choices: [
          { label: 'Once is enough.' }
        ]
      }
    ],

    rico: [
      {
        id: 'rico-bolts',
        rank: 1,
        title: 'Rico',
        where: 'The shell',
        lines: [
          { who: 'Rico', text: 'Five bolts. Torch the one that goes white, or the shell fights you and wins the argument with your hand. Ironwood steel used to come with Bishop\'s name in the story. Now it comes with a dent and a bad attitude.' },
          { who: 'you', text: 'I will watch the color.' },
          { who: 'Rico', text: 'Good. Heroes who rush a shell end up part of it and I don\'t pay overtime to scrape heroes off a frame. Metal don\'t care about your hurry, your name, or your haircut.' }
        ],
        choices: [
          { label: 'I am not rushing.' }
        ]
      },
      {
        id: 'rico-steel',
        rank: 12,
        done: 's4',
        title: 'Rico',
        where: 'After Bishop',
        lines: [
          { who: 'Rico', text: 'Ironwood steel was Bishop\'s sermon and now it\'s just steel. I like it better. Metal shouldn\'t have politics. People got plenty and theirs are embarrassing.' },
          { who: 'you', text: 'If his boys come for the stock, send them to me, not into a fight you don\'t want.' },
          { who: 'Rico', text: 'I send trouble uphill and you\'re uphill now. Congratulations, I think. Don\'t make me explain a torch to a mourner. Mourners grab and torches win and then everybody smells like burnt sleeve.' }
        ],
        choices: [
          { label: 'Send it uphill.' }
        ]
      }
    ],

    vega: [
      {
        id: 'vega-bag',
        rank: 1,
        title: 'Coach Vega',
        where: 'Iron Gym',
        lines: [
          { who: 'Coach Vega', text: 'Give the bag its combo back, then spend the points. The bag don\'t care what your name is. It\'s sand and leather and it\'s beaten better prospects than you in this same spot.' },
          { who: 'you', text: 'Tony cared.' },
          { who: 'Coach Vega', text: 'Tony telegraphed every punch with his shoulders, that\'s why we speak of him in the past tense. If you don\'t do the work, we speak of you the same way. Hands up, mouth shut.' }
        ],
        choices: [
          { label: 'I will hit the bag.' }
        ]
      },
      {
        id: 'vega-tony',
        rank: 8,
        done: 's1',
        title: 'Coach Vega',
        where: 'The bag',
        lines: [
          { who: 'Coach Vega', text: 'Tony telegraphed and now he\'s a lesson with a stone on it. You don\'t, yet. Roxy don\'t telegraph. Learn from the people still swinging and not from the fertilizer with good hair.' },
          { who: 'you', text: 'I am still swinging.' },
          { who: 'Coach Vega', text: 'Then the points on the board ain\'t jewelry. Spend them before a real fight spends you, {you}. Ugly and correct beats pretty and dead every time, and the pretty ones cry first.' }
        ],
        choices: [
          { label: 'I will spend them.' }
        ]
      }
    ],

    marla: [
      {
        id: 'marla-hook',
        rank: 1,
        title: 'Marla',
        where: 'Dock Yard',
        lines: [
          { who: 'Marla', text: 'The hook sways. Hit the strap, not the truck. My crew ain\'t a soft place to land a mistake and neither is the dock, it\'s concrete and it\'s mean.' },
          { who: 'you', text: 'I hear you.' },
          { who: 'Marla', text: 'Hearing\'s cheap, timing\'s the wage. Reyes used to time this yard like he owned the crane. Check that he still does before you duck, or don\'t check and learn it the loud way.' }
        ],
        choices: [
          { label: 'I will watch the hook.' }
        ]
      },
      {
        id: 'marla-dock',
        rank: 12,
        done: 's3',
        title: 'Marla',
        where: 'Your crane',
        lines: [
          { who: 'Marla', text: 'The hook\'s yours now. Don\'t drop it on my crew to prove a point to a dead captain. He won\'t applaud, he\'s under the harbor floor and he\'s busy.' },
          { who: 'you', text: 'Your people stay clear. The work stays paid.' },
          { who: 'Marla', text: 'Then we get along. Vince can park off my lines. I got enough heroes in cars, they miss the strap, hit the truck and then want a story. The story is you missed.' }
        ],
        choices: [
          { label: 'I will tell him.' }
        ]
      }
    ],

    dee: [
      {
        id: 'dee-lot',
        rank: 1,
        title: 'Dee',
        where: 'Lot 9',
        lines: [
          { who: 'Dee', text: 'Shift into the gold. A fast car climbs mean. Bring me something that ain\'t already a confession on wheels with a bad muffler and one working light.' },
          { who: 'you', text: 'Vince likes a confession.' },
          { who: 'Dee', text: 'Vince likes being alive at the end of the block. Different tastes. I can tune either one, I can\'t tune your judgment, that costs more than the Ghost Widebody and you\'d wreck it anyway.' }
        ],
        choices: [
          { label: 'Show me the lot.' }
        ]
      },
      {
        id: 'dee-van',
        rank: 12,
        done: 's3',
        title: 'Dee',
        where: 'After the docks',
        lines: [
          { who: 'Dee', text: 'The docks need a van that don\'t stall and a coupe that don\'t announce itself to every badge Hale failed to pay. Quiet is extra and leaving is the whole product.' },
          { who: 'you', text: 'Build for quiet and for leaving.' },
          { who: 'Dee', text: 'Don\'t cheap out on leaving, {you}. Cheap leaving is a coffin with a gear shift and you already got one of those in the lot, it\'s the red one.' }
        ],
        choices: [
          { label: 'I will not.' }
        ]
      }
    ]
  };

  function absorb(extra) {
    if (!extra) return;
    Object.keys(extra).forEach(function (k) {
      if (!DIALOGUE[k]) DIALOGUE[k] = [];
      var have = {};
      DIALOGUE[k].forEach(function (sc) { if (sc && sc.id) have[sc.id] = true; });
      (extra[k] || []).forEach(function (sc) {
        if (!sc || (sc.id && have[sc.id])) return;
        DIALOGUE[k].push(sc);
        if (sc.id) have[sc.id] = true;
      });
    });
    G.Dialogue = DIALOGUE;
    if (G.World) G.World.DIALOGUE = DIALOGUE;
  }

  G.Dialogue = DIALOGUE;
  if (G.World) G.World.DIALOGUE = DIALOGUE;
  G.registerDialogue = absorb;
  if (G.DialogueExtra) absorb(G.DialogueExtra);
})(window.Glaia = window.Glaia || {});
