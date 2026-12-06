import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ArrowRight, Check, Package, Plus, X } from 'lucide-react'
import { toast } from 'sonner'
import { useStore } from '../context/Store'
import { API_CONFIGURED, addressService, authService, catalogService, orderService } from '../services/api'
import { ProductGrid } from '../components/UI'
import { products as previewProducts } from '../data/products'
import { Empty, PageTitle } from '../components/UI'

const money = value => `₹${Number(value || 0).toLocaleString('en-IN')}`
const statuses = ['Placed', 'Confirmed', 'Shipped', 'Delivered']
const unwrap = r => r?.data?.data ?? r?.data ?? {}
const fullOrder = value => value?.order ?? value

function AccountNav() {
  const { setUser } = useStore()
  const navigate = useNavigate()
  async function logout() {
    try { if (API_CONFIGURED) await authService.logout() } catch { /* Clear local session even if the service is offline. */ }
    setUser(null)
    toast.success('You have signed out')
    navigate('/')
  }
  return <nav className="account-nav"><Link to="/account">Overview</Link><Link to="/account/orders">My orders</Link><Link to="/wishlist">Wishlist</Link><Link to="/account/addresses">Saved addresses</Link><Link to="/account/settings">Profile settings</Link><button className="text-button" onClick={logout}>Log out</button></nav>
}


function normalizeProduct(raw={}){const p=raw.product||raw;return {...p,id:String(p.id||p._id||p.productId||''),image:p.image||p.images?.[0]||'',images:p.images||[],category:typeof p.category==='object'?p.category.name:p.category,stock:Number(p.stock??0),price:Number(p.price||0),sizes:p.sizes||[],color:p.color||p.colours?.[0]||''}}
export function WishlistPage(){
 const {wish,toggleWish,add}=useStore(),[items,setItems]=useState([]),[loading,setLoading]=useState(API_CONFIGURED),[error,setError]=useState('')
 useEffect(()=>{
   if (!API_CONFIGURED) { setItems(previewProducts.filter(p=>wish.includes(p.id))); setLoading(false); return }
   let active = true
   setLoading(true); setError('')
   Promise.allSettled(wish.map(async id => normalizeProduct(unwrap(await catalogService.detail(id))))).then(results => {
     if (!active) return
     setItems(results.filter(r=>r.status==='fulfilled'&&r.value.id).map(r=>r.value))
     if (results.some(r=>r.status==='rejected')) setError('Some saved products could not be loaded.')
     setLoading(false)
   })
   return () => { active = false }
 },[wish])
 function move(product){if(product.stock<1||!product.sizes?.[0])return;add(product,product.sizes[0]);toggleWish(product.id);toast.success('Moved to bag')}
 return <main className="container page"><PageTitle eyebrow="Kept close" title="Wishlist" copy="Pieces you are thinking about."/>{loading?<p className="muted">Loading wishlist…</p>:error?<div className="inline-error" role="alert">Could not load wishlist: {error}</div>:items.length?<><ProductGrid items={items}/><div className="wishlist-actions">{items.map(p=>p.stock>0&&p.sizes?.length===1&&(p.colours?.length||0)<=1&&!p.variants?.length?<button key={p.id} className="text-button" onClick={()=>move(p)}>Move {p.name} to bag</button>:<Link key={p.id} className="underlink" to={`/product/${p.id}`}>View {p.name}</Link>)}</div></>:<Empty title="Nothing saved just yet." copy="Keep the pieces you love close by." action="Browse the collection" to="/shop"/>}{!API_CONFIGURED&&<p className="preview-note">Preview wishlist is held for this session; connect the wishlist API for customer persistence.</p>}</main>
}

export function AccountOverview() {
  const { user } = useStore()
  return <main className="container page"><PageTitle eyebrow="Your account" title={`Hello, ${(user?.name || 'there').split(' ')[0]}.`} copy="Your details and orders, in one place."/><div className="account-grid"><AccountNav/><section className="account-content"><h2>Account overview</h2><p>Signed in as {user?.email}</p><div className="data-row"><span>Orders</span><Link to="/account/orders">View order history <ArrowRight size={15}/></Link></div><div className="data-row"><span>Delivery addresses</span><Link to="/account/addresses">Manage addresses <ArrowRight size={15}/></Link></div><div className="data-row"><span>Profile</span><Link to="/account/settings">Edit account details <ArrowRight size={15}/></Link></div></section></div></main>
}

export function MyOrders() {
  const [orders, setOrders] = useState([]), [loading, setLoading] = useState(API_CONFIGURED), [error, setError] = useState('')
  useEffect(() => {
    if (!API_CONFIGURED) return
    let active = true
    orderService.list().then(r => active && setOrders(unwrap(r).items || [])).catch(e => active && setError(e.message)).finally(() => active && setLoading(false))
    return () => { active = false }
  }, [])
  return <main className="container page"><PageTitle eyebrow="Your account" title="My orders" copy="A record of the pieces finding their next home."/><div className="account-grid"><AccountNav/><section className="account-content"><h2>Order history</h2>{loading?<p className="muted">Loading your orders…</p>:error?<div className="inline-error" role="alert">{error} <button className="text-button" onClick={()=>location.reload()}>Try again</button></div>:!API_CONFIGURED?<Empty title="Orders appear here after API integration" copy="The frontend is ready to load your order history once the order service is connected."/>:orders.length?<div className="order-list">{orders.map(order=><Link to={`/account/orders/${order.id || order._id}`} className="order-row" key={order.id || order._id}><div><span className="eyebrow">Order {order.reference || order.orderNumber || order.id || order._id}</span><strong>{new Date(order.createdAt || order.date).toLocaleDateString('en-IN')}</strong></div><span className={`status status-${String(order.status).toLowerCase()}`}>{order.status}</span><strong>{money(order.total)}</strong><ArrowRight size={16}/></Link>)}</div>:<Empty title="No orders yet" copy="Your next favourite piece is out there." action="Explore the collection" to="/shop"/>}</section></div></main>
}

function OrderTimeline({ status }) {
  const isCancelled = status === 'Cancelled'
  const steps = isCancelled ? ['Placed', 'Cancelled'] : statuses
  const current = steps.indexOf(status)
  return <ol className="order-timeline">{steps.map((step,index)=><li key={step} className={index <= current ? 'complete' : ''}><span className="timeline-marker">{index < current || (index === current && step === 'Delivered') ? <Check size={12}/> : null}</span><span>{step}</span></li>)}</ol>
}

export function OrderDetail() {
  const { id } = useParams(), [order,setOrder] = useState(null), [loading,setLoading] = useState(API_CONFIGURED), [error,setError] = useState(''), [busy,setBusy] = useState(false)
  const load = () => { if (!API_CONFIGURED) return; setLoading(true); orderService.detail(id).then(r=>setOrder(fullOrder(unwrap(r)))).catch(e=>setError(e.message)).finally(()=>setLoading(false)) }
  useEffect(()=>{load()},[id])
  async function cancel() {
    if (!window.confirm('Cancel this order? The store will confirm whether it can still be cancelled.')) return
    setBusy(true)
    try { const result=unwrap(await orderService.cancel(id)); setOrder(fullOrder(result)); toast.success('Cancellation request submitted') }
    catch(e){toast.error(`Order was not cancelled: ${e.message}`)} finally{setBusy(false)}
  }
  return <main className="container page"><PageTitle eyebrow="Your account" title="Order details" copy="Order status is loaded from the connected store service."/>{loading?<p className="muted">Loading order…</p>:error?<div className="inline-error" role="alert">{error}</div>:!API_CONFIGURED||!order?<Empty title="Order details need API integration" copy="No order data is mocked in this page." action="View all orders" to="/account/orders"/>:<div className="order-detail-layout"><section className="account-content"><div className="data-row"><span>Reference</span><strong>{order.reference || order.orderNumber || order.id || order._id}</strong></div><div className="data-row"><span>Placed</span><strong>{new Date(order.createdAt || order.date).toLocaleDateString('en-IN')}</strong></div><div className="data-row"><span>Payment</span><strong>{order.paymentStatus || '—'}</strong></div><h2>Tracking</h2><OrderTimeline status={order.status}/><h2>Items</h2>{(order.items||[]).map((item,index)=><div className="order-item-row" key={item.id || item.productId || index}><span>{item.name || item.product?.name} · {item.size} × {item.quantity || item.qty}</span><strong>{money(item.lineTotal || (item.price * (item.quantity || item.qty || 1)))}</strong></div>)}<div className="data-row"><span>Total</span><strong>{money(order.total)}</strong></div><h2>Delivery address</h2><p>{order.address?.fullName || order.address?.name}<br/>{order.address?.line1 || order.address?.line}<br/>{order.address?.city}, {order.address?.state} {order.address?.pinCode || order.address?.pin}</p>{order.status==='Placed'&&<button className="button secondary-button" disabled={busy} onClick={cancel}>{busy?'Submitting…':'Request cancellation'}</button>}<Link className="underlink" to="/account/orders">Back to orders</Link></section></div>}</main>
}

export function OrderConfirmation() {
  const { id }=useParams(), [order,setOrder]=useState(null), [error,setError]=useState(''),[loading,setLoading]=useState(API_CONFIGURED)
  useEffect(()=>{if(API_CONFIGURED)orderService.detail(id).then(r=>setOrder(fullOrder(unwrap(r)))).catch(e=>setError(e.message)).finally(()=>setLoading(false))},[id])
  const verified=order&&['success','paid'].includes(String(order.paymentStatus).toLowerCase())
  return <main className="container page"><section className="confirmation"><span className={`confirmation-check ${verified?'':'failure'}`}>{verified?<Check size={22}/>:<Package size={22}/>}</span><span className="eyebrow">{verified?'Order received':'Order confirmation'}</span><h1>{verified?'Thank you.':'Not verified yet.'}</h1><p>{loading?'Checking the order with the store service…':verified?'Your demonstration order was confirmed by the connected store service.':error?`The order could not be verified: ${error}`:'No confirmed order was returned by the store service.'}</p>{id&&<p className="order-reference">Reference <strong>{order?.reference || order?.orderNumber || id}</strong></p>}{verified&&<p className="payment-notice">Demonstration payment only. No real money was charged.</p>}<div className="button-row">{verified&&<Link className="button" to={`/account/orders/${id}`}>Track your order <ArrowRight size={15}/></Link>}<Link className="underlink" to="/shop">Continue shopping</Link></div></section></main>
}

export function PaymentResult() {
  const [params] = useSearchParams(), id=params.get('order'),[result,setResult]=useState('checking'),[error,setError]=useState('')
  useEffect(()=>{if(!API_CONFIGURED||!id){setResult('unverified');return}orderService.detail(id).then(r=>{const order=fullOrder(unwrap(r));setResult(['success','paid'].includes(String(order.paymentStatus).toLowerCase())?'success':'failure')}).catch(e=>{setError(e.message);setResult('unverified')})},[id])
  const ok=result==='success',failed=result==='failure'
  return <main className="container page"><section className="confirmation"><span className={`confirmation-check ${ok?'':'failure'}`}>{ok?<Check size={22}/>:failed?<X size={22}/>:<Package size={22}/>}</span><span className="eyebrow">Demonstration payment</span><h1>{result==='checking'?'Checking payment…':ok?'Payment recorded':failed?'Payment not completed':'Payment status unavailable'}</h1><p>{ok?'The connected service confirmed the simulated payment.':failed?'The connected service did not confirm the simulated payment.':error||'Payment status must be verified by the connected order service.'}</p>{(ok||failed)&&<p className="payment-notice">Demonstration payment only. No real money was charged.</p>}<div className="button-row">{ok&&<Link className="button" to="/account/orders">View your orders</Link>}{failed&&<Link className="button" to="/checkout">Return to checkout</Link>}<Link className="underlink" to="/shop">Continue shopping</Link></div></section></main>
}

const fields=[['fullName','Full name','text'],['phone','Mobile number','tel'],['line1','Address line 1','text'],['line2','Address line 2','text'],['city','City','text'],['state','State','text'],['pinCode','PIN code','text']]
export function Addresses() {
  const {addresses,setAddresses}=useStore(),[editing,setEditing]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState('')
  const blank={fullName:'',phone:'',line1:'',line2:'',city:'',state:'',pinCode:'',country:'India'}
  async function save(e){e.preventDefault();setError('');setBusy(true);const data=Object.fromEntries(new FormData(e.currentTarget));data.country='India';try{if(!API_CONFIGURED)throw new Error('Connect your address API before saving delivery details.');const result=unwrap(editing?.id?await addressService.update(editing.id,data):await addressService.create(data));const addr=result.address||result;setAddresses(editing?.id?addresses.map(x=>(x.id||x._id)===(editing.id)?addr:x):[...addresses,addr]);setEditing(null);toast.success('Address saved')}catch(e){setError(e.message)}finally{setBusy(false)}}
  async function remove(id){if(!window.confirm('Remove this saved address?'))return;try{if(!API_CONFIGURED)throw new Error('Connect your address API before removing saved addresses.');await addressService.remove(id);setAddresses(addresses.filter(x=>(x.id||x._id)!==id));toast.success('Address removed')}catch(e){toast.error(e.message)}}
  return <main className="container page"><PageTitle eyebrow="Your account" title="Saved addresses" copy="Manage delivery details for checkout."/><div className="account-grid"><AccountNav/><section className="account-content"><div className="section-heading"><h2>Delivery addresses</h2><button className="button small-button" onClick={()=>setEditing(blank)}>Add address <Plus size={15}/></button></div>{addresses.length?addresses.map(a=><article className="saved-address" key={a.id||a._id}><div><strong>{a.fullName}</strong><p>{a.line1}{a.line2&&`, ${a.line2}`}<br/>{a.city}, {a.state} {a.pinCode}<br/>{a.phone}</p></div><div className="address-actions"><button className="text-button" onClick={()=>setEditing({...a,id:a.id||a._id})}>Edit</button><button className="text-button" onClick={()=>remove(a.id||a._id)}>Remove</button></div></article>):<p className="muted">No saved addresses returned by the service.</p>}{editing&&<div className="modal-backdrop" role="presentation" onMouseDown={e=>e.target===e.currentTarget&&setEditing(null)}><section className="modal-panel" role="dialog" aria-modal="true" aria-labelledby="address-heading"><div className="modal-heading"><h2 id="address-heading">{editing.id?'Edit address':'Add address'}</h2><button className="icon-button" onClick={()=>setEditing(null)} aria-label="Close"><X size={18}/></button></div><form className="form-stack" onSubmit={save}>{fields.map(([key,label,type])=><label key={key}>{label}<input name={key} type={type} required={key!=='line2'} defaultValue={editing[key]||''} pattern={key==='pinCode'?'[0-9]{6}':key==='phone'?'[0-9]{10}':undefined} autoComplete={key==='fullName'?'name':key==='phone'?'tel':key==='line1'?'address-line1':key==='line2'?'address-line2':key==='city'?'address-level2':key==='state'?'address-level1':key==='pinCode'?'postal-code':undefined}/></label>)}{error&&<p className="form-error" role="alert">{error}</p>}<button className="button" disabled={busy}>{busy?'Saving…':'Save address'}</button><p className="preview-note">Saving requires your address API; no local success is shown when it is unavailable.</p></form></section></div>}</section></div></main>
}

export function ProfileSettings() {
  const {user,setUser}=useStore(),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('')
  async function saveProfile(e){e.preventDefault();setError('');setNotice('');setBusy(true);const f=new FormData(e.currentTarget);try{if(!API_CONFIGURED)throw new Error('Connect the profile API to save account changes.');const r=unwrap(await authService.updateProfile({name:f.get('name'),email:f.get('email')}));setUser({...user,...(r.user||r)});setNotice('Profile details saved.')}catch(e){setError(e.message)}finally{setBusy(false)}}
  async function changePassword(e){e.preventDefault();setError('');setNotice('');setBusy(true);const form=e.currentTarget;const f=new FormData(form);if(f.get('newPassword')!==f.get('confirmPassword')){setError('New passwords do not match.');setBusy(false);return}try{if(!API_CONFIGURED)throw new Error('Connect the password API to change your password.');await authService.changePassword({currentPassword:f.get('currentPassword'),newPassword:f.get('newPassword')});form.reset();setNotice('Password updated.')}catch(e){setError(e.message)}finally{setBusy(false)}}
  return <main className="container page"><PageTitle eyebrow="Your account" title="Profile settings" copy="Update your account details securely."/><div className="account-grid"><AccountNav/><section className="account-content"><h2>Personal details</h2><form className="form-stack settings-form" onSubmit={saveProfile}><label>Full name<input name="name" defaultValue={user?.name||''} required autoComplete="name"/></label><label>Email address<input name="email" type="email" defaultValue={user?.email||''} required autoComplete="email"/></label>{error&&<p className="form-error" role="alert">{error}</p>}{notice&&<p className="success-message" role="status">{notice}</p>}<button className="button" disabled={busy}>{busy?'Saving…':'Save profile'}</button></form><h2 className="password-heading">Change password</h2><form className="form-stack settings-form" onSubmit={changePassword}><label>Current password<input name="currentPassword" type="password" required autoComplete="current-password"/></label><label>New password<input name="newPassword" type="password" minLength="8" required autoComplete="new-password"/></label><label>Confirm new password<input name="confirmPassword" type="password" minLength="8" required autoComplete="new-password"/></label><button className="button secondary-button" disabled={busy}>{busy?'Updating…':'Update password'}</button></form></section></div></main>
}
