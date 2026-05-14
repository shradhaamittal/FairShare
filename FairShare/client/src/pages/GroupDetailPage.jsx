import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Plus, ScanLine, Users, Receipt, ArrowRight,
  Banknote, Trash2, CheckCircle, Clock, UserPlus, CreditCard
} from 'lucide-react';
import toast from 'react-hot-toast';
import { getGroupDetails, settleGroup, deleteGroup } from '../api/groups';
import { useAuth } from '../context/AuthContext';
import AddExpenseModal from '../components/AddExpenseModal';
import BillScanModal from '../components/BillScanModal';
import AddMemberModal from '../components/AddMemberModal';
import PaymentModal from '../components/PaymentModal';
import { AvatarIcon } from '../components/Sidebar';

export default function GroupDetailPage() {
  const { groupId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [group, setGroup] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [showScan, setShowScan] = useState(false);
  const [showAddMember, setShowAddMember] = useState(false);
  const [settlements, setSettlements] = useState(null);
  const [settling, setSettling] = useState(false);
  const [activeTab, setActiveTab] = useState('expenses'); // 'expenses' | 'members' | 'settle'
  const [deleting, setDeleting] = useState(false);
  // paymentTarget holds { txn, index, payeeId } when the PaymentModal is open
  const [paymentTarget, setPaymentTarget] = useState(null);

  const loadGroup = () => {
    setLoading(true);
    getGroupDetails(groupId)
      .then((res) => setGroup(res.data?.data || null))
      .catch(() => toast.error('Failed to load group'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { loadGroup(); }, [groupId]);

  const handleSettle = async () => {
    setSettling(true);
    try {
      const res = await settleGroup(groupId);
      setSettlements(res.data?.data || []);
      setActiveTab('settle');
    } catch {
      toast.error('Could not calculate settlements');
    } finally {
      setSettling(false);
    }
  };

  const handleRecordPayment = (txn, index) => {
    // Resolve the payee ObjectId from the members list
    const payee = members.find(m => (m.name || m.username || m) === (txn.toName || txn.to));
    if (!payee) {
      toast.error('Could not identify the payee');
      return;
    }
    // Open the PaymentModal instead of directly settling
    setPaymentTarget({ txn, index, payeeId: payee._id || payee });
  };

  const handlePaymentSuccess = () => {
    toast.success('Payment successful! Settlement recorded 🎉');
    loadGroup();
    setSettlements(null);
    setActiveTab('expenses');
  };

  const handleDeleteGroup = async () => {
    if (!window.confirm("Are you sure you want to permanently delete this group? All expenses and records will be lost.")) return;
    setDeleting(true);
    try {
      await deleteGroup(groupId);
      toast.success('Group deleted successfully! 🗑️');
      navigate('/groups');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete group');
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '80px' }}>
        <div className="spinner spinner-lg" />
      </div>
    );
  }

  if (!group) {
    return (
      <div className="empty-state">
        <Receipt size={48} />
        <h3>Group not found</h3>
        <button className="btn btn-ghost btn-sm" onClick={() => navigate('/groups')}>
          <ArrowLeft size={14} /> Back to Groups
        </button>
      </div>
    );
  }

  const members = group.members || [];
  const expenses = group.expenses || [];

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '16px', marginBottom: '28px', flexWrap: 'wrap' }}>
        <button className="btn-icon" onClick={() => navigate('/groups')} style={{ marginTop: '4px' }}>
          <ArrowLeft size={16} />
        </button>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '6px' }}>
            <div className="avatar avatar-lg">{group?.name?.slice(0, 2)?.toUpperCase() || '?'}</div>
            <div>
              <h1 style={{ fontSize: '1.6rem', fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.2 }}>{group.name}</h1>
              {group.description && <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginTop: '2px' }}>{group.description}</p>}
            </div>
          </div>
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            <span className="badge badge-purple"><Users size={10} style={{ marginRight: '4px' }} />{members.length} members</span>
            <span className="badge badge-yellow"><Receipt size={10} style={{ marginRight: '4px' }} />{expenses.length} expenses</span>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '10px', flexShrink: 0 }}>
          <button className="btn btn-ghost btn-sm" onClick={() => setShowScan(true)}>
            <ScanLine size={15} /> Scan Bill
          </button>
          <button className="btn btn-primary btn-sm" onClick={() => setShowAdd(true)}>
            <Plus size={15} /> Add Expense
          </button>
          <button className="btn btn-success btn-sm" onClick={handleSettle} disabled={settling}>
            {settling ? <div className="spinner" style={{ width: '14px', height: '14px' }} /> : <Banknote size={15} />}
            Settle
          </button>
          {user?._id === group?.createdBy && (
            <button 
              className="btn btn-ghost btn-sm" 
              onClick={handleDeleteGroup} 
              disabled={deleting}
              title="Delete Group"
              style={{ color: 'var(--red)', padding: '0 8px' }}
            >
              {deleting ? <div className="spinner" style={{ width: '15px', height: '15px', borderWidth: '2px' }} /> : <Trash2 size={16} />}
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '4px', background: 'var(--bg-card)', borderRadius: 'var(--radius-sm)', padding: '4px', marginBottom: '20px', width: 'fit-content', border: '1px solid var(--border)' }}>
        {[
          { id: 'expenses', label: 'Expenses', icon: Receipt },
          { id: 'members', label: 'Members', icon: Users },
          ...(settlements !== null ? [{ id: 'settle', label: 'Settlement', icon: CheckCircle }] : []),
        ].map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '7px 16px', borderRadius: '6px', fontSize: '0.85rem', fontWeight: 600, transition: 'all 0.15s', background: activeTab === id ? 'var(--accent)' : 'transparent', color: activeTab === id ? '#fff' : 'var(--text-secondary)' }}
          >
            <Icon size={14} /> {label}
          </button>
        ))}
      </div>

      {/* Tab: Expenses */}
      {activeTab === 'expenses' && (
        <div className="card" style={{ padding: '8px 0' }}>
          {expenses.length === 0 ? (
            <div className="empty-state">
              <Receipt size={44} />
              <h3>No expenses yet</h3>
              <p>Add your first expense or scan a bill to get started</p>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button className="btn btn-ghost btn-sm" onClick={() => setShowScan(true)}><ScanLine size={13} /> Scan Bill</button>
                <button className="btn btn-primary btn-sm" onClick={() => setShowAdd(true)}><Plus size={13} /> Add Expense</button>
              </div>
            </div>
          ) : (
            expenses.map((expense) => (
              <ExpenseRow key={expense._id} expense={expense} currentUserId={user?._id} />
            ))
          )}
        </div>
      )}

      {/* Tab: Members */}
      {activeTab === 'members' && (
        <div className="card" style={{ padding: '8px 0' }}>
          <div style={{ display: 'flex', justifyContent: 'flex-end', padding: '0 16px', marginBottom: '8px' }}>
            <button className="btn btn-ghost btn-sm" onClick={() => setShowAddMember(true)}>
              <UserPlus size={14} style={{ marginRight: '6px' }} /> Add Friend
            </button>
          </div>
          {members.map((m) => (
            <div key={m._id || m} className="expense-row">
              <AvatarFallback member={m} size="md" />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="font-medium truncate">{m.name || m.username || m}</div>
                <div className="text-sm text-muted">@{m.username || m}</div>
              </div>
              {m._id === group.createdBy && (
                <span className="badge badge-purple">Admin</span>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Tab: Settlement */}
      {activeTab === 'settle' && settlements !== null && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {settlements.length === 0 ? (
            <div className="card">
              <div className="empty-state">
                <CheckCircle size={44} style={{ color: 'var(--green)' }} />
                <h3 style={{ color: 'var(--green)' }}>All settled up!</h3>
                <p>Everyone in this group is even. No payments needed.</p>
              </div>
            </div>
          ) : (
            <>
              <div style={{ marginBottom: '4px' }}>
                <div className="text-sm text-muted">{settlements.length} payment{settlements.length > 1 ? 's' : ''} needed to settle up</div>
              </div>
              {settlements.map((txn, i) => (
                <div key={i} className="settlement-card">
                  <div className="avatar avatar-md">
                    {(txn.fromName || txn.from)?.[0]?.toUpperCase() || '?'}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="font-semibold text-sm">{txn.fromName || txn.from}</div>
                    <div className="text-xs text-muted">pays</div>
                  </div>
                  <ArrowRight size={18} className="settle-arrow" />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="font-semibold text-sm">{txn.toName || txn.to}</div>
                    <div className="font-bold text-green" style={{ fontSize: '1rem' }}>₹{txn.amount?.toFixed(2)}</div>
                  </div>
                  <div className="avatar avatar-md">
                    {(txn.toName || txn.to)?.[0]?.toUpperCase() || '?'}
                  </div>
                  {/* Pay Now button — opens PaymentModal gateway flow */}
                  {((txn.fromName || txn.from) === (user?.name || user?.username)) && (
                    <button
                      className="btn btn-primary btn-sm"
                      style={{ marginLeft: '12px', padding: '6px 14px', gap: '6px' }}
                      onClick={() => handleRecordPayment(txn, i)}
                    >
                      <CreditCard size={13} /> Pay Now
                    </button>
                  )}
                </div>
              ))}
            </>
          )}
        </div>
      )}

      {showAdd && (
        <AddExpenseModal
          groupId={groupId}
          members={members}
          currentUser={user}
          onClose={() => { setShowAdd(false); loadGroup(); }}
        />
      )}
      {showScan && (
        <BillScanModal
          groupId={groupId}
          members={members}
          currentUser={user}
          onClose={() => { setShowScan(false); loadGroup(); }}
        />
      )}
      {showAddMember && (
        <AddMemberModal
          groupId={groupId}
          currentMembers={members}
          onClose={() => { setShowAddMember(false); loadGroup(); }}
        />
      )}
      {paymentTarget && (
        <PaymentModal
          txn={paymentTarget.txn}
          payeeId={paymentTarget.payeeId}
          groupId={groupId}
          onSuccess={handlePaymentSuccess}
          onClose={() => setPaymentTarget(null)}
        />
      )}
    </div>
  );
}

function ExpenseRow({ expense, currentUserId }) {
  const paidByMe = expense.paidBy?._id === currentUserId || expense.paidBy === currentUserId;
  const date = expense.createdAt ? new Date(expense.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : '';

  return (
    <div className="expense-row">
      <div className="expense-icon">
        <Receipt size={18} style={{ color: 'var(--accent-light)' }} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div className="font-medium truncate">{expense.item || 'Expense'}</div>
        <div className="text-xs text-muted" style={{ display: 'flex', alignItems: 'center', gap: '4px', marginTop: '2px' }}>
          <Clock size={10} /> {date}
          {expense.billImageUrl && (
            <span className="badge badge-purple" style={{ marginLeft: '6px', fontSize: '0.65rem' }}>📄 Bill</span>
          )}
        </div>
      </div>
      <div style={{ textAlign: 'right', flexShrink: 0 }}>
        <div className="font-semibold">₹{expense.totalAmount?.toFixed(2)}</div>
        <div className={`text-xs ${paidByMe ? 'text-green' : 'text-muted'}`}>
          {paidByMe ? 'you paid' : `${expense.paidBy?.name || expense.paidBy?.username || 'someone'} paid`}
        </div>
      </div>
    </div>
  );
}

function AvatarFallback({ member, size = 'md' }) {
  const name = member?.name || member?.username || member || '?';
  return member?.profilePicture
    ? <img src={member.profilePicture} alt={name} className={`avatar avatar-${size}`} />
    : <div className={`avatar avatar-${size}`}>{name?.[0]?.toUpperCase() || '?'}</div>;
}
