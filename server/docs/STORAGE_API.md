# Storage API Documentation

## Overview

The Storage API provides endpoints for uploading, retrieving, and managing images and files for the CbeesTest application. Files are stored in DigitalOcean Spaces (S3-compatible storage) with metadata tracked in the database.

## Key Features

- ✅ Image upload with validation (type, size)
- ✅ Multiple upload methods (direct backend upload or presigned URL)
- ✅ Image serving through API proxy or direct S3 URLs
- ✅ File metadata management
- ✅ Organization-scoped file access
- ✅ File deletion with ownership verification

## API Endpoints

### 1. Upload Image (Recommended for UI)

**POST** `/api/storage/images/upload`

Upload an image file directly through the API. This is the recommended method for uploading question images.

**Headers:**
- `Authorization`: Bearer token from Clerk
- `Content-Type`: multipart/form-data

**Body (FormData):**
- `image`: File (required) - Image file to upload

**Validation:**
- Max file size: 5MB
- Allowed types: JPEG, JPG, PNG, GIF, WEBP

**Response (201):**
```json
{
  "success": true,
  "message": "Image uploaded successfully",
  "data": {
    "id": "uuid-of-file",
    "url": "https://your-bucket.digitaloceanspaces.com/org-id/images/timestamp-filename-hash.jpg",
    "filename": "original-filename.jpg",
    "size": 245678
  }
}
```

**Example Usage (React/TypeScript):**
```typescript
const uploadImage = async (file: File): Promise<string> => {
  const formData = new FormData();
  formData.append('image', file);

  const response = await fetch('/api/storage/images/upload', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${getToken()}`,
    },
    body: formData,
  });

  const result = await response.json();
  if (result.success) {
    return result.data.url; // Use this URL in your UI
  }
  throw new Error(result.message);
};
```

---

### 2. Upload File (Generic)

**POST** `/api/storage/upload`

Upload any type of file through the API.

**Body (FormData):**
- `file`: File (required)

**Response (201):**
```json
{
  "success": true,
  "message": "File uploaded successfully",
  "data": {
    "id": "uuid",
    "filename": "document.pdf",
    "url": "https://...",
    "userId": "user_id",
    "organizationId": "org_id",
    "size": 123456,
    "type": "application/pdf",
    "category": "images",
    "createdAt": "2025-12-18T10:00:00Z",
    "updatedAt": "2025-12-18T10:00:00Z"
  }
}
```

---

### 3. Get Presigned Upload URL (Alternative Method)

**POST** `/api/storage/upload-url`

Generate a presigned URL for direct upload to S3 from the frontend (bypassing the API server).

**Body:**
```json
{
  "fileName": "image.jpg",
  "fileType": "image/jpeg",
  "category": "images"
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "uploadUrl": "https://...presigned-url...",
    "fileKey": "org-id/images/timestamp-filename-hash.jpg",
    "fileUrl": "https://your-bucket.digitaloceanspaces.com/org-id/images/...",
    "expiresIn": 300
  }
}
```

**Usage:**
1. Get presigned URL from API
2. Upload file directly to S3 using the presigned URL (PUT request)
3. Use the `fileUrl` in your application

---

### 4. Serve Image

**GET** `/api/storage/images/:id`

Serve an image through the API proxy. This endpoint streams the image from S3 through the API server.

**Response:**
- Content-Type: image/jpeg (or appropriate image type)
- Content-Disposition: inline
- Cache-Control: public, max-age=31536000

**Example Usage:**
```html
<img src="/api/storage/images/uuid-of-image" alt="Question image" />
```

**Note:** You can use either:
- API proxy URL: `/api/storage/images/:id` (requires auth, goes through API)
- Direct S3 URL: `https://bucket.digitaloceanspaces.com/...` (public, direct from S3)

For public images (like question images), **direct S3 URLs are recommended** for better performance.

---

### 5. Get File Metadata

**GET** `/api/storage/:id`

Get file metadata without downloading the file.

**Response (200):**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "filename": "image.jpg",
    "url": "https://...",
    "size": 123456,
    "type": "image/jpeg",
    "category": "images",
    "createdAt": "2025-12-18T10:00:00Z"
  }
}
```

---

### 6. Get Organization Files

**GET** `/api/storage?category=images`

Get all files for the authenticated user's organization, optionally filtered by category.

**Query Parameters:**
- `category` (optional): Filter by category (e.g., 'images', 'documents')

**Response (200):**
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "filename": "image1.jpg",
      "url": "https://...",
      "size": 123456,
      "type": "image/jpeg",
      "category": "images",
      "createdAt": "2025-12-18T10:00:00Z"
    }
  ]
}
```

---

### 7. Delete File

**DELETE** `/api/storage/:id`

Delete a file from storage. Only the file owner can delete their files.

**Response (200):**
```json
{
  "success": true,
  "message": "File deleted successfully",
  "data": null
}
```

---

## UI Integration Guide

### Updating Question Image Upload

Here's how to update your UI code to work with the new storage API:

#### 1. Create Storage API Service

```typescript
// services/StorageAPIService.ts

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

export const StorageAPIService = {
  /**
   * Upload an image file
   */
  uploadImage: async (file: File): Promise<string> => {
    const formData = new FormData();
    formData.append('image', file);

    const response = await fetch(`${API_BASE_URL}/api/storage/images/upload`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${await getToken()}`, // Get token from Clerk
      },
      body: formData,
    });

    const result = await response.json();
    
    if (!response.ok || !result.success) {
      throw new Error(result.message || 'Failed to upload image');
    }

    // Return the public URL
    return result.data.url;
  },

  /**
   * Delete an image
   */
  deleteImage: async (fileId: string): Promise<void> => {
    const response = await fetch(`${API_BASE_URL}/api/storage/${fileId}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${await getToken()}`,
      },
    });

    const result = await response.json();
    
    if (!response.ok || !result.success) {
      throw new Error(result.message || 'Failed to delete image');
    }
  },
};
```

#### 2. Update Image Upload Handler

```typescript
// In your form component

const handleImageUpload = async (questionIndex: number, file: File) => {
  try {
    // Upload image to storage API
    const fileUrl = await StorageAPIService.uploadImage(file);

    const updatedQuestions = [...formData.questions];
    const currentImages = updatedQuestions[questionIndex].images || [];

    // Add the uploaded file URL to question images
    updatedQuestions[questionIndex].images = [...currentImages, fileUrl];

    setFormData((prev) => ({ ...prev, questions: updatedQuestions }));
  } catch (err) {
    console.error("Image upload error:", err);
    throw err; // Let ImageGallery handle the error toast
  }
};
```

#### 3. Display Images in UI

Since the API returns public S3 URLs, you can use them directly in your image components:

```typescript
// In ImageGallery component

<Image
  src={imageUrl} // Direct S3 URL from API
  alt={`Image ${index + 1}`}
  fill
  sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
  className="object-cover"
  unoptimized // If using Next.js Image with external URLs
/>
```

#### 4. Update Image URLs Configuration (Next.js)

If using Next.js, add your S3 domain to the allowed image domains:

```javascript
// next.config.js

module.exports = {
  images: {
    domains: ['your-bucket.digitaloceanspaces.com'],
    // Or use remotePatterns for more control
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '*.digitaloceanspaces.com',
        pathname: '/**',
      },
    ],
  },
};
```

#### 5. Handle Image Removal (Optional)

If you want to delete images from storage when removing them from questions:

```typescript
const removeQuestionImage = async (questionIndex: number, imageIndex: number) => {
  const updatedQuestions = [...formData.questions];
  const imageUrl = updatedQuestions[questionIndex].images?.[imageIndex];
  
  try {
    // Extract file ID from URL if you stored it
    // Or just remove from array if you don't want to delete from storage
    updatedQuestions[questionIndex].images = updatedQuestions[
      questionIndex
    ].images?.filter((_, i) => i !== imageIndex);

    setFormData({ ...formData, questions: updatedQuestions });
  } catch (err) {
    console.error("Error removing image:", err);
    throw err;
  }
};
```

---

## Database Migration

To apply the schema changes, generate and run a migration:

```bash
# Generate migration
npm run db:generate

# Run migration
npm run db:migrate
```

The migration will add these columns to the `storage_files` table:
- `s3_key` (text, not null) - The S3 object key
- `category` (varchar, default 'images') - File category

---

## Error Handling

The API returns consistent error responses:

```json
{
  "success": false,
  "message": "Error description",
  "data": null
}
```

Common error scenarios:
- **400**: Invalid file type, file too large, missing file
- **401**: Unauthorized (missing or invalid token)
- **404**: File not found
- **500**: Server error

---

## Best Practices

1. **Use direct S3 URLs**: For public images, use the S3 URL directly in your UI for better performance
2. **Store URLs, not file IDs**: In your database, store the full S3 URL in question images array
3. **Validate on frontend**: Check file size and type before uploading
4. **Handle errors gracefully**: Show user-friendly error messages
5. **Use proper CORS**: Ensure your frontend domain is allowed in CORS settings
6. **Cache images**: S3 URLs are cached with 1-year max-age

---

## Example: Complete Upload Flow

```typescript
// 1. User selects image
const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
  const file = event.target.files?.[0];
  if (!file) return;

  // 2. Validate on frontend
  if (!file.type.startsWith('image/')) {
    toast.error('Please select an image file');
    return;
  }

  if (file.size > 5 * 1024 * 1024) {
    toast.error('Image must be less than 5MB');
    return;
  }

  try {
    // 3. Upload to API
    setUploading(true);
    const imageUrl = await StorageAPIService.uploadImage(file);

    // 4. Save URL to form state
    updateQuestionImage(questionIndex, imageUrl);

    toast.success('Image uploaded successfully');
  } catch (error) {
    toast.error('Failed to upload image');
  } finally {
    setUploading(false);
  }
};
```

---

## Environment Variables

Ensure these are configured in your `.env`:

```env
# DigitalOcean Spaces Configuration
DO_SPACES_ENDPOINT=https://nyc3.digitaloceanspaces.com
DO_SPACES_REGION=nyc3
DO_SPACES_KEY=your_access_key
DO_SPACES_SECRET=your_secret_key
DO_SPACES_BUCKET=your-bucket-name
DO_SPACES_PUBLIC_URL=https://your-bucket.nyc3.digitaloceanspaces.com
```

---

## Testing

Test the upload endpoint:

```bash
curl -X POST http://localhost:3000/api/storage/images/upload \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "image=@/path/to/image.jpg"
```

Response should include the file URL that can be used directly in your UI.
