/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { NestedListItem, ScriptureReference } from '../../types';
import triumphantBannerImg from '../../assets/images/triumphant_believer_banner_1797418365271.jpg';

export const DEMO_PDF_PUBLIC_URL = '/assets/aistudio/truimphant_believeer_35dc8a09.pdf';
export const DEMO_PDF_FILENAME = 'truimphant believeer.pdf';
export const DEMO_PDF_PAGE_COUNT = 26;
export const DEMO_PDF_SIZE_BYTES = 1510607;

export type DemoPublicationStatus = 'published' | 'draft';

export interface DemoExtractionWarning {
  id: string;
  severity: 'error' | 'warning' | 'info';
  targetType: 'document' | 'foreword' | 'preface' | 'introductoryStudy' | 'lesson';
  targetId: string;
  pageRef: string;
  field: string;
  sourceText: string;
  message: string;
  resolved: boolean;
}

export interface DemoFrontMatterSection {
  id: 'foreword' | 'preface';
  title: string;
  pages: string;
  startPage: number;
  endPage: number;
  paragraphs: string[];
  signatoryName: string;
  signatoryOffice: string;
  academicSessionLabel: string;
  fellowshipLine?: string;
  scriptureReferences: ScriptureReference[];
  rawSourceOcr: string;
}

export interface DemoIntroSubsection {
  id: string;
  heading: string;
  scriptureRef: string;
  paragraphs: string[];
}

export interface DemoIntroductoryStudy {
  id: string;
  theme: string;
  title: string;
  pages: string;
  startPage: number;
  endPage: number;
  textRef: string;
  textScriptures: string[];
  introductionParagraphs: string[];
  subsections: DemoIntroSubsection[];
  conclusion: string;
  memoryVerseRef: string;
  memoryVerseText: string;
  scriptureReferences: ScriptureReference[];
  publicationStatus: DemoPublicationStatus;
  rawSourceOcr: string;
}

export interface DemoLesson {
  id: string;
  lessonNumber: number;
  studyHeading: string | null;
  hasExplicitStudyHeadingInPdf: boolean;
  theme: string;
  subTheme: string | null;
  topic: string;
  textRef: string;
  textScriptures: string[];
  aims: string[];
  introductionParagraphs: string[];
  nestedStudyGuide: NestedListItem[];
  conclusion: string;
  conclusionLabelPresentInPdf: boolean;
  foodForThought: string;
  memoryVerseRef: string;
  memoryVerseTranslation: string | null;
  memoryVerseText: string;
  prayerPoints: string[];
  startPage: number;
  endPage: number;
  scheduledDate: string;
  publicationStatus: DemoPublicationStatus;
  scriptureReferences: ScriptureReference[];
  rawSourceOcr: string;
  extractionNotes: string[];
}

export interface DemoThemeBannerAsset {
  id: string;
  title: string;
  subtitle: string;
  imageUrl?: string;
  backgroundStyle: string;
  accentHex: string;
  sourceLabel: string;
}

export interface DemoSeriesMetadata {
  id: string;
  title: string;
  theme: string;
  academicSession: string;
  semesterLabel: string;
  meetingDay: string;
  hasCoverPageInPdf: boolean;
  hasTableOfContentsInPdf: boolean;
  linkedBannerId: string | null;
  customBannerPreviewUrl: string | null;
}

export interface DemoBibleStudyWorkspaceState {
  version: number;
  lastUploadedFilename: string;
  lastUploadedPageCount: number;
  lastUploadedSizeBytes: number;
  lastUploadedSha256: string;
  importMode: 'preview_only_simulated' | 'local_upload_simulated';
  series: DemoSeriesMetadata;
  foreword: DemoFrontMatterSection;
  preface: DemoFrontMatterSection;
  introductoryStudy: DemoIntroductoryStudy;
  lessons: DemoLesson[];
  warnings: DemoExtractionWarning[];
}

export const DEMO_BANNER_PRESETS: DemoThemeBannerAsset[] = [
  {
    id: 'banner-triumphant-maroon',
    title: 'The Triumphant Believer — Crimson Editorial',
    subtitle: '2026/2027 Academic Session • Sit, Walk, Stand',
    imageUrl: triumphantBannerImg,
    backgroundStyle:
      'linear-gradient(135deg, #430410 0%, #5B0617 45%, #7A1F2B 85%, #2D020A 100%)',
    accentHex: '#C9902B',
    sourceLabel: 'ASF Editorial Vault (Simulated Placement)',
  },
  {
    id: 'banner-triumphant-parchment',
    title: 'ASFFUTA Study Manual — Warm Parchment & Gold',
    subtitle: 'Position of Victory • Walking in Victory • Experiencing Victory',
    imageUrl: triumphantBannerImg,
    backgroundStyle:
      'linear-gradient(135deg, #2A0A10 0%, #5B0617 60%, #9E6E24 100%)',
    accentHex: '#E5B85B',
    sourceLabel: 'ASF Editorial Vault (Simulated Placement)',
  },
  {
    id: 'banner-triumphant-slate',
    title: 'Colossians 2 & 1 John 5 — Night Study Edition',
    subtitle: 'Tuesday Fellowship Outlines • 2026/2027',
    backgroundStyle:
      'linear-gradient(135deg, #18181B 0%, #420B17 65%, #5B0617 100%)',
    accentHex: '#F3D28B',
    sourceLabel: 'ASF Editorial Vault (Simulated Placement)',
  },
];

function makeRef(
  raw: string,
  bookId: string | null,
  bookName: string | null,
  chapter: number,
  verseStart: number,
  verseEnd: number | null = null,
  confidenceStatus: 'high' | 'medium' | 'low' | 'unrecognised' = 'high',
  translationLabel: string | null = null
): ScriptureReference {
  const recognized = confidenceStatus !== 'unrecognised' && Boolean(bookId) && chapter > 0;
  return {
    raw,
    recognized,
    bookId,
    bookName,
    chapter,
    verseStart,
    verseEnd,
    confidenceStatus,
    confidence:
      confidenceStatus === 'high'
        ? 0.98
        : confidenceStatus === 'medium'
        ? 0.78
        : confidenceStatus === 'low'
        ? 0.42
        : 0,
    translationLabel,
  };
}

/**
 * Curated offline scripture dictionary covering references cited in
 * "The Triumphant Believer" so the dev demo Bible overlay opens
 * genuinely offline without calling external/production APIs.
 */
export const DEMO_OFFLINE_VERSES: Record<
  string,
  { reference: string; verses: Array<{ verse: number; text: string }> }
> = {
  'james:4:7': {
    reference: 'James 4:7',
    verses: [
      {
        verse: 7,
        text: 'Submit yourselves therefore to God. Resist the devil, and he will flee from you.',
      },
    ],
  },
  'ephesians:6:11': {
    reference: 'Ephesians 6:11',
    verses: [
      {
        verse: 11,
        text: 'Put on the whole armour of God, that ye may be able to stand against the wiles of the devil.',
      },
    ],
  },
  'proverbs:4:18': {
    reference: 'Proverbs 4:18',
    verses: [
      {
        verse: 18,
        text: 'But the path of the just is as the shining light, that shineth more and more unto the perfect day.',
      },
    ],
  },
  '2-corinthians:2:14': {
    reference: '2 Corinthians 2:14',
    verses: [
      {
        verse: 14,
        text: 'Now thanks be unto God, which always causeth us to triumph in Christ, and maketh manifest the savour of his knowledge by us in every place.',
      },
    ],
  },
  'colossians:2:13-15': {
    reference: 'Colossians 2:13-15',
    verses: [
      {
        verse: 13,
        text: 'And you, being dead in your sins and the uncircumcision of your flesh, hath he quickened together with him, having forgiven you all trespasses;',
      },
      {
        verse: 14,
        text: 'Blotting out the handwriting of ordinances that was against us, which was contrary to us, and took it out of the way, nailing it to his cross;',
      },
      {
        verse: 15,
        text: 'And having spoiled principalities and powers, he made a shew of them openly, triumphing over them in it.',
      },
    ],
  },
  'colossians:2:6-15': {
    reference: 'Colossians 2:6-15',
    verses: [
      { verse: 6, text: 'As ye have therefore received Christ Jesus the Lord, so walk ye in him:' },
      {
        verse: 7,
        text: 'Rooted and built up in him, and stablished in the faith, as ye have been taught, abounding therein with thanksgiving.',
      },
      {
        verse: 9,
        text: 'For in him dwelleth all the fulness of the Godhead bodily.',
      },
      {
        verse: 10,
        text: 'And ye are complete in him, which is the head of all principality and power:',
      },
      {
        verse: 14,
        text: 'Blotting out the handwriting of ordinances that was against us, which was contrary to us, and took it out of the way, nailing it to his cross;',
      },
      {
        verse: 15,
        text: 'And having spoiled principalities and powers, he made a shew of them openly, triumphing over them in it.',
      },
    ],
  },
  '1-john:5:1-5': {
    reference: '1 John 5:1-5',
    verses: [
      {
        verse: 1,
        text: 'Whosoever believeth that Jesus is the Christ is born of God: and every one that loveth him that begat loveth him also that is begotten of him.',
      },
      {
        verse: 4,
        text: 'For whatsoever is born of God overcometh the world: and this is the victory that overcometh the world, even our faith.',
      },
      {
        verse: 5,
        text: 'Who is he that overcometh the world, but he that believeth that Jesus is the Son of God?',
      },
    ],
  },
  '1-john:5:4': {
    reference: '1 John 5:4',
    verses: [
      {
        verse: 4,
        text: 'For whatsoever is born of God overcometh the world: and this is the victory that overcometh the world, even our faith.',
      },
    ],
  },
  'ephesians:2:6': {
    reference: 'Ephesians 2:6',
    verses: [
      {
        verse: 6,
        text: 'And hath raised us up together, and made us sit together in heavenly places in Christ Jesus:',
      },
    ],
  },
  'ephesians:4:1': {
    reference: 'Ephesians 4:1',
    verses: [
      {
        verse: 1,
        text: 'I therefore, the prisoner of the Lord, beseech you that ye walk worthy of the vocation wherewith ye are called,',
      },
    ],
  },
  'genesis:17:1': {
    reference: 'Genesis 17:1',
    verses: [
      {
        verse: 1,
        text: 'And when Abram was ninety years old and nine, the LORD appeared to Abram, and said unto him, I am the Almighty God; walk before me, and be thou perfect.',
      },
    ],
  },
  'ephesians:6:10-18': {
    reference: 'Ephesians 6:10-18',
    verses: [
      {
        verse: 10,
        text: 'Finally, my brethren, be strong in the Lord, and in the power of his might.',
      },
      {
        verse: 11,
        text: 'Put on the whole armour of God, that ye may be able to stand against the wiles of the devil.',
      },
      {
        verse: 12,
        text: 'For we wrestle not against flesh and blood, but against principalities, against powers, against the rulers of the darkness of this world, against spiritual wickedness in high places.',
      },
      {
        verse: 13,
        text: 'Wherefore take unto you the whole armour of God, that ye may be able to withstand in the evil day, and having done all, to stand.',
      },
      {
        verse: 18,
        text: 'Praying always with all prayer and supplication in the Spirit, and watching thereunto with all perseverance and supplication for all saints;',
      },
    ],
  },
  'hebrews:9:11-27': {
    reference: 'Hebrews 9:11-27',
    verses: [
      {
        verse: 11,
        text: 'But Christ being come an high priest of good things to come, by a greater and more perfect tabernacle, not made with hands, that is to say, not of this building;',
      },
      {
        verse: 12,
        text: 'Neither by the blood of goats and calves, but by his own blood he entered in once into the holy place, having obtained eternal redemption for us.',
      },
      {
        verse: 26,
        text: 'For then must he often have suffered since the foundation of the world: but now once in the end of the world hath he appeared to put away sin by the sacrifice of himself.',
      },
    ],
  },
  '1-peter:1:18-19': {
    reference: '1 Peter 1:18-19',
    verses: [
      {
        verse: 18,
        text: 'Forasmuch as ye know that ye were not redeemed with corruptible things, as silver and gold, from your vain conversation received by tradition from your fathers;',
      },
      {
        verse: 19,
        text: 'But with the precious blood of Christ, as of a lamb without blemish and without spot:',
      },
    ],
  },
  'romans:5:18': {
    reference: 'Romans 5:18',
    verses: [
      {
        verse: 18,
        text: 'Therefore, as through one man’s offense judgment came to all men, resulting in condemnation, even so through one Man’s righteous act the free gift came to all men, resulting in justification of life.',
      },
    ],
  },
  'ephesians:2:12-18': {
    reference: 'Ephesians 2:12-18',
    verses: [
      {
        verse: 13,
        text: 'But now in Christ Jesus ye who sometimes were far off are made nigh by the blood of Christ.',
      },
      {
        verse: 18,
        text: 'For through him we both have access by one Spirit unto the Father.',
      },
    ],
  },
  'hebrews:10:19-22': {
    reference: 'Hebrews 10:19-22',
    verses: [
      {
        verse: 19,
        text: 'Having therefore, brethren, boldness to enter into the holiest by the blood of Jesus,',
      },
      {
        verse: 22,
        text: 'Let us draw near with a true heart in full assurance of faith, having our hearts sprinkled from an evil conscience, and our bodies washed with pure water.',
      },
    ],
  },
  'john:14:6': {
    reference: 'John 14:6',
    verses: [
      {
        verse: 6,
        text: 'Jesus saith unto him, I am the way, the truth, and the life: no man cometh unto the Father, but by me.',
      },
    ],
  },
  'matthew:6:6-9': {
    reference: 'Matthew 6:6-9',
    verses: [
      {
        verse: 6,
        text: 'But thou, when thou prayest, enter into thy closet, and when thou hast shut thy door, pray to thy Father which is in secret; and thy Father which seeth in secret shall reward thee openly.',
      },
      {
        verse: 9,
        text: 'After this manner therefore pray ye: Our Father which art in heaven, Hallowed be thy name.',
      },
    ],
  },
  'matthew:7:7-11': {
    reference: 'Matthew 7:7-11',
    verses: [
      {
        verse: 7,
        text: 'Ask, and it shall be given you; seek, and ye shall find; knock, and it shall be opened unto you:',
      },
      {
        verse: 11,
        text: 'If ye then, being evil, know how to give good gifts unto your children, how much more shall your Father which is in heaven give good things to them that ask him?',
      },
    ],
  },
  'matthew:6:9': {
    reference: 'Matthew 6:9',
    verses: [
      {
        verse: 9,
        text: 'After this manner therefore pray ye: Our Father which art in heaven, Hallowed be thy name.',
      },
    ],
  },
  'luke:18:1': {
    reference: 'Luke 18:1',
    verses: [
      {
        verse: 1,
        text: 'And he spake a parable unto them to this end, that men ought always to pray, and not to faint;',
      },
    ],
  },
  'acts:6:4': {
    reference: 'Acts 6:4',
    verses: [
      {
        verse: 4,
        text: 'But we will give ourselves continually to prayer, and to the ministry of the word.',
      },
    ],
  },
  'daniel:9:3': {
    reference: 'Daniel 9:3',
    verses: [
      {
        verse: 3,
        text: 'And I set my face unto the Lord God, to seek by prayer and supplications, with fasting, and sackcloth, and ashes:',
      },
    ],
  },
  'matthew:17:21': {
    reference: 'Matthew 17:21',
    verses: [
      {
        verse: 21,
        text: 'Howbeit this kind goeth not out but by prayer and fasting.',
      },
    ],
  },
  'ephesians:6:12': {
    reference: 'Ephesians 6:12',
    verses: [
      {
        verse: 12,
        text: 'For we wrestle not against flesh and blood, but against principalities, against powers, against the rulers of the darkness of this world, against spiritual wickedness in high places.',
      },
    ],
  },
  '2-corinthians:10:3-5': {
    reference: '2 Corinthians 10:3-5',
    verses: [
      {
        verse: 3,
        text: 'For though we walk in the flesh, we do not war after the flesh:',
      },
      {
        verse: 4,
        text: '(For the weapons of our warfare are not carnal, but mighty through God to the pulling down of strong holds;)',
      },
      {
        verse: 5,
        text: 'Casting down imaginations, and every high thing that exalteth itself against the knowledge of God, and bringing into captivity every thought to the obedience of Christ;',
      },
    ],
  },
  '2-corinthians:10:4-5': {
    reference: '2 Corinthians 10:4-5',
    verses: [
      {
        verse: 4,
        text: '(For the weapons of our warfare are not carnal, but mighty through God to the pulling down of strong holds;)',
      },
      {
        verse: 5,
        text: 'Casting down imaginations, and every high thing that exalteth itself against the knowledge of God, and bringing into captivity every thought to the obedience of Christ;',
      },
    ],
  },
  'revelation:12:11': {
    reference: 'Revelation 12:11',
    verses: [
      {
        verse: 11,
        text: 'And they overcame him by the blood of the Lamb, and by the word of their testimony; and they loved not their lives unto the death.',
      },
    ],
  },
  '2-chronicles:15:7': {
    reference: '2 Chronicles 15:7',
    verses: [
      {
        verse: 7,
        text: 'Be ye strong therefore, and let not your hands be weak: for your work shall be rewarded.',
      },
    ],
  },
  'john:16:33': {
    reference: 'John 16:33',
    verses: [
      {
        verse: 33,
        text: 'These things I have spoken unto you, that in me ye might have peace. In the world ye shall have tribulation: but be of good cheer; I have overcome the world.',
      },
    ],
  },
  'genesis:1:26': {
    reference: 'Genesis 1:26',
    verses: [
      {
        verse: 26,
        text: 'And God said, Let us make man in our image, after our likeness: and let them have dominion over the fish of the sea, and over the fowl of the air, and over the cattle, and over all the earth, and over every creeping thing that creepeth upon the earth.',
      },
    ],
  },
  'matthew:6:10': {
    reference: 'Matthew 6:10',
    verses: [
      {
        verse: 10,
        text: 'Thy kingdom come. Thy will be done in earth, as it is in heaven.',
      },
    ],
  },
  'romans:5:10-12': {
    reference: 'Romans 5:10-12',
    verses: [
      {
        verse: 10,
        text: 'For if, when we were enemies, we were reconciled to God by the death of his Son, much more, being reconciled, we shall be saved by his life.',
      },
      {
        verse: 11,
        text: 'And not only so, but we also joy in God through our Lord Jesus Christ, by whom we have now received the atonement.',
      },
      {
        verse: 12,
        text: 'Wherefore, as by one man sin entered into the world, and death by sin; and so death passed upon all men, for that all have sinned:',
      },
    ],
  },
  'romans:5:10-11': {
    reference: 'Romans 5:10-11',
    verses: [
      {
        verse: 10,
        text: 'For if, when we were enemies, we were reconciled to God by the death of his Son, much more, being reconciled, we shall be saved by his life.',
      },
      {
        verse: 11,
        text: 'And not only so, but we also joy in God through our Lord Jesus Christ, by whom we have now received the atonement.',
      },
    ],
  },
  'hebrews:10:1-4': {
    reference: 'Hebrews 10:1-4',
    verses: [
      {
        verse: 1,
        text: 'For the law having a shadow of good things to come, and not the very image of the things, can never with those sacrifices which they offered year by year continually make the comers thereunto perfect.',
      },
      {
        verse: 4,
        text: 'For it is not possible that the blood of bulls and of goats should take away sins.',
      },
    ],
  },
  'ephesians:1:7': {
    reference: 'Ephesians 1:7',
    verses: [
      {
        verse: 7,
        text: 'In whom we have redemption through his blood, the forgiveness of sins, according to the riches of his grace;',
      },
    ],
  },
  'romans:6:14': {
    reference: 'Romans 6:14',
    verses: [
      {
        verse: 14,
        text: 'For sin shall not have dominion over you: for ye are not under the law, but under grace.',
      },
    ],
  },
  'galatians:2:16': {
    reference: 'Galatians 2:16',
    verses: [
      {
        verse: 16,
        text: 'Knowing that a man is not justified by the works of the law, but by the faith of Jesus Christ, even we have believed in Jesus Christ, that we might be justified by the faith of Christ, and not by the works of the law: for by the works of the law shall no flesh be justified.',
      },
    ],
  },
  'ephesians:2:10-19': {
    reference: 'Ephesians 2:10-19',
    verses: [
      {
        verse: 13,
        text: 'But now in Christ Jesus ye who sometimes were far off are made nigh by the blood of Christ.',
      },
      {
        verse: 18,
        text: 'For through him we both have access by one Spirit unto the Father.',
      },
      {
        verse: 19,
        text: 'Now therefore ye are no more strangers and foreigners, but fellowcitizens with the saints, and of the household of God;',
      },
    ],
  },
  'hebrews:9': {
    reference: 'Hebrews 9',
    verses: [
      {
        verse: 12,
        text: 'Neither by the blood of goats and calves, but by his own blood he entered in once into the holy place, having obtained eternal redemption for us.',
      },
      {
        verse: 22,
        text: 'And almost all things are by the law purged with blood; and without shedding of blood is no remission.',
      },
    ],
  },
  'hebrews:4:15': {
    reference: 'Hebrews 4:15',
    verses: [
      {
        verse: 15,
        text: 'For we have not an high priest which cannot be touched with the feeling of our infirmities; but was in all points tempted like as we are, yet without sin.',
      },
    ],
  },
  'hebrews:10:10-14': {
    reference: 'Hebrews 10:10-14',
    verses: [
      {
        verse: 10,
        text: 'By the which will we are sanctified through the offering of the body of Jesus Christ once for all.',
      },
      {
        verse: 12,
        text: 'But this man, after he had offered one sacrifice for sins for ever, sat down on the right hand of God;',
      },
      {
        verse: 14,
        text: 'For by one offering he hath perfected for ever them that are sanctified.',
      },
    ],
  },
  'john:3:16': {
    reference: 'John 3:16',
    verses: [
      {
        verse: 16,
        text: 'For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life.',
      },
    ],
  },
  'ephesians:2:16-18': {
    reference: 'Ephesians 2:16-18',
    verses: [
      {
        verse: 16,
        text: 'And that he might reconcile both unto God in one body by the cross, having slain the enmity thereby:',
      },
      {
        verse: 17,
        text: 'And came and preached peace to you which were afar off, and to them that were nigh.',
      },
      {
        verse: 18,
        text: 'For through him we both have access by one Spirit unto the Father.',
      },
    ],
  },
  'hebrews:4:16': {
    reference: 'Hebrews 4:16',
    verses: [
      {
        verse: 16,
        text: 'Let us therefore come boldly unto the throne of grace, that we may obtain mercy, and find grace to help in time of need.',
      },
    ],
  },
  'matthew:27:5': {
    reference: 'Matthew 27:5',
    verses: [
      {
        verse: 5,
        text: 'And he cast down the pieces of silver in the temple, and departed, and went and hanged himself.',
      },
    ],
  },
  'luke:5:16': {
    reference: 'Luke 5:16',
    verses: [
      {
        verse: 16,
        text: 'And he withdrew himself into the wilderness, and prayed.',
      },
    ],
  },
  'ephesians:6:18': {
    reference: 'Ephesians 6:18',
    verses: [
      {
        verse: 18,
        text: 'Praying always with all prayer and supplication in the Spirit, and watching thereunto with all perseverance and supplication for all saints;',
      },
    ],
  },
  'matthew:26:41': {
    reference: 'Matthew 26:41',
    verses: [
      {
        verse: 41,
        text: 'Watch and pray, that ye enter not into temptation: the spirit indeed is willing, but the flesh is weak.',
      },
    ],
  },
  'acts:6:4-7': {
    reference: 'Acts 6:4, 7',
    verses: [
      {
        verse: 4,
        text: 'But we will give ourselves continually to prayer, and to the ministry of the word.',
      },
      {
        verse: 7,
        text: 'And the word of God increased; and the number of the disciples multiplied in Jerusalem greatly; and a great company of the priests were obedient to the faith.',
      },
    ],
  },
  'colossians:2:6': {
    reference: 'Colossians 2:6',
    verses: [
      {
        verse: 6,
        text: 'As ye have therefore received Christ Jesus the Lord, so walk ye in him:',
      },
    ],
  },
  'luke:22:42-43': {
    reference: 'Luke 22:42-43',
    verses: [
      {
        verse: 42,
        text: 'Saying, Father, if thou be willing, remove this cup from me: nevertheless not my will, but thine, be done.',
      },
      {
        verse: 43,
        text: 'And there appeared an angel unto him from heaven, strengthening him.',
      },
    ],
  },
  '2-corinthians:3:16': {
    reference: '2 Corinthians 3:16',
    verses: [
      {
        verse: 16,
        text: 'Nevertheless when it shall turn to the Lord, the vail shall be taken away.',
      },
    ],
  },
  '1-thessalonians:5:17': {
    reference: '1 Thessalonians 5:17',
    verses: [
      {
        verse: 17,
        text: 'Pray without ceasing.',
      },
    ],
  },
  '2-timothy:3:16': {
    reference: '2 Timothy 3:16',
    verses: [
      {
        verse: 16,
        text: 'All scripture is given by inspiration of God, and is profitable for doctrine, for reproof, for correction, for instruction in righteousness:',
      },
    ],
  },
  '2-timothy:3:17': {
    reference: '2 Timothy 3:17',
    verses: [
      {
        verse: 17,
        text: 'That the man of God may be perfect, throughly furnished unto all good works.',
      },
    ],
  },
  'james:4:3': {
    reference: 'James 4:3',
    verses: [
      {
        verse: 3,
        text: 'Ye ask, and receive not, because ye ask amiss, that ye may consume it upon your lusts.',
      },
    ],
  },
  '2-corinthians:3:6': {
    reference: '2 Corinthians 3:6',
    verses: [
      {
        verse: 6,
        text: 'Who also hath made us able ministers of the new testament; not of the letter, but of the spirit: for the letter killeth, but the spirit giveth life.',
      },
    ],
  },
  'matthew:26:4': {
    reference: 'Matthew 26:4',
    verses: [
      {
        verse: 4,
        text: 'And consulted that they might take Jesus by subtilty, and kill him.',
      },
    ],
  },
  'psalm:119:11': {
    reference: 'Psalm 119:11',
    verses: [
      {
        verse: 11,
        text: 'Thy word have I hid in mine heart, that I might not sin against thee.',
      },
    ],
  },
  'matthew:6:16-18': {
    reference: 'Matthew 6:16-18',
    verses: [
      {
        verse: 16,
        text: 'Moreover when ye fast, be not, as the hypocrites, of a sad countenance: for they disfigure their faces, that they may appear unto men to fast. Verily I say unto you, They have their reward.',
      },
      {
        verse: 17,
        text: 'But thou, when thou fastest, anoint thine head, and wash thy face;',
      },
      {
        verse: 18,
        text: 'That thou appear not unto men to fast, but unto thy Father which is in secret: and thy Father, which seeth in secret, shall reward thee openly.',
      },
    ],
  },
  'daniel:9:2': {
    reference: 'Daniel 9:2',
    verses: [
      {
        verse: 2,
        text: 'In the first year of his reign I Daniel understood by books the number of the years, whereof the word of the LORD came to Jeremiah the prophet, that he would accomplish seventy years in the desolations of Jerusalem.',
      },
    ],
  },
  'daniel:9:2-3': {
    reference: 'Daniel 9:2-3',
    verses: [
      {
        verse: 2,
        text: 'In the first year of his reign I Daniel understood by books the number of the years, whereof the word of the LORD came to Jeremiah the prophet, that he would accomplish seventy years in the desolations of Jerusalem.',
      },
      {
        verse: 3,
        text: 'And I set my face unto the Lord God, to seek by prayer and supplications, with fasting, and sackcloth, and ashes:',
      },
    ],
  },
  'daniel:9:3-21': {
    reference: 'Daniel 9:3, 21',
    verses: [
      {
        verse: 3,
        text: 'And I set my face unto the Lord God, to seek by prayer and supplications, with fasting, and sackcloth, and ashes:',
      },
      {
        verse: 21,
        text: 'Yea, whiles I was speaking in prayer, even the man Gabriel, whom I had seen in the vision at the beginning, being caused to fly swiftly, touched me about the time of the evening oblation.',
      },
    ],
  },
  'daniel:9:20-23': {
    reference: 'Daniel 9:20-23',
    verses: [
      {
        verse: 20,
        text: 'And whiles I was speaking, and praying, and confessing my sin and the sin of my people Israel, and presenting my supplication before the LORD my God for the holy mountain of my God;',
      },
      {
        verse: 21,
        text: 'Yea, whiles I was speaking in prayer, even the man Gabriel, whom I had seen in the vision at the beginning, being caused to fly swiftly, touched me about the time of the evening oblation.',
      },
      {
        verse: 23,
        text: 'At the beginning of thy supplications the commandment came forth, and I am come to shew thee; for thou art greatly beloved: therefore understand the matter, and consider the vision.',
      },
    ],
  },
  'daniel:9': {
    reference: 'Daniel 9',
    verses: [
      {
        verse: 3,
        text: 'And I set my face unto the Lord God, to seek by prayer and supplications, with fasting, and sackcloth, and ashes:',
      },
      {
        verse: 19,
        text: 'O Lord, hear; O Lord, forgive; O Lord, hearken and do; defer not, for thine own sake, O my God: for thy city and thy people are called by thy name.',
      },
    ],
  },
  'matthew:4:1-4': {
    reference: 'Matthew 4:1-4',
    verses: [
      {
        verse: 1,
        text: 'Then was Jesus led up of the Spirit into the wilderness to be tempted of the devil.',
      },
      {
        verse: 4,
        text: 'But he answered and said, It is written, Man shall not live by bread alone, but by every word that proceedeth out of the mouth of God.',
      },
    ],
  },
  'isaiah:58:3-7': {
    reference: 'Isaiah 58:3-7',
    verses: [
      {
        verse: 6,
        text: 'Is not this the fast that I have chosen? to loose the bands of wickedness, to undo the heavy burdens, and to let the oppressed go free, and that ye break every yoke?',
      },
      {
        verse: 7,
        text: 'Is it not to deal thy bread to the hungry, and that thou bring the poor that are cast out to thy house? when thou seest the naked, that thou cover him; and that thou hide not thyself from thine own flesh?',
      },
    ],
  },
  'esther:4:15-17': {
    reference: 'Esther 4:15-17',
    verses: [
      {
        verse: 16,
        text: 'Go, gather together all the Jews that are present in Shushan, and fast ye for me, and neither eat nor drink three days, night or day: I also and my maidens will fast likewise; and so will I go in unto the king, which is not according to the law: and if I perish, I perish.',
      },
    ],
  },
  'jonah:3:5-10': {
    reference: 'Jonah 3:5-10',
    verses: [
      {
        verse: 5,
        text: 'So the people of Nineveh believed God, and proclaimed a fast, and put on sackcloth, from the greatest of them even to the least of them.',
      },
      {
        verse: 10,
        text: 'And God saw their works, that they turned from their evil way; and God repented of the evil, that he had said that he would do unto them; and he did it not.',
      },
    ],
  },
  'acts:13:2-3': {
    reference: 'Acts 13:2-3',
    verses: [
      {
        verse: 2,
        text: 'As they ministered to the Lord, and fasted, the Holy Ghost said, Separate me Barnabas and Saul for the work whereunto I have called them.',
      },
      {
        verse: 3,
        text: 'And when they had fasted and prayed, and laid their hands on them, they sent them away.',
      },
    ],
  },
  'james:4:7-8': {
    reference: 'James 4:7-8',
    verses: [
      {
        verse: 7,
        text: 'Submit yourselves therefore to God. Resist the devil, and he will flee from you.',
      },
      {
        verse: 8,
        text: 'Draw nigh to God, and he will draw nigh to you. Cleanse your hands, ye sinners; and purify your hearts, ye double minded.',
      },
    ],
  },
  '1-peter:5:8': {
    reference: '1 Peter 5:8',
    verses: [
      {
        verse: 8,
        text: 'Be sober, be vigilant; because your adversary the devil, as a roaring lion, walketh about, seeking whom he may devour:',
      },
    ],
  },
  '1-peter:5:8-9': {
    reference: '1 Peter 5:8-9',
    verses: [
      {
        verse: 8,
        text: 'Be sober, be vigilant; because your adversary the devil, as a roaring lion, walketh about, seeking whom he may devour:',
      },
      {
        verse: 9,
        text: 'Whom resist stedfast in the faith, knowing that the same afflictions are accomplished in your brethren that are in the world.',
      },
    ],
  },
  'ephesians:6:11-12': {
    reference: 'Ephesians 6:11-12',
    verses: [
      {
        verse: 11,
        text: 'Put on the whole armour of God, that ye may be able to stand against the wiles of the devil.',
      },
      {
        verse: 12,
        text: 'For we wrestle not against flesh and blood, but against principalities, against powers, against the rulers of the darkness of this world, against spiritual wickedness in high places.',
      },
    ],
  },
  '1-john:2:15-17': {
    reference: '1 John 2:15-17',
    verses: [
      {
        verse: 15,
        text: 'Love not the world, neither the things that are in the world. If any man love the world, the love of the Father is not in him.',
      },
      {
        verse: 17,
        text: 'And the world passeth away, and the lust thereof: but he that doeth the will of God abideth for ever.',
      },
    ],
  },
  'romans:12:1-2': {
    reference: 'Romans 12:1-2',
    verses: [
      {
        verse: 1,
        text: 'I beseech you therefore, brethren, by the mercies of God, that ye present your bodies a living sacrifice, holy, acceptable unto God, which is your reasonable service.',
      },
      {
        verse: 2,
        text: 'And be not conformed to this world: but be ye transformed by the renewing of your mind, that ye may prove what is that good, and acceptable, and perfect, will of God.',
      },
    ],
  },
  'galatians:5:16-17': {
    reference: 'Galatians 5:16-17',
    verses: [
      {
        verse: 16,
        text: 'This I say then, Walk in the Spirit, and ye shall not fulfil the lust of the flesh.',
      },
      {
        verse: 17,
        text: 'For the flesh lusteth against the Spirit, and the Spirit against the flesh: and these are contrary the one to the other: so that ye cannot do the things that ye would.',
      },
    ],
  },
  'james:1:14-15': {
    reference: 'James 1:14-15',
    verses: [
      {
        verse: 14,
        text: 'But every man is tempted, when he is drawn away of his own lust, and enticed.',
      },
      {
        verse: 15,
        text: 'Then when lust hath conceived, it bringeth forth sin: and sin, when it is finished, bringeth forth death.',
      },
    ],
  },
  '1-samuel:17:32': {
    reference: '1 Samuel 17:32',
    verses: [
      {
        verse: 32,
        text: "And David said to Saul, Let no man's heart fail because of him; thy servant will go and fight with this Philistine.",
      },
    ],
  },
  '1-samuel:17:26-37': {
    reference: '1 Samuel 17:26, 34-37',
    verses: [
      {
        verse: 26,
        text: 'And David spake to the men that stood by him, saying, What shall be done to the man that killeth this Philistine, and taketh away the reproach from Israel? for who is this uncircumcised Philistine, that he should defy the armies of the living God?',
      },
      {
        verse: 37,
        text: 'David said moreover, The LORD that delivered me out of the paw of the lion, and out of the paw of the bear, he will deliver me out of the hand of this Philistine. And Saul said unto David, Go, and the LORD be with thee.',
      },
    ],
  },
  '1-samuel:17:45-47': {
    reference: '1 Samuel 17:45-47',
    verses: [
      {
        verse: 45,
        text: 'Then said David to the Philistine, Thou comest to me with a sword, and with a spear, and with a shield: but I come to thee in the name of the LORD of hosts, the God of the armies of Israel, whom thou hast defied.',
      },
      {
        verse: 47,
        text: 'And all this assembly shall know that the LORD saveth not with sword and spear: for the battle is the LORD’s, and he will give you into our hands.',
      },
    ],
  },
  'proverbs:23:7': {
    reference: 'Proverbs 23:7',
    verses: [
      {
        verse: 7,
        text: 'For as he thinketh in his heart, so is he: Eat and drink, saith he to thee; but his heart is not with thee.',
      },
    ],
  },
  'proverbs:4:23': {
    reference: 'Proverbs 4:23',
    verses: [
      {
        verse: 23,
        text: 'Keep thy heart with all diligence; for out of it are the issues of life.',
      },
    ],
  },
  'james:1:6-8': {
    reference: 'James 1:6-8',
    verses: [
      {
        verse: 6,
        text: 'But let him ask in faith, nothing wavering. For he that wavereth is like a wave of the sea driven with the wind and tossed.',
      },
      {
        verse: 8,
        text: 'A double minded man is unstable in all his ways.',
      },
    ],
  },
  'james:1:8': {
    reference: 'James 1:8',
    verses: [
      {
        verse: 8,
        text: 'A double minded man is unstable in all his ways.',
      },
    ],
  },
  'john:8:44': {
    reference: 'John 8:44',
    verses: [
      {
        verse: 44,
        text: 'Ye are of your father the devil, and the lusts of your father ye will do. He was a murderer from the beginning, and abode not in the truth, because there is no truth in him. When he speaketh a lie, he speaketh of his own: for he is a liar, and the father of it.',
      },
    ],
  },
  'ephesians:6:16': {
    reference: 'Ephesians 6:16',
    verses: [
      {
        verse: 16,
        text: 'Above all, taking the shield of faith, wherewith ye shall be able to quench all the fiery darts of the wicked.',
      },
    ],
  },
  '2-timothy:1:7': {
    reference: '2 Timothy 1:7',
    verses: [
      {
        verse: 7,
        text: 'For God hath not given us the spirit of fear; but of power, and of love, and of a sound mind.',
      },
    ],
  },
  '2-timothy:1:12': {
    reference: '2 Timothy 1:12',
    verses: [
      {
        verse: 12,
        text: 'For the which cause I also suffer these things: nevertheless I am not ashamed: for I know whom I have believed, and am persuaded that he is able to keep that which I have committed unto him against that day.',
      },
    ],
  },
  'romans:12:2': {
    reference: 'Romans 12:2',
    verses: [
      {
        verse: 2,
        text: 'And be not conformed to this world: but be ye transformed by the renewing of your mind, that ye may prove what is that good, and acceptable, and perfect, will of God.',
      },
    ],
  },
  'philippians:4:8': {
    reference: 'Philippians 4:8',
    verses: [
      {
        verse: 8,
        text: 'Finally, brethren, whatsoever things are true, whatsoever things are honest, whatsoever things are just, whatsoever things are pure, whatsoever things are lovely, whatsoever things are of good report; if there be any virtue, and if there be any praise, think on these things.',
      },
    ],
  },
  'psalm:46:10': {
    reference: 'Psalm 46:10',
    verses: [
      {
        verse: 10,
        text: 'Be still, and know that I am God: I will be exalted among the heathen, I will be exalted in the earth.',
      },
    ],
  },
  'joshua:1:8': {
    reference: 'Joshua 1:8',
    verses: [
      {
        verse: 8,
        text: 'This book of the law shall not depart out of thy mouth; but thou shalt meditate therein day and night, that thou mayest observe to do according to all that is written therein: for then thou shalt make thy way prosperous, and then thou shalt have good success.',
      },
    ],
  },
  'luke:10:19': {
    reference: 'Luke 10:19',
    verses: [
      {
        verse: 19,
        text: 'Behold, I give unto you power to tread on serpents and scorpions, and over all the power of the enemy: and nothing shall by any means hurt you.',
      },
    ],
  },
  '2-corinthians:2:11': {
    reference: '2 Corinthians 2:11',
    verses: [
      {
        verse: 11,
        text: 'Lest Satan should get an advantage of us: for we are not ignorant of his devices.',
      },
    ],
  },
  'revelation:1:6': {
    reference: 'Revelation 1:6',
    verses: [
      {
        verse: 6,
        text: 'And hath made us kings and priests unto God and his Father; to him be glory and dominion for ever and ever. Amen.',
      },
    ],
  },
  'colossians:2:14-15': {
    reference: 'Colossians 2:14-15',
    verses: [
      {
        verse: 14,
        text: 'Blotting out the handwriting of ordinances that was against us, which was contrary to us, and took it out of the way, nailing it to his cross;',
      },
      {
        verse: 15,
        text: 'And having spoiled principalities and powers, he made a shew of them openly, triumphing over them in it.',
      },
    ],
  },
  'proverbs:18:10': {
    reference: 'Proverbs 18:10',
    verses: [
      {
        verse: 10,
        text: 'The name of the LORD is a strong tower: the righteous runneth into it, and is safe.',
      },
    ],
  },
  'philippians:2:9-11': {
    reference: 'Philippians 2:9-11',
    verses: [
      {
        verse: 9,
        text: 'Wherefore God also hath highly exalted him, and given him a name which is above every name:',
      },
      {
        verse: 10,
        text: 'That at the name of Jesus every knee should bow, of things in heaven, and things in earth, and things under the earth;',
      },
      {
        verse: 11,
        text: 'And that every tongue should confess that Jesus Christ is Lord, to the glory of God the Father.',
      },
    ],
  },
  'psalm:23:1-4': {
    reference: 'Psalm 23:1-4',
    verses: [
      { verse: 1, text: 'The LORD is my shepherd; I shall not want.' },
      {
        verse: 4,
        text: 'Yea, though I walk through the valley of the shadow of death, I will fear no evil: for thou art with me; thy rod and thy staff they comfort me.',
      },
    ],
  },
  'romans:8:14': {
    reference: 'Romans 8:14',
    verses: [
      {
        verse: 14,
        text: 'For as many as are led by the Spirit of God, they are the sons of God.',
      },
    ],
  },
  'john:16:13': {
    reference: 'John 16:13',
    verses: [
      {
        verse: 13,
        text: 'Howbeit when he, the Spirit of truth, is come, he will guide you into all truth: for he shall not speak of himself; but whatsoever he shall hear, that shall he speak: and he will shew you things to come.',
      },
    ],
  },
  '1-john:5:18': {
    reference: '1 John 5:18',
    verses: [
      {
        verse: 18,
        text: 'We know that whosoever is born of God sinneth not; but he that is begotten of God keepeth himself, and that wicked one toucheth him not.',
      },
    ],
  },
  '2-timothy:2:19': {
    reference: '2 Timothy 2:19',
    verses: [
      {
        verse: 19,
        text: 'Nevertheless the foundation of God standeth sure, having this seal, The Lord knoweth them that are his. And, Let every one that nameth the name of Christ depart from iniquity.',
      },
    ],
  },
  'ephesians:4:21-27': {
    reference: 'Ephesians 4:21-27',
    verses: [
      {
        verse: 24,
        text: 'And that ye put on the new man, which after God is created in righteousness and true holiness.',
      },
      {
        verse: 27,
        text: 'Neither give place to the devil.',
      },
    ],
  },
  'psalm:107:20': {
    reference: 'Psalm 107:20',
    verses: [
      {
        verse: 20,
        text: 'He sent his word, and healed them, and delivered them from their destructions.',
      },
    ],
  },
  'hosea:12:13': {
    reference: 'Hosea 12:13',
    verses: [
      {
        verse: 13,
        text: 'And by a prophet the LORD brought Israel out of Egypt, and by a prophet was he preserved.',
      },
    ],
  },
  '1-timothy:1:18': {
    reference: '1 Timothy 1:18',
    verses: [
      {
        verse: 18,
        text: 'This charge I commit unto thee, son Timothy, according to the prophecies which went before on thee, that thou by them mightest war a good warfare;',
      },
    ],
  },
  'acts:12:1-7': {
    reference: 'Acts 12:1-7',
    verses: [
      {
        verse: 5,
        text: 'Peter therefore was kept in prison: but prayer was made without ceasing of the church unto God for him.',
      },
      {
        verse: 7,
        text: 'And, behold, the angel of the Lord came upon him, and a light shined in the prison: and he smote Peter on the side, and raised him up, saying, Arise up quickly. And his chains fell off from his hands.',
      },
    ],
  },
  'acts:16:25-26': {
    reference: 'Acts 16:25-26',
    verses: [
      {
        verse: 25,
        text: 'And at midnight Paul and Silas prayed, and sang praises unto God: and the prisoners heard them.',
      },
      {
        verse: 26,
        text: 'And suddenly there was a great earthquake, so that the foundations of the prison were shaken: and immediately all the doors were opened, and every one’s bands were loosed.',
      },
    ],
  },
  'psalm:34:4-5': {
    reference: 'Psalm 34:4-5',
    verses: [
      {
        verse: 4,
        text: 'I sought the LORD, and he heard me, and delivered me from all my fears.',
      },
      {
        verse: 5,
        text: 'They looked unto him, and were lightened: and their faces were not ashamed.',
      },
    ],
  },
  'ephesians:6:13': {
    reference: 'Ephesians 6:13',
    verses: [
      {
        verse: 13,
        text: 'Wherefore take unto you the whole armour of God, that ye may be able to withstand in the evil day, and having done all, to stand.',
      },
    ],
  },
  'isaiah:40:29-31': {
    reference: 'Isaiah 40:29-31',
    verses: [
      {
        verse: 29,
        text: 'He giveth power to the faint; and to them that have no might he increaseth strength.',
      },
      {
        verse: 31,
        text: 'But they that wait upon the LORD shall renew their strength; they shall mount up with wings as eagles; they shall run, and not be weary; and they shall walk, and not faint.',
      },
    ],
  },
  'luke:18:1-8': {
    reference: 'Luke 18:1-8',
    verses: [
      {
        verse: 1,
        text: 'And he spake a parable unto them to this end, that men ought always to pray, and not to faint;',
      },
      {
        verse: 7,
        text: 'And shall not God avenge his own elect, which cry day and night unto him, though he bear long with them?',
      },
    ],
  },
  'daniel:10': {
    reference: 'Daniel 10',
    verses: [
      {
        verse: 12,
        text: 'Then said he unto me, Fear not, Daniel: for from the first day that thou didst set thine heart to understand, and to chasten thyself before thy God, thy words were heard, and I am come for thy words.',
      },
    ],
  },
  'hebrews:11:6': {
    reference: 'Hebrews 11:6',
    verses: [
      {
        verse: 6,
        text: 'But without faith it is impossible to please him: for he that cometh to God must believe that he is, and that he is a rewarder of them that diligently seek him.',
      },
    ],
  },
  '1-john:5:14-16': {
    reference: '1 John 5:14-16',
    verses: [
      {
        verse: 14,
        text: 'And this is the confidence that we have in him, that, if we ask any thing according to his will, he heareth us:',
      },
      {
        verse: 15,
        text: 'And if we know that he hear us, whatsoever we ask, we know that we have the petitions that we desired of him.',
      },
    ],
  },
  '1-john:5:14-15': {
    reference: '1 John 5:14-15',
    verses: [
      {
        verse: 14,
        text: 'And this is the confidence that we have in him, that, if we ask any thing according to his will, he heareth us:',
      },
      {
        verse: 15,
        text: 'And if we know that he hear us, whatsoever we ask, we know that we have the petitions that we desired of him.',
      },
    ],
  },
  'romans:12:12': {
    reference: 'Romans 12:12',
    verses: [
      {
        verse: 12,
        text: 'Rejoicing in hope; patient in tribulation; continuing instant in prayer;',
      },
    ],
  },
  'daniel:10:12-13': {
    reference: 'Daniel 10:12-13',
    verses: [
      {
        verse: 12,
        text: 'Then said he unto me, Fear not, Daniel: for from the first day that thou didst set thine heart to understand, and to chasten thyself before thy God, thy words were heard, and I am come for thy words.',
      },
      {
        verse: 13,
        text: 'But the prince of the kingdom of Persia withstood me one and twenty days: but, lo, Michael, one of the chief princes, came to help me; and I remained there with the kings of Persia.',
      },
    ],
  },
  'psalm:27:13-14': {
    reference: 'Psalm 27:13-14',
    verses: [
      {
        verse: 13,
        text: 'I had fainted, unless I had believed to see the goodness of the LORD in the land of the living.',
      },
      {
        verse: 14,
        text: 'Wait on the LORD: be of good courage, and he shall strengthen thine heart: wait, I say, on the LORD.',
      },
    ],
  },
  'isaiah:40:31': {
    reference: 'Isaiah 40:31',
    verses: [
      {
        verse: 31,
        text: 'But they that wait upon the LORD shall renew their strength; they shall mount up with wings as eagles; they shall run, and not be weary; and they shall walk, and not faint.',
      },
    ],
  },
};

export function createInitialTriumphantBelieverWorkspace(): DemoBibleStudyWorkspaceState {
  return {
    version: 1,
    lastUploadedFilename: DEMO_PDF_FILENAME,
    lastUploadedPageCount: DEMO_PDF_PAGE_COUNT,
    lastUploadedSizeBytes: DEMO_PDF_SIZE_BYTES,
    lastUploadedSha256: 'sha256:35dc8a09-local-attached-pdf',
    importMode: 'preview_only_simulated',
    series: {
      id: 'series-triumphant-believer-2026',
      title: 'The Triumphant Believer',
      theme: 'The Triumphant Believer',
      academicSession: '2026/2027 Academic Session',
      semesterLabel: 'First Semester • 30th Generation BEC',
      meetingDay: 'Tuesdays, 5:30 PM',
      hasCoverPageInPdf: false,
      hasTableOfContentsInPdf: false,
      linkedBannerId: 'banner-triumphant-maroon',
      customBannerPreviewUrl: null,
    },
    foreword: {
      id: 'foreword',
      title: 'Foreword',
      pages: 'Pages 1–2',
      startPage: 1,
      endPage: 2,
      paragraphs: [
        'Dearly beloved of God, this is a season that the Lord has made; I welcome you all to it. The original design of God for His children is that we walk in absolute victory, exercising dominion over sin and the devil. It is never God’s will for a believer to be bound or oppressed by the powers of darkness, for He did not design us for defeat. Rather, Christ has already won the ultimate victory on the cross and made every provision available in Him for us to live triumphantly, even in the midst of a perverse world. However, compromise has crept into our world today, attempting to reduce our vibrant walk with God to a mere religion, producing Christians who embrace Jesus as Father and Saviour, yet refuse to submit to His Lordship, which is the true beginning of spiritual growth. Jesus is Lord first, then Saviour; while our sins are forgiven at salvation, grace is not a license to remain in bondage or keep rising and falling. God forbid that we, who died to sin at salvation, should return to our old ways.',
        'The emphasis this season is that we understand salvation properly and walk in triumph. A true Christian is called to overcome the world and stand victorious in spiritual warfare regardless of prevailing circumstances, and this is the distinction of a Believer: one who grasps the reality of Jesus as Lord, yields completely to His daily dealings, and allows Christ to call the shots in every area of life. The solution to overcoming the enemy is total submission to God, resisting the devil steadfastly in faith (James 4:7), and putting on the whole armour of God to stand against the wiles of the enemy (Ephesians 6:11). As we journey through this semester, our focus is to understand who this believer is, to the end that we become the exact expression of it. As the Scriptures declare, "For the path of the just is as a shining light, that shines brighter and brighter unto the perfect day" (Proverbs 4:18), we confidently believe that as we yield to the Spirit in obedience, this semester will mark a glorious link in God’s successive and divine dealings for the household of ASFFUTA.',
        'I wish to express my sincere gratitude to the 30th GENERATION BRANCH EXECUTIVE COUNCIL (BEC) members for the unity of vision across all offices, the tireless efforts of the BIBLE STUDY subgroup toward the production of this study manual.',
        'Furthermore, I specially appreciate Brother Oyeyemi Korede (BEC 28th President), Brother Bello Victor (BEC 29th vice president), Brother Olasunkami Boluwatife (BEC 27th Vice President), Brother Adeyemo Joseph (BEC 29th President), and Brother Ayodele Michael (BEC 29th Evangelism Coordinator) for their great, immeasurable support and spiritual guidance since I assumed office. It is my earnest prayer that they will be richly rewarded by God in Jesus\' name, Amen.',
        'Now thanks be unto God, which always causeth us to triumph in Christ, and maketh manifest the savour of his knowledge by us in every place. (2cor 2:140). Indeed, the Lord will be a shield and an exceeding great reward to us all. I honor you, and I love you all so much.',
      ],
      signatoryName: 'AMOS SAMUEL OLUWASEYI',
      signatoryOffice: 'PRESIDENT, 2026/2027 ACADEMIC SESSION',
      academicSessionLabel: '2026/2027 ACADEMIC SESSION',
      fellowshipLine: "Anglican Students' Fellowship, FUTA • ASF Arise! Shine! • ASF Restoring the ancient landmark!",
      scriptureReferences: [
        makeRef('James 4:7', 'james', 'James', 4, 7),
        makeRef('Ephesians 6:11', 'ephesians', 'Ephesians', 6, 11),
        makeRef('Proverbs 4:18', 'proverbs', 'Proverbs', 4, 18),
        makeRef('2cor 2:140', null, null, 0, 0, null, 'unrecognised'),
      ],
      rawSourceOcr: `FOREWORD\nDearly beloved of God, this is a season that the Lord has made...\n(Pages 1–2) ... (2cor 2:140). Indeed, the Lord will be a shield...\nAMOS SAMUEL OLUWASEYI\nPRESIDENT, 2026/2027 ACADEMIC SESSION\nAnglican Students' Fellowship, FUTA`,
    },
    preface: {
      id: 'preface',
      title: 'Preface',
      pages: 'Pages 3–4',
      startPage: 3,
      endPage: 4,
      paragraphs: [
        'All thanks and glory to God Almighty, the giver of grace, wisdom and understanding, for the privilege of serving Him and handling His Word in this season. I acknowledge that the work of the ministry is by His grace and that without Him, I can do nothing. To Him alone be all the glory, honour and praise.',
        'Beloved, the Christian life is a life of victory in Christ Jesus. However, it is important that we understand the foundation of this victory and what it means to live as believers who have been made triumphant through Christ. Our victory is not a product of our strength, efforts or abilities; it is rooted in the finished work of Jesus Christ. Through His death and resurrection, He secured our victory, reconciled us to God and brought us into a new position in Him (Colossians 2:13–15). Therefore, our responsibility as believers is not to strive to obtain what Christ has already accomplished but to understand, embrace and live in the reality of what we have received in Him.',
        'This season, our study will focus on The Triumphant Believer, examining the believer\'s victory from three dimensions: our Position of Victory, Walking in Victory and Experiencing Victory. We will be looking at what Christ has accomplished for us, our responsibility in walking with God through prayer, the ministry of the Word and fasting, as well as our engagement in spiritual warfare and our victory over the world. It is our desire that as we journey through these studies, the Holy Spirit will open our eyes to the realities of our inheritance in Christ and establish us in the knowledge of His finished work.',
        'However, I beseech us to approach this season with humble and teachable hearts, giving ourselves wholly to the study of the Word. Let us be intentional about our personal study, take any assignment given seriously, and remain committed to the things we will be learning. Beyond acquiring knowledge, our desire should be to see the Word find expression in our lives. Let us also be conscious that our growth and transformation are dependent on the ministry of the Holy Spirit, who reveals the truth of God\'s Word to us. May the Lord grant us understanding and cause His Word to find expression in our lives, in Jesus\' name. Amen.',
        'My sincere appreciation goes to my fellow labourers in the Bible Study Subgroup, the Branch Executive Council, and everyone who has contributed in one way or another towards the work of the ministry. Thank you for your labour, commitment and support. May the Lord continually strengthen and reward you. I love you all, and I trust God for a fruitful and transforming season together. Shalom!',
      ],
      signatoryName: 'Eniola Temiloluwa Jogbodo',
      signatoryOffice: 'BIBLE STUDY SECRETARY',
      academicSessionLabel: '2026/2027 Academic Session',
      fellowshipLine: 'Your sister in service • Bible Study Subgroup',
      scriptureReferences: [
        makeRef('Colossians 2:13–15', 'colossians', 'Colossians', 2, 13, 15),
      ],
      rawSourceOcr: `PREFACE\nAll thanks and glory to God Almighty... (Colossians 2:13–15)...\nEniola Temiloluwa Jogbodo\nBIBLE STUDY SECRETARY\n2026/2027 Academic Session`,
    },
    introductoryStudy: {
      id: 'introductory-study',
      theme: 'THE TRIUMPHANT BELIEVER',
      title: 'Introductory Study',
      pages: 'Pages 5–6',
      startPage: 5,
      endPage: 6,
      textRef: 'Colossians 2:6–15; 1 John 5:1–5',
      textScriptures: ['Colossians 2:6–15', '1 John 5:1–5'],
      introductionParagraphs: [
        'The Christian life is a life of victory in Christ Jesus. However, to understand what it means to be a triumphant believer, we must first understand the foundation upon which our victory rests. Christianity is not merely a religion that teaches us how to live morally or overcome life’s challenges; it is a life that begins with what Christ has accomplished for us through His death and resurrection. Through His finished work, Christ has defeated the powers of darkness, cancelled the handwriting of ordinances that was against us, and brought us into a new relationship with God (Colossians 2:13–15). Therefore, the believer’s victory is not founded on personal strength, human ability or favourable circumstances but on the finished work of Jesus Christ.',
        'The believer’s experience of victory can be understood through three important expressions in Paul’s letter to the Ephesians: sit, walk and stand.',
      ],
      subsections: [
        {
          id: 'intro-sec-1',
          heading: '1. Sit – Our Position of Rest in Christ (Ephesians 2:6)',
          scriptureRef: 'Ephesians 2:6',
          paragraphs: [
            'To sit speaks of our position in Christ. Our seated position speaks of the finished work of Christ and the spiritual blessings that have become ours through our union with Him.',
            'Our possibilities as believers spring forth from this position. We must therefore have our eyes opened to the realities of what Christ has accomplished for us. There are things we have received in Christ that we did not labour to earn; they are ours by grace. We do not begin our Christian journey by struggling to earn a position before God. We begin from the position He has graciously given us in Christ.',
          ],
        },
        {
          id: 'intro-sec-2',
          heading: '2. Walk – Our Journey with Christ (Ephesians 4:1)',
          scriptureRef: 'Ephesians 4:1',
          paragraphs: [
            'While sitting speaks of our position in Christ, walking speaks of our conduct, daily journey and relationship with God. Having received a new position in Christ, we are expected to live in a manner that reflects the reality of that position. Our walk with God significantly affects how we walk in the world. Although we are in the world, we are not of the world, and our lives must reflect this distinction. We are called to live with the consciousness of an audience of One, knowing that our decisions, conduct and dealings with men are ultimately before God. As God instructed Abraham, "I am the Almighty God; walk before me, and be thou perfect" (Genesis 17:1). Our walk must therefore be governed by the consciousness of God\'s presence and the desire to please Him in all things.',
            'Furthermore, our walk with God is essential to the practical expression of our positional reality in Christ. While our position in Christ is an established spiritual reality, our daily walk should increasingly reflect this reality in our practical lives. In other words, we are working towards the translation of our positional reality into our conditional reality. It is not enough to know that we have been made righteous in Christ; our lives must also reflect His righteousness. As we walk with God, we learn to live above the dictates of the world, putting aside sin, weights and every baggage that hinders our fellowship with Him and our expression of Christ in the world.',
          ],
        },
        {
          id: 'intro-sec-3',
          heading: '3. Stand – Our Position of Victory in Christ (Ephesians 6:10–18)',
          scriptureRef: 'Ephesians 6:10–18',
          paragraphs: [
            'Having understood our position and learned to walk in Christ, we are called to stand firm in the victory He has secured. The Christian life involves spiritual warfare, and the believer must understand the need to stand against the schemes of the enemy. Ephesians 6:10–18 instructs us to put on the whole armour of God so that we may be able to stand.',
            'The instruction to stand is significant because we are not fighting to determine whether Christ will eventually win; His victory has already been established. We are called to stand in that victory, refusing to be moved from the truth of God’s Word. Our confidence is not in our own strength but in the Lord and in the power of His might.',
            'Therefore, our ability to stand and wage a good warfare is rooted in the victory we have received through Christ. We must first understand where we are seated before we can properly understand how to walk and stand.',
            'The triumphant believer is therefore one who understands his position in Christ, walks in the reality of that position and stands firm in the victory of Christ.',
          ],
        },
      ],
      conclusion:
        'The Christian life does not begin with standing against the enemy; it begins with being raised and seated with Christ. Our walk flows from our position, and our ability to stand is rooted in the victory Christ has secured. We must therefore come to an understanding of who we are in Christ, what we have received through Him and how we are expected to live in the light of these realities.',
      memoryVerseRef: '1 John 5:4',
      memoryVerseText:
        '[4]For whatsoever is born of God overcometh the world: and this is the victory that overcometh the world, even our faith',
      scriptureReferences: [
        makeRef('Colossians 2:6–15', 'colossians', 'Colossians', 2, 6, 15),
        makeRef('1 John 5:1–5', '1-john', '1 John', 5, 1, 5),
        makeRef('Colossians 2:13–15', 'colossians', 'Colossians', 2, 13, 15),
        makeRef('Ephesians 2:6', 'ephesians', 'Ephesians', 2, 6),
        makeRef('Ephesians 4:1', 'ephesians', 'Ephesians', 4, 1),
        makeRef('Genesis 17:1', 'genesis', 'Genesis', 17, 1),
        makeRef('Ephesians 6:10–18', 'ephesians', 'Ephesians', 6, 10, 18),
        makeRef('1 John 5:4', '1-john', '1 John', 5, 4),
      ],
      publicationStatus: 'published',
      rawSourceOcr: `THEME: THE TRIUMPHANT BELIEVER\nIntroductory Study\nTexts: Colossians 2:6–15; 1 John 5:1–5.\n1. Sit – Our Position of Rest in Christ (Ephesians 2:6)\n2. Walk – Our Journey with Christ (Ephesians 4:1)\n3. Stand – Our Position of Victory in Christ (Ephesians 6:10–18)\nConclusion...\n1 John 5:4`,
    },
    lessons: [
      {
        id: 'lesson-01',
        lessonNumber: 1,
        studyHeading: null,
        hasExplicitStudyHeadingInPdf: false,
        theme: 'The Triumphant Believer',
        subTheme: 'Position of Victory',
        topic: 'Salvation: Jesus The Great Sacrifice',
        textRef: 'Hebrews 9:11-27; 1 Peter 1:18-19',
        textScriptures: ['Hebrews 9:11-27', '1 Peter 1:18-19'],
        aims: [
          'To enlighten us on the consequences of the fall of mankind.',
          "To make us understand man's need for salvation and the significance of Jesus' sacrifice.",
        ],
        introductionParagraphs: [
          "Man was created to carry out God's Will here on Earth as it's done in heaven (Gen. 1:26, Matt. 6:10). When Adam fell it wasn't merely an individual fall, but the fall of mankind. We were all in Adam and consequently, we fell with him. The sin Adam committed was an act of rebellion against God. God has entrusted the Earth to man but through disobedience he handed it over to the devil. This disrupted the access that man had with God and through these, sin entered into the world. Which made it impossible for man to do God’s Will. (Rom. 5:10-12)",
          "The consequences of Adam's disobedience were beyond what human suffering or personal effort could remedy. Man owed a debt he could not pay and needed a Savior who could satisfy the justice system of God. What the Old Testament sacrifices portrayed, Jesus accomplished in reality, as He fulfilled the entire sacrificial system. While those sacrifices were effective, they were only temporary and hence needed to be carried out over and over again. Then came the perfect sacrifice, Jesus, who opened the way for humanity to be reconciled with God. (Heb. 10:1-4)",
        ],
        nestedStudyGuide: [
          {
            marker: 'i.',
            text: "Discuss the accomplishment of Jesus' sacrifice.",
            level: 0,
            children: [
              { marker: '(a)', text: 'Redemption and Forgiveness of Sin (Eph. 1:7, Rom. 6:14)', level: 1, children: [] },
              { marker: '(b)', text: 'Reconciliation with God (Rom. 5:10-11)', level: 1, children: [] },
              { marker: '(c)', text: 'Justification (Gal. 2:16)', level: 1, children: [] },
              { marker: '(d)', text: "Access into God's Presence (Eph. 2:10-19)", level: 1, children: [] },
            ],
          },
          {
            marker: 'ii.',
            text: "What's the difference between the Old and New Testament Sacrificial System? (Heb. 9)",
            level: 0,
            children: [],
          },
          {
            marker: 'iii.',
            text: 'What made Jesus the great and perfect sacrifice?',
            level: 0,
            children: [
              { marker: null, text: 'He was without sin (Heb. 4:15, 10:10-14)', level: 1, children: [] },
              { marker: null, text: 'He was both the priest and sacrifice', level: 1, children: [] },
              { marker: null, text: 'The sacrifice was once and for all.', level: 1, children: [] },
            ],
          },
        ],
        conclusion:
          'God’s intention is to reconcile mankind back to Himself. Although the fall of man brought sin and death upon humanity, God provided Salvation through Jesus Christ. He is indeed the Great Sacrifice through whom we have Forgiveness, Reconciliation and Access to God',
        conclusionLabelPresentInPdf: true,
        foodForThought:
          'Jesus became what the old testament sacrifice could only point to: the perfect and final sacrifice for sin.',
        memoryVerseRef: 'Romans 5:18',
        memoryVerseTranslation: 'NKJV',
        memoryVerseText:
          '[18] Therefore, as through one man’s offense judgment came to all men, resulting in condemnation, even so through one Man’s righteous act the free gift came to all men, resulting in justification of life.',
        prayerPoints: [],
        startPage: 7,
        endPage: 8,
        scheduledDate: '2026-09-15',
        publicationStatus: 'published',
        scriptureReferences: [
          makeRef('Hebrews 9:11-27', 'hebrews', 'Hebrews', 9, 11, 27),
          makeRef('1 Peter 1:18-19', '1-peter', '1 Peter', 1, 18, 19),
          makeRef('Romans 5:18 NKJV', 'romans', 'Romans', 5, 18, null, 'high', 'NKJV'),
        ],
        rawSourceOcr: `Theme: The Triumphant Believer\nSub Theme:- Position of Victory\nTopic: Salvation: Jesus The Great Sacrifice\nText: Hebrews 9:11-27; 1 Peter 1:18-19\nAims: i. / ii.\nStudy Guide: i.(a)-(d), ii., iii. (3 supplied answer lines)\nConclusion / Food for Thought / Memory Verse: Romans 5:18 NKJV`,
        extractionNotes: [
          'Unnumbered lesson heading in PDF (inferred Study 1).',
          'Question iii. contains 3 supplied answer lines without bullets in source PDF.',
          'No Prayer Points section present in PDF.',
        ],
      },
      {
        id: 'lesson-02',
        lessonNumber: 2,
        studyHeading: null,
        hasExplicitStudyHeadingInPdf: false,
        theme: 'THE TRIUMPHANT BELIEVER',
        subTheme: 'Position of Victory',
        topic: 'Salvation: Access Through Christ',
        textRef: 'Ephesians 2:12–18; Hebrews 10:19–22',
        textScriptures: ['Ephesians 2:12–18', 'Hebrews 10:19–22'],
        aims: ['To understand Jesus as the only way to God.'],
        introductionParagraphs: [
          "Access to God is one of the great blessings we have received through the sacrifice of Jesus Christ. From the beginning, God's desire has been to have fellowship with man and to dwell among His people. However, man was separated from God because of sin, and no amount of good works or religious activities could bridge the gap. But God, in His love, made a way by sending His only begotten Son, Jesus Christ, to die on the cross so that He could reconcile us to Himself (John 3:16; Ephesians 2:16–18).",
          'In the Old Testament, access to the presence of God was restricted, and the high priest needed to offer a sacrifice to atone for his own sin before entering into the Most Holy Place year after year. However, Jesus, our great High Priest, offered Himself as a sacrifice on the cross once and for all, which gave us access to God, whereby we can now come with boldness and confidence (Hebrews 4:16; Matthew 27:5).',
        ],
        nestedStudyGuide: [
          {
            marker: '(ii)',
            text: "What was the nature of man's access to God before and after Christ?",
            level: 0,
            children: [],
          },
          {
            marker: '(iii)',
            text: 'Responsibilities of a believer who has been granted access.',
            level: 0,
            children: [],
          },
        ],
        conclusion:
          'In any conceivable world, only God can be God. The sacrifice of Jesus Christ is the reason we have access to God. This is God’s great plan of redemption, and nothing else could have sufficed to accomplish it.',
        conclusionLabelPresentInPdf: true,
        foodForThought:
          'Salvation is not found in any other person, prophet, or religion. It is found only in Christ.',
        memoryVerseRef: 'John 14:6',
        memoryVerseTranslation: null,
        memoryVerseText:
          'Jesus answered, “I am the way, the truth, and the life. No one comes to the Father except through me.”',
        prayerPoints: [],
        startPage: 9,
        endPage: 10,
        scheduledDate: '2026-09-22',
        publicationStatus: 'published',
        scriptureReferences: [
          makeRef('Ephesians 2:12–18', 'ephesians', 'Ephesians', 2, 12, 18),
          makeRef('Hebrews 10:19–22', 'hebrews', 'Hebrews', 10, 19, 22),
          makeRef('John 14:6', 'john', 'John', 14, 6),
        ],
        rawSourceOcr: `THE TRIUMPHANT BELIEVER\nSub-theme: Position of Victory\nTopic: Salvation: Access Through Christ\nTexts: Ephesians 2:12–18; Hebrews 10:19–22\nStudy Guide: (ii) ... (iii) ... (note: (i) omitted in source)\nMemory Verse (p.10): John 14:6`,
        extractionNotes: [
          'Study Guide numbering starts at (ii) and (iii); item (i) is missing in source PDF.',
        ],
      },
      {
        id: 'lesson-03',
        lessonNumber: 3,
        studyHeading: null,
        hasExplicitStudyHeadingInPdf: false,
        theme: 'The Triumphant Believer',
        subTheme: 'Walking in Victory',
        topic: 'Prayer: The Fatherhood of God',
        textRef: 'Matthew 6:6–9; Matthew 7:7–11',
        textScriptures: ['Matthew 6:6–9', 'Matthew 7:7–11'],
        aims: [
          'To make us understand prayer as an expression of the father-child relationship between God and the believer.',
        ],
        introductionParagraphs: [
          'Prayer is a means of communication with God, who is our Father. It is beyond presenting our needs and requests alone; it is primarily a communion between a father and his children. God desires fellowship with us and prayer is the avenue whereby we cultivate intimacy with him.',
          'The mistake many believers make is that, they only prosecute prayer based on what they need from God. However, prayer should not be need based primarily but relationship based; of course we can make our needs known to our father but that should come as a result of the relationship we have with him. If our prayer life is built solely on requests, what happens on days we have none to make? Our communication with God should not depend on what we want to receive from him, but on who he is to us. Even when we have requests, they should be made within the context of our relationship and fellowship with him. (Matt 6:6-9)',
          'According to the scripture, Jesus taught us how to pray. Unlike the Pharisees, we should not be hypocritical while praying. He shows us that prayer is sacred and must be done to please God and not men if it is to be effectual. When we pray, our intentions matters a lot. Jesus taught us against praying with the intention of showing ourselves to others. The one we pray to is our father not men.',
        ],
        nestedStudyGuide: [
          {
            marker: '1.',
            text: 'How does understanding the fatherhood of God affects our prayer life.',
            level: 0,
            children: [],
          },
          {
            marker: '2.',
            text: 'If God knows out need why do we have to pray for long.',
            level: 0,
            children: [],
          },
          {
            marker: '3.',
            text: 'Why should prayer be relationship based and not need based.',
            level: 0,
            children: [],
          },
        ],
        conclusion:
          'Prayer is not a vocal performance rather it is a fellowship between the father and his children. The fatherhood of God is the foundation of effective prayer.',
        conclusionLabelPresentInPdf: true,
        foodForThought:
          'If our prayer life is built solely on request, what happens on days we have none to make?',
        memoryVerseRef: 'Matt 6:9',
        memoryVerseTranslation: null,
        memoryVerseText:
          'After this manner therefore pray ye: our father who art in heaven, hallowed be thy name.',
        prayerPoints: [],
        startPage: 11,
        endPage: 11,
        scheduledDate: '2026-09-29',
        publicationStatus: 'published',
        scriptureReferences: [
          makeRef('Matthew 6:6–9', 'matthew', 'Matthew', 6, 6, 9),
          makeRef('Matthew 7:7–11', 'matthew', 'Matthew', 7, 7, 11),
          makeRef('Matt 6:9', 'matthew', 'Matthew', 6, 9),
        ],
        rawSourceOcr: `Theme: The Triumphant Believer\nSub-theme: Walking in Victory\nTopic: Prayer: The Fatherhood of God\n2. If God knows out need why do we have to pray for long.\nMemory verse: Matt 6:9`,
        extractionNotes: [
          'Source typo in Question 2: "If God knows out need" (likely "our need").',
          'Lowercase section headings ("Study guide", "Food for thought", "Memory verse") in PDF.',
        ],
      },
      {
        id: 'lesson-04',
        lessonNumber: 4,
        studyHeading: null,
        hasExplicitStudyHeadingInPdf: false,
        theme: 'The Triumphant Believer',
        subTheme: 'Walking in Victory',
        topic: 'Prayer: A System of Survival',
        textRef: 'Luke 18:1, Luke 5:16, Ephesians 6:18, Matthew 26:41',
        textScriptures: ['Luke 18:1', 'Luke 5:16', 'Ephesians 6:18', 'Matthew 26:41'],
        aims: ['To help us see prayer as a life style and not an occasional thing'],
        introductionParagraphs: [
          "God created man as a dependent entity and our dependence is on him. This can only be achieved through prayers and there's nothing else that can suffice for this. Prayer is not a spare tyre that we keep in the boot and only bring out when something goes wrong; rather, it’s what keeps the spiritual man alive.",
          'The Bible says, in him we live and move and have our being. This means our live originates from him, our continued existence depends on him and we do not posses life independently of God. We are not self existent being, we were made by God and our survival is dependent on him. We need to daily search out his views, obey and come into the place where we are victorious over the affairs of the world which can only be done through prayers.',
        ],
        nestedStudyGuide: [
          {
            marker: '1.',
            text: 'Luke 18:1 says men ought always to pray and not to faint. What does "faint" mean here?',
            level: 0,
            children: [],
          },
          {
            marker: '2.',
            text: 'Discuss some biblical characters who lived out prayer as a system of survival.',
            level: 0,
            children: [
              { marker: 'i,', text: 'Jesus', level: 1, children: [] },
              { marker: 'ii,', text: 'David', level: 1, children: [] },
              { marker: 'iii,', text: 'Daniel', level: 1, children: [] },
              { marker: 'iv', text: 'Paul and Silas', level: 1, children: [] },
            ],
          },
        ],
        conclusion:
          "Prayer is what keeps the believer going. Jesus said we ought always to pray and not lose heart, and He lived it separating himself to pray even when the crowds were pressing in. Let this study send each of us back to our place of prayer because, we cannot survive without God. So brethren let's pray and keep praying.",
        conclusionLabelPresentInPdf: true,
        foodForThought: 'Men ought always to pray and not to faint.',
        memoryVerseRef: 'Luke 18:1',
        memoryVerseTranslation: 'KJV',
        memoryVerseText:
          '"And he spake a parable unto them to this end, that men ought always to pray, and not to faint."',
        prayerPoints: [],
        startPage: 12,
        endPage: 13,
        scheduledDate: '2026-10-06',
        publicationStatus: 'published',
        scriptureReferences: [
          makeRef('Luke 18:1', 'luke', 'Luke', 18, 1),
          makeRef('Ephesians 6:18', 'ephesians', 'Ephesians', 6, 18),
        ],
        rawSourceOcr: `Topic: Prayer: A System of Survival\n2.Discuss some biblical characters...\ni, Jesus / ii, David / iii, Daniel / iv Paul and Silas\nMemory Verse (p.13): Luke 18:1 (KJV)`,
        extractionNotes: [
          'Question 2 omits space ("2.Discuss") and uses comma/missing punctuation markers ("i,", "iv").',
        ],
      },
      {
        id: 'lesson-05',
        lessonNumber: 5,
        studyHeading: null,
        hasExplicitStudyHeadingInPdf: false,
        theme: 'The Triumphant Believer',
        subTheme: 'Walking in Victory',
        topic: 'Prayer and the Ministry of the Word',
        textRef: 'Acts 6:4&7, Eph. 6:10-18',
        textScriptures: ['Acts 6:4&7', 'Eph. 6:10-18'],
        aims: [
          'To help us understand the benefits of Prayer and the Ministry of the Word of God.',
          'To make us understand that Prayer and the Ministry of the Word works hand in hand.',
        ],
        introductionParagraphs: [
          "Walking in Victory is forever a continuous activity in the Life of a Believer (Col. 2:6 NIV). There's a victory that Jesus Christ has given to us when we came into the faith but there's a need for our entire being to be subjected under his government which extends the victory into becoming a reality.",
          "Prayer is a means by which man interacts with God. Through prayer, a believer receives strength, knows the will of God, and becomes transformed (Luke 22:42-43, 2 Cor. 3:16). Prayer is basically the cry of an helpless man as it shows his dependence on God. Through it we are able to assert/lay hold on our victory in Christ and stand against the wiles of the devil. It shouldn't just be a momentarily spiritual exercise but a Life. Living a life of prayer is intentionally subjecting ourselves to prayer at all times :either convenient or not (Luke 18:1, 1 Thess. 5:17).",
          'The Ministry of the Word addresses what need the Word serves. Scripture says the word of God is profitable for doctrine, for reproof, for correction, and for instruction in righteousness (2 Timothy 3:16). Studying the Word of God is God\'s primary way of revealing to us His plans, His principles, and His promises. Giving ourselves to the Ministry of the Word is required to be thoroughly furnished (2 Timothy 3:17), and it must be done in partnership with the Holy Spirit, as Jesus said “the Spirit will guide us into all truth”.',
          'The fact that prayer and the ministry of the Word works hand in hand cannot be over emphasized. The Word of God and prayer have equal advantages over our lives and none is superior to the other.',
        ],
        nestedStudyGuide: [
          {
            marker: '1.',
            text: 'Discuss with practical examples on how a believer can strike a balance between prayer and the ministry of the Word.(Acts 6:4)',
            level: 0,
            children: [],
          },
          {
            marker: '2.',
            text: 'What happens when a believer attempts to exhort prayer above the ministry of the Word and vice versa.(James 4:3, 2 Corinthians 3:6)',
            level: 0,
            children: [],
          },
          {
            marker: '3.',
            text: 'What role does prayer and the ministry of the Word play in the believers work in victory.(Matthew 26:4, Psalm 119:11)',
            level: 0,
            children: [],
          },
          {
            marker: '4.',
            text: 'How can a believer properly engage in the Ministry of the Word and Prayer.(James 4:3).',
            level: 0,
            children: [],
          },
        ],
        conclusion:
          "Prayer and the Ministry of the word should go hand in hand for a believer to have a balanced spiritual life and walk in Victory. Prayer will not be effective without the Ministry of the Word and the Word won't minister life to a believer without the backing of prayer which means, none is Superior to the other.",
        conclusionLabelPresentInPdf: true,
        foodForThought:
          'As believers, we are expected to Pray as much as we Study the Word and Study the Word as much as we pray.',
        memoryVerseRef: 'Acts 6:4',
        memoryVerseTranslation: 'NIV',
        memoryVerseText: '[4] and will give our attention to prayer and the ministry of the word.”',
        prayerPoints: [],
        startPage: 14,
        endPage: 15,
        scheduledDate: '2026-10-13',
        publicationStatus: 'published',
        scriptureReferences: [
          makeRef('Acts 6:4&7', 'acts', 'Acts', 6, 4, 7, 'medium'),
          makeRef('Eph. 6:10-18', 'ephesians', 'Ephesians', 6, 10, 18),
          makeRef('Acts 6:4 NIV', 'acts', 'Acts', 6, 4, null, 'high', 'NIV'),
        ],
        rawSourceOcr: `Theme:- The Triumphant Believer\nTopic:- Prayer and the Ministry of the Word\nText:- Acts 6:4&7, Eph. 6:10-18\nMemory Verse (p.15): Acts 6:4 NIV`,
        extractionNotes: [
          'Uses ampersand verse compound "Acts 6:4&7" (should normalize to Acts 6:4, Acts 6:7).',
        ],
      },
      {
        id: 'lesson-06',
        lessonNumber: 6,
        studyHeading: null,
        hasExplicitStudyHeadingInPdf: false,
        theme: 'The Triumphant Believer',
        subTheme: 'Walking in Victory',
        topic: 'Prayer and Fasting',
        textRef: 'Daniel 9:3, Matthew 6:16-18',
        textScriptures: ['Daniel 9:3', 'Matthew 6:16-18'],
        aims: [
          'To make us understand why fasting matter, how to do it the right way, and how we can make it a part of our lives.',
        ],
        introductionParagraphs: [
          "Fasting is one of those things a lot of Christians know about but don't really practice. Most people only fast when the church declares it, and once that ends, they don't see any need to engage it. Others see fasting as a way to force God's hand, thinking if we starve ourselves long enough, God will have no choice but to answer. The Bible shows us something different.",
          'In simple terms, fasting is choosing to go without food for a period of time so we can give ourselves more fully to God in prayer. It humbles us and helps us focus more on God that is, fasting helps us shots down distractions as much as possible.The flesh is an enemy that wars against the commandment of God and one of the way to put it into check is through fasting.',
          'In Daniel 9, Daniel was reading the book of Jeremiah when he understood that the seventy years of Israel\'s captivity was almost over (Daniel 9:2). You would think he would just sit back and wait for it to happen. Instead he says, "I set my face unto the Lord God, to seek by prayer and supplications, with fasting, and sackcloth, and ashes." Knowing God\'s promise pushed him to pray even harder. He confessed his own sins and the sins of his people, and while he was still praying, the angel Gabriel was sent to him with an answer (Daniel 9:20-23).',
          'Jesus talked about fasting in Matthew 6:16-18. He says "when ye fast," He didn\'t say "if." So it is expected of believers to fast. But He also warned against doing it with the wrong motive, like the hypocrites who made their faces look miserable so everyone would know they were fasting. Jesus said they already have their reward. Instead, we should wash our face, look normal, and let it be between us and our Father who sees in secret.',
          'There are some victories that only come when we go the extra mile with God in prayer and fasting.(Daniel 9)',
        ],
        nestedStudyGuide: [
          {
            marker: '1.',
            text: 'How can we make fasting a regular part of our lives, and what should we be doing while we fast? (Matthew 4:1-4)',
            level: 0,
            children: [],
          },
          {
            marker: '2.',
            text: 'What did the hypocrites do wrong when they fasted, and how does Jesus want us to fast? (Matthew 6:16-18; Isaiah 58:3-7)',
            level: 0,
            children: [],
          },
          {
            marker: '3.',
            text: 'Daniel already knew God had promised to bring Israel back. So why did he still pray and fast? (Daniel 9:2-3, Daniel 9:20-23).',
            level: 0,
            children: [],
          },
          {
            marker: '4.',
            text: 'What can we learn from people in the Bible who fasted, like Esther and the people of Nineveh? (Esther 4:15-17, Jonah 3:5-10, Acts 13:2-3)',
            level: 0,
            children: [],
          },
        ],
        conclusion:
          "Prayer and fasting go hand in hand. Daniel showed us that knowing God's promise should drive us to our knees. when he set his face to seek God with fasting, heaven answered him quickly (Daniel 9:3, 21). If we fast without praying, we're really just skipping meals. And God is looking at our hearts more than our empty stomachs. There might be something in your life that needs more than a quick prayer before bed. You should seek God in fasting and Prayers.",
        conclusionLabelPresentInPdf: true,
        foodForThought:
          'When last did you fast on your own, just you and God, without anyone announcing it?',
        memoryVerseRef: 'Matthew 17:21',
        memoryVerseTranslation: 'KJV',
        memoryVerseText: '"However, this kind does not go out except by prayer and fasting.”',
        prayerPoints: [],
        startPage: 16,
        endPage: 17,
        scheduledDate: '2026-10-20',
        publicationStatus: 'published',
        scriptureReferences: [
          makeRef('Daniel 9:3', 'daniel', 'Daniel', 9, 3),
          makeRef('Matthew 17:21(KJV)', 'matthew', 'Matthew', 17, 21, null, 'high', 'KJV'),
        ],
        rawSourceOcr: `Topic: Prayer and Fasting\nTexts: Daniel 9:3, Matthew 6:16-18\nMemory Verse (p.17): Matthew 17:21(KJV)`,
        extractionNotes: [
          'Source typos: "why fasting matter", "shots down distractions", "Matthew 17:21(KJV)" missing space.',
        ],
      },
      {
        id: 'lesson-07',
        lessonNumber: 7,
        studyHeading: null,
        hasExplicitStudyHeadingInPdf: false,
        theme: 'THE TRIUMPHANT BELIEVER',
        subTheme: 'EXPERIENCING VICTORY',
        topic: 'SPIRITUAL WARFARE',
        textRef: 'EPHESIANS 6:10-18, JAMES 4:7-8, 2 CORITHIANS 10:3-5',
        textScriptures: ['EPHESIANS 6:10-18', 'JAMES 4:7-8', '2 CORITHIANS 10:3-5'],
        aims: [
          'To bring believers to an awareness of the reality of Spiritual warfare.',
          'To help believers understand that life is spiritual and how to live as Christians on the battlefield of spiritual warfare.',
        ],
        introductionParagraphs: [
          'The Christian life is not a playground; it is a battlefield. The moment a person genuinely commits to following Jesus Christ, that person enters a life of spiritual conflict. This conflict is not fought with physical weapons, nor is it always visible to the natural eye. It is a battle for our faith, obedience, spiritual growth, thought life, relationships, and commitment to the will of God (2 Corinthians 10:3-5). This is the sobering reality that confronts every believer.',
          'It is therefore critical that we be well-informed about Satan and his schemes, for he roams about like a roaring lion, seeking someone to devour (1 Peter 5:8). If we were on a battlefield in Iraq or Afghanistan and forgot that we were at war, we would be dead in no time. Awareness and vigilance are critical for survival. Yet, it is sad that we, as followers of Jesus Christ, so easily forget that we are in a war—an invisible war, but a real one nonetheless (Ephesians 6:11-12).',
          'This study will help us understand that spiritual warfare is real and that the Christian life is indeed a battlefield.',
        ],
        nestedStudyGuide: [
          {
            marker: '1.',
            text: 'What are the three formidable foes with which we contend?',
            level: 0,
            children: [
              {
                marker: 'a.',
                text: 'The World',
                level: 1,
                children: [
                  {
                    marker: null,
                    text: 'The world refers to the sinful values, attitudes, and practices of human society that oppose God’s will. Believers must resist the pressure to conform to worldly standards and remain committed to God’s truth (1 John 2:15-17, Romans 12:1-2).',
                    level: 2,
                    children: [],
                  },
                ],
              },
              {
                marker: 'b.',
                text: 'The Flesh',
                level: 1,
                children: [
                  {
                    marker: null,
                    text: 'The flesh refers to our sinful human desires and inclinations that oppose the will of God. These desires can lead us into temptation and disobedience if we allow them to control our lives (Galatians 5:16-17, James 1:14-15).',
                    level: 2,
                    children: [],
                  },
                ],
              },
              {
                marker: 'c.',
                text: 'The Devil',
                level: 1,
                children: [
                  {
                    marker: null,
                    text: 'The devil is the spiritual enemy of believers who seeks to deceive, tempt, and lead people away from God. Christians are instructed to remain watchful, resist his schemes, and stand firm in the faith (1 Peter 5:8-9, James 4:7, Ephesians 6:11-12).',
                    level: 2,
                    children: [],
                  },
                ],
              },
            ],
          },
          {
            marker: '2.',
            text: 'What does this statement mean to you: “For we do not wrestle against flesh and blood….”? What do we wrestle against, and how are we supposed to fight to experience victory?',
            level: 0,
            children: [],
          },
          {
            marker: '3.',
            text: 'Why is it dangerous to ignore spiritual warfare or attribute every problem to demonic activity?',
            level: 0,
            children: [],
          },
        ],
        conclusion:
          'Spiritual warfare is a constant reality that cannot be separated from human life. As Christians, we cannot live our lives without being prepared to fight. Satan’s strategy is to use the world and the flesh to bring devastation to our Christian lives. Our faith is constantly under attack, and no believer is exempt from this warfare. No believer can act as a conscientious objector and escape being drafted into the battle. Every disciple of Christ is drawn into this area of conflict. Life is spiritual, and the battle is real because the devil continually roams about, seeking whom he may destroy.',
        conclusionLabelPresentInPdf: true,
        foodForThought:
          'The Christian life is not a playground; rather, it is a battlefield of spiritual warfare. Are you always prepared to fight?',
        memoryVerseRef: 'Ephesians 6:12',
        memoryVerseTranslation: 'NKJV',
        memoryVerseText:
          'For we do not wrestle against flesh and blood, but against principalities, against powers, against the rulers of the darkness of this age, against spiritual hosts of wickedness in the heavenly places.',
        prayerPoints: [],
        startPage: 18,
        endPage: 19,
        scheduledDate: '2026-10-27',
        publicationStatus: 'published',
        scriptureReferences: [
          makeRef('EPHESIANS 6:10-18', 'ephesians', 'Ephesians', 6, 10, 18),
          makeRef('JAMES 4:7-8', 'james', 'James', 4, 7, 8),
          makeRef('2 CORITHIANS 10:3-5', '2-corinthians', '2 Corinthians', 10, 3, 5, 'medium'),
          makeRef('Ephesians 6:12 (NKJV)', 'ephesians', 'Ephesians', 6, 12, null, 'high', 'NKJV'),
        ],
        rawSourceOcr: `SUB-THEME: EXPERIENCING VICTORY\nTOPIC: SPIRITUAL WARFARE\nTEXT: EPHESIANS 6:10-18, JAMES 4:7-8, 2 CORITHIANS 10:3-5\nSTUDY GUIDE: 1. a. The World (prose) / b. The Flesh (prose) / c. The Devil (prose), 2., 3.`,
        extractionNotes: [
          'Misspelled book name "2 CORITHIANS 10:3-5" (requires fuzzy/alias match to 2 Corinthians).',
          'Question 1 contains 3 titled subsections (a/b/c) with full explanatory paragraphs inside Study Guide.',
        ],
      },
      {
        id: 'lesson-08',
        lessonNumber: 8,
        studyHeading: null,
        hasExplicitStudyHeadingInPdf: false,
        theme: 'TRIUMPHANT BELIEVER',
        subTheme: 'EXPERIENCING VICTORY',
        topic: 'The warfare of the mind',
        textRef: '2 Corinthians 10:3-5, 1 Samuel 17:32',
        textScriptures: ['2 Corinthians 10:3-5', '1 Samuel 17:32'],
        aims: ['To make us understand the mind as a significant battleground in spiritual warfare.'],
        introductionParagraphs: [
          'The Christian life is a life of warfare, and one of the most significant battlegrounds in this warfare is the mind. While many people understand warfare primarily in terms of external opposition, Scripture reveals that there is also a battle that takes place within our thoughts, perceptions, convictions and imaginations. (2 Corinthians 10:3–5; Ephesians 6:12).',
          "The mind is where thoughts are processed, possibilities are considered, convictions are formed and decisions are influenced. A person may encounter a battle externally but surrender internally before the battle is even fought. Fear, doubt, discouragement, wrong imaginations and thoughts contrary to God's Word can weaken a person's confidence and influence their response to challenges. (Proverbs 23:7; Proverbs 4:23; James 1:6–8).",
          'Consider David when he encountered Goliath. While the armies of Israel saw an intimidating giant and became afraid, David approached the same situation with a different disposition. What distinguished David was not merely his physical ability but his understanding of God and his confidence in Him. (1 Samuel 17:26, 34–37).',
          "This reveals an important truth: A battle that has been surrendered in the mind has already suffered defeat before the physical battle is concluded. As believers, the first step to experiencing victory is winning the warfare of the mind. This happens when the predominant thought in your heart is the knowledge of who God is to you, when all that you can see is what God is saying beyond the physical situations around you and choosing not to believe the devil's lies. (John 8:44; Ephesians 6:16; James 4:7).",
        ],
        nestedStudyGuide: [
          { marker: '1.', text: 'The Mind! Why the mind? (Proverb 4:23 James 1:8)', level: 0, children: [] },
          { marker: '2.', text: 'Why does the enemy attacks the mind?', level: 0, children: [] },
          {
            marker: '3.',
            text: 'What are the weapons in which the enemy uses during the warfare of the mind?',
            level: 0,
            children: [
              { marker: '(i)', text: 'Fear (2Tim 1:7)', level: 1, children: [] },
              { marker: '(ii)', text: 'Deceit', level: 1, children: [] },
              { marker: '(iii)', text: 'Depression', level: 1, children: [] },
              { marker: '(iv)', text: 'Self hatred', level: 1, children: [] },
            ],
          },
          {
            marker: '4.',
            text: 'How to keep the mind in the right posture? (Romans 12:2, Phillipians 4:8 Psalms 46:10)',
            level: 0,
            children: [],
          },
          {
            marker: '5.',
            text: 'How can we win in the warfare of the mind?',
            level: 0,
            children: [
              { marker: '(i)', text: 'Knowing God for yourself (1 Samuel 17: 45-47, 2 Timothy 1:12)', level: 1, children: [] },
              { marker: '(ii)', text: 'Reading and understanding the word of God for it is very potent to free the mind from the attack of the devil', level: 1, children: [] },
              { marker: '(iii)', text: 'Prayer', level: 1, children: [] },
              { marker: '(iv)', text: "Daily confession and meditation of God' word (Joshua 1: 8)", level: 1, children: [] },
            ],
          },
        ],
        conclusion:
          'We must not surrender in our minds what we are trusting God for in our lives. We must not allow our hearts to fail because of the appearance of opposition.',
        conclusionLabelPresentInPdf: true,
        foodForThought: 'Cast not away therefore your confidence; do not let your heart fail.',
        memoryVerseRef: '2 Corinthians 10:4-5',
        memoryVerseTranslation: 'KJV',
        memoryVerseText:
          '“[4] (for the weapons of our warfare are not carnal, but mighty through God to the pulling down of strong holds;) [5] casting down imaginations, and every high thing that exalted itself against the knowledge of God, and bringing into captivity every thought to the obedience of Christ; ”',
        prayerPoints: [],
        startPage: 20,
        endPage: 21,
        scheduledDate: '2026-11-03',
        publicationStatus: 'published',
        scriptureReferences: [
          makeRef('2 Corinthians 10:3-5', '2-corinthians', '2 Corinthians', 10, 3, 5),
          makeRef('2 Corinthians 10:4-5 KJV', '2-corinthians', '2 Corinthians', 10, 4, 5, 'high', 'KJV'),
        ],
        rawSourceOcr: `THEME: TRIUMPHANT BELIEVER\nSUB-THEME: EXPERIENCING VICTORY\nTOPIC: The warfare of the mind\nStudy Guide 1–5 (with supplied sub-lists on Q3 and Q5)\nMemory Verse (p.21): 2 Corinthians 10:4-5 KJV`,
        extractionNotes: [
          'Typos in study guide: "Proverb 4:23", "Phillipians 4:8", "God\' word".',
        ],
      },
      {
        id: 'lesson-09',
        lessonNumber: 9,
        studyHeading: null,
        hasExplicitStudyHeadingInPdf: false,
        theme: 'TRIUMPHANT BELIEVER',
        subTheme: 'EXPERIENCING VICTORY',
        topic: 'WEAPONS FOR SPIRITUAL WARFARE',
        textRef: 'Ephesians 6:10-18; Revelations 12:11; Luke 10:19',
        textScriptures: ['Ephesians 6:10-18', 'Revelations 12:11', 'Luke 10:19'],
        aims: ['To open our eyes to the weapons of spiritual warfare, so that we may experience victory.'],
        introductionParagraphs: [
          'We now know that Christianity is a battlefield, not a playground. We have been urged to stay conscious that we are at war, so that we are not overcome by our adversary, the devil. It is therefore important to know how to fight and what weapons to use.',
          'The devil is a defeated foe, but it is his nature to rebel. He will not relax because he has been defeated; he keeps testing whether we know it (1 Peter 5:8). Believers who do not know it become victims (2 Corinthians 2:11).',
          'To walk in dominion as the kings and priests we have been redeemed to be (Revelation 1:6), we must put on the garment of a warrior. Redemption does not excuse us from warfare; it equips us for it. We fight from victory, not for it, because Christ has already won (Colossians 2:14-15).',
        ],
        nestedStudyGuide: [
          {
            marker: null,
            text: 'What are the weapons for spiritual warfare?',
            level: 0,
            children: [
              { marker: 'I.', text: 'The Name of the Lord (Proverbs 18:10; Philippians 2:9-11).', level: 1, children: [] },
              { marker: 'II.', text: 'The blood of Jesus Christ (Revelation 12:11).', level: 1, children: [] },
              { marker: 'III.', text: 'The whole armour of God (Ephesians 6:10-18).', level: 1, children: [] },
              { marker: 'IV.', text: 'The leading of the Holy Spirit (Psalm 23:1-4; Romans 8:14; John 16:13).', level: 1, children: [] },
              { marker: 'V.', text: 'Holy living (1 John 5:18; 2 Timothy 2:19; Ephesians 4:21-27; James 4:7).', level: 1, children: [] },
              { marker: 'VI.', text: 'Prophetic words (Psalm 107:20; Hosea 12:13; 1 Timothy 1:18).', level: 1, children: [] },
              { marker: 'VII.', text: 'The weapon of prayer (Ephesians 6:18; Acts 12:1-7; Acts 16:25-26; Psalm 34:4-5).', level: 1, children: [] },
            ],
          },
        ],
        conclusion:
          "Talking about spiritual warfare does not exalt Satan's power; it magnifies the excellence of Christ's finished work. The devil will keep coming, but we must be so prepared that whenever he comes, he finds us standing (Ephesians 6:13). To be strong in warfare, we must possess all the weapons and learn to wait on the Lord for the renewing of our strength. (Isaiah 40:29-31).",
        conclusionLabelPresentInPdf: true,
        foodForThought:
          'Becoming a person of capacity who is always ready to fight and never backs off keeps the devil in perpetual defeat, as the defeated foe he is.',
        memoryVerseRef: 'Ephesians 6:10-11',
        memoryVerseTranslation: null,
        memoryVerseText:
          '"Finally, my brethren, be strong in the Lord and in the power of His might. Put on the whole armor of God, that you may be able to stand against the wiles of the devil."',
        prayerPoints: [],
        startPage: 22,
        endPage: 23,
        scheduledDate: '2026-11-10',
        publicationStatus: 'draft',
        scriptureReferences: [
          makeRef('Ephesians 6:10-18', 'ephesians', 'Ephesians', 6, 10, 18),
          makeRef('Revelations 12:11', 'revelation', 'Revelation', 12, 11, null, 'medium'),
          makeRef('Ephesians 6:10-11', 'ephesians', 'Ephesians', 6, 10, 11),
        ],
        rawSourceOcr: `TOPIC: WEAPONS FOR SPIRITUAL WARFARE\nTEXT: Ephesians 6:10-18; Revelations 12:11; Luke 10:19.\nSTUDY GUIDE: Unnumbered prompt + I.–VII. list\nMemory Verse (p.23): Ephesians 6:10-11`,
        extractionNotes: [
          'Pluralized book typo "Revelations 12:11" (canonical book is Revelation).',
          'Study Guide prompt is unnumbered before Roman numerals I.–VII.',
        ],
      },
      {
        id: 'lesson-10',
        lessonNumber: 10,
        studyHeading: null,
        hasExplicitStudyHeadingInPdf: false,
        theme: 'The Triumphant Believer',
        subTheme: 'Experiencing Victory',
        topic: 'Persistence in Prayer of Warfare',
        textRef: 'Luke 18:1–8; Daniel 10, Ephesians 6:12',
        textScriptures: ['Luke 18:1–8', 'Daniel 10', 'Ephesians 6:12'],
        aims: ['To help us understand the meaning and importance of persistence in prayer.'],
        introductionParagraphs: [
          'To be persistent means to be steadfast. Persistency in the prayer of Warfare is an act of firmly refusing to give up in prayers when fighting a battle. It implies coming to pray every single day unto God, insisting until that which is being prayed for comes to existence. We should also note that when we come persistently in prayers, something is been formed in us. It is the fullness of the person of God being expounded in our heart which then strengthens us and causes us to push further victoriously.',
          'The fact that you keep coming to God in prayers is itself an expression of Faith. (Hebrews 11:6, 1 John 5:14-16). It shows that you believe He hears you, He is able to intervene and that He is Faithful to fulfill His Word. Jesus, Luke 18:1, taught His disciples that men ought always to pray and not to faint. This means that the believer must not allow delays, opposition or seemingly unfavorable circumstances to discourage him from praying. Each time you come before God in prayer, you must come with confidence that He hears you (1 John 5:14-15). There is an end to your Warfare. God is not ignorant of your struggles, neither is He indifferent to your cries.',
          'Every believer must always have the consciousness that God hears our prayers and this alone should encourage us to keep on pressing in prayers of Warfare until the battle is Won. Each time we are getting weary, we should learn to rely the Holy Spirit for strength because it helps our infirmities.',
        ],
        nestedStudyGuide: [
          {
            marker: '1.',
            text: 'What does persistence in prayer mean, and what does Jesus teach us through the parable of the persistent widow? (Luke 18:1–8; Romans 12:12.)',
            level: 0,
            children: [],
          },
          {
            marker: '2.',
            text: 'Why should a believer continue praying when an answer seems delayed? (Daniel 10:12–13; Psalm 27:13–14; Isaiah 40:31.)',
            level: 0,
            children: [],
          },
        ],
        conclusion:
          'To be persistent in the prayers of Warfare, we must rely solely on the help of the Holy Spirit for He alone is our help who gives us direction, understanding and Strength.',
        conclusionLabelPresentInPdf: true,
        foodForThought: 'We do not fight to be victorious, but we fight from victory',
        memoryVerseRef: '2 Chronicles 15:7',
        memoryVerseTranslation: null,
        memoryVerseText:
          'But as for you, be firm and let not your hands be weak; for there is a reward for your deeds.',
        prayerPoints: [],
        startPage: 24,
        endPage: 24,
        scheduledDate: '2026-11-17',
        publicationStatus: 'draft',
        scriptureReferences: [
          makeRef('Ephesians 6:12', 'ephesians', 'Ephesians', 6, 12),
          makeRef('2 Chronicles 15:7', '2-chronicles', '2 Chronicles', 15, 7),
        ],
        rawSourceOcr: `Text: Luke 18:1–8; Daniel 10, Ephesians\n6:12 Aim:\n1. To help us understand the meaning and importance of persistence in prayer.`,
        extractionNotes: [
          'Broken PDF line wrap splits "Ephesians" and "6:12 Aim:" onto the same line; confirm "Ephesians 6:12" stays inside Text.',
        ],
      },
      {
        id: 'lesson-11',
        lessonNumber: 11,
        studyHeading: 'STUDY 11',
        hasExplicitStudyHeadingInPdf: true,
        theme: 'THE TRIUMPHANT BELIEVER',
        subTheme: null,
        topic: 'VICTORY OVER THE WORLD',
        textRef: 'Colossians 2:14–15; 1 John 5:1–5',
        textScriptures: ['Colossians 2:14–15', '1 John 5:1–5'],
        aims: [
          'To understand the victory Christ has secured for believers over the world and its systems.',
          'To understand how believers can live daily in the reality of this victory.',
        ],
        introductionParagraphs: [
          'The world, in the context of Scripture, is not merely referring to the physical earth or the people living in it. It also refers to the system of values, principles, desires and patterns of life that operate in opposition to the knowledge, will and ways of God. This system is influenced by Satan and seeks to draw the hearts of men away from God. Hence, the believer is constantly faced with the temptation to conform to the world’s standards rather than live according to God’s Word.',
          'However, the Christian life is not a life of constant defeat or helplessness before the influence of the world. Through the death and resurrection of Jesus Christ, victory has already been secured for us. Our responsibility, therefore, is not to struggle to obtain a victory that Christ has not provided, but to understand, believe and walk in the victory He has accomplished. The believer is called to live in the world without allowing the world’s system to dictate his values, desires and conduct.',
          'The fact that a believer has victory over the world does not mean that he will never experience difficulties, opposition, trials or unpleasant circumstances. Being born again does not exempt us from the realities of living in a fallen world. Jesus Himself made this clear when He told His disciples that they would experience tribulation in the world. However, He did not leave them with the reality of tribulation alone; He gave them a greater reality to hold on to: He had overcome the world.',
        ],
        nestedStudyGuide: [
          {
            marker: '1.',
            text: 'What does the Bible mean by the world in the context of 1 John 5?',
            level: 0,
            children: [],
          },
          {
            marker: '2.',
            text: 'Is it possible for a believer to experience tribulation and still be victorious? Explain.',
            level: 0,
            children: [],
          },
          {
            marker: '3.',
            text: 'Mention practical ways believers can demonstrate victory over the world’s system.',
            level: 0,
            children: [],
          },
        ],
        conclusion:
          "Christ' victory is the foundation upon which we stand. We do not face the world as people who are uncertain of the outcome. We face it with confidence in the One who has overcome it. The believer’s security is firmly established in God’s love through Christ.",
        conclusionLabelPresentInPdf: false,
        foodForThought:
          'Nothing in creation has the power to undo what God has accomplished for us in Christ.',
        memoryVerseRef: 'John 16:33',
        memoryVerseTranslation: null,
        memoryVerseText:
          '[33]These things I have spoken unto you, that in me ye might have peace. In the world ye shall have tribulation: but be of good cheer; I have overcome the world.',
        prayerPoints: [],
        startPage: 25,
        endPage: 26,
        scheduledDate: '2026-11-24',
        publicationStatus: 'draft',
        scriptureReferences: [
          makeRef('Colossians 2:14–15', 'colossians', 'Colossians', 2, 14, 15),
          makeRef('1 John 5:1–5', '1-john', '1 John', 5, 1, 5),
          makeRef('John 16:33', 'john', 'John', 16, 33),
        ],
        rawSourceOcr: `THE TRIUMPHANT BELIEVER\nSTUDY 11: VICTORY OVER THE WORLD\n(No Sub-theme line present in PDF)\nPage 26 unlabelled Conclusion paragraph ("Christ' victory...") before Food for Thought & Memory Verse John 16:33`,
        extractionNotes: [
          'Only lesson with an explicit "STUDY 11:" heading in the PDF.',
          'Sub-theme line is omitted in source PDF.',
          'Page 26 Conclusion paragraph lacks a "Conclusion" section header ("Christ\' victory...").',
        ],
      },
    ],
    warnings: [
      {
        id: 'warn-doc-no-cover-toc',
        severity: 'info',
        targetType: 'document',
        targetId: 'series-triumphant-believer-2026',
        pageRef: 'Pages 1–26',
        field: 'Cover & Table of Contents',
        sourceText: 'Missing Cover & TOC pages',
        message:
          'PDF starts directly on Foreword (page 1) with no Cover page and no Table of Contents. Series metadata must be reviewed manually.',
        resolved: false,
      },
      {
        id: 'warn-foreword-2cor',
        severity: 'error',
        targetType: 'foreword',
        targetId: 'foreword',
        pageRef: 'Page 2',
        field: 'Scripture Reference',
        sourceText: '(2cor 2:140)',
        message:
          'Unrecognised verse citation "(2cor 2:140)" in Foreword — likely a typo for "2 Corinthians 2:14". Kept as non-clickable text in Member view until corrected.',
        resolved: false,
      },
      {
        id: 'warn-intro-study-scope',
        severity: 'warning',
        targetType: 'introductoryStudy',
        targetId: 'introductory-study',
        pageRef: 'Pages 5–6',
        field: 'Document Role',
        sourceText: 'Introductory Study (1. Sit, 2. Walk, 3. Stand)',
        message:
          'Keep Introductory Study distinct from the 11 regular weekly studies so Lesson 1 starts on "Salvation: Jesus The Great Sacrifice" (page 7).',
        resolved: false,
      },
      {
        id: 'warn-l1-to-l10-unnumbered',
        severity: 'warning',
        targetType: 'lesson',
        targetId: 'lesson-01',
        pageRef: 'Pages 7–24',
        field: 'Study Headings',
        sourceText: 'No "STUDY 1"–"STUDY 10" headings in PDF',
        message:
          'Lessons 1–10 lack explicit study numbers in the PDF; only Lesson 11 prints "STUDY 11: VICTORY OVER THE WORLD". Ordering was inferred by page sequence.',
        resolved: false,
      },
      {
        id: 'warn-l2-skipped-i',
        severity: 'warning',
        targetType: 'lesson',
        targetId: 'lesson-02',
        pageRef: 'Page 9',
        field: 'Study Guide',
        sourceText: 'Starts at (ii) and (iii)',
        message:
          'Lesson 2 Study Guide skips item (i) and starts directly at (ii). Verify against original manuscript before renumbering.',
        resolved: false,
      },
      {
        id: 'warn-l3-typo-out-need',
        severity: 'warning',
        targetType: 'lesson',
        targetId: 'lesson-03',
        pageRef: 'Page 11',
        field: 'Study Guide Q2',
        sourceText: 'If God knows out need',
        message: 'Source PDF typo "out need" (likely "our need") in Study Guide Question 2.',
        resolved: false,
      },
      {
        id: 'warn-l7-corithians',
        severity: 'warning',
        targetType: 'lesson',
        targetId: 'lesson-07',
        pageRef: 'Page 18',
        field: 'Text Reference',
        sourceText: '2 CORITHIANS 10:3-5',
        message:
          'Misspelled book name "2 CORITHIANS 10:3-5" matched via medium-confidence alias to 2 Corinthians.',
        resolved: false,
      },
      {
        id: 'warn-l9-revelations',
        severity: 'warning',
        targetType: 'lesson',
        targetId: 'lesson-09',
        pageRef: 'Page 22',
        field: 'Text Reference',
        sourceText: 'Revelations 12:11',
        message:
          'Pluralized book title "Revelations 12:11" matched via medium-confidence alias to Revelation.',
        resolved: false,
      },
      {
        id: 'warn-l10-line-wrap',
        severity: 'error',
        targetType: 'lesson',
        targetId: 'lesson-10',
        pageRef: 'Page 24',
        field: 'Text / Aim Boundary',
        sourceText: 'Text: Luke 18:1–8; Daniel 10, Ephesians\n6:12 Aim:',
        message:
          'Broken line wrap places "6:12" on the same visual line as "Aim:". Verify "Ephesians 6:12" remains assigned to Text.',
        resolved: false,
      },
      {
        id: 'warn-l11-no-subtheme-no-conclusion-header',
        severity: 'warning',
        targetType: 'lesson',
        targetId: 'lesson-11',
        pageRef: 'Pages 25–26',
        field: 'Sub-theme & Conclusion',
        sourceText: 'Missing Sub-theme line & unlabelled Conclusion paragraph',
        message:
          'STUDY 11 omits the Sub-theme header and prints the Conclusion paragraph ("Christ\' victory...") on page 26 without a "Conclusion" heading.',
        resolved: false,
      },
    ],
  };
}

/**
 * Resolves a human scripture string (e.g., "Ephesians 6:10-18", "2cor 2:140")
 * against the offline demo dictionary. Never invents verses for unrecognised typos.
 */
export function lookupDemoOfflineScripture(
  reference: string
): { reference: string; verses: Array<{ verse: number; text: string }> } | null {
  const clean = reference
    .trim()
    .toLowerCase()
    .replace(/\s*\((kjv|nkjv|niv)\)\s*/g, '')
    .replace(/\s+(kjv|nkjv|niv)$/g, '')
    .replace(/–|—/g, '-')
    .replace(/\./g, '')
    .replace(/:\s+/g, ':')
    .replace(/\s*-\s*/g, '-')
    .replace(/\s+/g, ' ');

  if (!clean || clean === '2cor 2:140') return null;

  const aliases: Array<[RegExp, string]> = [
    [/^james 4:7$/, 'james:4:7'],
    [/^james 4:7-8$/, 'james:4:7-8'],
    [/^james 4:3$/, 'james:4:3'],
    [/^james 1:6-8$/, 'james:1:6-8'],
    [/^james 1:8$/, 'james:1:8'],
    [/^james 1:14-15$/, 'james:1:14-15'],
    [/^eph(?:esians)? 1:7$/, 'ephesians:1:7'],
    [/^eph(?:esians)? 2:6$/, 'ephesians:2:6'],
    [/^eph(?:esians)? 2:10-19$/, 'ephesians:2:10-19'],
    [/^eph(?:esians)? 2:12-18$/, 'ephesians:2:12-18'],
    [/^eph(?:esians)? 2:16-18$/, 'ephesians:2:16-18'],
    [/^eph(?:esians)? 4:1$/, 'ephesians:4:1'],
    [/^eph(?:esians)? 4:21-27$/, 'ephesians:4:21-27'],
    [/^eph(?:esians)? 6:10-11$/, 'ephesians:6:10-11'],
    [/^eph(?:esians)? 6:10-18$/, 'ephesians:6:10-18'],
    [/^eph(?:esians)? 6:11$/, 'ephesians:6:11'],
    [/^eph(?:esians)? 6:11-12$/, 'ephesians:6:11-12'],
    [/^eph(?:esians)? 6:12$/, 'ephesians:6:12'],
    [/^eph(?:esians)? 6:13$/, 'ephesians:6:13'],
    [/^eph(?:esians)? 6:16$/, 'ephesians:6:16'],
    [/^eph(?:esians)? 6:18$/, 'ephesians:6:18'],
    [/^prov(?:erbs?)? 4:18$/, 'proverbs:4:18'],
    [/^prov(?:erbs?)? 4:23$/, 'proverbs:4:23'],
    [/^prov(?:erbs?)? 18:10$/, 'proverbs:18:10'],
    [/^prov(?:erbs?)? 23:7$/, 'proverbs:23:7'],
    [/^2\s*cor(?:inthians)? 2:11$/, '2-corinthians:2:11'],
    [/^2\s*cor(?:inthians)? 2:14$/, '2-corinthians:2:14'],
    [/^2\s*cor(?:inthians)? 3:6$/, '2-corinthians:3:6'],
    [/^2\s*cor(?:inthians)? 3:16$/, '2-corinthians:3:16'],
    [/^2\s*cor(?:i|in)thians 10:3-5$/, '2-corinthians:10:3-5'],
    [/^2\s*cor(?:inthians)? 10:4-5$/, '2-corinthians:10:4-5'],
    [/^col(?:ossians)? 2:6$/, 'colossians:2:6'],
    [/^col(?:ossians)? 2:6-15$/, 'colossians:2:6-15'],
    [/^col(?:ossians)? 2:13-15$/, 'colossians:2:13-15'],
    [/^col(?:ossians)? 2:14-15$/, 'colossians:2:14-15'],
    [/^1\s*john 2:15-17$/, '1-john:2:15-17'],
    [/^1\s*john 5:1-5$/, '1-john:5:1-5'],
    [/^1\s*john 5:4$/, '1-john:5:4'],
    [/^1\s*john 5:14-15$/, '1-john:5:14-15'],
    [/^1\s*john 5:14-16$/, '1-john:5:14-16'],
    [/^1\s*john 5:18$/, '1-john:5:18'],
    [/^gen(?:esis)? 1:26$/, 'genesis:1:26'],
    [/^gen(?:esis)? 17:1$/, 'genesis:17:1'],
    [/^heb(?:rews)? 4:15$/, 'hebrews:4:15'],
    [/^heb(?:rews)? 4:16$/, 'hebrews:4:16'],
    [/^heb(?:rews)? 9$/, 'hebrews:9'],
    [/^heb(?:rews)? 9:11-27$/, 'hebrews:9:11-27'],
    [/^heb(?:rews)? 10:1-4$/, 'hebrews:10:1-4'],
    [/^heb(?:rews)? 10:10-14$/, 'hebrews:10:10-14'],
    [/^heb(?:rews)? 10:19-22$/, 'hebrews:10:19-22'],
    [/^heb(?:rews)? 11:6$/, 'hebrews:11:6'],
    [/^1\s*pet(?:er)? 1:18-19$/, '1-peter:1:18-19'],
    [/^1\s*pet(?:er)? 5:8$/, '1-peter:5:8'],
    [/^1\s*pet(?:er)? 5:8-9$/, '1-peter:5:8-9'],
    [/^rom(?:ans)? 5:10-11$/, 'romans:5:10-11'],
    [/^rom(?:ans)? 5:10-12$/, 'romans:5:10-12'],
    [/^rom(?:ans)? 5:18$/, 'romans:5:18'],
    [/^rom(?:ans)? 6:14$/, 'romans:6:14'],
    [/^rom(?:ans)? 8:14$/, 'romans:8:14'],
    [/^rom(?:ans)? 12:1-2$/, 'romans:12:1-2'],
    [/^rom(?:ans)? 12:2$/, 'romans:12:2'],
    [/^rom(?:ans)? 12:12$/, 'romans:12:12'],
    [/^gal(?:atians)? 2:16$/, 'galatians:2:16'],
    [/^gal(?:atians)? 5:16-17$/, 'galatians:5:16-17'],
    [/^john 3:16$/, 'john:3:16'],
    [/^john 8:44$/, 'john:8:44'],
    [/^john 14:6$/, 'john:14:6'],
    [/^john 16:13$/, 'john:16:13'],
    [/^john 16:33$/, 'john:16:33'],
    [/^matt(?:hew)? 4:1-4$/, 'matthew:4:1-4'],
    [/^matt(?:hew)? 6:6-9$/, 'matthew:6:6-9'],
    [/^matt(?:hew)? 6:9$/, 'matthew:6:9'],
    [/^matt(?:hew)? 6:10$/, 'matthew:6:10'],
    [/^matt(?:hew)? 6:16-18$/, 'matthew:6:16-18'],
    [/^matt(?:hew)? 7:7-11$/, 'matthew:7:7-11'],
    [/^matt(?:hew)? 17:21$/, 'matthew:17:21'],
    [/^matt(?:hew)? 26:4$/, 'matthew:26:4'],
    [/^matt(?:hew)? 26:41$/, 'matthew:26:41'],
    [/^matt(?:hew)? 27:5$/, 'matthew:27:5'],
    [/^luke 5:16$/, 'luke:5:16'],
    [/^luke 10:19$/, 'luke:10:19'],
    [/^luke 18:1$/, 'luke:18:1'],
    [/^luke 18:1-8$/, 'luke:18:1-8'],
    [/^luke 22:42-43$/, 'luke:22:42-43'],
    [/^acts 6:4$/, 'acts:6:4'],
    [/^acts 6:4&7$/, 'acts:6:4-7'],
    [/^acts 12:1-7$/, 'acts:12:1-7'],
    [/^acts 13:2-3$/, 'acts:13:2-3'],
    [/^acts 16:25-26$/, 'acts:16:25-26'],
    [/^dan(?:iel)? 9$/, 'daniel:9'],
    [/^dan(?:iel)? 9:2$/, 'daniel:9:2'],
    [/^dan(?:iel)? 9:2-3$/, 'daniel:9:2-3'],
    [/^dan(?:iel)? 9:3$/, 'daniel:9:3'],
    [/^dan(?:iel)? 9:3,\s*21$/, 'daniel:9:3-21'],
    [/^dan(?:iel)? 9:20-23$/, 'daniel:9:20-23'],
    [/^dan(?:iel)? 10$/, 'daniel:10'],
    [/^dan(?:iel)? 10:12-13$/, 'daniel:10:12-13'],
    [/^revelations? 1:6$/, 'revelation:1:6'],
    [/^revelations? 12:11$/, 'revelation:12:11'],
    [/^2\s*chronicles 15:7$/, '2-chronicles:15:7'],
    [/^1\s*thess(?:alonians)? 5:17$/, '1-thessalonians:5:17'],
    [/^1\s*tim(?:othy)? 1:18$/, '1-timothy:1:18'],
    [/^2\s*tim(?:othy)? 1:7$/, '2-timothy:1:7'],
    [/^2\s*tim(?:othy)? 1:12$/, '2-timothy:1:12'],
    [/^2\s*tim(?:othy)? 2:19$/, '2-timothy:2:19'],
    [/^2\s*tim(?:othy)? 3:16$/, '2-timothy:3:16'],
    [/^2\s*tim(?:othy)? 3:17$/, '2-timothy:3:17'],
    [/^psalms? 23:1-4$/, 'psalm:23:1-4'],
    [/^psalms? 27:13-14$/, 'psalm:27:13-14'],
    [/^psalms? 34:4-5$/, 'psalm:34:4-5'],
    [/^psalms? 46:10$/, 'psalm:46:10'],
    [/^psalms? 107:20$/, 'psalm:107:20'],
    [/^psalms? 119:11$/, 'psalm:119:11'],
    [/^isaiah 40:29-31$/, 'isaiah:40:29-31'],
    [/^isaiah 40:31$/, 'isaiah:40:31'],
    [/^isaiah 58:3-7$/, 'isaiah:58:3-7'],
    [/^esther 4:15-17$/, 'esther:4:15-17'],
    [/^jonah 3:5-10$/, 'jonah:3:5-10'],
    [/^hosea 12:13$/, 'hosea:12:13'],
    [/^1\s*sam(?:uel)? 17:32$/, '1-samuel:17:32'],
    [/^1\s*sam(?:uel)? 17:26,\s*34-37$/, '1-samuel:17:26-37'],
    [/^1\s*sam(?:uel)? 17:45-47$/, '1-samuel:17:45-47'],
    [/^joshua 1:8$/, 'joshua:1:8'],
    [/^phil+ip+ians 2:9-11$/, 'philippians:2:9-11'],
    [/^phil+ip+ians 4:8$/, 'philippians:4:8'],
  ];

  for (const [pattern, key] of aliases) {
    if (pattern.test(clean)) {
      return DEMO_OFFLINE_VERSES[key] || null;
    }
  }
  return null;
}

export const DEMO_STORAGE_KEYS = {
  workspace: 'dev_bs_demo_workspace_v1',
  notesPrefix: 'dev_bs_demo_notes_v1_',
  bookmarks: 'dev_bs_demo_bookmarks_v1',
} as const;
