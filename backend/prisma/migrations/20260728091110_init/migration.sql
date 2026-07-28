-- CreateEnum
CREATE TYPE "TypeSection" AS ENUM ('couplet', 'refrain', 'pont');

-- CreateEnum
CREATE TYPE "TypeFichier" AS ENUM ('partition_solfege', 'vocal', 'playback', 'parole_texte');

-- CreateEnum
CREATE TYPE "Pupitre" AS ENUM ('soprano', 'alto', 'tenor', 'basse', 'toutes_voix');

-- CreateEnum
CREATE TYPE "StatutCompte" AS ENUM ('actif', 'desactive');

-- CreateEnum
CREATE TYPE "TypeAction" AS ENUM ('invitation', 'reinitialisation_pin');

-- CreateEnum
CREATE TYPE "StatutToken" AS ENUM ('en_attente', 'utilisee', 'expiree');

-- CreateTable
CREATE TABLE "Auteur" (
    "id_auteur" SERIAL NOT NULL,
    "nom" TEXT NOT NULL,
    "prenom" TEXT,

    CONSTRAINT "Auteur_pkey" PRIMARY KEY ("id_auteur")
);

-- CreateTable
CREATE TABLE "Chant" (
    "id_chant" SERIAL NOT NULL,
    "titre" TEXT NOT NULL,
    "tonalite" TEXT,
    "date_ajout" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "id_auteur" INTEGER,
    "id_compositeur" INTEGER,

    CONSTRAINT "Chant_pkey" PRIMARY KEY ("id_chant")
);

-- CreateTable
CREATE TABLE "Categorie" (
    "id_categorie" SERIAL NOT NULL,
    "nom" TEXT NOT NULL,
    "type_categorie" TEXT NOT NULL,

    CONSTRAINT "Categorie_pkey" PRIMARY KEY ("id_categorie")
);

-- CreateTable
CREATE TABLE "Chant_Categorie" (
    "id_chant" INTEGER NOT NULL,
    "id_categorie" INTEGER NOT NULL,

    CONSTRAINT "Chant_Categorie_pkey" PRIMARY KEY ("id_chant","id_categorie")
);

-- CreateTable
CREATE TABLE "Parole" (
    "id_parole" SERIAL NOT NULL,
    "id_chant" INTEGER NOT NULL,
    "type_section" "TypeSection" NOT NULL,
    "numero_ordre" INTEGER NOT NULL,
    "texte" TEXT NOT NULL,

    CONSTRAINT "Parole_pkey" PRIMARY KEY ("id_parole")
);

-- CreateTable
CREATE TABLE "Fichier" (
    "id_fichier" SERIAL NOT NULL,
    "id_chant" INTEGER NOT NULL,
    "type_fichier" "TypeFichier" NOT NULL,
    "pupitre" "Pupitre",
    "nom_fichier" TEXT NOT NULL,
    "chemin_ou_url" TEXT NOT NULL,
    "date_upload" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Fichier_pkey" PRIMARY KEY ("id_fichier")
);

-- CreateTable
CREATE TABLE "Playlist" (
    "id_playlist" SERIAL NOT NULL,
    "nom" TEXT NOT NULL,
    "type_evenement" TEXT,
    "date_evenement" TIMESTAMP(3),
    "date_creation" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "id_playlist_parent" INTEGER,
    "id_createur" INTEGER NOT NULL,

    CONSTRAINT "Playlist_pkey" PRIMARY KEY ("id_playlist")
);

-- CreateTable
CREATE TABLE "Playlist_Chant" (
    "id_playlist_chant" SERIAL NOT NULL,
    "id_playlist" INTEGER NOT NULL,
    "id_chant" INTEGER NOT NULL,
    "ordre_passage" INTEGER NOT NULL,
    "id_fichier" INTEGER NOT NULL,

    CONSTRAINT "Playlist_Chant_pkey" PRIMARY KEY ("id_playlist_chant")
);

-- CreateTable
CREATE TABLE "Role" (
    "id_role" SERIAL NOT NULL,
    "nom_role" TEXT NOT NULL,

    CONSTRAINT "Role_pkey" PRIMARY KEY ("id_role")
);

-- CreateTable
CREATE TABLE "Utilisateur" (
    "id_utilisateur" SERIAL NOT NULL,
    "nom" TEXT NOT NULL,
    "prenom" TEXT NOT NULL,
    "numero" TEXT,
    "email" TEXT NOT NULL,
    "code_pin" TEXT NOT NULL,
    "date_creation" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "statut_compte" "StatutCompte" NOT NULL DEFAULT 'actif',
    "id_role" INTEGER NOT NULL,

    CONSTRAINT "Utilisateur_pkey" PRIMARY KEY ("id_utilisateur")
);

-- CreateTable
CREATE TABLE "Token_Action" (
    "id_token" SERIAL NOT NULL,
    "token" TEXT NOT NULL,
    "type_action" "TypeAction" NOT NULL,
    "id_utilisateur" INTEGER,
    "email_destinataire" TEXT,
    "id_utilisateur_createur" INTEGER,
    "date_creation" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "date_expiration" TIMESTAMP(3) NOT NULL,
    "statut" "StatutToken" NOT NULL DEFAULT 'en_attente',

    CONSTRAINT "Token_Action_pkey" PRIMARY KEY ("id_token")
);

-- CreateIndex
CREATE UNIQUE INDEX "Playlist_Chant_id_playlist_id_chant_key" ON "Playlist_Chant"("id_playlist", "id_chant");

-- CreateIndex
CREATE UNIQUE INDEX "Role_nom_role_key" ON "Role"("nom_role");

-- CreateIndex
CREATE UNIQUE INDEX "Utilisateur_email_key" ON "Utilisateur"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Token_Action_token_key" ON "Token_Action"("token");

-- AddForeignKey
ALTER TABLE "Chant" ADD CONSTRAINT "Chant_id_auteur_fkey" FOREIGN KEY ("id_auteur") REFERENCES "Auteur"("id_auteur") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Chant" ADD CONSTRAINT "Chant_id_compositeur_fkey" FOREIGN KEY ("id_compositeur") REFERENCES "Auteur"("id_auteur") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Chant_Categorie" ADD CONSTRAINT "Chant_Categorie_id_chant_fkey" FOREIGN KEY ("id_chant") REFERENCES "Chant"("id_chant") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Chant_Categorie" ADD CONSTRAINT "Chant_Categorie_id_categorie_fkey" FOREIGN KEY ("id_categorie") REFERENCES "Categorie"("id_categorie") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Parole" ADD CONSTRAINT "Parole_id_chant_fkey" FOREIGN KEY ("id_chant") REFERENCES "Chant"("id_chant") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Fichier" ADD CONSTRAINT "Fichier_id_chant_fkey" FOREIGN KEY ("id_chant") REFERENCES "Chant"("id_chant") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Playlist" ADD CONSTRAINT "Playlist_id_playlist_parent_fkey" FOREIGN KEY ("id_playlist_parent") REFERENCES "Playlist"("id_playlist") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Playlist" ADD CONSTRAINT "Playlist_id_createur_fkey" FOREIGN KEY ("id_createur") REFERENCES "Utilisateur"("id_utilisateur") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Playlist_Chant" ADD CONSTRAINT "Playlist_Chant_id_playlist_fkey" FOREIGN KEY ("id_playlist") REFERENCES "Playlist"("id_playlist") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Playlist_Chant" ADD CONSTRAINT "Playlist_Chant_id_chant_fkey" FOREIGN KEY ("id_chant") REFERENCES "Chant"("id_chant") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Playlist_Chant" ADD CONSTRAINT "Playlist_Chant_id_fichier_fkey" FOREIGN KEY ("id_fichier") REFERENCES "Fichier"("id_fichier") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Utilisateur" ADD CONSTRAINT "Utilisateur_id_role_fkey" FOREIGN KEY ("id_role") REFERENCES "Role"("id_role") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Token_Action" ADD CONSTRAINT "Token_Action_id_utilisateur_fkey" FOREIGN KEY ("id_utilisateur") REFERENCES "Utilisateur"("id_utilisateur") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Token_Action" ADD CONSTRAINT "Token_Action_id_utilisateur_createur_fkey" FOREIGN KEY ("id_utilisateur_createur") REFERENCES "Utilisateur"("id_utilisateur") ON DELETE SET NULL ON UPDATE CASCADE;
