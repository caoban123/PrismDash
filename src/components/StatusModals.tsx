import {
  ArrowRight,
  Backpack,
  Coins,
  Home,
  Play,
  RotateCcw,
  Shield,
  Sliders,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';
import { LEVELS } from '../game/levels';
import type { ControlHand } from '../game/robustGestureBrain';
import type { GamePhase, LevelDefinition, RunSummary } from '../game/types';

interface StatusModalsProps {
  phase: GamePhase;
  level: LevelDefinition;
  summary: RunSummary | null;
  walletCoins: number;
  cameraActive?: boolean;
  controlHand?: ControlHand;
  resumeHoldBoxRef: React.RefObject<HTMLButtonElement | null>;
  resumeHoldBarRef: React.RefObject<HTMLDivElement | null>;
  onResume: () => void;
  onRestart: () => void;
  onNextLevel: () => void;
  onGoTitle: () => void;
  onOpenAILab: () => void;
  onOpenInventory: () => void;
}

export function StatusModals({
  phase,
  level,
  summary,
  walletCoins,
  cameraActive = false,
  controlHand = 'Right',
  resumeHoldBoxRef,
  resumeHoldBarRef,
  onResume,
  onRestart,
  onNextLevel,
  onGoTitle,
  onOpenAILab,
  onOpenInventory,
}: StatusModalsProps) {
  if (phase === 'paused') {
    return (
      <div
        className="fixed inset-0 z-30 flex items-center justify-center bg-[#030612]/80 p-4"
        role="dialog"
        aria-modal="true"
        aria-label="Trò chơi đang tạm dừng"
      >
        <div className="arcade-frame-cyan w-full max-w-md">
          <div className="arcade-cut arcade-surface border-2 border-[#00f0ff] overflow-hidden">
            {/* Arcade Top Banner Ribbon */}
            <div className="flex items-center justify-between bg-[#050a18] border-b-2 border-[#00f0ff]/60">
              <div className="bg-[#00f0ff] px-3.5 py-1.5 font-mono-num text-xs font-black uppercase tracking-[0.16em] text-[#040814]">
                PAUSED // {level.name}
              </div>
              <div className="flex-1 h-7 arcade-stripes-cyan" aria-hidden="true" />
            </div>

            <div className="p-6">
              <h2 className="font-display text-3xl font-black uppercase tracking-tight text-white">
                Nghỉ Nhịp Một Chút
              </h2>
              <p className="mt-1.5 text-sm text-[#94a3b8] leading-relaxed">
                {cameraActive
                  ? 'Giữ ngón cái chỉ lên khoảng 1 giây để tiếp tục rảnh tay, hoặc bấm nút bên dưới.'
                  : `Giữ bàn ${controlHand === 'Left' ? 'tay trái' : 'tay phải'} gọn trong khung hình để AI nhận diện chính xác nhất.`}
              </p>

              <div className="mt-5 flex flex-col gap-2.5">
                <button
                  ref={resumeHoldBoxRef}
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onResume();
                  }}
                  className="arcade-press arcade-cta-sweep arcade-cut-sm relative flex items-center justify-center gap-2 bg-[#00f0ff] hover:bg-[#5ef6ff] border-2 border-[#e0fbff] text-[#040814] font-display font-black text-base tracking-wider py-3 px-4 shadow-[4px_4px_0_#ffe600] cursor-pointer"
                >
                  <div
                    ref={resumeHoldBarRef}
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 origin-left will-change-transform bg-[#a3e635]"
                    style={{ transform: 'scaleX(0)' }}
                  />
                  <span className="relative z-10 flex items-center justify-center gap-2">
                    <Play className="h-4 w-4 fill-current" />
                    TIẾP TỤC CHƠI
                  </span>
                </button>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onRestart();
                    }}
                    className="arcade-press arcade-cut-xs flex items-center justify-center gap-2 bg-[#0d1833] border-2 border-white/20 hover:border-[#ffe600] text-white hover:text-[#ffe600] font-mono-num font-extrabold text-xs tracking-wider py-2.5 px-3 cursor-pointer"
                  >
                    <RotateCcw className="h-4 w-4" />
                    CHƠI LẠI
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onOpenAILab();
                    }}
                    className="arcade-press arcade-cut-xs flex items-center justify-center gap-2 bg-[#0d1833] border-2 border-white/20 hover:border-[#00f0ff] text-white hover:text-[#00f0ff] font-mono-num font-extrabold text-xs tracking-wider py-2.5 px-3 cursor-pointer"
                  >
                    <Sliders className="h-4 w-4" />
                    KIỂM TRA AI
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onOpenInventory();
                    }}
                    className="arcade-press arcade-cut-xs flex items-center justify-center gap-1.5 bg-[#1b1607] border-2 border-[#ffe600]/65 hover:border-[#ffe600] text-[#ffe600] font-mono-num font-extrabold text-xs tracking-wider py-2.5 px-3 cursor-pointer whitespace-nowrap tabular-nums"
                  >
                    <Backpack className="h-4 w-4 shrink-0" />
                    TÚI ĐỒ ({walletCoins})
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onGoTitle();
                    }}
                    className="arcade-press arcade-cut-xs flex items-center justify-center gap-1.5 bg-[#060c1d] border-2 border-white/15 hover:border-white/45 text-[#cbd5e1] hover:text-white font-mono-num font-bold text-xs tracking-wider py-2.5 px-3 cursor-pointer whitespace-nowrap"
                  >
                    <Home className="h-4 w-4 shrink-0" />
                    TRANG CHỦ
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if ((phase === 'gameover' || phase === 'victory') && summary) {
    const isVictory = phase === 'victory';
    const hasNextLevel = !level.isEndless && level.index < LEVELS.length - 1;

    return (
      <div
        className="fixed inset-0 z-30 flex items-center justify-center bg-[#030612]/84 p-4"
        role="dialog"
        aria-modal="true"
        aria-label={isVictory ? 'Hoàn thành màn chơi' : 'Kết thúc lượt chơi'}
      >
        <div className={`w-full max-w-md ${isVictory ? 'arcade-frame-gold' : 'arcade-frame-rose'}`}>
          <div
            className={`arcade-cut arcade-surface border-2 overflow-hidden ${
              isVictory ? 'border-[#ffe600]' : 'border-[#ff2e63]'
            }`}
          >
            {/* Top Impact Ribbon */}
            <div
              className={`flex items-center justify-between bg-[#050a18] border-b-2 ${
                isVictory ? 'border-[#ffe600]/65' : 'border-[#ff2e63]/65'
              }`}
            >
              <div
                className={`px-3.5 py-1.5 font-mono-num text-xs font-black uppercase tracking-[0.16em] ${
                  isVictory ? 'bg-[#ffe600] text-[#050814]' : 'bg-[#ff2e63] text-white'
                }`}
              >
                {isVictory ? 'STAGE CLEAR // 100%' : `CRASHED // LẦN ${summary.attempts}`}
              </div>
              <div
                className={`flex-1 h-7 ${isVictory ? 'arcade-stripes-gold' : 'arcade-stripes-rose'}`}
                aria-hidden="true"
              />
              {isVictory && (
                <div className="px-3 text-[#ffe600]">
                  <Trophy className="h-4 w-4" />
                </div>
              )}
            </div>

            <div className="p-6">
              <h2 className="font-display text-3xl font-black uppercase tracking-tight text-white">
                {isVictory ? `${summary.levelName} — 100%` : 'Chạm Chướng Ngại Vật'}
              </h2>

              {isVictory && (
                <p className="mt-1.5 text-sm text-[#94a3b8]">
                  {cameraActive
                    ? 'Giữ ngón cái chỉ lên khoảng 1 giây để chơi tiếp, hoặc bấm nút bên dưới.'
                    : 'Chọn chơi tiếp màn kế hoặc quay về trang chủ.'}
                </p>
              )}

              {!isVictory && summary.deathReason && (
                <p className="mt-2.5 text-sm font-bold text-[#ffe600] bg-[#1f131c] border-l-4 border-[#ffe600] px-3 py-2">
                  {summary.deathReason}
                </p>
              )}

              {/* 3 Sharp Industrial Stat Blocks */}
              <div className="mt-4 grid grid-cols-3 gap-2">
                <div className="bg-[#050b19] border border-white/15 border-t-2 border-t-white/45 p-3">
                  <div className="font-mono-num text-[10px] font-bold uppercase tracking-[0.14em] text-[#7c93b8]">
                    {summary.isEndless ? 'KHOẢNG CÁCH' : 'TIẾN ĐỘ'}
                  </div>
                  <div className="mt-1 font-mono-num text-2xl font-black text-white">
                    {summary.isEndless ? `${summary.distanceMeters}m` : `${Math.round(summary.progress)}%`}
                  </div>
                </div>

                <div className="bg-[#050b19] border border-white/15 border-t-2 border-t-[#00f0ff] p-3">
                  <div className="font-mono-num text-[10px] font-bold uppercase tracking-[0.14em] text-[#7c93b8]">
                    KỶ LỤC
                  </div>
                  <div className="mt-1 font-mono-num text-2xl font-black text-[#00f0ff]">
                    {summary.isEndless
                      ? `${Math.round(summary.bestDistanceMeters)}m`
                      : `${Math.round(summary.bestProgress)}%`}
                  </div>
                </div>

                <div className="bg-[#050b19] border border-white/15 border-t-2 border-t-[#ffe600] p-3">
                  <div className="font-mono-num text-[10px] font-bold uppercase tracking-[0.14em] text-[#7c93b8]">
                    XU NHẶT
                  </div>
                  <div className="mt-1 flex items-center gap-1 font-mono-num text-xl sm:text-2xl font-black text-[#ffe600] tabular-nums">
                    <Coins className="h-4 w-4 sm:h-5 sm:w-5 shrink-0" />
                    +{summary.coinsCollected}
                  </div>
                  <div className="mt-0.5 font-mono-num text-[10px] text-[#fde68a]/80 tabular-nums">
                    TÚI: {walletCoins}
                  </div>
                </div>
              </div>

              {(summary.kamehamehaFired > 0 ||
                summary.hollowPurpleFired > 0 ||
                summary.invincibleUsed > 0) && (
                <div
                  className={`mt-2.5 flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 text-xs font-mono-num border-l-4 border ${
                    summary.hollowPurpleFired > 0
                      ? 'bg-[#170c2e] border-[#c084fc]/50 border-l-[#c084fc]'
                      : summary.invincibleUsed > 0 && summary.kamehamehaFired === 0
                        ? 'bg-[#1e1806] border-[#ffe600]/50 border-l-[#ffe600]'
                        : 'bg-[#07192e] border-[#00f0ff]/45 border-l-[#00f0ff]'
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-3 tabular-nums">
                    {summary.kamehamehaFired > 0 && (
                      <span className="flex items-center gap-1 font-bold text-[#38bdf8]">
                        <Zap className="h-3.5 w-3.5 fill-current" />
                        [F]: {summary.kamehamehaFired}
                      </span>
                    )}
                    {summary.hollowPurpleFired > 0 && (
                      <span className="flex items-center gap-1 font-bold text-[#d8b4fe]">
                        <Sparkles className="h-3.5 w-3.5" />
                        [Q]: {summary.hollowPurpleFired}
                      </span>
                    )}
                    {summary.invincibleUsed > 0 && (
                      <span className="flex items-center gap-1 font-bold text-[#ffe600]">
                        <Shield className="h-3.5 w-3.5" />
                        [B]: {summary.invincibleUsed}
                      </span>
                    )}
                  </div>
                  <span className="font-black text-[#e0f2fe] tabular-nums">
                    PHÁ: {summary.obstaclesDestroyed}
                  </span>
                </div>
              )}

              <div className="mt-5 flex flex-col gap-2.5">
                {isVictory && hasNextLevel ? (
                  <button
                    ref={resumeHoldBoxRef}
                    type="button"
                    data-start="true"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onNextLevel();
                    }}
                    title={cameraActive ? 'Chơi tiếp (Enter / Space / Giữ ngón cái lên 1s)' : 'Chơi tiếp (Enter / Space)'}
                    className="arcade-press arcade-cta-sweep arcade-cut-sm relative flex items-center justify-center gap-2 bg-[#ffe600] hover:bg-[#fff05a] border-2 border-white text-[#040814] font-display font-black text-base tracking-wider py-3 px-4 shadow-[4px_4px_0_#00f0ff] cursor-pointer"
                  >
                    <div
                      ref={resumeHoldBarRef}
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 origin-left will-change-transform bg-[#a3e635]"
                      style={{ transform: 'scaleX(0)' }}
                    />
                    <span className="relative z-10 flex items-center justify-center gap-2">
                      MÀN TIẾP THEO
                      <ArrowRight className="h-5 w-5" />
                    </span>
                  </button>
                ) : (
                  <button
                    ref={resumeHoldBoxRef}
                    type="button"
                    data-start="true"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onRestart();
                    }}
                    className="arcade-press arcade-cta-sweep arcade-cut-sm relative flex items-center justify-center gap-2 bg-[#00f0ff] hover:bg-[#5ef6ff] border-2 border-[#e0fbff] text-[#040814] font-display font-black text-base tracking-wider py-3 px-4 shadow-[4px_4px_0_#ffe600] cursor-pointer"
                  >
                    <div
                      ref={resumeHoldBarRef}
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 origin-left will-change-transform bg-[#a3e635]"
                      style={{ transform: 'scaleX(0)' }}
                    />
                    <span className="relative z-10 flex items-center justify-center gap-2">
                      <RotateCcw className="h-5 w-5" />
                      {isVictory ? 'CHƠI LẠI MÀN NÀY' : 'THỬ LẠI NGAY (R)'}
                    </span>
                  </button>
                )}

                <div className="grid grid-cols-2 gap-2">
                  {isVictory && hasNextLevel ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.currentTarget.blur();
                        onRestart();
                      }}
                      className="arcade-press arcade-cut-xs flex items-center justify-center gap-1.5 bg-[#0d1833] border-2 border-white/20 hover:border-[#00f0ff] text-white font-mono-num font-extrabold text-xs tracking-wider py-2.5 px-3 cursor-pointer whitespace-nowrap"
                    >
                      <RotateCcw className="h-4 w-4 shrink-0" />
                      CHƠI LẠI
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.currentTarget.blur();
                        onOpenInventory();
                      }}
                      className="arcade-press arcade-cut-xs flex items-center justify-center gap-1.5 bg-[#1b1607] border-2 border-[#ffe600]/65 hover:border-[#ffe600] text-[#ffe600] font-mono-num font-extrabold text-xs tracking-wider py-2.5 px-3 cursor-pointer whitespace-nowrap tabular-nums"
                    >
                      <Backpack className="h-4 w-4 shrink-0" />
                      TÚI ĐỒ ({walletCoins})
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onGoTitle();
                    }}
                    className="arcade-press arcade-cut-xs flex items-center justify-center gap-1.5 bg-[#060c1d] border-2 border-white/15 hover:border-white/45 text-[#cbd5e1] hover:text-white font-mono-num font-bold text-xs tracking-wider py-2.5 px-3 cursor-pointer whitespace-nowrap"
                  >
                    <Home className="h-4 w-4 shrink-0" />
                    {isVictory ? 'QUAY VỀ' : 'TRANG CHỦ'}
                  </button>
                </div>

                {isVictory && hasNextLevel && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onOpenInventory();
                    }}
                    className="arcade-press arcade-cut-xs flex items-center justify-center gap-1.5 bg-[#1b1607] border-2 border-[#ffe600]/65 hover:border-[#ffe600] text-[#ffe600] font-mono-num font-extrabold text-xs tracking-wider py-2 px-3 cursor-pointer whitespace-nowrap tabular-nums"
                  >
                    <Backpack className="h-4 w-4 shrink-0" />
                    MỞ TÚI ĐỒ ({walletCoins} XU)
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
