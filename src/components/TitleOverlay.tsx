import {
  Backpack,
  Camera,
  Coins,
  Crosshair,
  ExternalLink,
  Hand,
  Play,
  Sliders,
  Star,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CUBE_SKINS, LEVELS } from '../game/levels';
import type { CameraErrorInfo, CameraStage, ControlHand } from '../game/robustGestureBrain';
import type { SkinRarity } from '../game/types';
import { CubeSkinPreview } from './CubeSkinPreview';

interface TitleOverlayProps {
  selectedLevelIndex: number;
  onSelectLevel: (idx: number) => void;
  selectedSkinId: string;
  unlockedSkinIds: string[];
  walletCoins: number;
  onSelectSkin: (id: string) => void;
  onOpenInventory: () => void;
  bestRecords: Record<string, number>;
  cameraStage: CameraStage;
  controlHand: ControlHand;
  continuousJumpHold: boolean;
  continuousDoubleJumpHold: boolean;
  continuousSkillHold: boolean;
  aiError: CameraErrorInfo | null;
  muted: boolean;
  resumeHoldBoxRef: React.RefObject<HTMLButtonElement | null>;
  resumeHoldBarRef: React.RefObject<HTMLDivElement | null>;
  onStartGame: () => void;
  onStartTraining: () => void;
  onToggleCamera: () => void;
  onSelectControlHand: (hand: ControlHand) => void;
  onToggleContinuousJump: (enabled: boolean) => void;
  onToggleContinuousDoubleJump: (enabled: boolean) => void;
  onToggleContinuousSkill: (enabled: boolean) => void;
  onOpenAILab: () => void;
  onToggleMute: () => void;
}

const RARITY_TAG: Record<SkinRarity, { bg: string; bar: string; text: string }> = {
  'Mặc định': { bg: 'bg-[#2ceaa3]', bar: '#2ceaa3', text: 'text-[#040914]' },
  'Phổ thông': { bg: 'bg-[#38bdf8]', bar: '#38bdf8', text: 'text-[#040914]' },
  'Hiếm': { bg: 'bg-[#00f0ff]', bar: '#00f0ff', text: 'text-[#040914]' },
  'Sử thi': { bg: 'bg-[#c084fc]', bar: '#c084fc', text: 'text-[#0a0418]' },
  'Huyền thoại': { bg: 'bg-[#ffe600]', bar: '#ffe600', text: 'text-[#050814]' },
};

const GESTURE_MATRIX = [
  { code: '00', name: 'Nắm tay / Khác', action: 'CHẠY', color: '#2ceaa3' },
  { code: '01', name: '1 ngón trỏ', action: 'NHẢY ×1', color: '#00f0ff' },
  { code: '02', name: '2 ngón chữ V', action: 'NHẢY ×2', color: '#ffe600' },
  { code: '03', name: 'Xòe bàn tay', action: 'LÉP XUỐNG', color: '#e85cff' },
  { code: '04', name: 'Ngón cái xuống', action: 'DỪNG 1S', color: '#ff2e63' },
  { code: '05', name: 'Ngón cái lên', action: 'CHƠI / Q', color: '#a3e635' },
] as const;

export function TitleOverlay({
  selectedLevelIndex,
  onSelectLevel,
  selectedSkinId,
  unlockedSkinIds,
  walletCoins,
  onSelectSkin,
  onOpenInventory,
  bestRecords,
  cameraStage,
  controlHand,
  continuousJumpHold,
  continuousDoubleJumpHold,
  continuousSkillHold,
  aiError,
  muted,
  resumeHoldBoxRef,
  resumeHoldBarRef,
  onStartGame,
  onStartTraining,
  onToggleCamera,
  onSelectControlHand,
  onToggleContinuousJump,
  onToggleContinuousDoubleJump,
  onToggleContinuousSkill,
  onOpenAILab,
  onToggleMute,
}: TitleOverlayProps) {
  const currentLevel = LEVELS[selectedLevelIndex] ?? LEVELS[0];
  const equippedSkin = CUBE_SKINS.find((s) => s.id === selectedSkinId) ?? CUBE_SKINS[0];
  const ownedSkins = CUBE_SKINS.filter((s) => unlockedSkinIds.includes(s.id));
  const rarityStyle = RARITY_TAG[equippedSkin.rarity] ?? RARITY_TAG['Mặc định'];
  const aiReady = cameraStage === 'ready';
  const aiBusy = cameraStage === 'requesting_camera' || cameraStage === 'loading_ai';
  const cameraBtnLabel =
    cameraStage === 'requesting_camera'
      ? 'ĐANG MỞ CAM...'
      : cameraStage === 'loading_ai'
        ? 'ĐANG TẢI AI...'
        : aiReady
          ? 'CAMERA: BẬT'
          : 'BẬT CAMERA AI';

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between p-4 sm:p-6 pointer-events-none">
      {/* Top Row: Anime Wordmark (Left) & Angular Arcade Ticker (Right) */}
      <div className="flex items-start justify-between gap-4">
        <div className="pointer-events-auto flex items-center gap-3 sm:gap-4 select-none">
          {/* Crystal Prism Emblem */}
          <div className="relative shrink-0">
            <img
              src={`${import.meta.env.BASE_URL}assets/aniverse-icon.png`}
              alt="Biểu tượng Aniverse Dash"
              width={255}
              height={255}
              draggable={false}
              className="h-[58px] w-[58px] sm:h-[76px] sm:w-[76px] block drop-shadow-[4px_4px_0_rgba(3,6,18,0.92)]"
            />
          </div>

          {/* Anime Wordmark + Subtitle */}
          <div className="relative flex flex-col justify-center">
            <div className="relative inline-flex items-baseline -skew-x-[10deg] pr-4">
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="animate-anime-glint-delayed pointer-events-none absolute -left-2 -top-1.5 h-3 w-3 sm:h-3.5 sm:w-3.5 text-[#ffe600] drop-shadow-[0_0_6px_rgba(255,230,0,0.95)]"
                fill="currentColor"
              >
                <path d="M12 0 L14.4 9.6 L24 12 L14.4 14.4 L12 24 L9.6 14.4 L0 12 L9.6 9.6 Z" />
              </svg>

              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="animate-anime-glint pointer-events-none absolute right-0 -top-2 h-4 w-4 sm:h-5 sm:w-5 text-[#e6fcff] drop-shadow-[0_0_8px_rgba(0,240,255,0.95)]"
                fill="currentColor"
              >
                <path d="M12 0 L14.2 9.8 L24 12 L14.2 14.2 L12 24 L9.8 14.2 L0 12 L9.8 9.8 Z" />
              </svg>

              <span
                aria-hidden="true"
                className="anime-title-ink pointer-events-none absolute inset-0 inline-flex items-baseline gap-2.5 sm:gap-3.5 font-display text-[30px] sm:text-[44px] font-extrabold leading-none tracking-[-0.01em] text-[#071128] whitespace-nowrap"
              >
                <span className="inline-block px-1.5 -mx-1.5">Aniverse</span>
                <span className="inline-block px-1.5 -mx-1.5">Dash</span>
              </span>

              <h1 className="relative inline-flex items-baseline gap-2.5 sm:gap-3.5 font-display text-[30px] sm:text-[44px] font-extrabold leading-none tracking-[-0.01em] whitespace-nowrap">
                <span className="inline-block px-1.5 -mx-1.5 bg-gradient-to-b from-[#ffffff] via-[#f2f9ff] to-[#bae6fd] bg-clip-text text-transparent">
                  Aniverse
                </span>
                <span className="inline-block px-1.5 -mx-1.5 bg-gradient-to-r from-[#22e8ff] via-[#7ee8fa] via-45% to-[#ffe600] bg-clip-text text-transparent">
                  Dash
                </span>
              </h1>
            </div>

            {/* Tapered Manga Speed-Slash Underline Accent */}
            <div aria-hidden="true" className="relative mt-1.5 mb-1.5 flex items-center gap-1.5 -skew-x-[20deg]">
              <span className="h-[3px] w-28 sm:w-44 bg-gradient-to-r from-[#00f0ff] via-[#7dd3fc] to-[#ffe600]" />
              <span className="h-[3px] w-6 sm:w-9 bg-[#ffe600]" />
              <span className="h-[2px] w-2.5 bg-[#00f0ff]" />
            </div>

            <p className="font-mono-num text-[10px] sm:text-[12px] font-bold tracking-[0.23em] sm:tracking-[0.28em] text-[#7dd3fc] whitespace-nowrap drop-shadow-[2px_2px_0_#040816]">
              TỐC ĐỘ ÁNH SÁNG <span className="text-[#ffe600]">//</span> AI CỬ CHỈ
            </p>
          </div>
        </div>

        {/* Top-Right Skewed Arcade Counter & Mechanical Mute Switch */}
        <div className="pointer-events-auto flex items-center gap-2.5">
          <button
            type="button"
            data-testid="title-wallet-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenInventory();
            }}
            title="Mở túi đồ & cửa hàng skin"
            className="arcade-press -skew-x-[12deg] flex h-10 items-center bg-[#080f22] border-2 border-[#ffe600] shadow-[4px_4px_0_#030612] hover:bg-[#141d38] cursor-pointer shrink-0"
          >
            <span className="h-full w-2 bg-[#ffe600]" aria-hidden="true" />
            <span className="skew-x-[12deg] flex items-center gap-2 px-3.5 font-mono-num text-sm font-extrabold text-[#ffe600] tabular-nums whitespace-nowrap">
              <Coins className="h-4 w-4 shrink-0" />
              <span>{walletCoins} XU</span>
            </span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            tabIndex={-1}
            title={muted ? 'Bật âm thanh (M)' : 'Tắt âm thanh (M)'}
            aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
            className="arcade-press -skew-x-[12deg] flex h-10 w-11 items-center justify-center bg-[#080f22] border-2 border-[#00f0ff]/75 shadow-[4px_4px_0_#030612] text-[#e2f2ff] hover:border-[#00f0ff] hover:bg-[#0f1f40] hover:text-[#00f0ff] cursor-pointer"
          >
            <span className="skew-x-[12deg]">
              {muted ? <VolumeX className="h-4.5 w-4.5" /> : <Volume2 className="h-4.5 w-4.5" />}
            </span>
          </button>
        </div>
      </div>

      {/* Main Content Region: Sharp Tactical Arcade Command Deck */}
      <div className="my-auto flex flex-col lg:flex-row lg:items-end justify-between gap-4 sm:gap-6 max-w-6xl w-full mx-auto">
        <div className="pointer-events-auto w-full max-w-[576px] flex flex-col gap-3.5">
          {/* STAGE SELECTOR — Angular Tactical Plate */}
          <div className="arcade-frame">
            <div className="arcade-cut arcade-surface border-2 border-[#00f0ff]/55 overflow-hidden">
              {/* Top Industrial Header Strip */}
              <div className="flex items-center justify-between border-b border-[#00f0ff]/30 bg-[#050a18]">
                <div className="flex items-center">
                  <div className="bg-[#00f0ff] px-3 py-1.5 font-mono-num text-[11px] font-black uppercase tracking-[0.16em] text-[#040814]">
                    STAGE // CHỌN MÀN
                  </div>
                  <div className="hidden sm:block h-full w-16 arcade-stripes-cyan self-stretch" aria-hidden="true" />
                </div>
                <div className="px-3.5 py-1 font-mono-num text-xs font-extrabold text-[#ffe600] tabular-nums">
                  {currentLevel.isEndless
                    ? `KỶ LỤC ${Math.round(bestRecords[currentLevel.id] ?? 0)}M`
                    : `TỐT NHẤT ${Math.round(bestRecords[currentLevel.id] ?? 0)}%`}
                </div>
              </div>

              <div className="p-3.5">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {LEVELS.map((lvl, idx) => {
                    const active = idx === selectedLevelIndex;
                    const rec = Math.round(bestRecords[lvl.id] ?? 0);
                    const stageCode = lvl.isEndless ? '∞' : `0${idx + 1}`;
                    return (
                      <button
                        key={lvl.id}
                        type="button"
                        onClick={() => onSelectLevel(idx)}
                        className={`arcade-press arcade-cut-xs relative text-left p-2.5 border-2 cursor-pointer overflow-hidden ${
                          active
                            ? 'bg-[#0e254d] border-[#00f0ff] text-white'
                            : 'bg-[#060c1d] border-white/15 text-[#9fb3d1] hover:border-[#00f0ff]/60 hover:text-white'
                        }`}
                      >
                        {/* Left solid energy indicator rail */}
                        <span
                          aria-hidden="true"
                          className={`absolute left-0 top-0 bottom-0 w-1 ${
                            active ? 'bg-[#00f0ff]' : 'bg-white/10'
                          }`}
                        />
                        <div className="pl-1.5">
                          <div className="flex items-center justify-between">
                            <span
                              className={`font-mono-num text-[10px] font-black tracking-widest ${
                                active ? 'text-[#00f0ff]' : 'text-[#5b7196]'
                              }`}
                            >
                              STG-{stageCode}
                            </span>
                            <span className="font-mono-num text-[11px] font-extrabold text-[#ffe600] tabular-nums">
                              {lvl.isEndless ? `${rec}m` : `${rec}%`}
                            </span>
                          </div>
                          <div className="mt-1 font-display text-[13.5px] font-extrabold leading-tight truncate">
                            {lvl.name}
                          </div>
                          <div
                            className={`mt-0.5 font-mono-num text-[10px] font-bold uppercase ${
                              active ? 'text-[#7dd3fc]' : 'text-[#647a9e]'
                            }`}
                          >
                            {lvl.difficulty}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Stage Description + Difficulty Star Pips */}
                <div className="mt-3 pt-2 border-t border-white/10 flex items-center justify-between gap-2 text-xs text-[#cbd5e1]">
                  <span className="truncate font-medium">
                    <span className="font-mono-num text-[#00f0ff] font-bold mr-1.5">&gt;</span>
                    {currentLevel.subtitle}
                  </span>
                  <span className="flex items-center gap-0.5 shrink-0 text-[#ffe600]">
                    {Array.from({ length: 3 }).map((_, i) => (
                      <Star
                        key={i}
                        className="h-3.5 w-3.5"
                        fill={i < currentLevel.difficultyStars ? '#ffe600' : 'none'}
                      />
                    ))}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* FIGHTER LOADOUT + ARCADE LAUNCH DECK */}
          <div className="arcade-frame">
            <div className="arcade-cut arcade-surface border-2 border-white/22 overflow-hidden">
              {/* Top Strip: Fighter Header + Armory Button */}
              <div className="p-3.5 pb-3 border-b border-white/10 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  {/* Blueprint Sprite Frame with Corner Targeting Brackets */}
                  <div className="relative flex h-[58px] w-[62px] shrink-0 items-center justify-center bg-[#040916] border-2 border-white/20 overflow-hidden">
                    <span
                      aria-hidden="true"
                      className="absolute left-0 top-0 bottom-0 w-1"
                      style={{ backgroundColor: rarityStyle.bar }}
                    />
                    <span aria-hidden="true" className="absolute right-1 top-1 h-2 w-2 border-r-2 border-t-2 border-[#00f0ff]/80" />
                    <span aria-hidden="true" className="absolute left-2 bottom-1 h-2 w-2 border-l-2 border-b-2 border-[#00f0ff]/80" />
                    <CubeSkinPreview skin={equippedSkin} size={36} pose="run" animated />
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className={`-skew-x-[12deg] inline-block px-2 py-0.5 font-mono-num text-[10px] font-black uppercase tracking-wider ${rarityStyle.bg} ${rarityStyle.text}`}
                      >
                        <span className="inline-block skew-x-[12deg]">{equippedSkin.rarity}</span>
                      </span>
                      <span className="font-mono-num text-[10px] font-bold uppercase tracking-widest text-[#647a9e]">
                        UNIT // READY
                      </span>
                    </div>
                    <div className="mt-0.5 font-display text-lg font-extrabold text-white leading-tight truncate uppercase tracking-tight">
                      {equippedSkin.name}
                    </div>
                    <div className="text-[11px] font-mono-num text-[#7dd3fc] truncate">
                      {equippedSkin.subtitle}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  data-testid="open-inventory-btn"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onOpenInventory();
                  }}
                  className="arcade-press arcade-cut-xs flex items-center gap-1.5 bg-[#1b1708] border-2 border-[#ffe600] hover:bg-[#2e260c] text-[#ffe600] font-mono-num text-xs font-black px-3.5 py-2.5 cursor-pointer whitespace-nowrap shrink-0 tabular-nums"
                >
                  <Backpack className="h-4 w-4 shrink-0" />
                  <span>TÚI ĐỒ ({ownedSkins.length}/{CUBE_SKINS.length})</span>
                </button>
              </div>

              <div className="p-3.5 pt-3">
                {/* Quick-equip fighter chips */}
                <div className="arcade-scroll flex items-center gap-1.5 mb-3.5 overflow-x-auto pb-0.5">
                  {ownedSkins.slice(0, 4).map((skin) => {
                    const active = skin.id === selectedSkinId;
                    return (
                      <button
                        key={skin.id}
                        type="button"
                        onClick={() => onSelectSkin(skin.id)}
                        aria-label={`Chọn nhân vật ${skin.name}`}
                        className={`arcade-press relative flex items-center gap-1.5 pl-2.5 pr-3 py-1.5 border text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 ${
                          active
                            ? 'bg-[#102952] border-[#00f0ff] text-white'
                            : 'bg-[#050b1a] border-white/15 text-[#94a3b8] hover:border-white/40 hover:text-white'
                        }`}
                      >
                        {active && <span aria-hidden="true" className="absolute left-0 top-0 bottom-0 w-1 bg-[#00f0ff]" />}
                        <CubeSkinPreview skin={skin} size={22} pose="idle" />
                        <span>{skin.name}</span>
                      </button>
                    );
                  })}
                  {ownedSkins.length > 4 && (
                    <button
                      type="button"
                      onClick={onOpenInventory}
                      className="px-2.5 py-1.5 border border-white/20 bg-[#050b1a] font-mono-num text-[11px] font-bold text-[#00f0ff] hover:border-[#00f0ff] cursor-pointer whitespace-nowrap shrink-0 tabular-nums"
                    >
                      +{ownedSkins.length - 4} KHÁC
                    </button>
                  )}
                </div>

                {/* Primary Launch Row: Kinetic Slanted Launch Blade + Tactical Switches */}
                <div className="grid grid-cols-1 sm:grid-cols-[1.42fr_1fr_auto] gap-2.5">
                  <button
                    ref={resumeHoldBoxRef}
                    type="button"
                    data-start="true"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onStartGame();
                    }}
                    title={aiReady ? 'Bắt đầu chơi (Enter / Space / Giữ ngón cái lên 1s)' : 'Bắt đầu chơi (Enter / Space)'}
                    className="arcade-press arcade-cta-sweep arcade-cut-sm relative flex items-center justify-center gap-2.5 bg-[#00f0ff] hover:bg-[#5ef6ff] text-[#040814] border-2 border-[#e0fbff] font-display font-black text-base tracking-[0.06em] py-3 px-5 shadow-[4px_4px_0_#ffe600] cursor-pointer whitespace-nowrap"
                  >
                    <div
                      ref={resumeHoldBarRef}
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 origin-left will-change-transform bg-[#a3e635]"
                      style={{ transform: 'scaleX(0)' }}
                    />
                    <span className="relative z-10 flex items-center justify-center gap-2">
                      <Play className="h-5 w-5 fill-current" />
                      CHƠI NGAY
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onToggleCamera();
                    }}
                    disabled={aiBusy}
                    className={`arcade-press arcade-cut-sm flex items-center justify-center gap-2 font-mono-num font-extrabold text-xs tracking-wider py-3 px-3.5 border-2 cursor-pointer whitespace-nowrap ${
                      aiReady
                        ? 'bg-[#082922] border-[#2ceaa3] text-[#2ceaa3] hover:bg-[#0e3d33]'
                        : 'bg-[#1a1507] border-[#ffe600] text-[#ffe600] hover:bg-[#2a210a]'
                    } disabled:opacity-60`}
                  >
                    <Camera className="h-4 w-4 shrink-0" />
                    <span>{cameraBtnLabel}</span>
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onOpenAILab();
                    }}
                    title="Phòng thử & kiểm tra cử chỉ AI"
                    aria-label="Kiểm tra AI"
                    className="arcade-press arcade-cut-sm flex items-center justify-center gap-1.5 bg-[#091229] border-2 border-white/25 hover:border-[#00f0ff] text-[#e2f2ff] hover:text-[#00f0ff] font-mono-num font-extrabold text-xs tracking-wider py-3 px-3.5 cursor-pointer whitespace-nowrap"
                  >
                    <Sliders className="h-4 w-4 shrink-0" />
                    <span className="sm:hidden lg:inline">THỬ AI</span>
                  </button>
                </div>

                {/* Practice Bay Strip with Diagonal Tactical Stripes */}
                <button
                  type="button"
                  data-testid="start-training-btn"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onStartTraining();
                  }}
                  className="arcade-press mt-2.5 w-full arcade-cut-xs relative flex items-center justify-between gap-2 bg-[#061e1a] arcade-stripes-emerald border-2 border-[#2ceaa3]/75 hover:border-[#2ceaa3] hover:bg-[#0a2d27] px-3.5 py-2 text-left cursor-pointer"
                >
                  <span className="flex items-center gap-2 font-display text-sm font-black text-[#2ceaa3] tracking-wider whitespace-nowrap">
                    <Crosshair className="h-4 w-4 shrink-0" />
                    PHÒNG LUYỆN TẬP
                  </span>
                  <span className="bg-[#040d0c]/90 border border-[#2ceaa3]/40 px-2 py-0.5 font-mono-num text-[10px] font-bold text-[#a7f3d0] truncate">
                    ∞ ĐẠN · BẤT TỬ · FULL {CUBE_SKINS.length} SKIN
                  </span>
                </button>

                {aiError && (
                  <div className="mt-2.5 text-xs bg-[#260918] border-l-4 border-[#ff2e63] px-3 py-2 text-[#ffd6e0] space-y-1">
                    <p className="font-bold text-[#ff8da8]">{aiError.message}</p>
                    <p className="text-[#f1c4d0]/90">{aiError.hint}</p>
                    {aiError.inIframe && (
                      <a
                        href={window.location.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 mt-1 font-bold text-[#00f0ff] hover:underline"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Mở game ở tab riêng để dùng webcam
                      </a>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right Tactical Gesture Schematic (Desktop only) */}
        <div className="hidden lg:block pointer-events-auto w-[334px] arcade-frame">
          <div className="arcade-cut arcade-surface border-2 border-[#00f0ff]/45 overflow-hidden">
            {/* Header Bar */}
            <div className="flex items-center justify-between border-b border-[#00f0ff]/30 bg-[#050a18] px-3 py-2 gap-2">
              <div className="flex items-center gap-2 text-[11px] font-mono-num font-black uppercase tracking-[0.12em] text-[#00f0ff] whitespace-nowrap">
                <Hand className="h-4 w-4 shrink-0" />
                {controlHand === 'Left' ? 'TAY TRÁI // 6 LỆNH' : 'TAY PHẢI // 6 LỆNH'}
              </div>
              <div className="inline-flex border border-white/25 bg-[#030712] shrink-0">
                <button
                  type="button"
                  onClick={() => onSelectControlHand('Right')}
                  className={`px-2 py-0.5 font-mono-num text-[10px] font-black uppercase transition-colors cursor-pointer whitespace-nowrap ${
                    controlHand === 'Right'
                      ? 'bg-[#00f0ff] text-[#040814]'
                      : 'text-[#8ea3c4] hover:text-white'
                  }`}
                >
                  Phải
                </button>
                <button
                  type="button"
                  onClick={() => onSelectControlHand('Left')}
                  title="Đảo ngược ảnh đầu vào cho AI để chơi bằng tay trái"
                  className={`px-2 py-0.5 font-mono-num text-[10px] font-black uppercase transition-colors cursor-pointer whitespace-nowrap ${
                    controlHand === 'Left'
                      ? 'bg-[#00f0ff] text-[#040814]'
                      : 'text-[#8ea3c4] hover:text-white'
                  }`}
                >
                  Trái
                </button>
              </div>
            </div>

            {/* 6 Numbered Schematic Rows */}
            <div className="p-3 space-y-1.5">
              {GESTURE_MATRIX.map((item) => (
                <div
                  key={item.code}
                  className="flex items-center justify-between bg-[#050b19] border border-white/10 pr-2 overflow-hidden"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-1 self-stretch shrink-0"
                      style={{ backgroundColor: item.color }}
                      aria-hidden="true"
                    />
                    <span className="font-mono-num text-[10px] font-black text-[#587096] py-1.5">
                      {item.code}
                    </span>
                    <span className="text-xs font-bold text-[#e2e8f0] truncate">
                      {item.name}
                    </span>
                  </div>
                  <span
                    className="-skew-x-[12deg] px-2 py-0.5 font-mono-num text-[10px] font-black tracking-wide shrink-0 border"
                    style={{
                      color: item.color,
                      borderColor: `${item.color}66`,
                      backgroundColor: `${item.color}16`,
                    }}
                  >
                    <span className="inline-block skew-x-[12deg]">{item.action}</span>
                  </span>
                </div>
              ))}

              {/* Mechanical Latch Toggles for Continuous-Hold Gestures */}
              <div className="pt-2.5 mt-2 border-t border-white/12">
                <div className="flex items-center justify-between text-[10px] font-mono-num font-black uppercase tracking-[0.14em] text-[#7c93b8] mb-2">
                  <span>GIỮ LIÊN TIẾP</span>
                  <span className="text-[#00f0ff]/80">AUTO-HOLD</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => onToggleContinuousJump(!continuousJumpHold)}
                    title="Bật/tắt giữ 1 ngón nhảy liên tiếp"
                    className={`arcade-press flex flex-col items-center py-1.5 px-1 border text-[10.5px] font-mono-num font-extrabold cursor-pointer whitespace-nowrap ${
                      continuousJumpHold
                        ? 'bg-[#092838] border-[#00f0ff] text-[#67e8f9]'
                        : 'bg-[#050a18] border-white/15 text-[#7c93b8] hover:text-white'
                    }`}
                  >
                    <span>1 NGÓN</span>
                    <span
                      className={`mt-1 h-[3px] w-7 ${
                        continuousJumpHold ? 'bg-[#00f0ff]' : 'bg-white/15'
                      }`}
                    />
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleContinuousDoubleJump(!continuousDoubleJumpHold)}
                    title="Bật/tắt giữ 2 ngón nhảy đôi liên tiếp"
                    className={`arcade-press flex flex-col items-center py-1.5 px-1 border text-[10.5px] font-mono-num font-extrabold cursor-pointer whitespace-nowrap ${
                      continuousDoubleJumpHold
                        ? 'bg-[#2c2306] border-[#ffe600] text-[#ffe600]'
                        : 'bg-[#050a18] border-white/15 text-[#7c93b8] hover:text-white'
                    }`}
                  >
                    <span>2 NGÓN</span>
                    <span
                      className={`mt-1 h-[3px] w-7 ${
                        continuousDoubleJumpHold ? 'bg-[#ffe600]' : 'bg-white/15'
                      }`}
                    />
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleContinuousSkill(!continuousSkillHold)}
                    title="Bật/tắt giữ ngón cái lên tung Đại chiêu [Q] liên tiếp"
                    className={`arcade-press flex flex-col items-center py-1.5 px-1 border text-[10.5px] font-mono-num font-extrabold cursor-pointer whitespace-nowrap ${
                      continuousSkillHold
                        ? 'bg-[#1a2b08] border-[#a3e635] text-[#bef264]'
                        : 'bg-[#050a18] border-white/15 text-[#7c93b8] hover:text-white'
                    }`}
                  >
                    <span>CHIÊU Q</span>
                    <span
                      className={`mt-1 h-[3px] w-7 ${
                        continuousSkillHold ? 'bg-[#a3e635]' : 'bg-white/15'
                      }`}
                    />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Arcade Cabinet Control Strip with Hard Keycaps */}
      <div className="mx-auto w-full max-w-6xl border-t border-white/15 pt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] font-mono-num text-[#cbd5e1] hud-stroke">
        <span className="inline-flex items-center gap-1.5">
          <kbd className="arcade-keycap">1 NGÓN / SPACE</kbd> Nhảy
        </span>
        <span className="inline-flex items-center gap-1.5">
          <kbd className="arcade-keycap">2 NGÓN / W</kbd> Nhảy đôi
        </span>
        <span className="inline-flex items-center gap-1.5">
          <kbd className="arcade-keycap">XÒE / ↓</kbd> Lép
        </span>
        <span className="inline-flex items-center gap-1.5">
          <kbd className="arcade-keycap">F</kbd> Tuyệt chiêu
        </span>
        <span className="inline-flex items-center gap-1.5">
          <kbd className="arcade-keycap">Q / CÁI LÊN</kbd> Đại chiêu 60m
        </span>
        <span className="inline-flex items-center gap-1.5">
          <kbd className="arcade-keycap">B</kbd> Bất tử 10s
        </span>
        <span className="inline-flex items-center gap-1.5">
          <kbd className="arcade-keycap">P</kbd> Dừng
        </span>
      </div>
    </div>
  );
}
