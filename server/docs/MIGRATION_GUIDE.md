# Storage Schema Migration Guide

## Overview

This guide explains the database schema changes for the storage system and how to apply them.

## Schema Changes

The `storage_files` table needs the following additions:

### New Columns

1. **s3_key** (text, NOT NULL)
   - Stores the S3 object key (e.g., "org-id/images/timestamp-filename.jpg")
   - Required for efficient S3 operations

2. **category** (varchar(50), DEFAULT 'images')
   - Categorizes files (e.g., 'images', 'documents', 'videos')
   - Enables filtering and organization

## Migration Steps

### Step 1: Generate Migration

Run the Drizzle migration generator:

```bash
npm run db:generate
```

This will analyze the schema changes and create a migration file in `src/db/migrations/`.

### Step 2: Review Migration

The generated migration should look similar to:

```sql
-- Add s3_key column
ALTER TABLE "storage_files" ADD COLUMN "s3_key" text NOT NULL DEFAULT '';

-- Add category column
ALTER TABLE "storage_files" ADD COLUMN "category" varchar(50) DEFAULT 'images';

-- Update existing records to populate s3_key from url
UPDATE "storage_files" 
SET "s3_key" = SUBSTRING("url" FROM POSITION('/' IN "url" AFTER POSITION('://' IN "url")) + 1);

-- Remove default from s3_key (if desired)
ALTER TABLE "storage_files" ALTER COLUMN "s3_key" DROP DEFAULT;
```

### Step 3: Backup Database (Production)

Before running migrations in production:

```bash
# Example with PostgreSQL
pg_dump -h your-host -U your-user -d your-database > backup-$(date +%Y%m%d).sql
```

### Step 4: Run Migration

```bash
npm run db:migrate
```

### Step 5: Verify Migration

Check that the columns were added:

```sql
-- Connect to your database
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_name = 'storage_files'
ORDER BY ordinal_position;
```

Expected output should include:
- `s3_key` (text, NOT NULL)
- `category` (character varying, DEFAULT 'images')

## Handling Existing Data

If you have existing records in the `storage_files` table, you need to populate the new columns.

### Option 1: Populate from URL

Extract the S3 key from existing URLs:

```sql
-- For DigitalOcean Spaces URLs like:
-- https://bucket.region.digitaloceanspaces.com/org-id/images/file.jpg
-- Extract: org-id/images/file.jpg

UPDATE storage_files
SET s3_key = REGEXP_REPLACE(
  url, 
  '^https?://[^/]+/', 
  ''
)
WHERE s3_key IS NULL OR s3_key = '';

-- Set default category
UPDATE storage_files
SET category = 'images'
WHERE category IS NULL;
```

### Option 2: Recreate Missing Keys

If the above doesn't work due to URL format variations:

```sql
-- Set a temporary s3_key for existing records
UPDATE storage_files
SET s3_key = CONCAT(
  organization_id, 
  '/images/', 
  EXTRACT(EPOCH FROM created_at)::bigint, 
  '-', 
  filename
)
WHERE s3_key IS NULL OR s3_key = '';
```

**Note:** If you use Option 2, the old URLs might not work anymore. You may need to re-upload files.

## Rollback (If Needed)

If you need to rollback:

```sql
-- Remove new columns
ALTER TABLE "storage_files" DROP COLUMN IF EXISTS "s3_key";
ALTER TABLE "storage_files" DROP COLUMN IF EXISTS "category";
```

## Testing Migration Locally

### 1. Setup Local Test Database

```bash
# Copy your production database structure (not data)
pg_dump -h prod-host -U prod-user -d prod-db --schema-only > schema.sql

# Create local test database
createdb test_migration

# Load schema
psql -d test_migration -f schema.sql
```

### 2. Run Migration on Test Database

```bash
# Update DATABASE_URL to point to test database
DATABASE_URL="postgresql://..." npm run db:migrate
```

### 3. Verify

```bash
# Check schema
psql -d test_migration -c "\d storage_files"

# Test queries
psql -d test_migration -c "SELECT * FROM storage_files LIMIT 1;"
```

## Post-Migration Verification

### Check Data Integrity

```sql
-- Verify all s3_key values are populated
SELECT COUNT(*) FROM storage_files WHERE s3_key IS NULL OR s3_key = '';
-- Should return 0

-- Verify all category values are set
SELECT COUNT(*) FROM storage_files WHERE category IS NULL;
-- Should return 0

-- Check URL and s3_key consistency
SELECT id, url, s3_key 
FROM storage_files 
WHERE url NOT LIKE '%' || s3_key
LIMIT 10;
-- Should show matching patterns
```

### Test Application

1. **Upload Test**: Upload a new image
   ```bash
   curl -X POST http://localhost:3000/api/storage/images/upload \
     -H "Authorization: Bearer TOKEN" \
     -F "image=@test.jpg"
   ```

2. **Retrieve Test**: Get the uploaded image
   ```bash
   curl http://localhost:3000/api/storage/images/FILE_ID
   ```

3. **Delete Test**: Delete the test image
   ```bash
   curl -X DELETE http://localhost:3000/api/storage/FILE_ID \
     -H "Authorization: Bearer TOKEN"
   ```

## Production Deployment Checklist

- [ ] Backup database
- [ ] Test migration on staging environment
- [ ] Generate migration file (`npm run db:generate`)
- [ ] Review migration SQL
- [ ] Schedule maintenance window (if needed)
- [ ] Run migration (`npm run db:migrate`)
- [ ] Verify column additions
- [ ] Update existing records (if any)
- [ ] Test file upload and retrieval
- [ ] Monitor application logs
- [ ] Verify S3 operations

## Troubleshooting

### Issue: Migration Fails with "column already exists"

**Solution:**
```sql
-- Check if column exists
SELECT column_name FROM information_schema.columns 
WHERE table_name = 'storage_files' AND column_name IN ('s3_key', 'category');

-- If exists, skip that part of migration or use IF NOT EXISTS
```

### Issue: NULL values in s3_key after migration

**Solution:**
```sql
-- Find records with NULL s3_key
SELECT id, url FROM storage_files WHERE s3_key IS NULL;

-- Update them using URL extraction
UPDATE storage_files
SET s3_key = REGEXP_REPLACE(url, '^https?://[^/]+/', '')
WHERE s3_key IS NULL;
```

### Issue: Application errors after migration

**Solution:**
1. Check application logs: `tail -f logs/app.log`
2. Verify environment variables are set
3. Ensure S3 configuration is correct
4. Test S3 connection manually

## Support

If you encounter issues:
1. Check logs: `logs/app.log` and database logs
2. Verify schema changes: `\d storage_files` in psql
3. Test S3 connectivity
4. Review error messages carefully

## Additional Notes

- **Zero Downtime**: This migration can be run with zero downtime as it only adds columns with defaults
- **Performance**: Adding columns to large tables might take time; test on a replica first
- **Indexes**: Consider adding indexes on `category` and `organization_id` if you have many files

```sql
-- Optional indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_storage_files_category 
ON storage_files(category);

CREATE INDEX IF NOT EXISTS idx_storage_files_org_category 
ON storage_files(organization_id, category);
```
