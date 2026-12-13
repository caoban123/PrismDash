import { useState } from 'react';
import {
  Backpack,
  Camera,
  ChevronRight,
  Coins,
  Crosshair,
  ExternalLink,
  Hand,
  Play,
  Sliders,
  Star,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { LEVELS, VISIBLE_CUBE_SKINS } from '../game/levels';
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

const RARITY_COLOR: Record<SkinRarity, string> = {
  'Mặc định': '#2ceaa3',
  'Phổ thông': '#38bdf8',
  'Hiếm': '#00f0ff',
  'Sử thi': '#c084fc',
  'Huyền thoại': '#ffe600',
};

const GESTURE_LIST = [
  { code: '00', name: 'Nắm tay / Khác', action: 'CHẠY', color: '#2ceaa3' },
  { code: '01', name: '1 ngón trỏ', action: 'NHẢY ×1', color: '#00f0ff' },
  { code: '02', name: '2 ngón chữ V', action: 'NHẢY ×2', color: '#ffe600' },
  { code: '03', name: 'Xòe bàn tay', action: 'LÉP XUỐNG', color: '#e85cff' },
  { code: '04', name: 'Ngón cái xuống', action: 'DỪNG 1S', color: '#ff2e63' },
  { code: '05', name: 'Ngón cái lên', action: 'CHƠI / B → Q → F', color: '#a3e635' },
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
  const [gestureDrawerOpen, setGestureDrawerOpen] = useState(false);

  const equippedSkin = VISIBLE_CUBE_SKINS.find((s) => s.id === selectedSkinId) ?? VISIBLE_CUBE_SKINS[0];
  const ownedSkins = VISIBLE_CUBE_SKINS.filter((s) => unlockedSkinIds.includes(s.id));
  const rarityHex = RARITY_COLOR[equippedSkin.rarity] ?? '#2ceaa3';
  const aiReady = cameraStage === 'ready';
  const aiBusy = cameraStage === 'requesting_camera' || cameraStage === 'loading_ai';
  const cameraBtnLabel =
    cameraStage === 'requesting_camera'
      ? 'MỞ CAM...'
      : cameraStage === 'loading_ai'
        ? 'TẢI AI...'
        : aiReady
          ? 'CAM AI: BẬT'
          : 'CAMERA AI';

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between overflow-hidden">
      {/* Subtle Directional Scrims — Keeps 65%+ of the Live Game Canvas Wide Open */}
      <div aria-hidden="true" className="title-left-scrim pointer-events-none absolute inset-y-0 left-0 w-[86%] sm:w-[54%] max-w-[640px]" />
      <div aria-hidden="true" className="title-bottom-scrim pointer-events-none absolute inset-x-0 bottom-0 h-28" />

      {/* TOP BAR: Clean Anime Lockup (Left) + Minimal Flat Utility Rail (Right) */}
      <header className="relative z-10 flex items-start justify-between gap-4 px-5 pt-4 sm:px-8 sm:pt-6">
        <div className="pointer-events-auto flex items-center gap-3 sm:gap-3.5 select-none">
          <img
            src={`${import.meta.env.BASE_URL}assets/aniverse-icon.png`}
            alt="Biểu tượng Aniverse Dash"
            width={255}
            height={255}
            draggable={false}
            className="h-[52px] w-[52px] sm:h-[66px] sm:w-[66px] shrink-0 block drop-shadow-[3px_3px_0_rgba(3,6,18,0.92)]"
          />

          <div className="relative flex flex-col justify-center">
            <div className="relative inline-flex items-baseline -skew-x-[10deg] pr-3">
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="animate-anime-glint-delayed pointer-events-none absolute -left-2 -top-1.5 h-3 w-3 text-[#ffe600] drop-shadow-[0_0_6px_rgba(255,230,0,0.95)]"
                fill="currentColor"
              >
                <path d="M12 0 L14.4 9.6 L24 12 L14.4 14.4 L12 24 L9.6 14.4 L0 12 L9.6 9.6 Z" />
              </svg>
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="animate-anime-glint pointer-events-none absolute right-0 -top-2 h-4 w-4 text-[#e6fcff] drop-shadow-[0_0_8px_rgba(0,240,255,0.95)]"
                fill="currentColor"
              >
                <path d="M12 0 L14.2 9.8 L24 12 L14.2 14.2 L12 24 L9.8 14.2 L0 12 L9.8 9.8 Z" />
              </svg>

              <span
                aria-hidden="true"
                className="anime-title-ink pointer-events-none absolute inset-0 inline-flex items-baseline gap-2 sm:gap-3 font-display text-[28px] sm:text-[40px] font-extrabold leading-none tracking-[-0.01em] text-[#071128] whitespace-nowrap"
              >
                <span className="inline-block px-1.5 -mx-1.5">Aniverse</span>
                <span className="inline-block px-1.5 -mx-1.5">Dash</span>
              </span>

              <h1 className="relative inline-flex items-baseline gap-2 sm:gap-3 font-display text-[28px] sm:text-[40px] font-extrabold leading-none tracking-[-0.01em] whitespace-nowrap">
                <span className="inline-block px-1.5 -mx-1.5 bg-gradient-to-b from-[#ffffff] via-[#f2f9ff] to-[#bae6fd] bg-clip-text text-transparent">
                  Aniverse
                </span>
                <span className="inline-block px-1.5 -mx-1.5 bg-gradient-to-r from-[#22e8ff] via-[#7ee8fa] via-45% to-[#ffe600] bg-clip-text text-transparent">
                  Dash
                </span>
              </h1>
            </div>

            <div aria-hidden="true" className="mt-1 mb-1 flex items-center gap-1.5 -skew-x-[20deg]">
              <span className="h-[2.5px] w-24 sm:w-36 bg-gradient-to-r from-[#00f0ff] via-[#7dd3fc] to-[#ffe600]" />
              <span className="h-[2.5px] w-5 sm:w-7 bg-[#ffe600]" />
            </div>

            <p className="font-mono-num text-[9.5px] sm:text-[11px] font-bold tracking-[0.24em] text-[#7dd3fc] whitespace-nowrap drop-shadow-[2px_2px_0_#040816]">
              TỐC ĐỘ ÁNH SÁNG <span className="text-[#ffe600]">//</span> AI CỬ CHỈ
            </p>
          </div>
        </div>

        {/* Minimal Compact Top-Right Bar: Wallet + Armory + Audio */}
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            data-testid="title-wallet-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenInventory();
            }}
            title="Mở túi đồ & cửa hàng skin"
            className="arcade-press arcade-cut-xs flex h-9 items-center gap-2 bg-[#070d1f]/90 border border-[#ffe600]/65 hover:border-[#ffe600] px-3 font-mono-num text-xs font-black text-[#ffe600] tabular-nums cursor-pointer whitespace-nowrap"
          >
            <Coins className="h-3.5 w-3.5 shrink-0" />
            <span>{walletCoins} XU</span>
          </button>

          <button
            type="button"
            data-testid="open-inventory-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenInventory();
            }}
            className="arcade-press arcade-cut-xs hidden sm:flex h-9 items-center gap-1.5 bg-[#070d1f]/90 border border-white/20 hover:border-[#00f0ff] hover:text-[#00f0ff] px-3 font-mono-num text-xs font-extrabold text-[#e2e8f0] tabular-nums cursor-pointer whitespace-nowrap"
          >
            <Backpack className="h-3.5 w-3.5 shrink-0" />
            <span>TÚI ĐỒ {ownedSkins.length}/{VISIBLE_CUBE_SKINS.length}</span>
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
            className="arcade-press flex h-9 w-9 items-center justify-center bg-[#070d1f]/90 border border-white/20 hover:border-[#00f0ff] text-[#cbd5e1] hover:text-[#00f0ff] cursor-pointer"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {/* MIDDLE STAGE: Ultra-Clean Borderless Floating Left Menu Rail (Valorant / Neon White style) */}
      <div className="relative z-10 my-auto flex items-center justify-between gap-6 px-5 sm:px-8 w-full">
        <nav
          aria-label="Menu chính"
          className="pointer-events-auto w-full max-w-[368px] flex flex-col gap-4"
        >
          {/* Compact Borderless Stage List */}
          <div>
            <div className="mb-1.5 flex items-center justify-between px-1">
              <span className="font-mono-num text-[10px] font-black uppercase tracking-[0.22em] text-[#7dd3fc]">
                CHỌN MÀN CHƠI
              </span>
              <span className="font-mono-num text-[10px] font-bold tracking-[0.14em] text-[#647a9e]">
                01 — 04
              </span>
            </div>

            <div className="flex flex-col divide-y divide-white/[0.07]">
              {LEVELS.map((lvl, idx) => {
                const active = idx === selectedLevelIndex;
                const rec = Math.round(bestRecords[lvl.id] ?? 0);
                const code = lvl.isEndless ? '∞' : `0${idx + 1}`;
                return (
                  <button
                    key={lvl.id}
                    type="button"
                    onClick={() => onSelectLevel(idx)}
                    className={`group relative w-full text-left transition-all duration-150 cursor-pointer ${
                      active
                        ? 'bg-[#0a1a38]/92 border-l-4 border-l-[#00f0ff] px-3.5 py-2.5 my-0.5 shadow-[4px_4px_0_rgba(3,6,18,0.85)]'
                        : 'border-l-2 border-l-transparent hover:border-l-[#00f0ff]/60 hover:bg-[#081228]/55 px-3 py-2'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-baseline gap-2.5 min-w-0">
                        <span
                          className={`font-mono-num text-xs font-black tracking-widest shrink-0 ${
                            active ? 'text-[#00f0ff]' : 'text-[#52698e] group-hover:text-[#7dd3fc]'
                          }`}
                        >
                          {code}
                        </span>
                        <span
                          className={`font-display font-extrabold uppercase tracking-tight truncate transition-colors ${
                            active
                              ? 'text-lg text-white'
                              : 'text-[15px] text-[#9fb3d1] group-hover:text-white'
                          }`}
                        >
                          {lvl.name}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 font-mono-num text-[11px] tabular-nums">
                        <span className={active ? 'text-[#7dd3fc] font-bold' : 'text-[#5b7196]'}>
                          {lvl.difficulty}
                        </span>
                        <span className={`font-black ${active ? 'text-[#ffe600]' : 'text-[#94a3b8]'}`}>
                          {lvl.isEndless ? `${rec}m` : `${rec}%`}
                        </span>
                        {active && <ChevronRight className="h-3.5 w-3.5 text-[#00f0ff]" />}
                      </div>
                    </div>

                    {active && (
                      <div className="mt-1 pl-6 flex items-center justify-between gap-2 text-[11px] text-[#b9cde8]">
                        <span className="truncate">{lvl.subtitle}</span>
                        <span className="flex items-center gap-0.5 shrink-0 text-[#ffe600]">
                          {Array.from({ length: 3 }).map((_, i) => (
                            <Star
                              key={i}
                              className="h-3 w-3"
                              fill={i < lvl.difficultyStars ? '#ffe600' : 'none'}
                            />
                          ))}
                        </span>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Focused Primary Launch Blade + Compact 2-Column Secondary Row */}
          <div className="flex flex-col gap-2">
            <button
              ref={resumeHoldBoxRef}
              type="button"
              data-start="true"
              onClick={(e) => {
                e.currentTarget.blur();
                onStartGame();
              }}
              title={aiReady ? 'Bắt đầu chơi (Enter / Space / Giữ ngón cái lên 1s)' : 'Bắt đầu chơi (Enter / Space)'}
              className="arcade-press arcade-cta-sweep arcade-cut-sm relative w-full flex items-center justify-between bg-[#00f0ff] hover:bg-[#5ef6ff] text-[#040814] font-display font-black text-lg tracking-[0.06em] py-3 px-5 shadow-[4px_4px_0_#ffe600] cursor-pointer"
            >
              <div
                ref={resumeHoldBarRef}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 origin-left will-change-transform bg-[#a3e635]"
                style={{ transform: 'scaleX(0)' }}
              />
              <span className="relative z-10 flex items-center gap-2.5">
                <Play className="h-5 w-5 fill-current" />
                CHƠI NGAY
              </span>
              <span className="relative z-10 font-mono-num text-[10.5px] font-black tracking-widest opacity-80">
                ENTER
              </span>
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleCamera();
                }}
                disabled={aiBusy}
                className={`arcade-press arcade-cut-xs flex items-center justify-center gap-2 py-2.5 px-3 border font-mono-num text-xs font-extrabold tracking-wider cursor-pointer whitespace-nowrap ${
                  aiReady
                    ? 'bg-[#07261f]/95 border-[#2ceaa3] text-[#2ceaa3] hover:bg-[#0c3b30]'
                    : 'bg-[#081024]/90 border-[#ffe600]/75 text-[#ffe600] hover:border-[#ffe600] hover:bg-[#17150a]'
                } disabled:opacity-60`}
              >
                <Camera className="h-3.5 w-3.5 shrink-0" />
                <span>{cameraBtnLabel}</span>
              </button>

              <button
                type="button"
                data-testid="start-training-btn"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onStartTraining();
                }}
                title={`Phòng luyện tập — Vô hạn đạn, bất tử, thử full ${VISIBLE_CUBE_SKINS.length} skin`}
                className="arcade-press arcade-cut-xs flex items-center justify-center gap-2 py-2.5 px-3 bg-[#071c1b]/90 border border-[#2ceaa3]/60 hover:border-[#2ceaa3] hover:bg-[#0b2e2a] text-[#6ee7b7] font-mono-num text-xs font-extrabold tracking-wider cursor-pointer whitespace-nowrap"
              >
                <Crosshair className="h-3.5 w-3.5 shrink-0" />
                <span>LUYỆN TẬP</span>
              </button>
            </div>

            {/* Quiet Inline Action Links */}
            <div className="flex items-center gap-4 pt-0.5 px-0.5 font-mono-num text-[11px] font-bold">
              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onOpenAILab();
                }}
                className="inline-flex items-center gap-1.5 text-[#9fb3d1] hover:text-[#00f0ff] transition-colors cursor-pointer"
              >
                <Sliders className="h-3.5 w-3.5" />
                <span>Phòng thử AI</span>
              </button>

              <span className="text-white/15" aria-hidden="true">/</span>

              <button
                type="button"
                onClick={() => setGestureDrawerOpen((v) => !v)}
                className={`inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  gestureDrawerOpen ? 'text-[#00f0ff]' : 'text-[#9fb3d1] hover:text-[#00f0ff]'
                }`}
              >
                <Hand className="h-3.5 w-3.5" />
                <span>6 Cử chỉ &amp; Auto-Hold</span>
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onOpenInventory();
                }}
                className="sm:hidden ml-auto inline-flex items-center gap-1 text-[#ffe600] cursor-pointer"
              >
                <Backpack className="h-3.5 w-3.5" />
                <span>Túi đồ</span>
              </button>
            </div>

            {aiError && (
              <div className="text-xs bg-[#240816]/95 border-l-4 border-[#ff2e63] px-3 py-2 text-[#ffd6e0] space-y-1">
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
        </nav>

        {/* On-Demand Collapsible Gesture Reference Drawer (Only shows when user opens it!) */}
        {gestureDrawerOpen && (
          <aside className="pointer-events-auto arcade-frame w-[308px] max-w-[85vw] self-end lg:self-center">
            <div className="arcade-cut arcade-surface border border-[#00f0ff]/60 overflow-hidden">
              <div className="flex items-center justify-between bg-[#050a18] border-b border-white/12 px-3.5 py-2">
                <span className="flex items-center gap-1.5 font-mono-num text-[11px] font-black uppercase tracking-[0.14em] text-[#00f0ff]">
                  <Hand className="h-3.5 w-3.5" />
                  {controlHand === 'Left' ? 'TAY TRÁI // 6 LỆNH' : 'TAY PHẢI // 6 LỆNH'}
                </span>
                <button
                  type="button"
                  onClick={() => setGestureDrawerOpen(false)}
                  aria-label="Đóng bảng cử chỉ"
                  className="text-[#7c93b8] hover:text-white cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="p-3 space-y-1.5">
                {GESTURE_LIST.map((g) => (
                  <div
                    key={g.code}
                    className="flex items-center justify-between bg-[#050a18] border-l-2 px-2.5 py-1.5 text-xs"
                    style={{ borderLeftColor: g.color }}
                  >
                    <span className="font-semibold text-[#e2e8f0]">
                      <span className="font-mono-num text-[10px] text-[#587096] mr-2">{g.code}</span>
                      {g.name}
                    </span>
                    <span className="font-mono-num text-[10.5px] font-black" style={{ color: g.color }}>
                      {g.action}
                    </span>
                  </div>
                ))}

                <div className="pt-2.5 mt-2 border-t border-white/10">
                  <div className="text-[10px] font-mono-num font-bold uppercase tracking-[0.14em] text-[#7c93b8] mb-1.5">
                    GIỮ LIÊN TIẾP (AUTO-HOLD)
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      onClick={() => onToggleContinuousJump(!continuousJumpHold)}
                      className={`py-1.5 px-1 border font-mono-num text-[10px] font-black cursor-pointer ${
                        continuousJumpHold
                          ? 'bg-[#08293b] border-[#00f0ff] text-[#67e8f9]'
                          : 'bg-[#050a18] border-white/12 text-[#7c93b8] hover:text-white'
                      }`}
                    >
                      1 NGÓN
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleContinuousDoubleJump(!continuousDoubleJumpHold)}
                      className={`py-1.5 px-1 border font-mono-num text-[10px] font-black cursor-pointer ${
                        continuousDoubleJumpHold
                          ? 'bg-[#2a2106] border-[#ffe600] text-[#ffe600]'
                          : 'bg-[#050a18] border-white/12 text-[#7c93b8] hover:text-white'
                      }`}
                    >
                      2 NGÓN
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleContinuousSkill(!continuousSkillHold)}
                      className={`py-1.5 px-1 border font-mono-num text-[10px] font-black cursor-pointer ${
                        continuousSkillHold
                          ? 'bg-[#192b07] border-[#a3e635] text-[#bef264]'
                          : 'bg-[#050a18] border-white/12 text-[#7c93b8] hover:text-white'
                      }`}
                    >
                      PHÍM Q
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </aside>
        )}
      </div>

      {/* BOTTOM SLIM SINGLE-LINE FOOTER DOCK: Equipped Fighter (Left) · Subtle Keys (Center) · Hand & Gesture Toggle (Right) */}
      <footer className="relative z-10 px-5 pb-3.5 pt-2 sm:px-8 sm:pb-5 flex items-center justify-between gap-3">
        {/* Compact Fighter Strip */}
        <div className="pointer-events-auto flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenInventory();
            }}
            title="Mở kho nhân vật"
            className="arcade-press flex items-center gap-2.5 bg-[#070d1f]/90 border border-white/18 hover:border-[#00f0ff] pr-3 pl-2 py-1 cursor-pointer shrink-0"
            style={{ borderLeftWidth: '3px', borderLeftColor: rarityHex }}
          >
            <CubeSkinPreview skin={equippedSkin} size={26} pose="run" animated />
            <div className="text-left leading-tight">
              <div className="font-display text-xs sm:text-sm font-black uppercase text-white">
                {equippedSkin.name}
              </div>
              <div className="font-mono-num text-[9.5px] font-bold uppercase" style={{ color: rarityHex }}>
                {equippedSkin.rarity}
              </div>
            </div>
          </button>

          {/* Ultra-compact quick-equip chips for owned skins */}
          <div className="hidden md:flex items-center gap-1">
            {ownedSkins.slice(0, 4).map((skin) => {
              const active = skin.id === selectedSkinId;
              return (
                <button
                  key={skin.id}
                  type="button"
                  onClick={() => onSelectSkin(skin.id)}
                  title={`Chọn nhanh ${skin.name}`}
                  aria-label={`Chọn nhân vật ${skin.name}`}
                  className={`flex h-9 items-center gap-1.5 px-2 border text-[11px] font-bold cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#0e244a] border-[#00f0ff] text-white'
                      : 'bg-[#060c1c]/80 border-white/10 text-[#8ea3c4] hover:border-white/30 hover:text-white'
                  }`}
                >
                  <CubeSkinPreview skin={skin} size={20} pose="idle" />
                  <span className="hidden xl:inline">{skin.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Minimal Control Micro-Legend (Desktop XL+) */}
        <div className="hidden lg:block font-mono-num text-[10.5px] tracking-wide text-[#9fb3d1]/90 hud-stroke truncate">
          SPACE Nhảy · W Nhảy đôi · ↓ Lép · F Kỹ năng · Q Chiêu cuối · B Hóa thân · P Dừng
        </div>

        {/* Compact Hand Selector + Gesture Guide Toggle */}
        <div className="pointer-events-auto flex items-center gap-2 shrink-0">
          <div className="inline-flex bg-[#070d1f]/90 border border-white/18">
            <button
              type="button"
              onClick={() => onSelectControlHand('Right')}
              className={`px-2.5 py-1.5 font-mono-num text-[10px] font-black uppercase cursor-pointer transition-colors ${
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
              className={`px-2.5 py-1.5 font-mono-num text-[10px] font-black uppercase cursor-pointer transition-colors ${
                controlHand === 'Left'
                  ? 'bg-[#00f0ff] text-[#040814]'
                  : 'text-[#8ea3c4] hover:text-white'
              }`}
            >
              Trái
            </button>
          </div>

          <button
            type="button"
            onClick={() => setGestureDrawerOpen((v) => !v)}
            className={`arcade-press flex items-center gap-1.5 px-2.5 py-1.5 border font-mono-num text-[10px] font-black uppercase tracking-wider cursor-pointer whitespace-nowrap ${
              gestureDrawerOpen
                ? 'bg-[#00f0ff] border-[#00f0ff] text-[#040814]'
                : 'bg-[#070d1f]/90 border-white/18 text-[#cbd5e1] hover:border-[#00f0ff] hover:text-[#00f0ff]'
            }`}
          >
            <Hand className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">CỬ CHỈ AI</span>
          </button>
        </div>
      </footer>
    </div>
  );
}
