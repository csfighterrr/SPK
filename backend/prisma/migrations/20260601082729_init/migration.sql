-- CreateTable
CREATE TABLE "Project" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "costData" TEXT,
    "demandData" TEXT,
    "optimizationWeights" TEXT
);

-- CreateTable
CREATE TABLE "Alternative" (
    "projectId" TEXT NOT NULL,
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,

    PRIMARY KEY ("projectId", "id"),
    CONSTRAINT "Alternative_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Criterion" (
    "projectId" TEXT NOT NULL,
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "weight" REAL NOT NULL,

    PRIMARY KEY ("projectId", "id"),
    CONSTRAINT "Criterion_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "DecisionMaker" (
    "projectId" TEXT NOT NULL,
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "weight" REAL NOT NULL,

    PRIMARY KEY ("projectId", "id"),
    CONSTRAINT "DecisionMaker_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Competitor" (
    "projectId" TEXT NOT NULL,
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "price" REAL NOT NULL,

    PRIMARY KEY ("projectId", "id"),
    CONSTRAINT "Competitor_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Score" (
    "projectId" TEXT NOT NULL,
    "dmId" TEXT NOT NULL,
    "altId" TEXT NOT NULL,
    "critId" TEXT NOT NULL,
    "value" REAL NOT NULL,

    PRIMARY KEY ("projectId", "dmId", "altId", "critId"),
    CONSTRAINT "Score_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Score_projectId_dmId_fkey" FOREIGN KEY ("projectId", "dmId") REFERENCES "DecisionMaker" ("projectId", "id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Score_projectId_altId_fkey" FOREIGN KEY ("projectId", "altId") REFERENCES "Alternative" ("projectId", "id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Score_projectId_critId_fkey" FOREIGN KEY ("projectId", "critId") REFERENCES "Criterion" ("projectId", "id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Weight" (
    "projectId" TEXT NOT NULL,
    "dmId" TEXT NOT NULL,
    "critId" TEXT NOT NULL,
    "value" REAL NOT NULL,

    PRIMARY KEY ("projectId", "dmId", "critId"),
    CONSTRAINT "Weight_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Weight_projectId_dmId_fkey" FOREIGN KEY ("projectId", "dmId") REFERENCES "DecisionMaker" ("projectId", "id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Weight_projectId_critId_fkey" FOREIGN KEY ("projectId", "critId") REFERENCES "Criterion" ("projectId", "id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ScoreOverride" (
    "projectId" TEXT NOT NULL,
    "dmId" TEXT NOT NULL,
    "altId" TEXT NOT NULL,
    "critId" TEXT NOT NULL,
    "isOverridden" BOOLEAN NOT NULL,

    PRIMARY KEY ("projectId", "dmId", "altId", "critId"),
    CONSTRAINT "ScoreOverride_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ScoreOverride_projectId_dmId_fkey" FOREIGN KEY ("projectId", "dmId") REFERENCES "DecisionMaker" ("projectId", "id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ScoreOverride_projectId_altId_fkey" FOREIGN KEY ("projectId", "altId") REFERENCES "Alternative" ("projectId", "id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ScoreOverride_projectId_critId_fkey" FOREIGN KEY ("projectId", "critId") REFERENCES "Criterion" ("projectId", "id") ON DELETE CASCADE ON UPDATE CASCADE
);
