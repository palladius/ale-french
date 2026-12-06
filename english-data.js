// english-data.js — GHI #1: English Homophones (There / They're / Their)
// Exports window.ENGLISH_DATA (browser) and module.exports (Node / TDD).
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.ENGLISH_DATA = api;
  }
})(typeof window !== 'undefined' ? window : globalThis, function () {
  const AUDIO_BASE = 'audio/en/';

  function phraseToSlug(text) {
    return String(text || '')
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[’']/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  function getAudioPath(slugOrText) {
    const slug = /^[a-z0-9-]+$/.test(String(slugOrText || ''))
      ? String(slugOrText)
      : phraseToSlug(slugOrText);
    return `${AUDIO_BASE}${slug}.mp3`;
  }

  const RULES = {
    there: {
      key: 'there',
      label: 'THERE',
      icon: '📍',
      short: 'Place / Existence',
      trick: 'Contains HERE (t-HERE)! Look over t-HERE!',
      color: '#2563eb',
      bg: '#dbeafe'
    },
    their: {
      key: 'their',
      label: 'THEIR',
      icon: '👑',
      short: 'Belongs to them',
      trick: 'Contains HEIR 👑 and the letter I (people own it)!',
      color: '#7c3aed',
      bg: '#ede9fe'
    },
    "they're": {
      key: "they're",
      label: "THEY'RE",
      icon: '🛟',
      short: 'They are',
      trick: "Has the lifebuoy apostrophe ' (They are → They're)!",
      color: '#ea580c',
      bg: '#ffedd5'
    }
  };

  // 24 unique kid-friendly sentences from Ale's world (exact 8 there / 8 their / 8 they're)
  const RAW_SENTENCES = [
    // === 8 THERE (Place / Existence) ===
    {
      id: 'en-there-1',
      before: 'Look over ',
      after: '! A friendly green dragon is waving from the castle tower.',
      answer: 'there',
      emoji: '🐉',
      explanation: '📍 THERE points to a place (t-HERE = over HERE/THERE)!'
    },
    {
      id: 'en-there-2',
      before: '',
      after: " is a secret trapdoor hidden beneath Mrs. Cole's dusty rug.",
      answer: 'there',
      emoji: '🏚️',
      explanation: '📍 THERE is used for existence ("There is a secret trapdoor")!'
    },
    {
      id: 'en-there-3',
      before: 'Put the glowing magic sword right ',
      after: ' next to the dungeon gate.',
      answer: 'there',
      emoji: '⚔️',
      explanation: '📍 THERE shows the exact spot/place (right t-HERE)!'
    },
    {
      id: 'en-there-4',
      before: '',
      after: ' are three little puffins splashing happily in Zurich lake.',
      answer: 'there',
      emoji: '🐧',
      explanation: '📍 THERE introduces things that exist ("There are three puffins")!'
    },
    {
      id: 'en-there-5',
      before: 'Wait right ',
      after: ' while Dad pulls the crispy pizza from the hot oven!',
      answer: 'there',
      emoji: '🍕',
      explanation: '📍 THERE means "in that place" (contains HERE → t-HERE)!'
    },
    {
      id: 'en-there-6',
      before: 'Is ',
      after: ' a golden key inside the Mystery House diary?',
      answer: 'there',
      emoji: '🗝️',
      explanation: '📍 THERE asks whether something exists ("Is there a key?")!'
    },
    {
      id: 'en-there-7',
      before: 'We rode our tandem bike all the way ',
      after: ' before lunchtime.',
      answer: 'there',
      emoji: '🚲',
      explanation: '📍 THERE means "to that place" (all the way t-HERE)!'
    },
    {
      id: 'en-there-8',
      before: '',
      after: ' was a tiny hedgehog hiding behind the classroom bookshelf.',
      answer: 'there',
      emoji: '🦔',
      explanation: '📍 THERE starts a story about something existing ("There was...")!'
    },

    // === 8 THEIR (Belongs to them — HEIR 👑) ===
    {
      id: 'en-their-1',
      before: 'Ale and Seby parked ',
      after: ' speedy tandem bike beside the lake.',
      answer: 'their',
      emoji: '🚲',
      explanation: '👑 THEIR shows ownership: the bike belongs to Ale and Seby (HEIR)!'
    },
    {
      id: 'en-their-2',
      before: 'The cheeky dragons dropped ',
      after: ' shiny map on the dungeon floor.',
      answer: 'their',
      emoji: '🗺️',
      explanation: '👑 THEIR means it belongs to the dragons (contains HEIR)!'
    },
    {
      id: 'en-their-3',
      before: 'All the children opened ',
      after: ' colourful notebooks in the classroom.',
      answer: 'their',
      emoji: '📓',
      explanation: '👑 THEIR shows possession: the notebooks belong to the children!'
    },
    {
      id: 'en-their-4',
      before: 'The hungry puffins carried ',
      after: ' silver fish back to the cliff.',
      answer: 'their',
      emoji: '🐟',
      explanation: '👑 THEIR means the fish belong to the puffins (t-HEIR)!'
    },
    {
      id: 'en-their-5',
      before: 'Did the knights polish ',
      after: ' magic swords before the quest?',
      answer: 'their',
      emoji: '🛡️',
      explanation: '👑 THEIR shows ownership: the magic swords belong to the knights!'
    },
    {
      id: 'en-their-6',
      before: 'The twins baked ',
      after: ' favourite pepperoni pizza in the stone oven.',
      answer: 'their',
      emoji: '🍕',
      explanation: '👑 THEIR shows it belongs to the twins (HEIR 👑)!'
    },
    {
      id: 'en-their-7',
      before: 'Mrs. Cole found ',
      after: ' lost compass inside the Mystery House attic.',
      answer: 'their',
      emoji: '🧭',
      explanation: '👑 THEIR means the lost compass belongs to them!'
    },
    {
      id: 'en-their-8',
      before: 'The brave explorers packed ',
      after: ' warm scarves for the snowy hike.',
      answer: 'their',
      emoji: '🧣',
      explanation: '👑 THEIR shows ownership: the scarves belong to the explorers!'
    },

    // === 8 THEY'RE (They are — lifebuoy apostrophe 🛟) ===
    {
      id: 'en-theyre-1',
      before: '',
      after: ' exploring the dark dungeon with a bright yellow torch!',
      answer: "they're",
      emoji: '🔦',
      explanation: "🛟 THEY'RE = They are! Try saying 'They are exploring' — it fits!"
    },
    {
      id: 'en-theyre-2',
      before: 'Listen! ',
      after: ' singing a funny song on the school playground.',
      answer: "they're",
      emoji: '🎵',
      explanation: "🛟 THEY'RE = They are! ('They are singing' makes perfect sense!)"
    },
    {
      id: 'en-theyre-3',
      before: 'Look at the puffins — ',
      after: ' diving straight into the chilly blue water.',
      answer: "they're",
      emoji: '🌊',
      explanation: "🛟 THEY'RE = They are! The apostrophe ' saves the missing letter 'a'!"
    },
    {
      id: 'en-theyre-4',
      before: 'Hurry up, because ',
      after: ' slicing the hot Margherita pizza right now!',
      answer: "they're",
      emoji: '🍕',
      explanation: "🛟 THEY'RE = They are! ('because they are slicing the pizza!')"
    },
    {
      id: 'en-theyre-5',
      before: '',
      after: ' cycling past Zurich lake on a bright red tandem bike.',
      answer: "they're",
      emoji: '🚴',
      explanation: "🛟 THEY'RE = They are! ('They are cycling past Zurich lake!')"
    },
    {
      id: 'en-theyre-6',
      before: 'Do you think ',
      after: " ready to solve Mrs. Cole's midnight riddle?",
      answer: "they're",
      emoji: '🔮',
      explanation: "🛟 THEY'RE = They are! ('Do you think they are ready?')"
    },
    {
      id: 'en-theyre-7',
      before: '',
      after: ' painting emerald dragons on the classroom art wall.',
      answer: "they're",
      emoji: '🎨',
      explanation: "🛟 THEY'RE = They are! ('They are painting emerald dragons!')"
    },
    {
      id: 'en-theyre-8',
      before: "Don't worry about the knights — ",
      after: ' already safe inside the fortress.',
      answer: "they're",
      emoji: '🏰',
      explanation: "🛟 THEY'RE = They are! ('they are already safe inside!')"
    }
  ];

  const SENTENCES = RAW_SENTENCES.map((item) => {
    const formattedAnswer =
      item.before.trim() === ''
        ? item.answer.charAt(0).toUpperCase() + item.answer.slice(1)
        : item.answer;
    const fullSentence = `${item.before}${formattedAnswer}${item.after}`.replace(/\s+/g, ' ').trim();
    return {
      ...item,
      fullSentence,
      audioSlug: item.id
    };
  });

  function shuffle(arr, rng) {
    const copy = arr.slice();
    const rand = typeof rng === 'function' ? rng : Math.random;
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function buildEnglishExamDeck(count = 10, rng = Math.random) {
    const target = Math.min(Math.max(1, Number(count) || 10), SENTENCES.length);
    const buckets = {
      there: shuffle(SENTENCES.filter((s) => s.answer === 'there'), rng),
      their: shuffle(SENTENCES.filter((s) => s.answer === 'their'), rng),
      "they're": shuffle(SENTENCES.filter((s) => s.answer === "they're"), rng)
    };
    const perBucket = Math.floor(target / 3);
    const picked = [];
    const leftover = [];

    for (const key of ['there', 'their', "they're"]) {
      const b = buckets[key];
      picked.push(...b.slice(0, perBucket));
      leftover.push(...b.slice(perBucket));
    }

    const remainder = target - picked.length;
    if (remainder > 0) {
      picked.push(...shuffle(leftover, rng).slice(0, remainder));
    }

    return shuffle(picked, rng);
  }

  return {
    AUDIO_BASE,
    RULES,
    SENTENCES,
    phraseToSlug,
    getAudioPath,
    buildEnglishExamDeck
  };
});
