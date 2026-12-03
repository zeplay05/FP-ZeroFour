import React, { useState, useMemo } from 'react';
import {
  Sparkles,
  Trophy,
  Clock,
  CheckCircle2,
  Lock,
  HelpCircle,
  Flame,
  User
} from 'lucide-react';
import { GachaDrawModal } from './GachaDrawModal';
import { formatThaiDateTime } from '../utils/timeUtils';

export function GachaPage({
  boards = [],
  paymentConfig,
  onPlaySlot
}) {
  const safeBoards = Array.isArray(boards) ? boards : [];
  const [selectedBoardId, setSelectedBoardId] = useState(() => safeBoards[0]?.id || '');
  const [activeSlotNumber, setActiveSlotNumber] = useState(null);
  const [isDrawModalOpen, setIsDrawModalOpen] = useState(false);

  const activeBoard = useMemo(() => {
    return safeBoards.find(b => b.id === selectedBoardId) || safeBoards[0] || null;
  }, [safeBoards, selectedBoardId]);

  const handleCardClick = (slot) => {
    if (!activeBoard || activeBoard.status !== 'open') return;
    if (slot.status !== 'available') return;
    setActiveSlotNumber(slot.slotNumber);
    setIsDrawModalOpen(true);
  };

  if (!activeBoard) {
    return (
      <div className="gacha-page-container animate-fade-in">
        <div className="gacha-empty-state">
          <Sparkles size={48} className="text-gold" />
          <h3>ยังไม่มีกระดานจุ่มวัดดวงที่เปิดให้บริการ</h3>
          <p>แอดมินกำลังเตรียมรางวัลใหญ่เร็วๆ นี้ครับ</p>
        </div>
      </div>
    );
  }

  const slots = Array.isArray(activeBoard.slots) ? activeBoard.slots : [];
  const availableCount = slots.filter(s => s.status === 'available').length;
  const isCompleted = activeBoard.status === 'completed' || Boolean(activeBoard.winner);
  const isClosed = activeBoard.status === 'closed';
  const recentPlays = (activeBoard.plays || []).slice(0, 12);

  return (
    <div className="gacha-page-container animate-fade-in">
      {/* Hero Header */}
      <div className="gacha-hero-banner">
        <div className="borders-hero-badge">
          <Flame size={14} className="text-gold" />
          <span>FP ZEROFOUR MYSTERY DRAW</span>
        </div>
        <h1 className="borders-showcase-title">
          จุ่ม<span className="text-orange-gradient">การ์ดวัดดวง</span>
        </h1>
        <p className="borders-showcase-subtitle">
          เลือกการ์ดที่วางคว่ำหน้า 1 ใบ ชำระเงินแล้วเปิดลุ้นอนิเมชั่นทันที! หากใบนี้ยังไม่มีดวง สามารถลุ้นใหม่ได้เรื่อยๆ จนกว่าจะมีผู้โชคดี
        </p>
      </div>

      {/* Board Selector Pills (if multiple boards exist) */}
      {safeBoards.length > 1 && (
        <div className="gacha-board-switcher">
          {safeBoards.map(b => (
            <button
              key={b.id}
              type="button"
              className={`gacha-board-tab-btn ${activeBoard.id === b.id ? 'active' : ''}`}
              onClick={() => setSelectedBoardId(b.id)}
            >
              <span>{b.title}</span>
              <span className={`gacha-tab-status-dot ${b.status}`} />
            </button>
          ))}
        </div>
      )}

      {/* Active Board Prize Showcase */}
      <div className="gacha-prize-showcase-card">
        <div className="gacha-prize-img-wrap">
          <img src={activeBoard.prizeImage} alt={activeBoard.title} className="gacha-prize-img" />
          {isCompleted && (
            <div className="gacha-prize-won-ribbon">
              <Trophy size={14} /> ออกรางวัลแล้ว!
            </div>
          )}
        </div>

        <div className="gacha-prize-info-col">
          <div className="gacha-prize-badges">
            {activeBoard.status === 'open' && (
              <span className="badge-status-pill open-live">
                <span className="dot-pulse-mini" /> กำลังเปิดให้ลุ้น (รอบที่ {activeBoard.roundCycle || 1})
              </span>
            )}
            {isCompleted && (
              <span className="badge-status-pill gacha-won-pill">
                <Trophy size={12} /> มีผู้โชคดีแล้ว!
              </span>
            )}
            {isClosed && (
              <span className="badge-status-pill closed">
                <Lock size={12} /> ปิดกระดานชั่วคราว
              </span>
            )}
            <span className="badge-price-pill highlight-gold">
              จุ่มละ {(Number(activeBoard.pricePerPlay) || 200).toLocaleString()}.- / ใบ
            </span>
          </div>

          <h2 className="gacha-board-title">{activeBoard.title}</h2>
          {activeBoard.description && (
            <p className="gacha-board-desc">{activeBoard.description}</p>
          )}

          {isCompleted && activeBoard.winner ? (
            <div className="gacha-winner-spotlight animate-fade-in">
              <Trophy size={22} className="text-gold" />
              <div>
                <div className="winner-spotlight-label">🏆 ผู้โชคดีที่เปิดได้รางวัลใหญ่</div>
                <div className="winner-spotlight-name">
                  คุณ <strong>{activeBoard.winner.customerName}</strong> (การ์ดใบที่ #{activeBoard.winner.slotNumber})
                </div>
              </div>
            </div>
          ) : (
            <div className="gacha-board-quick-stats">
              <div className="gacha-stat-pill">
                <span>การ์ดคว่ำหน้าทั้งหมด:</span>
                <strong>{slots.length} ใบ</strong>
              </div>
              <div className="gacha-stat-pill">
                <span>เหลือให้เลือก:</span>
                <strong className="text-cyan">{availableCount} ใบ</strong>
              </div>
              <div className="gacha-stat-pill">
                <span>ราคาต่อใบ:</span>
                <strong className="text-gold">{(Number(activeBoard.pricePerPlay) || 200).toLocaleString()} บาท</strong>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Face-down Cards Grid */}
      <div className="gacha-cards-section">
        <div className="gacha-section-header">
          <h3 className="gacha-section-title">
            🃏 เลือกการ์ดที่วางคว่ำหน้า ({availableCount}/{slots.length} ใบว่าง)
          </h3>
          <span className="gacha-section-hint">
            {activeBoard.status === 'open'
              ? 'แตะที่การ์ดคว่ำหน้าเพื่อชำระเงินและเปิดลุ้นรางวัล'
              : 'กระดานนี้ปิดการเล่นแล้ว'}
          </span>
        </div>

        <div className="gacha-slots-grid">
          {slots.map(slot => {
            const isAvail = slot.status === 'available' && activeBoard.status === 'open';
            const isWinSlot = slot.isWinner;

            return (
              <button
                key={slot.slotNumber}
                type="button"
                disabled={!isAvail}
                onClick={() => handleCardClick(slot)}
                className={`gacha-slot-card ${slot.status === 'available' ? 'is-facedown' : 'is-opened'} ${isWinSlot ? 'is-winner-slot' : ''} ${!isAvail && slot.status === 'available' ? 'is-locked' : ''}`}
              >
                {slot.status === 'available' ? (
                  <div className="facedown-card-inner">
                    <div className="facedown-top-num">#{slot.slotNumber}</div>
                    <div className="facedown-center-icon">
                      <HelpCircle size={32} />
                    </div>
                    <div className="facedown-brand-lbl">FP ZEROFOUR</div>
                    <div className="facedown-tap-cta">
                      {activeBoard.status === 'open' ? 'แตะเพื่อเปิด' : 'ปิดแล้ว'}
                    </div>
                  </div>
                ) : (
                  <div className="opened-card-inner">
                    <div className="opened-top-num">#{slot.slotNumber}</div>
                    {isWinSlot ? (
                      <>
                        <div className="opened-win-badge">
                          <Trophy size={26} className="text-gold" />
                        </div>
                        <div className="opened-status-txt text-gold">ได้รางวัล!</div>
                      </>
                    ) : (
                      <>
                        <div className="opened-miss-badge">เปิดแล้ว</div>
                        <div className="opened-status-txt">ยังไม่มีดวง</div>
                      </>
                    )}
                    <div className="opened-player-name">
                      <User size={11} />
                      <span>{slot.customerName || 'ผู้เล่น'}</span>
                    </div>
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Recent Plays Feed */}
      {recentPlays.length > 0 && (
        <div className="gacha-recent-plays-box">
          <div className="gacha-section-header">
            <h3 className="gacha-section-title">📜 ประวัติการเปิดการ์ดล่าสุด</h3>
          </div>
          <div className="gacha-recent-list">
            {recentPlays.map(play => (
              <div key={play.id} className={`gacha-recent-row ${play.isWinner ? 'is-winner-row' : ''}`}>
                <div className="recent-left">
                  <span className="recent-slot-badge">ใบที่ #{play.slotNumber}</span>
                  <strong className="recent-player">{play.customerName}</strong>
                </div>
                <div className="recent-right">
                  {play.isWinner ? (
                    <span className="recent-result-win">🏆 ได้รับรางวัลใหญ่!</span>
                  ) : (
                    <span className="recent-result-miss">ยังไม่มีดวง</span>
                  )}
                  <span className="recent-time">
                    <Clock size={11} /> {play.createdAt ? formatThaiDateTime(play.createdAt) : '-'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Draw / Payment Modal */}
      <GachaDrawModal
        isOpen={isDrawModalOpen}
        onClose={() => {
          setIsDrawModalOpen(false);
          setActiveSlotNumber(null);
        }}
        board={activeBoard}
        slotNumber={activeSlotNumber}
        paymentConfig={paymentConfig}
        onConfirmPlay={async (slotNum, playInfo) => {
          if (onPlaySlot) {
            return await onPlaySlot(activeBoard.id, slotNum, playInfo);
          }
          return null;
        }}
      />
    </div>
  );
}

export default GachaPage;
