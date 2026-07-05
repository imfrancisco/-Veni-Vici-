import { useEffect, useState } from 'react'
import {
  fetchAllBreeds,
  fetchBreedImage,
  normalizeBreed,
  hasApiKey,
} from './api'
import './App.css'

// Attribute keys the user can click to ban. Each maps to a display label and
// the raw breed field used for filtering.
const BANNABLE = [
  { key: 'breed', label: 'Breed', field: 'name' },
  { key: 'breedGroup', label: 'Breed Group', field: 'breed_group' },
  { key: 'bredFor', label: 'Bred For', field: 'bred_for' },
  { key: 'origin', label: 'Origin', field: 'origin' },
]

// Returns true if a raw breed violates any entry on the ban list.
// A ban entry is `{ category, value }`.
function breedIsBanned(breed, banList) {
  return banList.some(({ category, value }) => {
    if (category === 'temperament') {
      return (breed.temperament || '').includes(value)
    }
    const field = BANNABLE.find((b) => b.key === category)?.field
    return field ? breed[field] === value : false
  })
}

function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)]
}

export default function App() {
  // Static API result saved to a state variable.
  const [breeds, setBreeds] = useState([])
  // The single currently-displayed result.
  const [dog, setDog] = useState(null)
  // Running history of every dog we've shown, oldest first.
  const [seen, setSeen] = useState([])
  const [banList, setBanList] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  // Transient, non-fatal message (e.g. a failed Discover) shown without
  // clearing the currently displayed dog.
  const [notice, setNotice] = useState(null)

  // Load the breeds list once on mount, then show a first random dog.
  useEffect(() => {
    if (!hasApiKey) {
      setError('NO_KEY')
      return
    }
    let cancelled = false
    ;(async () => {
      setLoading(true)
      try {
        const all = await fetchAllBreeds()
        if (cancelled) return
        setBreeds(all)
        await showRandomDog(all, [])
      } catch (err) {
        if (!cancelled) setError(err.message)
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Pick a random non-banned breed and fetch a fresh image for it.
  async function showRandomDog(breedList, currentBanList) {
    const available = breedList.filter((b) => !breedIsBanned(b, currentBanList))
    if (available.length === 0) {
      setError('ALL_BANNED')
      setDog(null)
      return
    }
    setError(null)
    const breed = pickRandom(available)
    const imageUrl = await fetchBreedImage(breed.id)
    const normalized = normalizeBreed(breed, imageUrl)
    setDog(normalized)
    // Record this dog in the "seen so far" history (newest appended last).
    setSeen((prev) => [...prev, normalized])
  }

  async function discover() {
    setLoading(true)
    try {
      await showRandomDog(breeds, banList)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  function addBan(category, value) {
    if (!value || value === 'Unknown') return
    setBanList((prev) =>
      prev.some((b) => b.category === category && b.value === value)
        ? prev
        : [...prev, { category, value }],
    )
  }

  function removeBan(category, value) {
    setBanList((prev) =>
      prev.filter((b) => !(b.category === category && b.value === value)),
    )
  }

  // ---- Render ----
  return (
    <div className="app">
      <header className="header">
        <h1>🐶 Veni Vici!</h1>
        <p className="subtitle">Discover a new dog and build your own ban list.</p>
        <button
          className="discover-btn"
          onClick={discover}
          disabled={loading || error === 'NO_KEY' || breeds.length === 0}
        >
          {loading ? 'Fetching…' : '✨ Discover'}
        </button>
      </header>

      <main className="layout">
        <aside className="seen-area">
          <h2>Who have we seen so far?</h2>
          {seen.length === 0 ? (
            <p className="seen-empty">
              Nothing yet — hit Discover to meet your first pup!
            </p>
          ) : (
            <ul className="seen-list">
              {seen.map((entry, i) => (
                <li key={`${entry.breedId}-${i}`} className="seen-item">
                  <img
                    className="seen-thumb"
                    src={entry.image}
                    alt={entry.breed}
                  />
                  <span className="seen-label">
                    A {entry.breed} dog from {entry.origin}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </aside>

        <section className="card-area">
          {error === 'NO_KEY' && <ApiKeyNotice />}

          {error === 'ALL_BANNED' && (
            <div className="error">
              Every breed matches something on your ban list. Remove a ban to keep
              discovering!
            </div>
          )}

          {error && error !== 'NO_KEY' && error !== 'ALL_BANNED' && (
            <div className="error">{error}</div>
          )}

          {!error && !dog && loading && (
            <div className="placeholder">Sniffing out a good dog…</div>
          )}

          {dog && !error && <DogCard dog={dog} onBan={addBan} />}
        </section>

        <aside className="ban-area">
          <h2>🚫 Ban List</h2>
          {banList.length === 0 ? (
            <p className="ban-empty">
              Nothing banned yet. Click an attribute to filter it out of future
              discoveries.
            </p>
          ) : (
            <div className="chips">
              {banList.map(({ category, value }) => (
                <button
                  key={`${category}:${value}`}
                  className="chip banned"
                  onClick={() => removeBan(category, value)}
                  title="Click to remove from ban list"
                >
                  {value} ✕
                </button>
              ))}
            </div>
          )}
        </aside>
      </main>
    </div>
  )
}

function DogCard({ dog, onBan }) {
  return (
    <article className="card">
      <img className="dog-img" src={dog.image} alt={dog.breed} />

      <h2 className="dog-breed">{dog.breed}</h2>

      <ul className="attributes">
        {BANNABLE.map(({ key, label }) => (
          <li key={key} className="attribute">
            <span className="attr-label">{label}</span>
            <button
              className="attr-value clickable"
              onClick={() => onBan(key, dog[key])}
              disabled={dog[key] === 'Unknown'}
              title="Click to add to ban list"
            >
              {dog[key]}
            </button>
          </li>
        ))}

        <li className="attribute">
          <span className="attr-label">Life Span</span>
          <span className="attr-value">{dog.lifeSpan}</span>
        </li>
      </ul>

      {dog.temperament.length > 0 && (
        <div className="temperament">
          <span className="attr-label">Temperament</span>
          <div className="chips">
            {dog.temperament.map((trait) => (
              <button
                key={trait}
                className="chip clickable"
                onClick={() => onBan('temperament', trait)}
                title="Click to add to ban list"
              >
                {trait}
              </button>
            ))}
          </div>
        </div>
      )}

      <p className="hint">Click any highlighted value to ban it.</p>
    </article>
  )
}

function ApiKeyNotice() {
  return (
    <div className="error notice">
      <h3>🔑 API key needed</h3>
      <p>
        The Dog API only returns breed attributes for authenticated requests.
        Grab a free key (takes ~30 seconds) and add it:
      </p>
      <ol>
        <li>
          Sign up at{' '}
          <a href="https://thedogapi.com/" target="_blank" rel="noreferrer">
            thedogapi.com
          </a>{' '}
          to get a key by email.
        </li>
        <li>
          Copy <code>.env.example</code> to <code>.env</code> in the project root.
        </li>
        <li>
          Set <code>VITE_DOG_API_KEY=your_key</code> and restart{' '}
          <code>npm run dev</code>.
        </li>
      </ol>
    </div>
  )
}
