-- AlterTable
ALTER TABLE "Token_Action" ADD COLUMN     "code_expiration" TIMESTAMP(3),
ADD COLUMN     "code_verification" TEXT,
ADD COLUMN     "email_verifie" BOOLEAN NOT NULL DEFAULT false;
