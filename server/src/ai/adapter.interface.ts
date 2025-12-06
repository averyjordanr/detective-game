import type { FullCase, Character, Evidence } from '../../../shared/types/game.js';

export interface AIAdapter {
  // Case Generation
  generateCase(params: GenerateCaseParams): Promise<FullCase>;

  // Interrogation
  generateInterrogationResponse(params: InterrogationParams): Promise<InterrogationResponse>;

  // Deduction Evaluation
  evaluateDeduction(params: DeductionParams): Promise<DeductionResult>;

  // Accusation Evaluation
  evaluateAccusation(params: AccusationParams): Promise<AccusationResult>;

  // Evidence Analysis
  analyzeEvidence(params: EvidenceAnalysisParams): Promise<EvidenceAnalysisResult>;

  // Hint Generation
  generateHint(params: HintParams): Promise<string>;
}

export interface GenerateCaseParams {
  difficulty: 'easy' | 'medium' | 'hard' | 'expert';
  crimeType?: 'murder' | 'theft' | 'fraud' | 'kidnapping';
  era: 'modern' | 'noir' | 'victorian' | 'prohibition' | 'cold_war';
  duration: 'quick' | 'standard' | 'long';
}

export interface InterrogationParams {
  caseData: FullCase;
  character: Character;
  characterState: {
    composure: number;
    loyalty: number;
    fear: number;
    guilt: number;
    hasFlipped: boolean;
  };
  playerMessage: string;
  conversationHistory: Array<{
    role: 'player' | 'character';
    content: string;
  }>;
  collectedEvidence: string[];
  knownContradictions: string[];
}

export interface InterrogationResponse {
  characterResponse: string;
  stateChanges: {
    composure?: number;
    loyalty?: number;
    fear?: number;
    guilt?: number;
  };
  revealedInfo?: {
    type: 'statement' | 'clue' | 'accusation' | 'alibi';
    content: string;
    isLie?: boolean;
    contradicts?: string;
  };
  flipTriggered?: boolean;
  flipRevelation?: string[];
  emotionalState: 'calm' | 'nervous' | 'defensive' | 'hostile' | 'cooperative' | 'breaking';
  suggestedFollowUps?: string[];
}

export interface DeductionParams {
  caseData: FullCase;
  nodeA: {
    type: 'evidence' | 'statement' | 'character' | 'deduction' | 'motive' | 'method';
    refId?: string;
    text?: string;
  };
  nodeB: {
    type: 'evidence' | 'statement' | 'character' | 'deduction' | 'motive' | 'method';
    refId?: string;
    text?: string;
  };
  connectionType: 'proves' | 'contradicts' | 'supports' | 'implies';
}

export interface DeductionResult {
  valid: boolean;
  message: string;
  strength?: 'weak' | 'moderate' | 'strong';
  unlocks?: {
    newInsight?: string;
    interrogationOptions?: string[];
    locationAccess?: string;
  };
}

export interface AccusationParams {
  caseData: FullCase;
  solution: FullCase['solution'];
  accusation: {
    accusedId: string;
    motive: {
      type: string;
      evidence: string[];
    };
    method: {
      type: string;
      evidence: string[];
    };
    opportunity: {
      evidence: string[];
    };
  };
}

export interface AccusationResult {
  verdict: 'conviction' | 'acquittal' | 'mistrial';
  culpritCorrect: boolean;
  motiveCorrect: boolean;
  methodCorrect: boolean;
  opportunityProven: boolean;
  totalScore: number;
  rank: 'S' | 'A' | 'B' | 'C' | 'D' | 'F';
  feedback: {
    summary: string;
    strengths: string[];
    weaknesses: string[];
    missedEvidence: string[];
  };
  dramaticNarration: string;
}

export interface EvidenceAnalysisParams {
  caseData: FullCase;
  evidenceId: string;
  analysisType: 'forensic' | 'documentary' | 'testimonial';
  playerTheory?: string;
}

export interface EvidenceAnalysisResult {
  analysisText: string;
  newState: 'examined' | 'analyzed' | 'connected';
  connections?: string[];
  significance: 'low' | 'medium' | 'high' | 'critical';
}

export interface HintParams {
  caseData: FullCase;
  gameState: {
    evidenceCollected: string[];
    suspectsInterviewed: string[];
    locationsVisited: string[];
    contradictionsFound: string[];
  };
  stuckAt?: 'identity' | 'motive' | 'method' | 'opportunity' | 'general';
  hintsUsed: number;
}
