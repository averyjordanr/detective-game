import type { GameState, FullCase, LocationState } from '../../../shared/types/game.js';

export function createInitialGameState(sessionId: string, caseId: string, caseData: FullCase): GameState {
  // Initialize location states
  const locations: { [id: string]: LocationState } = {};

  caseData.locations.forEach(loc => {
    locations[loc.id] = {
      discovered: loc.access.initial || loc.type === 'crime_scene',
      visited: false,
      visitCount: 0,
      fullySearched: false,
      searchAreasState: {},
      evidenceFound: [],
      charactersInterviewed: [],
      observationsNoted: [],
    };
  });

  // Initialize character states
  const characterStates: { [id: string]: any } = {};
  caseData.characters.forEach(char => {
    characterStates[char.id] = {
      composure: 80,
      loyalty: char.isCulprit ? 30 : 60,
      fear: 20,
      guilt: char.isCulprit ? 40 : 10,
      hasFlipped: false,
    };
  });

  // Find starting location (crime scene)
  const startingLocation = caseData.locations.find(l => l.type === 'crime_scene')?.id ||
                           caseData.locations[0]?.id || null;

  return {
    sessionId,
    caseId,
    status: 'active',
    startedAt: new Date().toISOString(),
    playtime: 0,
    currentLocation: startingLocation,
    currentInterrogation: null,
    locations,
    characterStates,
    notebook: {
      caseSummary: {
        caseId,
        title: caseData.metadata.title,
        crimeType: caseData.metadata.crimeType,
        victim: caseData.victim,
        initialFacts: [],
        progress: {
          evidenceCollected: 0,
          evidenceTotal: caseData.evidence.length,
          suspectsInterviewed: 0,
          suspectsTotal: caseData.characters.filter(c => !c.isWitness).length,
          locationsVisited: 0,
          locationsTotal: caseData.locations.length,
          contradictionsFound: 0,
        },
      },
      suspects: {},
      evidence: {},
      statements: [],
      contradictions: [],
      deductionBoard: {
        nodes: [],
        connections: [],
        completedChains: [],
      },
      personalNotes: [],
    },
    accusationDraft: {
      accusedId: null,
      identity: { status: 'insufficient', evidence: [] },
      motive: { selected: null, status: 'insufficient', evidence: [] },
      method: { selected: null, status: 'insufficient', evidence: [] },
      opportunity: { status: 'insufficient', alibiDisproven: false, evidence: [] },
      overallStrength: 0,
      readyToPresent: false,
      weaknesses: [],
    },
    guidanceLevel: 'adaptive',
    hintsUsed: 0,
  };
}

export function visitLocation(gameState: GameState, caseData: FullCase, locationId: string) {
  const location = caseData.locations.find(l => l.id === locationId);

  if (!location) {
    throw new Error('Location not found');
  }

  const locState = gameState.locations[locationId];

  if (!locState?.discovered) {
    throw new Error('Location not yet discovered');
  }

  // Update state
  locState.visited = true;
  locState.visitCount++;
  gameState.currentLocation = locationId;

  // Add observations if first visit
  const isFirstVisit = locState.visitCount === 1;
  if (isFirstVisit) {
    locState.observationsNoted = location.observations.map(o => o.text);
    gameState.notebook.caseSummary.progress.locationsVisited++;
  }

  // Get characters present
  const charactersPresent = [
    ...location.characters.permanent,
    ...location.characters.initial,
  ].map(charId => {
    const char = caseData.characters.find(c => c.id === charId);
    return {
      id: charId,
      name: char?.name || 'Unknown',
      interviewed: gameState.notebook.suspects[charId] !== undefined,
    };
  });

  return {
    gameState,
    response: {
      location,
      description: isFirstVisit ? location.descriptions.initial : location.descriptions.detailed,
      observations: locState.observationsNoted,
      searchAreas: location.searchAreas.map(area => ({
        id: area.id,
        name: area.name,
        searched: locState.searchAreasState[area.id]?.searched || false,
        itemCount: area.items.length,
      })),
      charactersPresent,
      newlyDiscovered: isFirstVisit,
    },
  };
}

export function searchArea(
  gameState: GameState,
  caseData: FullCase,
  locationId: string,
  areaId: string
) {
  const location = caseData.locations.find(l => l.id === locationId);
  const area = location?.searchAreas.find(a => a.id === areaId);

  if (!location || !area) {
    throw new Error('Area not found');
  }

  const locState = gameState.locations[locationId];

  if (!locState.searchAreasState[areaId]) {
    locState.searchAreasState[areaId] = {
      searched: false,
      itemsExamined: [],
    };
  }

  locState.searchAreasState[areaId].searched = true;

  // Collect evidence from items
  const evidenceFound: { id: string; name: string; type: string }[] = [];

  area.items.forEach(item => {
    if (!item.locked && !locState.evidenceFound.includes(item.evidenceId)) {
      const evidenceDef = caseData.evidence.find(e => e.id === item.evidenceId);
      if (evidenceDef) {
        locState.evidenceFound.push(item.evidenceId);
        gameState.notebook.evidence[item.evidenceId] = {
          evidenceId: item.evidenceId,
          state: 'found',
          discoveredAt: new Date().toISOString(),
          location: locationId,
          connections: [],
          playerNotes: '',
        };
        gameState.notebook.caseSummary.progress.evidenceCollected++;
        evidenceFound.push({
          id: item.evidenceId,
          name: evidenceDef.name,
          type: evidenceDef.type,
        });
      }
    }
  });

  // Check if location is fully searched
  const allAreasSearched = location.searchAreas.every(
    a => locState.searchAreasState[a.id]?.searched
  );
  if (allAreasSearched) {
    locState.fullySearched = true;
  }

  return {
    gameState,
    response: {
      areaName: area.name,
      description: area.description,
      items: area.items.map(item => ({
        id: item.id,
        name: item.name,
        description: item.examineText,
        examined: locState.searchAreasState[areaId].itemsExamined.includes(item.id),
        locked: item.locked || false,
        lockHint: item.unlockRequires,
      })),
      evidenceFound,
    },
  };
}
