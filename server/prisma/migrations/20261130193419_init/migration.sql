-- CreateTable
CREATE TABLE "Roles" (
    "role_id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "role_name" TEXT NOT NULL,
    "description" TEXT
);

-- CreateTable
CREATE TABLE "Users" (
    "user_id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "role_id" INTEGER NOT NULL,
    "full_name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "password_hash" TEXT NOT NULL,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Users_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "Roles" ("role_id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Animals" (
    "animal_id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "species" TEXT NOT NULL,
    "breed" TEXT NOT NULL,
    "age" INTEGER NOT NULL,
    "gender" TEXT NOT NULL,
    "size" TEXT NOT NULL,
    "color" TEXT,
    "weight" REAL,
    "description" TEXT NOT NULL,
    "photo_url" TEXT,
    "status" TEXT NOT NULL DEFAULT 'available',
    "spayed_neutered" BOOLEAN NOT NULL DEFAULT false,
    "dietary_needs" TEXT,
    "behavior_notes" TEXT,
    "special_care" TEXT,
    "intake_date" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Vaccinations" (
    "vaccination_id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "animal_id" INTEGER NOT NULL,
    "vaccine_name" TEXT NOT NULL,
    "vaccination_date" DATETIME NOT NULL,
    "next_due_date" DATETIME,
    "notes" TEXT,
    CONSTRAINT "Vaccinations_animal_id_fkey" FOREIGN KEY ("animal_id") REFERENCES "Animals" ("animal_id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "AdoptionApplications" (
    "application_id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "animal_id" INTEGER NOT NULL,
    "applicant_id" INTEGER NOT NULL,
    "reviewed_by" INTEGER,
    "phone" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "housing_type" TEXT NOT NULL,
    "own_or_rent" TEXT NOT NULL,
    "landlord_approval" BOOLEAN,
    "has_yard" BOOLEAN NOT NULL DEFAULT false,
    "num_adults" INTEGER NOT NULL,
    "num_children" INTEGER NOT NULL DEFAULT 0,
    "other_pets" TEXT,
    "pet_experience" TEXT NOT NULL,
    "comments" TEXT,
    "application_status" TEXT NOT NULL DEFAULT 'pending',
    "admin_notes" TEXT,
    "submitted_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reviewed_at" DATETIME,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "AdoptionApplications_animal_id_fkey" FOREIGN KEY ("animal_id") REFERENCES "Animals" ("animal_id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "AdoptionApplications_applicant_id_fkey" FOREIGN KEY ("applicant_id") REFERENCES "Users" ("user_id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "AdoptionApplications_reviewed_by_fkey" FOREIGN KEY ("reviewed_by") REFERENCES "Users" ("user_id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Favorites" (
    "favorite_id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "user_id" INTEGER NOT NULL,
    "animal_id" INTEGER NOT NULL,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Favorites_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "Users" ("user_id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Favorites_animal_id_fkey" FOREIGN KEY ("animal_id") REFERENCES "Animals" ("animal_id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "VolunteerApplications" (
    "volunteer_application_id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "user_id" INTEGER NOT NULL,
    "availability" TEXT NOT NULL,
    "interests" TEXT NOT NULL,
    "experience" TEXT,
    "reason" TEXT NOT NULL,
    "application_status" TEXT NOT NULL DEFAULT 'pending',
    "submitted_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reviewed_at" DATETIME,
    CONSTRAINT "VolunteerApplications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "Users" ("user_id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "VolunteerOpportunities" (
    "opportunity_id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "location" TEXT NOT NULL,
    "opportunity_date" DATETIME NOT NULL,
    "start_time" TEXT NOT NULL,
    "end_time" TEXT NOT NULL,
    "slots" INTEGER NOT NULL,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "VolunteerSignups" (
    "signup_id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "opportunity_id" INTEGER NOT NULL,
    "user_id" INTEGER NOT NULL,
    "signed_up_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "VolunteerSignups_opportunity_id_fkey" FOREIGN KEY ("opportunity_id") REFERENCES "VolunteerOpportunities" ("opportunity_id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "VolunteerSignups_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "Users" ("user_id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ContactMessages" (
    "message_id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "user_id" INTEGER,
    "animal_id" INTEGER,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "subject" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "is_read" BOOLEAN NOT NULL DEFAULT false,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ContactMessages_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "Users" ("user_id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "ContactMessages_animal_id_fkey" FOREIGN KEY ("animal_id") REFERENCES "Animals" ("animal_id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "Roles_role_name_key" ON "Roles"("role_name");

-- CreateIndex
CREATE UNIQUE INDEX "Users_email_key" ON "Users"("email");

-- CreateIndex
CREATE INDEX "Animals_species_status_idx" ON "Animals"("species", "status");

-- CreateIndex
CREATE INDEX "Animals_name_idx" ON "Animals"("name");

-- CreateIndex
CREATE INDEX "AdoptionApplications_application_status_idx" ON "AdoptionApplications"("application_status");

-- CreateIndex
CREATE UNIQUE INDEX "Favorites_user_id_animal_id_key" ON "Favorites"("user_id", "animal_id");

-- CreateIndex
CREATE UNIQUE INDEX "VolunteerApplications_user_id_key" ON "VolunteerApplications"("user_id");

-- CreateIndex
CREATE INDEX "VolunteerOpportunities_opportunity_date_idx" ON "VolunteerOpportunities"("opportunity_date");

-- CreateIndex
CREATE UNIQUE INDEX "VolunteerSignups_opportunity_id_user_id_key" ON "VolunteerSignups"("opportunity_id", "user_id");
