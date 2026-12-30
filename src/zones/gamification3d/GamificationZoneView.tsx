import { useEffect, useState } from 'react';
import { Award, Box, Compass, Flame, Gamepad2, Radio, Shield, Trophy } from 'lucide-react';
import { useAuth } from '@core/auth/AuthContext';
import {
  createDefaultRpgProfile,
  loadRpgProfile,
  saveRpgProfile,
  type UnifiedRpgProfile,
} from '@core/game/rpgEngine';
import { ZoneHeader, type ZoneTab } from '@ui/ZoneHeader';
import { ClassicAndQuestPanel } from './ClassicAndQuestPanel';
import { ClassroomArcadePanel } from './ClassroomArcadePanel';
import { GameShowBossRaidPanel } from './GameShowBossRaidPanel';
import { Multiverse3DPanel } from './Multiverse3DPanel';
import { Primary3DLabPanel } from './Primary3DLabPanel';

type GameTab = 'multiverse' | 'primary' | 'classroom14' | 'tower-flow' | 'gameshow' | 'quest-studio';

const GAME_TABS: ReadonlyArray<ZoneTab<GameTab>> = [
  { id: 'multiverse', label: '8 Vũ trụ 3D (K5–K12)', Icon: Gamepad2 },
  { id: 'primary', label: 'Tiểu học 3D (K1–K5)', Icon: Box },
  { id: 'classroom14', label: '14 Game Lớp học & Đua Vịt', Icon: Trophy },
  { id: 'tower-flow', label: 'Thủ Thành 2D & Flow', Icon: Shield },
  { id: 'gameshow', label: 'Game Show & Boss Raid', Icon: Radio },
  { id: 'quest-studio', label: 'Quest Studio 3D', Icon: Compass },
];

export function GamificationZoneView() {
  const { firebaseUser, isAuthenticated, isFreeCandidate, isStaff } = useAuth();
  const uid = firebaseUser?.uid ?? 'guest';

  const visibleTabs = GAME_TABS.filter((t) => (t.id === 'quest-studio' ? isStaff : true));

  const [tab, setTab] = useState<GameTab>('multiverse');
  const [profile, setProfile] = useState<UnifiedRpgProfile>(() => createDefaultRpgProfile(uid));
  const [bridgeNotice, setBridgeNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!isStaff && tab === 'quest-studio') {
      setTab('multiverse');
    }
  }, [isStaff, tab]);

  useEffect(() => {
    if (!isAuthenticated) {
      // Thí sinh tự do: khởi tạo phiên chơi tạm thời, không nạp/lưu dữ liệu Cloud/Local
      setProfile(createDefaultRpgProfile('guest'));
      return;
    }
    void loadRpgProfile(uid).then(setProfile);
  }, [uid, isAuthenticated]);

  const handleUpdateProfile = (next: UnifiedRpgProfile) => {
    setProfile(next);
    if (isAuthenticated) {
      void saveRpgProfile(next);
    }
  };

  // Receive live XP/Star rewards & login requests from embedded original 3D games
  useEffect(() => {
    const onMessage = (ev: MessageEvent) => {
      if (!ev.data || typeof ev.data !== 'object') return;
      if (ev.data.type === 'tbs-game-reward' && isAuthenticated) {
        const p = (ev.data.payload ?? {}) as { score?: number; stars?: number; gameName?: string };
        const xpAdd = Math.max(15, Number(p.score) || 30);
        const starsAdd = Math.max(1, Number(p.stars) || 1);
        setProfile((prev) => {
          const updated: UnifiedRpgProfile = {
            ...prev,
            xp: prev.xp + xpAdd,
            stars: prev.stars + starsAdd,
            shards: prev.shards + 1,
            updatedAt: Date.now(),
          };
          void saveRpgProfile(updated);
          return updated;
        });
        setBridgeNotice(`🏆 Đã lưu thành tích từ "${p.gameName || 'Game 3D'}": +${xpAdd} XP · +${starsAdd} Sao!`);
        setTimeout(() => setBridgeNotice(null), 4500);
      } else if (ev.data.type === 'tbs-request-login') {
        setBridgeNotice(`🔒 ${String(ev.data.reason || 'Vui lòng bấm nút Đăng nhập ở góc trên bên phải để sử dụng tính năng này.')}`);
        setTimeout(() => setBridgeNotice(null), 5000);
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [isAuthenticated]);

  return (
    <div className="space-y-4">
      <ZoneHeader
        zone="gamification-3d"
        eyebrow={
          isFreeCandidate
            ? 'Sân Chơi Tự Do · Không Lưu XP / BXH'
            : 'Sân Chơi Tri Thức · Three.js & Game Show'
        }
        title="Vũ trụ Gamification 3D K1–K12 & Game Show Hội trường"
        subtitle="8 Thế giới 3D K5–K12 · Tiểu học 3D · 14 Game Lớp học · Thủ Thành 2D · Game Show QR & Boss Raid"
        tabs={visibleTabs}
        activeTab={tab}
        onTabChange={setTab}
        actions={
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="tbs-chip" style={{ '--c1': '#f59e0b' } as React.CSSProperties}>
              <Award className="h-3.5 w-3.5" /> Lv.{profile.level} · {profile.xp} XP · {profile.hunterRank}
            </span>
            <span className="tbs-chip" style={{ '--c1': '#ea580c' } as React.CSSProperties}>
              <Flame className="h-3.5 w-3.5" /> ⭐ {profile.stars} Sao
            </span>
          </div>
        }
      />

      {isFreeCandidate && (
        <div className="tbs-card border-amber-500/40 bg-amber-500/12 px-4 py-2.5 text-xs font-semibold text-amber-800 dark:text-amber-200">
          🎯 <strong>Chế độ Chơi Tự Do (chưa đăng nhập):</strong> Điểm XP, Sao và tiến độ chỉ tính tạm trong phiên hiện tại, <strong>không lưu</strong> vào Cloud hay Bảng Vàng. Hãy đăng nhập tài khoản Học sinh để lưu thành tích!
        </div>
      )}

      {bridgeNotice && (
        <div className="tbs-card border-emerald-500/40 bg-emerald-500/12 px-4 py-2.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
          {bridgeNotice}
        </div>
      )}

      {tab === 'multiverse' && (
        <Multiverse3DPanel profile={profile} onUpdateProfile={handleUpdateProfile} />
      )}
      {tab === 'primary' && (
        <Primary3DLabPanel profile={profile} onUpdateProfile={handleUpdateProfile} />
      )}
      {tab === 'classroom14' && (
        <ClassroomArcadePanel profile={profile} onUpdateProfile={handleUpdateProfile} />
      )}
      {tab === 'tower-flow' && (
        <ClassicAndQuestPanel mode="tower-flow" profile={profile} onUpdateProfile={handleUpdateProfile} />
      )}
      {tab === 'gameshow' && <GameShowBossRaidPanel />}
      {isStaff && tab === 'quest-studio' && (
        <ClassicAndQuestPanel mode="quest-studio" profile={profile} onUpdateProfile={handleUpdateProfile} />
      )}
    </div>
  );
}
