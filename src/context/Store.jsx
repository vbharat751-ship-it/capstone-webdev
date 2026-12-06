import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { API_CONFIGURED, addressService, authService, cartService, setAccessToken, setUnauthorizedHandler, wishlistService } from '../services/api'

const Ctx = createContext(null)
const responseData = response => response?.data?.data ?? response?.data ?? {}

const sameVariant = (a,b) => a.id === b.id && a.size === b.size && a.color === b.color
const cartBody = items => JSON.stringify({items: items.map(({id,size,color,qty}) => ({productId:id,size,colour:color,quantity:qty}))})

export function StoreProvider({ children }) {
  const [cart, setCart] = useState([])
  const [wish, setWish] = useState([])
  const [user, setUserState] = useState(null)
  const [addresses, setAddresses] = useState([])
  const [cartReady, setCartReady] = useState(false)
  const [wishReady, setWishReady] = useState(false)
  const [authReady, setAuthReady] = useState(!API_CONFIGURED)
  const accountKey = user?.role === 'customer' ? user.id || user._id || user.email : null
  const cartSnapshot = useRef(null), wishSnapshot = useRef(null)
  const cartQueue = useRef(Promise.resolve()), wishQueue = useRef(Promise.resolve())
  const session = useRef(null)
  const cartRef = useRef(cart)
  useEffect(() => { cartRef.current = cart }, [cart])

  const setUser = useCallback(next => {
    setUserState(next)
    if (!next) {
      setAccessToken(null)
      session.current = null
      setCart([])
      setAddresses([])
      setWish([])
      setWishReady(false)
      setCartReady(false)
    }
  }, [])

  useEffect(() => {
    if (!API_CONFIGURED) return
    let active = true
    authService.profile().then(response => {
      if (!active) return
      const data = responseData(response)
      if (data.accessToken) setAccessToken(data.accessToken)
      const account = data.user || data
      if (['customer', 'admin'].includes(account.role)) setUserState(account)
    }).catch(() => {}).finally(() => active && setAuthReady(true))
    return () => { active = false }
  }, [])

  useEffect(() => {
    setUnauthorizedHandler(() => setUser(null))
    return () => setUnauthorizedHandler(null)
  }, [setUser])

  useEffect(() => {
    let active = true
    setCartReady(false)
    setWishReady(false)
    session.current = accountKey ? Symbol(accountKey) : null
    if (!accountKey || !API_CONFIGURED) return
    cartService.get().then(response => {
      if (!active) return
      const merged = (responseData(response).items || []).map(item => {
        const product = item.product || item
        return {...product, id: String(item.productId || product.id || product._id), size: item.size,
          color: item.colour || item.color || product.color || '', qty: Number(item.quantity ?? item.qty),
          price: Number(item.price ?? product.price), stock: Number(item.stock ?? product.stock),
          image: product.image || product.images?.[0]}
      })
      for (const guest of cartRef.current) {
        const index = merged.findIndex(item => sameVariant(item, guest))
        if (index < 0) merged.push(guest)
        else merged[index] = {...merged[index], qty: Math.min(merged[index].stock, merged[index].qty + guest.qty)}
      }
      cartSnapshot.current = cartBody(merged)
      setCart(merged)
      setCartReady(true)
      if (cartRef.current.length) {
        const key = session.current, payload = cartSnapshot.current
        cartQueue.current = cartQueue.current.then(() => session.current === key && cartService.save(JSON.parse(payload))).catch(error => toast.error(error.message))
      }
    }).catch(error => { if (active) toast.error(`Cart could not be loaded: ${error.message}`) })
    wishlistService.get().then(response => {
      if (!active) return
      const ids = (responseData(response).items || []).map(item => typeof item === 'string' ? item : item.productId || item.product?.id || item.product?._id || item.id || item._id).filter(Boolean).map(String)
      wishSnapshot.current = JSON.stringify(ids)
      setWish(ids)
      setWishReady(true)
    }).catch(error => { if (active) toast.error(`Wishlist could not be loaded: ${error.message}`) })
    addressService.list().then(response => active && setAddresses(responseData(response).items || [])).catch(error => { if (active) toast.error(`Addresses could not be loaded: ${error.message}`) })
    return () => { active = false; session.current = null }
  }, [accountKey])

  useEffect(() => {
    if (!accountKey || !API_CONFIGURED || !cartReady || !session.current) return
    const snapshot = cartBody(cart), key = session.current
    if (snapshot === cartSnapshot.current) return
    cartSnapshot.current = snapshot
    cartQueue.current = cartQueue.current.then(() => session.current === key && cartService.save(JSON.parse(snapshot))).catch(error => toast.error(`Cart could not be saved: ${error.message}`))
  }, [cart, cartReady, accountKey])

  useEffect(() => {
    if (!accountKey || !API_CONFIGURED || !wishReady || !session.current) return
    const snapshot = JSON.stringify(wish), key = session.current
    if (snapshot === wishSnapshot.current) return
    wishSnapshot.current = snapshot
    wishQueue.current = wishQueue.current.then(() => session.current === key && wishlistService.save({items: JSON.parse(snapshot)})).catch(error => toast.error(`Wishlist could not be saved: ${error.message}`))
  }, [wish, wishReady, accountKey])

  const add = useCallback((product, size = product.sizes?.[0], quantity = 1) => {
    if (!size || product.stock < 1) return
    const variant = {...product, size}
    setCart(old => {
      if (!old.some(item => sameVariant(item, variant))) return [...old, {...variant, qty: Math.min(quantity, product.stock)}]
      return old.map(item => sameVariant(item, variant) ? {...variant, qty: Math.min(product.stock, item.qty + quantity)} : item)
    })
  }, [])
  const toggleWish = useCallback(id => setWish(old => old.includes(id) ? old.filter(item => item !== id) : [...old, id]), [])
  const count = cart.reduce((total, item) => total + item.qty, 0)
  const subtotal = cart.reduce((total, item) => total + item.price * item.qty, 0)
  const value = useMemo(() => ({ cart, setCart, wish, setWish, toggleWish, user, setUser, addresses, setAddresses, add, count, subtotal, authReady }), [cart, wish, toggleWish, user, setUser, addresses, add, count, subtotal, authReady])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export const useStore = () => useContext(Ctx)
