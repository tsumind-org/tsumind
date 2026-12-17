-- CreateEnum
CREATE TYPE "ReportTarget" AS ENUM ('POST', 'DOC', 'PROJECT', 'APP', 'PROFILE');

-- CreateEnum
CREATE TYPE "ReportReason" AS ENUM ('SPAM', 'SAI_SU_THAT', 'VI_PHAM_BAN_QUYEN', 'NOI_DUNG_DOC_HAI', 'LUA_DAO', 'DU_LIEU_CA_NHAN', 'KHAC');

-- CreateEnum
CREATE TYPE "ReportStatus" AS ENUM ('MOI', 'DANG_XU_LY', 'DA_XU_LY', 'BAC_BO');

-- CreateTable
CREATE TABLE "ContentReport" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "targetType" "ReportTarget" NOT NULL,
    "targetSlug" TEXT NOT NULL,
    "targetTitle" TEXT NOT NULL,
    "reason" "ReportReason" NOT NULL,
    "detail" TEXT NOT NULL,
    "evidenceUrl" TEXT,
    "contactEmail" TEXT,
    "reporterId" TEXT,
    "ipHash" TEXT NOT NULL,
    "status" "ReportStatus" NOT NULL DEFAULT 'MOI',
    "resolution" TEXT,
    "handledById" TEXT,
    "closedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ContentReport_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ContentReportEvent" (
    "id" TEXT NOT NULL,
    "reportId" TEXT NOT NULL,
    "fromStatus" "ReportStatus",
    "toStatus" "ReportStatus" NOT NULL,
    "actorId" TEXT,
    "actorName" TEXT,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ContentReportEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ContentReport_code_key" ON "ContentReport"("code");

-- CreateIndex
CREATE INDEX "ContentReport_status_createdAt_idx" ON "ContentReport"("status", "createdAt");

-- CreateIndex
CREATE INDEX "ContentReport_targetType_targetSlug_idx" ON "ContentReport"("targetType", "targetSlug");

-- CreateIndex
CREATE INDEX "ContentReport_closedAt_idx" ON "ContentReport"("closedAt");

-- CreateIndex
CREATE INDEX "ContentReportEvent_reportId_createdAt_idx" ON "ContentReportEvent"("reportId", "createdAt");

-- AddForeignKey
ALTER TABLE "ContentReportEvent" ADD CONSTRAINT "ContentReportEvent_reportId_fkey" FOREIGN KEY ("reportId") REFERENCES "ContentReport"("id") ON DELETE CASCADE ON UPDATE CASCADE;

