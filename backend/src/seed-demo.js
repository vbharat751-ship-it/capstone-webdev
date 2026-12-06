import mongoose from 'mongoose'
import bcrypt from 'bcrypt'
import { connect } from './config.js'
import { Category, Product, User } from './models.js'
import { emailOf,passwordOf } from './controllers/auth.js'
import { products } from '../../src/data/products.js'

try {
  if(process.env.NODE_ENV==='production'){
    const uri=process.env.MONGODB_URI
    let target
    try { target=new URL(uri) } catch { throw new Error('Set a valid Atlas connection URI.') }
    if(!process.argv.includes('--allow-production-demo') ||
      target.protocol!=='mongodb+srv:' ||
      !target.hostname.endsWith('.mongodb.net') ||
      !target.pathname.slice(1)){
      throw new Error('Production demo seeding requires explicit opt-in and a named Atlas database.')
    }
  }
  const accounts=[
    ['Demo Administrator','admin',process.env.ADMIN_EMAIL,process.env.ADMIN_PASSWORD],
    ['Demo Customer','customer',process.env.DEMO_CUSTOMER_EMAIL,process.env.DEMO_CUSTOMER_PASSWORD],
  ]
  await connect()
  await Promise.all([User.init(),Category.init(),Product.init()])
  for(const [name,role,email,password] of accounts){
    if(!email&&!password)continue
    const normalized=emailOf(email)
    if(!await User.exists({email:normalized})){
      await User.create({name,role,email:normalized,passwordHash:await bcrypt.hash(passwordOf(password),12)})
    }
  }
  for(const item of products){
    const slug=item.category.toLowerCase().replace(/[^a-z0-9]+/g,'-')
    const category=await Category.findOneAndUpdate({slug},{$setOnInsert:{slug,name:item.category}},
      {new:true,upsert:true,runValidators:true})
    await Product.updateOne({name:item.name,category:category.id},{$setOnInsert:{
      description:'A curated pre-owned piece selected for the RE:DRIP collection.',
      category:category.id,price:item.price,images:[item.image],sizes:item.sizes,colours:[item.color],
      stock:item.stock,condition:item.condition,status:'Active',
    }},{upsert:true,runValidators:true})
  }
  console.log('Demo catalogue seeded. Account creation uses environment values.')
} finally {
  await mongoose.disconnect()
}
