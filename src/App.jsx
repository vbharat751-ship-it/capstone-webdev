import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useStore } from './context/Store'
import { Toaster } from 'sonner'
import { StoreProvider } from './context/Store'
import { Header, Footer } from './components/Layout'
import { Home, Shop, Product, Cart, Wishlist, Collections, About, Auth, Checkout, Account, Admin, NotFound } from './pages/Pages'
import './styles.css'
function Protected({role,children}){const {user}=useStore();if(!user)return <Navigate to="/login" replace/>;if(role&&user.role!==role)return <Navigate to="/account" replace/>;return children}
function Frame(){return <><Header/><Routes><Route path="/" element={<Home/>}/><Route path="/shop" element={<Shop/>}/><Route path="/new-arrivals" element={<Navigate to="/shop?sort=new" replace/>}/><Route path="/collections" element={<Collections/>}/><Route path="/about" element={<About/>}/><Route path="/product/:id" element={<Product/>}/><Route path="/cart" element={<Cart/>}/><Route path="/wishlist" element={<Wishlist/>}/><Route path="/checkout" element={<Checkout/>}/><Route path="/login" element={<Auth/>}/><Route path="/register" element={<Auth register/>}/><Route path="/account" element={<Protected><Account/></Protected>}/><Route path="/account/*" element={<Protected><Account/></Protected>}/><Route path="/admin/*" element={<Protected role="admin"><Admin/></Protected>}/><Route path="*" element={<NotFound/>}/></Routes><Footer/><Toaster position="bottom-right" richColors closeButton/></>}
export default function App(){return <StoreProvider><BrowserRouter><Frame/></BrowserRouter></StoreProvider>}
