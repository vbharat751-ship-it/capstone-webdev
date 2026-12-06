import { Address, Cart, Product, Wishlist } from '../models.js'
import { address, array, check, id, int, str } from '../shared.js'

export function parseLines(value) {
  const items=array(value).map(item=>({
    productId:id(item?.productId),size:str(item.size,'size',35),colour:str(item.colour,'colour',60),
    quantity:int(item.quantity,'quantity',1,99),
  }))
  const keys = items.map(item=>JSON.stringify([item.productId,item.size,item.colour]))
  check(new Set(keys).size===keys.length,'Duplicate cart lines.')
  return items
}
export function stockFor(product,item) {
  if (!product || product.status!=='Active' || !product.sizes.includes(item.size) || !product.colours.includes(item.colour)) return 0
  return product.variants.length
    ? product.variants.find(v=>v.size===item.size&&v.colour===item.colour)?.stock || 0
    : product.stock
}
export const readCart = async(req,res)=>{
  const cart=await Cart.findOne({user:req.user.id}).populate('items.productId').lean()
  const items=(cart?.items||[]).filter(item=>item.productId).map(({productId:product,...item})=>({
    ...item,productId:String(product._id),product,stock:stockFor(product,item),
  }))
  res.json({items})
}
export const saveCart = async(req,res)=>{
  const items=parseLines(req.body?.items)
  const products=await Product.find({_id:{$in:items.map(item=>item.productId)}})
  const byId=new Map(products.map(product=>[product.id,product]))
  const totals=new Map()
  for(const item of items){
    const product=byId.get(item.productId),stock=stockFor(product,item)
    check(stock>=item.quantity,'A cart item is unavailable at this quantity.',409)
    if(!product.variants.length){
      const quantity=(totals.get(product.id)||0)+item.quantity
      check(quantity<=product.stock,'The combined quantity exceeds available stock.',409)
      totals.set(product.id,quantity)
    }
  }
  await Cart.findOneAndUpdate({user:req.user.id},{$set:{items}},{upsert:true,runValidators:true})
  res.json({items})
}
export const readWishlist = async(req,res)=>{
  const list=await Wishlist.findOne({user:req.user.id}).populate({path:'items',match:{status:'Active'},select:'_id'}).lean()
  res.json({items:(list?.items||[]).map(item=>String(item._id))})
}
export const saveWishlist = async(req,res)=>{
  const items=[...new Set(array(req.body?.items).map(id))]
  check(await Product.countDocuments({_id:{$in:items},status:'Active'})===items.length,'A wishlist item is unavailable.',409)
  await Wishlist.findOneAndUpdate({user:req.user.id},{$set:{items}},{upsert:true,runValidators:true})
  res.json({items})
}
export const listAddresses = async(req,res)=>res.json({items:await Address.find({user:req.user.id}).sort('createdAt')})
export const createAddress = async(req,res)=>res.status(201).json({address:await Address.create({...address(req.body),user:req.user.id})})
export const updateAddress = async(req,res)=>{
  const result=await Address.findOneAndUpdate({_id:id(req.params.id),user:req.user.id},{$set:address(req.body)},{new:true,runValidators:true})
  check(result,'Address not found.',404)
  res.json({address:result})
}
export const deleteAddress = async(req,res)=>{
  check(await Address.findOneAndDelete({_id:id(req.params.id),user:req.user.id}),'Address not found.',404)
  res.sendStatus(204)
}
