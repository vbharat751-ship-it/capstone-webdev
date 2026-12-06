import jwt from 'jsonwebtoken'
import bcrypt from 'bcrypt'
import { User } from '../models.js'
import { check, str } from '../shared.js'

import { cookieName } from '../middleware/session.js'
const lifetime = 60 * 60 * 8
const cookieOptions = () => ({
  httpOnly: true, secure: process.env.NODE_ENV === 'production',
  sameSite: process.env.COOKIE_CROSS_SITE === 'true' ? 'none' : 'lax', path: '/',
})
export const publicUser = user => ({ id:String(user._id), name:user.name, email:user.email, role:user.role })
export function emailOf(value) {
  const email = str(value,'email',254).toLowerCase()
  check(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), 'Invalid email address.')
  return email
}
export function passwordOf(value) {
  check(typeof value === 'string' && value.length >= 8 && Buffer.byteLength(value) <= 72, 'Use at least 8 characters and at most 72 UTF-8 bytes for your password.')
  return value
}
function signIn(res,user,status = 200) {
  const token = jwt.sign({ version:user.sessionVersion }, process.env.JWT_SECRET,
    { subject:String(user._id), audience:'redrip-session', expiresIn:lifetime, algorithm:'HS256' })
  res.cookie(cookieName,token,{ ...cookieOptions(),maxAge:lifetime*1000 }).status(status).json({ user:publicUser(user) })
}
export const register = async (req,res) => {
  const {name,email,password} = req.body || {}
  const user = await User.create({name:str(name,'name'),email:emailOf(email),passwordHash:await bcrypt.hash(passwordOf(password),12)})
  signIn(res,user,201)
}
export const login = async (req,res) => {
  const {email,password} = req.body || {}
  const user = await User.findOne({email:emailOf(email)}).select('+passwordHash')
  check(user && await bcrypt.compare(passwordOf(password),user.passwordHash),'Invalid email or password.',401)
  signIn(res,user)
}
export const logout = async (req,res) => {
  await User.updateOne({_id:req.user.id},{$inc:{sessionVersion:1}})
  res.clearCookie(cookieName,cookieOptions()).sendStatus(204)
}
export const profile = (req,res)=>res.json({user:publicUser(req.user)})
export const updateProfile = async (req,res)=>{
  const {name,email} = req.body || {}
  if(name !== undefined) req.user.name = str(name,'name')
  if(email !== undefined) req.user.email = emailOf(email)
  await req.user.save()
  res.json({user:publicUser(req.user)})
}
export const changePassword = async (req,res)=>{
  const {currentPassword,newPassword} = req.body || {}
  const user = await User.findById(req.user.id).select('+passwordHash')
  check(await bcrypt.compare(passwordOf(currentPassword),user.passwordHash),'Current password is incorrect.',400)
  user.passwordHash = await bcrypt.hash(passwordOf(newPassword),12)
  user.sessionVersion++
  await user.save()
  signIn(res,user)
}
