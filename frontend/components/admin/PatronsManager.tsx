'use client';

import React, { useState } from 'react';
import { Patron, PatronCreate, ReferenceItem } from '@/types/api';
import { resolveMediaUrl } from '@/services/api';
import ImageUploader from '@/components/admin/ImageUploader';
import LanguageTabsBar from '@/components/admin/LanguageTabsBar';
import IncompleteTranslationsModal from '@/components/admin/IncompleteTranslationsModal';
import ReferencesEditor, { sanitizeReferences } from '@/components/admin/ReferencesEditor';
import { useUnifiedLanguageTabs } from '@/components/admin/useUnifiedLanguageTabs';

const PATRON_TRANSLATABLE_FIELDS = ['name', 'title', 'kingdom_or_institution', 'description'] as const;
const PATRON_REQUIRED_FIELDS = ['name'] as const;

interface PatronsManagerProps {
  patrons: Patron[];
  onAddPatron: (patron: PatronCreate) => Promise<void> | void;
  onUpdatePatron: (id: number, patron: PatronCreate) => Promise<void> | void;
  onDeletePatron: (id: number) => Promise<void> | void;
}

export default function PatronsManager({
  patrons,
  onAddPatron,
  onUpdatePatron,
  onDeletePatron,
}: PatronsManagerProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPatron, setEditingPatron] = useState<Patron | null>(null);
  const [search, setSearch] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [sharedData, setSharedData] = useState({ era: '', image_url: '' });
  const [references, setReferences] = useState<ReferenceItem[]>([]);

  const langTabs = useUnifiedLanguageTabs({
    fields: PATRON_TRANSLATABLE_FIELDS,
    requiredFields: PATRON_REQUIRED_FIELDS,
  });

  const handleOpenAdd = () => {
    setEditingPatron(null);
    setFormError(null);
    setSharedData({ era: '', image_url: '' });
    setReferences([]);
    langTabs.resetFromEntity(null, 'pt-BR');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (p: Patron) => {
    setEditingPatron(p);
    setFormError(null);
    setSharedData({
      era: p.era ?? '',
      image_url: p.image_url ?? '',
    });
    setReferences(p.references ?? []);
    langTabs.resetFromEntity(p, 'pt-BR');
    setIsModalOpen(true);
  };

  const executeSave = async () => {
    const ml = langTabs.buildPayload();
    const payload: PatronCreate = {
      name: ml.name,
      title: ml.title || null,
      kingdom_or_institution: ml.kingdom_or_institution || null,
      era: sharedData.era || null,
      description: ml.description || null,
      image_url: sharedData.image_url || null,
      source_locale: ml.source_locale,
      translations: ml.translations,
      references: sanitizeReferences(references),
    };
    if (editingPatron) {
      await onUpdatePatron(editingPatron.id, payload);
    } else {
      await onAddPatron(payload);
    }
    langTabs.setShowIncompleteModal(false);
    setIsModalOpen(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (langTabs.filledLocales.length === 0) {
      setFormError('Preencha o Nome em pelo menos um idioma.');
      return;
    }
    if (langTabs.missingLocales.length > 0) {
      langTabs.setShowIncompleteModal(true);
      return;
    }
    await executeSave();
  };

  const filtered = patrons.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      (p.kingdom_or_institution ?? '').toLowerCase().includes(search.toLowerCase()) ||
      (p.title ?? '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-800/80 p-4 rounded-xl border border-slate-700">
        <div className="w-full sm:w-72">
          <input
            type="text"
            placeholder="Search by patron, title, kingdom..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-400 focus:outline-none focus:border-amber-500"
          />
        </div>
        <button
          onClick={handleOpenAdd}
          className="w-full sm:w-auto px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white text-sm font-medium rounded-lg transition shadow flex items-center justify-center gap-2"
        >
          <span>+</span>
          <span>Add Patron</span>
        </button>
      </div>

      <div className="bg-slate-800/80 rounded-xl border border-slate-700 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-900/90 text-gray-400 text-xs uppercase tracking-wider border-b border-slate-700">
                <th className="py-3.5 px-4 font-semibold">Patron</th>
                <th className="py-3.5 px-4 font-semibold">Title / Role</th>
                <th className="py-3.5 px-4 font-semibold">Kingdom / Institution</th>
                <th className="py-3.5 px-4 font-semibold">Era</th>
                <th className="py-3.5 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700/60 text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-gray-400">
                    No patrons registered yet.
                  </td>
                </tr>
              ) : (
                filtered.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-700/30 transition">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-slate-900 border border-slate-700 overflow-hidden flex items-center justify-center shrink-0">
                          {p.image_url ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={resolveMediaUrl(p.image_url)}
                              alt={p.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <span className="text-sm text-amber-400">👑</span>
                          )}
                        </div>
                        <div>
                          <div className="font-medium text-white">{p.name}</div>
                          {p.description && (
                            <div className="text-xs text-gray-400 line-clamp-1 max-w-xs">
                              {p.description}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-amber-300 text-xs font-medium">
                      {p.title || '—'}
                    </td>
                    <td className="py-3.5 px-4 text-gray-300 text-xs">
                      {p.kingdom_or_institution || '—'}
                    </td>
                    <td className="py-3.5 px-4 text-gray-400 text-xs">{p.era || '—'}</td>
                    <td className="py-3.5 px-4 text-right space-x-2">
                      <button
                        onClick={() => handleOpenEdit(p)}
                        className="text-xs px-2.5 py-1 bg-slate-700 hover:bg-slate-600 text-white rounded transition"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => onDeletePatron(p.id)}
                        className="text-xs px-2.5 py-1 bg-red-900/50 hover:bg-red-800/80 text-red-200 rounded transition"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-xl max-w-lg w-full p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b border-slate-800 pb-3">
              <h3 className="text-lg font-bold text-white">
                {editingPatron ? 'Edit Patron' : 'Add Historical Patron'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-gray-400 hover:text-white text-xl"
              >
                &times;
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <LanguageTabsBar
                activeLocale={langTabs.activeLocale}
                onSelectLocale={langTabs.setActiveLocale}
                valuesByLocale={langTabs.valuesByLocale}
                requiredFields={PATRON_REQUIRED_FIELDS}
                allFields={PATRON_TRANSLATABLE_FIELDS}
                highlightAttention={langTabs.highlightAttention}
                containerRef={langTabs.languageBarRef}
              />

              {formError && (
                <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                  {formError}
                </div>
              )}

              <ImageUploader
                label="Patron Portrait / Coat of Arms"
                value={sharedData.image_url}
                onChange={(url) => setSharedData({ ...sharedData, image_url: url })}
              />

              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1">
                  Name ({langTabs.activeLocale.toUpperCase()}) *
                </label>
                <input
                  type="text"
                  value={langTabs.activeValues.name ?? ''}
                  onChange={(e) => langTabs.updateField('name', e.target.value)}
                  placeholder="e.g. D. Manuel I"
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-300 mb-1">
                    Title / Role ({langTabs.activeLocale.toUpperCase()})
                  </label>
                  <input
                    type="text"
                    value={langTabs.activeValues.title ?? ''}
                    onChange={(e) => langTabs.updateField('title', e.target.value)}
                    placeholder="e.g. King of Portugal"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-300 mb-1">
                    Era / Reign
                  </label>
                  <input
                    type="text"
                    value={sharedData.era}
                    onChange={(e) => setSharedData({ ...sharedData, era: e.target.value })}
                    placeholder="e.g. 1495–1521"
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1">
                  Kingdom / Institution ({langTabs.activeLocale.toUpperCase()})
                </label>
                <input
                  type="text"
                  value={langTabs.activeValues.kingdom_or_institution ?? ''}
                  onChange={(e) => langTabs.updateField('kingdom_or_institution', e.target.value)}
                  placeholder="e.g. Kingdom of Portugal / Casa da Índia"
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1">
                  Historical Biography / Sponsorship Notes ({langTabs.activeLocale.toUpperCase()})
                </label>
                <textarea
                  rows={3}
                  value={langTabs.activeValues.description ?? ''}
                  onChange={(e) => langTabs.updateField('description', e.target.value)}
                  placeholder="Describe how this patron financed or commissioned expeditions..."
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500 resize-none"
                />
              </div>

              <ReferencesEditor
                references={references}
                onChange={setReferences}
              />

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-sm text-gray-300 hover:text-white bg-slate-800 rounded-lg transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-medium text-white bg-amber-600 hover:bg-amber-500 rounded-lg transition"
                >
                  {editingPatron ? 'Save Changes' : 'Add Patron'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <IncompleteTranslationsModal
        isOpen={langTabs.showIncompleteModal}
        filledLocales={langTabs.filledLocales}
        missingLocales={langTabs.missingLocales}
        onConfirmSave={executeSave}
        onAddMoreLanguages={langTabs.triggerAttentionHighlight}
        onCancel={() => langTabs.setShowIncompleteModal(false)}
      />
    </div>
  );
}
