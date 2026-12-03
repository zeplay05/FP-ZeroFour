import React, { useState, useMemo } from 'react';
import {
  Sparkles,
  Plus,
  Edit3,
  Trash2,
  RotateCcw,
  CheckCircle2,
  Clock,
  DollarSign,
  Eye,
  X,
  Trophy,
  Upload,
  Check,
  Target
} from 'lucide-react';
import { createInitialGachaSlots } from '../utils/gachaData';
import { formatThaiDateTime } from '../utils/timeUtils';

export function AdminGachaTab({
  boards = [],
  onUpdateBoards
}) {
  const safeBoards = Array.isArray(boards) ? boards : [];
  const [activeSubTab, setActiveSubTab] = useState('boards'); // 'boards' | 'plays'
  const [selectedBoardFilter, setSelectedBoardFilter] = useState('ALL');
  const [previewSlip, setPreviewSlip] = useState(null);

  // Create / Edit Board Modal
  const [isBoardModalOpen, setIsBoardModalOpen] = useState(false);
  const [boardForm, setBoardForm] = useState({
    id: '',
    title: '',
    description: '',
    prizeImage: '/graded-cards/luffy_tarou.png',
    pricePerPlay: 200,
    targetRate: 2200,
    accumulatedPool: 0,
    totalSlots: 10,
    status: 'open'
  });

  // Aggregate plays across all boards
  const allPlays = useMemo(() => {
    const list = [];
    safeBoards.forEach(board => {
      (board.plays || []).forEach(p => {
        list.push({
          ...p,
          boardId: board.id,
          boardTitle: board.title
        });
      });
    });
    return list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  }, [safeBoards]);

  const filteredPlays = useMemo(() => {
    if (selectedBoardFilter === 'ALL') return allPlays;
    return allPlays.filter(p => p.boardId === selectedBoardFilter);
  }, [allPlays, selectedBoardFilter]);

  const totalRevenue = useMemo(() => {
    return allPlays.reduce((acc, p) => acc + (Number(p.amountPaid) || 0), 0);
  }, [allPlays]);

  const pendingSlipsCount = useMemo(() => {
    return allPlays.filter(p => p.paymentStatus === 'pending_verification').length;
  }, [allPlays]);

  const handleOpenCreate = () => {
    setBoardForm({
      id: '',
      title: '',
      description: 'เลือกการ์ดที่คว่ำหน้า 1 ใบ ชำระเงินแล้วลุ้นเปิดการ์ดทันที!',
      prizeImage: '/graded-cards/luffy_tarou.png',
      pricePerPlay: 200,
      targetRate: 2200,
      accumulatedPool: 0,
      totalSlots: 10,
      status: 'open'
    });
    setIsBoardModalOpen(true);
  };

  const handleOpenEdit = (board) => {
    setBoardForm({
      id: board.id,
      title: board.title || '',
      description: board.description || '',
      prizeImage: board.prizeImage || '/graded-cards/luffy_tarou.png',
      pricePerPlay: Number(board.pricePerPlay) || 200,
      targetRate: Number(board.targetRate) || 2200,
      accumulatedPool: Number(board.accumulatedPool) || 0,
      totalSlots: Number(board.totalSlots) || 10,
      status: board.status || 'open'
    });
    setIsBoardModalOpen(true);
  };

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      setBoardForm(prev => ({ ...prev, prizeImage: ev.target.result }));
    };
    reader.readAsDataURL(file);
  };

  const handleSaveBoard = (e) => {
    e.preventDefault();
    if (!boardForm.title.trim()) {
      alert('กรุณากรอกชื่อกระดานวัดดวง');
      return;
    }

    const totalSlotsNum = Math.max(2, Number(boardForm.totalSlots) || 10);
    const exists = safeBoards.find(b => b.id === boardForm.id);

    let nextBoards = [];
    if (exists) {
      nextBoards = safeBoards.map(b => {
        if (b.id !== boardForm.id) return b;
        // If totalSlots changed and no plays yet or admin changed count, resize slots carefully
        let nextSlots = b.slots || createInitialGachaSlots(totalSlotsNum);
        if (nextSlots.length !== totalSlotsNum) {
          nextSlots = Array.from({ length: totalSlotsNum }, (_, idx) => {
            const existingSlot = nextSlots[idx];
            return existingSlot || {
              slotNumber: idx + 1,
              status: 'available',
              customerName: '',
              isWinner: false,
              playedAt: null,
              playId: ''
            };
          });
        }
        return {
          ...b,
          title: boardForm.title.trim(),
          description: boardForm.description.trim(),
          prizeImage: boardForm.prizeImage,
          pricePerPlay: Number(boardForm.pricePerPlay) || 200,
          targetRate: Number(boardForm.targetRate) || 2000,
          accumulatedPool: Number(boardForm.accumulatedPool) || 0,
          totalSlots: totalSlotsNum,
          status: boardForm.status,
          slots: nextSlots
        };
      });
    } else {
      const newBoard = {
        id: `gacha-${Date.now()}`,
        title: boardForm.title.trim(),
        description: boardForm.description.trim(),
        prizeImage: boardForm.prizeImage,
        pricePerPlay: Number(boardForm.pricePerPlay) || 200,
        targetRate: Number(boardForm.targetRate) || 2000,
        accumulatedPool: Number(boardForm.accumulatedPool) || 0,
        totalSlots: totalSlotsNum,
        roundCycle: 1,
        status: boardForm.status || 'open',
        winner: null,
        slots: createInitialGachaSlots(totalSlotsNum),
        plays: [],
        createdAt: Date.now()
      };
      nextBoards = [newBoard, ...safeBoards];
    }

    onUpdateBoards?.(nextBoards);
    setIsBoardModalOpen(false);
  };

  const handleResetBoard = (boardId) => {
    if (!window.confirm('ต้องการรีเซ็ตกระดานนี้ (คว่ำการ์ดใหม่ทั้งหมด + รีเซ็ตยอดสะสมเป็น 0) ใช่หรือไม่?')) return;
    const nextBoards = safeBoards.map(b => {
      if (b.id !== boardId) return b;
      return {
        ...b,
        accumulatedPool: 0,
        roundCycle: 1,
        status: 'open',
        winner: null,
        slots: createInitialGachaSlots(b.totalSlots || 10)
      };
    });
    onUpdateBoards?.(nextBoards);
  };

  const handleDeleteBoard = (boardId) => {
    if (!window.confirm('ต้องการลบกระดานวัดดวงนี้ใช่หรือไม่?')) return;
    onUpdateBoards?.(safeBoards.filter(b => b.id !== boardId));
  };

  const handleApproveSlip = (boardId, playId) => {
    const nextBoards = safeBoards.map(b => {
      if (b.id !== boardId) return b;
      return {
        ...b,
        plays: (b.plays || []).map(p => p.id === playId ? { ...p, paymentStatus: 'paid' } : p)
      };
    });
    onUpdateBoards?.(nextBoards);
  };

  return (
    <div className="admin-borders-tab-container animate-fade-in">
      {/* Sub Navigation */}
      <div className="admin-subnav-bar">
        <div className="subnav-left">
          <button
            type="button"
            className={`admin-subtab-btn ${activeSubTab === 'boards' ? 'active' : ''}`}
            onClick={() => setActiveSubTab('boards')}
          >
            <Sparkles size={16} />
            <span>จัดการกระดานวัดดวง & ตั้งค่าเรท ({safeBoards.length})</span>
          </button>

          <button
            type="button"
            className={`admin-subtab-btn ${activeSubTab === 'plays' ? 'active' : ''}`}
            onClick={() => setActiveSubTab('plays')}
          >
            <Eye size={16} />
            <span>ประวัติการจุ่ม & ตรวจสลิป ({allPlays.length})</span>
            {pendingSlipsCount > 0 && (
              <span className="subtab-badge-pulse">{pendingSlipsCount}</span>
            )}
          </button>
        </div>

        <button
          type="button"
          className="btn-admin-add-border"
          onClick={handleOpenCreate}
        >
          <Plus size={16} />
          <span>สร้างกระดานวัดดวงใหม่</span>
        </button>
      </div>

      {/* Top Stats */}
      <div className="admin-orders-stats-grid">
        <div className="orders-stat-card card-cyan">
          <div className="stat-card-header">
            <span className="stat-title">ยอดเล่นจุ่มรวมทั้งหมด</span>
            <DollarSign size={20} className="text-cyan" />
          </div>
          <strong className="stat-value">{totalRevenue.toLocaleString()} ฿</strong>
          <span className="stat-sub">จากทั้งหมด {allPlays.length} ครั้ง</span>
        </div>

        <div className="orders-stat-card card-gold">
          <div className="stat-card-header">
            <span className="stat-title">สลิปรอตรวจสอบ</span>
            <Clock size={20} className="text-gold" />
          </div>
          <strong className="stat-value text-gold">{pendingSlipsCount} รายการ</strong>
          <span className="stat-sub">กดตรวจสลิปในแท็บประวัติการจุ่ม</span>
        </div>

        <div className="orders-stat-card card-emerald">
          <div className="stat-card-header">
            <span className="stat-title">กระดานที่กำลังเปิด</span>
            <Sparkles size={20} className="text-emerald" />
          </div>
          <strong className="stat-value text-emerald">
            {safeBoards.filter(b => b.status === 'open').length} กระดาน
          </strong>
          <span className="stat-sub">
            ออกรางวัลแล้ว {safeBoards.filter(b => b.status === 'completed' || b.winner).length} กระดาน
          </span>
        </div>
      </div>

      {/* SUB-TAB 1: BOARDS & RATE SETTINGS */}
      {activeSubTab === 'boards' && (
        <div className="admin-gacha-boards-grid">
          {safeBoards.map(board => {
            const pool = Number(board.accumulatedPool) || 0;
            const target = Number(board.targetRate) || 2000;
            const pct = Math.min(100, Math.round((pool / target) * 100));
            const availSlots = (board.slots || []).filter(s => s.status === 'available').length;
            const totalSlots = (board.slots || []).length || board.totalSlots || 10;

            return (
              <div key={board.id} className="admin-gacha-board-card">
                <div className="admin-gacha-card-top">
                  <span className={`order-status-badge ${board.status === 'open' ? 'paid' : board.status === 'completed' ? 'shipped' : 'pending_verification'}`}>
                    {board.status === 'open' && '🟢 กำลังเปิด'}
                    {board.status === 'completed' && '🏆 ออกรางวัลแล้ว'}
                    {board.status === 'closed' && '🔴 ปิดกระดาน'}
                  </span>
                  <div className="card-right-btn-group">
                    <button type="button" className="btn-card-edit" onClick={() => handleOpenEdit(board)} title="ตั้งค่าเรท / แก้ไข">
                      <Edit3 size={14} />
                    </button>
                    <button type="button" className="btn-card-edit" onClick={() => handleResetBoard(board.id)} title="รีเซ็ตกระดานใหม่">
                      <RotateCcw size={14} />
                    </button>
                    <button type="button" className="btn-card-delete" onClick={() => handleDeleteBoard(board.id)} title="ลบกระดาน">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                <div className="admin-gacha-card-main">
                  <img src={board.prizeImage} alt={board.title} className="admin-gacha-thumb" />
                  <div className="admin-gacha-meta">
                    <strong className="admin-gacha-title">{board.title}</strong>
                    <div className="admin-gacha-kv">
                      <span>ตาละ: <strong className="text-gold">{(Number(board.pricePerPlay) || 200).toLocaleString()} ฿</strong></span>
                      <span>·</span>
                      <span>การ์ดว่าง: <strong>{availSlots}/{totalSlots} ใบ</strong></span>
                    </div>
                    {board.winner && (
                      <div className="admin-gacha-winner-tag">
                        <Trophy size={13} /> ผู้ชนะ: {board.winner.customerName} (ใบที่ #{board.winner.slotNumber})
                      </div>
                    )}
                  </div>
                </div>

                {/* Rate Progress Bar */}
                <div className="admin-gacha-rate-box">
                  <div className="rate-box-header">
                    <span className="rate-lbl">
                      <Target size={13} className="text-cyan" /> ยอดสะสมเทียบเรทออกรางวัล:
                    </span>
                    <strong className="rate-val">
                      {pool.toLocaleString()} / {target.toLocaleString()} ฿ ({pct}%)
                    </strong>
                  </div>
                  <div className="board-progress-track">
                    <div
                      className="board-progress-fill gradient-emerald"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="rate-hint-small">
                    {pool >= target
                      ? '✅ ถึงเรทเป้าหมายแล้ว!'
                      : `ขาดอีก ${(target - pool).toLocaleString()} บาท ถึงจะออกรางวัลใหญ่`}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* SUB-TAB 2: PLAYS & SLIP VERIFICATION */}
      {activeSubTab === 'plays' && (
        <div className="orders-management-section">
          <div className="admin-orders-toolbar">
            <select
              className="form-input"
              style={{ maxWidth: '300px' }}
              value={selectedBoardFilter}
              onChange={(e) => setSelectedBoardFilter(e.target.value)}
            >
              <option value="ALL">ทุกกระดาน ({allPlays.length})</option>
              {safeBoards.map(b => (
                <option key={b.id} value={b.id}>{b.title}</option>
              ))}
            </select>
          </div>

          <div className="admin-orders-table-wrapper">
            <table className="admin-orders-table">
              <thead>
                <tr>
                  <th>วันเวลา</th>
                  <th>กระดาน</th>
                  <th>ใบที่</th>
                  <th>ผู้เล่น / ชื่อเฟส</th>
                  <th>ยอดโอน</th>
                  <th>ผลลัพธ์</th>
                  <th>ยอดสะสมตอนเปิด</th>
                  <th>สลิป</th>
                  <th>สถานะ</th>
                  <th>จัดการ</th>
                </tr>
              </thead>
              <tbody>
                {filteredPlays.map(play => {
                  const isPaid = play.paymentStatus === 'paid';
                  return (
                    <tr key={play.id} className={`order-row ${!isPaid ? 'is-pending-row' : ''}`}>
                      <td className="text-xs text-muted">
                        {play.createdAt ? formatThaiDateTime(play.createdAt) : '-'}
                      </td>
                      <td className="text-xs">{play.boardTitle}</td>
                      <td className="font-mono font-bold text-gold">#{play.slotNumber}</td>
                      <td>
                        <div className="customer-cell-wrap">
                          <strong className="text-cyan">{play.customerName}</strong>
                          {play.customerContact && (
                            <span className="text-xs text-muted">{play.customerContact}</span>
                          )}
                        </div>
                      </td>
                      <td className="font-bold text-gold">{(play.amountPaid || 0).toLocaleString()} ฿</td>
                      <td>
                        {play.isWinner ? (
                          <span className="order-status-badge paid">🏆 ได้รางวัลใหญ่!</span>
                        ) : (
                          <span className="text-xs text-muted">ยังไม่มีดวง</span>
                        )}
                      </td>
                      <td className="font-mono text-xs">{(play.poolAfterPlay || 0).toLocaleString()} ฿</td>
                      <td>
                        {play.slipImage ? (
                          <button
                            type="button"
                            className="btn-view-slip-chip"
                            onClick={() => setPreviewSlip({
                              image: play.slipImage,
                              customer: play.customerName,
                              slotNumber: play.slotNumber,
                              amount: play.amountPaid
                            })}
                          >
                            <Eye size={13} /> ดูสลิป
                            {!isPaid && <span className="slip-pending-dot" />}
                          </button>
                        ) : (
                          <span className="text-xs text-muted">ไม่มี</span>
                        )}
                      </td>
                      <td>
                        <span className={`order-status-badge ${isPaid ? 'paid' : 'pending_verification'}`}>
                          {isPaid ? '✅ อนุมัติแล้ว' : '⏳ รอตรวจสอบ'}
                        </span>
                      </td>
                      <td>
                        {!isPaid && (
                          <button
                            type="button"
                            className="btn-order-action approve"
                            onClick={() => handleApproveSlip(play.boardId, play.id)}
                          >
                            <CheckCircle2 size={14} /> อนุมัติ
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {filteredPlays.length === 0 && (
                  <tr>
                    <td colSpan={10} className="table-empty-row">ยังไม่มีประวัติการเล่นในกระดานนี้</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL: CREATE / EDIT GACHA BOARD */}
      {isBoardModalOpen && (
        <div className="admin-modal-backdrop animate-fade-in" onClick={() => setIsBoardModalOpen(false)}>
          <div className="admin-modal-card animate-scale-up" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-header">
              <h3>{boardForm.id ? 'ตั้งค่า / แก้ไขกระดานวัดดวง' : 'สร้างกระดานวัดดวงใหม่'}</h3>
              <button type="button" className="btn-modal-close" onClick={() => setIsBoardModalOpen(false)}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveBoard} className="admin-border-form">
              <div className="form-group">
                <label className="form-lbl">ชื่อกระดาน / ชื่อการ์ดรางวัล <span className="text-rose-400">*</span></label>
                <input
                  type="text"
                  className="form-input"
                  value={boardForm.title}
                  onChange={(e) => setBoardForm(prev => ({ ...prev, title: e.target.value }))}
                  placeholder="เช่น กระดานวัดดวง ลูฟี่ เกียร์ 5 PSA 10"
                  required
                />
              </div>

              <div className="form-grid-2col">
                <div className="form-group">
                  <label className="form-lbl">ราคาต่อการเปิด 1 ใบ (บาท) <span className="text-rose-400">*</span></label>
                  <input
                    type="number"
                    min={1}
                    className="form-input font-mono"
                    value={boardForm.pricePerPlay}
                    onChange={(e) => setBoardForm(prev => ({ ...prev, pricePerPlay: Number(e.target.value) || 0 }))}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-lbl">เรทสะสมออกรางวัล (บาท) <span className="text-rose-400">*</span></label>
                  <input
                    type="number"
                    min={1}
                    className="form-input font-mono text-gold"
                    value={boardForm.targetRate}
                    onChange={(e) => setBoardForm(prev => ({ ...prev, targetRate: Number(e.target.value) || 0 }))}
                    required
                  />
                </div>
              </div>

              <div className="gacha-rate-explain-box">
                💡 <strong>วิธีคำนวณเรท:</strong> เมื่อยอดเล่นรวมสะสมถึงหรือเกิน <strong>{(boardForm.targetRate || 0).toLocaleString()} บาท</strong> คนที่เปิดใบนั้นจะได้รับรางวัลใหญ่ทันที!
                (เช่น การ์ดทุน 2,000 ตั้งเรท 2,200 ตาละ 200 → คนที่เล่นถึงยอด 2,200 จะได้รางวัล)
              </div>

              <div className="form-grid-2col">
                <div className="form-group">
                  <label className="form-lbl">จำนวนการ์ดคว่ำหน้าบนกระดาน (ใบ)</label>
                  <input
                    type="number"
                    min={2}
                    max={50}
                    className="form-input font-mono"
                    value={boardForm.totalSlots}
                    onChange={(e) => setBoardForm(prev => ({ ...prev, totalSlots: Number(e.target.value) || 10 }))}
                  />
                </div>

                <div className="form-group">
                  <label className="form-lbl">ยอดสะสมปัจจุบัน (บาท)</label>
                  <input
                    type="number"
                    min={0}
                    className="form-input font-mono"
                    value={boardForm.accumulatedPool}
                    onChange={(e) => setBoardForm(prev => ({ ...prev, accumulatedPool: Number(e.target.value) || 0 }))}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-lbl">สถานะกระดาน</label>
                <select
                  className="form-input"
                  value={boardForm.status}
                  onChange={(e) => setBoardForm(prev => ({ ...prev, status: e.target.value }))}
                >
                  <option value="open">🟢 เปิดให้เล่น</option>
                  <option value="closed">🔴 ปิดชั่วคราว</option>
                  <option value="completed">🏆 ออกรางวัลแล้ว</option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-lbl">รูปการ์ดรางวัล</label>
                <div className="image-input-options">
                  <input
                    type="text"
                    className="form-input flex-1"
                    value={boardForm.prizeImage}
                    onChange={(e) => setBoardForm(prev => ({ ...prev, prizeImage: e.target.value }))}
                    placeholder="URL รูปภาพ"
                  />
                  <label className="btn-upload-file-label">
                    <Upload size={14} /> อัปโหลดไฟล์
                    <input type="file" accept="image/*" className="hidden-file-input" onChange={handleImageUpload} />
                  </label>
                </div>
                {boardForm.prizeImage && (
                  <div className="image-preview-box">
                    <img src={boardForm.prizeImage} alt="Prize Preview" className="thumb-preview" />
                  </div>
                )}
              </div>

              <div className="form-group">
                <label className="form-lbl">รายละเอียด / กติกา</label>
                <textarea
                  rows={2}
                  className="form-input"
                  value={boardForm.description}
                  onChange={(e) => setBoardForm(prev => ({ ...prev, description: e.target.value }))}
                />
              </div>

              <div className="form-actions-footer">
                <button type="button" className="btn-form-cancel" onClick={() => setIsBoardModalOpen(false)}>
                  ยกเลิก
                </button>
                <button type="submit" className="btn-form-submit">
                  <Check size={16} /> บันทึกกระดานวัดดวง
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SLIP PREVIEW MODAL */}
      {previewSlip && (
        <div className="slip-viewer-backdrop animate-fade-in" onClick={() => setPreviewSlip(null)}>
          <div className="slip-viewer-card" onClick={(e) => e.stopPropagation()}>
            <div className="slip-viewer-header">
              <div>
                <h3 className="slip-viewer-title">🧾 ตรวจสอบสลิปจุ่มวัดดวง</h3>
                <span className="slip-board-sub">
                  ใบที่ #{previewSlip.slotNumber} | ผู้เล่น: {previewSlip.customer} | ยอด: {previewSlip.amount?.toLocaleString()} บาท
                </span>
              </div>
              <button type="button" className="btn-slip-close" onClick={() => setPreviewSlip(null)}>
                <X size={18} />
              </button>
            </div>
            <div className="slip-viewer-body single-col">
              <div className="slip-full-image-wrap">
                <img src={previewSlip.image} alt="Slip" className="slip-full-image" />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminGachaTab;
