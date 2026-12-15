-- HD-0212 (APP_INTEGRITY 2.1.4): bản thử nghiệm mới nhất theo kênh - nguồn của `latest_pre`/`url_pre` trong bản kê.
CREATE TABLE "AppVersionPre" (
    "product" TEXT NOT NULL,
    "channel" TEXT NOT NULL,
    "latest" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "verifiedAt" TIMESTAMP(3) NOT NULL,
    "raisedBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AppVersionPre_pkey" PRIMARY KEY ("product","channel")
);
