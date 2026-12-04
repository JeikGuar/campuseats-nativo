ALTER TABLE "Pedido" ADD COLUMN "pagoRef" TEXT;

CREATE UNIQUE INDEX "Pedido_pagoRef_key" ON "Pedido"("pagoRef");
