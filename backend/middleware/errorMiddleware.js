export function notFound(req, res) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` })
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error)
  if (error.name === 'ValidationError') return res.status(400).json({ message: error.message })
  if (error.name === 'CastError') return res.status(400).json({ message: 'Invalid record ID.' })
  if (error.code === 11000) return res.status(409).json({ message: 'A record with those details already exists.' })
  const status = error.status || error.statusCode || 500
  if (status < 500) return res.status(status).json({ message: error.message || 'Request failed.' })
  console.error(`Unhandled API error: ${error.name || 'Error'}`)
  res.status(500).json({ message: 'An unexpected server error occurred.' })
}
