import { useCallback, useEffect, useState } from 'react'
import Navbar from './components/Navbar'
import SharkCard from './components/SharkCard'
import QuizCard from './components/QuizCard'
import Collection from './components/Collection'
import Footer from './components/Footer'
import thresherSharkImg from './assets/thresher-shark.jpg'
import {
  clearStoredToken,
  createShark,
  deleteSharkById,
  extractSharkDraft,
  fetchProfile,
  fetchSharkStats,
  filterSharks,
  getStoredToken,
  setStoredToken,
  updateShark,
} from './api'
import './App.css'

const sharks = [
  {
    id: 1,
    name: 'Great White Shark',
    scientificName: 'Carcharodon carcharias',
    description:
      'A powerful ocean predator known for its size and incredible senses.',
    image:
      'https://images.unsplash.com/photo-1560275619-4662e36fa65c?w=600',
    habitat: 'Temperate coastal ocean',
    size: 600,
    food: 'Fish, seals, and sea lions',
    uniqueFact: 'Can detect tiny electrical signals from prey using ampullae of Lorenzini.',
  },
  {
    id: 2,
    name: 'Whale Shark',
    scientificName: 'Rhincodon typus',
    description:
      'The largest fish in the ocean, known for its gentle nature.',
    image:
      'https://images.unsplash.com/photo-1568430462989-44163eb1752f?w=600',
    habitat: 'Warm tropical ocean',
    size: 1200,
    food: 'Plankton and small schooling fish',
    uniqueFact: 'Each whale shark has a unique spot pattern like a human fingerprint.',
  },
  {
    id: 3,
    name: 'Thresher Shark',
    scientificName: 'Alopias vulpinus',
    description:
      'Recognizable by its exceptionally long, whip-like tail, which can be nearly as long as its body.',
    image: thresherSharkImg,
    habitat:
      'Tropical and temperate waters, usually in offshore and open ocean environments.',
    size: 600,
    food: 'Small schooling fish, squid, and crustaceans.',
    uniqueFact:
      'Uses its extraordinarily long tail to stun and herd schools of fish before catching them.',
  },
]

function App() {
  const [user, setUser] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [authNotice, setAuthNotice] = useState('')
  const [mySharks, setMySharks] = useState([])
  const [stats, setStats] = useState(null)
  const [feedback, setFeedback] = useState(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [favoriteFilter, setFavoriteFilter] = useState('')

  const handleUnauthorized = useCallback((message) => {
    clearStoredToken()
    setUser(null)
    setMySharks([])
    setStats(null)
    setFeedback(null)
    setAuthNotice(
      message || 'Sesi berakhir atau token tidak valid. Silakan login kembali.'
    )
  }, [])

  const loadProtectedData = useCallback(
    async (search = '', isFavorite = '') => {
      const [sharksData, statsData] = await Promise.all([
        filterSharks({ search, isFavorite }),
        fetchSharkStats(),
      ])
      setMySharks(sharksData)
      setStats(statsData)
    },
    []
  )

  useEffect(() => {
    async function restoreSession() {
      const token = getStoredToken()
      if (!token) {
        setAuthLoading(false)
        return
      }

      try {
        const profile = await fetchProfile()
        setUser(profile)
        await loadProtectedData('', '')
      } catch (error) {
        if (error.status === 401) {
          handleUnauthorized(
            'Sesi JWT telah kedaluwarsa. Silakan login kembali.'
          )
        } else {
          setAuthNotice(error.message)
        }
      } finally {
        setAuthLoading(false)
      }
    }

    restoreSession()
  }, [handleUnauthorized, loadProtectedData])

  useEffect(() => {
    if (!user) return

    const timer = setTimeout(async () => {
      try {
        const filtered = await filterSharks({
          search: searchQuery,
          isFavorite: favoriteFilter,
        })
        setMySharks(filtered)
      } catch (error) {
        if (error.status === 401) {
          handleUnauthorized()
        } else {
          setFeedback({ type: 'error', message: error.message })
        }
      }
    }, 200)

    return () => clearTimeout(timer)
  }, [user, searchQuery, favoriteFilter, handleUnauthorized])

  async function handleLoginSuccess(accessToken, loggedInUser) {
    setStoredToken(accessToken)
    setUser(loggedInUser)
    setAuthNotice('')
    setSearchQuery('')
    setFavoriteFilter('')
    setFeedback({ type: 'success', message: 'Login berhasil!' })

    try {
      await loadProtectedData('', '')
    } catch (error) {
      if (error.status === 401) {
        handleUnauthorized()
      } else {
        setFeedback({ type: 'error', message: error.message })
      }
    }
  }

  function handleLogout() {
    clearStoredToken()
    setUser(null)
    setMySharks([])
    setStats(null)
    setFeedback(null)
    setSearchQuery('')
    setFavoriteFilter('')
    setAuthNotice('Kamu berhasil logout.')
  }

  async function addShark(input) {
    const validImageUrl =
      typeof input.image === 'string' &&
      /^https?:\/\/[^/]+\.[^/]+/i.test(input.image)
        ? input.image
        : 'https://example.com/shark.jpg'

    const newShark = {
      name: input.name,
      image: validImageUrl,
      size: input.size || 500,
      habitat: input.habitat || 'Ocean',
      food: input.food || 'Fish',
      uniqueFact: input.uniqueFact || 'A fascinating ocean predator',
      isFavorite: Boolean(input.isFavorite),
    }

    try {
      const savedShark = await createShark(newShark)
      await loadProtectedData(searchQuery, favoriteFilter)
      setFeedback({
        type: 'success',
        message: `"${savedShark.name}" berhasil ditambahkan.`,
      })
      return true
    } catch (error) {
      if (error.status === 401) {
        handleUnauthorized()
        return false
      }
      setFeedback({ type: 'error', message: error.message })
      return false
    }
  }

  async function handleQuickAddFromExplore(sharkPayload) {
    const collectionEl = document.getElementById('collection')

    if (!user) {
      setAuthNotice(
        `Login terlebih dahulu untuk menyimpan "${sharkPayload.name}" ke koleksi pribadi.`
      )
      collectionEl?.scrollIntoView({ behavior: 'smooth' })
      return
    }

    await addShark(sharkPayload)
    collectionEl?.scrollIntoView({ behavior: 'smooth' })
  }

  async function editShark(id, payload) {
    try {
      const updatedShark = await updateShark(id, payload)
      await loadProtectedData(searchQuery, favoriteFilter)
      setFeedback({
        type: 'success',
        message: `"${updatedShark.name}" berhasil diperbarui.`,
      })
      return true
    } catch (error) {
      if (error.status === 401) {
        handleUnauthorized()
        return false
      }
      setFeedback({ type: 'error', message: error.message })
      return false
    }
  }

  async function deleteShark(id) {
    try {
      await deleteSharkById(id)
      await loadProtectedData(searchQuery, favoriteFilter)
      setFeedback({
        type: 'success',
        message: 'Data hiu berhasil dihapus.',
      })
    } catch (error) {
      if (error.status === 401) {
        handleUnauthorized()
        return
      }
      setFeedback({ type: 'error', message: error.message })
    }
  }

  async function handleExtractSharkDraft(note) {
    try {
      const result = await extractSharkDraft(note)
      return { ok: true, data: result }
    } catch (error) {
      if (error.status === 401) {
        handleUnauthorized()
        return { ok: false, error: 'Sesi berakhir. Silakan login kembali.' }
      }
      return {
        ok: false,
        error:
          error.message ||
          'Gagal membuat draf dari AI. Silakan coba lagi nanti.',
      }
    }
  }

  return (
    <div className="app">
      <Navbar user={user} onLogout={handleLogout} />

      <main className="main-content">
        <section id="home" className="page-content">
          <p>WELCOME TO THE OCEAN</p>
          <h1>SHARK ATTACK!</h1>
          <p>Discover the ocean&apos;s most fascinating predators.</p>
        </section>

        <section id="explore" className="page-content">
          <p>MEET THE PREDATORS</p>
          <h2>Explore Shark Species</h2>

          <div className="shark-grid">
            {sharks.map((shark) => (
              <SharkCard
                key={shark.id}
                name={shark.name}
                scientificName={shark.scientificName}
                description={shark.description}
                image={shark.image}
                habitat={shark.habitat}
                size={shark.size}
                food={shark.food}
                uniqueFact={shark.uniqueFact}
                isLoggedIn={Boolean(user)}
                onQuickAdd={handleQuickAddFromExplore}
              />
            ))}
          </div>
        </section>

        <section id="myth" className="page-content">
          <p>TEST YOUR KNOWLEDGE</p>
          <h2>Myth or Fact?</h2>

          <QuizCard />
        </section>

        <Collection
          user={user}
          authLoading={authLoading}
          authNotice={authNotice}
          sharks={mySharks}
          stats={stats}
          feedback={feedback}
          searchQuery={searchQuery}
          favoriteFilter={favoriteFilter}
          onSearchChange={setSearchQuery}
          onFavoriteFilterChange={setFavoriteFilter}
          onLoginSuccess={handleLoginSuccess}
          onLogout={handleLogout}
          onAdd={addShark}
          onEdit={editShark}
          onDelete={deleteShark}
          onExtractDraft={handleExtractSharkDraft}
        />
      </main>

      <Footer />
    </div>
  )
}

export default App
