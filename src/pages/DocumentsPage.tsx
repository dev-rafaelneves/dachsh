import { useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Download,
  Eye,
  FileImage,
  FileText,
  HardDrive,
  Pencil,
  Plus,
  Printer,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { db } from '../db/database';
import {
  addDocumentRecord,
  deleteDocumentRecord,
  updateDocumentRecord,
} from '../db/recordsRepo';
import type {
  DocumentCategory,
  DocumentRecord,
  PetProfile,
} from '../types/dachsh';
import { formatFullDateBr, toLocalDateKey } from '../utils/dateHelpers';
import { compressImageFileToDataUrl } from '../utils/petHelpers';
import {
  DOCUMENT_CATEGORY_META,
  estimateDataUrlBytes,
  formatBytes,
  readFileAsDataUrl,
  validateDocumentFile,
} from '../utils/recordsHelpers';
import { slugifyFilename } from '../utils/icsHelpers';
import { DachshundMark } from '../components/DachshundIllustrations';

interface DocumentsPageProps {
  pet: PetProfile;
  onOpenVetSummary: () => void;
}

type DocFilter = 'all' | DocumentCategory;

export function DocumentsPage({ pet, onOpenVetSummary }: DocumentsPageProps) {
  const todayKey = toLocalDateKey();
  const [filter, setFilter] = useState<DocFilter>('all');
  const [viewerDoc, setViewerDoc] = useState<DocumentRecord | null>(null);

  // Add / Edit modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingDoc, setEditingDoc] = useState<DocumentRecord | null>(null);
  const [category, setCategory] = useState<DocumentCategory>('vaccine_card');
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(todayKey);
  const [notes, setNotes] = useState('');
  const [stagedDataUrl, setStagedDataUrl] = useState<string | null>(null);
  const [stagedMimeType, setStagedMimeType] = useState<string>('');
  const [processingFile, setProcessingFile] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const docs = useLiveQuery(
    () => db.documents.where('petId').equals(pet.id).toArray(),
    [pet.id]
  );

  const sortedDocs = useMemo(() => {
    return [...(docs ?? [])].sort((a, b) => b.date.localeCompare(a.date));
  }, [docs]);

  const filteredDocs = useMemo(() => {
    if (filter === 'all') return sortedDocs;
    return sortedDocs.filter((d) => d.category === filter);
  }, [sortedDocs, filter]);

  const countByCategory = useMemo(() => {
    const counts: Record<DocFilter, number> = {
      all: sortedDocs.length,
      vaccine_card: 0,
      exam: 0,
      prescription: 0,
      evolution: 0,
      other: 0,
    };
    for (const d of sortedDocs) {
      counts[d.category] += 1;
    }
    return counts;
  }, [sortedDocs]);

  const totalStorageBytes = useMemo(() => {
    return sortedDocs.reduce(
      (acc, d) => acc + estimateDataUrlBytes(d.dataUrl),
      0
    );
  }, [sortedDocs]);

  const openNewModal = () => {
    setEditingDoc(null);
    setCategory(filter === 'all' ? 'vaccine_card' : filter);
    setTitle('');
    setDate(todayKey);
    setNotes('');
    setStagedDataUrl(null);
    setStagedMimeType('');
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (doc: DocumentRecord) => {
    setEditingDoc(doc);
    setCategory(doc.category);
    setTitle(doc.title);
    setDate(doc.date);
    setNotes(doc.notes ?? '');
    setStagedDataUrl(doc.dataUrl);
    setStagedMimeType(doc.mimeType);
    setFormError(null);
    setModalOpen(true);
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validation = validateDocumentFile(file);
    if (!validation.ok) {
      setFormError(validation.error);
      return;
    }

    setProcessingFile(true);
    setFormError(null);
    try {
      if (validation.kind === 'image') {
        const compressed = await compressImageFileToDataUrl(file, 1280, 0.84);
        setStagedDataUrl(compressed);
        setStagedMimeType('image/jpeg');
      } else {
        const dataUrl = await readFileAsDataUrl(file);
        setStagedDataUrl(dataUrl);
        setStagedMimeType('application/pdf');
      }

      if (!title.trim()) {
        const cleanName = file.name.replace(/\.[^.]+$/, '');
        setTitle(cleanName);
      }
    } catch {
      setFormError('Não foi possível processar este arquivo. Tente novamente.');
    } finally {
      setProcessingFile(false);
    }
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      setFormError('Informe um título para o documento.');
      return;
    }

    if (editingDoc) {
      await updateDocumentRecord(editingDoc.id, {
        category,
        title: trimmed,
        date: date || todayKey,
        notes: notes.trim() || undefined,
      });
      setModalOpen(false);
      return;
    }

    if (!stagedDataUrl) {
      setFormError('Selecione uma foto ou arquivo PDF para anexar.');
      return;
    }

    await addDocumentRecord({
      petId: pet.id,
      category,
      title: trimmed,
      mimeType: stagedMimeType || 'image/jpeg',
      dataUrl: stagedDataUrl,
      date: date || todayKey,
      notes: notes.trim() || undefined,
    });
    setModalOpen(false);
  };

  const handleDownloadDoc = (doc: DocumentRecord) => {
    const ext = doc.mimeType.includes('pdf') ? 'pdf' : 'jpg';
    const link = document.createElement('a');
    link.href = doc.dataUrl;
    link.download = `dachsh-${slugifyFilename(pet.name)}-${slugifyFilename(doc.title)}.${ext}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 animate-enter">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <span
            className="text-xs font-semibold uppercase tracking-wider"
            style={{ color: 'var(--accent-terracotta)' }}
          >
            Pasta Offline · IndexedDB
          </span>
          <h1 className="font-editorial text-2xl sm:text-3xl font-semibold mt-0.5">
            Documentos & Fotos de {pet.name}
          </h1>
          <div
            className="text-xs mt-1 inline-flex items-center gap-1.5 tabular-nums"
            style={{ color: 'var(--text-secondary)' }}
          >
            <HardDrive className="w-3.5 h-3.5" />
            <span>
              {sortedDocs.length}{' '}
              {sortedDocs.length === 1 ? 'anexo' : 'anexos'} ·{' '}
              {formatBytes(totalStorageBytes)} salvos offline
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenVetSummary}
            className="btn-secondary rounded-xl px-3.5 py-2.5 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Resumo pro Vet</span>
          </button>
          <button
            type="button"
            onClick={openNewModal}
            className="btn-primary rounded-xl px-4 py-2.5 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Anexar arquivo</span>
          </button>
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'all' as DocFilter, label: 'Todos' },
            ...(
              Object.keys(DOCUMENT_CATEGORY_META) as DocumentCategory[]
            ).map((k) => ({
              id: k as DocFilter,
              label: DOCUMENT_CATEGORY_META[k].label,
            })),
          ]
        ).map((tab) => {
          const active = filter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className="px-3.5 py-2 rounded-full text-xs font-semibold border transition-colors inline-flex items-center gap-1.5 cursor-pointer"
              style={{
                backgroundColor: active
                  ? 'var(--accent-terracotta)'
                  : 'var(--bg-surface)',
                borderColor: active
                  ? 'var(--accent-terracotta)'
                  : 'var(--border-subtle)',
                color: active ? '#FAF6F0' : 'var(--text-primary)',
              }}
            >
              <span>{tab.label}</span>
              <span
                className="text-[10px] font-bold px-1.5 py-0.5 rounded-full tabular-nums"
                style={{
                  backgroundColor: active
                    ? 'rgba(255,255,255,0.22)'
                    : 'var(--bg-surface-muted)',
                  color: active ? '#FAF6F0' : 'var(--text-secondary)',
                }}
              >
                {countByCategory[tab.id]}
              </span>
            </button>
          );
        })}
      </div>

      {/* Document Gallery */}
      {filteredDocs.length === 0 ? (
        <section className="card-dachsh py-12 px-5 text-center flex flex-col items-center gap-3">
          <DachshundMark
            className="w-16 h-8 opacity-40"
            style={{ color: 'var(--accent-terracotta)' }}
          />
          <div className="font-editorial text-lg font-semibold">
            Nenhum documento ou foto nesta categoria
          </div>
          <p
            className="text-xs max-w-sm leading-relaxed"
            style={{ color: 'var(--text-secondary)' }}
          >
            Guarde fotos da carteirinha de vacinação, exames de sangue, raio-X,
            receitas e fotos de acompanhamento do peso de {pet.name} — tudo
            acessível offline na hora da consulta.
          </p>
          <button
            type="button"
            onClick={openNewModal}
            className="btn-primary rounded-xl px-4 py-2.5 text-xs font-semibold mt-1 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span>Enviar primeira foto ou PDF</span>
          </button>
        </section>
      ) : (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredDocs.map((doc) => {
            const isPdf = doc.mimeType.includes('pdf');
            const sizeLabel = formatBytes(estimateDataUrlBytes(doc.dataUrl));
            return (
              <article
                key={doc.id}
                className="card-dachsh overflow-hidden flex flex-col"
              >
                {/* Preview Surface */}
                <button
                  type="button"
                  onClick={() => setViewerDoc(doc)}
                  className="relative h-44 w-full overflow-hidden flex items-center justify-center group cursor-pointer"
                  style={{ backgroundColor: 'var(--bg-surface-muted)' }}
                  aria-label={`Visualizar ${doc.title}`}
                >
                  {isPdf ? (
                    <div className="flex flex-col items-center gap-2">
                      <div
                        className="w-14 h-14 rounded-2xl flex items-center justify-center"
                        style={{
                          backgroundColor: 'var(--accent-terracotta-soft)',
                          color: 'var(--accent-terracotta)',
                        }}
                      >
                        <FileText className="w-7 h-7" />
                      </div>
                      <span
                        className="text-xs font-bold uppercase tracking-wider"
                        style={{ color: 'var(--accent-terracotta)' }}
                      >
                        Documento PDF
                      </span>
                    </div>
                  ) : (
                    <img
                      src={doc.dataUrl}
                      alt={doc.title}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    />
                  )}

                  <span
                    className="absolute top-3 left-3 text-[10px] font-bold px-2.5 py-1 rounded-full backdrop-blur-md"
                    style={{
                      backgroundColor: 'rgba(23, 18, 15, 0.72)',
                      color: '#FAF6F0',
                    }}
                  >
                    {DOCUMENT_CATEGORY_META[doc.category].label}
                  </span>

                  <span
                    className="absolute bottom-3 right-3 w-8 h-8 rounded-full flex items-center justify-center opacity-90 group-hover:opacity-100"
                    style={{
                      backgroundColor: 'rgba(23, 18, 15, 0.72)',
                      color: '#FAF6F0',
                    }}
                  >
                    <Eye className="w-4 h-4" />
                  </span>
                </button>

                {/* Metadata & Actions */}
                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <h3 className="font-editorial text-base font-semibold leading-snug line-clamp-2">
                      {doc.title}
                    </h3>
                    <div
                      className="text-xs mt-1 tabular-nums"
                      style={{ color: 'var(--text-tertiary)' }}
                    >
                      {formatFullDateBr(doc.date)} · {sizeLabel}
                    </div>
                    {doc.notes && (
                      <p
                        className="text-xs mt-1.5 line-clamp-2"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        {doc.notes}
                      </p>
                    )}
                  </div>

                  <div
                    className="flex items-center justify-between pt-2.5 border-t"
                    style={{ borderColor: 'var(--border-subtle)' }}
                  >
                    <button
                      type="button"
                      onClick={() => handleDownloadDoc(doc)}
                      className="text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                      style={{ color: 'var(--accent-terracotta)' }}
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Baixar</span>
                    </button>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditModal(doc)}
                        className="w-8 h-8 rounded-lg flex items-center justify-center hover:opacity-80 cursor-pointer"
                        style={{ color: 'var(--text-secondary)' }}
                        aria-label={`Editar ${doc.title}`}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteDocumentRecord(doc.id)}
                        className="w-8 h-8 rounded-lg flex items-center justify-center hover:opacity-80 cursor-pointer"
                        style={{ color: 'var(--text-secondary)' }}
                        aria-label={`Excluir ${doc.title}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* Upload / Edit Metadata Modal (Portal to document.body) */}
      {modalOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-label={editingDoc ? 'Editar documento' : 'Anexar documento ou foto'}
          >
            <div
              className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
              onClick={() => setModalOpen(false)}
            />
            <div
              className="relative w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 pb-safe border animate-enter max-h-[92dvh] overflow-y-auto"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-editorial text-xl font-semibold">
                  {editingDoc ? 'Editar documento' : 'Anexar foto ou PDF'}
                </h2>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="w-9 h-9 rounded-full btn-secondary flex items-center justify-center cursor-pointer"
                  aria-label="Fechar"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSave} className="space-y-4">
                {!editingDoc && (
                  <div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*,application/pdf"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="w-full p-4 rounded-2xl border-2 border-dashed flex flex-col items-center justify-center gap-2 transition-colors cursor-pointer"
                      style={{
                        borderColor: stagedDataUrl
                          ? 'var(--accent-sage)'
                          : 'var(--border-subtle)',
                        backgroundColor: 'var(--bg-surface-muted)',
                      }}
                    >
                      {stagedDataUrl ? (
                        stagedMimeType.includes('pdf') ? (
                          <div className="flex items-center gap-2 text-sm font-semibold">
                            <FileText
                              className="w-5 h-5"
                              style={{ color: 'var(--accent-terracotta)' }}
                            />
                            <span>
                              PDF pronto ({formatBytes(estimateDataUrlBytes(stagedDataUrl))})
                            </span>
                          </div>
                        ) : (
                          <div className="flex flex-col items-center gap-2 w-full">
                            <img
                              src={stagedDataUrl}
                              alt="Pré-visualização"
                              className="max-h-36 rounded-xl object-contain"
                            />
                            <span
                              className="text-xs font-semibold"
                              style={{ color: 'var(--accent-sage)' }}
                            >
                              Imagem otimizada ({formatBytes(estimateDataUrlBytes(stagedDataUrl))}) · toque para trocar
                            </span>
                          </div>
                        )
                      ) : (
                        <>
                          <FileImage
                            className="w-6 h-6"
                            style={{ color: 'var(--accent-terracotta)' }}
                          />
                          <div className="text-sm font-semibold">
                            {processingFile
                              ? 'Processando arquivo...'
                              : 'Escolher foto ou PDF'}
                          </div>
                          <div
                            className="text-xs"
                            style={{ color: 'var(--text-tertiary)' }}
                          >
                            Imagens são comprimidas automaticamente · PDF até 6 MB
                          </div>
                        </>
                      )}
                    </button>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold mb-1.5">
                    Categoria
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      Object.keys(DOCUMENT_CATEGORY_META) as DocumentCategory[]
                    ).map((cat) => {
                      const active = category === cat;
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setCategory(cat)}
                          className="py-2 px-2 rounded-xl border text-xs font-semibold cursor-pointer"
                          style={{
                            backgroundColor: active
                              ? 'var(--accent-terracotta-soft)'
                              : 'var(--bg-surface-muted)',
                            borderColor: active
                              ? 'var(--accent-terracotta)'
                              : 'var(--border-subtle)',
                            color: active
                              ? 'var(--accent-terracotta-strong)'
                              : 'var(--text-primary)',
                          }}
                        >
                          {DOCUMENT_CATEGORY_META[cat].label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="doc-title"
                    className="block text-xs font-semibold mb-1.5"
                  >
                    Título *
                  </label>
                  <input
                    id="doc-title"
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder={DOCUMENT_CATEGORY_META[category].placeholder}
                    className="input-dachsh"
                    required
                  />
                </div>

                <div>
                  <label
                    htmlFor="doc-date"
                    className="block text-xs font-semibold mb-1.5"
                  >
                    Data do documento
                  </label>
                  <input
                    id="doc-date"
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="input-dachsh tabular-nums"
                  />
                </div>

                <div>
                  <label
                    htmlFor="doc-notes"
                    className="block text-xs font-semibold mb-1.5"
                  >
                    Observações (opcional)
                  </label>
                  <textarea
                    id="doc-notes"
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Ex.: clínica, nome do veterinário, resumo do resultado..."
                    className="input-dachsh resize-none"
                  />
                </div>

                {formError && (
                  <div
                    className="text-xs font-semibold px-3 py-2 rounded-xl"
                    style={{
                      backgroundColor: 'var(--accent-terracotta-soft)',
                      color: 'var(--accent-terracotta-strong)',
                    }}
                  >
                    {formError}
                  </div>
                )}

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="btn-secondary rounded-xl px-4 py-2.5 text-sm font-semibold cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={processingFile}
                    className="btn-primary rounded-xl px-5 py-2.5 text-sm font-semibold cursor-pointer"
                  >
                    {editingDoc ? 'Salvar alterações' : 'Salvar offline'}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

      {/* Fullscreen Document / Photo Viewer (Portal to document.body) */}
      {viewerDoc &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
            role="dialog"
            aria-modal="true"
            aria-label={viewerDoc.title}
          >
            <div
              className="fixed inset-0 bg-black/75 backdrop-blur-sm"
              onClick={() => setViewerDoc(null)}
            />
            <div
              className="relative w-full max-w-4xl max-h-[92dvh] rounded-3xl border overflow-hidden flex flex-col animate-enter"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <div
                className="px-5 py-3.5 border-b flex items-center justify-between gap-3"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                <div className="min-w-0">
                  <div className="font-editorial text-lg font-semibold truncate">
                    {viewerDoc.title}
                  </div>
                  <div
                    className="text-xs tabular-nums"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {DOCUMENT_CATEGORY_META[viewerDoc.category].singular} ·{' '}
                    {formatFullDateBr(viewerDoc.date)} ·{' '}
                    {formatBytes(estimateDataUrlBytes(viewerDoc.dataUrl))}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleDownloadDoc(viewerDoc)}
                    className="btn-secondary rounded-xl px-3 py-2 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Baixar</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewerDoc(null)}
                    className="w-9 h-9 rounded-full btn-secondary flex items-center justify-center cursor-pointer"
                    aria-label="Fechar visualizador"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div
                className="flex-1 overflow-auto p-4 flex items-center justify-center"
                style={{ backgroundColor: 'var(--bg-surface-muted)' }}
              >
                {viewerDoc.mimeType.includes('pdf') ? (
                  <iframe
                    src={viewerDoc.dataUrl}
                    title={viewerDoc.title}
                    className="w-full h-[68dvh] rounded-xl border bg-white"
                    style={{ borderColor: 'var(--border-subtle)' }}
                  />
                ) : (
                  <img
                    src={viewerDoc.dataUrl}
                    alt={viewerDoc.title}
                    className="max-h-[70dvh] max-w-full rounded-xl object-contain"
                  />
                )}
              </div>

              {viewerDoc.notes && (
                <div
                  className="px-5 py-3 border-t text-xs"
                  style={{
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  <strong style={{ color: 'var(--text-primary)' }}>
                    Observações:
                  </strong>{' '}
                  {viewerDoc.notes}
                </div>
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
