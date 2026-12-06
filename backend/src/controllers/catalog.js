import { Category, Product } from '../models.js'
import { array, check, escapeRegex, id, int, str } from '../shared.js'

const productStates = ['Active','Draft','Archived']
const condition = (value, label) => str(value,label,60)
const options = (value, label) => {
  check(array(value,30).length > 0,`At least one ${label} is required.`)
  return [...new Set(value.map(item=>condition(item,label)))]
}
const matchingCategory = value => Category.findOne({$or:[{name:value},{slug:value},...(/^[a-f0-9]{24}$/i.test(value)?[{_id:value}]:[])]})

async function productFields(body, previous) {
  body = {...previous?.toObject(),...body}
  const category = await matchingCategory(str(String(body.category || ''),'category'))
  check(category,'Choose an existing category.')
  const sizes = options(body.sizes,'size'), colours = options(body.colours,'colour')
  const images = array(body.images,8).map(item=>{
    const url = str(item,'image URL',2048)
    check(/^https?:\/\//i.test(url),'Use an HTTP or HTTPS image URL.')
    return url
  })
  check(images.length,'At least one image is required.')
  const variants = array(body.variants || [],100).map(v=>{
    check(v && sizes.includes(v.size) && colours.includes(v.colour),'Invalid variant size or colour.')
    return {size:v.size,colour:v.colour,stock:int(v.stock,'variant stock')}
  })
  check(new Set(variants.map(v=>JSON.stringify([v.size,v.colour]))).size===variants.length,'Duplicate variants.')
  const stock = variants.length ? variants.reduce((sum,v)=>sum+v.stock,0) : int(body.stock,'stock')
  check(productStates.includes(body.status || 'Active'),'Invalid product status.')
  return { name:str(body.name,'product name'), description:str(body.description,'description',3000),
    category:category.id, price:int(body.price,'price',1), images,sizes,colours,stock,variants,
    condition:str(body.condition,'condition'),status:body.status || 'Active' }
}

async function browse(req,res,isAdmin) {
  const q=req.query, filter=isAdmin ? {} : {status:'Active'}
  if (q.search) {
    const search = new RegExp(escapeRegex(str(q.search,'search')), 'i')
    filter.$or=[{name:search},{description:search}]
  }
  if (q.category) {
    const category=await matchingCategory(str(q.category,'category'))
    if (!category) return res.json({items:[]})
    filter.category=category.id
  }
  if(q.size) filter.sizes=condition(q.size,'size')
  if(q.colour) filter.colours=condition(q.colour,'colour')
  if(q.maxPrice) filter.price={$lte:int(Number(str(q.maxPrice,'maximum price')),'maximum price',1)}
  if(q.available==='true') filter.stock={$gt:0}
  if(isAdmin && q.lowStock==='true') filter.stock={$lte:5}
  if(isAdmin && q.outOfStock==='true') filter.stock=0
  const sort=q.sort==='price-asc'?{price:1,_id:1}:q.sort==='price-desc'?{price:-1,_id:1}:{createdAt:-1,_id:-1}
  const query=Product.find(filter).populate('category','name slug').sort(sort)
  if(q.limit) query.limit(int(Number(str(q.limit,'limit')),'limit',1,200))
  res.json({items:await query.lean()})
}
export const listProducts = (req,res)=>browse(req,res,false)
export const productDetail = async (req,res)=>{
  const product=await Product.findOne({_id:id(req.params.id),status:'Active'}).populate('category','name slug')
  check(product,'Product not found.',404)
  res.json({product})
}

export const adminProducts = (req,res)=>browse(req,res,true)
export const createProduct = async (req,res)=>res.status(201).json({product:await Product.create(await productFields(req.body))})
export const updateProduct = async (req,res)=>{
  const product=await Product.findById(id(req.params.id))
  check(product,'Product not found.',404)
  const updated=await Product.findOneAndUpdate({_id:product.id,updatedAt:product.updatedAt},
    await productFields(req.body,product),{new:true,runValidators:true})
  check(updated,'Product changed. Reload and retry.',409)
  res.json({product:updated})
}
export const deleteProduct = async (req,res)=>{
  check(await Product.findByIdAndDelete(id(req.params.id)),'Product not found.',404)
  res.sendStatus(204)
}
export const updateInventory = async (req,res)=>{
  const product=await Product.findById(id(req.params.id))
  check(product,'Product not found.',404)
  let update
  if (product.variants.length) {
    const variant=product.variants.find(item=>item.size===req.body?.size&&item.colour===req.body?.colour)
    check(variant,'Provide the size and colour for variant stock.')
    const variants=product.variants.map(item=>({size:item.size,colour:item.colour,stock:item===variant?int(req.body.stock,'stock'):item.stock}))
    update={variants,stock:variants.reduce((sum,item)=>sum+item.stock,0)}
  } else update={stock:int(req.body?.stock,'stock')}
  const updated=await Product.findOneAndUpdate({_id:product.id,updatedAt:product.updatedAt},update,{new:true,runValidators:true})
  check(updated,'Stock changed. Reload and retry.',409)
  res.json({product:updated})
}
function categoryFields(body) {
  const name=str(body?.name,'category'),slug=str(body?.slug,'slug')
  check(/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug),'Use a lowercase category slug.')
  return {name,slug}
}
export const listCategories = async (req,res)=>{
  const categories=await Category.find().sort('name').lean()
  const items=await Promise.all(categories.map(async category=>({...category,productCount:await Product.countDocuments({category:category._id})})))
  res.json({items})
}
export const createCategory = async (req,res)=>res.status(201).json({category:await Category.create(categoryFields(req.body))})
export const updateCategory = async (req,res)=>{
  const category=await Category.findByIdAndUpdate(id(req.params.id),categoryFields(req.body),{new:true,runValidators:true})
  check(category,'Category not found.',404)
  res.json({category})
}
export const deleteCategory = async (req,res)=>{
  const category=id(req.params.id)
  check(!await Product.exists({category}),'Move products to another category before deleting this category.',409)
  check(await Category.findByIdAndDelete(category),'Category not found.',404)
  res.sendStatus(204)
}
