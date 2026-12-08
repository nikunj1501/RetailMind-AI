import React, { useState, useEffect, useRef } from 'react';
import { getSettings, updateSettings, uploadProfilePhoto, deleteProfilePhoto } from '../api';
import { Settings2, Save, Store, Receipt, IndianRupee, BellRing, CheckCircle2, UserCircle2, Camera, Trash2 } from 'lucide-react';
import UserAvatar from '../components/ui/UserAvatar';
import { formatIndianPhone, formatPhoneInput } from '../utils/phoneUtils';

const AVATAR_SIZE = 512;

// Centre-crops to a square and re-encodes so every stored photo is the same size.
function toSquareJpeg(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read that file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('That file is not a readable image.'));
      img.onload = () => {
        const side = Math.min(img.naturalWidth, img.naturalHeight);
        const canvas = document.createElement('canvas');
        canvas.width = AVATAR_SIZE;
        canvas.height = AVATAR_SIZE;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, AVATAR_SIZE, AVATAR_SIZE);
        ctx.drawImage(
          img,
          (img.naturalWidth - side) / 2,
          (img.naturalHeight - side) / 2,
          side,
          side,
          0,
          0,
          AVATAR_SIZE,
          AVATAR_SIZE
        );
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export default function Settings({ user, onUpdateUser }) {
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState(false);
  const [photoSaving, setPhotoSaving] = useState(false);
  const [photoMsg, setPhotoMsg] = useState('');
  const fileInputRef = useRef(null);

  const fetchSettings = async () => {
    try {
      setLoading(true);
      const data = await getSettings();
      setSettings(data);
    } catch (err) {
      console.error('Error fetching settings:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      const payload = { ...settings };
      if (payload.phone) payload.phone = formatIndianPhone(payload.phone);
      const updated = await updateSettings(payload);
      setSettings(updated);

      if (user && updated.shopName) {
        onUpdateUser({ ...user, shopName: updated.shopName });
      }

      setSavedMsg(true);
      setTimeout(() => setSavedMsg(false), 3000);
    } catch (err) {
      alert('Error saving settings: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handlePhotoPicked = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !user) return;
    try {
      setPhotoSaving(true);
      setPhotoMsg('');
      const updated = await uploadProfilePhoto(await toSquareJpeg(file));
      onUpdateUser({ ...user, avatarUrl: updated.avatarUrl });
      setPhotoMsg('Profile photo updated.');
      setTimeout(() => setPhotoMsg(''), 3000);
    } catch (err) {
      alert('Could not upload photo: ' + err.message);
    } finally {
      setPhotoSaving(false);
    }
  };

  const handlePhotoRemove = async () => {
    if (!user) return;
    try {
      setPhotoSaving(true);
      const updated = await deleteProfilePhoto();
      onUpdateUser({ ...user, avatarUrl: updated.avatarUrl });
      setPhotoMsg('Profile photo removed.');
      setTimeout(() => setPhotoMsg(''), 3000);
    } catch (err) {
      alert('Could not remove photo: ' + err.message);
    } finally {
      setPhotoSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="h-full flex flex-col items-center justify-center space-y-4">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
        <p className="text-sm text-muted-foreground animate-pulse">Loading system settings...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full gap-6 max-w-4xl mx-auto w-full">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">System Settings</h2>
          <p className="text-sm text-muted-foreground">Configure your store profile, taxes, and system parameters.</p>
        </div>
      </div>

      {savedMsg && (
        <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 p-4 rounded-xl flex items-center gap-3 shadow-sm shrink-0 transition-all">
          <CheckCircle2 className="w-5 h-5" />
          <p className="text-sm font-medium">Settings saved successfully.</p>
        </div>
      )}

      <form onSubmit={handleSave} className="flex-1 flex flex-col min-h-0">
        <div className="flex-1 overflow-y-auto scrollbar-thin space-y-6 pb-6">

          {/* My Profile — Profile Photo (all roles) */}
          {user && (
            <div className="bg-card border border-border rounded-xl shadow-sm overflow-hidden">
              <div className="p-4 border-b border-border bg-muted/30 flex items-center gap-2">
                <UserCircle2 className="w-4 h-4 text-primary" />
                <h3 className="font-semibold text-sm">My Profile</h3>
                <span className="ml-auto text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                  {user.role || 'Admin'}
                </span>
              </div>

              <div className="p-6 flex flex-col sm:flex-row items-center gap-6">
                <div className="relative shrink-0">
                  <UserAvatar user={user} className="w-24 h-24 text-3xl" />
                  {photoSaving && (
                    <div className="absolute inset-0 rounded-full bg-background/70 flex items-center justify-center">
                      <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                    </div>
                  )}
                </div>

                <div className="flex-1 min-w-0 w-full space-y-3">
                  <div>
                    <p className="font-semibold text-foreground truncate">{user.name || 'User'}</p>
                    <p className="text-xs text-muted-foreground truncate">{user.email || 'No email on file'}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handlePhotoPicked}
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={photoSaving}
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-2 px-3.5 py-2 bg-primary text-primary-foreground text-sm font-semibold rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50"
                    >
                      <Camera className="w-4 h-4" />
                      {user.avatarUrl ? 'Change Photo' : 'Add Photo'}
                    </button>
                    {user.avatarUrl && (
                      <button
                        type="button"
                        disabled={photoSaving}
                        onClick={handlePhotoRemove}
                        className="inline-flex items-center gap-2 px-3.5 py-2 border border-border text-sm font-medium rounded-lg text-destructive hover:bg-destructive/10 transition-colors disabled:opacity-50"
                      >
                        <Trash2 className="w-4 h-4" />
                        Remove
                      </button>
                    )}
                  </div>

                  <p className="text-xs text-muted-foreground">
                    PNG, JPEG or WebP up to 4 MB. Cropped to a square automatically.
                  </p>

                  {photoMsg && (
                    <p className="text-xs font-medium text-emerald-500 flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {photoMsg}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Store Profile & System Parameters (Admin editable) */}
          {(user?.role || 'admin').toLowerCase() === 'admin' && (
          <>
          {/* Store Profile Section */}
          <div className="bg-card border border-border rounded-xl shadow-sm overflow-hidden">
            <div className="p-4 border-b border-border bg-muted/30 flex items-center gap-2">
              <Store className="w-4 h-4 text-primary" />
              <h3 className="font-semibold text-sm">Store Profile</h3>
            </div>
            
            <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-1.5 md:col-span-2">
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Store / Shop Name</label>
                <input
                  type="text"
                  required
                  value={settings?.shopName || ''}
                  onChange={(e) => setSettings({ ...settings, shopName: e.target.value })}
                  className="w-full px-3 py-2 bg-background border border-border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>

              <div className="space-y-1.5 md:col-span-2">
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Tagline</label>
                <input
                  type="text"
                  value={settings?.tagline || ''}
                  onChange={(e) => setSettings({ ...settings, tagline: e.target.value })}
                  className="w-full px-3 py-2 bg-background border border-border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Store Email</label>
                <input
                  type="email"
                  value={settings?.email || ''}
                  onChange={(e) => setSettings({ ...settings, email: e.target.value })}
                  className="w-full px-3 py-2 bg-background border border-border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Store Phone</label>
                <input
                  type="text"
                  placeholder="+91 98000 11111"
                  value={settings?.phone || ''}
                  onChange={(e) => setSettings({ ...settings, phone: formatPhoneInput(e.target.value) })}
                  onBlur={(e) => setSettings({ ...settings, phone: formatIndianPhone(e.target.value) })}
                  className="w-full px-3 py-2 bg-background border border-border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>
            </div>
          </div>

          {/* System & Tax Parameters */}
          <div className="bg-card border border-border rounded-xl shadow-sm overflow-hidden">
            <div className="p-4 border-b border-border bg-muted/30 flex items-center gap-2">
              <Settings2 className="w-4 h-4 text-primary" />
              <h3 className="font-semibold text-sm">System & Tax Parameters</h3>
            </div>
            
            <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                  <Receipt className="w-3.5 h-3.5" /> GSTIN / Tax ID
                </label>
                <input
                  type="text"
                  value={settings?.gstNumber || ''}
                  onChange={(e) => setSettings({ ...settings, gstNumber: e.target.value })}
                  className="w-full px-3 py-2 bg-background border border-border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 uppercase"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                  <Receipt className="w-3.5 h-3.5" /> Default Tax Rate (%)
                </label>
                <input
                  type="number"
                  value={settings?.taxRateDefault || 18}
                  onChange={(e) => setSettings({ ...settings, taxRateDefault: Number(e.target.value) })}
                  className="w-full px-3 py-2 bg-background border border-border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                  <IndianRupee className="w-3.5 h-3.5" /> Currency Format
                </label>
                <input
                  type="text"
                  value={settings?.currency || 'INR (₹)'}
                  onChange={(e) => setSettings({ ...settings, currency: e.target.value })}
                  className="w-full px-3 py-2 bg-background border border-border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                  <BellRing className="w-3.5 h-3.5" /> Low Stock Threshold
                </label>
                <input
                  type="number"
                  min="0"
                  value={settings?.lowStockThresholdGlobal || 10}
                  onChange={(e) => setSettings({ ...settings, lowStockThresholdGlobal: Number(e.target.value) })}
                  className="w-full px-3 py-2 bg-background border border-border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
                <p className="text-xs text-muted-foreground mt-1">Global alert limit if product-specific is not set.</p>
              </div>
            </div>
          </div>
          </>
          )}
        </div>

        {(user?.role || 'admin').toLowerCase() === 'admin' && (
        <div className="shrink-0 pt-6">
          <button 
            type="submit" 
            disabled={saving}
            className="w-full flex items-center justify-center gap-2 py-3 bg-primary text-primary-foreground font-semibold rounded-xl hover:bg-primary/90 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-sm active:scale-[0.98]"
          >
            {saving ? (
              <>
                <div className="w-5 h-5 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />
                Saving Configuration...
              </>
            ) : (
              <>
                <Save className="w-5 h-5" />
                Save Settings
              </>
            )}
          </button>
        </div>
        )}
      </form>
    </div>
  );
}