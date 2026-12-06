import { createHash, randomUUID } from 'node:crypto'
import jwt from 'jsonwebtoken'
import mongoose from 'mongoose'
import { Cart, Order, Product, statuses } from '../models.js'
import { address, check, id, int, str } from '../shared.js'
import { parseLines, stockFor } from './customer.js'

const transitions = { Placed:['Confirmed','Cancelled'], Confirmed:['Shipped','Cancelled'], Shipped:['Delivered'], Delivered:[], Cancelled:[] }

function checkoutRequest(body) {
  const items=parseLines(body?.items)
  check(items.length>0,'Your shopping bag is empty.')
  return {items,delivery:address(body.address)}
}
const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex')

async function priceCart(items, session) {
  const products=await Product.find({_id:{$in:items.map(item=>item.productId)}}).session(session || null)
  const indexed=new Map(products.map(product=>[product.id,product]))
  const remaining=new Map()
  const lines=items.map(item=>{
    const product=indexed.get(item.productId)
    const stock=stockFor(product,item)
    check(stock>=item.quantity,'An item is no longer available in the requested quantity.',409)
    const key=product.variants.length?JSON.stringify([product.id,item.size,item.colour]):product.id
    const balance=(remaining.get(key) ?? stock)-item.quantity
    check(balance>=0,'The combined quantity exceeds available stock.',409)
    remaining.set(key,balance)
    return {...item,name:product.name,price:product.price,lineTotal:product.price*item.quantity}
  })
  return {lines,indexed,subtotal:lines.reduce((sum,line)=>sum+line.lineTotal,0)}
}

async function adjustStock(product,line,delta,session) {
  const change=delta*line.quantity
  const filter={_id:product._id}
  const inc={stock:change}
  if(change<0) filter.stock={$gte:line.quantity}
  if(product.variants.length){
    filter.variants={$elemMatch:{size:line.size,colour:line.colour,...(change<0?{stock:{$gte:line.quantity}}:{})}}
    inc['variants.$.stock']=change
  }
  const result=await Product.updateOne(filter,{$inc:inc},{session})
  check(result.modifiedCount===1,'Stock changed. Review your bag and try again.',409)
}

export const quote = async(req,res)=>{
  const {items,delivery}=checkoutRequest(req.body)
  const {lines,subtotal}=await priceCart(items)
  const shipping=0,total=subtotal+shipping
  const token=jwt.sign({hash:digest({items,delivery,lines}),total},process.env.JWT_SECRET,
    {subject:req.user.id,jwtid:randomUUID(),audience:'redrip-quote',algorithm:'HS256',expiresIn:'15m'})
  res.json({quote:{id:token,subtotal,shipping,total}})
}
export const createOrder = async(req,res)=>{
  const code=str(req.body?.quoteId,'checkout quote',4096)
  check(req.body?.paymentMethod==='DEMO','Only demonstration payment is supported.')
  const simulation=req.body.simulation ?? 'success'
  check(['failure','success'].includes(simulation),'Select a valid payment simulation.')
  const {items,delivery}=checkoutRequest(req.body)
  let quote
  try { quote=jwt.verify(code,process.env.JWT_SECRET,{subject:req.user.id,audience:'redrip-quote',algorithms:['HS256']}) }
  catch { check(false,'Your quote expired. Review delivery and request a new total.',409) }
  const order=await mongoose.connection.transaction(async session=>{
    const previous=await Order.findOne({quoteId:quote.jti,user:req.user.id}).session(session)
    if(previous)return previous
    const {lines,indexed,subtotal}=await priceCart(items,session)
    check(digest({items,delivery,lines})===quote.hash && quote.total===subtotal,'Price or checkout details changed. Request a new total.',409)
    if(simulation==='failure')return null
    for(const line of lines)await adjustStock(indexed.get(line.productId),line,-1,session)
    const [created]=await Order.create([{
      user:req.user.id,quoteId:quote.jti,reference:`RD-${randomUUID()}`,items:lines,address:delivery,
      subtotal,shipping:0,total:subtotal,paymentStatus:'paid',status:'Placed',
    }],{session})
    await Cart.updateOne({user:req.user.id},{$set:{items:[]}},{session})
    return created
  })
  if(!order)return res.json({paymentStatus:'failed'})
  res.status(201).json({order})
}
export const listOrders = async(req,res)=>res.json({items:await Order.find({user:req.user.id}).sort({createdAt:-1})})
export const orderDetail = async(req,res)=>{
  const order=await Order.findOne({_id:id(req.params.id),user:req.user.id})
  check(order,'Order not found.',404)
  res.json({order})
}

async function changeStatus(filter,next,customerOnly=false){
  return mongoose.connection.transaction(async session=>{
    const order=await Order.findOne(filter).session(session)
    check(order,'Order not found.',404)
    if(order.status===next&&!customerOnly)return order
    check((!customerOnly||order.status==='Placed')&&transitions[order.status].includes(next),'This status change is unavailable.',409)
    if(next==='Cancelled'){
      for(const line of order.items){
        const product=await Product.findById(line.productId).session(session)
        if(!product)continue
        if(product.variants.length&&!product.variants.some(v=>v.size===line.size&&v.colour===line.colour))continue
        await adjustStock(product,line,1,session)
      }
    }
    order.status=next
    await order.save({session})
    return order
  })
}
export const cancelOrder = async (req,res)=>{
  res.json({order:await changeStatus({_id:id(req.params.id),user:req.user.id},'Cancelled',true)})
}

function orderView(order){
  const {user,...fields}=order
  return {...fields,customer:user&&{id:user._id,name:user.name,email:user.email}}
}
const adminList = filter => Order.find(filter).populate('user','name email').sort({createdAt:-1}).lean()
export const adminListOrders = async (req,res)=>{
  const filter={}
  if(req.query.status){
    check(statuses.includes(req.query.status),'Invalid status.')
    filter.status=req.query.status
  }
  let items=await adminList(filter)
  if(req.query.search){
    const search=str(req.query.search,'search').toLowerCase()
    items=items.filter(o=>[o.reference,o.user?.name,o.user?.email].join(' ').toLowerCase().includes(search))
  }
  res.json({items:items.map(orderView)})
}
export const adminOrderDetail = async(req,res)=>{
  const order=await Order.findById(id(req.params.id)).populate('user','name email').lean()
  check(order,'Order not found.',404)
  res.json({order:orderView(order)})
}
export const adminUpdateOrder = async(req,res)=>{
  const status=req.body?.status
  check(statuses.includes(status),'Invalid status.')
  res.json({order:await changeStatus({_id:id(req.params.id)},status)})
}
export const overview = async(req,res)=>{
  const [orderStats,totalProducts,lowStockProducts,recentOrders]=await Promise.all([
    Order.aggregate([{$group:{_id:'$status',count:{$sum:1},sales:{$sum:{$cond:[{$and:[{$eq:['$paymentStatus','paid']},{$ne:['$status','Cancelled']}]},'$total',0]}}}}]),
    Product.countDocuments(),Product.countDocuments({stock:{$lte:5}}),adminList({}).limit(5),
  ])
  res.json({metrics:{totalProducts,lowStockProducts,totalOrders:orderStats.reduce((n,row)=>n+row.count,0),totalSales:orderStats.reduce((n,row)=>n+row.sales,0)},
    recentOrders:recentOrders.map(orderView),ordersByStatus:statuses.map(status=>({status,count:orderStats.find(row=>row._id===status)?.count||0}))})
}
