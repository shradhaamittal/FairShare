import { useState } from 'react';
import { X, Receipt, ChevronDown } from 'lucide-react';
import toast from 'react-hot-toast';
import { addExpense } from '../api/expenses';

const SPLIT_TYPES = [
  { value: 'equal', label: 'Split Equally' },
  { value: 'settlement', label: 'Settlement' },
];

export default function AddExpenseModal({ groupId, members, currentUser, onClose }) {
  const [form, setForm] = useState({
    item: '',
    totalAmount: '',
    paidBy: currentUser?._id || '',
    splitType: 'equal',
  });
  // Equal split: all members checked by default
  const [shareHolders, setShareHolders] = useState(members?.map((m) => m._id || m) || []);
  const [loading, setLoading] = useState(false);

  const onCheck = (id) => {
    setShareHolders((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const perPerson = form.totalAmount && shareHolders.length
    ? (parseFloat(form.totalAmount) / shareHolders.length).toFixed(2)
    : null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.item.trim()) return toast.error('Item name is required');
    if (!form.totalAmount || isNaN(form.totalAmount) || +form.totalAmount <= 0)
      return toast.error('Enter a valid amount');
    if (!form.paidBy) return toast.error('Select who paid');
    if (shareHolders.length === 0) return toast.error('Select at least one member');

    setLoading(true);
    try {
      const fd = new FormData();
      fd.append('groupId', groupId);
      fd.append('item', form.item);
      fd.append('totalAmount', form.totalAmount);
      fd.append('paidBy', form.paidBy);
      fd.append('splitType', form.splitType);
      shareHolders.forEach((id) => fd.append('shareHolders[]', id));

      await addExpense(fd);
      toast.success('Expense added! 💸');
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not add expense');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal animate-slide-up">
        <div className="modal-header">
          <h2 style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Receipt size={18} style={{ color: 'var(--accent-light)' }} /> Add Expense
          </h2>
          <button className="btn-icon" onClick={onClose}><X size={16} /></button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-group">
              <label className="form-label">Description *</label>
              <input
                className="form-input"
                placeholder="Dinner, Uber, Groceries…"
                value={form.item}
                onChange={(e) => setForm({ ...form, item: e.target.value })}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div className="form-group">
                <label className="form-label">Total Amount (₹) *</label>
                <input
                  className="form-input"
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                  value={form.totalAmount}
                  onChange={(e) => setForm({ ...form, totalAmount: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Split Type</label>
                <div style={{ position: 'relative' }}>
                  <select
                    className="form-input"
                    style={{ appearance: 'none', paddingRight: '32px', cursor: 'pointer', background: 'rgba(255,255,255,0.04)' }}
                    value={form.splitType}
                    onChange={(e) => setForm({ ...form, splitType: e.target.value })}
                  >
                    {SPLIT_TYPES.map((t) => (
                      <option key={t.value} value={t.value} style={{ background: '#1a1d27' }}>{t.label}</option>
                    ))}
                  </select>
                  <ChevronDown size={14} style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }} />
                </div>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Paid By</label>
              <div style={{ position: 'relative' }}>
                <select
                  className="form-input"
                  style={{ appearance: 'none', paddingRight: '32px', cursor: 'pointer', background: 'rgba(255,255,255,0.04)' }}
                  value={form.paidBy}
                  onChange={(e) => setForm({ ...form, paidBy: e.target.value })}
                >
                  <option value="" style={{ background: '#1a1d27' }}>Select member…</option>
                  {members?.map((m) => (
                    <option key={m._id || m} value={m._id || m} style={{ background: '#1a1d27' }}>
                      {m.name || m.username || m}
                    </option>
                  ))}
                </select>
                <ChevronDown size={14} style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }} />
              </div>
            </div>

            {/* Shareholders */}
            <div className="form-group">
              <label className="form-label">
                Split Between
                {perPerson && (
                  <span className="badge badge-purple" style={{ marginLeft: '8px' }}>₹{perPerson} each</span>
                )}
              </label>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '180px', overflowY: 'auto', paddingRight: '4px' }}>
                {members?.map((m) => {
                  const id = m._id || m;
                  const label = m.name || m.username || m;
                  return (
                    <label key={id} style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer', padding: '8px 10px', borderRadius: '8px', background: shareHolders.includes(id) ? 'rgba(92,107,192,0.12)' : 'transparent', border: '1px solid', borderColor: shareHolders.includes(id) ? 'var(--accent)' : 'transparent', transition: 'all 0.15s' }}>
                      <input
                        type="checkbox"
                        checked={shareHolders.includes(id)}
                        onChange={() => onCheck(id)}
                        style={{ accentColor: 'var(--accent-light)', width: '16px', height: '16px' }}
                      />
                      <div className="avatar avatar-sm">{(label[0] || '?').toUpperCase()}</div>
                      <span className="text-sm font-medium">{label}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? <><div className="spinner" /> Adding…</> : 'Add Expense'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
