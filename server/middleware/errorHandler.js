/* Central error handler — keeps route handlers clean. */
module.exports = function errorHandler(err, req, res, next) { // eslint-disable-line no-unused-vars
  console.error('[api error]', err);
  res.status(err.status || 500).json({ error: err.message || 'Internal Server Error' });
};
