'use client';

import { FormEvent, useEffect, useState } from 'react';
import { MapPin, Plus, CheckCircle2, Trash2, Edit3, User, Phone, Loader2, X } from 'lucide-react';

interface Address {
  id: string;
  name: string;
  phone: string;
  address: string;
  primary: boolean;
}

export default function AddressPage() {
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ name: '', phone: '', address: '', primary: false });

  useEffect(() => {
    let active = true;
    async function loadAddresses() {
      try {
        const res = await fetch('/api/account/addresses', { cache: 'no-store' });
        const data = await res.json();
        if (active && data.success && Array.isArray(data.addresses)) {
          setAddresses(data.addresses);
        }
      } catch {
        if (active) setError('Không thể tải sổ địa chỉ. Vui lòng thử lại.');
      } finally {
        if (active) setLoading(false);
      }
    }
    loadAddresses();
    return () => {
      active = false;
    };
  }, []);

  const openAddForm = () => {
    setEditingId(null);
    setForm({ name: '', phone: '', address: '', primary: addresses.length === 0 });
    setError('');
    setShowForm(true);
  };

  const openEditForm = (addr: Address) => {
    setEditingId(addr.id);
    setForm({ name: addr.name, phone: addr.phone, address: addr.address, primary: addr.primary });
    setError('');
    setShowForm(true);
  };

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!form.name.trim() || !form.address.trim()) {
      setError('Vui lòng nhập đầy đủ họ tên và địa chỉ giao hàng.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      const res = await fetch('/api/account/addresses', {
        method: editingId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingId ? { id: editingId, ...form } : form),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.error || 'Không thể lưu địa chỉ.');
        return;
      }
      setAddresses(data.addresses || []);
      setShowForm(false);
      setEditingId(null);
      setForm({ name: '', phone: '', address: '', primary: false });
    } catch {
      setError('Lỗi kết nối khi lưu địa chỉ.');
    } finally {
      setSaving(false);
    }
  };

  const removeAddress = async (id: string) => {
    setSaving(true);
    setError('');
    try {
      const res = await fetch(`/api/account/addresses?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
      const data = await res.json();
      if (res.ok && data.success) {
        setAddresses(data.addresses || []);
      } else {
        setError(data.error || 'Không thể xóa địa chỉ.');
      }
    } catch {
      setError('Lỗi kết nối khi xóa địa chỉ.');
    } finally {
      setSaving(false);
    }
  };

  const setPrimary = async (id: string) => {
    setSaving(true);
    setError('');
    try {
      const res = await fetch('/api/account/addresses', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, primary: true }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setAddresses(data.addresses || []);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px', flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ fontSize: '22px', fontWeight: 800, color: '#0f172a', margin: 0 }}>Địa chỉ giao hàng</h1>
          <p style={{ fontSize: '13px', color: '#64748b', margin: '4px 0 0 0' }}>
            Quản lý sổ địa chỉ nhận hàng được lưu đồng bộ theo tài khoản PCHub của bạn
          </p>
        </div>
        <button
          type="button"
          onClick={openAddForm}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '10px 18px',
            background: '#2563eb',
            color: '#ffffff',
            border: 'none',
            borderRadius: '10px',
            fontSize: '13px',
            fontWeight: 700,
            cursor: 'pointer',
            boxShadow: '0 2px 8px rgba(37,99,235,0.25)',
          }}
        >
          <Plus size={16} /> Thêm địa chỉ mới
        </button>
      </div>

      {error && (
        <div style={{ padding: '12px 14px', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '10px', color: '#dc2626', fontSize: '13px' }}>
          {error}
        </div>
      )}

      {/* Add/Edit Form */}
      {showForm && (
        <form
          onSubmit={submit}
          style={{
            background: '#ffffff',
            border: '1px solid #cbd5e1',
            borderRadius: '14px',
            padding: '20px',
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: '#0f172a' }}>
              {editingId ? 'Chỉnh sửa địa chỉ' : 'Thêm địa chỉ nhận hàng mới'}
            </h3>
            <button type="button" onClick={() => setShowForm(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748b' }}>
              <X size={18} />
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#475569', marginBottom: '4px' }}>Họ tên người nhận *</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Nguyễn Văn A"
                required
                style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13.5px' }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#475569', marginBottom: '4px' }}>Số điện thoại *</label>
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="0901234567"
                required
                style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13.5px' }}
              />
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#475569', marginBottom: '4px' }}>Địa chỉ chi tiết *</label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              placeholder="Số nhà, tên đường, phường/xã, quận/huyện, tỉnh/thành phố"
              required
              style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '13.5px' }}
            />
          </div>

          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: '#334155', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={form.primary}
              onChange={(e) => setForm({ ...form, primary: e.target.checked })}
            />
            Đặt làm địa chỉ giao hàng mặc định
          </label>

          <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              style={{ padding: '9px 16px', borderRadius: '8px', border: '1px solid #cbd5e1', background: '#fff', color: '#475569', fontWeight: 600, fontSize: '13px', cursor: 'pointer' }}
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={saving}
              style={{ padding: '9px 18px', borderRadius: '8px', border: 'none', background: '#2563eb', color: '#fff', fontWeight: 700, fontSize: '13px', cursor: 'pointer' }}
            >
              {saving ? 'Đang lưu...' : editingId ? 'Lưu thay đổi' : 'Lưu địa chỉ'}
            </button>
          </div>
        </form>
      )}

      {/* Address List */}
      {loading ? (
        <div style={{ padding: '40px', textAlign: 'center', color: '#64748b', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
          <Loader2 size={18} className="animate-spin" /> Đang tải sổ địa chỉ...
        </div>
      ) : addresses.length === 0 ? (
        <div style={{ background: '#fff', border: '1px dashed #cbd5e1', borderRadius: '14px', padding: '44px 20px', textAlign: 'center' }}>
          <MapPin size={36} style={{ color: '#94a3b8', margin: '0 auto 10px' }} />
          <p style={{ margin: '0 0 12px', color: '#475569', fontSize: '14px', fontWeight: 600 }}>Bạn chưa lưu địa chỉ giao hàng nào</p>
          <button
            type="button"
            onClick={openAddForm}
            style={{ padding: '9px 16px', borderRadius: '8px', border: 'none', background: '#2563eb', color: '#fff', fontWeight: 700, fontSize: '13px', cursor: 'pointer' }}
          >
            + Thêm địa chỉ đầu tiên
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {addresses.map((addr) => (
            <div
              key={addr.id}
              style={{
                background: '#ffffff',
                border: addr.primary ? '1.5px solid #2563eb' : '1px solid #e2e8f0',
                borderRadius: '14px',
                padding: '18px 20px',
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                gap: '16px',
                flexWrap: 'wrap',
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontWeight: 700, color: '#0f172a', fontSize: '15px' }}>
                    <User size={15} color="#2563eb" /> {addr.name}
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: '#475569', fontSize: '13.5px' }}>
                    <Phone size={13} /> {addr.phone}
                  </span>
                  {addr.primary && (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '11.5px', fontWeight: 700, color: '#15803d', background: '#dcfce7', padding: '2px 8px', borderRadius: '999px' }}>
                      <CheckCircle2 size={12} /> Mặc định
                    </span>
                  )}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#334155', fontSize: '13.5px' }}>
                  <MapPin size={14} color="#64748b" />
                  <span>{addr.address}</span>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                {!addr.primary && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => setPrimary(addr.id)}
                    style={{ padding: '6px 12px', borderRadius: '8px', border: '1px solid #bfdbfe', background: '#eff6ff', color: '#1d4ed8', fontSize: '12px', fontWeight: 600, cursor: 'pointer' }}
                  >
                    Đặt mặc định
                  </button>
                )}
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => openEditForm(addr)}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '6px 10px', borderRadius: '8px', border: '1px solid #e2e8f0', background: '#f8fafc', color: '#334155', fontSize: '12px', fontWeight: 600, cursor: 'pointer' }}
                >
                  <Edit3 size={13} /> Sửa
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => removeAddress(addr.id)}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', padding: '6px 10px', borderRadius: '8px', border: '1px solid #fecaca', background: '#fef2f2', color: '#dc2626', fontSize: '12px', fontWeight: 600, cursor: 'pointer' }}
                >
                  <Trash2 size={13} /> Xóa
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
