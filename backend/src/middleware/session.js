import jwt from 'jsonwebtoken'
import { User } from '../models.js'
import { check } from '../shared.js'

export const cookieName = 'redrip_session'
export async function signedIn(req,res,next) {
  const cookie = (req.headers.cookie || '').split(';').map(part=>part.trim()).find(part=>part.startsWith(cookieName+'='))
  const token = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1] || cookie?.slice(cookieName.length+1)
  let claims
  try { claims = jwt.verify(token,process.env.JWT_SECRET,{ audience:'redrip-session',algorithms:['HS256'] }) }
  catch { check(false,'Sign in to continue.',401) }
  const user = await User.findById(claims.sub)
  check(user && user.sessionVersion === claims.version,'Your session has expired.',401)
  req.user = user
  next()
}
export const role = expected => (req,res,next) => {
  check(req.user.role === expected, 'Access denied.',403)
  next()
}
