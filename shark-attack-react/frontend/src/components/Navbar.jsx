import { useEffect, useState } from 'react'

const NAV_ITEMS = [
  { id: 'home', label: 'HOME' },
  { id: 'explore', label: 'EXPLORE' },
  { id: 'myth', label: 'MYTH OR FACT?' },
  { id: 'collection', label: 'COLLECTION' },
]

function Navbar({ user, onLogout }) {
  const [activeSection, setActiveSection] = useState('home')

  useEffect(() => {
    function handleScroll() {
      const scrollPosition = window.scrollY + 180
      let current = 'home'

      for (const item of NAV_ITEMS) {
        const element = document.getElementById(item.id)
        if (element && element.offsetTop <= scrollPosition) {
          current = item.id
        }
      }

      setActiveSection(current)
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  return (
    <aside className="sidebar">
      <h2 className="brand">SHARK ATTACK!</h2>

      <nav>
        {NAV_ITEMS.map((item) => (
          <a
            key={item.id}
            href={`#${item.id}`}
            className={
              activeSection === item.id ? 'nav-link active' : 'nav-link'
            }
            onClick={() => setActiveSection(item.id)}
          >
            {item.label}
          </a>
        ))}
      </nav>

      <div className="sidebar-auth">
        {user ? (
          <>
            <p className="sidebar-user-label">SIGNED IN AS</p>
            <p className="sidebar-user-name">{user.name}</p>
            <p className="sidebar-user-email">{user.email}</p>
            <button
              type="button"
              className="sidebar-logout-btn"
              onClick={onLogout}
            >
              Logout
            </button>
          </>
        ) : (
          <a
            href="#collection"
            className="sidebar-login-link"
            onClick={() => setActiveSection('collection')}
          >
            LOGIN / REGISTER
          </a>
        )}
      </div>

      <p className="sidebar-caption">DISCOVER THE OCEAN</p>
    </aside>
  )
}

export default Navbar
