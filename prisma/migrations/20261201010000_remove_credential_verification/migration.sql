-- DropIndex
DROP INDEX "Credential_verificationStatus_idx";

-- AlterTable
ALTER TABLE "Credential" DROP COLUMN "verificationStatus",
DROP COLUMN "verifiedAt";

