import { useState } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext.jsx';
import { authService } from '../services/authService.js';
import { getErrorMessage } from '../services/api.js';
import { Input } from '../components/common/Input.jsx';
import { Button } from '../components/common/Button.jsx';

export function Settings() {
  const { user, tenant, setUser, logout } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await authService.updateProfile({ name });
      setUser(res.user);
      toast.success('Profile updated');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update profile'));
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setSavingPassword(true);
    try {
      const res = await authService.changePassword({ currentPassword, newPassword });
      if (res.token) localStorage.setItem('isocloud_token', res.token);
      setCurrentPassword('');
      setNewPassword('');
      toast.success('Password changed');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to change password'));
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div className="rounded-[8px] border border-[#E2E8F0] bg-white p-5">
        <h2 className="text-base font-semibold text-[#0F172A]">Account Profile</h2>
        <form onSubmit={handleProfileSave} className="mt-4 space-y-4">
          <Input label="Full Name" value={name} onChange={(e) => setName(e.target.value)} required />
          <Input label="Email" value={user?.email || ''} disabled />
          <Button type="submit" disabled={savingProfile}>
            {savingProfile ? 'Saving...' : 'Save Profile'}
          </Button>
        </form>
      </div>

      <div className="rounded-[8px] border border-[#E2E8F0] bg-white p-5">
        <h2 className="text-base font-semibold text-[#0F172A]">Change Password</h2>
        <form onSubmit={handlePasswordChange} className="mt-4 space-y-4">
          <Input
            label="Current Password"
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
          />
          <Input
            label="New Password"
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
          />
          <Button type="submit" disabled={savingPassword}>
            {savingPassword ? 'Updating...' : 'Update Password'}
          </Button>
        </form>
      </div>

      <div className="rounded-[8px] border border-[#E2E8F0] bg-white p-5">
        <h2 className="text-base font-semibold text-[#0F172A]">Tenant &amp; Runtime Quotas</h2>
        <dl className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
          <div>
            <dt className="text-[#64748B]">Tenant Slug</dt>
            <dd className="font-mono font-medium text-[#0F172A]">{tenant?.slug}</dd>
          </div>
          <div>
            <dt className="text-[#64748B]">Max Functions</dt>
            <dd className="font-medium text-[#0F172A]">{tenant?.resourceQuotas?.maxFunctions ?? 50}</dd>
          </div>
          <div>
            <dt className="text-[#64748B]">Isolate Memory Limit</dt>
            <dd className="font-medium text-[#0F172A]">{tenant?.resourceQuotas?.maxMemoryMb ?? 64} MB</dd>
          </div>
          <div>
            <dt className="text-[#64748B]">Sync Timeout Limit</dt>
            <dd className="font-medium text-[#0F172A]">{tenant?.resourceQuotas?.maxTimeoutMs ?? 500} ms</dd>
          </div>
        </dl>
      </div>

      <div className="rounded-[8px] border border-[#E2E8F0] bg-white p-5">
        <h2 className="text-base font-semibold text-[#0F172A]">Session</h2>
        <p className="mt-1 text-xs text-[#64748B]">Revoke your active JWT session and sign out.</p>
        <Button variant="danger" className="mt-3" onClick={logout}>
          Sign Out
        </Button>
      </div>
    </div>
  );
}
