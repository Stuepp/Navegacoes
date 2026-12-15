'use client';

import React, { useState, useRef, useMemo } from 'react';
import { Vessel, VesselCreate, VesselClass, VesselClassCreate, ReferenceItem } from '@/types/api';
import ModelViewer3D from './ModelViewer3D';
import FleetViewer3D from '@/components/FleetViewer3D';
import LanguageTabsBar from '@/components/admin/LanguageTabsBar';
import IncompleteTranslationsModal from '@/components/admin/IncompleteTranslationsModal';
import ReferencesEditor, { sanitizeReferences } from '@/components/admin/ReferencesEditor';
import { useUnifiedLanguageTabs } from '@/components/admin/useUnifiedLanguageTabs';
import { resolveVesselModelUrl } from '@/lib/vesselModels';

const VESSEL_CLASS_TRANSLATABLE_FIELDS = ['name', 'description'] as const;
const VESSEL_CLASS_REQUIRED_FIELDS = ['name'] as const;

interface VesselsManagerProps {
  vessels: Vessel[];
  vesselClasses: VesselClass[];
  onAddVessel: (vessel: VesselCreate) => Promise<void> | void;
  onAddVesselClass: (vesselClass: VesselClassCreate) => Promise<void> | void;
}

const DEFAULT_SIZE_OPTIONS = [
  'Small (20–50 tons)',
  'Medium (50–100 tons)',
  'Large (100–150 tons)',
  'Very Large (150–250 tons)',
  'Giant (> 250 tons)',
];

export default function VesselsManager({
  vessels,
  vesselClasses,
  onAddVessel,
  onAddVesselClass,
}: VesselsManagerProps) {
  const [activeSubTab, setActiveSubTab] = useState<'vessels' | 'classes'>('vessels');
  const [isVesselModalOpen, setIsVesselModalOpen] = useState(false);
  const [isClassModalOpen, setIsClassModalOpen] = useState(false);
  const [search, setSearch] = useState('');

  // 3D inspection modal for existing classes in the table
  const [inspectingClass, setInspectingClass] = useState<VesselClass | null>(null);
  const [isFleetModalOpen, setIsFleetModalOpen] = useState(false);

  const enrichedVessels = useMemo(
    () =>
      vessels.map((v) => ({
        ...v,
        vessel_class: v.vessel_class || vesselClasses.find((c) => c.id === v.vessel_class_id),
      })),
    [vessels, vesselClasses]
  );

  // Size specification state
  const [sizeOptions, setSizeOptions] = useState<string[]>(DEFAULT_SIZE_OPTIONS);
  const [isAddingCustomSize, setIsAddingCustomSize] = useState(false);
  const [customSizeInput, setCustomSizeInput] = useState('');

  // 3D Model file upload & preview state
  const [uploadedPreviewUrl, setUploadedPreviewUrl] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Form for Vessel
  const [vesselForm, setVesselForm] = useState<VesselCreate>({
    name: '',
    vessel_class_id: vesselClasses[0]?.id || 1,
    references: [],
  });

  // Form for Vessel Class (non-translatable shared fields)
  const [classForm, setClassForm] = useState({
    size: DEFAULT_SIZE_OPTIONS[1],
    model_3d: '/models/berrio.glb',
  });
  const [classReferences, setClassReferences] = useState<ReferenceItem[]>([]);
  const [classFormError, setClassFormError] = useState<string | null>(null);

  const classLangTabs = useUnifiedLanguageTabs({
    fields: VESSEL_CLASS_TRANSLATABLE_FIELDS,
    requiredFields: VESSEL_CLASS_REQUIRED_FIELDS,
  });

  const handleOpenAddVessel = () => {
    setVesselForm({
      name: '',
      vessel_class_id: vesselClasses[0]?.id || 1,
      references: [],
    });
    setIsVesselModalOpen(true);
  };

  const handleOpenAddClass = () => {
    setClassFormError(null);
    setClassForm({
      size: sizeOptions[1] || sizeOptions[0] || 'Medium (50–100 tons)',
      model_3d: '/models/berrio.glb',
    });
    setClassReferences([]);
    classLangTabs.resetFromEntity(null, 'pt-BR');
    setUploadedPreviewUrl(null);
    setIsAddingCustomSize(false);
    setCustomSizeInput('');
    setIsClassModalOpen(true);
  };

  const handleVesselSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vesselForm.name) return;
    await onAddVessel({
      ...vesselForm,
      references: sanitizeReferences(vesselForm.references ?? []),
    });
    setIsVesselModalOpen(false);
  };

  const executeClassSave = async () => {
    const ml = classLangTabs.buildPayload();
    const payload: VesselClassCreate = {
      name: ml.name,
      description: ml.description,
      size: classForm.size,
      model_3d: classForm.model_3d,
      source_locale: ml.source_locale,
      translations: ml.translations,
      references: sanitizeReferences(classReferences),
    };
    await onAddVesselClass(payload);
    classLangTabs.setShowIncompleteModal(false);
    setIsClassModalOpen(false);
  };

  const handleClassSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setClassFormError(null);
    if (classLangTabs.filledLocales.length === 0) {
      setClassFormError('Preencha o Nome da Classe em pelo menos um idioma.');
      return;
    }
    if (classLangTabs.missingLocales.length > 0) {
      classLangTabs.setShowIncompleteModal(true);
      return;
    }
    await executeClassSave();
  };

  // Custom Size addition
  const handleAddCustomSize = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = customSizeInput.trim();
    if (trimmed && !sizeOptions.includes(trimmed)) {
      setSizeOptions((prev) => [...prev, trimmed]);
      setClassForm((prev) => ({ ...prev, size: trimmed }));
    }
    setIsAddingCustomSize(false);
    setCustomSizeInput('');
  };

  // File Upload Handlers
  const handleFileProcess = (file: File) => {
    const objectUrl = URL.createObjectURL(file);
    setUploadedPreviewUrl(objectUrl);
    setClassForm((prev) => ({
      ...prev,
      model_3d: file.name.startsWith('/') ? file.name : `/models/${file.name}`,
    }));
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileProcess(file);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleFileProcess(file);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const filteredVessels = vessels.filter((v) =>
    v.name.toLowerCase().includes(search.toLowerCase())
  );

  const filteredClasses = vesselClasses.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.description.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Sub Tabs */}
      <div className="flex border-b border-slate-700 pb-3 gap-4">
        <button
          onClick={() => setActiveSubTab('vessels')}
          className={`text-sm font-semibold pb-1 transition border-b-2 ${
            activeSubTab === 'vessels'
              ? 'border-amber-500 text-amber-400'
              : 'border-transparent text-gray-400 hover:text-gray-200'
          }`}
        >
          Individual Vessels ({vessels.length})
        </button>
        <button
          onClick={() => setActiveSubTab('classes')}
          className={`text-sm font-semibold pb-1 transition border-b-2 ${
            activeSubTab === 'classes'
              ? 'border-amber-500 text-amber-400'
              : 'border-transparent text-gray-400 hover:text-gray-200'
          }`}
        >
          Vessel Classes & 3D Models ({vesselClasses.length})
        </button>
      </div>

      {/* Top action row */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-800/80 p-4 rounded-xl border border-slate-700">
        <div className="w-full sm:w-72">
          <input
            type="text"
            placeholder={activeSubTab === 'vessels' ? 'Search vessels...' : 'Search classes...'}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-400 focus:outline-none focus:border-amber-500"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          {vessels.length > 0 && (
            <button
              type="button"
              onClick={() => setIsFleetModalOpen(true)}
              className="flex-1 sm:flex-none px-4 py-2 bg-sky-600/25 hover:bg-sky-600/40 text-sky-300 border border-sky-500/40 text-sm font-medium rounded-lg transition shadow flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>⚓</span>
              <span>View Fleet in 3D ({vessels.length})</span>
            </button>
          )}
          {activeSubTab === 'vessels' ? (
            <button
              onClick={handleOpenAddVessel}
              className="flex-1 sm:flex-none px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white text-sm font-medium rounded-lg transition shadow flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>+</span>
              <span>Add Vessel</span>
            </button>
          ) : (
            <button
              onClick={handleOpenAddClass}
              className="flex-1 sm:flex-none px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white text-sm font-medium rounded-lg transition shadow flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>+</span>
              <span>Add Vessel Class</span>
            </button>
          )}
        </div>
      </div>

      {/* Content depending on subtab */}
      {activeSubTab === 'vessels' ? (
        <div className="bg-slate-800/80 rounded-xl border border-slate-700 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-gray-300">
              <thead className="bg-slate-900/60 text-xs uppercase text-gray-400 border-b border-slate-700">
                <tr>
                  <th className="px-6 py-3">ID</th>
                  <th className="px-6 py-3">Vessel Name</th>
                  <th className="px-6 py-3">Class</th>
                  <th className="px-6 py-3">Class Size</th>
                  <th className="px-6 py-3 text-right">3D Model</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700/60">
                {filteredVessels.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-8 text-center text-gray-400">
                      No vessels found. Click &ldquo;Add Vessel&rdquo; to create one.
                    </td>
                  </tr>
                ) : (
                  filteredVessels.map((v) => {
                    const vClass =
                      v.vessel_class ||
                      vesselClasses.find((c) => c.id === v.vessel_class_id);
                    return (
                      <tr key={v.id} className="hover:bg-slate-700/30 transition">
                        <td className="px-6 py-4 font-mono text-xs text-gray-400">#{v.id}</td>
                        <td className="px-6 py-4 font-semibold text-white">{v.name}</td>
                        <td className="px-6 py-4">
                          <span className="px-2.5 py-1 rounded bg-slate-900 text-xs font-semibold text-amber-300 border border-slate-700">
                            {vClass ? vClass.name : `Class #${v.vessel_class_id}`}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-xs text-gray-300">{vClass?.size || '—'}</td>
                        <td className="px-6 py-4 text-right">
                          {vClass?.model_3d ? (
                            <button
                              onClick={() => setInspectingClass(vClass)}
                              className="px-2.5 py-1 rounded bg-slate-700 hover:bg-slate-600 text-xs text-amber-300 font-medium transition"
                            >
                              Inspect 3D ⛵
                            </button>
                          ) : (
                            <span className="text-xs text-gray-500">None</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-slate-800/80 rounded-xl border border-slate-700 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-gray-300">
              <thead className="bg-slate-900/60 text-xs uppercase text-gray-400 border-b border-slate-700">
                <tr>
                  <th className="px-6 py-3">ID</th>
                  <th className="px-6 py-3">Class Name</th>
                  <th className="px-6 py-3">Size Specification</th>
                  <th className="px-6 py-3">Description</th>
                  <th className="px-6 py-3">3D Model</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700/60">
                {filteredClasses.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-8 text-center text-gray-400">
                      No vessel classes registered.
                    </td>
                  </tr>
                ) : (
                  filteredClasses.map((cls) => (
                    <tr key={cls.id} className="hover:bg-slate-700/30 transition">
                      <td className="px-6 py-4 font-mono text-xs text-gray-400">#{cls.id}</td>
                      <td className="px-6 py-4 font-semibold text-white">{cls.name}</td>
                      <td className="px-6 py-4 text-xs">
                        <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-amber-300">
                          {cls.size}
                        </span>
                      </td>
                      <td className="px-6 py-4 max-w-xs truncate text-gray-400" title={cls.description}>
                        {cls.description}
                      </td>
                      <td className="px-6 py-4 font-mono text-xs text-slate-300">
                        {resolveVesselModelUrl(cls)}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button
                          onClick={() => setInspectingClass(cls)}
                          className="px-3 py-1 bg-amber-600/30 hover:bg-amber-600/50 text-amber-200 border border-amber-500/40 text-xs font-medium rounded transition"
                        >
                          Inspect 3D ⛵
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add Vessel Modal */}
      {isVesselModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-6 w-full max-w-md shadow-2xl space-y-4">
            <div className="flex justify-between items-center pb-3 border-b border-slate-700">
              <h3 className="text-lg font-bold text-white">Register New Vessel</h3>
              <button onClick={() => setIsVesselModalOpen(false)} className="text-gray-400 hover:text-white">
                ✕
              </button>
            </div>
            <form onSubmit={handleVesselSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1">Vessel Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. São Gabriel"
                  value={vesselForm.name}
                  onChange={(e) => setVesselForm({ ...vesselForm, name: e.target.value })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1">Vessel Class *</label>
                {vesselClasses.length === 0 ? (
                  <p className="text-xs text-amber-400 mb-2">
                    Please create a Vessel Class first in the &ldquo;Vessel Classes&rdquo; tab.
                  </p>
                ) : (
                  <select
                    value={vesselForm.vessel_class_id}
                    onChange={(e) => setVesselForm({ ...vesselForm, vessel_class_id: parseInt(e.target.value) })}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                  >
                    {vesselClasses.map((cls) => (
                      <option key={cls.id} value={cls.id}>
                        {cls.name} ({cls.size})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <ReferencesEditor
                references={vesselForm.references ?? []}
                onChange={(refs) => setVesselForm({ ...vesselForm, references: refs })}
              />

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-700">
                <button
                  type="button"
                  onClick={() => setIsVesselModalOpen(false)}
                  className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg text-sm text-gray-200 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={vesselClasses.length === 0}
                  className="px-4 py-2 bg-amber-600 hover:bg-amber-500 disabled:opacity-50 rounded-lg text-sm font-semibold text-white transition shadow"
                >
                  Save Vessel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Vessel Class Modal (With Size Select & 3D Model Dropzone / Interactive Preview) */}
      {isClassModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-6 w-full max-w-2xl shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-3 border-b border-slate-700">
              <div>
                <h3 className="text-lg font-bold text-white">Create Vessel Class & 3D Model</h3>
                <p className="text-xs text-gray-400">Configure size specifications and 3D preview</p>
              </div>
              <button onClick={() => setIsClassModalOpen(false)} className="text-gray-400 hover:text-white text-lg">
                ✕
              </button>
            </div>

            <form onSubmit={handleClassSubmit} className="space-y-4">
              <LanguageTabsBar
                activeLocale={classLangTabs.activeLocale}
                onSelectLocale={classLangTabs.setActiveLocale}
                valuesByLocale={classLangTabs.valuesByLocale}
                requiredFields={VESSEL_CLASS_REQUIRED_FIELDS}
                allFields={VESSEL_CLASS_TRANSLATABLE_FIELDS}
                highlightAttention={classLangTabs.highlightAttention}
                containerRef={classLangTabs.languageBarRef}
              />

              {classFormError && (
                <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                  {classFormError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-300 mb-1">
                    Class Name ({classLangTabs.activeLocale.toUpperCase()}) *
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Caravel, Nau, Galleon"
                    value={classLangTabs.activeValues.name ?? ''}
                    onChange={(e) => classLangTabs.updateField('name', e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                  />
                </div>

                {/* Size Specification Select + Option to Add New Option */}
                <div>
                  <label className="block text-xs font-medium text-gray-300 mb-1">
                    Size Specification *
                  </label>
                  {!isAddingCustomSize ? (
                    <div className="space-y-1.5">
                      <select
                        value={classForm.size}
                        onChange={(e) => {
                          if (e.target.value === '__add_new__') {
                            setIsAddingCustomSize(true);
                          } else {
                            setClassForm({ ...classForm, size: e.target.value });
                          }
                        }}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                      >
                        {sizeOptions.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                        <option value="__add_new__" className="text-amber-400 font-semibold">
                          + Add custom size option...
                        </option>
                      </select>
                    </div>
                  ) : (
                    <div className="flex gap-2">
                      <input
                        type="text"
                        autoFocus
                        placeholder="e.g. Extra Heavy (300+ tons)"
                        value={customSizeInput}
                        onChange={(e) => setCustomSizeInput(e.target.value)}
                        className="flex-1 bg-slate-900 border border-amber-500 rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => handleAddCustomSize()}
                        className="px-3 py-1.5 bg-amber-600 hover:bg-amber-500 text-xs font-semibold text-white rounded-lg transition"
                      >
                        Add
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsAddingCustomSize(false)}
                        className="px-2.5 py-1.5 bg-slate-700 hover:bg-slate-600 text-xs text-gray-300 rounded-lg transition"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* 3D Model Picker, Drag-and-Drop Dropzone, and Interactive Viewer */}
              <div className="space-y-2">
                <label className="block text-xs font-medium text-gray-300">
                  3D Model Asset (.glb, .gltf, .obj)
                </label>

                {/* Hidden native file input */}
                <input
                  type="file"
                  ref={fileInputRef}
                  accept=".glb,.gltf,.obj"
                  onChange={handleFileInputChange}
                  className="hidden"
                />

                {/* Drag and Drop Zone / Click to Browse */}
                <div
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-xl p-4 text-center cursor-pointer transition flex flex-col items-center justify-center gap-2 ${
                    isDragging
                      ? 'border-amber-400 bg-amber-500/10'
                      : 'border-slate-700 hover:border-slate-500 bg-slate-900/60'
                  }`}
                >
                  <div className="text-2xl">📦</div>
                  <div>
                    <span className="text-xs font-semibold text-amber-400 hover:underline">
                      Click to browse your files
                    </span>{' '}
                    <span className="text-xs text-gray-400">or drag & drop your 3D model here</span>
                  </div>
                  <p className="text-[11px] text-gray-500">
                    Supports .glb, .gltf, and .obj formats (Windows, macOS, Linux)
                  </p>
                  {classForm.model_3d && (
                    <div className="mt-1 px-3 py-0.5 rounded bg-slate-800 border border-slate-700 text-xs text-amber-300 font-mono">
                      Current: {classForm.model_3d}
                    </div>
                  )}
                </div>

                {/* Interactive 3D Model Preview & Rotation */}
                <div className="mt-3">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs text-gray-400">
                      Interactive 3D Inspection Preview:
                    </span>
                    <span className="text-[11px] text-amber-400/90">
                      Left click & drag to rotate • Scroll to zoom
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] text-gray-400">Built-in presets:</span>
                    {[
                      { label: 'Nau (São Gabriel)', path: '/models/nau.glb' },
                      { label: 'Caravela (Bérrio)', path: '/models/berrio.glb' },
                    ].map((preset) => (
                      <button
                        key={preset.path}
                        type="button"
                        onClick={() => {
                          setUploadedPreviewUrl(null);
                          setClassForm((prev) => ({ ...prev, model_3d: preset.path }));
                        }}
                        className={`px-2.5 py-1 rounded text-[11px] font-medium border transition cursor-pointer ${
                          classForm.model_3d === preset.path && !uploadedPreviewUrl
                            ? 'bg-amber-600/30 border-amber-400 text-amber-200'
                            : 'bg-slate-800 border-slate-700 text-gray-300 hover:border-slate-500'
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                  <ModelViewer3D
                    modelUrl={uploadedPreviewUrl || classForm.model_3d}
                    className="h-60"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1">
                  Description ({classLangTabs.activeLocale.toUpperCase()})
                </label>
                <textarea
                  rows={2}
                  placeholder="Naval characteristics, rigging, historical context..."
                  value={classLangTabs.activeValues.description ?? ''}
                  onChange={(e) => classLangTabs.updateField('description', e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <ReferencesEditor
                references={classReferences}
                onChange={setClassReferences}
              />

              <div className="flex justify-end gap-3 pt-3 border-t border-slate-700">
                <button
                  type="button"
                  onClick={() => setIsClassModalOpen(false)}
                  className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg text-sm text-gray-200 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-amber-600 hover:bg-amber-500 rounded-lg text-sm font-semibold text-white transition shadow"
                >
                  Save Vessel Class
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Inspect 3D Modal for existing classes */}
      {inspectingClass && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs">
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-6 w-full max-w-2xl shadow-2xl space-y-4">
            <div className="flex justify-between items-center pb-3 border-b border-slate-700">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <span>⛵</span> 3D Inspection: {inspectingClass.name}
                </h3>
                <p className="text-xs text-gray-400">
                  {inspectingClass.size} • {resolveVesselModelUrl(inspectingClass)}
                </p>
              </div>
              <button
                onClick={() => setInspectingClass(null)}
                className="text-gray-400 hover:text-white text-lg"
              >
                ✕
              </button>
            </div>

            <ModelViewer3D modelUrl={resolveVesselModelUrl(inspectingClass)} className="h-80" />

            <p className="text-xs text-gray-300 bg-slate-900/60 p-3 rounded-lg border border-slate-700/60">
              {inspectingClass.description || 'No description provided.'}
            </p>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setInspectingClass(null)}
                className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg text-xs font-semibold text-white transition"
              >
                Close Viewer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Full Registered Fleet 3D Viewer Modal */}
      {isFleetModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-xs">
          <div className="bg-slate-800 border border-slate-700 rounded-xl p-6 w-full max-w-5xl shadow-2xl space-y-4 max-h-[94vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-3 border-b border-slate-700">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <span>⚓</span> Registered Armada Fleet in 3D ({enrichedVessels.length} Vessels)
                </h3>
                <p className="text-xs text-gray-400">
                  Interactive formation and relative scale comparison across registered vessels
                </p>
              </div>
              <button
                onClick={() => setIsFleetModalOpen(false)}
                className="text-gray-400 hover:text-white text-lg cursor-pointer"
              >
                ✕
              </button>
            </div>

            <FleetViewer3D
              vessels={enrichedVessels}
              expeditionName="Registered Fleet"
              className="h-[480px]"
            />

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setIsFleetModalOpen(false)}
                className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg text-xs font-semibold text-white transition cursor-pointer"
              >
                Close Fleet Viewer
              </button>
            </div>
          </div>
        </div>
      )}

      <IncompleteTranslationsModal
        isOpen={classLangTabs.showIncompleteModal}
        filledLocales={classLangTabs.filledLocales}
        missingLocales={classLangTabs.missingLocales}
        onConfirmSave={executeClassSave}
        onAddMoreLanguages={classLangTabs.triggerAttentionHighlight}
        onCancel={() => classLangTabs.setShowIncompleteModal(false)}
      />
    </div>
  );
}
