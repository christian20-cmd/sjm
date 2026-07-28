/*
  Warnings:

  - You are about to drop the column `code_expiration` on the `Token_Action` table. All the data in the column will be lost.
  - You are about to drop the column `code_verification` on the `Token_Action` table. All the data in the column will be lost.
  - You are about to drop the column `email_verifie` on the `Token_Action` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "Token_Action" DROP COLUMN "code_expiration",
DROP COLUMN "code_verification",
DROP COLUMN "email_verifie";
