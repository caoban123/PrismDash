import { useEffect, useRef, useState } from 'react';
import { Camera, CameraOff, Check, Cpu, ExternalLink, Hand, X } from 'lucide-react';
import { drawLiveCameraWithSkeleton, getActionAccentColor } from '../game/handOverlay';
import { GESTURE_CLASS_NAMES } from '../game/gestureController';
import {
  gestureBrainEngine,
  type CameraDeviceInfo,
  type CameraErrorInfo,
  type CameraStage,
  type ControlHand,
} from '../game/robustGestureBrain';
import type { GestureActionCode, GestureBrainState } from '../game/types';

interface AILabModalProps {
  cameraStage: CameraStage;
  controlHand: ControlHand;
  aiError: CameraErrorInfo | null;
  cameras: CameraDeviceInfo[];
  selectedCameraId: string;
  continuousJumpHold: boolean;
  continuousDoubleJumpHold: boolean;
  continuousSkillHold: boolean;
  onToggleCamera: () => void;
  onSelectCamera: (deviceId: string) => void;
  onSelectControlHand: (hand: ControlHand) => void;
  onToggleContinuousJump: (enabled: boolean) => void;
  onToggleContinuousDoubleJump: (enabled: boolean) => void;
  onToggleContinuousSkill: (enabled: boolean) => void;
  onClose: () => void;
}

export function AILabModal({
  cameraStage,
  controlHand,
  aiError,
  cameras,
  selectedCameraId,
  continuousJumpHold,
  continuousDoubleJumpHold,
  continuousSkillHold,
  onToggleCamera,
  onSelectCamera,
  onSelectControlHand,
  onToggleContinuousJump,
  onToggleContinuousDoubleJump,
  onToggleContinuousSkill,
  onClose,
}: AILabModalProps) {
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [simulatedIndex, setSimulatedIndex] = useState<number | null>(null);
  const [gestureSnapshot, setGestureSnapshot] = useState<GestureBrainState | null>(() => {
    const cur = gestureBrainEngine.getState();
    return cur.ready ? { ...cur, probabilities: [...cur.probabilities] } : null;
  });

  const cameraActive = cameraStage === 'loading_ai' || cameraStage === 'ready';
  const aiReady = cameraStage === 'ready';
  const aiBusy = cameraStage === 'requesting_camera' || cameraStage === 'loading_ai';

  useEffect(() => {
    if (!cameraActive) {
      setGestureSnapshot(null);
      return;
    }
    let lastUi = 0;
    let lastAction: GestureActionCode = gestureBrainEngine.getState().action ?? 0;
    return gestureBrainEngine.subscribe((st) => {
      const now = performance.now();
      const actionChanged = st.action !== lastAction;
      if (!actionChanged && now - lastUi < 35) return;
      lastAction = st.action;
      lastUi = now;
      if (previewCanvasRef.current) {
        drawLiveCameraWithSkeleton(previewCanvasRef.current, st.landmarks, st.action);
      }
      setGestureSnapshot({
        ...st,
        probabilities: st.probabilities ? [...st.probabilities] : [],
      });
    });
  }, [cameraActive]);

  useEffect(() => {
    if (cameraStage !== 'loading_ai') return;
    const id = window.setInterval(() => {
      const target = previewCanvasRef.current;
      if (target) {
        const st = gestureBrainEngine.getState();
        drawLiveCameraWithSkeleton(target, st.landmarks, st.action);
      }
    }, 90);
    return () => window.clearInterval(id);
  }, [cameraStage]);

  const effectiveClassIndex = aiReady
    ? gestureSnapshot?.handFound
      ? gestureSnapshot.classIndex
      : -1
    : simulatedIndex ?? -1;

  const effectiveAction: GestureActionCode = aiReady
    ? gestureSnapshot?.action ?? 0
    : simulatedIndex !== null && simulatedIndex >= 0 && simulatedIndex <= 5
      ? (simulatedIndex as GestureActionCode)
      : 0;

  const effectiveProbs = aiReady
    ? gestureSnapshot?.probabilities?.length === 6
      ? gestureSnapshot.probabilities
      : [0, 0, 0, 0, 0, 0]
    : simulatedIndex !== null
      ? [0, 1, 2, 3, 4, 5].map((i) => (i === simulatedIndex ? 0.96 : 0.008))
      : [0, 0, 0, 0, 0, 0];

  const ACTION_META: Record<GestureActionCode, { label: string; color: string; desc: string }> = {
    0: {
      label: 'CHẠY BÌNH THƯỜNG (run)',
      color: '#2ceaa3',
      desc: 'Tay thả lỏng hoặc nắm tay — chạy bình thường trên đường đua',
    },
    1: {
      label: 'NHẢY 1 LẦN (jump)',
      color: '#00f0ff',
      desc: '1 ngón trỏ — nhảy qua gai đơn, bệ khối & vòng năng lượng',
    },
    2: {
      label: 'NHẢY 2 LẦN (double_jump)',
      color: '#ffe600',
      desc: '2 ngón chữ V — nhảy đôi 2 nhịp cao vượt tháp gai lớn & hố rộng',
    },
    3: {
      label: 'LÉP XUỐNG (duck)',
      color: '#e85cff',
      desc: 'Xòe cả bàn tay — ép khối thấp 1/2 để chui dưới tia laser thấp, hoặc hạ nhanh trên không',
    },
    4: {
      label: 'TẠM DỪNG (pause)',
      color: '#ff2e63',
      desc: 'Ngón cái chỉ xuống — giữ khoảng 1 giây trong lúc đang chơi để tạm dừng',
    },
    5: {
      label: 'ĐẠI CHIÊU [Q] / TIẾP TỤC',
      color: '#a3e635',
      desc: 'Ngón cái chỉ lên — khi đang chơi (đủ 5 đạn): tung Đại chiêu [Q] 60m; khi tạm dừng/thua: giữ 1s để tiếp tục',
    },
  };

  const actionMeta = ACTION_META[effectiveAction] ?? ACTION_META[0];

  const buttonText =
    cameraStage === 'requesting_camera'
      ? 'ĐANG MỞ WEBCAM...'
      : cameraStage === 'loading_ai'
        ? 'WEBCAM ĐÃ BẬT · ĐANG TẢI AI...'
        : aiReady
          ? 'TẮT WEBCAM AI'
          : 'BẬT WEBCAM AI';

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#030612]/84 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Phòng kiểm tra bộ não AI cử chỉ tay"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="arcade-frame-cyan w-full max-w-3xl max-h-[92vh] flex flex-col"
      >
        <div className="arcade-cut arcade-surface border-2 border-[#00f0ff] overflow-hidden flex flex-col max-h-[92vh]">
          {/* Header Bar */}
          <div className="flex items-center justify-between bg-[#050a18] border-b-2 border-[#00f0ff]/45 px-4 py-3 gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center bg-[#00f0ff] text-[#040814]">
                <Cpu className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h2 className="font-display text-lg font-black uppercase tracking-tight text-white leading-tight truncate">
                  DIAGNOSTIC // GESTURENET AI
                </h2>
                <p className="text-[11px] font-mono-num text-[#7dd3fc] truncate">
                  MediaPipe 21 điểm {controlHand === 'Left' ? 'tay trái (đảo ảnh)' : 'tay phải'} → MLP 6 lớp · Phản hồi 1 khung hình
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng phòng kiểm tra AI"
              className="arcade-press flex h-9 w-9 shrink-0 items-center justify-center bg-[#091229] border-2 border-white/25 text-[#cbd5e1] hover:border-[#ff2e63] hover:text-[#ff2e63] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Body */}
          <div className="arcade-scroll p-4 sm:p-5 overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Left: Live Mirrored Webcam + Corner Reticles */}
            <div className="flex flex-col gap-3">
              <div className="relative aspect-[4/3] w-full bg-[#040814] border-2 border-white/20 overflow-hidden flex items-center justify-center">
                <span aria-hidden="true" className="pointer-events-none absolute left-2 top-2 h-4 w-4 border-l-2 border-t-2 border-[#00f0ff]" />
                <span aria-hidden="true" className="pointer-events-none absolute right-2 top-2 h-4 w-4 border-r-2 border-t-2 border-[#00f0ff]" />
                <span aria-hidden="true" className="pointer-events-none absolute left-2 bottom-2 h-4 w-4 border-l-2 border-b-2 border-[#00f0ff]" />
                <span aria-hidden="true" className="pointer-events-none absolute right-2 bottom-2 h-4 w-4 border-r-2 border-b-2 border-[#00f0ff]" />

                {cameraActive ? (
                  <canvas
                    ref={previewCanvasRef}
                    width={480}
                    height={360}
                    className="h-full w-full block"
                  />
                ) : (
                  <div className="text-center px-6">
                    <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center bg-[#0b1836] border-2 border-[#00f0ff]/60">
                      <Hand className="h-6 w-6 text-[#00f0ff]" />
                    </div>
                    <p className="font-display text-sm font-black uppercase tracking-wide text-white">
                      WEBCAM AI CHƯA BẬT
                    </p>
                    <p className="mt-1 text-xs text-[#94a3b8] leading-relaxed">
                      Bấm nút bên dưới để mở webcam nhận diện{' '}
                      {controlHand === 'Left' ? 'bàn tay trái (đảo ảnh)' : 'bàn tay phải'}, hoặc bấm 6 nút mô phỏng bên phải.
                    </p>
                  </div>
                )}

                {cameraActive && (
                  <div
                    className="absolute top-2.5 left-2.5 px-2.5 py-0.5 text-[10.5px] font-mono-num font-black uppercase bg-[#040814]/92 border-l-4 border"
                    style={{
                      borderColor:
                        cameraStage === 'loading_ai'
                          ? '#ffe600'
                          : getActionAccentColor(effectiveAction),
                      color:
                        cameraStage === 'loading_ai'
                          ? '#ffe600'
                          : getActionAccentColor(effectiveAction),
                    }}
                  >
                    {cameraStage === 'loading_ai'
                      ? 'ĐANG TẢI MODEL...'
                      : gestureSnapshot?.handFound
                        ? controlHand === 'Left'
                          ? 'LOCKED // TAY TRÁI'
                          : 'LOCKED // TAY PHẢI'
                        : controlHand === 'Left'
                          ? 'CHỜ TAY TRÁI'
                          : 'CHỜ TAY PHẢI'}
                  </div>
                )}
              </div>

              {/* Right / Left Hand Mode Switcher */}
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-[11px] font-mono-num uppercase tracking-[0.12em] text-[#7c93b8]">
                  <span>TAY ĐIỀU KHIỂN</span>
                  <span className="text-[#00f0ff] normal-case tracking-normal font-bold">
                    {controlHand === 'Left' ? 'Đảo ảnh AI' : 'Chế độ gốc'}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onSelectControlHand('Right')}
                    className={`arcade-press py-2 px-3 text-xs font-mono-num font-extrabold uppercase border-2 cursor-pointer whitespace-nowrap ${
                      controlHand === 'Right'
                        ? 'bg-[#0f2954] border-[#00f0ff] text-white'
                        : 'bg-[#050b19] border-white/15 text-[#8ea3c4] hover:border-white/35 hover:text-white'
                    }`}
                  >
                    Tay phải
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectControlHand('Left')}
                    className={`arcade-press py-2 px-3 text-xs font-mono-num font-extrabold uppercase border-2 cursor-pointer whitespace-nowrap ${
                      controlHand === 'Left'
                        ? 'bg-[#0f2954] border-[#00f0ff] text-white'
                        : 'bg-[#050b19] border-white/15 text-[#8ea3c4] hover:border-white/35 hover:text-white'
                    }`}
                  >
                    Tay trái (Đảo)
                  </button>
                </div>
              </div>

              {cameras.length > 1 && (
                <div className="flex flex-col gap-1">
                  <label
                    htmlFor="camera-device-select"
                    className="font-mono-num text-[11px] uppercase tracking-[0.12em] text-[#7c93b8]"
                  >
                    THIẾT BỊ WEBCAM ({cameras.length})
                  </label>
                  <select
                    id="camera-device-select"
                    value={selectedCameraId}
                    onChange={(e) => onSelectCamera(e.target.value)}
                    className="bg-[#050b19] border-2 border-white/20 text-xs text-white px-2.5 py-2 outline-none focus:border-[#00f0ff]"
                  >
                    {cameras.map((cam) => (
                      <option key={cam.deviceId} value={cam.deviceId}>
                        {cam.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <button
                type="button"
                onClick={onToggleCamera}
                disabled={aiBusy}
                className={`arcade-press arcade-cut-sm flex items-center justify-center gap-2 py-2.5 px-4 font-display font-black text-sm tracking-wider border-2 cursor-pointer ${
                  aiReady
                    ? 'bg-[#2a0918] border-[#ff2e63] text-[#ff8da8] hover:bg-[#3e0e25]'
                    : 'bg-[#00f0ff] border-[#e0fbff] text-[#040814] hover:bg-[#5ef6ff] shadow-[3px_3px_0_#ffe600]'
                } disabled:opacity-60`}
              >
                {aiReady ? <CameraOff className="h-4 w-4" /> : <Camera className="h-4 w-4" />}
                {buttonText}
              </button>

              {aiError && (
                <div className="text-xs bg-[#260918] border-l-4 border-[#ff2e63] px-3 py-2 text-[#ffd6e0] space-y-1">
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

            {/* Right: 6-Class Softmax Readout + Mechanical Hold Toggles */}
            <div className="flex flex-col justify-between gap-3.5">
              <div
                className="p-3 bg-[#050b19] border-2 border-l-4"
                style={{ borderColor: `${actionMeta.color}66`, borderLeftColor: actionMeta.color }}
              >
                <div className="text-[10px] font-mono-num font-bold uppercase tracking-[0.16em] text-[#7c93b8]">
                  OUTPUT // HÀNH ĐỘNG ĐÃ LỌC NHIỄU
                </div>
                <div
                  className="mt-0.5 font-display text-lg font-black uppercase"
                  style={{ color: actionMeta.color }}
                >
                  {actionMeta.label}
                </div>
                <div className="mt-0.5 text-xs text-[#cbd5e1]">{actionMeta.desc}</div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-mono-num font-bold text-[#7c93b8]">
                  <span>SOFTMAX // 6 LỚP CỬ CHỈ</span>
                  {!aiReady && <span className="text-[#ffe600]">BẤM ĐỂ MÔ PHỎNG</span>}
                </div>

                {GESTURE_CLASS_NAMES.map((name, idx) => {
                  const pct = Math.round((effectiveProbs[idx] ?? 0) * 100);
                  const active = effectiveClassIndex === idx;
                  const barColor = getActionAccentColor(idx as GestureActionCode);
                  const mappingList = [
                    '→ Chạy',
                    '→ Nhảy 1 lần',
                    '→ Nhảy 2 lần',
                    '→ Lép xuống',
                    '→ Tạm dừng (1s)',
                    '→ Chiêu Q / tiếp tục',
                  ];
                  const mappingText = mappingList[idx] ?? '→ Chạy';
                  return (
                    <button
                      key={name}
                      type="button"
                      onClick={() => {
                        if (!aiReady) setSimulatedIndex(idx);
                      }}
                      className={`w-full text-left px-2.5 py-1.5 border transition-colors ${
                        active
                          ? 'bg-[#10254a] border-[#00f0ff]'
                          : 'bg-[#050b19] border-white/12 hover:border-white/35'
                      } ${!aiReady ? 'cursor-pointer' : 'cursor-default'}`}
                    >
                      <div className="flex items-center justify-between text-xs font-mono-num">
                        <span className="font-bold text-white">
                          {name} <span className="text-[#7c93b8] font-normal">{mappingText}</span>
                        </span>
                        <span className="font-black tabular-nums" style={{ color: barColor }}>
                          {pct}%
                        </span>
                      </div>
                      <div className="mt-1 h-1.5 w-full bg-[#0e1b38] overflow-hidden">
                        <div
                          className="h-full transition-[width] duration-100"
                          style={{ width: `${pct}%`, backgroundColor: barColor }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="space-y-1.5">
                <div className="text-[10.5px] font-mono-num font-black uppercase tracking-[0.14em] text-[#7c93b8]">
                  AUTO-HOLD // GIỮ CỬ CHỈ LIÊN TIẾP
                </div>

                <button
                  type="button"
                  onClick={() => onToggleContinuousJump(!continuousJumpHold)}
                  className="w-full flex items-start gap-2.5 p-2 bg-[#050b19] border border-white/15 hover:border-[#00f0ff] text-left cursor-pointer"
                >
                  <span
                    className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center border-2 ${
                      continuousJumpHold
                        ? 'bg-[#00f0ff] border-[#00f0ff] text-[#040814]'
                        : 'border-white/35 text-transparent'
                    }`}
                  >
                    <Check className="h-3 w-3 stroke-[3]" />
                  </span>
                  <span className="text-xs leading-snug text-[#cbd5e1]">
                    <strong className="text-white block">Giữ 1 ngón để nhảy liên tiếp</strong>
                    Giữ nguyên 1 ngón sẽ tự nhảy tiếp ngay khi chạm đất.
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onToggleContinuousDoubleJump(!continuousDoubleJumpHold)}
                  className="w-full flex items-start gap-2.5 p-2 bg-[#050b19] border border-white/15 hover:border-[#ffe600] text-left cursor-pointer"
                >
                  <span
                    className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center border-2 ${
                      continuousDoubleJumpHold
                        ? 'bg-[#ffe600] border-[#ffe600] text-[#040814]'
                        : 'border-white/35 text-transparent'
                    }`}
                  >
                    <Check className="h-3 w-3 stroke-[3]" />
                  </span>
                  <span className="text-xs leading-snug text-[#cbd5e1]">
                    <strong className="text-white block">Giữ 2 ngón để nhảy đôi liên tiếp</strong>
                    Giữ nguyên 2 ngón sẽ tự nhảy 2 lần liên tục mỗi khi chạm đất.
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onToggleContinuousSkill(!continuousSkillHold)}
                  className="w-full flex items-start gap-2.5 p-2 bg-[#050b19] border border-white/15 hover:border-[#a3e635] text-left cursor-pointer"
                >
                  <span
                    className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center border-2 ${
                      continuousSkillHold
                        ? 'bg-[#a3e635] border-[#a3e635] text-[#040814]'
                        : 'border-white/35 text-transparent'
                    }`}
                  >
                    <Check className="h-3 w-3 stroke-[3]" />
                  </span>
                  <span className="text-xs leading-snug text-[#cbd5e1]">
                    <strong className="text-white block">Giữ ngón cái lên để tung Đại chiêu [Q] liên tiếp</strong>
                    Giữ ngón cái lên khi đang chơi sẽ tự tung chiêu [Q] tiếp khi đủ 5 đạn.
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
