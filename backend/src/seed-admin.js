import bcrypt from 'bcrypt'
import mongoose from 'mongoose'
import { connect } from './config.js'
import { User } from './models.js'
import { emailOf,passwordOf } from './controllers/auth.js'
import { check } from './shared.js'

try {
  const email = emailOf(process.env.ADMIN_EMAIL)
  const password = passwordOf(process.env.ADMIN_PASSWORD)
  await connect()
  await User.init()
  check(!await User.exists({email}), 'An account with that email already exists.')
  await User.create({name:'Practice administrator',email,passwordHash:await bcrypt.hash(password,12),role:'admin'})
  console.log('Practice administrator created.')
} finally {
  await mongoose.disconnect()
}
