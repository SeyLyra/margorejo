-- AlterTable
ALTER TABLE "User" ADD COLUMN     "mustChange" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "Due" (
    "id" SERIAL NOT NULL,
    "month" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    "paidAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "recordedBy" TEXT NOT NULL,
    "householdId" INTEGER NOT NULL,
    "transactionId" INTEGER,

    CONSTRAINT "Due_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Letter" (
    "id" SERIAL NOT NULL,
    "year" INTEGER NOT NULL,
    "seq" INTEGER NOT NULL,
    "number" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "data" JSONB NOT NULL,
    "requestId" INTEGER,
    "createdBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Letter_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Due_month_idx" ON "Due"("month");

-- CreateIndex
CREATE UNIQUE INDEX "Due_householdId_month_key" ON "Due"("householdId", "month");

-- CreateIndex
CREATE UNIQUE INDEX "Letter_year_seq_key" ON "Letter"("year", "seq");

-- AddForeignKey
ALTER TABLE "Due" ADD CONSTRAINT "Due_householdId_fkey" FOREIGN KEY ("householdId") REFERENCES "Household"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Due" ADD CONSTRAINT "Due_transactionId_fkey" FOREIGN KEY ("transactionId") REFERENCES "Transaction"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Letter" ADD CONSTRAINT "Letter_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "ServiceRequest"("id") ON DELETE SET NULL ON UPDATE CASCADE;


ALTER TABLE "Due" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Letter" ENABLE ROW LEVEL SECURITY;
