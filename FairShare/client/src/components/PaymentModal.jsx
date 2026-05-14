import { useState } from 'react';
import { X, CreditCard, Lock, CheckCircle, XCircle, Loader } from 'lucide-react';
import { createOrder, verifyPayment } from '../api/payments';
import toast from 'react-hot-toast';

/* ─── Helper: format card number with spaces every 4 digits ─── */
const formatCardNumber = (val) =>
  val.replace(/\D/g, '').slice(0, 16).replace(/(.{4})/g, '$1 ').trim();

/* ─── Helper: format expiry MM/YY ─── */
const formatExpiry = (val) => {
  const digits = val.replace(/\D/g, '').slice(0, 4);
  if (digits.length >= 3) return digits.slice(0, 2) + '/' + digits.slice(2);
  return digits;
};

/* ─── Status enum ─── */
const STATUS = { IDLE: 'idle', PAYING: 'paying', SUCCESS: 'success', FAILED: 'failed' };

export default function PaymentModal({ txn, payeeId, groupId, onSuccess, onClose }) {
  const amount = txn?.amount;
  const payeeName = txn?.toName || txn?.to || 'Payee';

  const [status, setStatus] = useState(STATUS.IDLE);
  const [errorMsg, setErrorMsg] = useState('');
  const [flipped, setFlipped] = useState(false);

  // Card fields
  const [cardNumber, setCardNumber] = useState('');
  const [cardHolder, setCardHolder] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');

  /**
   * On submit: create the order then immediately verify through the gateway.
   * Both steps are merged so the button is only disabled during actual processing,
   * not while waiting for an upfront order-creation call.
   */
  const handlePay = async (e) => {
    e.preventDefault();
    setStatus(STATUS.PAYING);
    setErrorMsg('');
    try {
      // Step 1 — create a pending order
      const orderRes = await createOrder({ groupId, payeeId, amount });
      const orderId = orderRes.data?.data?.orderId;
      if (!orderId) throw new Error('Could not initialise payment order. Please try again.');

      // Step 2 — submit card details to the dummy gateway
      await verifyPayment({
        orderId,
        cardNumber: cardNumber.replace(/\s/g, ''),
        cardHolder,
        expiry,
        cvv,
      });

      setStatus(STATUS.SUCCESS);
      setTimeout(() => {
        onSuccess();
        onClose();
      }, 2000);
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Payment failed';
      setErrorMsg(msg);
      setStatus(STATUS.FAILED);
      toast.error(msg);
    }
  };

  const handleRetry = () => {
    setStatus(STATUS.IDLE);
    setErrorMsg('');
  };

  const isProcessing = status === STATUS.PAYING;

  /* ─── Derived card display ─── */
  const displayNumber = cardNumber || '•••• •••• •••• ••••';
  const displayName   = cardHolder || 'YOUR NAME';
  const displayExpiry = expiry || 'MM/YY';

  return (
    <div className="modal-backdrop" onClick={(e) => e.target === e.currentTarget && !isProcessing && onClose()}>
      <div className="modal-box payment-modal-box animate-fade-in">

        {/* ── Header ── */}
        <div className="payment-modal-header">
          <div>
            <h2 className="payment-modal-title">Pay Now</h2>
            <p className="payment-modal-subtitle">
              Paying <strong>{payeeName}</strong> &nbsp;·&nbsp;
              <span className="payment-amount-badge">₹{Number(amount).toFixed(2)}</span>
            </p>
          </div>
          <button className="btn-icon" onClick={onClose} disabled={isProcessing}>
            <X size={18} />
          </button>
        </div>

        {/* ── Success State ── */}
        {status === STATUS.SUCCESS && (
          <div className="payment-result-state success">
            <div className="payment-result-icon success-icon">
              <CheckCircle size={52} />
            </div>
            <h3>Payment Successful!</h3>
            <p>₹{Number(amount).toFixed(2)} sent to {payeeName}</p>
            <p className="payment-result-sub">Closing automatically…</p>
          </div>
        )}

        {/* ── Failed State ── */}
        {status === STATUS.FAILED && (
          <div className="payment-result-state failed">
            <div className="payment-result-icon failed-icon">
              <XCircle size={52} />
            </div>
            <h3>Payment Failed</h3>
            <p>{errorMsg}</p>
            <button className="btn btn-primary btn-sm" style={{ marginTop: '16px' }} onClick={handleRetry}>
              Try Again
            </button>
          </div>
        )}

        {/* ── Card Form ── */}
        {(status === STATUS.IDLE || status === STATUS.PAYING) && (
          <form onSubmit={handlePay} className="payment-form">

            {/* ── Visual Card ── */}
            <div className={`card-visual-wrapper ${flipped ? 'flipped' : ''}`}>
              {/* Front */}
              <div className="card-face card-front">
                <div className="card-chip">
                  <div className="chip-line" /><div className="chip-line" /><div className="chip-line" />
                </div>
                <div className="card-number-display">{displayNumber}</div>
                <div className="card-bottom-row">
                  <div>
                    <div className="card-label">Card Holder</div>
                    <div className="card-value">{displayName}</div>
                  </div>
                  <div>
                    <div className="card-label">Expires</div>
                    <div className="card-value">{displayExpiry}</div>
                  </div>
                  <CreditCard size={28} style={{ color: 'rgba(255,255,255,0.5)', alignSelf: 'flex-end' }} />
                </div>
              </div>
              {/* Back */}
              <div className="card-face card-back">
                <div className="card-stripe" />
                <div className="card-cvv-row">
                  <span className="card-label" style={{ color: '#aaa' }}>CVV</span>
                  <div className="card-cvv-box">{cvv ? '•'.repeat(cvv.length) : '•••'}</div>
                </div>
              </div>
            </div>

            {/* ── Test Card Hint ── */}
            <div className="payment-test-hint">
              <span>🧪 Test cards: </span>
              <code className="fail-card">4111 1111 1111 1111</code> = declined &nbsp;|&nbsp;
              any other 16-digit number = success
            </div>

            {/* ── Inputs ── */}
            <div className="payment-field-group">
              <label className="payment-label">Card Number</label>
              <input
                className="payment-input"
                type="text"
                inputMode="numeric"
                placeholder="1234 5678 9012 3456"
                maxLength={19}
                value={cardNumber}
                onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                required
              />
            </div>

            <div className="payment-field-group">
              <label className="payment-label">Cardholder Name</label>
              <input
                className="payment-input"
                type="text"
                placeholder="Name on card"
                value={cardHolder}
                onChange={(e) => setCardHolder(e.target.value.toUpperCase())}
                required
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div className="payment-field-group">
                <label className="payment-label">Expiry (MM/YY)</label>
                <input
                  className="payment-input"
                  type="text"
                  inputMode="numeric"
                  placeholder="MM/YY"
                  maxLength={5}
                  value={expiry}
                  onChange={(e) => setExpiry(formatExpiry(e.target.value))}
                  required
                />
              </div>
              <div className="payment-field-group">
                <label className="payment-label">CVV</label>
                <input
                  className="payment-input"
                  type="password"
                  inputMode="numeric"
                  placeholder="•••"
                  maxLength={4}
                  value={cvv}
                  onFocus={() => setFlipped(true)}
                  onBlur={() => setFlipped(false)}
                  onChange={(e) => setCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  required
                />
              </div>
            </div>

            {/* ── Submit ── */}
            <button
              type="submit"
              className="btn btn-primary payment-pay-btn"
              disabled={isProcessing}
            >
              {isProcessing ? (
                <>
                  <Loader size={16} className="spin-icon" />
                  Processing Payment…
                </>
              ) : (
                <>
                  <Lock size={15} />
                  Pay ₹{Number(amount).toFixed(2)} Securely
                </>
              )}
            </button>

            <p className="payment-secure-note">
              <Lock size={11} /> Secured by FairShare Payment Gateway (Demo)
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
