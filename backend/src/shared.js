import mongoose from 'mongoose'

export class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}
export function check(condition, message, status = 400) {
  if (!condition) throw new HttpError(status, message)
}
export function id(value) {
  check(typeof value === 'string' && mongoose.isObjectIdOrHexString(value), 'Invalid record ID.')
  return value
}
export function str(value, label, max = 160) {
  check(typeof value === 'string' && value.trim().length > 0 && value.trim().length <= max, `Invalid ${label}.`)
  return value.trim()
}
export function int(value, label, min = 0, max = 10000000) {
  check(Number.isSafeInteger(value) && value >= min && value <= max, `Invalid ${label}.`)
  return value
}
export function array(value, max = 50) {
  check(Array.isArray(value) && value.length <= max, 'Invalid list.')
  return value
}
export function fields(body, keys) {
  return Object.fromEntries(keys.filter(key => body?.[key] !== undefined).map(key => [key, body[key]]))
}
export function address(body) {
  const result = {}
  for (const key of ['fullName','phone','line1','city','state','pinCode','country']) result[key] = str(body?.[key], key, key === 'line1' ? 240 : 160)
  check(/^\d{10}$/.test(result.phone) && /^\d{6}$/.test(result.pinCode), 'Invalid mobile number or PIN code.')
  check(result.country === 'India', 'Delivery is available in India.')
  if (body.line2) result.line2 = str(body.line2, 'address line 2', 240)
  return result
}
export const escapeRegex = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
