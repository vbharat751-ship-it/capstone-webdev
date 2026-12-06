import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { test } from 'node:test'

const api = (process.env.TEST_API_URL || 'http://127.0.0.1:5000/api').replace(/\/$/, '')
const recordId = record => record.id || record._id

function client() {
  let cookie
  return async function request(method, path, { body, expected = 200 } = {}) {
    const headers = { Accept: 'application/json' }
    if (body !== undefined) headers['Content-Type'] = 'application/json'
    if (cookie) headers.Cookie = cookie
    const response = await fetch(api + path, {
      method, headers, body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(15000),
    })
    const session = response.headers.getSetCookie().find(value => value.startsWith('redrip_session='))
    if (session) cookie = session.split(';')[0]
    const raw = await response.text()
    const data = raw ? JSON.parse(raw) : null
    const statuses = Array.isArray(expected) ? expected : [expected]
    assert.ok(statuses.includes(response.status),
      `${method} ${path} returned ${response.status}; expected ${statuses.join(' or ')}${data?.message ? `: ${data.message}` : ''}`)
    return data
  }
}

test('live MongoDB shopping and administration workflow', { timeout: 60000 }, async () => {
  const adminEmail = process.env.ADMIN_EMAIL
  const adminPassword = process.env.ADMIN_PASSWORD
  assert.ok(adminEmail && adminPassword, 'Set ADMIN_EMAIL and ADMIN_PASSWORD to the seeded test administrator.')

  const admin = client(), buyer = client(), guest = client()
  const unique = randomUUID().slice(0, 8)
  const credentials = { email: `buyer-${unique}@example.test`, password: `Test-${randomUUID()}` }
  const address = {
    fullName: 'Demo Buyer', phone: '9000000000', line1: '14 Example Road', line2: 'Floor 2',
    city: 'Mumbai', state: 'Maharashtra', pinCode: '400001', country: 'India',
  }
  await guest('GET', '/admin/overview', { expected: 401 })
  assert.equal((await admin('POST', '/auth/login', { body: { email: adminEmail, password: adminPassword } })).user.role, 'admin')
  const category = (await admin('POST', '/admin/categories', {
    body: { name: `Denim ${unique}`, slug: `denim-${unique}` }, expected: 201,
  })).category
  const categoryId = recordId(category)
  const product = (await admin('POST', '/admin/products', {
    body: {
      name: `Vintage straight-leg denim ${unique}`, description: 'Stonewashed straight-leg denim.',
      category: categoryId, price: 2599, images: ['https://example.com/denim.jpg'],
      sizes: ['M', 'L'], colours: ['Indigo'], stock: 3, condition: 'Very good', status: 'Active',
      variants: [{ size: 'M', colour: 'Indigo', stock: 2 }, { size: 'L', colour: 'Indigo', stock: 1 }],
    },
    expected: 201,
  })).product
  const productId = recordId(product)
  await admin('PATCH', `/admin/products/${productId}/inventory`, {
    body: { size: 'L', colour: 'Indigo', stock: 0 },
  })
  await admin('PATCH', `/admin/products/${productId}`, {
    body: { description: 'Updated description for straight-leg denim.' },
  })
  await admin('PATCH', `/admin/categories/${categoryId}`, {
    body: { name: category.name, slug: category.slug },
  })
  const found = (await guest('GET', `/products?${new URLSearchParams({
    search: unique, category: category.slug, size: 'M', colour: 'Indigo',
    available: 'true', maxPrice: '2599', sort: 'price-asc',
  })}`)).items
  assert.deepEqual(found.map(recordId), [productId])
  assert.equal((await guest('GET', `/products/${productId}`)).product.stock, 2)

  const registered = (await buyer('POST', '/auth/register', {
    body: { name: 'Demo Buyer', ...credentials, role: 'admin' }, expected: 201,
  })).user
  assert.equal(registered.role, 'customer')
  assert.ok(!Object.hasOwn(registered, 'passwordHash'))
  await buyer('GET', '/admin/overview', { expected: 403 })
  await guest('POST', '/auth/register', {
    body: { name: 'Another Buyer', ...credentials }, expected: 409,
  })
  await guest('POST', '/auth/login', {
    body: { ...credentials, password: 'wrong-password' }, expected: 401,
  })
  await buyer('POST', '/auth/logout', { expected: 204 })
  await buyer('GET', '/users/me', { expected: 401 })
  await buyer('POST', '/auth/login', { body: credentials })
  assert.equal(recordId((await buyer('GET', '/users/me')).user), recordId(registered))
  assert.equal((await buyer('PATCH', '/users/me', { body: { name: 'Updated Buyer', role: 'admin' } })).user.role, 'customer')

  await buyer('POST', '/addresses', { body: { ...address, pinCode: 'abc123' }, expected: 400 })
  const savedAddress = (await buyer('POST', '/addresses', { body: address, expected: 201 })).address
  const addressId = recordId(savedAddress)
  const revisedAddress = { ...address, line2: 'Floor 3' }
  await buyer('PATCH', `/addresses/${addressId}`, { body: revisedAddress })

  const line = { productId, size: 'M', colour: 'Indigo', quantity: 2 }
  await buyer('PUT', '/cart', { body: { items: [{ ...line, quantity: -1 }] }, expected: 400 })
  await buyer('PUT', '/cart', { body: { items: [{ ...line, size: 'L' }] }, expected: 409 })
  await buyer('PUT', '/cart', { body: { items: [line] } })
  await buyer('PUT', '/wishlist', { body: { items: [productId] } })

  const resumed = client()
  await resumed('POST', '/auth/login', { body: credentials })
  assert.equal((await resumed('GET', '/cart')).items[0].quantity, 2)
  assert.deepEqual((await resumed('GET', '/wishlist')).items, [productId])
  assert.equal((await resumed('GET', '/addresses')).items[0].line2, 'Floor 3')

  const checkout = { items: [line], address: revisedAddress }
  const failedQuote = (await resumed('POST', '/checkout/quote', { body: checkout })).quote
  const declined = await resumed('POST', '/orders', {
    body: { ...checkout, quoteId: failedQuote.id, paymentMethod: 'DEMO', simulation: 'failure' },
    expected: [200, 201, 402],
  })
  assert.equal(declined.order?.paymentStatus || declined.paymentStatus, 'failed')
  assert.equal((await guest('GET', `/products/${productId}`)).product.stock, 2)
  assert.equal((await resumed('GET', '/cart')).items.length, 1)

  const quote = (await resumed('POST', '/checkout/quote', { body: checkout })).quote
  assert.ok(quote.id)
  assert.equal(quote.total, 5198 + quote.shipping)
  const orderRequest = { ...checkout, quoteId: quote.id, paymentMethod: 'DEMO' }
  const purchase = (await resumed('POST', '/orders', { body: orderRequest, expected: 201 })).order
  const orderId = recordId(purchase)
  assert.equal(purchase.status, 'Placed')
  assert.equal(purchase.paymentStatus, 'paid')
  assert.equal(purchase.total, quote.total)
  assert.equal((await guest('GET', `/products/${productId}`)).product.stock, 0)
  assert.deepEqual((await resumed('GET', '/cart')).items, [])

  const retry = await resumed('POST', '/orders', { body: orderRequest, expected: [200, 201, 409] })
  if (retry.order) assert.equal(recordId(retry.order), orderId)
  assert.equal((await resumed('GET', '/orders')).items.filter(order => order.paymentStatus === 'paid').length, 1)
  await resumed('POST', '/checkout/quote', { body: checkout, expected: 409 })

  const adminDetail = (await admin('GET', `/admin/orders/${orderId}`)).order
  assert.equal(recordId(adminDetail), orderId)
  await admin('PATCH', `/admin/orders/${orderId}`, { body: { status: 'Confirmed' } })
  await admin('PATCH', `/admin/orders/${orderId}`, { body: { status: 'Shipped' } })
  await admin('PATCH', `/admin/orders/${orderId}`, { body: { status: 'Delivered' } })
  assert.equal((await resumed('GET', `/orders/${orderId}`)).order.status, 'Delivered')
  const overview = await admin('GET', '/admin/overview')
  assert.ok(overview.metrics.totalSales >= quote.total)
  assert.ok(overview.ordersByStatus.some(row => row.status === 'Delivered' && row.count >= 1))

  const another = client()
  await another('POST', '/auth/register', {
    body: { name: 'Other Buyer', email: `other-${unique}@example.test`, password: credentials.password },
    expected: 201,
  })
  await another('GET', `/orders/${orderId}`, { expected: [403, 404] })
  await another('DELETE', `/addresses/${addressId}`, { expected: [403, 404] })
  await resumed('DELETE', `/addresses/${addressId}`, { expected: 204 })
})
