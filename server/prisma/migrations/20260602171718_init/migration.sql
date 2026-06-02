-- CreateEnum
CREATE TYPE "Direction" AS ENUM ('BUY', 'SELL');

-- CreateEnum
CREATE TYPE "SignalStatus" AS ENUM ('OPEN', 'TARGET_HIT', 'STOPLOSS_HIT', 'EXPIRED');

-- CreateTable
CREATE TABLE "signals" (
    "id" UUID NOT NULL,
    "symbol" VARCHAR(20) NOT NULL,
    "direction" "Direction" NOT NULL,
    "entry_price" DECIMAL(20,8) NOT NULL,
    "stop_loss" DECIMAL(20,8) NOT NULL,
    "target_price" DECIMAL(20,8) NOT NULL,
    "entry_time" TIMESTAMPTZ(3) NOT NULL,
    "expiry_time" TIMESTAMPTZ(3) NOT NULL,
    "status" "SignalStatus" NOT NULL DEFAULT 'OPEN',
    "realized_roi" DECIMAL(12,4),
    "resolved_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "signals_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "signals_status_idx" ON "signals"("status");

-- CreateIndex
CREATE INDEX "signals_symbol_idx" ON "signals"("symbol");
