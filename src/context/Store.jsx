import { createContext, useContext, useMemo, useState } from 'react'
const Ctx=createContext(null)
export function StoreProvider({children}) { const [cart,setCart]=useState([]),[wish,setWish]=useState([]),[user,setUser]=useState(null)
 const add=(product,size='M')=>setCart(old=>{const hit=old.find(x=>x.id===product.id&&x.size===size);return hit?old.map(x=>x===hit?{...x,qty:x.qty+1}:x):[...old,{...product,size,qty:1}]})
 const count=cart.reduce((n,x)=>n+x.qty,0), subtotal=cart.reduce((n,x)=>n+x.price*x.qty,0)
 const value=useMemo(()=>({cart,setCart,wish,setWish,user,setUser,add,count,subtotal}),[cart,wish,user,count,subtotal]);return <Ctx.Provider value={value}>{children}</Ctx.Provider> }
export const useStore=()=>useContext(Ctx)
