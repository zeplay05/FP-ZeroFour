import React, { useState, useEffect } from 'react';
import {
  X,
  Check,
  Copy,
  Upload,
  Download,
  CreditCard,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  User,
  Phone,
  FileImage,
  Sparkles,
  Trophy,
  RotateCcw
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { getPromptPayQrUrl, DEFAULT_PAYMENT_CONFIG } from '../utils/promptpay';

function compressImage(file, maxWidth = 800, quality = 0.75) {
  return new Promise((resolve, reject) => {
    if (!file) return resolve(null);
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = (e) => {
      const img = new Image();
      img.onerror = () => resolve(e.target.result);
      img.onload = () => {
        try {
          let width = img.width;
          let height = img.height;
          if (width > maxWidth) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', quality));
        } catch (err) {
          resolve(e.target.result);
        }
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
}

export function GachaDrawModal({
  isOpen,
  onClose,
  board,
  slotNumber,
  paymentConfig = DEFAULT_PAYMENT_CONFIG,
  onConfirmPlay
}) {
  const [step, setStep] = useState('payment'); // 'payment' | 'revealing' | 'result'
  const [customerName, setCustomerName] = useState('');
  const [customerContact, setCustomerContact] = useState('');
  const [slipPreview, setSlipPreview] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isFlipped, setIsFlipped] = useState(false);
  const [drawResult, setDrawResult] = useState(null); // { isWinner, playRecord }
  const [copiedAcc, setCopiedAcc] = useState(false);
  const [copiedAmount, setCopiedAmount] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    if (isOpen) {
      setStep('payment');
      setSlipPreview(null);
      setIsSubmitting(false);
      setIsFlipped(false);
      setDrawResult(null);
      setErrorMessage('');
    }
  }, [isOpen, slotNumber]);

  if (!isOpen || !board || !slotNumber) return null;

  const pricePerPlay = Number(board.pricePerPlay) || 200;
  const promptPayTarget = paymentConfig?.promptPayId || DEFAULT_PAYMENT_CONFIG.promptPayId;
  const qrUrl = paymentConfig?.qrImageUrl || getPromptPayQrUrl(promptPayTarget, pricePerPlay);

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMessage('');
    try {
      const base64 = await compressImage(file, 800, 0.75);
      setSlipPreview(base64);
    } catch (err) {
      setErrorMessage('ไม่สามารถโหลดรูปภาพสลิปได้ กรุณาลองใหม่อีกครั้ง');
    }
  };

  const handleCopyAcc = async () => {
    const acc = paymentConfig?.bankAccount || DEFAULT_PAYMENT_CONFIG.bankAccount;
    try {
      await navigator.clipboard.writeText(acc);
      setCopiedAcc(true);
      setTimeout(() => setCopiedAcc(false), 2000);
    } catch (e) {}
  };

  const handleCopyAmount = async () => {
    try {
      await navigator.clipboard.writeText(String(pricePerPlay));
      setCopiedAmount(true);
      setTimeout(() => setCopiedAmount(false), 2000);
    } catch (e) {}
  };

  const handleSubmitAndReveal = async (e) => {
    e.preventDefault();
    if (!customerName.trim()) {
      setErrorMessage('กรุณาระบุชื่อเฟสบุ๊คจริงของคุณ (จะได้ตามได้ง่ายถ้าถูกรางวัล)');
      return;
    }
    if (!slipPreview) {
      setErrorMessage('กรุณาแนบสลิปการโอนเงินก่อนเปิดการ์ดลุ้นรางวัล');
      return;
    }

    try {
      setIsSubmitting(true);
      setErrorMessage('');

      const result = await onConfirmPlay(slotNumber, {
        customerName: customerName.trim(),
        customerContact: customerContact.trim(),
        slipImage: slipPreview
      });

      setDrawResult(result);
      setStep('revealing');
      setIsFlipped(false);

      // Suspense shake for 1.5s then 3D flip!
      setTimeout(() => {
        setIsFlipped(true);
        setStep('result');
        if (result?.isWinner) {
          try {
            confetti({
              particleCount: 120,
              spread: 90,
              origin: { y: 0.55 }
            });
            setTimeout(() => {
              confetti({ particleCount: 80, spread: 100, origin: { y: 0.45 } });
            }, 350);
          } catch (err) {}
        }
      }, 1500);
    } catch (err) {
      setErrorMessage(err?.message || 'เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="payment-checkout-backdrop animate-fade-in"
      onClick={() => {
        if (step !== 'revealing') onClose();
      }}
    >
      <div
        className="payment-checkout-card gacha-draw-modal-card animate-scale-up"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
      >
        {/* Header */}
        <div className="checkout-header-bar">
          <div className="checkout-header-title-wrap">
            <span className="checkout-badge-pill">
              <Sparkles size={13} /> จุ่มวัดดวง · การ์ดใบที่ #{slotNumber}
            </span>
            <h3 className="checkout-main-title">
              {step === 'payment' && `ชำระเงินเพื่อเปิดการ์ดใบที่ #${slotNumber}`}
              {step === 'revealing' && `✨ กำลังเปิดการ์ดใบที่ #${slotNumber}...`}
              {step === 'result' && (drawResult?.isWinner ? '🏆 ยินดีด้วย! คุณได้รางวัลใหญ่!' : '😅 ใบนี้ยังไม่มีดวง!')}
            </h3>
          </div>
          {step !== 'revealing' && (
            <button
              type="button"
              className="checkout-btn-close"
              onClick={onClose}
              aria-label="ปิดหน้าต่าง"
            >
              <X size={18} />
            </button>
          )}
        </div>

        {/* STEP 1: PAYMENT FORM */}
        {step === 'payment' && (
          <form onSubmit={handleSubmitAndReveal} className="checkout-form-container">
            {errorMessage && (
              <div className="checkout-alert-error animate-fade-in">
                <AlertCircle size={16} />
                <span>{errorMessage}</span>
              </div>
            )}

            <div className="checkout-body-grid">
              {/* Column 1: Selected Slot + QR + Bank */}
              <div className="checkout-col-qr">
                <div className="gacha-selected-slot-banner">
                  <div className="gacha-slot-mini-thumb-wrap">
                    <img src={board.prizeImage} alt={board.title} className="gacha-slot-mini-thumb" />
                  </div>
                  <div className="gacha-slot-meta">
                    <span className="gacha-slot-board-title">{board.title}</span>
                    <span className="gacha-slot-pick-tag">
                      เลือกการ์ดใบที่ <strong>#{slotNumber}</strong>
                    </span>
                    <span className="gacha-slot-price-tag">
                      ค่าลุ้น: <strong className="text-gold">{pricePerPlay.toLocaleString()} บาท</strong>
                    </span>
                  </div>
                </div>

                {/* PromptPay QR */}
                <div className="checkout-qr-frame-box">
                  <div className="qr-badge-header">
                    <span className="qr-thai-tag">THAI QR PAYMENT</span>
                    <span className="qr-promptpay-tag">พร้อมเพย์ PromptPay</span>
                  </div>
                  <div className="qr-image-wrapper">
                    <img src={qrUrl} alt="PromptPay QR Code" className="checkout-qr-image" />
                  </div>
                  <span className="qr-scan-hint-text">
                    📱 สแกน QR Code ด้วยแอปธนาคารทุกแห่ง
                  </span>
                  <a
                    href={qrUrl}
                    download={`promptpay-gacha-${pricePerPlay}thb.png`}
                    className="btn-download-qr-action"
                    target="_blank"
                    rel="noreferrer"
                  >
                    <Download size={14} /> บันทึกภาพ QR Code ลงเครื่อง
                  </a>
                </div>

                {/* Bank Info */}
                <div className="bank-account-info-card">
                  <div className="bank-card-header">
                    <CreditCard size={14} className="text-cyan" />
                    <span>โอนผ่านเลขบัญชีธนาคาร</span>
                  </div>
                  <div className="bank-meta-details">
                    <div className="bank-row">
                      <span className="bank-lbl">ธนาคาร:</span>
                      <span className="bank-val text-brand-teal">
                        {paymentConfig?.bankName || DEFAULT_PAYMENT_CONFIG.bankName}
                      </span>
                    </div>
                    <div className="bank-row">
                      <span className="bank-lbl">ชื่อบัญชี:</span>
                      <span className="bank-val text-white font-bold">
                        {paymentConfig?.accountName || DEFAULT_PAYMENT_CONFIG.accountName}
                      </span>
                    </div>
                    <div className="bank-acc-number-row">
                      <span className="acc-num-code font-mono">
                        {paymentConfig?.bankAccount || DEFAULT_PAYMENT_CONFIG.bankAccount}
                      </span>
                      <button type="button" onClick={handleCopyAcc} className="btn-copy-chip">
                        {copiedAcc ? <Check size={12} className="text-emerald" /> : <Copy size={12} />}
                        <span>{copiedAcc ? 'คัดลอกแล้ว' : 'คัดลอก'}</span>
                      </button>
                    </div>
                    <div className="bank-amount-to-pay-row">
                      <span className="amount-label-txt">ยอดโอนเป๊ะ:</span>
                      <span className="amount-val-txt text-gold">{pricePerPlay.toLocaleString()} บาท</span>
                      <button type="button" onClick={handleCopyAmount} className="btn-copy-chip">
                        {copiedAmount ? <Check size={12} className="text-emerald" /> : <Copy size={12} />}
                        <span>{copiedAmount ? 'คัดลอกแล้ว' : 'คัดลอก'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Column 2: Player Details & Slip */}
              <div className="checkout-col-form">
                <div className="customer-inputs-panel">
                  <div className="checkout-field-block">
                    <label className="checkout-field-label">
                      <User size={14} className="text-purple" />
                      <span>ชื่อเฟสบุ๊ค หรือชื่อผู้เล่น <strong className="text-rose-400">*</strong></span>
                    </label>
                    <input
                      type="text"
                      className="checkout-input-styled"
                      placeholder="ระบุชื่อเฟสจริง เช่น สมชาย ใจดี / Filmx Rux"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      required
                    />
                    <span className="checkout-field-tip">
                      ระบุชื่อเฟสจริงๆ จะได้ตามได้ง่ายถ้าถูกรางวัล
                    </span>
                  </div>

                  <div className="checkout-field-block">
                    <label className="checkout-field-label">
                      <Phone size={14} className="text-purple" />
                      <span>เบอร์โทรศัพท์ / LINE ID (ไม่บังคับ)</span>
                    </label>
                    <input
                      type="text"
                      className="checkout-input-styled"
                      placeholder="เช่น 081-234-5678 หรือ LINE ID"
                      value={customerContact}
                      onChange={(e) => setCustomerContact(e.target.value)}
                    />
                  </div>
                </div>

                {/* Slip Upload */}
                <div className="slip-upload-panel">
                  <div className="slip-panel-header">
                    <div className="slip-header-title">
                      <FileImage size={15} className="text-neon-cyan" />
                      <span>แนบสลิปการโอนเงิน <strong className="text-rose-400">*</strong></span>
                    </div>
                    {slipPreview && (
                      <span className="slip-attached-status">
                        <Check size={12} /> แนบสลิปแล้ว
                      </span>
                    )}
                  </div>

                  <input
                    type="file"
                    id="gacha-slip-file-input"
                    className="slip-hidden-file-input"
                    accept="image/*"
                    onChange={handleFileChange}
                  />

                  {slipPreview ? (
                    <div className="slip-uploaded-box animate-fade-in">
                      <div className="slip-preview-img-frame">
                        <img src={slipPreview} alt="สลิปโอนเงิน" className="slip-preview-thumb" />
                      </div>
                      <div className="slip-uploaded-info">
                        <span className="slip-success-txt">✓ บันทึกภาพสลิปเรียบร้อย</span>
                        <span className="slip-sub-tip">กดปุ่มด้านล่างเพื่อเปิดการ์ดลุ้นรางวัลทันที!</span>
                        <label htmlFor="gacha-slip-file-input" className="btn-reselect-slip">
                          <RefreshCw size={13} />
                          <span>เลือกรูปสลิปใหม่</span>
                        </label>
                      </div>
                    </div>
                  ) : (
                    <label htmlFor="gacha-slip-file-input" className="slip-dropzone-styled">
                      <div className="dropzone-icon-circle">
                        <Upload size={24} />
                      </div>
                      <div className="dropzone-text-group">
                        <strong className="dropzone-main-text">แตะที่นี่เพื่อแนบสลิปโอนเงิน</strong>
                        <span className="dropzone-sub-text">
                          รองรับรูปถ่ายจากกล้อง หรือรูปบันทึกจากแอปธนาคาร (JPG, PNG)
                        </span>
                      </div>
                    </label>
                  )}
                </div>

                <button
                  type="submit"
                  className="btn-confirm-checkout-order gacha-submit-btn"
                  disabled={isSubmitting || !customerName.trim() || !slipPreview}
                >
                  {isSubmitting ? (
                    <>
                      <RefreshCw size={18} className="animate-spin" />
                      <span>กำลังเตรียมเปิดการ์ด...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles size={18} />
                      <span className="btn-confirm-txt">ชำระเงิน & เปิดการ์ดเลย!</span>
                      <span className="btn-confirm-pill-amt">{pricePerPlay.toLocaleString()} ฿</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </form>
        )}

        {/* STEP 2 & 3: 3D CARD FLIP REVEAL ANIMATION & RESULT */}
        {(step === 'revealing' || step === 'result') && (
          <div className="gacha-reveal-stage animate-fade-in">
            <div className={`gacha-flip-card-scene ${step === 'revealing' ? 'is-shaking' : ''}`}>
              <div className={`gacha-flip-card-inner ${isFlipped ? 'is-flipped' : ''}`}>
                {/* Card Front (Face-down Mystery Back) */}
                <div className="gacha-flip-face gacha-flip-front">
                  <div className="mystery-card-pattern">
                    <span className="mystery-slot-num">#{slotNumber}</span>
                    <div className="mystery-emblem-circle">
                      <Sparkles size={40} className="text-gold animate-pulse" />
                    </div>
                    <span className="mystery-brand-text">FP ZEROFOUR</span>
                    <span className="mystery-sub-text">กำลังเปิดการ์ดลุ้นโชค...</span>
                  </div>
                </div>

                {/* Card Back (Revealed Result) */}
                <div className={`gacha-flip-face gacha-flip-back ${drawResult?.isWinner ? 'is-winner' : 'is-miss'}`}>
                  {drawResult?.isWinner ? (
                    <div className="reveal-winner-content">
                      <div className="winner-crown-badge">
                        <Trophy size={22} /> <span>JACKPOT WINNER!</span>
                      </div>
                      <img src={board.prizeImage} alt={board.title} className="reveal-prize-img" />
                      <h4 className="reveal-prize-title">{board.title}</h4>
                      <span className="reveal-winner-tag">ใบที่ #{slotNumber} · คุณ {customerName}</span>
                    </div>
                  ) : (
                    <div className="reveal-miss-content">
                      <div className="miss-icon-circle">
                        <RotateCcw size={38} />
                      </div>
                      <h4 className="reveal-miss-title">ใบนี้ยังไม่มีดวง!</h4>
                      <p className="reveal-miss-sub">
                        การ์ดใบที่ #{slotNumber} ยังไม่เจอรางวัล<br />
                        ลุ้นใหม่ใบหน้านะครับ โอกาสออกรางวัลใกล้เข้ามาแล้ว!
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {step === 'revealing' && (
              <p className="gacha-suspense-caption">
                🔮 กำลังสุ่มเปิดการ์ดใบที่ #{slotNumber} ให้คุณ <strong>{customerName}</strong>...
              </p>
            )}

            {step === 'result' && (
              <div className="gacha-result-footer animate-fade-in">
                <div className="gacha-result-summary-pill">
                  <span>ผู้เล่น: <strong className="text-cyan">{customerName}</strong></span>
                  <span>·</span>
                  <span>ใบที่: <strong className="text-gold">#{slotNumber}</strong></span>
                  <span>·</span>
                  <span>ยอดโอน: <strong className="text-emerald">{pricePerPlay.toLocaleString()} ฿</strong></span>
                </div>

                {drawResult?.isWinner ? (
                  <p className="gacha-winner-notice">
                    🎉 ยินดีด้วยครับ! แอดมินจะตรวจสอบสลิปและติดต่อจัดส่งรางวัลให้คุณ <strong>{customerName}</strong> ทันทีครับ
                  </p>
                ) : (
                  <p className="gacha-miss-notice">
                    บันทึกการเล่นและสลิปเรียบร้อยแล้ว สามารถเลือกเปิดการ์ดใบอื่นต่อได้เลยครับ!
                  </p>
                )}

                <button type="button" className="btn-back-to-boards" onClick={onClose}>
                  <span>{drawResult?.isWinner ? 'กลับสู่หน้ากระดานวัดดวง' : 'ลุ้นใหม่ใบอื่นต่อเลย!'}</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default GachaDrawModal;
