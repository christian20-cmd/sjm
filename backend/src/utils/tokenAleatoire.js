const crypto = require('crypto');

function genererTokenAleatoire() {
  return crypto.randomBytes(32).toString('hex');
}

module.exports = genererTokenAleatoire;