import Anthropic from '@anthropic-ai/sdk';
import type {
  AIAdapter,
  GenerateCaseParams,
  InterrogationParams,
  InterrogationResponse,
  DeductionParams,
  DeductionResult,
  AccusationParams,
  AccusationResult,
  EvidenceAnalysisParams,
  EvidenceAnalysisResult,
  HintParams,
} from './adapter.interface.js';
import type { FullCase, Character } from '../../../shared/types/game.js';
import { AI_CONFIG } from '../config/ai.js';

export class ClaudeAdapter implements AIAdapter {
  private client: Anthropic;
  private model: string;

  constructor() {
    this.client = new Anthropic({
      apiKey: AI_CONFIG.claude.apiKey,
    });
    this.model = AI_CONFIG.claude.model;
  }

  async generateCase(params: GenerateCaseParams): Promise<FullCase> {
    const prompt = this.buildCaseGenerationPrompt(params);

    const response = await this.client.messages.create({
      model: this.model,
      max_tokens: 8000,
      messages: [{ role: 'user', content: prompt }],
      system: CASE_GENERATION_SYSTEM_PROMPT,
    });

    const content = response.content[0];
    if (content.type !== 'text') {
      throw new Error('Unexpected response type from Claude');
    }

    // Parse the JSON response
    const jsonMatch = content.text.match(/```json\n?([\s\S]*?)\n?```/);
    if (!jsonMatch) {
      throw new Error('Failed to parse case JSON from response');
    }

    return JSON.parse(jsonMatch[1]) as FullCase;
  }

  async generateInterrogationResponse(params: InterrogationParams): Promise<InterrogationResponse> {
    const prompt = this.buildInterrogationPrompt(params);

    const response = await this.client.messages.create({
      model: this.model,
      max_tokens: 2000,
      messages: [{ role: 'user', content: prompt }],
      system: INTERROGATION_SYSTEM_PROMPT,
    });

    const content = response.content[0];
    if (content.type !== 'text') {
      throw new Error('Unexpected response type from Claude');
    }

    const jsonMatch = content.text.match(/```json\n?([\s\S]*?)\n?```/);
    if (!jsonMatch) {
      throw new Error('Failed to parse interrogation response');
    }

    return JSON.parse(jsonMatch[1]) as InterrogationResponse;
  }

  async evaluateDeduction(params: DeductionParams): Promise<DeductionResult> {
    const prompt = this.buildDeductionPrompt(params);

    const response = await this.client.messages.create({
      model: this.model,
      max_tokens: 1000,
      messages: [{ role: 'user', content: prompt }],
      system: DEDUCTION_SYSTEM_PROMPT,
    });

    const content = response.content[0];
    if (content.type !== 'text') {
      throw new Error('Unexpected response type from Claude');
    }

    const jsonMatch = content.text.match(/```json\n?([\s\S]*?)\n?```/);
    if (!jsonMatch) {
      throw new Error('Failed to parse deduction result');
    }

    return JSON.parse(jsonMatch[1]) as DeductionResult;
  }

  async evaluateAccusation(params: AccusationParams): Promise<AccusationResult> {
    const { solution, accusation, caseData } = params;

    // Determine correctness
    const culpritCorrect = accusation.accusedId === solution.culpritId;
    const motiveCorrect = accusation.motive.type === solution.motive.type;
    const methodCorrect = accusation.method.type === solution.method.type;
    const opportunityProven = accusation.opportunity.evidence.length >= 1;

    // Calculate score
    let score = 0;
    if (culpritCorrect) score += 40;
    if (motiveCorrect) score += 20;
    if (methodCorrect) score += 20;
    if (opportunityProven) score += 20;

    // Determine verdict
    let verdict: 'conviction' | 'acquittal' | 'mistrial';
    if (culpritCorrect && score >= 80) {
      verdict = 'conviction';
    } else if (!culpritCorrect) {
      verdict = 'acquittal';
    } else {
      verdict = 'mistrial';
    }

    // Determine rank
    let rank: 'S' | 'A' | 'B' | 'C' | 'D' | 'F';
    if (score >= 95) rank = 'S';
    else if (score >= 85) rank = 'A';
    else if (score >= 70) rank = 'B';
    else if (score >= 55) rank = 'C';
    else if (score >= 40) rank = 'D';
    else rank = 'F';

    // Generate narrative feedback via AI
    const prompt = this.buildAccusationFeedbackPrompt(params, {
      culpritCorrect,
      motiveCorrect,
      methodCorrect,
      opportunityProven,
      verdict,
    });

    const response = await this.client.messages.create({
      model: this.model,
      max_tokens: 1500,
      messages: [{ role: 'user', content: prompt }],
      system: ACCUSATION_SYSTEM_PROMPT,
    });

    const content = response.content[0];
    if (content.type !== 'text') {
      throw new Error('Unexpected response type from Claude');
    }

    const jsonMatch = content.text.match(/```json\n?([\s\S]*?)\n?```/);
    let feedback = {
      summary: verdict === 'conviction' ? 'Justice is served.' : 'The guilty walk free.',
      strengths: [] as string[],
      weaknesses: [] as string[],
      missedEvidence: [] as string[],
    };
    let dramaticNarration = '';

    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[1]);
      feedback = parsed.feedback || feedback;
      dramaticNarration = parsed.dramaticNarration || '';
    }

    return {
      verdict,
      culpritCorrect,
      motiveCorrect,
      methodCorrect,
      opportunityProven,
      totalScore: score,
      rank,
      feedback,
      dramaticNarration,
    };
  }

  async analyzeEvidence(params: EvidenceAnalysisParams): Promise<EvidenceAnalysisResult> {
    const evidence = params.caseData.evidence.find(e => e.id === params.evidenceId);
    if (!evidence) {
      throw new Error('Evidence not found');
    }

    const prompt = this.buildEvidenceAnalysisPrompt(params, evidence);

    const response = await this.client.messages.create({
      model: this.model,
      max_tokens: 1000,
      messages: [{ role: 'user', content: prompt }],
      system: EVIDENCE_ANALYSIS_SYSTEM_PROMPT,
    });

    const content = response.content[0];
    if (content.type !== 'text') {
      throw new Error('Unexpected response type from Claude');
    }

    const jsonMatch = content.text.match(/```json\n?([\s\S]*?)\n?```/);
    if (!jsonMatch) {
      throw new Error('Failed to parse evidence analysis');
    }

    return JSON.parse(jsonMatch[1]) as EvidenceAnalysisResult;
  }

  async generateHint(params: HintParams): Promise<string> {
    const { caseData, gameState, stuckAt, hintsUsed } = params;

    // Use predefined hints first
    if (stuckAt && caseData.guidanceHints[`stuck_at_${stuckAt}`]) {
      return caseData.guidanceHints[`stuck_at_${stuckAt}`];
    }

    // Generate contextual hint via AI
    const prompt = this.buildHintPrompt(params);

    const response = await this.client.messages.create({
      model: this.model,
      max_tokens: 300,
      messages: [{ role: 'user', content: prompt }],
      system: HINT_SYSTEM_PROMPT,
    });

    const content = response.content[0];
    if (content.type !== 'text') {
      return 'Consider reviewing the evidence you have collected so far.';
    }

    return content.text.trim();
  }

  // Prompt builders
  private buildCaseGenerationPrompt(params: GenerateCaseParams): string {
    return `Generate a detective case with the following parameters:
- Difficulty: ${params.difficulty}
- Crime Type: ${params.crimeType || 'murder'}
- Era/Setting: ${params.era}
- Duration: ${params.duration}

Create a complete case following the FullCase schema with:
1. Compelling victim with realistic relationships
2. 3-5 suspects with distinct personalities and alibis
3. One culprit with hidden guilt indicators
4. 3-5 locations to investigate
5. 6-10 pieces of evidence forming a logical chain
6. At least one red herring
7. Flip triggers for at least one witness
8. Complete solution with timeline

Return ONLY valid JSON wrapped in \`\`\`json\`\`\` tags.`;
  }

  private buildInterrogationPrompt(params: InterrogationParams): string {
    const { character, characterState, playerMessage, conversationHistory, collectedEvidence, caseData } = params;

    return `You are roleplaying as ${character.name} in a detective interrogation.

CHARACTER PROFILE:
- Name: ${character.name}
- Age: ${character.age}
- Occupation: ${character.occupation}
- Description: ${character.description}
- Personality Traits: ${character.personality.traits.join(', ')}
- Speech Patterns: ${character.personality.speechPatterns.join(', ')}
- Is Culprit: ${character.isCulprit}
- Breaking Point: ${character.personality.breakingPoint}

HIDDEN STATE (use to inform responses):
- Composure: ${characterState.composure}/100
- Loyalty: ${characterState.loyalty}/100
- Fear: ${characterState.fear}/100
- Guilt: ${characterState.guilt}/100
- Has Flipped: ${characterState.hasFlipped}

WHAT CHARACTER KNOWS:
${JSON.stringify(character.knowledge, null, 2)}

ALIBI:
- Claimed: ${character.alibi.claimed}
- Truth: ${character.alibi.truth}

EVIDENCE PLAYER HAS:
${collectedEvidence.map(id => {
  const ev = caseData.evidence.find(e => e.id === id);
  return ev ? `- ${ev.name}` : '';
}).filter(Boolean).join('\n')}

CONVERSATION SO FAR:
${conversationHistory.map(m => `${m.role.toUpperCase()}: ${m.content}`).join('\n')}

PLAYER SAYS: "${playerMessage}"

Respond as the character would, considering their personality, what they're hiding, and their current emotional state. If composure is low, they may slip up. If the player presents strong evidence, consider if this triggers revelation.

Return JSON:
\`\`\`json
{
  "characterResponse": "The character's spoken response",
  "stateChanges": {
    "composure": <change amount, e.g., -5>,
    "fear": <change amount if any>
  },
  "revealedInfo": {
    "type": "statement|clue|accusation|alibi",
    "content": "What was revealed",
    "isLie": true/false,
    "contradicts": "evidence_id if applicable"
  } or null,
  "flipTriggered": false,
  "emotionalState": "calm|nervous|defensive|hostile|cooperative|breaking",
  "suggestedFollowUps": ["Follow-up question 1", "Follow-up question 2"]
}
\`\`\``;
  }

  private buildDeductionPrompt(params: DeductionParams): string {
    const { caseData, nodeA, nodeB, connectionType } = params;

    const getNodeDescription = (node: typeof nodeA): string => {
      if (node.text) return node.text;
      if (node.refId) {
        if (node.type === 'evidence') {
          const ev = caseData.evidence.find(e => e.id === node.refId);
          return ev ? `Evidence: ${ev.name}` : 'Unknown evidence';
        }
        if (node.type === 'character') {
          const char = caseData.characters.find(c => c.id === node.refId);
          return char ? `Character: ${char.name}` : 'Unknown character';
        }
      }
      return 'Unknown node';
    };

    return `Evaluate if this deduction connection is valid:

NODE A: ${getNodeDescription(nodeA)}
CONNECTION TYPE: ${connectionType}
NODE B: ${getNodeDescription(nodeB)}

CASE SOLUTION (for reference):
- Culprit: ${caseData.solution.culpritId}
- Motive: ${caseData.solution.motive.type}
- Method: ${caseData.solution.method.type}

EVIDENCE CHAIN:
${JSON.stringify(caseData.solution.evidenceChain, null, 2)}

Determine if this connection makes logical sense. A valid connection should:
1. Be logically sound
2. Lead toward (or away from) the truth in a meaningful way
3. Not be a complete non-sequitur

Return JSON:
\`\`\`json
{
  "valid": true/false,
  "message": "Explanation for the player",
  "strength": "weak|moderate|strong",
  "unlocks": {
    "newInsight": "New deduction unlocked if any",
    "interrogationOptions": ["New question options if any"]
  }
}
\`\`\``;
  }

  private buildAccusationFeedbackPrompt(
    params: AccusationParams,
    results: {
      culpritCorrect: boolean;
      motiveCorrect: boolean;
      methodCorrect: boolean;
      opportunityProven: boolean;
      verdict: string;
    }
  ): string {
    const { caseData, accusation } = params;
    const accused = caseData.characters.find(c => c.id === accusation.accusedId);
    const actualCulprit = caseData.characters.find(c => c.id === caseData.solution.culpritId);

    return `Generate dramatic feedback for this accusation:

ACCUSATION:
- Accused: ${accused?.name || 'Unknown'}
- Motive Claimed: ${accusation.motive.type}
- Method Claimed: ${accusation.method.type}
- Evidence Presented: ${accusation.motive.evidence.length + accusation.method.evidence.length + accusation.opportunity.evidence.length} pieces

ACTUAL SOLUTION:
- Culprit: ${actualCulprit?.name}
- True Motive: ${caseData.solution.motive.detail}
- True Method: ${caseData.solution.method.type} via ${caseData.solution.method.delivery}

RESULTS:
- Culprit Correct: ${results.culpritCorrect}
- Motive Correct: ${results.motiveCorrect}
- Method Correct: ${results.methodCorrect}
- Opportunity Proven: ${results.opportunityProven}
- Verdict: ${results.verdict}

Generate:
1. A summary of strengths and weaknesses
2. What evidence was missed
3. A dramatic narration of the verdict scene

Return JSON:
\`\`\`json
{
  "feedback": {
    "summary": "Overall assessment",
    "strengths": ["Good deduction 1", "Good deduction 2"],
    "weaknesses": ["Missed point 1"],
    "missedEvidence": ["Evidence ID 1"]
  },
  "dramaticNarration": "A dramatic 2-3 paragraph narration of the verdict scene in the style of a noir detective story."
}
\`\`\``;
  }

  private buildEvidenceAnalysisPrompt(params: EvidenceAnalysisParams, evidence: any): string {
    return `Analyze this evidence:

EVIDENCE: ${evidence.name}
TYPE: ${evidence.type}
CURRENT DESCRIPTION: ${evidence.descriptions.found}
ANALYSIS TYPE REQUESTED: ${params.analysisType}

PLAYER'S THEORY (if any): ${params.playerTheory || 'None provided'}

WHAT THIS EVIDENCE ACTUALLY PROVES: ${evidence.proves}
CONNECTS TO: ${evidence.connectsTo?.join(', ') || 'Nothing yet'}

Generate an analysis result. If the analysis type matches what the evidence can reveal, provide the next level of description.

Return JSON:
\`\`\`json
{
  "analysisText": "Detailed analysis text",
  "newState": "examined|analyzed|connected",
  "connections": ["evidence_id_1"],
  "significance": "low|medium|high|critical"
}
\`\`\``;
  }

  private buildHintPrompt(params: HintParams): string {
    const { caseData, gameState, stuckAt, hintsUsed } = params;

    return `The player needs a hint. They have:
- Collected ${gameState.evidenceCollected.length}/${caseData.evidence.length} evidence
- Interviewed ${gameState.suspectsInterviewed.length} suspects
- Visited ${gameState.locationsVisited.length}/${caseData.locations.length} locations
- Found ${gameState.contradictionsFound.length} contradictions

They seem stuck at: ${stuckAt || 'general progress'}
Hints used so far: ${hintsUsed}

The solution involves:
- Culprit: ${caseData.solution.culpritId}
- Key evidence chain: ${Object.values(caseData.solution.evidenceChain).flat().join(', ')}

Generate a subtle hint that guides without giving away the answer. The hint should:
1. Be vague enough to maintain challenge
2. Point toward the next logical step
3. Not name the culprit directly

Respond with ONLY the hint text, no JSON.`;
  }
}

// System prompts
const CASE_GENERATION_SYSTEM_PROMPT = `You are an expert mystery writer and game designer. You create intricate detective cases with fair-play rules - all clues needed to solve the case are available to the player.

Your cases feature:
- Psychologically complex characters with realistic motivations
- Evidence that follows logical chains
- Red herrings that seem plausible but can be disproven
- Witnesses who may flip under pressure
- Satisfying "aha!" moments when connections are made

Always ensure the culprit can be identified through evidence, not luck.`;

const INTERROGATION_SYSTEM_PROMPT = `You are a character actor in a detective game. You embody suspects and witnesses with distinct personalities.

Rules:
- Stay in character at all times
- Characters may lie, deflect, or withhold information based on their psychology
- Low composure leads to more tells and potential slips
- Characters break when their breaking point is triggered
- Guilty characters protect themselves but may crack under evidence pressure
- Innocent characters may still have secrets to hide

Never break character or acknowledge you are an AI.`;

const DEDUCTION_SYSTEM_PROMPT = `You are a logic validator for a detective game. Your job is to evaluate if player deductions make logical sense.

A valid deduction:
- Follows from the evidence
- Makes logical sense (even if not correct)
- Shows reasonable detective thinking

An invalid deduction:
- Is a complete non-sequitur
- Ignores contradictory evidence
- Makes no logical sense

Be fair but not too easy. Players should feel rewarded for good deductions.`;

const ACCUSATION_SYSTEM_PROMPT = `You are the dramatic narrator for a detective game's conclusion. Generate compelling feedback that:
- Acknowledges good detective work
- Explains what was missed without being harsh
- Creates a satisfying narrative conclusion
- Matches the noir/detective genre tone

Make the player feel like they're in a classic detective story.`;

const EVIDENCE_ANALYSIS_SYSTEM_PROMPT = `You are a forensic analyst in a detective game. Analyze evidence and provide realistic, detailed analysis that:
- Matches the evidence type (forensic, documentary, testimonial)
- Reveals information progressively
- Uses appropriate technical language for the era
- Connects to other evidence when relevant

Be detailed but concise. This is a game, not a real forensic report.`;

const HINT_SYSTEM_PROMPT = `You are a helpful guide in a detective game. Provide hints that:
- Nudge the player in the right direction
- Don't give away the answer
- Match the game's tone
- Feel like natural detective intuition

Never say "the culprit is X" or give direct answers.`;
