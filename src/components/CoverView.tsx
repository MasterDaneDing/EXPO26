import React from 'react';
import { BookOpen, Play } from 'lucide-react';
import { COVER_IMAGE_SRC, STORY_TITLE } from '../data/storyData';

interface CoverViewProps {
  onBegin: () => void;
}

export const CoverView: React.FC<CoverViewProps> = ({ onBegin }) => {
  return (
    <div className="min-h-screen w-full bg-[#fff9ee] flex flex-col items-center justify-center p-4 sm:p-8">
      <main className="w-full max-w-5xl rounded-[32px] border-[4px] border-[#2e231d] bg-white shadow-[0_10px_0_#2e231d] overflow-hidden flex flex-col">
        {/* Storybook Cover Title Banner */}
        <div className="bg-[#fbbf24] border-b-[4px] border-[#2e231d] px-6 py-6 sm:py-8 text-center">
          <div className="inline-flex items-center gap-2 font-ui text-xs sm:text-sm font-bold text-[#2e231d]/80 mb-2">
            <BookOpen className="w-4 h-4" />
            <span>Interactive Picture Storybook · Tung Chung Catholic School</span>
          </div>
          <h1
            className="text-3xl sm:text-5xl lg:text-[54px] font-bold text-[#2e231d] text-outline-white leading-[1.15] mx-auto max-w-4xl"
            style={{ textWrap: 'balance' }}
          >
            {STORY_TITLE}
          </h1>
        </div>

        {/* Cover Illustration: AsiaWorld-Expo */}
        <div className="relative w-full aspect-[16/9] bg-[#bae6fd] overflow-hidden border-b-[4px] border-[#2e231d]">
          <img
            src={COVER_IMAGE_SRC}
            alt="AsiaWorld-Expo in Tung Chung"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#2e231d]/65 via-[#2e231d]/20 to-transparent pointer-events-none" />
          <p className="absolute bottom-4 left-6 right-6 text-white text-outline-dark text-lg sm:text-2xl">
            Create yourself, explore Tung Chung, and take home your storybook!
          </p>
        </div>

        {/* Cover CTA */}
        <div className="bg-[#fff2d6] px-6 py-6 sm:py-7 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-center sm:text-left">
            <p className="text-xl sm:text-2xl font-bold text-[#2e231d] text-outline-white-sm">
              Ready to star in the story?
            </p>
            <p className="font-ui text-sm font-semibold text-[#2e231d]/80">
              Build a face, draw yourself, or snap a selfie to jump right in.
            </p>
          </div>
          <button
            type="button"
            onClick={onBegin}
            className="storybook-btn px-8 py-4 rounded-2xl bg-[#e84a3a] text-white text-outline-dark-sm text-2xl sm:text-3xl font-bold flex items-center gap-3 whitespace-nowrap shrink-0"
          >
            <Play className="w-7 h-7 fill-current" />
            <span>Make my story</span>
          </button>
        </div>
      </main>
    </div>
  );
};
