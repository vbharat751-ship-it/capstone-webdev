// Keep browser sessions first-party when Vercel and Render use separate domains.
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  const { __redrip_path: path, ...query } = req.query
  if (typeof path !== 'string' || !/^[A-Za-z0-9-]+(?:\/[A-Za-z0-9-]+)*$/.test(path)) {
    return res.status(404).json({ message: 'API route not found.' })
  }

  let upstream
  try {
    const origin = new URL(process.env.API_UPSTREAM_URL)
    if (origin.protocol !== 'https:' || origin.username || origin.password) throw new Error()
    upstream = new URL(`/api/${path}`, origin.origin)
  } catch {
    return res.status(503).json({ message: 'The store API is not configured.' })
  }

  Object.entries(query).forEach(([key, values]) => {
    for (const value of Array.isArray(values) ? values : [values]) {
      upstream.searchParams.append(key, value)
    }
  })

  const headers = {}
  for (const key of ['authorization', 'content-type', 'cookie', 'origin']) {
    if (typeof req.headers[key] === 'string') headers[key] = req.headers[key]
  }
  try {
    const response = await fetch(upstream, {
      method: req.method,
      headers,
      body: ['GET', 'HEAD'].includes(req.method) || req.body == null
        ? undefined
        : typeof req.body === 'string' ? req.body : JSON.stringify(req.body),
      redirect: 'error',
      signal: AbortSignal.timeout(25000),
    })

    const contentType = response.headers.get('content-type')
    if (contentType) res.setHeader('Content-Type', contentType)
    const cookies = response.headers.getSetCookie()
    if (cookies.length) res.setHeader('Set-Cookie', cookies)
    return res.status(response.status).send(Buffer.from(await response.arrayBuffer()))
  } catch {
    return res.status(502).json({ message: 'The store API is temporarily unavailable.' })
  }
}
