import { useState } from 'react';
import { useGameStore, selectCurrentLocation } from '../../stores/game.store';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MapPin,
  Search,
  Users,
  Lock,
  Eye,
  ChevronRight,
  Package,
} from 'lucide-react';

export default function LocationPanel() {
  const { caseData, gameState, visitLocation, searchArea, startInterrogation } =
    useGameStore();
  const currentLocation = useGameStore(selectCurrentLocation);

  const [selectedArea, setSelectedArea] = useState<string | null>(null);
  const [searchResult, setSearchResult] = useState<any>(null);

  if (!caseData || !gameState) return null;

  const handleVisitLocation = async (locationId: string) => {
    try {
      await visitLocation(locationId);
    } catch (error) {
      console.error('Failed to visit location:', error);
    }
  };

  const handleSearchArea = async (areaId: string) => {
    if (!currentLocation) return;

    try {
      const result = await searchArea(currentLocation.id, areaId);
      setSearchResult(result);
      setSelectedArea(areaId);
    } catch (error) {
      console.error('Failed to search area:', error);
    }
  };

  // Get characters at current location
  const charactersPresent = currentLocation
    ? [
        ...currentLocation.characters.permanent,
        ...currentLocation.characters.initial,
      ].map((charId) => caseData.characters.find((c) => c.id === charId))
    : [];

  return (
    <div className="flex flex-col lg:flex-row h-full">
      {/* Location Map */}
      <div className="lg:w-1/3 p-4 border-b lg:border-b-0 lg:border-r border-noir-800">
        <h2 className="font-serif text-lg text-gold-400 mb-4 flex items-center gap-2">
          <MapPin className="w-5 h-5" />
          Locations
        </h2>

        <div className="space-y-2">
          {caseData.locations.map((location) => {
            const locState = gameState.locations[location.id];
            const isDiscovered = locState?.discovered;
            const isVisited = locState?.visited;
            const isCurrent = gameState.currentLocation === location.id;

            return (
              <button
                key={location.id}
                onClick={() => isDiscovered && handleVisitLocation(location.id)}
                disabled={!isDiscovered}
                className={`w-full text-left p-3 rounded-lg transition-all ${
                  isCurrent
                    ? 'location-node current'
                    : isVisited
                    ? 'location-node visited'
                    : isDiscovered
                    ? 'location-node discovered'
                    : 'location-node locked'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className={isCurrent ? 'text-gold-400' : ''}>
                    {location.name}
                  </span>
                  {!isDiscovered && <Lock className="w-4 h-4 text-noir-600" />}
                  {isCurrent && <ChevronRight className="w-4 h-4 text-gold-500" />}
                </div>
                {isVisited && (
                  <span className="text-xs text-noir-500">
                    Visited {locState.visitCount}x
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Current Location Detail */}
      <div className="flex-1 p-4 overflow-auto">
        {currentLocation ? (
          <AnimatePresence mode="wait">
            <motion.div
              key={currentLocation.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              {/* Location Header */}
              <div className="mb-6">
                <h2 className="font-serif text-2xl text-gold-400 mb-2">
                  {currentLocation.name}
                </h2>
                <p className="text-noir-300 leading-relaxed">
                  {gameState.locations[currentLocation.id]?.visitCount === 1
                    ? currentLocation.descriptions.initial
                    : currentLocation.descriptions.detailed}
                </p>
                <p className="text-noir-400 mt-2 italic">
                  {currentLocation.descriptions.atmospheric}
                </p>
              </div>

              {/* Observations */}
              {gameState.locations[currentLocation.id]?.observationsNoted.length > 0 && (
                <div className="mb-6">
                  <h3 className="font-serif text-lg text-gold-400 mb-3 flex items-center gap-2">
                    <Eye className="w-4 h-4" />
                    Observations
                  </h3>
                  <ul className="space-y-2">
                    {gameState.locations[currentLocation.id].observationsNoted.map(
                      (obs, i) => (
                        <li
                          key={i}
                          className="text-noir-300 pl-4 border-l-2 border-gold-500/30"
                        >
                          {obs}
                        </li>
                      )
                    )}
                  </ul>
                </div>
              )}

              {/* Search Areas */}
              <div className="mb-6">
                <h3 className="font-serif text-lg text-gold-400 mb-3 flex items-center gap-2">
                  <Search className="w-4 h-4" />
                  Search Areas
                </h3>
                <div className="grid sm:grid-cols-2 gap-3">
                  {currentLocation.searchAreas.map((area) => {
                    const areaState =
                      gameState.locations[currentLocation.id]?.searchAreasState[area.id];
                    const isSearched = areaState?.searched;

                    return (
                      <button
                        key={area.id}
                        onClick={() => handleSearchArea(area.id)}
                        className={`panel p-4 text-left transition-all ${
                          selectedArea === area.id
                            ? 'border-gold-500'
                            : isSearched
                            ? 'opacity-60'
                            : 'hover:border-gold-500/50'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-medium text-noir-200">
                            {area.name}
                          </span>
                          {isSearched && (
                            <span className="badge-success">Searched</span>
                          )}
                        </div>
                        <p className="text-sm text-noir-400">{area.description}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Search Results */}
              {searchResult && selectedArea && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  className="mb-6 panel p-4"
                >
                  <h4 className="font-serif text-gold-400 mb-3 flex items-center gap-2">
                    <Package className="w-4 h-4" />
                    Items Found
                  </h4>
                  <div className="space-y-3">
                    {searchResult.items.map((item: any) => (
                      <div
                        key={item.id}
                        className={`p-3 rounded bg-noir-800 ${
                          item.locked ? 'opacity-50' : ''
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-medium">{item.name}</span>
                          {item.locked && (
                            <span className="text-xs text-noir-500">
                              Requires: {item.lockHint}
                            </span>
                          )}
                        </div>
                        {!item.locked && (
                          <p className="text-sm text-noir-400">{item.description}</p>
                        )}
                      </div>
                    ))}
                  </div>

                  {searchResult.evidenceFound.length > 0 && (
                    <div className="mt-4 p-3 bg-gold-900/20 border border-gold-500/30 rounded">
                      <p className="text-gold-400 font-medium mb-2">
                        Evidence Collected!
                      </p>
                      <ul className="text-sm text-noir-300">
                        {searchResult.evidenceFound.map((ev: any) => (
                          <li key={ev.id}>+ {ev.name}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </motion.div>
              )}

              {/* Characters Present */}
              {charactersPresent.length > 0 && (
                <div>
                  <h3 className="font-serif text-lg text-gold-400 mb-3 flex items-center gap-2">
                    <Users className="w-4 h-4" />
                    People Here
                  </h3>
                  <div className="grid sm:grid-cols-2 gap-3">
                    {charactersPresent.map(
                      (char) =>
                        char && (
                          <button
                            key={char.id}
                            onClick={() => startInterrogation(char.id)}
                            className="panel p-4 text-left hover:border-gold-500/50 transition-all"
                          >
                            <div className="flex items-center gap-3">
                              <div className="character-portrait bg-noir-700 flex items-center justify-center">
                                <Users className="w-6 h-6 text-noir-500" />
                              </div>
                              <div>
                                <div className="font-medium text-noir-200">
                                  {char.name}
                                </div>
                                <div className="text-sm text-noir-500">
                                  {char.occupation}
                                </div>
                              </div>
                            </div>
                          </button>
                        )
                    )}
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        ) : (
          <div className="h-full flex items-center justify-center text-noir-500">
            Select a location to investigate
          </div>
        )}
      </div>
    </div>
  );
}
