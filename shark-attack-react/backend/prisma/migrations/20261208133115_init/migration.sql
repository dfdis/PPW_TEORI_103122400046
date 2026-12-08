-- CreateTable
CREATE TABLE "sharks" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "image" TEXT NOT NULL,
    "size" DOUBLE PRECISION NOT NULL,
    "habitat" TEXT NOT NULL,
    "food" TEXT NOT NULL,
    "uniqueFact" TEXT NOT NULL,
    "isFavorite" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sharks_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "sharks_name_key" ON "sharks"("name");
