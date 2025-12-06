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
import type { FullCase } from '../../../shared/types/game.js';
import { generateCase as generateMockCase } from '../services/case-generator.service.js';

/**
 * Mock AI adapter for development and testing.
 * Returns deterministic responses without calling any AI API.
 */
export class MockAdapter implements AIAdapter {
  async generateCase(params: GenerateCaseParams): Promise<FullCase> {
    // Use the mock case generator
    return generateMockCase(params);
  }

  async generateInterrogationResponse(params: InterrogationParams): Promise<InterrogationResponse> {
    const { character, characterState, playerMessage } = params;
    const lowerMessage = playerMessage.toLowerCase();

    // Determine emotional state based on composure
    let emotionalState: InterrogationResponse['emotionalState'] = 'calm';
    if (characterState.composure < 30) emotionalState = 'breaking';
    else if (characterState.composure < 50) emotionalState = 'nervous';
    else if (characterState.composure < 70) emotionalState = 'defensive';

    // Basic response logic
    let response = '';
    const stateChanges: InterrogationResponse['stateChanges'] = {};
    let revealedInfo: InterrogationResponse['revealedInfo'] = undefined;

    // Check for evidence confrontation
    if (lowerMessage.includes('evidence') || lowerMessage.includes('found')) {
      stateChanges.composure = -10;
      stateChanges.fear = 5;

      if (character.isCulprit) {
        if (characterState.composure < 40) {
          response = `*${character.name} shifts uncomfortably* I... I don't know what you're talking about. You're grasping at straws, detective.`;
          emotionalState = 'defensive';
        } else {
          response = `*${character.name} maintains composure* Evidence? I'm sure there's a perfectly reasonable explanation for whatever you think you've found.`;
        }
      } else {
        response = `*${character.name} looks thoughtful* Evidence? I'll help however I can. What have you discovered?`;
        emotionalState = 'cooperative';
      }
    }
    // Check for alibi questions
    else if (lowerMessage.includes('alibi') || lowerMessage.includes('where were you')) {
      response = `*${character.name} recounts* ${character.alibi.claimed}`;

      if (!character.alibi.verifiable && character.isCulprit) {
        stateChanges.composure = -5;
        revealedInfo = {
          type: 'alibi',
          content: character.alibi.claimed,
          isLie: character.alibi.truth !== character.alibi.claimed,
        };
      } else {
        revealedInfo = {
          type: 'alibi',
          content: character.alibi.claimed,
          isLie: false,
        };
      }
    }
    // Check for accusation
    else if (lowerMessage.includes('you did it') || lowerMessage.includes('murderer') || lowerMessage.includes('guilty')) {
      stateChanges.composure = -15;
      stateChanges.fear = 10;

      if (character.isCulprit) {
        if (characterState.composure < 30) {
          response = `*${character.name}'s voice cracks* No! You can't... you don't understand what happened!`;
          emotionalState = 'breaking';
        } else {
          response = `*${character.name} stands firm* That's a serious accusation, detective. I hope you have proof.`;
          emotionalState = 'hostile';
        }
      } else {
        response = `*${character.name} looks shocked* What?! I had nothing to do with this! Check my alibi!`;
        emotionalState = 'defensive';
      }
    }
    // Default responses based on personality
    else {
      const traits = character.personality.traits;

      if (traits.includes('cooperative') || traits.includes('honest')) {
        response = `*${character.name} answers helpfully* I'll tell you what I know. What specifically would you like to ask about?`;
        emotionalState = 'cooperative';
      } else if (traits.includes('defensive') || traits.includes('secretive')) {
        response = `*${character.name} eyes you warily* Why do you need to know that? I've already told the police everything.`;
        emotionalState = 'defensive';
        stateChanges.composure = -3;
      } else if (traits.includes('nervous') || traits.includes('anxious')) {
        response = `*${character.name} fidgets* Um, well, I suppose I can answer that... What did you want to know again?`;
        emotionalState = 'nervous';
      } else {
        response = `*${character.name} considers your question* I see. And what makes you ask that, detective?`;
      }
    }

    // Check for flip trigger
    let flipTriggered = false;
    let flipRevelation: string[] | undefined;

    if (!character.isCulprit && character.isWitness && characterState.composure < 40) {
      // Witnesses may flip when pressured
      if (character.knowledge.knows.length > 0) {
        flipTriggered = true;
        flipRevelation = character.knowledge.knows;
        response = `*${character.name} sighs heavily* Fine. I didn't want to get involved, but... ${character.knowledge.knows[0]}`;
        emotionalState = 'cooperative';
      }
    }

    return {
      characterResponse: response,
      stateChanges,
      revealedInfo,
      flipTriggered,
      flipRevelation,
      emotionalState,
      suggestedFollowUps: [
        'Tell me more about your relationship with the victim.',
        'Did you notice anything unusual that day?',
        'Who do you think might have done this?',
      ],
    };
  }

  async evaluateDeduction(params: DeductionParams): Promise<DeductionResult> {
    const { caseData, nodeA, nodeB, connectionType } = params;

    // Simple validation logic for mock
    const solution = caseData.solution;
    const evidenceChain = solution.evidenceChain;

    // Check if the connection involves evidence from the solution chain
    const isValidConnection = (refId: string | undefined): boolean => {
      if (!refId) return true;
      const allSolutionEvidence = [
        ...evidenceChain.identity,
        ...evidenceChain.motive,
        ...evidenceChain.method,
        ...evidenceChain.opportunity,
      ];
      return allSolutionEvidence.includes(refId);
    };

    const nodeAValid = nodeA.type !== 'evidence' || isValidConnection(nodeA.refId);
    const nodeBValid = nodeB.type !== 'evidence' || isValidConnection(nodeB.refId);

    if (nodeAValid && nodeBValid) {
      // Check if this completes a chain
      let newInsight: string | undefined;

      if (connectionType === 'proves' || connectionType === 'supports') {
        if (nodeA.type === 'evidence' && nodeB.type === 'character') {
          newInsight = 'This evidence places the suspect at the scene.';
        } else if (nodeA.type === 'evidence' && nodeB.type === 'motive') {
          newInsight = 'This evidence suggests a possible motive.';
        } else if (nodeA.type === 'evidence' && nodeB.type === 'method') {
          newInsight = 'This evidence reveals how the crime was committed.';
        }
      }

      return {
        valid: true,
        message: 'Interesting connection. This could be significant.',
        strength: newInsight ? 'strong' : 'moderate',
        unlocks: newInsight
          ? {
              newInsight,
              interrogationOptions: ['Confront suspect with this evidence'],
            }
          : undefined,
      };
    }

    return {
      valid: false,
      message: "This connection doesn't seem to follow logically. Perhaps there's another explanation.",
    };
  }

  async evaluateAccusation(params: AccusationParams): Promise<AccusationResult> {
    const { solution, accusation, caseData } = params;

    const culpritCorrect = accusation.accusedId === solution.culpritId;
    const motiveCorrect = accusation.motive.type === solution.motive.type;
    const methodCorrect = accusation.method.type === solution.method.type;
    const opportunityProven = accusation.opportunity.evidence.length >= 1;

    let score = 0;
    if (culpritCorrect) score += 40;
    if (motiveCorrect) score += 20;
    if (methodCorrect) score += 20;
    if (opportunityProven) score += 20;

    let verdict: 'conviction' | 'acquittal' | 'mistrial';
    if (culpritCorrect && score >= 80) {
      verdict = 'conviction';
    } else if (!culpritCorrect) {
      verdict = 'acquittal';
    } else {
      verdict = 'mistrial';
    }

    let rank: 'S' | 'A' | 'B' | 'C' | 'D' | 'F';
    if (score >= 95) rank = 'S';
    else if (score >= 85) rank = 'A';
    else if (score >= 70) rank = 'B';
    else if (score >= 55) rank = 'C';
    else if (score >= 40) rank = 'D';
    else rank = 'F';

    const accused = caseData.characters.find(c => c.id === accusation.accusedId);
    const actualCulprit = caseData.characters.find(c => c.id === solution.culpritId);

    const strengths: string[] = [];
    const weaknesses: string[] = [];
    const missedEvidence: string[] = [];

    if (culpritCorrect) {
      strengths.push('Correctly identified the culprit');
    } else {
      weaknesses.push(`The real culprit was ${actualCulprit?.name}`);
    }

    if (motiveCorrect) {
      strengths.push('Established the correct motive');
    } else {
      weaknesses.push(`The true motive was ${solution.motive.type}: ${solution.motive.detail}`);
    }

    if (methodCorrect) {
      strengths.push('Proved the method of the crime');
    } else {
      weaknesses.push(`The method was actually ${solution.method.type}`);
    }

    // Find missed evidence
    const allSolutionEvidence = [
      ...solution.evidenceChain.identity,
      ...solution.evidenceChain.motive,
      ...solution.evidenceChain.method,
      ...solution.evidenceChain.opportunity,
    ];
    const presentedEvidence = [
      ...accusation.motive.evidence,
      ...accusation.method.evidence,
      ...accusation.opportunity.evidence,
    ];

    allSolutionEvidence.forEach(evId => {
      if (!presentedEvidence.includes(evId)) {
        missedEvidence.push(evId);
      }
    });

    let dramaticNarration = '';
    if (verdict === 'conviction') {
      dramaticNarration = `The courtroom fell silent as you presented your final piece of evidence. ${accused?.name}'s composure finally cracked, and the truth came pouring out. Justice would be served this day.\n\nAs ${accused?.name} was led away in handcuffs, you allowed yourself a moment of satisfaction. Another case closed, another wrong righted. But you knew—there would always be another mystery waiting in the shadows.`;
    } else if (verdict === 'acquittal') {
      dramaticNarration = `The judge's gavel fell with a sound like thunder. "Not guilty." The words hung in the air as ${accused?.name} walked free, a smirk playing at the corners of their mouth.\n\nSomewhere in the city, ${actualCulprit?.name} breathed a sigh of relief. The real killer had escaped justice—this time. You gathered your notes, knowing you'd have to live with this failure. The victim deserved better.`;
    } else {
      dramaticNarration = `The jury couldn't reach a verdict. A mistrial. The evidence was there, but something was missing—that crucial link that would have sealed the case.\n\n${accused?.name} walked out of the courthouse, neither free nor convicted, while the truth remained buried. Sometimes, detective work isn't enough. Sometimes, the guilty go unpunished.`;
    }

    return {
      verdict,
      culpritCorrect,
      motiveCorrect,
      methodCorrect,
      opportunityProven,
      totalScore: score,
      rank,
      feedback: {
        summary:
          verdict === 'conviction'
            ? 'Excellent detective work. Justice has been served.'
            : verdict === 'acquittal'
              ? 'The wrong person was accused. The real culprit remains free.'
              : 'The case was not proven beyond reasonable doubt.',
        strengths,
        weaknesses,
        missedEvidence,
      },
      dramaticNarration,
    };
  }

  async analyzeEvidence(params: EvidenceAnalysisParams): Promise<EvidenceAnalysisResult> {
    const evidence = params.caseData.evidence.find(e => e.id === params.evidenceId);
    if (!evidence) {
      throw new Error('Evidence not found');
    }

    let analysisText = evidence.descriptions.examined || evidence.descriptions.found;
    let newState: 'examined' | 'analyzed' | 'connected' = 'examined';

    if (params.analysisType === 'forensic' && evidence.type === 'forensic') {
      analysisText = evidence.descriptions.analyzed || analysisText;
      newState = 'analyzed';
    } else if (params.analysisType === 'documentary' && evidence.type === 'documentary') {
      analysisText = evidence.descriptions.analyzed || analysisText;
      newState = 'analyzed';
    }

    return {
      analysisText,
      newState,
      connections: evidence.connectsTo,
      significance:
        evidence.strength === 'direct'
          ? 'critical'
          : evidence.strength === 'strong'
            ? 'high'
            : 'medium',
    };
  }

  async generateHint(params: HintParams): Promise<string> {
    const { caseData, stuckAt, hintsUsed } = params;

    // Use predefined hints
    if (stuckAt) {
      const hintKey = `stuck_at_${stuckAt}` as keyof typeof caseData.guidanceHints;
      if (caseData.guidanceHints[hintKey]) {
        return caseData.guidanceHints[hintKey];
      }
    }

    // Generic hints based on hints used
    const genericHints = [
      'Have you thoroughly searched all available locations?',
      'Try interviewing all the suspects. Someone might know something.',
      'Review the evidence you have collected. Is there a pattern?',
      "Consider each suspect's alibi. Can they all be verified?",
      'Look for contradictions in witness statements.',
      "Follow the money. Financial motives are often key.",
    ];

    return genericHints[hintsUsed % genericHints.length];
  }
}
