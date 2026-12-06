import express from 'express'
import cors from 'cors'
import mongoose from 'mongoose'
import { auth, catalog, inventory, customer, adminOrders, orders } from './routes.js'
import { role, signedIn } from './middleware/session.js'
import { HttpError } from './shared.js'

export function createApp() {
  const app=express()
  const allowed=new Set((process.env.FRONTEND_URL || 'http://localhost:5173').split(',').map(origin=>origin.trim()))
  app.disable('x-powered-by')
  app.use(cors({origin:(origin,callback)=>callback(null,Boolean(origin&&allowed.has(origin))),credentials:true}))
  app.use((req,res,next)=>{
    if(req.headers.origin&&!allowed.has(req.headers.origin)&&!['GET','HEAD','OPTIONS'].includes(req.method)){
      return next(new HttpError(403,'This origin cannot submit changes.'))
    }
    next()
  })
  app.use(express.json({limit:'96kb'}))
  app.get('/health',(req,res)=>{
    const ready=mongoose.connection.readyState===1
    res.status(ready?200:503).json({status:ready?'ready':'database unavailable'})
  })
  app.use('/api',auth,catalog)
  app.use('/api/admin',signedIn,role('admin'),inventory,adminOrders)
  app.use('/api',signedIn,role('customer'),customer,orders)
  app.use((req,res)=>res.status(404).json({message:'Route not found.'}))
  app.use((error,req,res,next)=>{
    if(res.headersSent)return next(error)
    if(error.code===11000)return res.status(409).json({message:'This record already exists.'})
    if(error.name==='ValidationError'||error.name==='CastError')return res.status(400).json({message:'Invalid record fields.'})
    const status=error.status>=400&&error.status<600?error.status:500
    if(status>=500)console.error('API request failed:',error.name,error.code||'')
    res.status(status).json({message:status>=500?'The service could not complete the request.':error.message})
  })
  return app
}
