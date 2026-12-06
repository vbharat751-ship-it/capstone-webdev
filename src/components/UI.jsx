import { Link } from 'react-router-dom'
import { Heart } from 'lucide-react'
import { useStore } from '../context/Store'
export function ProductCard({p}) { const {wish,toggleWish}=useStore();const saved=wish.includes(p.id);return <article className="product-card"><div className="product-media"><Link to={`/product/${p.id}`} aria-label={`View ${p.name}`}><img src={p.image} alt={p.name} loading="lazy"/></Link><button className={`wish-btn ${saved?'saved':''}`} onClick={()=>toggleWish(p.id)} aria-label={saved?'Remove from wishlist':'Save to wishlist'}><Heart size={18} strokeWidth={1.5} fill={saved?'currentColor':'none'}/></button>{p.tag&&<span className="product-tag">{p.tag}</span>}</div><div className="product-meta"><Link to={`/product/${p.id}`} className="product-name">{p.name}</Link><span>₹{p.price.toLocaleString('en-IN')}</span></div><div className="product-sub">{p.category} <span>· {p.condition}</span></div></article> }
export function ProductGrid({items}) {return <div className="product-grid">{items.map(p=><ProductCard key={p.id} p={p}/>)}</div>}
export function PageTitle({eyebrow,title,copy}) {return <div className="page-title"><span className="eyebrow">{eyebrow}</span><h1>{title}</h1>{copy&&<p>{copy}</p>}</div>}
export function Empty({title,copy,action,to='/'}) {return <div className="empty-state"><h2>{title}</h2><p>{copy}</p>{action&&<Link className="button" to={to}>{action}</Link>}</div>}
export function Stat({label,value}) {return <div className="stat"><span>{label}</span><strong>{value}</strong></div>}
