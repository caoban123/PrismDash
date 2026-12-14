import { memo, useEffect, useRef, useState } from 'react';
import { SIGNATURE_KITS } from '../game/signatureSkills';
import { ULTIMATE_SHOWCASE, usesLegacyFireAndForm } from '../game/ultimateShowcase';
import { LUFFY } from '../game/luffy';
import { TANJIRO } from '../game/tanjiro';
import { NARUTO } from '../game/naruto';
import { SASUKE } from '../game/sasuke';
import { GOJO } from '../game/gojo';
import { ZORO } from '../game/zoro';
import { SAITAMA } from '../game/saitama';
import { ARMIN } from '../game/armin';
import { JINWOO } from '../game/jinwoo';
import { GOKU } from '../game/goku';
import { LEVI } from '../game/levi';
import { STEVE } from '../game/steve';
import { MARIO } from '../game/mario';
import {
  Camera,
  CameraOff,
  ChevronDown,
  ChevronUp,
  Coins,
  Crosshair,
  Home,
  Lock,
  Pause,
  RotateCcw,
  Shield,
  Sparkles,
  Users,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { drawLiveCameraWithSkeleton, getActionAccentColor } from '../game/handOverlay';
import { GESTURE_CLASS_NAMES } from '../game/gestureController';
import { VISIBLE_CUBE_SKINS } from '../game/levels';
import { gestureBrainEngine, type CameraStage, type ControlHand } from '../game/robustGestureBrain';
import type {
  CubeSkin,
  GestureActionCode,
  GestureBrainState,
  LevelDefinition,
  TrainingThumbSkillMode,
} from '../game/types';
import { CubeSkinPreview } from './CubeSkinPreview';

function getActionLabel(cameraStage: CameraStage, activeAction: GestureActionCode): string {
  if (cameraStage === 'loading_ai') return 'ĐANG TẢI AI...';
  switch (activeAction) {
    case 5:
      return 'TIẾP TỤC';
    case 4:
      return 'TẠM DỪNG';
    case 3:
      return 'LÉP XUỐNG';
    case 2:
      return 'NHẢY 2 LẦN';
    case 1:
      return 'NHẢY';
    default:
      return 'CHẠY';
  }
}

const LiveAIDock = memo(function LiveAIDock({
  cameraStage,
  controlHand,
  aiDockExpanded,
  onSelectControlHand,
  onToggleAIDock,
}: {
  cameraStage: CameraStage;
  controlHand: ControlHand;
  aiDockExpanded: boolean;
  onSelectControlHand: (hand: ControlHand) => void;
  onToggleAIDock: () => void;
}) {
  const miniCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const headerActionRef = useRef<HTMLSpanElement | null>(null);
  const headerConfRef = useRef<HTMLSpanElement | null>(null);
  const overlayClassRef = useRef<HTMLSpanElement | null>(null);
  const overlayActionRef = useRef<HTMLSpanElement | null>(null);
  const probNameRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const probPctRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const probBarRefs = useRef<Array<HTMLDivElement | null>>([]);

  // Apply gesture probabilities & labels directly to DOM refs (zero React re-renders!)
  useEffect(() => {
    const apply = (st: GestureBrainState) => {
      const action = st.action ?? 0;
      const accent = getActionAccentColor(action);
      const label = getActionLabel(cameraStage, action);

      if (headerActionRef.current) {
        headerActionRef.current.textContent = label;
        headerActionRef.current.style.color = accent;
      }
      if (headerConfRef.current) {
        headerConfRef.current.textContent = st.handFound
          ? `${Math.round((st.confidence || 0) * 100)}%`
          : '---';
      }
      if (overlayClassRef.current) {
        overlayClassRef.current.textContent =
          cameraStage === 'loading_ai'
            ? 'Đang tải MediaPipe...'
            : st.handFound && st.className
              ? st.className
              : controlHand === 'Left'
                ? 'Không thấy tay trái'
                : 'Không thấy tay phải';
      }
      if (overlayActionRef.current) {
        overlayActionRef.current.textContent = label;
        overlayActionRef.current.style.color = accent;
      }

      for (let i = 0; i < GESTURE_CLASS_NAMES.length; i++) {
        const prob = st.probabilities?.[i] ?? 0;
        const pct = Math.round(prob * 100);
        const isBest = Boolean(st.handFound && st.classIndex === i);
        const barColor = getActionAccentColor(i as GestureActionCode);

        const nameEl = probNameRefs.current[i];
        if (nameEl) {
          nameEl.style.color = isBest ? '#ffffff' : '';
          nameEl.style.fontWeight = isBest ? '700' : '';
        }
        const pctEl = probPctRefs.current[i];
        if (pctEl) {
          pctEl.textContent = `${pct}%`;
          pctEl.style.color = isBest ? barColor : '';
          pctEl.style.fontWeight = isBest ? '700' : '';
        }
        const barEl = probBarRefs.current[i];
        if (barEl) {
          barEl.style.transform = `scaleX(${Math.max(0, Math.min(1, prob))})`;
        }
      }
      if (aiDockExpanded && miniCanvasRef.current) {
        drawLiveCameraWithSkeleton(miniCanvasRef.current, st.landmarks, st.action, false);
      }
    };

    apply(gestureBrainEngine.getState());
    let lastUpdate = 0;
    let lastAction: GestureActionCode = gestureBrainEngine.getState().action ?? 0;
    return gestureBrainEngine.subscribe((st) => {
      const now = performance.now();
      const actionChanged = st.action !== lastAction;
      if (!actionChanged && now - lastUpdate < 40) return;
      lastAction = st.action;
      lastUpdate = now;
      apply(st);
    });
  }, [cameraStage, controlHand, aiDockExpanded]);

  // Only poll preview at ~11fps while MediaPipe is still loading (before subscribe ticks begin)
  useEffect(() => {
    if (!aiDockExpanded || cameraStage !== 'loading_ai') return;
    const id = window.setInterval(() => {
      const target = miniCanvasRef.current;
      if (target) {
        const st = gestureBrainEngine.getState();
        drawLiveCameraWithSkeleton(target, st.landmarks, st.action, false);
      }
    }, 90);
    return () => window.clearInterval(id);
  }, [aiDockExpanded, cameraStage]);

  const initialLabel = getActionLabel(cameraStage, 0);

  return (
    <div className="pointer-events-auto ml-auto arcade-frame w-[228px] sm:w-[254px]">
      <div className="arcade-cut-sm arcade-surface border-2 border-[#00f0ff]/75 overflow-hidden">
        <div className="flex items-center justify-between px-2.5 py-1.5 bg-[#050a18] border-b border-[#00f0ff]/35 gap-1.5">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleAIDock();
            }}
            className="flex-1 flex items-center justify-between text-left cursor-pointer min-w-0"
          >
            <span
              ref={headerActionRef}
              className="font-mono-num text-[11px] font-black truncate"
              style={{ color: '#2ceaa3' }}
            >
              {initialLabel}
            </span>
            <span className="flex items-center gap-1 font-mono-num text-[10px] text-[#cbd5e1] shrink-0">
              <span ref={headerConfRef}>---</span>
              {aiDockExpanded ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
            </span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.stopPropagation();
              e.currentTarget.blur();
              onSelectControlHand(controlHand === 'Right' ? 'Left' : 'Right');
            }}
            title={
              controlHand === 'Left'
                ? 'Đang dùng Tay trái (đảo ảnh AI) — bấm để đổi sang Tay phải'
                : 'Đang dùng Tay phải — bấm để đổi sang Tay trái (đảo ảnh AI)'
            }
            className="px-1.5 py-0.5 bg-[#00f0ff] text-[#040814] font-mono-num text-[9.5px] font-black cursor-pointer whitespace-nowrap shrink-0"
          >
            {controlHand === 'Left' ? 'TRÁI' : 'PHẢI'}
          </button>
        </div>

        {aiDockExpanded && (
          <div className="p-2">
            <div className="relative aspect-[4/3] w-full bg-[#040814] border border-white/20 overflow-hidden">
              <canvas
                ref={miniCanvasRef}
                width={192}
                height={144}
                className="h-full w-full block"
              />
              <span aria-hidden="true" className="pointer-events-none absolute left-1 top-1 h-2.5 w-2.5 border-l-2 border-t-2 border-[#00f0ff]" />
              <span aria-hidden="true" className="pointer-events-none absolute right-1 top-1 h-2.5 w-2.5 border-r-2 border-t-2 border-[#00f0ff]" />
              <div className="absolute bottom-1 left-1 right-1 flex items-center justify-between bg-[#040814]/90 border-l-2 border-[#00f0ff] px-1.5 py-0.5 text-[10px] font-mono-num">
                <span ref={overlayClassRef} className="truncate text-[#e2f2ff]">
                  {cameraStage === 'loading_ai'
                    ? 'Đang tải MediaPipe...'
                    : controlHand === 'Left'
                      ? 'Không thấy tay trái'
                      : 'Không thấy tay phải'}
                </span>
                <span ref={overlayActionRef} style={{ color: '#2ceaa3' }} className="font-black">
                  {initialLabel}
                </span>
              </div>
            </div>

            {/* Compact 6-class rectilinear softmax meters (GPU scaleX transform via refs) */}
            <div className="mt-1.5 grid grid-cols-2 gap-x-2 gap-y-1">
              {GESTURE_CLASS_NAMES.map((name, i) => {
                const barColor = getActionAccentColor(i as GestureActionCode);
                return (
                  <div key={name} className="text-[9.5px] font-mono-num">
                    <div className="flex justify-between gap-1 text-[#8ea3c4]">
                      <span
                        ref={(el) => {
                          probNameRefs.current[i] = el;
                        }}
                        className="truncate"
                      >
                        {name}
                      </span>
                      <span
                        ref={(el) => {
                          probPctRefs.current[i] = el;
                        }}
                      >
                        0%
                      </span>
                    </div>
                    <div className="h-1 bg-[#101e3b] mt-0.5 overflow-hidden">
                      <div
                        ref={(el) => {
                          probBarRefs.current[i] = el;
                        }}
                        className="h-full w-full origin-left will-change-transform"
                        style={{
                          transform: 'scaleX(0)',
                          backgroundColor: barColor,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
});

interface GameHudProps {
  level: LevelDefinition;
  attempts: number;
  coinsCollected: number;
  runTotalCoins: number;
  walletCoins: number;
  ammo: number;
  energyOrbs: number;
  energyReady: boolean;
  invincibleActive: boolean;
  titanFormActive?: boolean;
  kamehamehaActive: boolean;
  hollowPurpleActive: boolean;
  equippedSkin: CubeSkin;
  muted: boolean;
  cameraStage: CameraStage;
  controlHand: ControlHand;
  aiDockExpanded: boolean;
  progressBarRef: React.RefObject<HTMLDivElement | null>;
  progressTextRef: React.RefObject<HTMLSpanElement | null>;
  energyFillRef: React.RefObject<HTMLDivElement | null>;
  energyTextRef: React.RefObject<HTMLSpanElement | null>;
  pauseHoldBoxRef: React.RefObject<HTMLButtonElement | null>;
  pauseHoldBarRef: React.RefObject<HTMLDivElement | null>;
  isTraining?: boolean;
  obstaclesDestroyed?: number;
  unlockedSkinIds?: string[];
  onPause: () => void;
  onRestart: () => void;
  onExitTraining?: () => void;
  onSelectTrainingSkin?: (skinId: string) => void;
  trainingThumbMode?: TrainingThumbSkillMode;
  onSelectTrainingThumbMode?: (mode: TrainingThumbSkillMode) => void;
  onToggleMute: () => void;
  onToggleCamera: () => void;
  onSelectControlHand: (hand: ControlHand) => void;
  onToggleAIDock: () => void;
  onFireKamehameha: () => void;
  onFireHollowPurple: () => void;
  onActivateInvincible: () => void;
}

export const GameHud = memo(function GameHud({
  level,
  attempts,
  coinsCollected,
  runTotalCoins,
  walletCoins,
  ammo,
  energyOrbs,
  energyReady,
  invincibleActive,
  titanFormActive = false,
  kamehamehaActive,
  hollowPurpleActive,
  equippedSkin,
  muted,
  cameraStage,
  controlHand,
  aiDockExpanded,
  progressBarRef,
  progressTextRef,
  energyFillRef,
  energyTextRef,
  pauseHoldBoxRef,
  pauseHoldBarRef,
  isTraining = false,
  obstaclesDestroyed = 0,
  unlockedSkinIds = [],
  onPause,
  onRestart,
  onExitTraining,
  onSelectTrainingSkin,
  trainingThumbMode = 'cycle',
  onSelectTrainingThumbMode,
  onToggleMute,
  onToggleCamera,
  onSelectControlHand,
  onToggleAIDock,
  onFireKamehameha,
  onFireHollowPurple,
  onActivateInvincible,
}: GameHudProps) {
  const [skinBarOpen, setSkinBarOpen] = useState<boolean>(true);
  const cameraActive = cameraStage === 'loading_ai' || cameraStage === 'ready';
  const aiReady = cameraStage === 'ready';
  const aiBusy = cameraStage === 'requesting_camera' || cameraStage === 'loading_ai';

  const kit = equippedSkin.skills;
  const signature = SIGNATURE_KITS[equippedSkin.id];
  const gearFive = equippedSkin.id === 'luffy' && invincibleActive;
  const hinokami = equippedSkin.id === 'tanjiro' && invincibleActive;
  const kurama = equippedSkin.id === 'naruto' && invincibleActive;
  const susanoo = equippedSkin.id === 'sasuke' && invincibleActive;
  const unlimitedVoid = equippedSkin.id === 'gojo' && invincibleActive;
  const isArminColossalNow = equippedSkin.variant === 'armin' && invincibleActive;
  const isMonarch = equippedSkin.id === 'jinwoo' && invincibleActive;
  const ultraInstinct = equippedSkin.id === 'goku' && invincibleActive;
  const ackerman = equippedSkin.id === 'levi' && invincibleActive;
  const creative = equippedSkin.id === 'steve-miner' && invincibleActive;
  const superStar = equippedSkin.id === 'plumber-hero' && invincibleActive;
  const fireRange = gearFive
    ? `${LUFFY.whip.reach}m · đập bẹp bẫy`
    : hinokami ? `${TANJIRO.wheel.sunReach}m · vòng lửa`
      : kurama ? `${NARUTO.rasengan.massiveReach}m · 2 phân thân`
        : susanoo ? `${SASUKE.sword.reach}m · trăng khuyết`
          : unlimitedVoid ? `${GOJO.red.reach}m · đẩy văng` : isArminColossalNow ? `${ARMIN.sweep.reach}m · quét ngang`
      : isMonarch ? `${JINWOO.knives.reach * 2}m · hai phân thân`
        : ultraInstinct ? `${GOKU.warp.reach}m · dịch chuyển`
          : ackerman ? `${LEVI.crescent.reach}m · bán nguyệt`
            : creative ? `${STEVE.fill.reach}m · xóa khối`
              : superStar ? `${MARIO.fire.reach}m · 3 quả cầu lửa` : signature?.fire ?? '20m';
  const titan = equippedSkin.id === 'eren' ? ULTIMATE_SHOWCASE.eren : null;
  const ultimateRange = gearFive ? 'quét toàn màn hình phía trước'
    : hinokami ? 'Hỏa Long xuyên màn hình' : kurama ? 'nổ toàn màn hình phía trước' : susanoo ? 'mũi tên xuyên màn hình'
      : unlimitedVoid ? 'xóa toàn màn hình phía trước'
      : isArminColossalNow ? `${ARMIN.steam.reach}m · ${ARMIN.steam.duration}s`
    : isMonarch ? 'tia xuyên màn hình'
      : ultraInstinct ? `${GOKU.beam.reach}m · ${GOKU.beam.instinctDuration}s`
        : ackerman ? 'quét toàn màn hình' : creative ? '3 TNT · toàn màn hình'
          : superStar ? 'hất văng toàn màn hình' : signature?.ultimate ?? (titan ? `${titan.reach}m · cao ${titan.height}m` : '60m');
  const formName = kit?.formName.replace(/\s+10s$/, '') ?? 'Bất tử';
  const formDuration = signature?.form ?? 10;
  const formRange = equippedSkin.id === 'zoro' ? `${ZORO.king.reach}m`
        : equippedSkin.id === 'saitama' ? `${SAITAMA.flip.reach}m` : undefined;
  const hasSkills = Boolean(kit);
  const isErenFoundingNow = equippedSkin.variant === 'eren' && invincibleActive;
  const isErenAttackNow = equippedSkin.variant === 'eren' && !invincibleActive && titanFormActive;
  const beamLabel = gearFive ? 'DAWN WHIP' : hinokami ? 'VIÊN VŨ' : kurama ? 'ĐẠI NGỌC' : susanoo ? 'ĐẠI KIẾM'
    : unlimitedVoid ? 'HÁCH' : isArminColossalNow
    ? 'QUÉT TAY'
    : isErenFoundingNow
      ? 'TITAN VÔ TRI'
      : isErenAttackNow
        ? 'BÚA CHIẾN'
        : isMonarch ? 'ẢNH BỘ' : ultraInstinct ? 'PHÁ GIÁP' : ackerman ? 'ĐẠI XOÁY'
          : creative ? '/FILL AIR' : superStar ? 'LỬA CẦU VỒNG' : kit?.beamShort ?? 'KAMEHAMEHA';
  const beamFullName = gearFive ? 'Dawn Whip · Cú Đấm Khổng Lồ' : hinokami ? 'Viên Vũ · Vòng Lửa Mặt Trời'
    : kurama ? 'Đại Ngọc Rasengan' : susanoo ? 'Đại Kiếm Susanoo'
      : unlimitedVoid ? 'Thuật Thức Nghịch Chuyển · Hách' : isArminColossalNow
    ? 'Quét Tay Khổng Lồ'
    : isErenFoundingNow
      ? 'Triệu Hồi Titan Vô Tri'
      : isErenAttackNow
        ? 'Búa Chiến · Gai Đá'
        : isMonarch ? 'Ảnh Bộ · Liên Trảm' : ultraInstinct ? 'Dịch Chuyển Phá Giáp'
          : ackerman ? 'Đại Xoáy Kiếm Khí' : creative ? 'Lệnh /fill air'
            : superStar ? 'Mưa Cầu Lửa Cầu Vồng' : kit?.beamName ?? 'Kamehameha';
  const orbLabel = gearFive ? 'KAMINARI' : hinokami ? 'HỎA LONG' : kurama ? 'BOM VĨ THÚ'
    : susanoo ? 'INDRA' : unlimitedVoid ? 'TỬ 200%' : isArminColossalNow ? 'XẢ HƠI NƯỚC'
    : isMonarch ? 'XUNG PHONG' : ultraInstinct ? 'KAMEHAMEHA UI' : ackerman ? 'LIÊN HOÀN TRẢM'
      : creative ? '/SUMMON' : superStar ? 'MEGA SHELL' : kit?.orbShort ?? 'HƯ THỨC: TỬ';
  const orbFullName = gearFive ? 'Bắt Sét · Kaminari' : hinokami ? 'Nhật Vựng Long Đầu Vũ'
    : kurama ? 'Bom Vĩ Thú · Bijūdama' : susanoo ? 'Mũi Tên Indra'
      : unlimitedVoid ? 'Hư Thức · Tử 200%' : isArminColossalNow ? 'Xả Hơi Nước Thiêu Đốt'
    : isMonarch ? 'Quân Đoàn Xung Phong' : ultraInstinct ? 'Kamehameha Vô Cực'
      : ackerman ? 'Liên Hoàn Trảm Toàn Màn Hình' : creative ? 'Mưa TNT & Sét · /summon'
        : superStar ? 'Mai Rùa Khổng Lồ' : kit?.orbName ?? 'Hư Thức: Tử';
  const formLabel = kit?.formShort ?? 'BẤT TỬ';

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-3 sm:p-5">
      {/* Top Perimeter Row: Left Skewed Stage Tag · Center Slanted Racing Gauge · Right Tactical Switches */}
      <div className="flex items-start justify-between gap-2 sm:gap-4">
        {/* Top-Left Minimalist Arcade Telemetry */}
        <div className="flex flex-col border-l-4 border-[#00f0ff] pl-2.5">
          {isTraining ? (
            <>
              <div className="flex items-center gap-1.5 font-mono-num text-[10px] sm:text-[11px] font-black uppercase tracking-[0.15em] text-[#2ceaa3] hud-stroke">
                <Crosshair className="h-3.5 w-3.5 shrink-0" />
                PHÒNG LUYỆN // BẤT TỬ
              </div>
              <div className="flex items-baseline gap-2.5">
                <span className="font-display text-lg sm:text-xl font-black uppercase text-white hud-stroke truncate max-w-[180px] sm:max-w-[240px]">
                  {equippedSkin.name}
                </span>
                <span className="font-mono-num text-xs sm:text-sm font-black text-[#a7f3d0] hud-stroke tabular-nums whitespace-nowrap">
                  PHÁ {obstaclesDestroyed}
                </span>
              </div>
            </>
          ) : (
            <>
              <div className="font-mono-num text-[10px] sm:text-[11px] font-black uppercase tracking-[0.16em] text-[#00f0ff] hud-stroke">
                {level.name}
              </div>
              <div className="flex items-baseline gap-2.5">
                <span className="font-mono-num text-xl sm:text-2xl font-black text-white hud-stroke tabular-nums">
                  LẦN {attempts}
                </span>
                <span
                  data-testid="hud-coins"
                  aria-label={`Xu lượt này ${coinsCollected}${level.isEndless ? '' : `/${runTotalCoins}`}, tổng ví ${walletCoins} xu`}
                  className="flex items-center gap-1 font-mono-num text-sm sm:text-base font-black text-[#ffe600] hud-stroke tabular-nums"
                >
                  <Coins className="h-4 w-4 shrink-0 text-[#ffe600]" />
                  {level.isEndless ? coinsCollected : `${coinsCollected}/${runTotalCoins}`}
                  <span className="hidden sm:inline text-[11px] font-bold text-[#fde68a]/85">
                    // TÚI {walletCoins}
                  </span>
                </span>
              </div>
            </>
          )}
        </div>

        {/* Top-Center Skewed Racing Progress Track (60Hz mutated via DOM refs) */}
        <div className="flex-1 max-w-[290px] sm:max-w-[380px] pt-0.5">
          <div className="flex items-baseline justify-between mb-1 px-1">
            <span className="font-mono-num text-[10px] font-black uppercase tracking-[0.16em] text-[#cbd5e1] hud-stroke">
              {level.isEndless ? 'KHOẢNG CÁCH' : 'TIẾN ĐỘ'}
            </span>
            <span
              ref={progressTextRef}
              data-testid="hud-progress"
              className="font-mono-num text-base sm:text-lg font-black text-white hud-stroke"
            >
              {level.isEndless ? '0m' : '0%'}
            </span>
          </div>
          <div className="-skew-x-[18deg] h-3 w-full bg-[#040814]/92 border-2 border-[#00f0ff]/70 shadow-[3px_3px_0_#030612] overflow-hidden p-[1px]">
            <div
              ref={progressBarRef}
              className="h-full w-full origin-left will-change-transform bg-gradient-to-r from-[#00f0ff] via-[#38bdf8] to-[#ffe600]"
              style={{ transform: 'scaleX(0)' }}
            />
          </div>
        </div>

        {/* Top-Right Skewed Mechanical Utility Buttons */}
        <div className="pointer-events-auto flex items-center gap-1.5">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleCamera();
            }}
            disabled={aiBusy}
            title={aiReady ? 'Tắt Camera AI' : 'Bật Camera AI'}
            aria-label={aiReady ? 'Tắt Camera AI' : 'Bật Camera AI'}
            className={`arcade-press -skew-x-[10deg] flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center border-2 shadow-[3px_3px_0_#030612] cursor-pointer ${
              cameraActive
                ? 'bg-[#082922] border-[#2ceaa3] text-[#2ceaa3]'
                : 'bg-[#070f22] border-white/25 text-[#cbd5e1] hover:border-[#ffe600] hover:text-[#ffe600]'
            }`}
          >
            <span className="skew-x-[10deg]">
              {cameraActive ? <Camera className="h-4 w-4" /> : <CameraOff className="h-4 w-4" />}
            </span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            title={muted ? 'Bật âm thanh (M)' : 'Tắt âm thanh (M)'}
            aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
            className="arcade-press -skew-x-[10deg] flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center bg-[#070f22] border-2 border-white/25 shadow-[3px_3px_0_#030612] text-[#e2f2ff] hover:border-[#00f0ff] hover:text-[#00f0ff] cursor-pointer"
          >
            <span className="skew-x-[10deg]">
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onRestart();
            }}
            title="Chơi lại (R)"
            aria-label="Chơi lại"
            className="arcade-press -skew-x-[10deg] flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center bg-[#070f22] border-2 border-white/25 shadow-[3px_3px_0_#030612] text-[#e2f2ff] hover:border-[#ffe600] hover:text-[#ffe600] cursor-pointer"
          >
            <span className="skew-x-[10deg]">
              <RotateCcw className="h-4 w-4" />
            </span>
          </button>

          {isTraining && onExitTraining && (
            <button
              type="button"
              tabIndex={-1}
              data-testid="exit-training-btn"
              onPointerDown={(e) => {
                e.stopPropagation();
              }}
              onClick={(e) => {
                e.currentTarget.blur();
                onExitTraining();
              }}
              title="Thoát phòng luyện về trang chủ"
              aria-label="Thoát phòng luyện"
              className="arcade-press -skew-x-[10deg] flex h-9 sm:h-10 items-center bg-[#082922] border-2 border-[#2ceaa3] hover:bg-[#0e3f35] shadow-[3px_3px_0_#030612] px-2.5 font-mono-num text-[11px] font-black text-[#a7f3d0] hover:text-white cursor-pointer whitespace-nowrap"
            >
              <span className="skew-x-[10deg] flex items-center gap-1.5">
                <Home className="h-3.5 w-3.5 shrink-0" />
                <span className="hidden sm:inline">THOÁT</span>
              </span>
            </button>
          )}

          <button
            ref={pauseHoldBoxRef}
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            title="Tạm dừng (P / Esc / Giữ ngón cái xuống 1s)"
            aria-label="Tạm dừng"
            className="arcade-press -skew-x-[10deg] relative overflow-hidden flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center bg-[#070f22] border-2 border-white/25 shadow-[3px_3px_0_#030612] text-[#e2f2ff] hover:border-[#00f0ff] hover:text-[#00f0ff] cursor-pointer"
          >
            <div
              ref={pauseHoldBarRef}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 origin-left will-change-transform bg-[#ff2e63]"
              style={{ transform: 'scaleX(0)' }}
            />
            <span className="relative z-10 skew-x-[10deg]">
              <Pause className="h-4 w-4" />
            </span>
          </button>
        </div>
      </div>

      {/* Right-Side Compact Mecha Reactor Energy Bar (10s Bất Tử — only for skins with skills) */}
      <div className="flex justify-end my-auto py-2">
        {hasSkills && (
        <button
          type="button"
          tabIndex={-1}
          data-testid="hud-energy-bar"
          disabled={!energyReady || invincibleActive}
          onPointerDown={(e) => {
            e.stopPropagation();
            e.preventDefault();
            if (energyReady && !invincibleActive) {
              onActivateInvincible();
            }
          }}
          onClick={(e) => {
            e.stopPropagation();
            e.currentTarget.blur();
          }}
          title={
            invincibleActive
              ? gearFive ? 'Gear 5 · Bật văng bẫy khi chạm. F đập bẹp, Q ném sét.'
                : hinokami ? 'Thế Giới Trong Suốt tự cắt bẫy gần. F thành Viên Vũ, Q triệu hồi Hỏa Long.'
                : equippedSkin.id === 'zenitsu' ? 'Cúi để lướt né, rồi bấm F phản kích. Hồi lượt né khi đáp đất.'
                : kurama ? 'Đuôi Chakra tự quật bẫy gần. F gọi Đại Ngọc Rasengan, Q bắn Bom Vĩ Thú.'
                : susanoo ? 'Giáp tự phá bẫy khi chạm. F vung Đại Kiếm, Q bắn Mũi Tên Indra.'
                : unlimitedVoid ? 'Vô Hạ Hạn giữ bẫy khựng lại. F đổi thành Hách, Q bắn Tử 200% ngay.'
                : equippedSkin.id === 'zoro' ? 'A Tu La phủ Haki. Cả ba đường kiếm đều quét rộng hơn.'
                : equippedSkin.id === 'saitama' ? 'Chế độ Nghiêm Túc mở rộng sóng áp lực của Q.'
                : equippedSkin.id === 'sukuna' ? 'Tự chém vật cản gần. F thành Trảm Giới, Q phóng Hỏa Ngục ngay.'
                : isMonarch ? 'Igris và Beru đang dọn đường. F gọi thêm hai phân thân, Q phóng tia của Tusk.'
                : ultraInstinct ? 'Tự né và phản đòn khi chạm bẫy. F dịch chuyển, Q phóng tia Vô Cực ngay.'
                : ackerman ? 'Tự chém bẫy trước mặt. F tung thêm bán nguyệt, Q quét toàn màn hình.'
                : creative ? 'Chạm bẫy để phá khối. F xóa vùng chọn, Q gọi TNT và sét.'
                : superStar ? 'Chạm là hất văng bẫy. F bắn ba cầu lửa, Q tung Mai Rùa Khổng Lồ.'
                  : `Đang kích hoạt ${formName}`
              : energyReady
                ? `Kích hoạt ${formName} (${formRange ?? `${formDuration}s`}) bằng phím B`
                : `Nhặt năng lượng (${energyOrbs}/5) để kích hoạt ${formName}`
          }
          aria-label={
            invincibleActive
              ? `Đang kích hoạt ${formName}`
              : energyReady
                ? `Kích hoạt ${formName} (phím B)`
                : `Thanh năng lượng ${energyOrbs} trên 5`
          }
          className={`pointer-events-auto arcade-cut-xs w-[62px] sm:w-[68px] px-1.5 py-2 border flex flex-col items-center gap-1 font-mono-num transition-all select-none ${
            invincibleActive
              ? 'bg-[#2a2104]/95 border-[#ffe600] shadow-[3px_3px_0_#040814] cursor-default'
              : energyReady
                ? 'bg-[#082b20]/95 border-[#ffe600] hover:bg-[#0e3f30] shadow-[3px_3px_0_#040814] cursor-pointer'
                : 'bg-[#060d1f]/82 border-[#2ceaa3]/35 cursor-default'
          }`}
        >
          <Shield
            className={`h-4 w-4 shrink-0 ${
              invincibleActive
                ? 'text-[#ffe600] fill-[#ffe600]/40'
                : energyReady
                  ? 'text-[#ffe600] fill-[#2ceaa3]/40'
                  : 'text-[#2ceaa3]'
            }`}
          />
          <span
            className={`text-[8.5px] sm:text-[9px] font-black tracking-[0.08em] leading-none text-center ${
              invincibleActive || energyReady ? 'text-[#ffe600]' : 'text-[#6ee7b7]'
            }`}
          >
            {invincibleActive ? formLabel : 'NĂNG LƯỢNG'}
          </span>

          {/* Vertical 5-cell hard-edged power core */}
          <div className="relative h-24 sm:h-32 w-5 bg-[#030712] border-2 border-white/25 overflow-hidden">
            <div
              ref={energyFillRef}
              className={`absolute inset-0 origin-bottom will-change-transform ${
                invincibleActive
                  ? 'bg-gradient-to-t from-[#f59e0b] via-[#ffe600] to-[#ffffff]'
                  : energyReady
                    ? 'bg-gradient-to-t from-[#059669] via-[#2ceaa3] to-[#ffe600]'
                    : 'bg-gradient-to-t from-[#059669] to-[#2ceaa3]'
              }`}
              style={{ transform: 'scaleY(0)' }}
            />
            {[20, 40, 60, 80].map((pct) => (
              <div
                key={pct}
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 h-[2px] bg-[#030712]"
                style={{ bottom: `${pct}%` }}
              />
            ))}
          </div>

          <span
            ref={energyTextRef}
            data-testid="hud-energy-text"
            className={`text-[11px] sm:text-xs font-black leading-none tabular-nums ${
              invincibleActive
                ? 'text-[#ffe600]'
                : energyReady
                  ? 'text-[#ffe600]'
                  : 'text-white'
            }`}
          >
            0%
          </span>

          <span
            className={`text-[8.5px] font-black leading-none tracking-tight whitespace-nowrap ${
              invincibleActive
                ? 'text-[#fde68a]'
                : energyReady
                  ? 'text-[#a7f3d0]'
                  : 'text-[#7c93b8]'
            }`}
          >
            {invincibleActive
              ? equippedSkin.id === 'zenitsu' ? '↓ NÉ · F CHÉM'
                : kurama ? 'ĐUÔI CHAKRA'
                : susanoo ? 'GIÁP SUSANOO'
                : unlimitedVoid ? 'VÔ HẠ HẠN'
                : equippedSkin.id === 'zoro' ? 'Q · HAKI'
                : equippedSkin.id === 'saitama' ? 'Q · SÓNG RỘNG'
                : equippedSkin.id === 'sukuna' ? 'F · Q CƯỜNG HÓA'
                : isMonarch ? 'IGRIS · BERU'
                : ultraInstinct ? 'NÉ · PHẢN ĐÒN'
                : ackerman ? 'TỰ CHÉM'
                : creative ? 'PHÁ KHỐI'
                : superStar ? 'HÚC BAY'
                : signature && !usesLegacyFireAndForm(equippedSkin.id) ? 'ĐANG DÙNG [B]' : '10S KHIÊN'
              : energyReady ? (formRange ? `[B] · ${formRange.toUpperCase()}` : 'BẤM [B]') : `${energyOrbs}/5 CỤC`}
          </span>
        </button>
        )}
      </div>

      {/* Bottom Row: Left Angular Ki Magazine + Kinetic Skill Triggers · Right AI Vision Dock */}
      <div className="flex items-end justify-between gap-2">
        <div className="flex flex-col gap-2">
          <div className="pointer-events-auto flex flex-wrap items-stretch gap-2">
            {hasSkills ? (
              <>
            {/* Ki Magazine Block */}
            <div
              data-testid="hud-ammo"
              aria-label={`Đạn Ki ${ammo} (không giới hạn)`}
              className={`arcade-cut-xs bg-[#060d1f]/94 border-2 px-3 py-1.5 flex flex-col justify-center gap-1 transition-colors ${
                hollowPurpleActive
                  ? 'border-[#e879f9]'
                  : ammo >= 5
                    ? 'border-[#c084fc]'
                    : ammo >= 3
                      ? 'border-[#00f0ff]'
                      : 'border-white/20'
              }`}
            >
              <div className="flex items-center justify-between gap-3 font-mono-num text-[10px] font-black tracking-[0.14em]">
                <span
                  className={
                    ammo >= 5 || hollowPurpleActive
                      ? 'text-[#e879f9]'
                      : ammo >= 3
                        ? 'text-[#00f0ff]'
                        : 'text-[#7c93b8]'
                  }
                >
                  ĐẠN KI
                </span>
                <span className="text-white tabular-nums flex items-center gap-1">
                  {isTraining ? (
                    <span className="text-[#2ceaa3] font-black text-xs leading-none">∞ VÔ HẠN</span>
                  ) : (
                    <>
                      {ammo}
                      {ammo > 6 ? (
                        <span className="text-[9px] text-[#ffe600]">+{ammo - 6}</span>
                      ) : (
                        <span className="text-[9px] text-[#64748b]">/∞</span>
                      )}
                    </>
                  )}
                </span>
              </div>

              {/* Two slanted 3-cell energy magazines */}
              <div className="flex items-center gap-1.5">
                {[0, 1].map((bank) => {
                  const bankReady = ammo >= (bank + 1) * 3;
                  const purpleReady = ammo >= 5;
                  return (
                    <div
                      key={bank}
                      className={`-skew-x-[14deg] flex items-center gap-1 px-1.5 py-0.5 border ${
                        purpleReady && bank === 1
                          ? 'border-[#c084fc] bg-[#2e1065]/90'
                          : bankReady
                            ? 'border-[#00f0ff] bg-[#0b2a4a]/90'
                            : 'border-white/15 bg-[#040916]'
                      }`}
                    >
                      {[0, 1, 2].map((slot) => {
                        const idx = bank * 3 + slot;
                        const filled = idx < ammo;
                        const isPurpleTier = purpleReady && idx < 5;
                        return (
                          <span
                            key={slot}
                            className={`h-2.5 w-3.5 sm:w-4 transition-all duration-150 ${
                              filled
                                ? isPurpleTier
                                  ? 'bg-[#f0abfc]'
                                  : bankReady
                                    ? 'bg-[#e0fbff]'
                                    : 'bg-[#00f0ff]'
                                : idx === 4
                                  ? 'bg-[#231942] border border-[#a855f7]/45'
                                  : 'bg-[#13203d]'
                            }`}
                          />
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* [F] Kinetic Skill Blade */}
            <button
              type="button"
              tabIndex={-1}
              data-testid="fire-kamehameha"
              disabled={ammo < 3 || kamehamehaActive || hollowPurpleActive}
              onPointerDown={(e) => {
                e.stopPropagation();
                e.preventDefault();
                if (ammo >= 3 && !kamehamehaActive && !hollowPurpleActive) {
                  onFireKamehameha();
                }
              }}
              onClick={(e) => {
                e.stopPropagation();
                e.currentTarget.blur();
              }}
              title={`Bắn ${beamFullName} (tốn 3 đạn · ${fireRange}) — Phím F / K / →`}
              aria-label={`Bắn ${beamFullName}`}
              className={`arcade-press arcade-cut-xs flex items-center gap-2 px-3.5 py-1.5 border-2 font-mono-num text-xs font-black tracking-wide ${
                kamehamehaActive
                  ? 'bg-white border-[#00f0ff] text-[#040814]'
                  : ammo >= 3 && !hollowPurpleActive
                    ? 'animate-arcade-cyan bg-[#00f0ff] hover:bg-[#5ef6ff] border-[#e0fbff] text-[#040814] cursor-pointer'
                    : 'bg-[#060d1f]/88 border-white/15 text-[#5b7196] cursor-not-allowed'
              }`}
            >
              <Zap
                className={`h-4 w-4 shrink-0 ${
                  (ammo >= 3 && !hollowPurpleActive) || kamehamehaActive ? 'fill-current' : ''
                }`}
              />
              <div className="flex flex-col items-start leading-none">
                <span className="text-[11px] sm:text-xs font-black whitespace-nowrap">
                  {kamehamehaActive
                    ? 'ĐANG BẮN!'
                    : isTraining
                      ? `${beamLabel} · ∞`
                      : ammo >= 3
                        ? `${beamLabel} ×${Math.floor(ammo / 3)}`
                        : beamLabel}
                </span>
                <span
                  className={`mt-0.5 text-[9.5px] font-bold whitespace-nowrap ${
                    (ammo >= 3 && !hollowPurpleActive) || kamehamehaActive
                      ? 'text-[#082f49]'
                      : 'text-[#5b7196]'
                  }`}
                >
                  {kamehamehaActive
                    ? fireRange
                    : ammo >= 3
                      ? `PHÍM F · ${fireRange}`
                      : `CẦN ${3 - ammo} ĐẠN`}
                </span>
              </div>
            </button>

            {/* [Q] Ultimate Trigger Blade */}
            <button
              type="button"
              tabIndex={-1}
              data-testid="fire-hollow-purple"
              disabled={ammo < 5 || kamehamehaActive || hollowPurpleActive}
              onPointerDown={(e) => {
                e.stopPropagation();
                e.preventDefault();
                if (ammo >= 5 && !kamehamehaActive && !hollowPurpleActive) {
                  onFireHollowPurple();
                }
              }}
              onClick={(e) => {
                e.stopPropagation();
                e.currentTarget.blur();
              }}
              title={`${orbFullName} (tốn 5 đạn · ${ultimateRange}) — Phím Q`}
              aria-label={`Bắn ${orbFullName} (phím Q)`}
              className={`arcade-press arcade-cut-xs relative overflow-hidden flex items-center gap-2 px-3.5 py-1.5 border-2 font-mono-num text-xs font-black tracking-wide ${
                hollowPurpleActive
                  ? 'bg-[#f5d0fe] border-white text-[#2e1065]'
                  : ammo >= 5 && !kamehamehaActive
                    ? 'animate-arcade-violet bg-[#9333ea] hover:bg-[#a855f7] border-[#f0abfc] text-white cursor-pointer'
                    : 'bg-[#0f091f]/88 border-[#a855f7]/25 text-[#6e5e8a] cursor-not-allowed'
              }`}
            >
              <Sparkles
                className={`h-4 w-4 shrink-0 ${
                  hollowPurpleActive
                    ? 'text-[#581c87]'
                    : ammo >= 5 && !kamehamehaActive
                      ? 'text-[#f5d0fe]'
                      : 'text-[#6e5e8a]'
                }`}
              />
              <div className="flex flex-col items-start leading-none">
                <span className="text-[11px] sm:text-xs font-black whitespace-nowrap tabular-nums">
                  {hollowPurpleActive
                    ? `${orbLabel}!`
                    : isTraining
                      ? `${orbLabel} · ∞`
                      : ammo >= 5
                        ? `${orbLabel} ×${Math.floor(ammo / 5)}`
                        : orbLabel}
                </span>
                <span
                  className={`mt-0.5 text-[9.5px] font-bold whitespace-nowrap ${
                    hollowPurpleActive
                      ? 'text-[#4c1d95]'
                      : ammo >= 5 && !kamehamehaActive
                        ? 'text-[#f3e8ff]'
                        : 'text-[#6e5e8a]'
                  }`}
                >
                  {hollowPurpleActive
                    ? ultimateRange
                    : ammo >= 5
                      ? `PHÍM Q · ${ultimateRange}`
                      : `PHÍM Q · CẦN ${5 - ammo}`}
                </span>
              </div>
            </button>
              </>
            ) : (
              isTraining && (
                <div className="arcade-cut-xs bg-[#060d1f]/90 border border-white/20 px-3 py-1.5 font-mono-num text-[11px] font-bold text-[#9fb3d1] flex items-center">
                  MẶC ĐỊNH // KHÔNG CÓ SKILL · CHỌN SKIN KHÁC ĐỂ TEST CHIÊU
                </div>
              )
            )}

            {isTraining && hasSkills && onSelectTrainingThumbMode && (
              <div
                data-testid="training-thumb-mode"
                onPointerDown={(e) => e.stopPropagation()}
                className="flex items-center bg-[#060d1f]/94 border-2 border-[#00f0ff]/55 overflow-hidden shrink-0"
                title="Chọn chiêu sẽ thi triển khi giơ 👍 (Ngón cái lên) trong Phòng Luyện Tập"
              >
                <span className="px-2 py-1.5 font-mono-num text-[10px] font-black text-[#7dd3fc] border-r border-white/15 whitespace-nowrap">
                  👍 CHIÊU
                </span>
                {(
                  [
                    { id: 'cycle', label: 'XOAY', hint: 'Xoay vòng tự động: F → Q → B (F/Q cường hóa khi biến hình)' },
                    { id: 'F', label: 'F', hint: 'Giơ 👍 luôn thi triển chiêu [F]' },
                    { id: 'Q', label: 'Q', hint: 'Giơ 👍 luôn thi triển đại chiêu [Q]' },
                    { id: 'B', label: 'B', hint: 'Giơ 👍 kích hoạt biến hình [B]' },
                  ] as const
                ).map((opt) => {
                  const active = trainingThumbMode === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      tabIndex={-1}
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        e.preventDefault();
                        onSelectTrainingThumbMode(opt.id);
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        e.currentTarget.blur();
                      }}
                      title={opt.hint}
                      className={`px-2 py-1.5 font-mono-num text-[10.5px] font-black uppercase cursor-pointer whitespace-nowrap transition-colors ${
                        active
                          ? 'bg-[#00f0ff] text-[#040814]'
                          : 'text-[#9fb3d1] hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            )}

            {isTraining && onSelectTrainingSkin && (
              <button
                type="button"
                tabIndex={-1}
                data-testid="toggle-training-skins"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  setSkinBarOpen((v) => !v);
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  e.currentTarget.blur();
                }}
                title={`Mở/ẩn thanh đổi nhanh ${VISIBLE_CUBE_SKINS.length} nhân vật để test skill`}
                className={`arcade-press arcade-cut-xs flex items-center gap-1.5 px-3 py-1.5 border-2 font-mono-num text-[11px] font-black cursor-pointer whitespace-nowrap ${
                  skinBarOpen
                    ? 'bg-[#082922] border-[#2ceaa3] text-[#2ceaa3]'
                    : 'bg-[#060d1f]/92 border-[#2ceaa3]/50 text-[#a7f3d0] hover:border-[#2ceaa3]'
                }`}
              >
                <Users className="h-3.5 w-3.5 shrink-0" />
                <span>ĐỔI SKIN</span>
                {skinBarOpen ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
              </button>
            )}
          </div>

          {/* Live instant 17-skin trial bar inside Phòng Luyện Tập */}
          {isTraining && onSelectTrainingSkin && skinBarOpen && (
            <div
              data-testid="training-skin-bar"
              onPointerDown={(e) => e.stopPropagation()}
              className="arcade-scroll pointer-events-auto max-w-[calc(100vw-24px)] sm:max-w-[760px] bg-[#050b1a]/94 border-2 border-[#2ceaa3]/55 px-2 py-1.5 flex items-center gap-1.5 overflow-x-auto"
            >
              {VISIBLE_CUBE_SKINS.map((sk) => {
                const active = sk.id === equippedSkin.id;
                const owned = unlockedSkinIds.includes(sk.id);
                return (
                  <button
                    key={sk.id}
                    type="button"
                    tabIndex={-1}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      e.preventDefault();
                      onSelectTrainingSkin(sk.id);
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      e.currentTarget.blur();
                    }}
                    title={
                      sk.skills
                        ? `${sk.name} — [F] ${sk.skills.beamName} · [Q] ${sk.skills.orbName}${owned ? '' : ' (Dùng thử miễn phí)'}`
                        : `${sk.name} — Nhân vật mặc định (chạy thuần túy, không có skill)`
                    }
                    className={`relative flex items-center gap-1.5 px-2 py-1 border text-[10.5px] font-bold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                      active
                        ? 'bg-[#0e362c] border-[#2ceaa3] text-white'
                        : 'bg-[#070f22] border-white/15 text-[#94a3b8] hover:border-[#2ceaa3]/65 hover:text-white'
                    }`}
                  >
                    <CubeSkinPreview skin={sk} size={20} pose="idle" />
                    <span>{sk.name}</span>
                    {!owned && <Lock className="h-2.5 w-2.5 text-[#ffe600] shrink-0" />}
                  </button>
                );
              })}
            </div>
          )}

          <div className="hidden sm:block text-[10.5px] font-mono-num text-[#cbd5e1]/85 hud-stroke">
            {isTraining
              ? hasSkills
                ? `PHÒNG LUYỆN BẤT TỬ // 👍 (${trainingThumbMode === 'cycle' ? 'XOAY F→Q→B' : `CHIÊU ${trainingThumbMode}`}) · F: ${beamFullName} (∞) · Q: ${orbFullName} (∞) · B: ${formLabel} ${formRange ?? `${formDuration}s`} (∞)`
                : `PHÒNG LUYỆN // NHÂN VẬT MẶC ĐỊNH CHƯA CÓ SKILL · CHỌN SKIN PHÍA TRÊN ĐỂ TEST CHIÊU · SPACE: Nhảy · ↓: Lép · P: Dừng`
              : aiReady
                ? hasSkills
                  ? `AI ${controlHand === 'Left' ? 'TAY TRÁI' : 'TAY PHẢI'} // 1 ngón: Nhảy · 2 ngón: Nhảy đôi · Xòe: Lép · 👍 Chiêu ưu tiên B → Q → F`
                  : `AI ${controlHand === 'Left' ? 'TAY TRÁI' : 'TAY PHẢI'} // 1 ngón: Nhảy · 2 ngón: Nhảy đôi · Xòe: Lép · P: Dừng (Mở khóa skin để có Skill)`
                : hasSkills
                  ? `SPACE/↑: Nhảy · W/SHIFT: Nhảy đôi · ↓/S: Lép · F: ${beamFullName} · Q: ${orbFullName} · B: ${formLabel} ${formRange ?? `${formDuration}s`} · P: Dừng`
                  : `SPACE/↑: Nhảy · W/SHIFT: Nhảy đôi · ↓/S: Lép · P: Dừng · (Mở khóa nhân vật trong Cửa Hàng để dùng Skill)`}
          </div>
        </div>

        {cameraActive && (
          <LiveAIDock
            cameraStage={cameraStage}
            controlHand={controlHand}
            aiDockExpanded={aiDockExpanded}
            onSelectControlHand={onSelectControlHand}
            onToggleAIDock={onToggleAIDock}
          />
        )}
      </div>
    </div>
  );
});
