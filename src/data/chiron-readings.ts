type ChironReading = {
  wound: string;
  shadow: string;
  gift: string;
};

// Zodiac order, starting at 0° Aries. The sign describes the style of the pattern.
export const signReadings: ChironReading[] = [
  { // Aries
    wound: 'The tender moment may be the instant before you say “I want.” You might find it easy to defend a friend and surprisingly hard to make the first move on your own behalf.',
    shadow: 'If you identify with being easygoing, the part of you that wants to lead can come out sideways. You wait for someone else to choose, then find fault with every choice they make.',
    gift: 'Directness can be a form of generosity. Offer a preference before anyone asks, then leave room for a different answer. You can show others how to take a stand without turning a difference into a contest.',
  },
  { // Taurus
    wound: 'Enjoyment can feel precarious, as though getting attached to something good will make losing it unbearable. Even with time to spare, you may save your favorite things for a more secure tomorrow.',
    shadow: 'Prudence makes a convincing cover for longing. You might call someone else indulgent for taking an afternoon off while quietly wishing you could give yourself the same unhurried pleasure.',
    gift: 'You can teach the difference between keeping something safe and letting it sustain you. Use the good cup on an ordinary morning. Notice which small comforts still matter when nobody else knows what they cost.',
  },
  { // Gemini
    wound: 'Having your words taken the wrong way may sting more than disagreement itself. You might rehearse a simple question until the conversation has moved on, trying to account for every possible interpretation.',
    shadow: 'The clever interpreter can speak fluently for everyone except you. A joke, an extra footnote, or a quick change of subject may hide the part that wants to say, “I don’t understand yet.”',
    gift: 'Your ear for ambiguity can make you a generous translator. Try asking what someone meant before supplying the missing words. An honest question from you may be just what a quieter person needed to hear.',
  },
  { // Cancer
    wound: 'You may wonder whether there will still be a place for you when you have nothing to give. Being the one who remembers everyone’s birthdays can feel safer than admitting you hope someone remembers yours.',
    shadow: 'The devoted caregiver can keep a private ledger. Each favor becomes a hint about what you need, and every missed hint seems to confirm that nobody knows how to care for you.',
    gift: 'You have a feel for the small gestures that make belonging tangible. Give others a chance to learn yours. Ask for one particular kindness, such as a call after a difficult day, and let it count when it comes.',
  },
  { // Leo
    wound: 'The exposed feeling may come just after you share something you love. A lukewarm response can make you wish you had kept your enthusiasm private, even when you are proud of what you made.',
    shadow: 'You might become the audience everyone wants while dismissing your own desire for applause as vanity. Notice whose confidence irritates you. They may be taking a pleasure you have quietly forbidden yourself.',
    gift: 'You know how much courage an unguarded moment can take. Celebrate a specific detail in someone else’s work, then let a compliment about your own land without a joke or an apology.',
  },
  { // Virgo
    wound: 'A small mistake may feel like a verdict on your whole contribution. You can remember the one line you got wrong long after everyone else has put the finished work to good use.',
    shadow: 'The inner critic sometimes borrows the voice of a helpful editor. You keep polishing a draft, or correct someone who wanted encouragement, because unfinished work brings your own uncertainty too close.',
    gift: 'Your discernment is especially useful when you can tell which details deserve attention and which can wait. Ask what would make a task easier for the person doing it, including when that person is you.',
  },
  { // Libra
    wound: 'Making a choice that disappoints someone can feel like a breach of loyalty. You may know exactly what each side deserves and lose sight of the fact that you have a stake in the outcome too.',
    shadow: 'A peacemaker can hand the burden of choosing to someone else, then resent their power. Calling the other person demanding may disguise the force of a wish you have never put into words.',
    gift: 'You can make a negotiation fairer by bringing your own terms to the table. Try saying what would work for you before asking for a compromise. Two clear preferences give everyone something real to work with.',
  },
  { // Scorpio
    wound: 'Letting someone know how much they matter may feel like handing them leverage. The more precious a bond becomes, the more tempting it can be to look for guarantees before revealing anything tender.',
    shadow: 'The watchful detective may set a test that the other person never agreed to take. You might go quiet to see who follows, then read their respect for your space as indifference.',
    gift: 'You can honor the weight of a confidence without demanding one in return. Name what you would like to know, share only what feels appropriate, and let trust grow through small promises kept over time.',
  },
  { // Sagittarius
    wound: 'Changing your mind can feel like losing a whole map of the world. A question about a cherished belief may sound like a challenge to the person you hoped to become by living it.',
    shadow: 'The enthusiastic teacher may rush to turn a disappointment into a lesson. If every detour has to mean something, there is little room for the honest traveler who feels lost and needs to ask for directions.',
    gift: 'You can make curiosity more inviting than certainty. Tell the story of a belief you revised, including what you still value about it. That gives others permission to learn without disowning their earlier selves.',
  },
  { // Capricorn
    wound: 'You might keep waiting for a respected authority to declare you ready. Even after meeting a difficult standard, it can seem that the next responsibility will finally earn you the right to trust your judgment.',
    shadow: 'An inner taskmaster can turn ambition into an endless apprenticeship. You carry the hardest assignment in silence and feel impatient with people who ask for guidance you wish you had received.',
    gift: 'Your experience can make you a thoughtful mentor. Set a clear finish line for one commitment and honor it. When you explain how you learned a skill, include the people and support that made it possible.',
  },
  { // Aquarius
    wound: 'Being understood by a group may come with a difficult question: which parts of yourself will you have to edit to stay welcome? Even a friendly invitation can bring that bargain to mind.',
    shadow: 'The independent outsider can reject a circle before it has a chance to say yes. Looking down on a shared ritual may protect a very ordinary wish to be included in it.',
    gift: 'You can design forms of belonging that leave room for dissent. Join one activity on your own terms and notice who makes space for your differences. Offer the same welcome to the next unfamiliar voice.',
  },
  { // Pisces
    wound: 'You may find it hard to tell where compassion ends and responsibility begins. Leaving someone with an unresolved feeling can seem unkind, even when they only wanted a companion for a few minutes.',
    shadow: 'The rescuer can imagine a whole story around another person’s silence. In trying to give them the ending you long for, you may lose track of what they asked for and what you can offer.',
    gift: 'Your imagination can give a feeling a shape through a song, an image, or a few well-chosen words. Ask whether someone wants company or ideas. You can listen closely and still keep your plans for the evening.',
  },
];

// The first entry is the 1st house. Houses locate the pattern in everyday life.
export const houseReadings: ChironReading[] = [
  { // 1st
    wound: 'First impressions may carry unusual weight. Walking into a room of strangers, you might notice your posture, clothes, or voice through an imagined observer’s eyes before you have even looked around the room.',
    shadow: 'A well-practiced public face can start to make decisions for you. If you always introduce yourself as the capable one, admitting that you are new to something can feel strangely out of character.',
    gift: 'You can put newcomers at ease because you notice the awkwardness of an entrance. At your next introduction, share one thing that interests you today instead of reaching for a familiar title.',
  },
  { // 2nd
    wound: 'Questions about what belongs to you can surface when you put a price on your time. Naming a fee for work you enjoy may feel like asking someone to put a value on you as a person.',
    shadow: 'The generous friend may give away hours of work and then feel invisible when nobody notices the cost. A private rule that good people never count can make an honest exchange difficult.',
    gift: 'You can name the resources behind an apparently effortless skill. Write down what one recent favor took in time, tools, and practice. Which part did you freely want to give, and which deserved a conversation?',
  },
  { // 3rd
    wound: 'A sibling’s interruption, a classroom correction, or a neighborhood joke might come to mind when you try to get a word in. Ordinary exchanges can bring back the feeling of being the last person heard.',
    shadow: 'You may slip into the family role of the quiet one or the walking encyclopedia. Both roles can spare you the risk of offering a half-formed thought and waiting to see how it is received.',
    gift: 'You can change the rhythm of everyday conversation. Return to the person who got cut off and ask how their story ended. When it happens to you, try a simple “I’d like to finish that thought.”',
  },
  { // 4th
    wound: 'Home may be the place where an inherited idea of loyalty rubs against your need for privacy. Even a small decision about who holds a spare key can carry the weight of family expectations.',
    shadow: 'The keeper of family traditions might preserve a routine nobody enjoys because changing it feels disloyal. Rejecting every tradition on principle can leave the same old rules in charge of your choices.',
    gift: 'You can build a home with a living history. Choose one custom to keep, one to adapt, and one to retire. Ask the people sharing your space what makes an ordinary evening feel like coming home.',
  },
  { // 5th
    wound: 'Play can feel surprisingly risky when you have no talent to prove and no useful outcome to show. A casual invitation to dance, flirt, or join a game might suddenly feel like an audition.',
    shadow: 'The judge in the audience can follow you into an empty studio. You may turn every hobby into a project with targets, or dismiss an activity as childish just when it starts to feel fun.',
    gift: 'You can help others rediscover the pleasure of being a beginner. Make something you have no plans to sell, post, or improve. Pay attention to the moment you forget to wonder how it looks.',
  },
  { // 6th
    wound: 'Daily work may bring up the fear that your place depends on being indispensable. A full inbox or a sink of dishes can feel like a personal summons, even when the task belongs to several people.',
    shadow: 'The reliable helper can quietly take over every recurring job, then feel let down when nobody steps in. Doing it all yourself may also protect you from having to ask for a fairer routine.',
    gift: 'You notice the invisible tasks that keep a household or team running. Make one of them visible by describing what it involves and agreeing on who will do it next. Include yourself among the people the routine should serve.',
  },
  { // 7th
    wound: 'In a close partnership, renegotiating an agreement can feel like putting the bond itself on trial. You may keep an arrangement made years ago because you worry that asking for a change sounds like withdrawing your commitment.',
    shadow: 'A partner can become the designated strong one, romantic one, or difficult one. Look closely at a quality you keep assigning to them. Is there a version of it you rarely allow yourself to express?',
    gift: 'You can treat a partnership as a conversation that changes with both people. Revisit one small agreement, such as how you spend weekends. Each person gets to say what still works and what they miss.',
  },
  { // 8th
    wound: 'Receiving help may raise a question about the unspoken price of accepting it. A shared expense, an inheritance, or an intimate disclosure can make the line between closeness and obligation especially important to you.',
    shadow: 'The part that prizes self-sufficiency may rush to settle every debt, including kindnesses nobody expects you to repay. You might find it easier to be owed a favor than to let another person see you need one.',
    gift: 'You can bring clarity to exchanges people often leave vague. Before sharing a resource, ask what each person expects in return and what stays private. A clear agreement can leave more room for genuine generosity.',
  },
  { // 9th
    wound: 'A university, a faith community, or a new country can bring up doubts about who gets to claim knowledge. You might hesitate to question a respected teacher or feel caught between two traditions you care about.',
    shadow: 'The model student can collect qualifications long after a personal conviction has taken shape. At the other extreme, dismissing every expert can conceal how much you still want a teacher’s blessing.',
    gift: 'You can build a bridge between inherited teachings and lived experience. Put a principle you learned beside a moment that complicated it. Describe both fairly before deciding what you would pass on to a student of your own.',
  },
  { // 10th
    wound: 'Public recognition may feel uncomfortable when the achievement people admire bears little resemblance to the work you find meaningful. A promotion or an introduction by title can bring that gap into sharp focus.',
    shadow: 'A professional persona can gradually crowd out the person who chose the work. You may pursue another visible milestone to avoid asking whether you still want the future everyone congratulates you on building.',
    gift: 'You can make room for quieter definitions of success in public life. When describing a project, name a contribution that rarely gets credit. What would you want a younger colleague to learn from watching how you work?',
  },
  { // 11th
    wound: 'Friendships and shared causes can expose a difference between having a role and feeling wanted. Organizing every gathering may leave you wondering whether anyone would call if you stopped making the plans.',
    shadow: 'A group’s unofficial organizer can know everyone’s schedule while keeping a personal hope out of the conversation. Working tirelessly for a collective goal may hide the wish to ask the group for something of your own.',
    gift: 'You can spot the difference between a full calendar and a reciprocal friendship. Invite one person to join you in something you actually want to do. Give others a chance to set the next gathering in motion.',
  },
  { // 12th
    wound: 'Quiet time may bring feelings that have no clear story attached to them. After a busy stretch, you might find it easier to fill another hour with activity than to sit with an unexpected sense of longing.',
    shadow: 'The wish to retreat can hide behind constant availability. You may fantasize about disappearing for a month while finding it almost impossible to tell someone you would like a single evening alone.',
    gift: 'You can give private experience a place without explaining it to anyone. Reserve a little unclaimed time, sketch an image from a dream, or take a walk without a destination. Notice which kinds of solitude leave you ready to reconnect.',
  },
];

export const chironFaqs = [
  {
    question: 'Can I find my Chiron sign without a birth time?',
    answer: 'Yes, in most cases. The calculator estimates the position at noon and omits the Ascendant, Midheaven, and houses. If Chiron changed signs that day, the result is uncertain.',
  },
  {
    question: 'How accurate is the Chiron calculator?',
    answer: 'It estimates Chiron’s tropical position by interpolating between NASA/JPL Horizons data points. Check a precise ephemeris near a sign or house boundary, where a small difference can change the reading.',
  },
  {
    question: 'Why do people born years apart share my Chiron sign?',
    answer: 'Chiron moves slowly and spends several years in each sign. Its house and angles to other planets can differ considerably between charts, even for people with the same birthday.',
  },
  {
    question: 'What does Chiron retrograde mean in a birth chart?',
    answer: 'Retrograde means Chiron appeared to move backward through the zodiac as seen from Earth. Some astrologers read this as a more private expression of the theme. It does not imply a deeper wound.',
  },
  {
    question: 'Does everyone have a Chiron placement?',
    answer: 'Yes. Some chart wheels hide minor bodies by default. Look for Chiron, its key-shaped symbol ⚷, or its catalog number, 2060, in the chart settings.',
  },
  {
    question: 'Which house system should I choose: Placidus, Whole Sign, or Equal House?',
    answer: 'Placidus (time-based quadrant division) is the modern Western default and works across latitudes up to ±66.5°. Whole Sign aligns each full 30° zodiac sign with one house starting at your Rising sign, making transit and beginner reading straightforward—and serves as our automatic fallback near the polar circles. Equal House places every house cusp exactly 30° from your exact Ascendant degree. Classical and space-based systems such as Koch, Campanus, Regiomontanus, and Porphyry divide the sky differently around the same four cardinal angles (ASC, DSC, MC, IC).',
  },
  {
    question: 'What is the difference between Tropical and Sidereal (Lahiri) zodiac modes?',
    answer: 'Western astrology uses the Tropical zodiac anchored to the March equinox (0° Aries) and Earth’s seasons. Vedic astrology uses the Sidereal zodiac (commonly Lahiri Chitrapaksha ayanamsa, currently ~24° behind Tropical) aligned with fixed star constellations. Switching frameworks shifts zodiac sign labels without changing the actual sky or geometric aspects.',
  },
];
