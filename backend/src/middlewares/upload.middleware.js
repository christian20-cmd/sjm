const multer = require('multer');
const path = require('path');
const fs = require('fs');
const mappingChamps = require('../utils/mappingFichiersChant');

const dossierUploads = path.join(__dirname, '../../uploads');
if (!fs.existsSync(dossierUploads)) {
  fs.mkdirSync(dossierUploads, { recursive: true });
}

const stockage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, dossierUploads),
  filename: (req, file, cb) => {
    const suffixeUnique = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, suffixeUnique + path.extname(file.originalname));
  },
});

const typesAutorises = {
  'application/pdf': true,
  'audio/mpeg': true,
  'audio/mp3': true,
};

function filtreFichier(req, file, cb) {
  if (typesAutorises[file.mimetype]) {
    cb(null, true);
  } else {
    cb(new Error('Type de fichier non autorisé. Seuls les PDF et MP3 sont acceptés.'));
  }
}

const upload = multer({
  storage: stockage,
  fileFilter: filtreFichier,
  limits: { fileSize: 20 * 1024 * 1024 }, // 20 Mo max
});

// Pour l'ajout d'un seul fichier après coup (déjà utilisé sur /api/fichiers)
const uploadUnFichier = upload.single('fichier');

// Pour la création d'un chant avec plusieurs fichiers en une seule requête
const champsAttendus = Object.keys(mappingChamps).map((nom) => ({ name: nom, maxCount: 1 }));
const uploadFichiersChant = upload.fields(champsAttendus);

module.exports = { uploadUnFichier, uploadFichiersChant };