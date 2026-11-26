const { validationResult } = require('express-validator');

// Collects express-validator errors and returns a consistent 400 response.
function validateRequest(req, res, next) {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    const formatted = errors.array().map((err) => ({
      field: err.path,
      message: err.msg,
    }));

    return res.status(400).json({
      success: false,
      message: formatted[0].message,
      errors: formatted,
    });
  }

  next();
}

module.exports = { validateRequest };
