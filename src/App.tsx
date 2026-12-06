import { useState } from 'react';
import { CharacterStudio } from './components/CharacterStudio';
import { CoverView } from './components/CoverView';
import { StorybookView } from './components/StorybookView';
import {
  createInitialPlacements,
  DEFAULT_CHAR_SPOTS,
} from './data/storyData';
import { Character, PlacedCharacter } from './types';

type AppScreen = 'cover' | 'make-me' | 'story';

export default function App() {
  const [screen, setScreen] = useState<AppScreen>('cover');
  const [characters, setCharacters] = useState<Character[]>([]);
  const [placements, setPlacements] = useState<Record<number, PlacedCharacter[]>>(
    {}
  );
  const [currentPage, setCurrentPage] = useState<number>(1);

  const [studioModalMode, setStudioModalMode] = useState<
    null | { kind: 'add' } | { kind: 'edit'; character: Character }
  >(null);

  const handleBeginFromCover = () => {
    if (characters.length > 0) {
      setScreen('story');
      setCurrentPage(1);
    } else {
      setScreen('make-me');
    }
  };

  const handleOnboardingComplete = (character: Character) => {
    setCharacters([character]);
    setPlacements(createInitialPlacements(character.id));
    setCurrentPage(1);
    setScreen('story');
  };

  const handleUpdatePlacement = (
    pageNumber: number,
    charId: string,
    patch: Partial<PlacedCharacter>
  ) => {
    setPlacements((prev) => {
      const list = prev[pageNumber] || [];
      return {
        ...prev,
        [pageNumber]: list.map((p) =>
          p.charId === charId ? { ...p, ...patch } : p
        ),
      };
    });
  };

  const handleToggleCharacterOnPage = (pageNumber: number, charId: string) => {
    setPlacements((prev) => {
      const list = prev[pageNumber] || [];
      const exists = list.some((p) => p.charId === charId);
      if (exists) {
        if (list.length <= 1) return prev;
        return {
          ...prev,
          [pageNumber]: list.filter((p) => p.charId !== charId),
        };
      }
      const spot = DEFAULT_CHAR_SPOTS[pageNumber] || {
        x: 0.5,
        y: 0.72,
        scale: 1,
      };
      const offset = (list.length % 4) * 0.12 - 0.06;
      const nextZ =
        list.reduce((max, item) => Math.max(max, item.zIndex), 0) + 1;
      return {
        ...prev,
        [pageNumber]: [
          ...list,
          {
            charId,
            x: Math.max(0.15, Math.min(0.85, spot.x + offset)),
            y: spot.y,
            scale: spot.scale,
            flipX: false,
            zIndex: nextZ,
          },
        ],
      };
    });
  };

  const handleModalComplete = (character: Character) => {
    if (studioModalMode?.kind === 'edit') {
      setCharacters((prev) =>
        prev.map((c) => (c.id === character.id ? character : c))
      );
    } else {
      setCharacters((prev) => [...prev, character]);
      // Automatically place newly added character onto the current page
      setPlacements((prev) => {
        const list = prev[currentPage] || [];
        const spot = DEFAULT_CHAR_SPOTS[currentPage] || {
          x: 0.5,
          y: 0.72,
          scale: 1,
        };
        const offset = (list.length % 2 === 0 ? 1 : -1) * 0.16;
        const nextZ =
          list.reduce((max, item) => Math.max(max, item.zIndex), 0) + 1;
        return {
          ...prev,
          [currentPage]: [
            ...list,
            {
              charId: character.id,
              x: Math.max(0.15, Math.min(0.85, spot.x + offset)),
              y: spot.y,
              scale: spot.scale,
              flipX: false,
              zIndex: nextZ,
            },
          ],
        };
      });
    }
    setStudioModalMode(null);
  };

  if (screen === 'cover') {
    return <CoverView onBegin={handleBeginFromCover} />;
  }

  if (screen === 'make-me') {
    return (
      <CharacterStudio
        mode="onboarding"
        defaultName="Me"
        onCancel={() => setScreen('cover')}
        onComplete={handleOnboardingComplete}
      />
    );
  }

  return (
    <>
      <StorybookView
        characters={characters}
        placements={placements}
        currentPage={currentPage}
        onChangePage={setCurrentPage}
        onGoCover={() => setScreen('cover')}
        onUpdatePlacement={handleUpdatePlacement}
        onToggleCharacterOnPage={handleToggleCharacterOnPage}
        onOpenAddCharacter={() => setStudioModalMode({ kind: 'add' })}
        onOpenEditCharacter={(charId) => {
          const found = characters.find((c) => c.id === charId);
          if (found) {
            setStudioModalMode({ kind: 'edit', character: found });
          }
        }}
      />

      {studioModalMode && (
        <CharacterStudio
          mode="modal"
          initialCharacter={
            studioModalMode.kind === 'edit'
              ? studioModalMode.character
              : undefined
          }
          defaultName={
            studioModalMode.kind === 'add'
              ? `Friend ${characters.length + 1}`
              : 'Me'
          }
          onCancel={() => setStudioModalMode(null)}
          onComplete={handleModalComplete}
        />
      )}
    </>
  );
}
