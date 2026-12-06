import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { Toaster } from 'sonner'
import { StoreProvider, useStore } from './context/Store'
import { Header, Footer } from './components/Layout'
import { Home, Shop, Product, Cart, Collections, About, Auth, Checkout, NotFound } from './pages/Pages'
import AdminApp from './pages/AdminApp'
import { AccountOverview, Addresses, MyOrders, OrderDetail, OrderConfirmation, PaymentResult, ProfileSettings, WishlistPage } from './pages/Customer'
import './styles.css'

function Protected({ role, children }) {
  const { user, authReady } = useStore(), location = useLocation()
  if (!authReady) return <main className="container page"><p className="muted">Checking your account…</p></main>
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (role && user.role !== role) return <Navigate to={user.role==='admin'?'/admin':'/account'} replace />
  return children
}
function Frame() {
  const location = useLocation(), isAdmin = location.pathname.startsWith('/admin')
  return <>{!isAdmin&&<Header/>}<Routes>
    <Route path="/" element={<Home/>}/><Route path="/shop" element={<Shop/>}/><Route path="/new-arrivals" element={<Navigate to="/shop?sort=new" replace/>}/><Route path="/collections" element={<Collections/>}/><Route path="/about" element={<About/>}/><Route path="/product/:id" element={<Product/>}/><Route path="/cart" element={<Cart/>}/><Route path="/wishlist" element={<WishlistPage/>}/>
    <Route path="/checkout" element={<Protected role="customer"><Checkout/></Protected>}/><Route path="/payment/result" element={<Protected role="customer"><PaymentResult/></Protected>}/><Route path="/order-confirmation/:id" element={<Protected role="customer"><OrderConfirmation/></Protected>}/>
    <Route path="/login" element={<Auth/>}/><Route path="/register" element={<Auth register/>}/>
    <Route path="/account" element={<Protected role="customer"><AccountOverview/></Protected>}/><Route path="/account/orders" element={<Protected role="customer"><MyOrders/></Protected>}/><Route path="/account/orders/:id" element={<Protected role="customer"><OrderDetail/></Protected>}/><Route path="/account/addresses" element={<Protected role="customer"><Addresses/></Protected>}/><Route path="/account/settings" element={<Protected role="customer"><ProfileSettings/></Protected>}/>
    <Route path="/admin/*" element={<Protected role="admin"><AdminApp/></Protected>}/><Route path="*" element={<NotFound/>}/>
  </Routes>{!isAdmin&&<Footer/>}<Toaster position="bottom-right" richColors closeButton/></>
}
export default function App(){return <StoreProvider><BrowserRouter><Frame/></BrowserRouter></StoreProvider>}
