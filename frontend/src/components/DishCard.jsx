import { Link } from 'react-router-dom'
import { formatPKR, spicyChilli } from '../utils/format'

const FALLBACK_GRADIENTS = [
  'linear-gradient(145deg,#5C222C 0%,#C4A35A 100%)',
  'linear-gradient(145deg,#3D161E 0%,#9A7B3C 100%)',
  'linear-gradient(145deg,#7A2E3A 0%,#D4B76A 100%)',
  'linear-gradient(145deg,#4A2830 0%,#C4A35A 100%)',
  'linear-gradient(145deg,#2A1014 0%,#7A2E3A 100%)',
  'linear-gradient(145deg,#5C3A20 0%,#C4A35A 100%)',
]
function hash(s) {
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 997
  return h
}

export function DishArt({ dish, size = 'md' }) {
  const initials = (dish.name || '?')
    .split(' ')
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
  const src = dish.image_url

  if (src) {
    return (
      <div className={`dish-art dish-art-${size}`}>
        <img
          src={src}
          alt={dish.name || 'Dish'}
          loading="lazy"
          onError={(e) => {
            e.currentTarget.style.display = 'none'
            e.currentTarget.parentElement.style.background =
              FALLBACK_GRADIENTS[hash(dish.name || '') % FALLBACK_GRADIENTS.length]
          }}
        />
        <div className="dish-art-overlay" />
        <span className="dish-art-label">{dish.category_name || ''}</span>
      </div>
    )
  }

  return (
    <div
      className={`dish-art dish-art-${size}`}
      style={{ background: FALLBACK_GRADIENTS[hash(dish.name || '') % FALLBACK_GRADIENTS.length] }}
    >
      <span className="dish-initials">{initials}</span>
      <span className="dish-art-label">{dish.category_name || ''}</span>
    </div>
  )
}

export default function DishCard({ dish, onAdd, adding }) {
  return (
    <div className="dish-card">
      <Link to={`/dish/${dish.id}`} className="dish-link">
        <DishArt dish={dish} />
      </Link>
      <div className="dish-body">
        <div className="dish-top">
          <h3>
            <Link to={`/dish/${dish.id}`}>{dish.name}</Link>
          </h3>
          <span className="dish-price">{formatPKR(dish.price)}</span>
        </div>
        <p className="dish-desc">{dish.description}</p>
        <div className="dish-meta">
          <span
            className={`veg-dot ${dish.is_veg ? 'veg' : 'nonveg'}`}
            title={dish.is_veg ? 'Vegetarian' : 'Non-vegetarian'}
          >
            {dish.is_veg ? 'VEG' : 'NON-VEG'}
          </span>
          {Number(dish.spicy_level) > 0 && (
            <span className="spicy" title="Spiciness">
              {spicyChilli(dish.spicy_level)}
            </span>
          )}
          <span className="prep">~{dish.prep_time_minutes} min</span>
          <span className="cat-chip">{dish.category_name}</span>
        </div>
        {!dish.is_available && <div className="unavailable-note">Currently unavailable</div>}
        <div className="dish-actions">
          <Link className="btn btn-outline btn-sm" to={`/dish/${dish.id}`}>
            Customize
          </Link>
          <button
            className="btn btn-primary btn-sm"
            disabled={!dish.is_available || adding}
            onClick={() => onAdd && onAdd(dish)}
          >
            {adding ? 'Adding…' : dish.is_available ? 'Add to Cart' : 'Unavailable'}
          </button>
        </div>
      </div>
    </div>
  )
}
