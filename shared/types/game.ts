// ============================================================
// CORE GAME TYPES
// ============================================================

export type Difficulty = 'easy' | 'medium' | 'hard' | 'expert';
export type CrimeType = 'murder' | 'theft' | 'fraud' | 'kidnapping';
export type Era = 'modern' | 'noir' | 'victorian' | 'prohibition' | 'cold_war';
export type GameStatus = 'active' | 'completed' | 'abandoned';
export type Verdict = 'conviction' | 'lesser_charge' | 'dismissed' | 'wrongful' | 'unsolved';

// ============================================================
// CASE TYPES
// ============================================================

export interface CaseMetadata {
  id: string;
  title: string;
  difficulty: Difficulty;
  crimeType: CrimeType;
  era: Era;
  estimatedTime: number; // minutes
  createdAt: string;
}

export interface Victim {
  id: string;
  name: string;
  age: number;
  occupation: string;
  description: string;
  background: string;
  relationships: Relationship[];
}

export interface Relationship {
  characterId: string;
  type: string; // spouse, business_partner, employee, friend, rival, etc.
  description: string;
}

// ============================================================
// CHARACTER TYPES
// ============================================================

export interface Character {
  id: string;
  name: string;
  age: number;
  occupation: string;
  description: string;
  portraitPrompt: string;

  personality: {
    traits: string[];
    speechPatterns: string[];
    breakingPoint: string;
  };

  relationship: {
    toVictim: string;
    toCulprit?: string;
    toOthers: { characterId: string; description: string }[];
  };

  knowledge: {
    knows: string[];
    suspects: string | null;
    hiding: string[];
    willRevealIf: string;
  };

  alibi: {
    claimed: string;
    verifiable: boolean;
    verifiedBy?: string;
    truth: string;
  };

  isCulprit: boolean;
  isWitness: boolean;
}

export interface CharacterState {
  composure: number;  // 0-100
  loyalty: number;    // 0-100
  fear: number;       // 0-100
  guilt: number;      // 0-100
  hasFlipped: boolean;
}

export type Demeanor = 'calm' | 'nervous' | 'defensive' | 'hostile' | 'cooperative';

// ============================================================
// LOCATION TYPES
// ============================================================

export type LocationType = 'crime_scene' | 'residence' | 'business' | 'public' | 'institutional' | 'hidden';

export interface Location {
  id: string;
  name: string;
  type: LocationType;

  illustration: {
    prompt: string;
    mood: string;
    lighting: string;
  };

  descriptions: {
    initial: string;
    detailed: string;
    atmospheric: string;
  };

  observations: Observation[];
  searchAreas: SearchArea[];

  characters: {
    permanent: string[];
    initial: string[];
    conditional: { characterId: string; condition: string; reason: string }[];
  };

  access: {
    initial: boolean;
    locked: boolean;
    unlockCondition: string | null;
  };

  connections: { to: string; name: string; direction: string; requires?: string }[];

  revisitTriggers: { condition: string; newObservation: string | null; unlocks: string | null }[];
}

export interface Observation {
  id: string;
  text: string;
  leadsTo: string | null;
}

export interface SearchArea {
  id: string;
  name: string;
  description: string;
  items: SearchItem[];
}

export interface SearchItem {
  id: string;
  name: string;
  examined: boolean;
  locked?: boolean;
  unlockRequires?: string;
  evidenceId: string;
  examineText: string;
}

export interface LocationState {
  discovered: boolean;
  visited: boolean;
  visitCount: number;
  fullySearched: boolean;
  searchAreasState: { [areaId: string]: { searched: boolean; itemsExamined: string[] } };
  evidenceFound: string[];
  charactersInterviewed: string[];
  observationsNoted: string[];
}

// ============================================================
// EVIDENCE TYPES
// ============================================================

export type EvidenceType = 'physical' | 'documentary' | 'testimonial' | 'forensic';
export type EvidenceState = 'found' | 'examined' | 'analyzed' | 'connected';
export type EvidenceStrength = 'direct' | 'circumstantial' | 'testimonial' | 'hearsay';
export type AccusationElement = 'identity' | 'motive' | 'method' | 'opportunity';

export interface Evidence {
  id: string;
  name: string;
  type: EvidenceType;
  location: string;
  searchArea: string;

  descriptions: {
    found: string;
    examined: string;
    analyzed?: string;
    connected?: string;
  };

  connectsTo: string[];
  proves: AccusationElement | null;
  strength: EvidenceStrength;
}

export interface EvidenceInstance {
  evidenceId: string;
  state: EvidenceState;
  discoveredAt: string;
  location: string;
  connections: string[];
  playerNotes: string;
}

// ============================================================
// STATEMENT & CONTRADICTION TYPES
// ============================================================

export interface Statement {
  id: string;
  characterId: string;
  quote: string;
  context: string;
  timestamp: string;
  status: 'unverified' | 'verified' | 'contradicted';
  contradictedBy?: string;
  verifiedBy?: string;
}

export interface Contradiction {
  id: string;
  type: 'statement_vs_evidence' | 'statement_vs_statement';
  elementA: { type: 'statement' | 'evidence'; id: string };
  elementB: { type: 'statement' | 'evidence'; id: string };
  significance: string;
  implies: string;
  usedInAccusation: boolean;
}

// ============================================================
// DEDUCTION BOARD TYPES
// ============================================================

export type ConnectionType = 'proves' | 'contradicts' | 'supports' | 'implies';

export interface DeductionNode {
  id: string;
  type: 'evidence' | 'statement' | 'character' | 'deduction' | 'motive' | 'method';
  refId?: string;
  text?: string;
  x: number;
  y: number;
}

export interface DeductionConnection {
  id: string;
  from: string;
  to: string;
  type: ConnectionType;
}

export interface DeductionChain {
  id: string;
  nodes: string[];
  conclusion: string;
  unlocks: string[];
}

export interface DeductionBoard {
  nodes: DeductionNode[];
  connections: DeductionConnection[];
  completedChains: DeductionChain[];
}

// ============================================================
// NOTEBOOK TYPES
// ============================================================

export interface SuspectEntry {
  characterId: string;
  alibi: {
    claimed: string;
    verified: boolean;
    disproven: boolean;
    disproofEvidence: string[];
  };
  possibleMotives: { type: string; description: string; evidence: string[] }[];
  statementsOfInterest: { quote: string; contradictedBy?: string; status: string }[];
  playerNotes: string;
  markedAs: 'prime_suspect' | 'person_of_interest' | 'ruled_out' | null;
  ruledOutReason?: string;
}

export interface PersonalNote {
  id: string;
  timestamp: string;
  title: string;
  content: string;
}

export interface Notebook {
  caseSummary: {
    caseId: string;
    title: string;
    crimeType: CrimeType;
    victim: Victim;
    initialFacts: string[];
    progress: {
      evidenceCollected: number;
      evidenceTotal: number;
      suspectsInterviewed: number;
      suspectsTotal: number;
      locationsVisited: number;
      locationsTotal: number;
      contradictionsFound: number;
    };
  };
  suspects: { [characterId: string]: SuspectEntry };
  evidence: { [evidenceId: string]: EvidenceInstance };
  statements: Statement[];
  contradictions: Contradiction[];
  deductionBoard: DeductionBoard;
  personalNotes: PersonalNote[];
}

// ============================================================
// ACCUSATION TYPES
// ============================================================

export interface AccusationDraft {
  accusedId: string | null;
  identity: { status: 'insufficient' | 'partial' | 'sufficient'; evidence: string[] };
  motive: { selected: string | null; status: 'insufficient' | 'partial' | 'sufficient'; evidence: string[] };
  method: { selected: string | null; status: 'insufficient' | 'partial' | 'sufficient'; evidence: string[] };
  opportunity: { status: 'insufficient' | 'partial' | 'sufficient'; alibiDisproven: boolean; evidence: string[] };
  overallStrength: number;
  readyToPresent: boolean;
  weaknesses: string[];
}

export interface AccusationResult {
  verdict: Verdict;
  identity: { correct: boolean; score: number; feedback: string };
  motive: { correct: boolean; score: number; feedback: string };
  method: { correct: boolean; score: number; feedback: string };
  opportunity: { sufficient: boolean; score: number; feedback: string };
  totalScore: number;
  rank: string;
  debrief: {
    whatYouGotRight: string[];
    whatYouMissed: string[];
    optimalPath: string;
  };
}

// ============================================================
// GAME SESSION TYPES
// ============================================================

export interface GameState {
  sessionId: string;
  caseId: string;
  status: GameStatus;
  startedAt: string;
  playtime: number; // seconds

  // Current state
  currentLocation: string | null;
  currentInterrogation: string | null;

  // Discovery state
  locations: { [locationId: string]: LocationState };
  characterStates: { [characterId: string]: CharacterState };

  // Notebook
  notebook: Notebook;

  // Accusation
  accusationDraft: AccusationDraft;

  // Guidance
  guidanceLevel: 'none' | 'subtle' | 'reflective' | 'direct';
  hintsUsed: number;
}

// ============================================================
// SOLUTION (Server-side only, encrypted in DB)
// ============================================================

export interface Solution {
  culpritId: string;
  motive: { type: string; detail: string };
  method: { type: string; weapon?: string; delivery?: string };
  timeline: { time: string; event: string }[];
  evidenceChain: {
    identity: string[];
    motive: string[];
    method: string[];
    opportunity: string[];
  };
}

// ============================================================
// FULL CASE OBJECT
// ============================================================

export interface FullCase {
  metadata: CaseMetadata;
  victim: Victim;
  characters: Character[];
  locations: Location[];
  evidence: Evidence[];
  redHerrings: { id: string; targetSuspect: string; type: string; apparentEvidence: string[]; disproof: { evidence: string; detail: string } }[];
  flipTriggers: { [characterId: string]: { condition: string; reveals: string[]; type: 'partial' | 'full' } };
  guidanceHints: { [situation: string]: string };
  solution: Solution; // Encrypted before storage
}
