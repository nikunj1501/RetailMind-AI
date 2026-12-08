import React, { useState, useEffect, useMemo } from 'react';
import {
  getEmployees,
  createEmployee,
  updateEmployee,
  deleteEmployee,
} from '../api';
import {
  Users,
  Plus,
  Search,
  Edit2,
  Trash2,
  Mail,
  Phone,
  ShieldCheck,
  KeyRound,
  Copy,
  CheckCircle2,
  X,
  UserCheck,
  UserX,
  Lock,
} from 'lucide-react';
import { cn } from '../utils/utils';
import { formatIndianPhone, formatPhoneInput } from '../utils/phoneUtils';
import Modal from '../components/ui/Modal';
import ConfirmModal from '../components/ui/ConfirmModal';

const STAFF_MODULES = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'billing', label: 'Sales & POS' },
  { id: 'products', label: 'Products' },
  { id: 'categories', label: 'Categories' },
  { id: 'inventory', label: 'Inventory' },
  { id: 'stock-audit', label: 'Stock Audit Trail' },
  { id: 'customers', label: 'Customers' },
  { id: 'analytics', label: 'Analytics' },
  { id: 'notifications', label: 'Notifications' },
  { id: 'settings', label: 'Profile Settings' },
];

const DEFAULT_PERMS = STAFF_MODULES.map((m) => m.id);

export default function Employees() {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [errorMsg, setErrorMsg] = useState('');

  // Add / Edit Modal
  const [showModal, setShowModal] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    generatePassword: false,
    isActive: true,
    permissions: DEFAULT_PERMS,
  });

  // Credentials Modal
  const [createdCreds, setCreatedCreds] = useState(null);

  // Delete Modal
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const fetchEmployees = async () => {
    try {
      setLoading(true);
      const data = await getEmployees();
      setEmployees(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Error fetching employees:', err);
      setEmployees([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmployees();
  }, []);

  const handleOpenAdd = () => {
    setEditingEmployee(null);
    setErrorMsg('');
    setForm({
      name: '',
      email: '',
      phone: '',
      password: '',
      generatePassword: false,
      isActive: true,
      permissions: DEFAULT_PERMS,
    });
    setShowModal(true);
  };

  const handleOpenEdit = (emp) => {
    setEditingEmployee(emp);
    setErrorMsg('');
    setForm({
      name: emp.name || '',
      email: emp.email || '',
      phone: formatIndianPhone(emp.phone) || '',
      password: '',
      generatePassword: false,
      isActive: emp.isActive !== false,
      permissions:
        Array.isArray(emp.permissions) && emp.permissions.length > 0
          ? emp.permissions
          : DEFAULT_PERMS,
    });
    setShowModal(true);
  };

  const togglePermission = (permId) => {
    setForm((prev) => {
      const exists = prev.permissions.includes(permId);
      const next = exists
        ? prev.permissions.filter((p) => p !== permId)
        : [...prev.permissions, permId];
      return { ...prev, permissions: next };
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (form.permissions.length === 0) {
      setErrorMsg('Please select at least one permitted module for this staff member.');
      return;
    }

    if (!editingEmployee && !form.generatePassword && (!form.password || form.password.length < 6)) {
      setErrorMsg('Password must be at least 6 characters long (or enable auto-generate).');
      return;
    }

    try {
      setSaving(true);
      if (editingEmployee) {
        const payload = {
          name: form.name.trim(),
          phone: formatIndianPhone(form.phone),
          permissions: form.permissions,
          isActive: form.isActive,
        };
        if (form.password.trim()) {
          payload.password = form.password;
        }
        const updated = await updateEmployee(editingEmployee._id, payload);
        setEmployees((prev) => prev.map((emp) => (emp._id === editingEmployee._id ? updated : emp)));
        setShowModal(false);
      } else {
        const res = await createEmployee({
          name: form.name.trim(),
          email: form.email.trim(),
          phone: formatIndianPhone(form.phone),
          password: form.generatePassword ? undefined : form.password,
          generatePassword: form.generatePassword,
          permissions: form.permissions,
        });
        if (res.employee) {
          setEmployees((prev) => [res.employee, ...prev]);
        }
        setShowModal(false);
        if (res.credentials) {
          setCreatedCreds({ ...res.credentials, name: form.name.trim() });
        }
      }
    } catch (err) {
      setErrorMsg(err.message || 'Failed to save staff account.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (emp) => {
    try {
      const updated = await updateEmployee(emp._id, { isActive: emp.isActive === false });
      setEmployees((prev) => prev.map((item) => (item._id === emp._id ? updated : item)));
    } catch (err) {
      alert(err.message || 'Could not update staff status.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setIsDeleting(true);
      await deleteEmployee(deleteTarget._id);
      setEmployees((prev) => prev.filter((emp) => emp._id !== deleteTarget._id));
      setDeleteTarget(null);
    } catch (err) {
      alert(err.message || 'Failed to delete staff account.');
    } finally {
      setIsDeleting(false);
    }
  };

  const filtered = useMemo(() => {
    return employees.filter((emp) => {
      const q = search.toLowerCase();
      const matchSearch =
        !q ||
        (emp.name || '').toLowerCase().includes(q) ||
        (emp.email || '').toLowerCase().includes(q) ||
        (emp.phone || '').toLowerCase().includes(q);
      const matchStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'ACTIVE' && emp.isActive !== false) ||
        (statusFilter === 'INACTIVE' && emp.isActive === false);
      return matchSearch && matchStatus;
    });
  }, [employees, search, statusFilter]);

  return (
    <div className="flex flex-col h-full gap-6 select-none">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-bold tracking-tight text-foreground">Employee & Staff Management</h2>
            <span className="px-2.5 py-0.5 rounded-full bg-primary/10 text-primary text-xs font-semibold">
              {employees.length} Staff Account{employees.length === 1 ? '' : 's'}
            </span>
          </div>
          <p className="text-sm text-muted-foreground">
            Create staff credentials, link employees to your store, and control module-level access permissions.
          </p>
        </div>

        <button
          onClick={handleOpenAdd}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-primary text-primary-foreground font-semibold text-xs rounded-lg hover:bg-primary/90 transition-all shadow-xs active:scale-95 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add Staff Account
        </button>
      </div>

      {/* Main Table Container */}
      <div className="flex-1 bg-card border border-border rounded-xl shadow-xs flex flex-col min-h-0 overflow-hidden">
        {/* Search & Filter */}
        <div className="p-3 border-b border-border bg-muted/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative w-full max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search by employee name, email, or phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-8 py-1.5 bg-background border border-border rounded-md text-xs focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {['ALL', 'ACTIVE', 'INACTIVE'].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={cn(
                  'px-3 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer',
                  statusFilter === st
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-background border border-border text-muted-foreground hover:text-foreground'
                )}
              >
                {st === 'ALL' ? 'All' : st === 'ACTIVE' ? 'Active' : 'Inactive'}
              </button>
            ))}
          </div>
        </div>

        {/* Table */}
        <div className="flex-1 overflow-auto scrollbar-thin">
          {loading ? (
            <div className="py-16 flex flex-col items-center justify-center gap-3">
              <div className="w-7 h-7 border-3 border-primary border-t-transparent rounded-full animate-spin" />
              <p className="text-xs text-muted-foreground">Loading staff accounts...</p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-16 flex flex-col items-center justify-center text-center px-4">
              <div className="w-12 h-12 rounded-2xl bg-muted/50 flex items-center justify-center text-muted-foreground mb-3">
                <Users className="w-6 h-6" />
              </div>
              <p className="text-sm font-semibold text-foreground">No staff accounts found</p>
              <p className="text-xs text-muted-foreground mt-1 max-w-sm">
                Create a staff account so your cashiers, inventory managers, or store associates can sign in with their own credentials.
              </p>
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead className="bg-muted/30 text-[10px] font-bold uppercase tracking-wider text-muted-foreground border-b border-border sticky top-0 z-10">
                <tr>
                  <th className="px-6 py-3">Staff Member</th>
                  <th className="px-6 py-3">Contact</th>
                  <th className="px-6 py-3">Role</th>
                  <th className="px-6 py-3">Permitted Modules</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-xs">
                {filtered.map((emp) => (
                  <tr key={emp._id} className="hover:bg-muted/20 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center text-primary font-bold text-xs shrink-0">
                          {(emp.name || 'S').charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div className="font-semibold text-foreground">{emp.name}</div>
                          <div className="text-[11px] text-muted-foreground">{emp.shopName || 'RetailMind Store'}</div>
                        </div>
                      </div>
                    </td>

                    <td className="px-6 py-4">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-1.5 text-foreground">
                          <Mail className="w-3 h-3 text-muted-foreground" />
                          {emp.email}
                        </div>
                        {emp.phone && (
                          <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                            <Phone className="w-3 h-3 text-primary" />
                            {formatIndianPhone(emp.phone) || emp.phone}
                          </div>
                        )}
                      </div>
                    </td>

                    <td className="px-6 py-4">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 font-bold text-[10px] uppercase">
                        <ShieldCheck className="w-3 h-3" />
                        {emp.role || 'staff'}
                      </span>
                    </td>

                    <td className="px-6 py-4">
                      <div className="flex flex-wrap gap-1 max-w-xs">
                        {(emp.permissions || []).slice(0, 4).map((perm) => (
                          <span
                            key={perm}
                            className="px-1.5 py-0.5 rounded bg-muted text-muted-foreground text-[10px] font-medium"
                          >
                            {STAFF_MODULES.find((m) => m.id === perm)?.label || perm}
                          </span>
                        ))}
                        {(emp.permissions || []).length > 4 && (
                          <span className="px-1.5 py-0.5 rounded bg-primary/10 text-primary text-[10px] font-semibold">
                            +{emp.permissions.length - 4} more
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="px-6 py-4">
                      <button
                        onClick={() => handleToggleActive(emp)}
                        className={cn(
                          'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold cursor-pointer transition-colors',
                          emp.isActive !== false
                            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20'
                            : 'bg-destructive/10 text-destructive hover:bg-destructive/20'
                        )}
                      >
                        {emp.isActive !== false ? (
                          <>
                            <UserCheck className="w-3 h-3" /> Active
                          </>
                        ) : (
                          <>
                            <UserX className="w-3 h-3" /> Inactive
                          </>
                        )}
                      </button>
                    </td>

                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleOpenEdit(emp)}
                          className="p-1.5 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-md transition-colors cursor-pointer"
                          title="Edit Staff & Permissions"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setDeleteTarget(emp)}
                          className="p-1.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-md transition-colors cursor-pointer"
                          title="Remove Staff Account"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Add / Edit Staff Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={editingEmployee ? 'Edit Staff Account' : 'Create Staff Account'}
        subtitle={
          editingEmployee
            ? `Update permissions and status for ${editingEmployee.name}`
            : 'Provision a new staff login linked to your store.'
        }
        maxWidth="max-w-xl"
        onSubmit={handleSave}
        footer={
          <>
            <button
              type="button"
              onClick={() => setShowModal(false)}
              className="px-4 py-2 bg-background border border-border rounded-lg text-sm font-medium hover:bg-muted transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-semibold hover:bg-primary/90 transition-all shadow-xs cursor-pointer disabled:opacity-50"
            >
              {saving ? 'Saving...' : editingEmployee ? 'Save Changes' : 'Create Staff Account'}
            </button>
          </>
        }
      >
        <div className="space-y-4 text-xs">
          {errorMsg && (
            <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive font-medium">
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                Full Name <span className="text-destructive">*</span>
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Priya Verma"
                className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">Phone Number</label>
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: formatPhoneInput(e.target.value) })}
                onBlur={(e) => setForm({ ...form, phone: formatIndianPhone(e.target.value) })}
                placeholder="+91 98765 43210"
                className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
            </div>

            <div className="sm:col-span-2 space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                Email Address <span className="text-destructive">*</span>
              </label>
              <input
                type="email"
                required
                disabled={Boolean(editingEmployee)}
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="staff@store.com"
                className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 disabled:opacity-60"
              />
            </div>

            <div className="sm:col-span-2 space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-muted-foreground" />
                  {editingEmployee ? 'Reset Password (optional)' : 'Initial Password'}
                </label>
                {!editingEmployee && (
                  <label className="inline-flex items-center gap-1.5 text-[11px] text-primary font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.generatePassword}
                      onChange={(e) => setForm({ ...form, generatePassword: e.target.checked })}
                      className="rounded border-border"
                    />
                    Auto-generate password
                  </label>
                )}
              </div>
              {(!form.generatePassword || editingEmployee) && (
                <input
                  type="password"
                  required={!editingEmployee && !form.generatePassword}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder={editingEmployee ? 'Leave blank to keep current password' : 'Minimum 6 characters'}
                  className="w-full px-3 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              )}
            </div>
          </div>

          {/* Module Permissions */}
          <div className="pt-3 border-t border-border/70">
            <div className="flex items-center justify-between mb-2.5">
              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Permitted Store Modules
              </label>
              <div className="flex items-center gap-2 text-[11px]">
                <button
                  type="button"
                  onClick={() => setForm({ ...form, permissions: DEFAULT_PERMS })}
                  className="text-primary hover:underline cursor-pointer"
                >
                  Select All
                </button>
                <span className="text-muted-foreground">•</span>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, permissions: ['dashboard', 'billing'] })}
                  className="text-muted-foreground hover:text-foreground hover:underline cursor-pointer"
                >
                  POS Only
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {STAFF_MODULES.map((mod) => {
                const checked = form.permissions.includes(mod.id);
                return (
                  <label
                    key={mod.id}
                    className={cn(
                      'flex items-center gap-2 p-2.5 rounded-lg border text-xs cursor-pointer transition-colors',
                      checked
                        ? 'bg-primary/10 border-primary/30 text-foreground font-medium'
                        : 'bg-background border-border text-muted-foreground hover:bg-muted/30'
                    )}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => togglePermission(mod.id)}
                      className="rounded border-border text-primary focus:ring-primary"
                    />
                    <span>{mod.label}</span>
                  </label>
                );
              })}
            </div>
          </div>
        </div>
      </Modal>

      {/* Created Staff Credentials Modal */}
      <Modal
        isOpen={Boolean(createdCreds)}
        onClose={() => setCreatedCreds(null)}
        title="Staff Account Created"
        subtitle={createdCreds?.name}
        maxWidth="max-w-md"
        footer={
          <button
            onClick={() => {
              navigator.clipboard?.writeText(
                `RetailMind Staff Login\nEmail: ${createdCreds?.email}\nPassword: ${createdCreds?.temporaryPassword}`
              );
              alert('Staff credentials copied to clipboard!');
            }}
            className="px-4 py-2 bg-primary text-primary-foreground font-semibold rounded-lg text-xs flex items-center gap-1.5 hover:bg-primary/90 cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
            Copy Login Info
          </button>
        }
      >
        {createdCreds && (
          <div className="space-y-4 text-xs">
            <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Staff account is active and linked to your store.</span>
            </div>
            <div className="p-4 bg-muted/40 rounded-xl space-y-3 border border-border/60">
              <div>
                <span className="text-[10px] uppercase font-bold text-muted-foreground block">Login Email</span>
                <p className="font-mono text-xs font-bold text-foreground select-all mt-0.5">{createdCreds.email}</p>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-muted-foreground block">Password</span>
                <p className="font-mono text-xs font-bold text-primary select-all mt-0.5">{createdCreds.temporaryPassword}</p>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-muted-foreground block">Assigned Role</span>
                <span className="inline-block px-2 py-0.5 bg-blue-500/10 text-blue-500 font-bold text-[10px] rounded mt-0.5 uppercase">
                  {createdCreds.role}
                </span>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        isProcessing={isDeleting}
        title="Remove Staff Account"
        message={`Are you sure you want to remove "${deleteTarget?.name}" (${deleteTarget?.email})? They will no longer be able to log in.`}
        confirmText="Yes, Remove Staff"
        cancelText="Cancel"
        variant="danger"
      />
    </div>
  );
}
