import { v4 as uuidv4 } from 'uuid';
import type { FullCase, Difficulty, CrimeType, Era } from '../../../shared/types/game.js';
import { getAIAdapter } from '../ai/index.js';
import { DIFFICULTIES } from '../../../shared/constants/game.js';

interface GenerateCaseParams {
  difficulty: Difficulty;
  crimeType?: CrimeType;
  era: Era;
  duration: 'quick' | 'standard' | 'long';
}

export async function generateCase(params: GenerateCaseParams): Promise<FullCase> {
  const { difficulty, crimeType, era, duration } = params;
  const difficultyConfig = DIFFICULTIES[difficulty];

  // For now, use a mock case generator
  // In production, this would call the AI adapter
  const mockCase = generateMockCase(difficulty, crimeType || 'murder', era);

  // TODO: Use AI to generate case
  // const aiAdapter = getAIAdapter();
  // const generatedCase = await aiAdapter.generateCase(params);

  return mockCase;
}

function generateMockCase(difficulty: Difficulty, crimeType: CrimeType, era: Era): FullCase {
  const caseId = uuidv4();

  return {
    metadata: {
      id: caseId,
      title: 'The Hartwell Poisoning',
      difficulty,
      crimeType,
      era,
      estimatedTime: 45,
      createdAt: new Date().toISOString(),
    },

    victim: {
      id: 'victim_001',
      name: 'Edward Hartwell',
      age: 58,
      occupation: 'Businessman',
      description: 'A wealthy businessman found dead in his study.',
      background: 'Edward Hartwell built his fortune in manufacturing. Recently, there were rumors of financial troubles.',
      relationships: [
        { characterId: 'char_001', type: 'spouse', description: 'Wife of 25 years' },
        { characterId: 'char_002', type: 'business_partner', description: 'Business partner for 10 years' },
        { characterId: 'char_003', type: 'nephew', description: 'Sole heir to the estate' },
      ],
    },

    characters: [
      {
        id: 'char_001',
        name: 'Margaret Hartwell',
        age: 54,
        occupation: 'Socialite',
        description: 'The victim\'s wife, elegant and composed.',
        portraitPrompt: 'Elegant woman in her 50s, silver hair, pearls, sophisticated',
        personality: {
          traits: ['composed', 'observant', 'secretive'],
          speechPatterns: ['formal', 'measured'],
          breakingPoint: 'Evidence of her affair',
        },
        relationship: {
          toVictim: 'Wife, though marriage had grown cold',
          toOthers: [{ characterId: 'char_003', description: 'Dislikes the nephew' }],
        },
        knowledge: {
          knows: ['Husband\'s schedule', 'Financial troubles'],
          suspects: null,
          hiding: ['Affair with Dr. Chen'],
          willRevealIf: 'Confronted with evidence of affair',
        },
        alibi: {
          claimed: 'At a charity gala all evening',
          verifiable: true,
          verifiedBy: 'Gala guest list and photos',
          truth: 'True - she has a solid alibi',
        },
        isCulprit: false,
        isWitness: false,
      },
      {
        id: 'char_002',
        name: 'Helen Vance',
        age: 45,
        occupation: 'Business Partner',
        description: 'Edward\'s business partner, sharp and ambitious.',
        portraitPrompt: 'Professional woman, 45, sharp features, business attire, calculating eyes',
        personality: {
          traits: ['calculating', 'ambitious', 'defensive'],
          speechPatterns: ['professional', 'deflective'],
          breakingPoint: 'Financial records exposed',
        },
        relationship: {
          toVictim: 'Business partner, embezzling from the company',
          toOthers: [],
        },
        knowledge: {
          knows: ['Company finances', 'Edward discovered embezzlement'],
          suspects: null,
          hiding: ['Embezzlement', 'Poisoning Edward'],
          willRevealIf: 'Composure < 30 and confronted with evidence',
        },
        alibi: {
          claimed: 'Home alone watching television',
          verifiable: false,
          truth: 'Was at Hartwell Manor committing the murder',
        },
        isCulprit: true,
        isWitness: false,
      },
      {
        id: 'char_003',
        name: 'James Hartwell',
        age: 28,
        occupation: 'Trust Fund Heir',
        description: 'The victim\'s nephew and sole heir.',
        portraitPrompt: 'Young man, late 20s, expensive clothes, slightly arrogant expression',
        personality: {
          traits: ['entitled', 'nervous', 'defensive'],
          speechPatterns: ['casual', 'dismissive'],
          breakingPoint: 'Inheritance dispute revealed',
        },
        relationship: {
          toVictim: 'Nephew, argued about inheritance',
          toOthers: [{ characterId: 'char_001', description: 'Mutual dislike with aunt' }],
        },
        knowledge: {
          knows: ['Inheritance details', 'Uncle\'s financial problems'],
          suspects: 'Helen Vance',
          hiding: ['Argument with uncle about money'],
          willRevealIf: 'Feels protected',
        },
        alibi: {
          claimed: 'At the Thompson gala',
          verifiable: true,
          verifiedBy: 'Multiple witnesses and photos',
          truth: 'True - solid alibi',
        },
        isCulprit: false,
        isWitness: false,
      },
      {
        id: 'char_004',
        name: 'Mrs. Wells',
        age: 62,
        occupation: 'Housekeeper',
        description: 'Long-time housekeeper of the Hartwell estate.',
        portraitPrompt: 'Elderly woman, 60s, kind face, apron, observant eyes',
        personality: {
          traits: ['loyal', 'observant', 'honest'],
          speechPatterns: ['polite', 'helpful'],
          breakingPoint: 'None - will cooperate',
        },
        relationship: {
          toVictim: 'Loyal employee for 20 years',
          toOthers: [],
        },
        knowledge: {
          knows: ['Household routine', 'Saw Helen\'s car'],
          suspects: 'Someone from outside',
          hiding: ['Nothing significant'],
          willRevealIf: 'Asked directly',
        },
        alibi: {
          claimed: 'Off duty, returned next morning',
          verifiable: true,
          truth: 'True',
        },
        isCulprit: false,
        isWitness: true,
      },
    ],

    locations: [
      {
        id: 'loc_001',
        name: 'Hartwell Manor - Study',
        type: 'crime_scene',
        illustration: {
          prompt: 'Victorian study, oak panels, leather chairs, body outline on floor, broken whiskey glass',
          mood: 'ominous',
          lighting: 'dim evening',
        },
        descriptions: {
          initial: 'You step into the victim\'s study. The air is thick with tension. A body outline marks where Edward Hartwell fell.',
          detailed: 'Oak panels line the walls. A mahogany desk dominates the room. The liquor cabinet stands open.',
          atmospheric: 'The grandfather clock ticks steadily. A faint smell of almonds lingers.',
        },
        observations: [
          { id: 'obs_001', text: 'A body outline near the desk', leadsTo: null },
          { id: 'obs_002', text: 'An overturned whiskey glass on the floor', leadsTo: 'ev_001' },
          { id: 'obs_003', text: 'The desk drawers appear to have been searched', leadsTo: null },
        ],
        searchAreas: [
          {
            id: 'area_desk',
            name: 'Desk',
            description: 'A large mahogany desk with several drawers',
            items: [
              {
                id: 'item_001',
                name: 'Appointment Book',
                examined: false,
                evidenceId: 'ev_002',
                examineText: 'Open to today\'s date. Entry: "H.V. - 7pm - FINAL DISCUSSION"',
              },
              {
                id: 'item_002',
                name: 'Company Ledger',
                examined: false,
                locked: true,
                unlockRequires: 'key_desk',
                evidenceId: 'ev_003',
                examineText: 'Financial records showing $200,000 in unexplained withdrawals.',
              },
            ],
          },
          {
            id: 'area_liquor',
            name: 'Liquor Cabinet',
            description: 'Crystal decanters and fine glasses',
            items: [
              {
                id: 'item_003',
                name: 'Whiskey Decanter',
                examined: false,
                evidenceId: 'ev_001',
                examineText: 'Half-full crystal decanter. There\'s an unusual residue at the bottom.',
              },
            ],
          },
        ],
        characters: {
          permanent: [],
          initial: ['char_004'],
          conditional: [],
        },
        access: { initial: true, locked: false, unlockCondition: null },
        connections: [{ to: 'loc_002', name: 'Entrance Hall', direction: 'exit' }],
        revisitTriggers: [],
      },
      {
        id: 'loc_002',
        name: 'Hartwell Manor - Entrance Hall',
        type: 'residence',
        illustration: {
          prompt: 'Grand Victorian entrance hall, marble floors, sweeping staircase',
          mood: 'elegant',
          lighting: 'natural daylight',
        },
        descriptions: {
          initial: 'The grand entrance hall of Hartwell Manor. Marble floors and a sweeping staircase.',
          detailed: 'Family portraits line the walls. A coat rack near the door.',
          atmospheric: 'Quiet and still. The house feels emptier without its master.',
        },
        observations: [
          { id: 'obs_004', text: 'A woman\'s coat on the rack that Mrs. Wells doesn\'t recognize', leadsTo: 'ev_004' },
        ],
        searchAreas: [
          {
            id: 'area_coats',
            name: 'Coat Rack',
            description: 'Coats and umbrellas by the door',
            items: [
              {
                id: 'item_004',
                name: 'Unknown Woman\'s Coat',
                examined: false,
                evidenceId: 'ev_004',
                examineText: 'An expensive coat. Label says "H. Vance" inside.',
              },
            ],
          },
        ],
        characters: {
          permanent: [],
          initial: [],
          conditional: [{ characterId: 'char_001', condition: 'after_case_start', reason: 'Returns home' }],
        },
        access: { initial: true, locked: false, unlockCondition: null },
        connections: [
          { to: 'loc_001', name: 'Study', direction: 'inside' },
          { to: 'loc_003', name: 'Outside', direction: 'exit' },
        ],
        revisitTriggers: [],
      },
      {
        id: 'loc_003',
        name: 'Vance & Associates Office',
        type: 'business',
        illustration: {
          prompt: 'Modern office, glass and steel, filing cabinets, city view',
          mood: 'professional',
          lighting: 'fluorescent office lighting',
        },
        descriptions: {
          initial: 'The office of Vance & Associates. Helen Vance\'s domain.',
          detailed: 'Filing cabinets line the walls. A large desk dominates the room.',
          atmospheric: 'The hum of computers. Corporate efficiency.',
        },
        observations: [
          { id: 'obs_005', text: 'A photograph of Helen and Edward shaking hands', leadsTo: null },
        ],
        searchAreas: [
          {
            id: 'area_files',
            name: 'Filing Cabinet',
            description: 'Metal filing cabinets with company records',
            items: [
              {
                id: 'item_005',
                name: 'Bank Statements',
                examined: false,
                evidenceId: 'ev_005',
                examineText: 'Transfers from company account to an offshore account in Helen\'s name.',
              },
            ],
          },
        ],
        characters: {
          permanent: ['char_002'],
          initial: [],
          conditional: [],
        },
        access: { initial: false, locked: true, unlockCondition: 'Discover Helen\'s connection to the case' },
        connections: [],
        revisitTriggers: [],
      },
    ],

    evidence: [
      {
        id: 'ev_001',
        name: 'Whiskey Decanter',
        type: 'physical',
        location: 'loc_001',
        searchArea: 'area_liquor',
        descriptions: {
          found: 'A crystal decanter of whiskey.',
          examined: 'There\'s an unusual residue at the bottom. Smells faintly of almonds.',
          analyzed: 'Lab confirms traces of digitalis - a lethal heart medication.',
          connected: 'The poison was administered through the whiskey.',
        },
        connectsTo: ['ev_006'],
        proves: 'method',
        strength: 'direct',
      },
      {
        id: 'ev_002',
        name: 'Appointment Book',
        type: 'documentary',
        location: 'loc_001',
        searchArea: 'area_desk',
        descriptions: {
          found: 'A leather-bound appointment book.',
          examined: 'Entry for today: "H.V. - 7pm - FINAL DISCUSSION"',
        },
        connectsTo: ['ev_004'],
        proves: 'opportunity',
        strength: 'circumstantial',
      },
      {
        id: 'ev_003',
        name: 'Company Ledger',
        type: 'documentary',
        location: 'loc_001',
        searchArea: 'area_desk',
        descriptions: {
          found: 'A thick ledger of financial records.',
          examined: 'Shows $200,000 in unexplained withdrawals over 2 years.',
          analyzed: 'All withdrawals authorized by H. Vance.',
        },
        connectsTo: ['ev_005'],
        proves: 'motive',
        strength: 'direct',
      },
      {
        id: 'ev_004',
        name: 'Helen\'s Coat',
        type: 'physical',
        location: 'loc_002',
        searchArea: 'area_coats',
        descriptions: {
          found: 'An expensive woman\'s coat.',
          examined: 'Label inside reads "H. Vance". She was here.',
        },
        connectsTo: ['ev_002'],
        proves: 'identity',
        strength: 'direct',
      },
      {
        id: 'ev_005',
        name: 'Bank Statements',
        type: 'documentary',
        location: 'loc_003',
        searchArea: 'area_files',
        descriptions: {
          found: 'Bank statements from the company account.',
          examined: 'Shows transfers to an offshore account registered to Helen Vance.',
        },
        connectsTo: ['ev_003'],
        proves: 'motive',
        strength: 'direct',
      },
      {
        id: 'ev_006',
        name: 'Toxicology Report',
        type: 'forensic',
        location: 'loc_001',
        searchArea: 'area_desk',
        descriptions: {
          found: 'Report from the medical examiner.',
          analyzed: 'Victim died from digitalis poisoning. Same compound found in the decanter.',
        },
        connectsTo: ['ev_001'],
        proves: 'method',
        strength: 'direct',
      },
    ],

    redHerrings: [
      {
        id: 'herring_001',
        targetSuspect: 'char_003',
        type: 'false_motive',
        apparentEvidence: ['James inherits everything'],
        disproof: {
          evidence: 'Alibi verification - at gala with many witnesses',
          detail: 'Photos and multiple witnesses confirm his presence at the Thompson Gala from 6pm to midnight.',
        },
      },
    ],

    flipTriggers: {
      char_004: {
        condition: 'Asked about visitors',
        reveals: ['Saw Helen\'s car in the driveway around 7pm', 'Heard raised voices'],
        type: 'full',
      },
    },

    guidanceHints: {
      stuck_at_identity: 'Who had a scheduled meeting with the victim?',
      stuck_at_motive: 'Follow the money. Check the company records.',
      stuck_at_method: 'The whiskey glass near the body might be significant.',
      stuck_at_opportunity: 'Can you verify where everyone was that evening?',
    },

    solution: {
      culpritId: 'char_002',
      motive: { type: 'financial', detail: 'Edward discovered Helen\'s embezzlement and threatened to expose her.' },
      method: { type: 'poisoning', weapon: 'digitalis', delivery: 'whiskey decanter' },
      timeline: [
        { time: '18:30', event: 'Helen arrives at Hartwell Manor' },
        { time: '19:00', event: 'Meeting with Edward begins - confrontation about embezzlement' },
        { time: '19:15', event: 'Helen excuses herself, poisons the whiskey decanter' },
        { time: '19:30', event: 'Edward pours himself a drink while Helen refuses' },
        { time: '20:00', event: 'Helen leaves, Edward still alive but poisoned' },
        { time: '21:30', event: 'Edward dies alone in his study' },
        { time: '08:00', event: 'Mrs. Wells discovers the body' },
      ],
      evidenceChain: {
        identity: ['ev_004', 'ev_002'],
        motive: ['ev_003', 'ev_005'],
        method: ['ev_001', 'ev_006'],
        opportunity: ['ev_002', 'ev_004'],
      },
    },
  };
}
