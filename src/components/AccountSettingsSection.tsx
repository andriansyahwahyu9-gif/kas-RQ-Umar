import React, { useState } from 'react';
import {
  AlertCircle,
  Check,
  Edit2,
  Eye,
  EyeOff,
  KeyRound,
  Plus,
  Trash2,
  UserX,
  CheckCircle2,
  X,
} from 'lucide-react';
import {
  AppSessionUser,
  MasterLoginRecord,
  MasterLoginRole,
  MemberActiveStatus,
} from '../types';
import { normalizeLoginId } from '../services/kasService';

interface AccountSettingsSectionProps {
  logins: MasterLoginRecord[];
  currentUser: AppSessionUser;
  onSaveLogin: (record: MasterLoginRecord, newPassword?: string) => Promise<void>;
  onDeleteLogin: (record: MasterLoginRecord) => Promise<void>;
}

const ROLES: MasterLoginRole[] = ['Admin', 'Ketua', 'Bendahara', 'Pengurus'];

export const AccountSettingsSection: React.FC<AccountSettingsSectionProps> = ({
  logins,
  currentUser,
  onSaveLogin,
  onDeleteLogin,
}) => {
  const isAdmin = currentUser.peran === 'Admin';
  const myRecord = logins.find((l) => l.id === currentUser.id) || null;

  // Quick Change Own Password state
  const [myNewPassword, setMyNewPassword] = useState('');
  const [showMyPassword, setShowMyPassword] = useState(false);
  const [myFeedback, setMyFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [isUpdatingMe, setIsUpdatingMe] = useState(false);

  // Admin Account Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<MasterLoginRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MasterLoginRecord | null>(null);

  const [formLoginId, setFormLoginId] = useState('');
  const [formNama, setFormNama] = useState('');
  const [formPeran, setFormPeran] = useState<MasterLoginRole>('Pengurus');
  const [formStatus, setFormStatus] = useState<MemberActiveStatus>('aktif');
  const [formPassword, setFormPassword] = useState('');
  const [showFormPassword, setShowFormPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [adminFeedback, setAdminFeedback] = useState<string | null>(null);

  const handleUpdateMyPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setMyFeedback(null);

    if (!myRecord) {
      setMyFeedback({ type: 'err', text: 'Data akun aktif belum termuat.' });
      return;
    }
    if (myNewPassword.length < 6) {
      setMyFeedback({ type: 'err', text: 'Password baru minimal 6 karakter.' });
      return;
    }

    setIsUpdatingMe(true);
    try {
      await onSaveLogin(myRecord, myNewPassword);
      setMyNewPassword('');
      setMyFeedback({ type: 'ok', text: 'Password Anda berhasil diperbarui.' });
      setTimeout(() => setMyFeedback(null), 3000);
    } catch (err: any) {
      setMyFeedback({ type: 'err', text: err?.message || 'Gagal memperbarui password.' });
    } finally {
      setIsUpdatingMe(false);
    }
  };

  const openAddModal = () => {
    setEditingRecord(null);
    setFormLoginId('');
    setFormNama('');
    setFormPeran('Bendahara');
    setFormStatus('aktif');
    setFormPassword('');
    setShowFormPassword(false);
    setFormError(null);
    setIsModalOpen(true);
  };

  const openEditModal = (record: MasterLoginRecord) => {
    setEditingRecord(record);
    setFormLoginId(record.loginId);
    setFormNama(record.namaLengkap);
    setFormPeran(record.peran);
    setFormStatus(record.statusAktif);
    setFormPassword('');
    setShowFormPassword(false);
    setFormError(null);
    setIsModalOpen(true);
  };

  const isSelf = (record: MasterLoginRecord) => record.id === currentUser.id;

  const handleToggleStatus = async (record: MasterLoginRecord) => {
    if (!isAdmin || (isSelf(record) && record.statusAktif === 'aktif')) return;
    const nextStatus: MemberActiveStatus = record.statusAktif === 'aktif' ? 'nonaktif' : 'aktif';
    await onSaveLogin({ ...record, statusAktif: nextStatus });
  };

  const handleSubmitAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!formNama.trim()) {
      setFormError('Nama lengkap wajib diisi.');
      return;
    }

    if (editingRecord) {
      if (formPassword && formPassword.length < 6) {
        setFormError('Password baru minimal 6 karakter.');
        return;
      }
      setIsSaving(true);
      try {
        await onSaveLogin(
          {
            ...editingRecord,
            namaLengkap: formNama.trim(),
            peran: isSelf(editingRecord) ? 'Admin' : formPeran,
            statusAktif: isSelf(editingRecord) ? 'aktif' : formStatus,
          },
          formPassword || undefined
        );
        setIsModalOpen(false);
        setAdminFeedback(
          formPassword
            ? `Akun "${editingRecord.loginId}" dan password berhasil diperbarui.`
            : `Akun "${editingRecord.loginId}" berhasil diperbarui.`
        );
        setTimeout(() => setAdminFeedback(null), 3500);
      } catch (err: any) {
        setFormError(err?.message || 'Gagal menyimpan akun.');
      } finally {
        setIsSaving(false);
      }
      return;
    }

    if (formLoginId.includes('@')) {
      setFormError('Gunakan ID Login singkat tanpa email.');
      return;
    }

    const key = normalizeLoginId(formLoginId);
    if (!key) {
      setFormError('ID Login minimal 2 karakter (huruf, angka, titik, _ atau -).');
      return;
    }
    if (formPassword.length < 6) {
      setFormError('Password minimal 6 karakter.');
      return;
    }

    const exists = logins.some((l) => normalizeLoginId(l.loginId) === key);
    if (exists) {
      setFormError('ID Login sudah digunakan.');
      return;
    }

    setIsSaving(true);
    try {
      const newRecord: MasterLoginRecord = {
        id: `login-${Date.now()}`,
        loginId: formLoginId.trim(),
        namaLengkap: formNama.trim(),
        peran: formPeran,
        statusAktif: formStatus,
        hasPassword: true,
        createdAt: Date.now(),
      };
      await onSaveLogin(newRecord, formPassword);
      setIsModalOpen(false);
      setAdminFeedback(`Akun "${formLoginId.trim()}" berhasil ditambahkan.`);
      setTimeout(() => setAdminFeedback(null), 3500);
    } catch (err: any) {
      setFormError(err?.message || 'Gagal menambah akun.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200/80 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div>
          <h3 className="text-sm font-bold text-slate-900 font-serif flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-emerald-800" />
            <span>Pengaturan Akun &amp; Password Login</span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            {isAdmin
              ? 'Ubah password Anda serta tambah, edit, atau hapus akun pengurus yang dapat masuk.'
              : 'Ubah password akun Anda yang sedang aktif.'}
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tambah Akun</span>
          </button>
        )}
      </div>

      {/* Quick Change Own Password */}
      <form
        onSubmit={handleUpdateMyPassword}
        className="flex flex-col sm:flex-row sm:items-end gap-3 pb-5 border-b border-slate-100 text-xs"
      >
        <div className="flex-1 space-y-1">
          <label className="block font-semibold text-slate-700">
            Ganti Password Akun Saya (ID: <span className="font-mono text-emerald-800">{currentUser.loginId}</span>)
          </label>
          <div className="relative">
            <input
              type={showMyPassword ? 'text' : 'password'}
              required
              minLength={6}
              placeholder="Masukkan password baru (min. 6 karakter)"
              value={myNewPassword}
              onChange={(e) => setMyNewPassword(e.target.value)}
              className="w-full pl-3 pr-9 py-2 bg-slate-50 border border-slate-300 rounded-xl font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
            <button
              type="button"
              onClick={() => setShowMyPassword(!showMyPassword)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
              aria-label={showMyPassword ? 'Sembunyikan password' : 'Lihat password'}
            >
              {showMyPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>
        <button
          type="submit"
          disabled={isUpdatingMe}
          className="px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-semibold cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60"
        >
          {isUpdatingMe ? 'Menyimpan...' : 'Simpan Password'}
        </button>
      </form>

      {myFeedback && (
        <div
          className={`p-3 rounded-xl text-xs font-medium flex items-center gap-2 ${
            myFeedback.type === 'ok'
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : 'bg-rose-50 text-rose-800 border border-rose-200'
          }`}
        >
          {myFeedback.type === 'ok' ? (
            <Check className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{myFeedback.text}</span>
        </div>
      )}

      {adminFeedback && (
        <div className="p-3 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-medium flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0" />
          <span>{adminFeedback}</span>
        </div>
      )}

      {/* Admin Accounts Table */}
      {isAdmin && (
        <div className="overflow-x-auto -mx-2 px-2">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="text-slate-500 border-b border-slate-200 font-semibold">
              <tr>
                <th className="py-2.5 pr-3">ID Login</th>
                <th className="py-2.5 px-3">Nama</th>
                <th className="py-2.5 px-3">Peran</th>
                <th className="py-2.5 px-3 text-center">Status</th>
                <th className="py-2.5 pl-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logins.map((item) => {
                const self = isSelf(item);
                const aktif = item.statusAktif === 'aktif';
                return (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="py-3 pr-3">
                      <span className="font-mono font-bold text-slate-900">{item.loginId}</span>
                      {self && (
                        <span className="text-[10px] text-emerald-700 font-medium block">
                          Sedang dipakai
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3 font-medium text-slate-900">{item.namaLengkap}</td>
                    <td className="py-3 px-3 text-slate-600">{item.peran}</td>
                    <td className="py-3 px-3 text-center">
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(item)}
                        disabled={self && aktif}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-semibold whitespace-nowrap ${
                          self
                            ? 'text-emerald-700 cursor-default'
                            : aktif
                            ? 'text-emerald-700 hover:bg-emerald-50 cursor-pointer'
                            : 'text-slate-500 hover:bg-slate-100 cursor-pointer'
                        }`}
                      >
                        {aktif ? (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <UserX className="w-3.5 h-3.5 text-slate-400" />
                        )}
                        <span>{aktif ? 'Aktif' : 'Non-Aktif'}</span>
                      </button>
                    </td>
                    <td className="py-3 pl-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          title="Edit / Reset Password"
                          className="p-1.5 rounded-lg text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 cursor-pointer"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(item)}
                          disabled={self}
                          title={self ? 'Akun aktif tidak dapat dihapus' : 'Hapus Akun'}
                          className="p-1.5 rounded-lg text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Add / Edit Account Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-xl relative border border-slate-200">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="absolute top-4 right-4 p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              aria-label="Tutup modal"
            >
              <X className="w-4 h-4" />
            </button>

            <h3 className="text-base font-bold text-slate-900 font-serif mb-1">
              {editingRecord ? 'Edit Akun Login' : 'Tambah Akun Login'}
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              {editingRecord
                ? 'Kosongkan password jika tidak ingin menggantinya.'
                : 'Buat ID dan password baru tanpa email.'}
            </p>

            {formError && (
              <div className="mb-3 p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSubmitAccount} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">ID Login *</label>
                <input
                  type="text"
                  required
                  disabled={Boolean(editingRecord)}
                  placeholder="Contoh: bendahara"
                  value={formLoginId}
                  onChange={(e) => setFormLoginId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 disabled:opacity-60"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Nama Lengkap *</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Hj. Siti Rahmah"
                  value={formNama}
                  onChange={(e) => setFormNama(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Peran</label>
                  <select
                    value={formPeran}
                    disabled={Boolean(editingRecord && isSelf(editingRecord))}
                    onChange={(e) => setFormPeran(e.target.value as MasterLoginRole)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 disabled:opacity-60"
                  >
                    {ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Status</label>
                  <select
                    value={formStatus}
                    disabled={Boolean(editingRecord && isSelf(editingRecord))}
                    onChange={(e) => setFormStatus(e.target.value as MemberActiveStatus)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 disabled:opacity-60"
                  >
                    <option value="aktif">Aktif</option>
                    <option value="nonaktif">Non-Aktif</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  {editingRecord ? 'Password Baru (Opsional)' : 'Password *'}
                </label>
                <div className="relative">
                  <input
                    type={showFormPassword ? 'text' : 'password'}
                    required={!editingRecord}
                    minLength={editingRecord && !formPassword ? undefined : 6}
                    placeholder={editingRecord ? 'Kosongkan jika tetap' : 'Minimal 6 karakter'}
                    value={formPassword}
                    onChange={(e) => setFormPassword(e.target.value)}
                    className="w-full pl-3 pr-9 py-2 bg-slate-50 border border-slate-300 rounded-xl font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                  <button
                    type="button"
                    onClick={() => setShowFormPassword(!showFormPassword)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    {showFormPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 font-semibold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-4 py-2 font-bold bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl cursor-pointer disabled:opacity-60"
                >
                  {isSaving ? 'Menyimpan...' : 'Simpan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-xs w-full p-6 shadow-xl relative border border-slate-200 space-y-4">
            <div>
              <h3 className="text-base font-bold text-slate-900 font-serif">Hapus Akun?</h3>
              <p className="text-xs text-slate-600 mt-1">
                Akun <strong className="font-mono">{deleteTarget.loginId}</strong> ({deleteTarget.namaLengkap}) akan dihapus permanen.
              </p>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 text-xs">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 font-semibold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={async () => {
                  await onDeleteLogin(deleteTarget);
                  setDeleteTarget(null);
                  setAdminFeedback(`Akun "${deleteTarget.loginId}" telah dihapus.`);
                  setTimeout(() => setAdminFeedback(null), 3500);
                }}
                className="px-4 py-2 font-bold bg-rose-600 hover:bg-rose-700 text-white rounded-xl cursor-pointer"
              >
                Hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
