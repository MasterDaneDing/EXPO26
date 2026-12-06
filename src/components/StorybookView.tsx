import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Loader2,
  Music,
  Pencil,
  QrCode,
  UserPlus,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { STORY_PAGES, STORY_TITLE } from '../data/storyData';
import { Character, PlacedCharacter } from '../types';
import {
  saveStorybookPdfLocally,
  uploadStorybookPdfForQr,
} from '../utils/pdfStoryExporter';
import { InteractiveCharacter } from './InteractiveCharacter';

declare global {
  interface Window {
    QRCode?: {
      new (
        element: HTMLElement,
        options: {
          text: string;
          width?: number;
          height?: number;
          colorDark?: string;
          colorLight?: string;
          correctLevel?: number;
        }
      ): unknown;
      CorrectLevel?: {
        L: number;
        M: number;
        Q: number;
        H: number;
      };
    };
  }
}

interface StorybookViewProps {
  characters: Character[];
  placements: Record<number, PlacedCharacter[]>;
  currentPage: number;
  onChangePage: (pageNumber: number) => void;
  onGoCover: () => void;
  onUpdatePlacement: (
    pageNumber: number,
    charId: string,
    patch: Partial<PlacedCharacter>
  ) => void;
  onToggleCharacterOnPage: (pageNumber: number, charId: string) => void;
  onOpenAddCharacter: () => void;
  onOpenEditCharacter: (charId: string) => void;
}

async function ensureQrCodeLib(): Promise<NonNullable<Window['QRCode']>> {
  if (window.QRCode) return window.QRCode;
  await new Promise<void>((resolve, reject) => {
    const existing = document.querySelector(
      'script[src*="qrcode.min.js"]'
    ) as HTMLScriptElement | null;
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('QR lib failed')), {
        once: true,
      });
      return;
    }
    const script = document.createElement('script');
    script.src =
      'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js';
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('QR lib failed to load'));
    document.head.appendChild(script);
  });
  if (!window.QRCode) {
    throw new Error('QRCode library unavailable');
  }
  return window.QRCode;
}

function speakText(text: string) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const voices = window.speechSynthesis.getVoices();
    const en =
      voices.find((v) => v.lang.startsWith('en') && v.localService) ||
      voices.find((v) => v.lang.startsWith('en'));
    if (en) u.voice = en;
    u.lang = 'en-US';
    u.rate = 0.94;
    u.pitch = 1.06;
    window.speechSynthesis.speak(u);
  } catch {
    // ignore speech errors
  }
}

export const StorybookView: React.FC<StorybookViewProps> = ({
  characters,
  placements,
  currentPage,
  onChangePage,
  onGoCover,
  onUpdatePlacement,
  onToggleCharacterOnPage,
  onOpenAddCharacter,
  onOpenEditCharacter,
}) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const qrBoxRef = useRef<HTMLDivElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const exportSectionRef = useRef<HTMLElement | null>(null);

  const [selectedCharId, setSelectedCharId] = useState<string | null>(null);
  const [musicPlaying, setMusicPlaying] = useState(false);

  // Export & QR state
  const [savingPdf, setSavingPdf] = useState(false);
  const [uploadingQr, setUploadingQr] = useState(false);
  const [qrViewUrl, setQrViewUrl] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [namePromptAction, setNamePromptAction] = useState<null | 'qr' | 'download'>(null);
  const [authorNameInput, setAuthorNameInput] = useState<string>(() => {
    const first = characters[0]?.name?.trim() || '';
    return first && first.toLowerCase() !== 'me' ? first : '';
  });
  const [activeAuthorName, setActiveAuthorName] = useState<string>('');

  const pageSpec =
    STORY_PAGES.find((p) => p.pageNumber === currentPage) || STORY_PAGES[0];
  const pagePlaced = placements[pageSpec.pageNumber] || [];

  // Clear character selection when changing pages or if character leaves page
  useEffect(() => {
    setSelectedCharId(null);
  }, [currentPage]);

  useEffect(() => {
    if (
      selectedCharId &&
      !pagePlaced.some((p) => p.charId === selectedCharId)
    ) {
      setSelectedCharId(null);
    }
  }, [pagePlaced, selectedCharId]);

  // Stop music when leaving Page 5
  useEffect(() => {
    if (!pageSpec.isDancePage && audioRef.current) {
      audioRef.current.pause();
      setMusicPlaying(false);
    }
  }, [pageSpec.isDancePage]);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // Render QR code cleanly whenever qrViewUrl & modal are ready
  useEffect(() => {
    if (!qrModalOpen || !qrViewUrl) return;
    let cancelled = false;
    void ensureQrCodeLib()
      .then((QRCodeCtor) => {
        if (cancelled || !qrBoxRef.current) return;
        qrBoxRef.current.innerHTML = '';
        new QRCodeCtor(qrBoxRef.current, {
          text: qrViewUrl,
          width: 224,
          height: 224,
          colorDark: '#2e231d',
          colorLight: '#ffffff',
          correctLevel: QRCodeCtor.CorrectLevel?.M ?? 0,
        });
      })
      .catch(() => {
        if (!cancelled) {
          setExportError('Could not load QR code generator. Please try again.');
        }
      });
    return () => {
      cancelled = true;
    };
  }, [qrModalOpen, qrViewUrl]);

  const toggleDanceMusic = () => {
    if (!audioRef.current) {
      const audio = new Audio('/audio/Tung Chung.mp3');
      audio.loop = true;
      audioRef.current = audio;
    }
    if (musicPlaying) {
      audioRef.current.pause();
      setMusicPlaying(false);
    } else {
      void audioRef.current
        .play()
        .then(() => setMusicPlaying(true))
        .catch(() => setMusicPlaying(false));
    }
  };

  const executeQrUpload = async (authorName: string) => {
    setExportError(null);
    setQrViewUrl(null);
    setActiveAuthorName(authorName);
    setUploadingQr(true);
    setQrModalOpen(true);
    try {
      const viewUrl = await uploadStorybookPdfForQr({
        characters,
        placements,
        authorName,
      });
      setQrViewUrl(viewUrl);
    } catch (err) {
      console.error(err);
      setExportError(
        err instanceof Error
          ? err.message
          : 'Could not upload story for QR code. Please try again.'
      );
    } finally {
      setUploadingQr(false);
    }
  };

  const executeSavePdf = async (authorName: string) => {
    setExportError(null);
    setActiveAuthorName(authorName);
    setSavingPdf(true);
    try {
      await saveStorybookPdfLocally({ characters, placements, authorName });
    } catch (err) {
      console.error(err);
      setExportError('Could not generate PDF. Please try again.');
    } finally {
      setSavingPdf(false);
    }
  };

  const handleGetQrCode = () => {
    setExportError(null);
    setNamePromptAction('qr');
  };

  const handleSaveMyStory = () => {
    setExportError(null);
    setNamePromptAction('download');
  };

  const handleConfirmNamePrompt = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = authorNameInput.trim();
    if (!cleaned) return;
    const action = namePromptAction;
    setNamePromptAction(null);
    if (action === 'qr') {
      void executeQrUpload(cleaned);
    } else if (action === 'download') {
      void executeSavePdf(cleaned);
    }
  };

  const handleJumpToShare = () => {
    if (currentPage !== 5) {
      onChangePage(5);
      setTimeout(() => {
        exportSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 120);
    } else {
      exportSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const activeEditTargetId =
    (selectedCharId &&
      characters.some((c) => c.id === selectedCharId) &&
      selectedCharId) ||
    characters[0]?.id ||
    '';

  return (
    <div
      onPointerDown={() => setSelectedCharId(null)}
      className="min-h-screen w-full bg-[#fff9ee] flex flex-col"
    >
      {/* 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-[#fff9ee]/95 backdrop-blur-sm border-b-[3px] border-[#2e231d] px-4 sm:px-8 py-3">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Single-line Brand Title */}
          <button
            type="button"
            onClick={onGoCover}
            className="text-lg sm:text-xl font-bold text-[#2e231d] text-outline-white-sm whitespace-nowrap shrink-0 hover:text-[#e84a3a] transition-colors cursor-pointer truncate max-w-[200px] sm:max-w-xs"
          >
            {STORY_TITLE}
          </button>

          {/* Zone 2: Page Navigation Links */}
          <nav
            className="hidden md:flex items-center gap-5 font-ui text-sm font-bold text-[#2e231d]/75"
            aria-label="Story pages"
          >
            {STORY_PAGES.map((p) => {
              const active = p.pageNumber === currentPage;
              return (
                <button
                  key={p.pageNumber}
                  type="button"
                  onClick={() => onChangePage(p.pageNumber)}
                  className={`whitespace-nowrap shrink-0 pb-0.5 border-b-2 transition-colors cursor-pointer ${
                    active
                      ? 'text-[#e84a3a] border-[#e84a3a]'
                      : 'border-transparent hover:text-[#2e231d]'
                  }`}
                >
                  Page {p.pageNumber}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <button
            type="button"
            onClick={handleJumpToShare}
            className="storybook-btn min-h-[42px] px-4 py-1.5 rounded-xl bg-[#fbbf24] text-sm sm:text-base font-bold text-[#2e231d] whitespace-nowrap shrink-0"
          >
            Save &amp; Share
          </button>
        </div>
      </header>

      {/* Main Storybook Content */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-5 sm:py-7 space-y-5">
        {/* Clean Unboxed Page Metadata + Mobile Page Selector */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="font-ui text-xs sm:text-sm font-bold text-[#2e231d]/75 flex items-center gap-2">
            <span>Page {pageSpec.pageNumber} of 5</span>
            <span aria-hidden="true">·</span>
            <span>{pageSpec.title}</span>
          </div>

          <div className="flex md:hidden items-center gap-1.5">
            {STORY_PAGES.map((p) => (
              <button
                key={p.pageNumber}
                type="button"
                onClick={() => onChangePage(p.pageNumber)}
                className={`w-9 h-9 rounded-xl border-2 border-[#2e231d] font-bold text-sm cursor-pointer ${
                  p.pageNumber === currentPage
                    ? 'bg-[#fbbf24] text-[#2e231d]'
                    : 'bg-white text-[#2e231d]'
                }`}
              >
                {p.pageNumber}
              </button>
            ))}
          </div>
        </div>

        {/* Storybook Page Frame */}
        <section className="rounded-[28px] border-[4px] border-[#2e231d] bg-white shadow-[0_8px_0_#2e231d] overflow-hidden">
          {/* Interactive Stage */}
          <div
            ref={stageRef}
            onPointerDown={() => setSelectedCharId(null)}
            className={`relative w-full mx-auto bg-[#e0f2fe] overflow-hidden select-none border-b-[4px] border-[#2e231d] ${
              pageSpec.aspectRatio === '16/9'
                ? 'aspect-[16/9]'
                : 'aspect-[4/3] max-h-[680px]'
            }`}
          >
            <img
              src={pageSpec.imageSrc}
              alt={pageSpec.title}
              draggable={false}
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain bg-[#fff9ee] pointer-events-none"
            />

            {pagePlaced
              .slice()
              .sort((a, b) => a.zIndex - b.zIndex)
              .map((placed, idx) => {
                const char = characters.find((c) => c.id === placed.charId);
                if (!char) return null;
                return (
                  <InteractiveCharacter
                    key={placed.charId}
                    character={char}
                    placed={placed}
                    isSelected={selectedCharId === placed.charId}
                    danceMode={Boolean(pageSpec.isDancePage)}
                    canRemove={pagePlaced.length > 1}
                    animIndex={idx}
                    stageRef={stageRef}
                    onSelect={() => setSelectedCharId(placed.charId)}
                    onChange={(patch) =>
                      onUpdatePlacement(pageSpec.pageNumber, placed.charId, patch)
                    }
                    onEdit={() => onOpenEditCharacter(placed.charId)}
                    onRemove={() =>
                      onToggleCharacterOnPage(pageSpec.pageNumber, placed.charId)
                    }
                  />
                );
              })}

            {pageSpec.isDancePage && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  toggleDanceMusic();
                }}
                className="storybook-btn min-h-[42px] absolute top-3 right-3 z-20 px-4 rounded-xl bg-[#fbbf24] text-sm sm:text-base font-bold text-[#2e231d] flex items-center gap-2 whitespace-nowrap"
              >
                {musicPlaying ? (
                  <>
                    <VolumeX className="w-4 h-4" />
                    <span>Pause Music</span>
                  </>
                ) : (
                  <>
                    <Music className="w-4 h-4" />
                    <span>Play Dance Music</span>
                  </>
                )}
              </button>
            )}
          </div>

          {/* Story Caption & Read Aloud */}
          <div className="bg-[#fff2d6] px-5 sm:px-7 py-5 flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-xl sm:text-2xl lg:text-[26px] font-bold text-[#2e231d] text-outline-white-sm leading-snug text-center sm:text-left">
              {pageSpec.text}
            </p>
            <button
              type="button"
              onClick={() => speakText(pageSpec.text)}
              aria-label="Read story text aloud"
              title="Read aloud"
              className="storybook-btn w-12 h-12 rounded-2xl bg-white flex items-center justify-center text-[#2e231d] shrink-0"
            >
              <Volume2 className="w-6 h-6" />
            </button>
          </div>
        </section>

        {/* Every-Page Character Toolbar: "Add one more character" & "Edit my character" */}
        <section className="rounded-3xl border-[3px] border-[#2e231d] bg-white p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
            <button
              type="button"
              onClick={onOpenAddCharacter}
              className="storybook-btn px-4 py-2 rounded-2xl bg-[#bbf7d0] text-base font-bold text-[#2e231d] text-outline-white-sm flex items-center gap-2 whitespace-nowrap"
            >
              <UserPlus className="w-5 h-5" />
              <span>Add one more character</span>
            </button>

            {activeEditTargetId && (
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={() => onOpenEditCharacter(activeEditTargetId)}
                className="storybook-btn px-4 py-2 rounded-2xl bg-[#bae6fd] text-base font-bold text-[#2e231d] text-outline-white-sm flex items-center gap-2 whitespace-nowrap"
              >
                <Pencil className="w-5 h-5" />
                <span>Edit my character</span>
              </button>
            )}
          </div>

          {/* Quick toggle cast members on this page when >1 character exists */}
          {characters.length > 1 && (
            <div className="flex flex-wrap items-center gap-2 font-ui">
              <span className="text-xs font-bold text-[#2e231d]/70">
                On this page:
              </span>
              {characters.map((c) => {
                const onPage = pagePlaced.some((p) => p.charId === c.id);
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() =>
                      onToggleCharacterOnPage(pageSpec.pageNumber, c.id)
                    }
                    className={`px-3 py-1.5 rounded-xl border-2 border-[#2e231d] text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                      onPage
                        ? 'bg-[#fbbf24] text-[#2e231d]'
                        : 'bg-[#fff9ee] text-[#2e231d]/70 hover:bg-[#fff2d6]'
                    }`}
                  >
                    {c.name} {onPage ? '✓' : '+'}
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Page Prev / Next Controls */}
        <div className="flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() =>
              currentPage > 1 ? onChangePage(currentPage - 1) : onGoCover()
            }
            className="storybook-btn px-5 rounded-2xl bg-white text-base sm:text-lg font-bold text-[#2e231d] flex items-center gap-2 whitespace-nowrap"
          >
            <ChevronLeft className="w-5 h-5 stroke-[2.5]" />
            <span>{currentPage === 1 ? 'Cover' : `Page ${currentPage - 1}`}</span>
          </button>

          {currentPage < 5 ? (
            <button
              type="button"
              onClick={() => onChangePage(currentPage + 1)}
              className="storybook-btn px-6 rounded-2xl bg-[#e84a3a] text-white text-outline-dark-sm text-base sm:text-lg font-bold flex items-center gap-2 whitespace-nowrap"
            >
              <span>Next: Page {currentPage + 1}</span>
              <ChevronRight className="w-5 h-5 stroke-[2.5]" />
            </button>
          ) : (
            <span className="font-ui text-sm font-bold text-[#2e231d]/75">
              Drag characters to arrange, then save or share below!
            </span>
          )}
        </div>

        {/* Finale Export & QR Code Panel on Page 5 */}
        {pageSpec.isDancePage && (
          <section
            ref={exportSectionRef}
            className="rounded-[28px] border-[4px] border-[#2e231d] bg-[#fff2d6] p-5 sm:p-7 shadow-[0_6px_0_#2e231d] space-y-4"
          >
            <div className="text-center space-y-1">
              <h2 className="text-2xl sm:text-3xl font-bold text-[#2e231d] text-outline-white-sm">
                Save &amp; Share Your Storybook!
              </h2>
              <p className="font-ui text-sm font-semibold text-[#2e231d]/75">
                Includes all 5 pages plus the Tung Chung Catholic School back page.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-3xl mx-auto">
              <button
                type="button"
                disabled={uploadingQr || savingPdf}
                onClick={handleGetQrCode}
                className="storybook-btn px-6 py-4 rounded-2xl bg-[#fbbf24] text-[#2e231d] text-outline-white-sm text-lg sm:text-xl font-bold flex items-center justify-center gap-2.5"
              >
                {uploadingQr ? (
                  <>
                    <Loader2 className="w-6 h-6 animate-spin" />
                    <span>Creating QR Code...</span>
                  </>
                ) : (
                  <>
                    <QrCode className="w-6 h-6" />
                    <span>Get a QR code for this story!</span>
                  </>
                )}
              </button>

              <button
                type="button"
                disabled={savingPdf || uploadingQr}
                onClick={handleSaveMyStory}
                className="storybook-btn px-6 py-4 rounded-2xl bg-[#e84a3a] text-white text-outline-dark-sm text-lg sm:text-xl font-bold flex items-center justify-center gap-2.5"
              >
                {savingPdf ? (
                  <>
                    <Loader2 className="w-6 h-6 animate-spin" />
                    <span>Preparing PDF...</span>
                  </>
                ) : (
                  <>
                    <Download className="w-6 h-6" />
                    <span>Save my Story!</span>
                  </>
                )}
              </button>
            </div>

            {exportError && !qrModalOpen && (
              <p className="font-ui text-sm font-bold text-[#dc2626] bg-[#fee2e2] border-2 border-[#2e231d] rounded-xl px-4 py-2.5 text-center max-w-xl mx-auto">
                {exportError}
              </p>
            )}
          </section>
        )}
      </main>

      {/* Name Prompt Modal before Saving / Generating QR Code */}
      {namePromptAction && (
        <div
          className="fixed inset-0 z-50 bg-[#2e231d]/65 backdrop-blur-sm flex items-center justify-center p-4"
          onPointerDown={() => setNamePromptAction(null)}
        >
          <form
            onSubmit={handleConfirmNamePrompt}
            onPointerDown={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-[28px] border-[4px] border-[#2e231d] bg-[#fff9ee] shadow-[0_8px_0_#2e231d] p-6 space-y-4 relative"
          >
            <button
              type="button"
              onClick={() => setNamePromptAction(null)}
              aria-label="Close name prompt"
              className="absolute top-3 right-3 w-10 h-10 rounded-xl border-2 border-[#2e231d] bg-white hover:bg-[#fee2e2] flex items-center justify-center text-[#2e231d] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="space-y-1 pr-8">
              <h3 className="text-2xl font-bold text-[#2e231d] text-outline-white-sm">
                What is your name?
              </h3>
              <p className="font-ui text-sm font-semibold text-[#2e231d]/75">
                We will name your storybook{' '}
                <span className="text-[#2e231d] font-bold">
                  {authorNameInput.trim()
                    ? `${authorNameInput.trim()}'s Story.pdf`
                    : "Billy's Story.pdf"}
                </span>
              </p>
            </div>

            <input
              type="text"
              autoFocus
              required
              maxLength={32}
              value={authorNameInput}
              onChange={(e) => setAuthorNameInput(e.target.value)}
              placeholder="e.g. Billy"
              className="w-full min-h-[50px] px-4 rounded-2xl border-[3px] border-[#2e231d] bg-white text-xl font-bold text-[#2e231d] focus:outline-none focus:ring-4 focus:ring-[#fbbf24]"
            />

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setNamePromptAction(null)}
                className="storybook-btn px-4 rounded-2xl bg-white text-base font-bold text-[#2e231d]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!authorNameInput.trim()}
                className={`storybook-btn px-6 rounded-2xl text-lg font-bold flex items-center gap-2 ${
                  namePromptAction === 'qr'
                    ? 'bg-[#fbbf24] text-[#2e231d] text-outline-white-sm'
                    : 'bg-[#e84a3a] text-white text-outline-dark-sm'
                }`}
              >
                {namePromptAction === 'qr' ? (
                  <>
                    <QrCode className="w-5 h-5" />
                    <span>Get QR Code</span>
                  </>
                ) : (
                  <>
                    <Download className="w-5 h-5" />
                    <span>Save PDF</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* QR Code Modal (displays ONLY spinner while uploading, then personalized QR code caption) */}
      {qrModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#2e231d]/65 backdrop-blur-sm flex items-center justify-center p-4"
          onPointerDown={() => {
            if (!uploadingQr) setQrModalOpen(false);
          }}
        >
          <div
            className="w-full max-w-sm rounded-[28px] border-[4px] border-[#2e231d] bg-white shadow-[0_8px_0_#2e231d] p-6 flex flex-col items-center text-center relative space-y-4"
            onPointerDown={(e) => e.stopPropagation()}
          >
            {!uploadingQr && (
              <button
                type="button"
                onClick={() => setQrModalOpen(false)}
                aria-label="Close QR code"
                className="absolute top-3 right-3 w-10 h-10 rounded-xl border-2 border-[#2e231d] bg-[#fff9ee] hover:bg-[#fee2e2] flex items-center justify-center text-[#2e231d] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            )}

            {uploadingQr ? (
              <div className="py-10 flex flex-col items-center gap-3">
                <Loader2 className="w-12 h-12 text-[#e84a3a] animate-spin" />
                <p className="text-xl font-bold text-[#2e231d]">
                  Building &amp; uploading your story...
                </p>
              </div>
            ) : exportError ? (
              <div className="py-6 space-y-3">
                <p className="font-ui text-sm font-bold text-[#dc2626]">
                  {exportError}
                </p>
                <button
                  type="button"
                  onClick={() => void executeQrUpload(activeAuthorName)}
                  className="storybook-btn px-5 rounded-2xl bg-[#fbbf24] text-base font-bold text-[#2e231d]"
                >
                  Try Again
                </button>
              </div>
            ) : (
              <>
                <p className="text-xl sm:text-2xl font-bold text-[#2e231d] text-outline-white-sm pr-6">
                  {activeAuthorName
                    ? `${activeAuthorName}, you can see your story here:`
                    : 'You can see your story here:'}
                </p>
                <div
                  ref={qrBoxRef}
                  className="p-4 rounded-2xl border-[3px] border-[#2e231d] bg-white flex items-center justify-center min-w-[256px] min-h-[256px]"
                />
                <p className="font-ui text-xs font-bold text-[#2e231d]/75">
                  Scan to open &amp; save your story
                </p>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
