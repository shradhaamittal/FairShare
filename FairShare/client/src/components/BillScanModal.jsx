import { useState, useRef } from 'react';
import { X, ScanLine, Upload, CheckCircle, ChevronDown, Loader } from 'lucide-react';
import toast from 'react-hot-toast';
import { addExpense, extractBill } from '../api/expenses';

export default function BillScanModal({ groupId, members, currentUser, onClose }) {
  const fileRef = useRef();
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const [scanning, setScanning] = useState(false);
  
  // State for the structured itemized receipt
  const [items, setItems] = useState([]);
  const [paidBy, setPaidBy] = useState(currentUser?._id || '');
  const [loading, setLoading] = useState(false);

  // Defaults all members as checked for a new item
  const allMemberIds = members?.map((m) => m._id || m) || [];

  const handleFile = async (file) => {
    if (!file || !file.type.startsWith('image/')) return toast.error('Please upload an image file');
    setImage(file);
    setPreview(URL.createObjectURL(file));
    
    setScanning(true);
    try {
      const fd = new FormData();
      fd.append('billImage', file);
      
      const res = await extractBill(fd);
      const extractedArray = res.data?.data || [];
      
      if (extractedArray.length === 0) {
        toast.error("Could not find any items on this bill.");
      } else {
        toast.success(`Found ${extractedArray.length} items!`);
        // Map the items and assign all members by default
        const mappedItems = extractedArray.map(item => ({
          ...item,
          shareHolders: [...allMemberIds]
        }));
        setItems(mappedItems);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to analyze bill with AI');
    } finally {
      setScanning(false);
    }
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  };

  const toggleMemberForItem = (itemIndex, memberId) => {
    setItems(prevItems => {
      return prevItems.map((item, idx) => {
        if (idx === itemIndex) {
          const isSelected = item.shareHolders.includes(memberId);
          return {
            ...item,
            shareHolders: isSelected 
              ? item.shareHolders.filter(id => id !== memberId)
              : [...item.shareHolders, memberId]
          };
        }
        return item;
      });
    });
  };

  const handleItemChange = (index, field, value) => {
    setItems(prev => {
      const newItems = [...prev];
      newItems[index][field] = value;
      return newItems;
    });
  };

  const removeLineItem = (index) => {
    setItems(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!image) return toast.error('Please upload a bill image first');
    if (items.length === 0) return toast.error('No items to submit. Please upload a clear bill.');
    if (!paidBy) return toast.error('Select who paid the bill');
    
    // Validation pass
    for (let i = 0; i < items.length; i++) {
        if (!items[i].item.trim()) return toast.error(`Item #${i + 1} needs a description`);
        if (!items[i].amount || +items[i].amount <= 0) return toast.error(`Item #${i + 1} needs a valid amount`);
        if (items[i].shareHolders.length === 0) return toast.error(`'${items[i].item}' must be assigned to at least one person`);
    }

    setLoading(true);
    try {
      // Loop over and submit each dish as its own distinct expense
      const promises = items.map(itemObj => {
        const fd = new FormData();
        fd.append('groupId', groupId);
        fd.append('item', itemObj.item);
        fd.append('totalAmount', itemObj.amount);
        fd.append('paidBy', paidBy);
        fd.append('splitType', 'equal'); 
        
        itemObj.shareHolders.forEach(id => fd.append('shareHolders[]', id));
        return addExpense(fd);
      });

      await Promise.all(promises);
      toast.success('Itemized bill successfully added! 📄💸');
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not add some expenses');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal animate-slide-up" style={{ maxWidth: '560px' }}>
        <div className="modal-header">
          <h2 style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <ScanLine size={18} style={{ color: 'var(--accent-light)' }} /> Scan Bill
          </h2>
          <button className="btn-icon" onClick={onClose}><X size={16} /></button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {/* Drop zone */}
            {!preview ? (
              <div
                className={`bill-drop-zone${dragOver ? ' drag-over' : ''}`}
                onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={onDrop}
                onClick={() => fileRef.current.click()}
              >
                <input ref={fileRef} type="file" accept="image/*" onChange={(e) => handleFile(e.target.files[0])} />
                <Upload size={36} style={{ color: 'var(--accent-light)', marginBottom: '12px' }} />
                <div className="font-semibold" style={{ marginBottom: '4px' }}>Drop your bill here</div>
                <div className="text-sm text-muted">or click to browse — JPG, PNG, WEBP</div>
              </div>
            ) : (
              <div style={{ position: 'relative' }}>
                {scanning && (
                  <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.6)', borderRadius: 'var(--radius-sm)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '10px', zIndex: 2 }}>
                    <Loader size={28} style={{ color: 'var(--accent-light)', animation: 'spin 0.8s linear infinite' }} />
                    <span className="text-sm font-medium">Scanning bill…</span>
                  </div>
                )}
                <img src={preview} alt="Bill" className="bill-preview" />
                {!scanning && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '8px', color: 'var(--green)', fontSize: '0.82rem', fontWeight: 600 }}>
                    <CheckCircle size={14} /> Bill uploaded — fill in details below
                  </div>
                )}
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ marginTop: '8px' }}
                  onClick={() => { setImage(null); setPreview(null); setItems([]); }}
                >
                  Remove Target
                </button>
              </div>
            )}

            {/* Global Who Paid */}
            {(image && !scanning && items.length > 0) && (
                <div style={{ marginTop: '20px', padding: '15px', background: 'rgba(92,107,192,0.05)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border)' }}>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label" style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span>Who paid the whole bill?</span>
                            <span style={{ color: 'var(--accent-light)', fontWeight: 600 }}>
                                Total: ₹{(items.reduce((sum, i) => sum + (parseFloat(i.amount) || 0), 0)).toFixed(2)}
                            </span>
                        </label>
                        <div style={{ position: 'relative' }}>
                            <select
                                className="form-input"
                                style={{ appearance: 'none', paddingRight: '32px', cursor: 'pointer', background: 'var(--bg-card)' }}
                                value={paidBy}
                                onChange={(e) => setPaidBy(e.target.value)}
                            >
                                <option value="" style={{ background: '#1a1d27' }}>Select…</option>
                                {members?.map((m) => (
                                <option key={m._id || m} value={m._id || m} style={{ background: '#1a1d27' }}>
                                    {m.name || m.username || m}
                                </option>
                                ))}
                            </select>
                            <ChevronDown size={14} style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }} />
                        </div>
                    </div>
                </div>
            )}

            {/* Render the Itemized Lines */}
            {(image && !scanning && items.length > 0) && (
                <div style={{ marginTop: '20px', display: 'flex', flexDirection: 'column', gap: '15px' }}>
                    <h3 style={{ fontSize: '1rem', borderBottom: '1px solid var(--border)', paddingBottom: '8px' }}>Itemized Breakdown</h3>
                    
                    {items.map((itemObj, index) => (
                        <div key={index} style={{ padding: '12px', background: 'var(--bg-card)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border)' }}>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 100px 30px', gap: '10px', alignItems: 'center', marginBottom: '10px' }}>
                                <input
                                    className="form-input"
                                    value={itemObj.item}
                                    placeholder="Item name"
                                    onChange={(e) => handleItemChange(index, 'item', e.target.value)}
                                    style={{ padding: '6px 10px', fontSize: '0.9rem' }}
                                />
                                <input
                                    className="form-input"
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={itemObj.amount}
                                    placeholder="Amount"
                                    onChange={(e) => handleItemChange(index, 'amount', e.target.value)}
                                    style={{ padding: '6px 10px', fontSize: '0.9rem' }}
                                />
                                <button type="button" onClick={() => removeLineItem(index)} className="btn-icon" style={{ color: 'var(--red)', opacity: 0.7 }}>
                                    <X size={16} />
                                </button>
                            </div>
                            
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginRight: '4px' }}>Split with:</span>
                                {members?.map(m => {
                                    const mId = m._id || m;
                                    const isChecked = itemObj.shareHolders.includes(mId);
                                    const displayName = m.name || m.username || '?';
                                    return (
                                        <div 
                                            key={mId}
                                            onClick={() => toggleMemberForItem(index, mId)}
                                            style={{ 
                                                display: 'flex', alignItems: 'center', gap: '6px',
                                                padding: '4px 10px 4px 4px', borderRadius: '99px', cursor: 'pointer',
                                                fontSize: '0.75rem', fontWeight: '500', transition: 'all 0.2s',
                                                background: isChecked ? 'rgba(92,107,192,0.15)' : 'var(--bg-dark)',
                                                color: isChecked ? 'var(--text)' : 'var(--text-muted)',
                                                border: `1px solid ${isChecked ? 'var(--accent)' : 'var(--border)'}`,
                                                opacity: isChecked ? 1 : 0.6
                                            }}
                                            title={displayName}
                                        >
                                            <div style={{
                                                width: '20px', height: '20px', borderRadius: '50%',
                                                background: isChecked ? 'var(--accent)' : 'rgba(255,255,255,0.1)',
                                                color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                fontSize: '0.6rem', fontWeight: 'bold'
                                            }}>
                                                {displayName?.[0]?.toUpperCase() || '?'}
                                            </div>
                                            {displayName}
                                        </div>
                                    )
                                })}
                            </div>
                        </div>
                    ))}
                    
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => setItems([...items, { item: 'New Item', amount: 0, shareHolders: [...allMemberIds] }])}>
                        <X size={14} style={{ transform: 'rotate(45deg)' }} /> Add Missing Item
                    </button>
                </div>
            )}

          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading || scanning || items.length === 0}>
              {loading ? <><div className="spinner" /> Adding All…</> : <><CheckCircle size={14} /> Confirm Itemized Split</>}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
