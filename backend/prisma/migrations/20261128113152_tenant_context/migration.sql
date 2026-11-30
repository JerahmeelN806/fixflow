-- AlterTable
ALTER TABLE "businesses" ADD COLUMN     "address" TEXT,
ADD COLUMN     "phone" TEXT;

-- AlterTable
ALTER TABLE "sessions" ADD COLUMN     "activeBusinessId" UUID;

-- CreateIndex
CREATE INDEX "sessions_activeBusinessId_idx" ON "sessions"("activeBusinessId");

-- AddForeignKey
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_activeBusinessId_fkey" FOREIGN KEY ("activeBusinessId") REFERENCES "businesses"("id") ON DELETE SET NULL ON UPDATE CASCADE;
