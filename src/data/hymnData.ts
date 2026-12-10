/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { HymnItem } from '../types';

export const mockHymns: HymnItem[] = [
  {
    id: 'sop-1',
    number: 1,
    title: 'Come, Thou Long Expected Jesus',
    category: 'Advent & Expectation',
    isTodayService: true,
    isPrebundledOffline: true,
    stanzas: [
      {
        number: 1,
        lines: [
          'Come, thou long expected Jesus,',
          'born to set thy people free;',
          'from our fears and sins release us,',
          'let us find our rest in thee.',
          "Israel's strength and consolation,",
          'hope of all the earth thou art;',
          'dear desire of every nation,',
          'joy of every longing heart.'
        ]
      },
      {
        number: 2,
        lines: [
          'Born thy people to deliver,',
          'born a child and yet a King,',
          'born to reign in us forever,',
          'now thy gracious kingdom bring.',
          "By thine own eternal spirit",
          'rule in all our hearts alone;',
          "by thine all sufficient merit,",
          'raise us to thy glorious throne.'
        ]
      }
    ]
  },
  {
    id: 'sop-2',
    number: 2,
    title: 'In Christ Alone',
    category: 'Faith & Salvation',
    isTodayService: false,
    isPrebundledOffline: true,
    stanzas: [
      {
        number: 1,
        lines: [
          'In Christ alone my hope is found;',
          'He is my light, my strength, my song;',
          'this Cornerstone, this solid ground,',
          'firm through the fiercest drought and storm.',
          'What heights of love, what depths of peace',
          'when fears are stilled, when strivings cease;',
          'my Comforter, my All in All;',
          'here in the love of Christ I stand.'
        ]
      },
      {
        number: 2,
        lines: [
          'In Christ alone who took on flesh;',
          'fullness of God in helpless babe.',
          'This gift of love and righteousness',
          'scorned by the ones He came to save;',
          "'til on that cross as Jesus died",
          'the wrath of God was satisfied;',
          "for ev'ry sin on Him was laid;",
          'here in the death of Christ I live.'
        ]
      },
      {
        number: 3,
        lines: [
          'There in the ground His body lay;',
          'Light of the world by darkness slain.',
          'Then bursting forth in glorious day,',
          'up from the grave He rose again!',
          'And as He stands in victory,',
          "sin's curse has lost its grip on me;",
          'for I am His and He is mine,',
          'bought with the precious blood of Christ!'
        ]
      },
      {
        number: 4,
        lines: [
          'No guilt in life, no fear in death;',
          "this is the pow'r of Christ in me.",
          "From life's first cry to final breath,",
          'Jesus commands my destiny.',
          "No pow'r of hell, no scheme of man",
          'can ever pluck me from His hand;',
          "'til He returns or calls me home,",
          "here in the pow'r of Christ I'll stand!"
        ]
      }
    ]
  },
  {
    id: 'sop-3',
    number: 3,
    title: 'What Can Wash Away My Sin',
    category: 'Salvation & Cleansing',
    chorusPosition: 'after-each-stanza',
    isTodayService: false,
    isPrebundledOffline: true,
    stanzas: [
      {
        number: 1,
        lines: [
          'What can wash away my sin?',
          'Nothing but the blood of Jesus.',
          'What can make me whole again?',
          'Nothing but the blood of Jesus.'
        ]
      },
      {
        number: 2,
        lines: [
          'For my pardon this I see:',
          'nothing but the blood of Jesus.',
          'For my cleansing this my plea:',
          'nothing but the blood of Jesus.'
        ]
      },
      {
        number: 3,
        lines: [
          'Nothing can for sin atone:',
          'nothing but the blood of Jesus.',
          'Naught of good that I have done:',
          'nothing but the blood of Jesus.'
        ]
      },
      {
        number: 4,
        lines: [
          'This is all my hope and peace:',
          'nothing but the blood of Jesus.',
          'This is all my righteousness:',
          'nothing but the blood of Jesus.'
        ]
      }
    ],
    chorus: [
      'O precious is the flow',
      'that makes me white as snow;',
      'no other fount I know;',
      'nothing but the blood of Jesus.'
    ]
  },
  {
    id: 'sop-4',
    number: 4,
    title: 'I Hunger and I Thirst',
    category: 'Communion & Devotion',
    isTodayService: false,
    isPrebundledOffline: true,
    stanzas: [
      {
        number: 1,
        lines: [
          'I hunger and I thirst:',
          'Jesu, my manna be;',
          'ye living waters, burst',
          'out of the rock for me.'
        ]
      },
      {
        number: 2,
        lines: [
          'Thou bruised and broken Bread,',
          'my life-long wants supply;',
          'as living souls are fed,',
          'O feed me, or I die.'
        ]
      },
      {
        number: 3,
        lines: [
          'Thou true life-giving Vine,',
          'let me thy sweetness prove;',
          'renew my life with thine,',
          'refresh my soul with love.'
        ]
      },
      {
        number: 4,
        lines: [
          'Rough paths my feet have trod',
          'since first their course began:',
          'feed me, thou Bread of God;',
          'help me, thou Son of Man.'
        ]
      },
      {
        number: 5,
        lines: [
          'For still the desert lies',
          'my thirsting soul before:',
          'O living waters, rise',
          'within me evermore.'
        ]
      }
    ]
  },
  {
    id: 'sop-5',
    number: 5,
    title: 'Lord, Dismiss Us with Thy Blessing',
    category: 'Benediction & Closing',
    isTodayService: false,
    isPrebundledOffline: true,
    stanzas: [
      {
        number: 1,
        lines: [
          'Lord, dismiss us with Thy blessing;',
          'Fill our hearts with joy and peace;',
          'Let us each. Thy love possessing.',
          'Triumph in redeeming grace:',
          'Oh, refresh us, oh refresh us,',
          'Traveling through this wilderness'
        ]
      },
      {
        number: 2,
        lines: [
          'Thanks we give and adoration',
          "For Thy Gospel's joyful sound;",
          'May the fruits of Thy salvation',
          'In our hearts and lives abound:',
          'Evertaithful, ever faithful',
          'To the truth may we be found.'
        ]
      },
      {
        number: 3,
        lines: [
          'So that when Thy love shall call us,',
          'Saviour, from the world away,',
          'Let no fear of death appall us,',
          'Glad Thy summons to obey:',
          'May we ever, may we ever',
          'Reign with Thee in endless day. Amen.'
        ]
      }
    ]
  }
];

export function searchHymns(query: string, source: HymnItem[] = mockHymns): HymnItem[] {
  const term = query.trim().toLowerCase();
  if (!term) return source;

  const isNumberQuery = /^\d+$/.test(term);
  if (isNumberQuery) {
    const num = parseInt(term, 10);
    return source.filter(h => h.number === num || h.number.toString().includes(term));
  }

  return source.filter(h => {
    if (h.title.toLowerCase().includes(term)) return true;
    if (h.category.toLowerCase().includes(term)) return true;
    if (h.author && h.author.toLowerCase().includes(term)) return true;
    if (h.chorus && h.chorus.some(line => line.toLowerCase().includes(term))) return true;
    return h.stanzas.some(s => s.lines.some(line => line.toLowerCase().includes(term)));
  });
}
