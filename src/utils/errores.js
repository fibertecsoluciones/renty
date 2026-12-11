'use strict';
// Error con código HTTP para responder al cliente con un mensaje claro.
class HttpError extends Error {
  constructor(status, message, detalle) {
    super(message);
    this.status = status;
    if (detalle) this.detalle = detalle;
  }
}

module.exports = {HttpError};
