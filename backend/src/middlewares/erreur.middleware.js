function erreurMiddleware(err, req, res, next) {
  console.error(err);
  const statut = err.statut || 500;
  res.status(statut).json({ erreur: err.message || 'Erreur interne du serveur.' });
}

module.exports = erreurMiddleware;