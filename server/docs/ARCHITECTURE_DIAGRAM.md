# Storage System Architecture

## System Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                          CLIENT (Browser/UI)                        │
│                                                                     │
│  ┌─────────────────┐     ┌─────────────────┐     ┌──────────────┐│
│  │  Image Gallery  │────▶│  Upload Handler │────▶│Storage Service││
│  │   Component     │◀────│                 │◀────│               ││
│  └─────────────────┘     └─────────────────┘     └──────────────┘│
│           │                       │                       │        │
│           │                       │                       │        │
│           │ Display               │ FormData              │ API    │
│           │ <img src="...">       │ POST /upload          │ Call   │
└───────────┼───────────────────────┼───────────────────────┼────────┘
            │                       │                       │
            │                       ▼                       ▼
            │              ┌─────────────────────────────────────┐
            │              │         API SERVER (Node.js)        │
            │              │                                     │
            │              │  ┌──────────┐   ┌───────────────┐ │
            │              │  │  Routes  │──▶│  Controller   │ │
            │              │  └──────────┘   └───────────────┘ │
            │              │         │               │          │
            │              │         ▼               ▼          │
            │              │  ┌───────────┐   ┌───────────┐   │
            │              │  │  Multer   │   │  Service  │   │
            │              │  │(Parse File)   │(Business  │   │
            │              │  └───────────┘   │  Logic)   │   │
            │              │         │        └───────────┘   │
            │              │         │               │         │
            │              │         └───────┬───────┘         │
            │              │                 │                 │
            │              │                 ▼                 │
            │              │         ┌───────────────┐        │
            │              │         │  Repository   │        │
            │              │         │(DB Operations)│        │
            │              │         └───────────────┘        │
            │              │                 │                 │
            │              └─────────────────┼─────────────────┘
            │                                │
            │                    ┌───────────┴──────────┐
            │                    │                      │
            │                    ▼                      ▼
            │           ┌─────────────────┐   ┌─────────────────┐
            │           │   PostgreSQL    │   │ DigitalOcean    │
            │           │   (Metadata)    │   │ Spaces (S3)     │
            │           │                 │   │  (Files/CDN)    │
            │           │ • File ID       │   │ • Actual Images │
            │           │ • URL           │   │ • Public URLs   │
            │           │ • Size          │   │ • CDN Delivery  │
            └──────────▶│ • Type          │   └─────────────────┘
               Display  │ • Organization  │            ▲
              Image via │ • User          │            │
              Public URL│ • s3_key        │            │
                        │ • category      │   Upload File Bytes
                        └─────────────────┘            │
                                                       │
                                              ┌────────┴────────┐
                                              │   S3 Client     │
                                              │  (@aws-sdk)     │
                                              └─────────────────┘
```

## Data Flow

### 1. Upload Flow

```
User Action
    │
    ├─▶ [1] User selects image file
    │
    ▼
Frontend Validation
    │
    ├─▶ [2] Check file type (image/*)
    ├─▶ [3] Check file size (< 5MB)
    │
    ▼
API Request
    │
    ├─▶ [4] Create FormData with file
    ├─▶ [5] POST /api/storage/images/upload
    ├─▶ [6] Include Authorization header
    │
    ▼
API Server - Routes Layer
    │
    ├─▶ [7] requireAuth() middleware
    ├─▶ [8] syncUserWithOrg() middleware
    ├─▶ [9] multer.single('image') - Parse file
    ├─▶ [10] storageController.uploadImage()
    │
    ▼
API Server - Controller Layer
    │
    ├─▶ [11] Validate user & organization
    ├─▶ [12] Check file exists
    ├─▶ [13] Call storageService.uploadImage()
    │
    ▼
API Server - Service Layer
    │
    ├─▶ [14] validateImageFile() - Backend validation
    ├─▶ [15] generateKey() - Create unique S3 key
    ├─▶ [16] Upload to S3 (PutObjectCommand)
    │   │
    │   └─▶ DigitalOcean Spaces
    │       └─▶ File stored with public-read ACL
    │
    ├─▶ [17] Call storageRepository.createFile()
    │
    ▼
API Server - Repository Layer
    │
    ├─▶ [18] Insert record into PostgreSQL
    │   │
    │   └─▶ Database Record:
    │       {
    │         id: "uuid",
    │         filename: "image.jpg",
    │         s3Key: "org/images/timestamp-file.jpg",
    │         url: "https://bucket.../org/images/...",
    │         size: 245678,
    │         type: "image/jpeg",
    │         category: "images",
    │         userId: "user_123",
    │         organizationId: "org_456"
    │       }
    │
    ▼
API Response
    │
    ├─▶ [19] Return success response with file URL
    │
    ▼
Frontend Update
    │
    ├─▶ [20] Add URL to question.images array
    ├─▶ [21] Display image using URL
    │
    ▼
Image Display
    │
    └─▶ [22] <img src="https://bucket.../file.jpg" />
            └─▶ Loads directly from DigitalOcean CDN
```

### 2. Display Flow

```
Render Question
    │
    ├─▶ [1] Question object loaded from database
    │       question.images = [
    │         "https://bucket.digitaloceanspaces.com/org/images/file1.jpg",
    │         "https://bucket.digitaloceanspaces.com/org/images/file2.jpg"
    │       ]
    │
    ▼
Render Image Components
    │
    ├─▶ [2] Map through images array
    │
    ▼
Display Each Image
    │
    ├─▶ [3] <img src={imageUrl} />
    │       │
    │       └─▶ Browser makes HTTP GET request
    │           │
    │           ├─▶ Direct to DigitalOcean Spaces
    │           │   (No API server involved)
    │           │
    │           └─▶ CDN delivers image
    │               └─▶ Cached for fast delivery
    │
    └─▶ [4] Image displayed to user
```

### 3. Delete Flow

```
User Action
    │
    ├─▶ [1] User clicks delete button
    │
    ▼
API Request
    │
    ├─▶ [2] DELETE /api/storage/:fileId
    ├─▶ [3] Include Authorization header
    │
    ▼
API Server
    │
    ├─▶ [4] Authenticate user
    ├─▶ [5] Get file from database
    ├─▶ [6] Verify user owns file
    │
    ▼
Delete from S3
    │
    ├─▶ [7] Send DeleteObjectCommand to S3
    │
    ▼
Delete from Database
    │
    ├─▶ [8] Remove record from PostgreSQL
    │
    ▼
Return Success
    │
    └─▶ [9] Update UI, remove from display
```

## Component Interaction

```
┌────────────────────────────────────────────────────────────┐
│                      QUESTION FORM                         │
│                                                            │
│  Question Text: [___________________________]              │
│                                                            │
│  Images:                                                   │
│  ┌─────────────────────────────────────────────────────┐ │
│  │              IMAGE GALLERY COMPONENT                │ │
│  │                                                     │ │
│  │  ┌────────┐  ┌────────┐  ┌────────┐  ┌────────┐  │ │
│  │  │ Image1 │  │ Image2 │  │ Image3 │  │  [+]   │  │ │
│  │  │   [x]  │  │   [x]  │  │   [x]  │  │ Upload │  │ │
│  │  └────────┘  └────────┘  └────────┘  └────────┘  │ │
│  │      │            │            │           │      │ │
│  │      │            │            │           │      │ │
│  │   S3 URL      S3 URL      S3 URL    File Input  │ │
│  │                                                     │ │
│  └─────────────────────────────────────────────────────┘ │
│                          │                                │
└──────────────────────────┼────────────────────────────────┘
                           │
                           ▼
                  ┌─────────────────┐
                  │ Storage Service │
                  └─────────────────┘
                           │
                           ▼
                      API Server
```

## Database Schema

```
┌─────────────────────────────────────────────────────────────┐
│                      storage_files                          │
├─────────────────────────────────────────────────────────────┤
│ id                 │ text (PK)      │ UUID                  │
│ filename           │ varchar(255)   │ "image.jpg"           │
│ s3_key             │ text           │ "org/images/..."      │
│ url                │ text           │ "https://bucket/..."  │
│ user_id            │ text           │ "user_123"            │
│ organization_id    │ text           │ "org_456"             │
│ size               │ integer        │ 245678                │
│ type               │ varchar(50)    │ "image/jpeg"          │
│ category           │ varchar(50)    │ "images"              │
│ created_at         │ timestamp      │ 2025-12-18 10:00:00   │
│ updated_at         │ timestamp      │ 2025-12-18 10:00:00   │
└─────────────────────────────────────────────────────────────┘
                           │
                           │ Foreign Key (conceptual)
                           ▼
┌─────────────────────────────────────────────────────────────┐
│                         questions                           │
├─────────────────────────────────────────────────────────────┤
│ id                 │ text (PK)      │                       │
│ text               │ text           │ "What is...?"         │
│ images             │ text[]         │ [                     │
│                    │                │   "https://...",      │
│                    │                │   "https://..."       │
│                    │                │ ]                     │
└─────────────────────────────────────────────────────────────┘
```

## File Organization in S3

```
your-bucket/
├── org_123/
│   ├── images/
│   │   ├── 1734520800-question-abc123.jpg
│   │   ├── 1734520801-question-def456.png
│   │   └── 1734520802-question-ghi789.webp
│   ├── documents/
│   │   └── (future use)
│   └── videos/
│       └── (future use)
├── org_456/
│   └── images/
│       └── 1734520900-question-xyz999.jpg
└── ...
```

## Security Layers

```
Request Flow with Security Checks:

1. Browser Request
       │
       ▼
2. [CORS Check]
       │ ✓ Origin allowed?
       ▼
3. [Rate Limiter]
       │ ✓ Not exceeding limits?
       ▼
4. [Clerk Auth]
       │ ✓ Valid JWT token?
       ▼
5. [Org Sync]
       │ ✓ User belongs to org?
       ▼
6. [File Validation]
       │ ✓ Type: image/*
       │ ✓ Size: < 5MB
       ▼
7. [Upload to S3]
       │ ✓ ACL: public-read
       ▼
8. [Save to DB]
       │ ✓ With user_id & org_id
       ▼
9. Return URL
```

## Technology Stack

```
┌──────────────────────────────────────────────────────┐
│                   FRONTEND (UI)                      │
│  • React / Next.js                                   │
│  • TypeScript                                        │
│  • Image Upload Component                           │
│  • Form Management                                   │
└──────────────────────────────────────────────────────┘
                        │
                        ▼ HTTPS/REST API
┌──────────────────────────────────────────────────────┐
│                  BACKEND (API)                       │
│  • Node.js / Express                                 │
│  • TypeScript                                        │
│  • Clerk (Authentication)                            │
│  • Multer (File Upload)                              │
│  • Drizzle ORM                                       │
└──────────────────────────────────────────────────────┘
                        │
         ┌──────────────┴──────────────┐
         │                             │
         ▼                             ▼
┌─────────────────┐         ┌──────────────────────┐
│   PostgreSQL    │         │  DigitalOcean Spaces │
│                 │         │        (S3 API)      │
│  • File Metadata│         │  • AWS SDK v3        │
│  • Drizzle ORM  │         │  • Public URLs       │
│  • Migrations   │         │  • CDN Delivery      │
└─────────────────┘         └──────────────────────┘
```

---

## Legend

```
┌────────┐
│ Box    │   = Component / System
└────────┘

   │
   │         = Data Flow / Connection
   ▼

──▶         = Direction of Flow

[Check]     = Validation / Security Check

✓           = Success / Passed
```

---

This architecture ensures:
- ✅ Scalable file storage
- ✅ Fast image delivery via CDN
- ✅ Secure with multiple validation layers
- ✅ Organization-scoped access
- ✅ Clean separation of concerns
- ✅ Easy to maintain and extend
