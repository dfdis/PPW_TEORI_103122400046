import { useState } from 'react'

function SharkCard({
  name,
  scientificName,
  description,
  image,
  habitat,
  size,
  food,
  uniqueFact,
  isLoggedIn,
  onQuickAdd,
}) {
  const [expanded, setExpanded] = useState(false)
  const [saving, setSaving] = useState(false)

  async function handleQuickAdd(event) {
    event.stopPropagation()
    setSaving(true)
    try {
      await onQuickAdd({
        name,
        image,
        size,
        habitat,
        food,
        uniqueFact,
        isFavorite: true,
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <article
      className={`shark-card ${expanded ? 'expanded' : ''}`}
      onClick={() => setExpanded((prev) => !prev)}
    >
      <img src={image} alt={name} />

      <div className="shark-card-info">
        <h3>{name}</h3>
        <p className="scientific-name">{scientificName}</p>
        <p>{description}</p>

        {expanded && (
          <div className="shark-card-details">
            <p>
              <strong>Habitat:</strong> {habitat}
            </p>
            <p>
              <strong>Ukuran:</strong> ~{size} cm
            </p>
            <p>
              <strong>Makanan:</strong> {food}
            </p>
            <p>
              <strong>Fakta Unik:</strong> {uniqueFact}
            </p>
          </div>
        )}

        <div className="shark-card-actions">
          <button
            type="button"
            className="shark-card-btn secondary"
            onClick={(event) => {
              event.stopPropagation()
              setExpanded((prev) => !prev)
            }}
          >
            {expanded ? 'Tutup Detail' : 'Lihat Detail'}
          </button>

          <button
            type="button"
            className="shark-card-btn primary"
            disabled={saving}
            onClick={handleQuickAdd}
          >
            {saving
              ? 'Menyimpan...'
              : isLoggedIn
                ? '+ Koleksi'
                : 'Login untuk Simpan'}
          </button>
        </div>
      </div>
    </article>
  )
}

export default SharkCard
