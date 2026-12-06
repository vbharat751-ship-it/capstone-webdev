import { connect } from './config.js'
import { createApp } from './app.js'
import { User, Product, Category, Address, Cart, Wishlist, Order } from './models.js'

try {
  const secret=process.env.JWT_SECRET
  if(!secret||secret.length<32)throw new Error('Set JWT_SECRET to a random value of at least 32 characters.')
  await connect()
  await Promise.all([User,Product,Category,Address,Cart,Wishlist,Order].map(model=>model.init()))
  const port=Number(process.env.PORT||5000)
  createApp().listen(port,process.env.NODE_ENV==='production'?'0.0.0.0':'127.0.0.1',()=>console.log(`RE:DRIP API listening on port ${port}`))
} catch(error) {
  console.error('API startup failed:',error.name,error.code||'',error.name==='Error'?error.message:'Check the database configuration.')
  process.exit(1)
}
