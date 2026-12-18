-- AlterTable
ALTER TABLE "PracticalAssignment" ADD COLUMN IF NOT EXISTS "restrictedStudentIds" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
