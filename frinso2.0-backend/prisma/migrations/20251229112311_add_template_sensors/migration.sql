-- CreateTable
CREATE TABLE "TemplateSensor" (
    "id" SERIAL NOT NULL,
    "tagName" TEXT NOT NULL,
    "templateId" INTEGER NOT NULL,

    CONSTRAINT "TemplateSensor_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "TemplateSensor_templateId_tagName_key" ON "TemplateSensor"("templateId", "tagName");

-- AddForeignKey
ALTER TABLE "TemplateSensor" ADD CONSTRAINT "TemplateSensor_templateId_fkey" FOREIGN KEY ("templateId") REFERENCES "Template"("id") ON DELETE CASCADE ON UPDATE CASCADE;
