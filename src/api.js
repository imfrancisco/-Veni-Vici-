// --- The Dog API client -----------------------------------------------------
// Docs: https://docs.thedogapi.com/
//
// IMPORTANT: breed/attribute data is gated behind a free API key. The keyless
// image endpoint only returns bare images (no breed, temperament, etc.), so a
// key is REQUIRED for this app to show attributes.
//
// Create a free key in ~30s at https://thedogapi.com/, then add it to a `.env`
// file in the project root:
//   VITE_DOG_API_KEY=your_key_here
// ---------------------------------------------------------------------------

const BASE = 'https://api.thedogapi.com/v1'
const API_KEY = import.meta.env.VITE_DOG_API_KEY

/** True when an API key is configured. */
export const hasApiKey = Boolean(API_KEY)

function authHeaders() {
  return API_KEY ? { 'x-api-key': API_KEY } : {}
}

/**
 * Static call: fetch the full list of breeds (with attributes + a reference
 * image for each). Saved once to a state variable by the caller.
 *
 * @returns {Promise<object[]>} array of raw breed objects
 */
export async function fetchAllBreeds() {
  const response = await fetch(`${BASE}/breeds`, { headers: authHeaders() })
  if (!response.ok) {
    throw new Error(
      `Couldn't load breeds (HTTP ${response.status}). Check your API key.`,
    )
  }
  return response.json()
}

/**
 * Fetch a fresh random image for a specific breed. Builds the query string with
 * URLSearchParams so callers can add or edit query parameters per request.
 *
 * @param {number|string} breedId
 * @param {Record<string, string|number>} [params] extra/override query params
 * @returns {Promise<string|null>} an image URL, or null if none found
 */
export async function fetchBreedImage(breedId, params = {}) {
  const query = new URLSearchParams({
    breed_ids: breedId,
    limit: 1,
    size: 'med',
    ...params,
  })
  const url = `${BASE}/images/search?${query.toString()}`

  // Retry a couple of times: the free API occasionally drops a connection
  // ("Failed to fetch") or rate-limits (HTTP 429), which are transient.
  const MAX_ATTEMPTS = 3
  let lastError
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      const response = await fetch(url, { headers: authHeaders() })
      if (!response.ok) {
        throw new Error(`Image request failed (HTTP ${response.status})`)
      }
      const data = await response.json()
      return Array.isArray(data) && data[0] ? data[0].url : null
    } catch (err) {
      lastError = err
      if (attempt < MAX_ATTEMPTS) {
        // Brief backoff before retrying (200ms, then 400ms).
        await new Promise((resolve) => setTimeout(resolve, 200 * attempt))
      }
    }
  }
  throw lastError
}

/**
 * Normalize a raw breed object into the flat shape our UI renders. Missing
 * fields fall back to 'Unknown' so the layout stays consistent every call.
 *
 * @param {object} breed raw breed object from fetchAllBreeds()
 * @param {string|null} [imageUrl] image fetched for this breed
 */
export function normalizeBreed(breed, imageUrl = null) {
  // Fallback image from the breed's reference image id when no fresh URL.
  const fallback = breed.reference_image_id
    ? `https://cdn2.thedogapi.com/images/${breed.reference_image_id}.jpg`
    : (breed.image && breed.image.url) || ''

  return {
    breedId: breed.id,
    image: imageUrl || fallback,
    breed: breed.name || 'Unknown',
    breedGroup: breed.breed_group || 'Unknown',
    bredFor: breed.bred_for || 'Unknown',
    lifeSpan: breed.life_span || 'Unknown',
    origin: breed.origin || 'Unknown',
    temperament: breed.temperament
      ? breed.temperament.split(',').map((t) => t.trim())
      : [],
  }
}
