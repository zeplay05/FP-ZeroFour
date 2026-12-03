import { fetchSettingFromSupabase, saveSettingToSupabase } from './supabaseClient';

const GACHA_STORAGE_KEY = 'fp_gacha_boards_v1';

export const createInitialGachaSlots = (totalSlots = 10) => {
  const count = Math.max(1, Number(totalSlots) || 10);
  return Array.from({ length: count }, (_, idx) => ({
    slotNumber: idx + 1,
    status: 'available', // 'available' | 'opened'
    customerName: '',
    isWinner: false,
    playedAt: null,
    playId: ''
  }));
};

export const DEFAULT_GACHA_BOARDS = [
  {
    id: 'gacha-default-1',
    title: 'กระดานวัดดวง ลูฟี่ เกียร์ 5 PSA 10',
    description: 'เลือกการ์ดที่คว่ำหน้า 1 ใบ ชำระเงินแล้วลุ้นเปิดการ์ดทันที! หากใบนี้ยังไม่มีดวงสามารถลุ้นใหม่ได้เรื่อยๆ จนกว่าจะมีผู้โชคดีรับรางวัลใหญ่',
    prizeImage: '/graded-cards/luffy_tarou.png',
    pricePerPlay: 200,
    targetRate: 2200,
    accumulatedPool: 0,
    totalSlots: 10,
    roundCycle: 1,
    status: 'open', // 'open' | 'closed' | 'completed'
    winner: null,
    slots: createInitialGachaSlots(10),
    plays: [],
    createdAt: Date.now()
  }
];

/**
 * Load gacha boards from Supabase (with localStorage fallback)
 */
export const loadGachaBoards = async () => {
  try {
    const remote = await fetchSettingFromSupabase('gacha_boards');
    if (Array.isArray(remote) && remote.length > 0) {
      localStorage.setItem(GACHA_STORAGE_KEY, JSON.stringify(remote));
      return remote;
    }
  } catch (e) {
    console.warn('Load gacha boards from Supabase failed, using localStorage');
  }

  const local = localStorage.getItem(GACHA_STORAGE_KEY);
  if (local) {
    try {
      const parsed = JSON.parse(local);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    } catch (e) {}
  }
  return DEFAULT_GACHA_BOARDS;
};

/**
 * Save gacha boards to localStorage and Supabase
 */
export const saveGachaBoards = async (boards) => {
  localStorage.setItem(GACHA_STORAGE_KEY, JSON.stringify(boards));
  try {
    await saveSettingToSupabase('gacha_boards', boards);
  } catch (e) {
    console.warn('Sync gacha boards to Supabase failed');
  }
};

/**
 * Process a single gacha card draw on a board.
 * - Adds pricePerPlay to accumulatedPool.
 * - If !board.winner and newPool >= board.targetRate, the player wins the grand prize!
 * - Otherwise, marks slot as opened (miss). If all slots are opened and no winner yet,
 *   automatically refreshes face-down slots (keeping accumulatedPool & plays history) so players can keep trying.
 */
export const processGachaPlay = (board, slotNumber, playInfo) => {
  if (!board || board.status !== 'open') {
    throw new Error('กระดานนี้ปิดให้บริการแล้วครับ');
  }

  const slots = Array.isArray(board.slots) ? [...board.slots] : createInitialGachaSlots(board.totalSlots);
  const targetSlotIdx = slots.findIndex(s => s.slotNumber === slotNumber);
  if (targetSlotIdx === -1) {
    throw new Error('ไม่พบตำแหน่งการ์ดที่เลือก');
  }
  if (slots[targetSlotIdx].status !== 'available') {
    throw new Error('การ์ดใบนี้ถูกเปิดไปแล้ว กรุณาเลือกใบอื่นครับ');
  }

  const pricePerPlay = Number(board.pricePerPlay) || 200;
  const targetRate = Number(board.targetRate) || 2000;
  const currentPool = Number(board.accumulatedPool) || 0;
  const newPool = currentPool + pricePerPlay;

  const isWinner = !board.winner && newPool >= targetRate;
  const now = Date.now();
  const playId = `gplay-${now}-${Math.floor(Math.random() * 1000)}`;

  const newPlay = {
    id: playId,
    slotNumber,
    roundCycle: board.roundCycle || 1,
    customerName: playInfo.customerName,
    customerContact: playInfo.customerContact || '',
    amountPaid: pricePerPlay,
    slipImage: playInfo.slipImage || null,
    paymentStatus: 'pending_verification', // 'pending_verification' | 'paid'
    isWinner,
    poolAfterPlay: newPool,
    createdAt: now
  };

  slots[targetSlotIdx] = {
    ...slots[targetSlotIdx],
    status: 'opened',
    customerName: playInfo.customerName,
    isWinner,
    playedAt: now,
    playId
  };

  let nextSlots = slots;
  let nextCycle = board.roundCycle || 1;
  let nextStatus = board.status;
  let nextWinner = board.winner || null;

  if (isWinner) {
    nextStatus = 'completed';
    nextWinner = {
      customerName: playInfo.customerName,
      slotNumber,
      wonAt: now,
      playId
    };
  } else {
    // Check if all slots are now opened without a winner -> auto refresh slots for next cycle
    const allOpened = slots.every(s => s.status === 'opened');
    if (allOpened) {
      nextSlots = createInitialGachaSlots(board.totalSlots || slots.length);
      nextCycle += 1;
    }
  }

  const updatedBoard = {
    ...board,
    accumulatedPool: newPool,
    slots: nextSlots,
    roundCycle: nextCycle,
    status: nextStatus,
    winner: nextWinner,
    plays: [newPlay, ...(board.plays || [])]
  };

  return { updatedBoard, playRecord: newPlay, isWinner };
};
