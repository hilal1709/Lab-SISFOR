BEGIN;

-- Installations using db push may already have this table.
CREATE TABLE IF NOT EXISTS "NotificationSettings" (
  "id" TEXT NOT NULL DEFAULT 'default',
  "whatsappNumber" TEXT NOT NULL DEFAULT '',
  CONSTRAINT "NotificationSettings_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "GalleryUpload" (
  "filename" TEXT NOT NULL,
  "contentType" TEXT NOT NULL,
  "content" BYTEA NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "GalleryUpload_pkey" PRIMARY KEY ("filename")
);

ALTER TABLE "LabGallery" ADD COLUMN "uploadFilename" TEXT;
ALTER TABLE "LabGallery" ADD CONSTRAINT "LabGallery_uploadFilename_fkey"
  FOREIGN KEY ("uploadFilename") REFERENCES "GalleryUpload"("filename") ON DELETE RESTRICT ON UPDATE RESTRICT;
CREATE INDEX "LabGallery_uploadFilename_idx" ON "LabGallery"("uploadFilename");
CREATE INDEX "GalleryUpload_createdAt_idx" ON "GalleryUpload"("createdAt");

CREATE TABLE "RateLimitBucket" (
  "scope" TEXT NOT NULL,
  "clientKey" TEXT NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "hits" INTEGER NOT NULL,
  CONSTRAINT "RateLimitBucket_pkey" PRIMARY KEY ("scope", "clientKey", "expiresAt")
);
CREATE INDEX "RateLimitBucket_expiresAt_idx" ON "RateLimitBucket"("expiresAt");

CREATE TABLE "AuditEvent" (
  "id" TEXT NOT NULL,
  "actor" TEXT NOT NULL,
  "action" TEXT NOT NULL,
  "resourceHash" TEXT,
  "outcome" TEXT NOT NULL,
  "requestId" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AuditEvent_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "AuditEvent_createdAt_idx" ON "AuditEvent"("createdAt");

COMMIT;
