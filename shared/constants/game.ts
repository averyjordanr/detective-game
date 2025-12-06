// ============================================================
// GAME CONSTANTS
// ============================================================

export const DIFFICULTIES = {
  easy: {
    label: 'Easy',
    suspectCount: { min: 3, max: 4 },
    locationCount: { min: 2, max: 3 },
    redHerringCount: 1,
    estimatedTime: { min: 15, max: 30 },
    description: 'Perfect for beginners. Straightforward cases with clear evidence trails.',
  },
  medium: {
    label: 'Medium',
    suspectCount: { min: 5, max: 6 },
    locationCount: { min: 3, max: 4 },
    redHerringCount: 2,
    estimatedTime: { min: 30, max: 60 },
    description: 'A fair challenge. Some misdirection and hidden connections.',
  },
  hard: {
    label: 'Hard',
    suspectCount: { min: 7, max: 8 },
    locationCount: { min: 5, max: 6 },
    redHerringCount: 4,
    estimatedTime: { min: 60, max: 120 },
    description: 'For experienced detectives. Complex webs of deceit.',
  },
  expert: {
    label: 'Expert',
    suspectCount: { min: 8, max: 10 },
    locationCount: { min: 6, max: 8 },
    redHerringCount: 6,
    estimatedTime: { min: 120, max: 180 },
    description: 'The ultimate challenge. Everyone has secrets.',
  },
} as const;

export const CRIME_TYPES = {
  murder: {
    label: 'Murder',
    icon: '🔪',
    description: 'Investigate homicides and bring killers to justice.',
    motiveTypes: ['financial', 'revenge', 'passion', 'power', 'cover_up'],
    methodTypes: ['poisoning', 'stabbing', 'shooting', 'blunt_force', 'strangulation', 'staged_accident'],
  },
  theft: {
    label: 'Theft',
    icon: '💎',
    description: 'Track down thieves and recover stolen valuables.',
    motiveTypes: ['financial', 'revenge', 'thrill', 'necessity', 'commissioned'],
    methodTypes: ['burglary', 'pickpocket', 'con', 'inside_job', 'heist'],
  },
  fraud: {
    label: 'Fraud',
    icon: '📄',
    description: 'Uncover financial crimes and expose con artists.',
    motiveTypes: ['financial', 'desperation', 'greed', 'cover_up'],
    methodTypes: ['embezzlement', 'forgery', 'identity_theft', 'insurance_fraud', 'ponzi'],
  },
  kidnapping: {
    label: 'Kidnapping',
    icon: '🚐',
    description: 'Find missing persons and rescue victims.',
    motiveTypes: ['ransom', 'revenge', 'custody', 'trafficking', 'personal'],
    methodTypes: ['abduction', 'luring', 'forced_captivity', 'staged_disappearance'],
  },
} as const;

export const ERAS = {
  modern: {
    label: 'Modern Day',
    period: '2020s',
    description: 'Contemporary setting with smartphones, DNA evidence, and social media.',
    technology: ['smartphones', 'cctv', 'dna', 'gps', 'social_media', 'email'],
    locations: ['apartment', 'office', 'coffee_shop', 'gym', 'parking_garage'],
    speechStyle: 'contemporary',
  },
  noir: {
    label: 'Noir',
    period: '1940s-50s',
    description: 'Dark, atmospheric mysteries in the golden age of detective fiction.',
    technology: ['landline', 'typewriter', 'basic_forensics', 'newspaper'],
    locations: ['speakeasy', 'jazz_club', 'precinct', 'mansion', 'docks', 'flophouse'],
    speechStyle: 'hardboiled',
  },
  victorian: {
    label: 'Victorian',
    period: '1880s-1900s',
    description: 'Elegant mysteries in the era of Sherlock Holmes.',
    technology: ['telegraph', 'early_fingerprinting', 'letter', 'calling_card'],
    locations: ['manor_house', 'scotland_yard', 'gentlemans_club', 'apothecary', 'theatre'],
    speechStyle: 'formal_victorian',
  },
  prohibition: {
    label: 'Prohibition',
    period: '1920s-30s',
    description: 'Gangsters, flappers, and secrets in the Roaring Twenties.',
    technology: ['early_phone', 'radio', 'newspaper', 'telegram'],
    locations: ['speakeasy', 'jazz_club', 'warehouse', 'hotel', 'city_hall'],
    speechStyle: 'twenties_slang',
  },
  cold_war: {
    label: 'Cold War',
    period: '1960s-70s',
    description: 'Espionage and intrigue in the shadow of the Iron Curtain.',
    technology: ['wiretap', 'early_computer', 'microfilm', 'secure_phone'],
    locations: ['embassy', 'safe_house', 'dead_drop', 'government_office', 'hotel'],
    speechStyle: 'formal_bureaucratic',
  },
} as const;

export const MOTIVE_TYPES = {
  financial: {
    label: 'Financial',
    icon: '💰',
    subtypes: ['inheritance', 'debt', 'insurance', 'business_gain', 'theft'],
  },
  revenge: {
    label: 'Revenge',
    icon: '😠',
    subtypes: ['betrayal', 'past_wrong', 'family_honor', 'professional_slight'],
  },
  passion: {
    label: 'Passion',
    icon: '❤️',
    subtypes: ['jealousy', 'love_triangle', 'rejection', 'obsession'],
  },
  power: {
    label: 'Power',
    icon: '👑',
    subtypes: ['promotion', 'control', 'blackmail', 'political'],
  },
  cover_up: {
    label: 'Cover-up',
    icon: '🤫',
    subtypes: ['hiding_crime', 'protecting_secret', 'avoiding_scandal'],
  },
  ideology: {
    label: 'Ideology',
    icon: '⚖️',
    subtypes: ['political', 'religious', 'moral_crusade'],
  },
} as const;

export const EVIDENCE_STRENGTHS = {
  direct: {
    label: 'Direct Evidence',
    weight: 100,
    description: 'Proves a fact directly without inference.',
  },
  circumstantial: {
    label: 'Circumstantial',
    weight: 60,
    description: 'Suggests but does not directly prove.',
  },
  testimonial: {
    label: 'Testimonial',
    weight: 50,
    description: 'Witness account, subject to credibility.',
  },
  documentary: {
    label: 'Documentary',
    weight: 80,
    description: 'Written records and documents.',
  },
  physical: {
    label: 'Physical',
    weight: 90,
    description: 'Forensic and tangible evidence.',
  },
  hearsay: {
    label: 'Hearsay',
    weight: 20,
    description: 'Second-hand information.',
  },
} as const;

export const VERDICT_RATINGS = {
  conviction: {
    label: 'Guilty - Conviction',
    minScore: 90,
    description: 'All elements proven beyond reasonable doubt.',
  },
  lesser_charge: {
    label: 'Guilty - Lesser Charge',
    minScore: 70,
    description: 'Correct culprit, but evidence gaps.',
  },
  dismissed: {
    label: 'Case Dismissed',
    minScore: 50,
    description: 'Insufficient evidence to convict.',
  },
  wrongful: {
    label: 'Wrongful Accusation',
    minScore: 0,
    description: 'Wrong person accused.',
  },
  unsolved: {
    label: 'Case Unsolved',
    minScore: 0,
    description: 'No accusation made.',
  },
} as const;

export const DETECTIVE_RANKS = [
  { minScore: 95, rank: 'Master Detective', stars: 5 },
  { minScore: 85, rank: 'Senior Investigator', stars: 4 },
  { minScore: 70, rank: 'Detective', stars: 3 },
  { minScore: 50, rank: 'Junior Detective', stars: 2 },
  { minScore: 0, rank: 'Rookie', stars: 1 },
] as const;

export const CONNECTION_TYPES = {
  proves: {
    label: 'Proves',
    symbol: '→',
    description: 'Direct logical proof.',
    color: '#22c55e', // green
  },
  contradicts: {
    label: 'Contradicts',
    symbol: '≠',
    description: 'These cannot both be true.',
    color: '#ef4444', // red
  },
  supports: {
    label: 'Supports',
    symbol: '~',
    description: 'Circumstantial reinforcement.',
    color: '#3b82f6', // blue
  },
  implies: {
    label: 'Implies',
    symbol: '⟹',
    description: 'Logical inference.',
    color: '#a855f7', // purple
  },
} as const;

export const GUIDANCE_LEVELS = {
  none: {
    label: 'No Guidance',
    description: 'Pure challenge. Figure it out yourself.',
  },
  subtle: {
    label: 'Subtle Hints',
    description: 'UI cues when something seems off.',
  },
  adaptive: {
    label: 'Adaptive',
    description: 'Help appears when you seem stuck.',
  },
  direct: {
    label: 'Direct Assistance',
    description: 'Clear suggestions and guidance.',
  },
} as const;
