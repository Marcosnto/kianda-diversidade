-- AlterTable
ALTER TABLE "users" ADD COLUMN "email_confirmed_at" TIMESTAMP(3),
ADD COLUMN "email_confirmation_token" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "users_email_confirmation_token_key" ON "users"("email_confirmation_token");
