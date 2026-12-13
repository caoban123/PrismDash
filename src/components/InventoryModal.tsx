import { useMemo, useState } from 'react';
import { Backpack, Check, Coins, Lock, Shield, ShoppingBag, X } from 'lucide-react';
import { VISIBLE_CUBE_SKINS } from '../game/levels';
import type { PixelAnimState } from '../game/pixelCharacter';
import type { CubeSkin, SkinRarity } from '../game/types';
import { CubeSkinPreview } from './CubeSkinPreview';

interface InventoryModalProps {
  walletCoins: number;
  unlockedSkinIds: string[];
  selectedSkinId: string;
  onSelectSkin: (id: string) => void;
  onBuySkin: (skin: CubeSkin) => boolean;
  onClose: () => void;
}

const RARITY_ACCENT: Record<SkinRarity, { bar: string; tagBg: string; tagText: string; text: string }> = {
  'Mặc định': { bar: '#2ceaa3', tagBg: 'bg-[#2ceaa3]', tagText: 'text-[#040814]', text: 'text-[#2ceaa3]' },
  'Phổ thông': { bar: '#38bdf8', tagBg: 'bg-[#38bdf8]', tagText: 'text-[#040814]', text: 'text-[#38bdf8]' },
  'Hiếm': { bar: '#00f0ff', tagBg: 'bg-[#00f0ff]', tagText: 'text-[#040814]', text: 'text-[#00f0ff]' },
  'Sử thi': { bar: '#c084fc', tagBg: 'bg-[#c084fc]', tagText: 'text-[#080414]', text: 'text-[#d8b4fe]' },
  'Huyền thoại': { bar: '#ffe600', tagBg: 'bg-[#ffe600]', tagText: 'text-[#050814]', text: 'text-[#ffe600]' },
};

const POSE_OPTIONS: Array<{ id: PixelAnimState; label: string }> = [
  { id: 'run', label: 'Chạy' },
  { id: 'jump_up', label: 'Nhảy' },
  { id: 'duck', label: 'Lép' },
  { id: 'cast', label: 'Tung chiêu' },
  { id: 'idle', label: 'Đứng' },
];

export function InventoryModal({
  walletCoins,
  unlockedSkinIds,
  selectedSkinId,
  onSelectSkin,
  onBuySkin,
  onClose,
}: InventoryModalProps) {
  const [previewSkinId, setPreviewSkinId] = useState<string>(selectedSkinId);
  const [pose, setPose] = useState<PixelAnimState>('run');
  const [previewForm, setPreviewForm] = useState<boolean>(false);
  const [justBoughtId, setJustBoughtId] = useState<string | null>(null);

  const unlockedSet = useMemo(() => new Set(unlockedSkinIds), [unlockedSkinIds]);
  const ownedSkins = useMemo(
    () => VISIBLE_CUBE_SKINS.filter((s) => unlockedSet.has(s.id)),
    [unlockedSet]
  );
  const shopSkins = useMemo(
    () => VISIBLE_CUBE_SKINS.filter((s) => !unlockedSet.has(s.id)),
    [unlockedSet]
  );

  const previewSkin =
    VISIBLE_CUBE_SKINS.find((s) => s.id === previewSkinId) ??
    VISIBLE_CUBE_SKINS.find((s) => s.id === selectedSkinId) ??
    VISIBLE_CUBE_SKINS[0];
  const previewRarity = RARITY_ACCENT[previewSkin.rarity] ?? RARITY_ACCENT['Mặc định'];
  const previewOwned = unlockedSet.has(previewSkin.id);
  const previewEquipped = previewSkin.id === selectedSkinId;
  const canAffordPreview = walletCoins >= previewSkin.price;

  const handlePurchase = (skin: CubeSkin) => {
    const ok = onBuySkin(skin);
    if (ok) {
      setPreviewSkinId(skin.id);
      setJustBoughtId(skin.id);
      window.setTimeout(() => {
        setJustBoughtId((cur) => (cur === skin.id ? null : cur));
      }, 1500);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#030612]/86 p-2.5 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Túi đồ và cửa hàng skin nhân vật"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="arcade-frame-cyan w-full max-w-6xl max-h-[92vh] flex flex-col"
      >
        <div className="arcade-cut arcade-surface border-2 border-[#00f0ff] flex flex-col max-h-[92vh] overflow-hidden">
          {/* Header Bar */}
          <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3 bg-[#050a18] border-b-2 border-[#00f0ff]/45">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center bg-[#00f0ff] text-[#040814]">
                <Backpack className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h2 className="font-display text-lg sm:text-xl font-black uppercase tracking-tight text-white leading-tight truncate">
                  ARMORY // TÚI ĐỒ &amp; CỬA HÀNG NHÂN VẬT
                </h2>
                <p className="font-mono-num text-[11px] text-[#7dd3fc] tabular-nums truncate">
                  ĐÃ MỞ KHÓA {ownedSkins.length}/{VISIBLE_CUBE_SKINS.length} FIGHTER · NHẶT XU ĐỂ MỞ KHÓA NHÂN VẬT ANIME
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <div
                data-testid="inventory-wallet"
                className="-skew-x-[12deg] flex items-center bg-[#1b1607] border-2 border-[#ffe600] px-3 py-1 font-mono-num text-sm font-black text-[#ffe600] tabular-nums"
              >
                <span className="skew-x-[12deg] flex items-center gap-1.5">
                  <Coins className="h-4 w-4 shrink-0" />
                  <span>{walletCoins} XU</span>
                </span>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Đóng túi đồ"
                className="arcade-press flex h-9 w-9 items-center justify-center bg-[#091229] border-2 border-white/25 hover:border-[#ff2e63] text-[#cbd5e1] hover:text-[#ff2e63] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Fighter Showcase Stage (Fighting-Game Select Header) */}
          <div className="px-4 sm:px-6 py-4 bg-[#040916] border-b-2 border-white/12 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <div
                className={`relative flex h-[98px] w-[108px] shrink-0 flex-col items-center justify-end bg-[#070f24] border-2 pb-2 overflow-hidden ${
                  previewSkin.skills && previewForm
                    ? 'border-[#ffe600] shadow-[4px_4px_0_rgba(255,230,0,0.45)]'
                    : 'border-white/25'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="absolute left-0 top-0 bottom-0 w-1.5"
                  style={{ backgroundColor: previewRarity.bar }}
                />
                <span aria-hidden="true" className="absolute right-1.5 top-1.5 h-2.5 w-2.5 border-r-2 border-t-2 border-[#00f0ff]" />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-2.5 bg-[#0e2046] border-t-2 border-[#00f0ff]/60"
                />
                <div className="relative z-10 flex items-center justify-center">
                  <CubeSkinPreview
                    skin={previewSkin}
                    size={50}
                    pose={pose}
                    invincible={Boolean(previewSkin.skills && previewForm)}
                    animated
                  />
                </div>
              </div>

              <div className="min-w-0 flex-1">
                <div className="font-mono-num text-[11px] font-bold tracking-wide flex flex-wrap items-center gap-2">
                  <span
                    className={`-skew-x-[12deg] inline-block px-2 py-0.5 text-[10px] font-black uppercase ${previewRarity.tagBg} ${previewRarity.tagText}`}
                  >
                    <span className="inline-block skew-x-[12deg]">{previewSkin.rarity}</span>
                  </span>
                  <span className="text-[#00f0ff] uppercase">{previewSkin.subtitle}</span>
                  <span className="text-white/25" aria-hidden="true">//</span>
                  <span className="text-[#ffe600] tabular-nums font-extrabold">
                    {previewOwned
                      ? previewEquipped
                        ? 'ĐANG TRANG BỊ'
                        : 'ĐÃ SỞ HỮU'
                      : `${previewSkin.price} XU`}
                  </span>
                </div>
                <h3 className="mt-1 font-display text-xl sm:text-2xl font-black uppercase tracking-tight text-white truncate">
                  {previewSkin.name}
                </h3>
                <p className="text-xs sm:text-sm text-[#cbd5e1]/85 line-clamp-2 max-w-2xl">
                  {previewSkin.description}
                </p>

                {/* Sharp Angular Pose Switcher */}
                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                  {POSE_OPTIONS.map((opt) => {
                    const active = pose === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setPose(opt.id)}
                        className={`px-2.5 py-1 text-[10.5px] font-mono-num font-black uppercase border cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                          active
                            ? 'bg-[#00f0ff] border-[#00f0ff] text-[#040814]'
                            : 'bg-[#070f22] border-white/20 text-[#94a3b8] hover:border-[#00f0ff] hover:text-white'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                  {previewSkin.skills && (
                    <button
                      type="button"
                      onClick={() => setPreviewForm((v) => !v)}
                      className={`flex items-center gap-1 px-2.5 py-1 text-[10.5px] font-mono-num font-black uppercase border cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                        previewForm
                          ? 'bg-[#ffe600] border-[#ffe600] text-[#040814]'
                          : 'bg-[#070f22] border-white/20 text-[#94a3b8] hover:border-[#ffe600] hover:text-[#ffe600]'
                      }`}
                    >
                      <Shield className="h-3 w-3" />
                      {`Dạng ${previewSkin.skills.formShort}`}
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="flex md:flex-col items-center md:items-end justify-between gap-2 shrink-0">
              {previewOwned ? (
                <button
                  type="button"
                  disabled={previewEquipped}
                  onClick={() => onSelectSkin(previewSkin.id)}
                  className={`arcade-press arcade-cut-xs flex items-center justify-center gap-2 px-5 py-2.5 font-display text-sm font-black uppercase tracking-wider whitespace-nowrap shrink-0 border-2 ${
                    previewEquipped
                      ? 'bg-[#082922] border-[#2ceaa3] text-[#2ceaa3] cursor-default'
                      : 'bg-[#00f0ff] hover:bg-[#5ef6ff] border-[#e0fbff] text-[#040814] shadow-[3px_3px_0_#ffe600] cursor-pointer'
                  }`}
                >
                  <Check className="h-4 w-4" />
                  {justBoughtId === previewSkin.id
                    ? 'ĐÃ MỞ KHÓA!'
                    : previewEquipped
                      ? 'ĐANG TRANG BỊ'
                      : 'TRANG BỊ NGAY'}
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!canAffordPreview}
                  onClick={() => handlePurchase(previewSkin)}
                  className={`arcade-press arcade-cut-xs flex items-center justify-center gap-2 px-5 py-2.5 font-display text-sm font-black uppercase tracking-wider whitespace-nowrap shrink-0 tabular-nums border-2 ${
                    canAffordPreview
                      ? 'bg-[#ffe600] hover:bg-[#fff05a] border-white text-[#040814] shadow-[3px_3px_0_#00f0ff] cursor-pointer'
                      : 'bg-[#0b1326] border-white/15 text-[#64748b] cursor-not-allowed'
                  }`}
                >
                  {canAffordPreview ? (
                    <>
                      <ShoppingBag className="h-4 w-4" />
                      MỞ KHÓA ({previewSkin.price})
                    </>
                  ) : (
                    <>
                      <Lock className="h-4 w-4" />
                      THIẾU {previewSkin.price - walletCoins} XU
                    </>
                  )}
                </button>
              )}
            </div>
          </div>

          {/* Scrollable Body */}
          <div className="arcade-scroll flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-6">
            {/* Owned Bag */}
            <section aria-label="Skin đã sở hữu">
              <div className="flex items-center justify-between mb-3 border-b border-white/12 pb-1.5">
                <h3 className="font-mono-num text-xs font-black uppercase tracking-[0.16em] text-[#00f0ff]">
                  01 // SKIN ĐÃ SỞ HỮU
                </h3>
                <span className="font-mono-num text-xs text-[#7c93b8] tabular-nums">
                  {ownedSkins.length} UNIT
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {ownedSkins.map((skin) => {
                  const isEquipped = skin.id === selectedSkinId;
                  const isPreviewing = skin.id === previewSkin.id;
                  const rAcc = RARITY_ACCENT[skin.rarity] ?? RARITY_ACCENT['Mặc định'];
                  return (
                    <div
                      key={skin.id}
                      data-testid={`owned-skin-${skin.id}`}
                      onClick={() => setPreviewSkinId(skin.id)}
                      className={`arcade-cut-sm relative flex flex-col justify-between p-4 pl-5 border-2 cursor-pointer transition-colors ${
                        isEquipped
                          ? 'bg-[#0b2042] border-[#00f0ff]'
                          : isPreviewing
                            ? 'bg-[#0a1733] border-white/45'
                            : 'bg-[#060d1f] border-white/15 hover:border-[#00f0ff]/60'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="absolute left-0 top-0 bottom-0 w-1.5"
                        style={{ backgroundColor: rAcc.bar }}
                      />
                      <div>
                        <div className="flex items-center gap-3.5">
                          <div className="relative flex h-[62px] w-[62px] shrink-0 items-center justify-center bg-[#040915] border-2 border-white/15 overflow-hidden">
                            <CubeSkinPreview
                              skin={skin}
                              size={36}
                              pose={isEquipped ? 'run' : 'idle'}
                              animated={isEquipped}
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="font-display text-base font-black uppercase text-white truncate">
                              {skin.name}
                            </div>
                            <div className="mt-0.5 font-mono-num text-[11px] font-bold text-[#38bdf8] truncate">
                              {skin.subtitle}
                            </div>
                          </div>
                        </div>

                        <p className="mt-3 text-xs leading-relaxed text-[#cbd5e1]">
                          {skin.description}
                        </p>

                        {skin.skills ? (
                          <div className="mt-3 bg-[#040814] border border-white/12 px-2.5 py-2 space-y-1 font-mono-num text-[11px]">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[#647a9e] font-bold">[F]</span>
                              <span className="font-bold truncate" style={{ color: skin.skills.beamColor }}>
                                {skin.skills.beamName}
                              </span>
                            </div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[#647a9e] font-bold">[Q]</span>
                              <span className="font-bold truncate" style={{ color: skin.skills.orbColor }}>
                                {skin.skills.orbName}
                              </span>
                            </div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[#647a9e] font-bold">[B]</span>
                              <span className="font-bold truncate" style={{ color: skin.skills.formColor }}>
                                {skin.skills.formName}
                              </span>
                            </div>
                          </div>
                        ) : (
                          <div className="mt-3 bg-[#040814] border border-white/10 px-2.5 py-2 font-mono-num text-[10.5px] text-[#7c93b8]">
                            CHẠY THUẦN TÚY · KHÔNG CÓ BỘ KỸ NĂNG
                          </div>
                        )}
                      </div>

                      <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between gap-2">
                        <span className={`font-mono-num text-[11px] font-black uppercase ${rAcc.text}`}>
                          {skin.price === 0 ? 'MẶC ĐỊNH' : skin.rarity}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setPreviewSkinId(skin.id);
                            onSelectSkin(skin.id);
                          }}
                          className={`arcade-press px-3.5 py-1.5 font-mono-num text-xs font-black uppercase whitespace-nowrap border ${
                            isEquipped
                              ? 'bg-[#082922] border-[#2ceaa3] text-[#2ceaa3] cursor-default'
                              : 'bg-[#00f0ff] hover:bg-[#5ef6ff] border-[#e0fbff] text-[#040814] cursor-pointer'
                          }`}
                        >
                          {isEquipped ? 'ĐANG DÙNG' : 'TRANG BỊ'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Shop Grid */}
            <section aria-label="Cửa hàng skin">
              <div className="flex items-center justify-between mb-3 border-b border-white/12 pb-1.5">
                <h3 className="font-mono-num text-xs font-black uppercase tracking-[0.16em] text-[#ffe600]">
                  02 // CỬA HÀNG FIGHTER · MỞ KHÓA BẰNG XU
                </h3>
                <span className="font-mono-num text-xs text-[#7c93b8] tabular-nums">
                  {shopSkins.length > 0 ? `CÒN ${shopSkins.length} SKIN` : 'FULL COLLECTION'}
                </span>
              </div>

              {shopSkins.length === 0 ? (
                <div className="bg-[#08241f] border-2 border-[#2ceaa3] p-6 text-center text-sm font-bold text-[#a7f3d0]">
                  Bạn đã sưu tầm đủ toàn bộ {VISIBLE_CUBE_SKINS.length} skin nhân vật!
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {shopSkins.map((skin) => {
                    const canAfford = walletCoins >= skin.price;
                    const missing = Math.max(0, skin.price - walletCoins);
                    const isPreviewing = skin.id === previewSkin.id;
                    const rAcc = RARITY_ACCENT[skin.rarity] ?? RARITY_ACCENT['Phổ thông'];
                    return (
                      <div
                        key={skin.id}
                        data-testid={`shop-skin-${skin.id}`}
                        onClick={() => setPreviewSkinId(skin.id)}
                        className={`arcade-cut-sm relative flex flex-col justify-between p-4 pl-5 border-2 cursor-pointer transition-colors ${
                          isPreviewing
                            ? 'bg-[#0d1836] border-[#ffe600]'
                            : canAfford
                              ? 'bg-[#071024] border-white/20 hover:border-[#ffe600]'
                              : 'bg-[#060c1c] border-white/12 hover:border-white/30'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className="absolute left-0 top-0 bottom-0 w-1.5"
                          style={{ backgroundColor: rAcc.bar }}
                        />
                        <div>
                          <div className="flex items-center gap-3.5">
                            <div className="relative flex h-[62px] w-[62px] shrink-0 items-center justify-center bg-[#040814] border-2 border-white/15 overflow-hidden">
                              <CubeSkinPreview
                                skin={skin}
                                size={36}
                                pose={isPreviewing ? 'run' : 'idle'}
                                animated={isPreviewing}
                              />
                              <span
                                aria-hidden="true"
                                className="absolute right-0 top-0 flex h-[18px] w-[18px] items-center justify-center bg-[#ffe600] text-[#040814]"
                              >
                                <Lock className="h-2.5 w-2.5 stroke-[2.5]" />
                              </span>
                            </div>

                            <div className="min-w-0 flex-1">
                              <div className="font-display text-base font-black uppercase text-white truncate">
                                {skin.name}
                              </div>
                              <div className="mt-0.5 font-mono-num text-[11px] font-bold text-[#38bdf8] truncate">
                                {skin.subtitle}
                              </div>
                            </div>
                          </div>

                          <p className="mt-3 text-xs leading-relaxed text-[#cbd5e1]">
                            {skin.description}
                          </p>

                          {skin.skills && (
                            <div className="mt-3 bg-[#040814] border border-white/12 px-2.5 py-2 space-y-1 font-mono-num text-[11px]">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[#647a9e] font-bold">[F]</span>
                                <span className="font-bold truncate" style={{ color: skin.skills.beamColor }}>
                                  {skin.skills.beamName}
                                </span>
                              </div>
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[#647a9e] font-bold">[Q]</span>
                                <span className="font-bold truncate" style={{ color: skin.skills.orbColor }}>
                                  {skin.skills.orbName}
                                </span>
                              </div>
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[#647a9e] font-bold">[B]</span>
                                <span className="font-bold truncate" style={{ color: skin.skills.formColor }}>
                                  {skin.skills.formName}
                                </span>
                              </div>
                            </div>
                          )}
                        </div>

                        <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 font-mono-num text-xs font-black text-[#ffe600] tabular-nums whitespace-nowrap">
                            <Coins className="h-3.5 w-3.5 shrink-0" />
                            <span>{skin.price} XU</span>
                          </div>

                          <button
                            type="button"
                            disabled={!canAfford}
                            onClick={(e) => {
                              e.stopPropagation();
                              handlePurchase(skin);
                            }}
                            className={`arcade-press px-3.5 py-1.5 font-mono-num text-xs font-black uppercase tabular-nums whitespace-nowrap border ${
                              canAfford
                                ? 'bg-[#ffe600] hover:bg-[#fff05a] border-white text-[#040814] cursor-pointer'
                                : 'bg-[#091022] border-white/15 text-[#64748b] cursor-not-allowed'
                            }`}
                          >
                            {canAfford ? `MỞ KHÓA (${skin.price})` : `THIẾU ${missing} XU`}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
