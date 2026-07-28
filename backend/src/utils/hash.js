const bcrypt = require('bcrypt');

const SALT_ROUNDS = 10;

async function hacherPin(pin) {
  return bcrypt.hash(pin, SALT_ROUNDS);
}

async function verifierPin(pin, pinHache) {
  return bcrypt.compare(pin, pinHache);
}

module.exports = { hacherPin, verifierPin };