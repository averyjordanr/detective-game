// ============================================================
// API REQUEST/RESPONSE TYPES
// ============================================================

import type {
  Difficulty,
  CrimeType,
  Era,
  CaseMetadata,
  GameState,
  Location,
  Evidence,
  Character,
  CharacterState,
  Statement,
  Demeanor,
  DeductionNode,
  ConnectionType,
  AccusationDraft,
  AccusationResult,
  Verdict,
} from './game';

// ============================================================
// AUTHENTICATION
// ============================================================

export interface RegisterRequest {
  email: string;
  password: string;
  displayName?: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface AuthResponse {
  user: {
    id: string;
    email: string;
    displayName: string;
  };
  token: string;
  expiresAt: string;
}

// ============================================================
// CASE GENERATION
// ============================================================

export interface GenerateCaseRequest {
  difficulty: Difficulty;
  crimeType: CrimeType | 'any';
  era: Era;
  duration?: 'quick' | 'standard' | 'long';
}

export interface GenerateCaseResponse {
  caseId: string;
  title: string;
  preview: {
    crimeType: CrimeType;
    victim: string;
    setting: string;
    suspectCount: number;
    locationCount: number;
  };
}

export interface StartCaseResponse {
  sessionId: string;
  initialState: GameState;
  briefing: {
    title: string;
    crimeDescription: string;
    victimInfo: string;
    initialFacts: string[];
    startingLocation: string;
  };
}

// ============================================================
// GAME SESSION
// ============================================================

export interface SessionResponse {
  gameState: GameState;
}

export interface SaveSessionRequest {
  gameState: GameState;
}

// ============================================================
// LOCATIONS
// ============================================================

export interface LocationsResponse {
  discovered: { id: string; name: string; type: string; visited: boolean; hasNew: boolean }[];
  locked: { id: string; hint: string }[];
}

export interface VisitLocationResponse {
  location: Location;
  description: string;
  observations: string[];
  searchAreas: { id: string; name: string; searched: boolean; itemCount: number }[];
  charactersPresent: { id: string; name: string; interviewed: boolean }[];
  newlyDiscovered: boolean;
}

export interface SearchAreaRequest {
  areaId: string;
}

export interface SearchAreaResponse {
  areaName: string;
  description: string;
  items: {
    id: string;
    name: string;
    description: string;
    examined: boolean;
    locked: boolean;
    lockHint?: string;
  }[];
  evidenceFound: { id: string; name: string; type: string }[];
}

// ============================================================
// EVIDENCE
// ============================================================

export interface EvidenceListResponse {
  collected: {
    id: string;
    name: string;
    type: string;
    state: string;
    location: string;
    proves: string | null;
    strength: string;
  }[];
}

export interface ExamineEvidenceResponse {
  evidenceId: string;
  name: string;
  description: string;
  newState: string;
  newConnections?: string[];
  insight?: string;
}

export interface AnalyzeEvidenceResponse {
  evidenceId: string;
  labResults: string;
  newState: string;
  processingTime?: number; // seconds (for realism)
}

// ============================================================
// INTERROGATION
// ============================================================

export interface StartInterrogationResponse {
  characterId: string;
  characterName: string;
  greeting: string;
  demeanor: Demeanor;
  availableTopics: string[];
  portrait: string; // URL or prompt
}

export interface AskQuestionRequest {
  question: string;
}

export interface SelectTopicRequest {
  topic: string;
}

export interface PresentEvidenceRequest {
  evidenceId: string;
}

export interface InterrogationResponse {
  dialogue: string;
  demeanor: Demeanor;
  stateChanges: Partial<CharacterState>;
  newInfo?: {
    type: 'statement' | 'location' | 'evidence_hint' | 'flip';
    content: any;
  };
  availableTopics: string[];
  flipTriggered: boolean;
  flipContent?: string;
  newStatements: Statement[];
}

export interface EndInterrogationResponse {
  summary: string;
  statementsLogged: Statement[];
  contradictionsDetected: string[];
  characterFinalState: CharacterState;
}

// ============================================================
// NOTEBOOK
// ============================================================

export interface NotebookResponse {
  notebook: GameState['notebook'];
}

export interface UpdateSuspectRequest {
  markedAs?: 'prime_suspect' | 'person_of_interest' | 'ruled_out' | null;
  notes?: string;
}

export interface AddNoteRequest {
  title: string;
  content: string;
}

// ============================================================
// DEDUCTION BOARD
// ============================================================

export interface DeductionBoardResponse {
  nodes: DeductionNode[];
  connections: { id: string; from: string; to: string; type: ConnectionType }[];
  completedChains: { id: string; conclusion: string; unlocks: string[] }[];
  availableElements: {
    evidence: { id: string; name: string }[];
    statements: { id: string; preview: string }[];
    characters: { id: string; name: string }[];
  };
}

export interface ConnectNodesRequest {
  fromNodeId: string;
  toNodeId: string;
  connectionType: ConnectionType;
}

export interface ConnectNodesResponse {
  valid: boolean;
  message: string;
  connectionId?: string;
  unlocks?: {
    interrogationOptions?: string[];
    newInsight?: string;
    evidenceState?: string;
  };
  chainCompleted?: {
    chainId: string;
    conclusion: string;
  };
}

export interface AddDeductionNodeRequest {
  type: 'evidence' | 'statement' | 'character' | 'deduction';
  refId?: string;
  text?: string;
  x: number;
  y: number;
}

// ============================================================
// ACCUSATION
// ============================================================

export interface AccusationResponse {
  draft: AccusationDraft;
  availableSuspects: { id: string; name: string }[];
  availableMotives: { type: string; hasEvidence: boolean }[];
  availableMethods: { type: string; hasEvidence: boolean }[];
}

export interface UpdateAccusationRequest {
  accusedId?: string;
  motive?: { type: string; evidence: string[] };
  method?: { type: string; evidence: string[] };
  identityEvidence?: string[];
  opportunityEvidence?: string[];
}

export interface SubmitAccusationResponse {
  result: AccusationResult;
  caseComplete: boolean;
  finalRating: {
    score: number;
    rank: string;
    playtime: number;
  };
}

// ============================================================
// CAMPAIGNS
// ============================================================

export interface CampaignListResponse {
  available: {
    id: string;
    title: string;
    description: string;
    era: Era;
    totalCases: number;
    difficulty: Difficulty;
  }[];
  inProgress: {
    id: string;
    campaignId: string;
    title: string;
    casesCompleted: number;
    totalCases: number;
    lastPlayed: string;
  }[];
}

export interface StartCampaignResponse {
  campaignSessionId: string;
  firstCase: StartCaseResponse;
  campaignIntro: string;
}

export interface CampaignProgressResponse {
  casesCompleted: number;
  totalCases: number;
  metaCluesFound: string[];
  recurringCharacters: { id: string; name: string; lastSeen: string }[];
  overarchingMysteryHints: string[];
}

// ============================================================
// GENERIC RESPONSES
// ============================================================

export interface ErrorResponse {
  error: string;
  code: string;
  details?: any;
}

export interface SuccessResponse {
  success: true;
  message?: string;
}
