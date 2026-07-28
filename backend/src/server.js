const app = require('./app');
const { port } = require('./config/env');
console.log('DEBUG EMAIL:', process.env.EMAIL_HOST, process.env.EMAIL_PORT, process.env.EMAIL_USER, process.env.EMAIL_PASS?.length);

app.listen(port, () => {
  console.log(`Serveur démarré sur http://localhost:${port}`);
});