import mongoose from 'mongoose'

const { Schema } = mongoose
const ref = model => ({ type: Schema.Types.ObjectId, ref: model, required: true })
const text = (max = 160) => ({ type: String, trim: true, required: true, maxlength: max })
const integer = (min = 0) => ({ type: Number, required: true, min, validate: Number.isSafeInteger })
const define = (name, fields) => mongoose.model(name, new Schema(fields, { timestamps: true }))
const embedded = fields => new Schema(fields, { _id: false })

export const statuses = ['Placed', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled']
export const User = define('User', {
  name: text(), email: { ...text(254), lowercase: true, unique: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ['customer','admin'], default: 'customer' },
  sessionVersion: { type: Number, default: 0 },
})
export const Category = define('Category', { name: { ...text(), unique:true }, slug: { ...text(), unique:true } })
const variant = embedded({ size: text(35), colour: text(60), stock: integer() })
export const Product = define('Product', {
  name: text(), description: text(3000), category: ref('Category'), price: integer(1),
  images: { type:[String], validate: values => values.length >= 1 && values.length <= 8 },
  sizes: [String], colours: [String], stock: integer(), variants: [variant], condition: text(),
  status: { type: String, enum: ['Active','Draft','Archived'], default:'Active' },
})
const addressFields = {
  fullName: text(), phone: { ...text(10), match: /^\d{10}$/ }, line1: text(240),
  line2: { type: String, maxlength: 240 }, city: text(), state: text(),
  pinCode: { ...text(6), match: /^\d{6}$/ }, country: { ...text(), default:'India' },
}
export const Address = define('Address', { ...addressFields, user: ref('User') })
const line = { productId: ref('Product'), size: text(35), colour: text(60), quantity: integer(1) }
export const Cart = define('Cart', { user:{...ref('User'),unique:true}, items:[embedded(line)] })
export const Wishlist = define('Wishlist', { user:{...ref('User'),unique:true}, items:[ref('Product')] })
export const Order = define('Order', {
  user:ref('User'), quoteId:{ ...text(80), unique:true }, reference:{ ...text(60), unique:true },
  items:[embedded({...line,name:text(),price:integer(1),lineTotal:integer(1)})],
  address:embedded(addressFields), subtotal:integer(), shipping:integer(), total:integer(),
  paymentStatus:{type:String,enum:['paid','failed'],required:true},
  status:{type:String,enum:statuses,required:true},
})
