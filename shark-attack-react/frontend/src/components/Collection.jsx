import { useState } from 'react'
import AuthPanel from './AuthPanel'

const SAMPLE_AI_NOTE =
  'Kemarin aku menonton dokumenter Hammerhead Shark (Hiu Martil). Panjangnya bisa mencapai 400 cm, hidup di perairan pesisir tropis yang hangat, dan makan ikan pari serta cumi-cumi. Bentuk kepalanya yang seperti palu membuat penglihatannya hampir 360 derajat. Ini hiu favoritku!'

function Collection({
  user,
  authLoading,
  authNotice,
  sharks,
  stats,
  feedback,
  searchQuery,
  favoriteFilter,
  onSearchChange,
  onFavoriteFilterChange,
  onLoginSuccess,
  onLogout,
  onAdd,
  onEdit,
  onDelete,
  onExtractDraft,
}) {
  const [name, setName] = useState('')
  const [habitat, setHabitat] = useState('Ocean')
  const [size, setSize] = useState('500')
  const [food, setFood] = useState('Fish')
  const [uniqueFact, setUniqueFact] = useState('')
  const [isFavorite, setIsFavorite] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const [aiNote, setAiNote] = useState('')
  const [aiLoading, setAiLoading] = useState(false)
  const [aiError, setAiError] = useState('')
  const [draftMeta, setDraftMeta] = useState(null)

  const [editingId, setEditingId] = useState(null)
  const [editName, setEditName] = useState('')
  const [editHabitat, setEditHabitat] = useState('')
  const [editSize, setEditSize] = useState('')
  const [editFavorite, setEditFavorite] = useState(false)

  const [confirmDeleteId, setConfirmDeleteId] = useState(null)

  function resetCreateForm() {
    setName('')
    setHabitat('Ocean')
    setSize('500')
    setFood('Fish')
    setUniqueFact('')
    setIsFavorite(false)
    setDraftMeta(null)
  }

  async function handleGenerateDraft(event) {
    event.preventDefault()

    const trimmedNote = aiNote.trim()
    if (trimmedNote.length < 10) {
      setAiError(
        'Masukkan minimal 10 karakter catatan tentang hiu sebelum meminta draf AI.'
      )
      return
    }

    if (aiLoading || !onExtractDraft) return

    setAiLoading(true)
    setAiError('')

    try {
      const result = await onExtractDraft(trimmedNote)
      if (!result.ok) {
        setAiError(result.error)
        return
      }

      const { draft, meta } = result.data
      setName(draft.name)
      setHabitat(draft.habitat)
      setSize(String(draft.size))
      setFood(draft.food)
      setUniqueFact(draft.uniqueFact)
      setIsFavorite(Boolean(draft.isFavorite))
      setDraftMeta(meta)
    } finally {
      setAiLoading(false)
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()

    if (name.trim() === '' || submitting) return

    setSubmitting(true)
    try {
      const ok = await onAdd({
        name: name.trim(),
        habitat: habitat.trim() || 'Ocean',
        size: Number(size) > 0 ? Number(size) : 500,
        food: food.trim() || 'Fish',
        uniqueFact:
          uniqueFact.trim().length >= 5
            ? uniqueFact.trim()
            : 'A fascinating ocean predator.',
        isFavorite,
      })

      if (ok) {
        resetCreateForm()
        setAiNote('')
        setAiError('')
      }
    } finally {
      setSubmitting(false)
    }
  }

  function startEdit(shark) {
    setConfirmDeleteId(null)
    setEditingId(shark.id)
    setEditName(shark.name)
    setEditHabitat(shark.habitat || 'Ocean')
    setEditSize(String(shark.size ?? 500))
    setEditFavorite(Boolean(shark.isFavorite))
  }

  async function handleEditSubmit(event, id) {
    event.preventDefault()

    if (!editName.trim()) return

    const ok = await onEdit(id, {
      name: editName.trim(),
      habitat: editHabitat.trim() || 'Ocean',
      size: Number(editSize) > 0 ? Number(editSize) : 500,
      isFavorite: editFavorite,
    })

    if (ok) {
      setEditingId(null)
      setEditName('')
      setEditHabitat('')
      setEditSize('')
      setEditFavorite(false)
    }
  }

  async function confirmDelete(id) {
    await onDelete(id)
    setConfirmDeleteId(null)
  }

  return (
    <section id="collection" className="page-content">
      <p>YOUR PERSONAL ARCHIVE</p>
      <h2>My Shark Collection</h2>

      {authLoading ? (
        <p>Memeriksa sesi JWT...</p>
      ) : !user ? (
        <AuthPanel onLoginSuccess={onLoginSuccess} notice={authNotice} />
      ) : (
        <>
          <div className="session-bar">
            <div>
              <span className="session-status-dot" />
              <strong>{user.name}</strong> ({user.email}) — Terautentikasi
              dengan JWT Bearer Token
            </div>
            <button
              type="button"
              className="session-logout-btn"
              onClick={onLogout}
            >
              Logout
            </button>
          </div>

          {stats && (
            <div className="stats-row">
              <div className="stat-card">
                <span className="stat-label">Total Hiu</span>
                <strong className="stat-value">{stats.totalSharks}</strong>
              </div>
              <div className="stat-card">
                <span className="stat-label">Favorit</span>
                <strong className="stat-value">{stats.favoriteSharks}</strong>
              </div>
              <div className="stat-card">
                <span className="stat-label">Rata-rata Ukuran</span>
                <strong className="stat-value">
                  {stats.sizeStats?.average
                    ? `${Math.round(stats.sizeStats.average)} cm`
                    : '-'}
                </strong>
              </div>
            </div>
          )}

          {feedback && (
            <div className={`feedback-banner ${feedback.type}`}>
              {feedback.message}
            </div>
          )}

          <div className="ai-assistant-card">
            <div className="ai-assistant-header">
              <span className="ai-badge">
                AI DRAFT ASSISTANT • HUMAN-IN-THE-LOOP
              </span>
              <span className="ai-char-count">{aiNote.length}/1000</span>
            </div>
            <h3>Ekstrak Catatan Hiu Jadi Draf Form</h3>
            <p className="ai-subtitle">
              Tulis deskripsi atau catatan bebas tentang spesies hiu. AI akan
              mengubahnya menjadi <strong>draf terstruktur</strong> di form
              bawah — data <strong>tidak</strong> disimpan otomatis ke database
              sebelum kamu memeriksa dan menekan tombol konfirmasi.
            </p>

            <form className="ai-form" onSubmit={handleGenerateDraft}>
              <textarea
                className="ai-textarea"
                rows={3}
                maxLength={1000}
                placeholder="Contoh: Hiu Martil hidup di perairan tropis hangat, panjang 400 cm, makan ikan pari dan cumi-cumi..."
                value={aiNote}
                onChange={(event) => {
                  setAiNote(event.target.value)
                  if (aiError) setAiError('')
                }}
              />

              <div className="ai-actions">
                <button
                  type="submit"
                  className="ai-generate-btn"
                  disabled={aiLoading}
                >
                  {aiLoading
                    ? 'Memproses dengan AI...'
                    : 'Buat Draf dengan AI'}
                </button>
                <button
                  type="button"
                  className="ai-sample-btn"
                  disabled={aiLoading}
                  onClick={() => {
                    setAiNote(SAMPLE_AI_NOTE)
                    setAiError('')
                  }}
                >
                  Isi Contoh Catatan
                </button>
              </div>
            </form>

            {aiError && (
              <div className="feedback-banner error" role="alert">
                <strong>AI Error:</strong> {aiError}
              </div>
            )}
          </div>

          {draftMeta && (
            <div className="ai-draft-banner">
              <div className="ai-draft-banner-top">
                <div>
                  <strong>
                    Draf AI Siap Ditinjau (Belum Tersimpan ke Database)
                  </strong>
                  <p>
                    Provider: {draftMeta.provider} ({draftMeta.model}). Periksa
                    atau edit field di bawah, lalu klik{' '}
                    <strong>Konfirmasi &amp; Simpan ke Koleksi</strong>.
                  </p>
                </div>
                <button
                  type="button"
                  className="ai-discard-btn"
                  onClick={resetCreateForm}
                >
                  Batal Draf
                </button>
              </div>

              {draftMeta.warnings?.length > 0 && (
                <div className="ai-warnings-box">
                  <strong>Catatan Normalisasi / Fallback:</strong>
                  <ul className="ai-warnings-list">
                    {draftMeta.warnings.map((warning, index) => (
                      <li key={index}>{warning}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          <form
            className={`collection-form ${draftMeta ? 'has-ai-draft' : ''}`}
            onSubmit={handleSubmit}
          >
            <input
              type="text"
              placeholder="Nama spesies hiu..."
              value={name}
              onChange={(event) => setName(event.target.value)}
              minLength={2}
              required
            />

            <input
              type="text"
              placeholder="Habitat (contoh: Tropical ocean)"
              value={habitat}
              onChange={(event) => setHabitat(event.target.value)}
              required
            />

            <input
              type="number"
              placeholder="Ukuran (cm)"
              value={size}
              min={1}
              onChange={(event) => setSize(event.target.value)}
              required
            />

            <input
              type="text"
              placeholder="Makanan (contoh: Fish and squid)"
              value={food}
              onChange={(event) => setFood(event.target.value)}
              required
            />

            <input
              type="text"
              className="collection-form-wide"
              placeholder="Fakta unik (minimal 5 karakter)"
              value={uniqueFact}
              onChange={(event) => setUniqueFact(event.target.value)}
            />

            <label className="favorite-toggle">
              <input
                type="checkbox"
                checked={isFavorite}
                onChange={(event) => setIsFavorite(event.target.checked)}
              />
              <span>Favorit</span>
            </label>

            <button
              type="submit"
              className={draftMeta ? 'confirm-draft-btn' : ''}
              disabled={submitting}
            >
              {submitting
                ? 'Menyimpan...'
                : draftMeta
                  ? 'Konfirmasi & Simpan ke Koleksi'
                  : 'Tambah'}
            </button>
          </form>

          <div className="filter-bar">
            <input
              type="search"
              placeholder="Cari nama, habitat, atau fakta..."
              value={searchQuery}
              onChange={(event) => onSearchChange(event.target.value)}
            />

            <select
              aria-label="Filter favorit"
              value={favoriteFilter}
              onChange={(event) => onFavoriteFilterChange(event.target.value)}
            >
              <option value="">Semua Status</option>
              <option value="true">Hanya Favorit</option>
              <option value="false">Bukan Favorit</option>
            </select>
          </div>

          {sharks.length === 0 ? (
            <p>
              {searchQuery || favoriteFilter
                ? 'Tidak ada hiu yang cocok dengan filter pencarian.'
                : 'Belum ada data hiu. Tambahkan hiu pertama kamu!'}
            </p>
          ) : (
            <div className="collection-list">
              {sharks.map((shark) => (
                <article className="collection-item" key={shark.id}>
                  {editingId === shark.id ? (
                    <form
                      className="edit-form"
                      onSubmit={(event) => handleEditSubmit(event, shark.id)}
                    >
                      <input
                        type="text"
                        value={editName}
                        onChange={(event) => setEditName(event.target.value)}
                        placeholder="Nama hiu"
                        minLength={2}
                        required
                      />
                      <input
                        type="text"
                        value={editHabitat}
                        onChange={(event) => setEditHabitat(event.target.value)}
                        placeholder="Habitat"
                        required
                      />
                      <input
                        type="number"
                        value={editSize}
                        min={1}
                        onChange={(event) => setEditSize(event.target.value)}
                        placeholder="Ukuran (cm)"
                        required
                      />
                      <label className="favorite-toggle">
                        <input
                          type="checkbox"
                          checked={editFavorite}
                          onChange={(event) =>
                            setEditFavorite(event.target.checked)
                          }
                        />
                        <span>Favorit</span>
                      </label>

                      <div className="edit-form-actions">
                        <button type="submit">Simpan</button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                        >
                          Batal
                        </button>
                      </div>
                    </form>
                  ) : (
                    <>
                      <div className="collection-item-header">
                        <h3>{shark.name}</h3>
                        {shark.isFavorite && (
                          <span className="favorite-pill">Favorit</span>
                        )}
                      </div>
                      <p>
                        Habitat: {shark.habitat} • Ukuran: {shark.size} cm
                      </p>
                      {shark.food && (
                        <p className="collection-item-meta">
                          Makanan: {shark.food}
                        </p>
                      )}
                      {shark.uniqueFact && (
                        <p className="collection-item-meta">
                          Fakta: {shark.uniqueFact}
                        </p>
                      )}

                      {confirmDeleteId === shark.id ? (
                        <div className="delete-confirm-bar">
                          <span>Yakin ingin menghapus?</span>
                          <div className="collection-actions">
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                            >
                              Batal
                            </button>
                            <button
                              type="button"
                              onClick={() => confirmDelete(shark.id)}
                            >
                              Ya, Hapus
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="collection-actions">
                          <button
                            type="button"
                            onClick={() => startEdit(shark)}
                          >
                            Edit
                          </button>

                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(shark.id)}
                          >
                            Delete
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </article>
              ))}
            </div>
          )}
        </>
      )}
    </section>
  )
}

export default Collection
