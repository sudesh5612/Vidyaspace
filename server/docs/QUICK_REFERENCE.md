# Storage API - Quick Reference

## 🚀 Quick Start

### Upload an Image (UI)
```typescript
// 1. Install/Create the service
import { StorageAPIService } from '@/services/storage';

// 2. Upload image
const handleUpload = async (file: File) => {
  try {
    const result = await StorageAPIService.uploadImage(file);
    console.log('Image URL:', result.url);
    // Use result.url in your UI
  } catch (error) {
    console.error('Upload failed:', error);
  }
};
```

### Display Image
```tsx
<img src={imageUrl} alt="Question" />
```

That's it! The URL works directly.

---

## 📋 API Endpoints Cheat Sheet

```bash
# Upload image
POST /api/storage/images/upload
Body: FormData with 'image' field

# Upload any file
POST /api/storage/upload
Body: FormData with 'file' field

# Get file metadata
GET /api/storage/:id

# Serve image (proxy)
GET /api/storage/images/:id

# List files
GET /api/storage?category=images

# Delete file
DELETE /api/storage/:id
```

---

## ✅ Validation Rules

- **File Types:** JPEG, JPG, PNG, GIF, WEBP
- **Max Size:** 5MB
- **Max Images per Question:** 5

---

## 🔑 Authentication

All endpoints require Clerk authentication:

```typescript
headers: {
  'Authorization': `Bearer ${token}`
}
```

---

## 🐛 Quick Debugging

### Upload Not Working?
1. Check file size < 5MB
2. Check file type is image/*
3. Check auth token is valid
4. Check CORS settings

### Image Not Displaying?
1. Check URL is correct
2. Check S3 bucket is public-read
3. Check CORS on S3
4. Check Next.js image domains config

### Database Errors?
1. Run migration: `npm run db:migrate`
2. Check schema has s3_key and category columns
3. Verify DATABASE_URL is correct

---

## 📝 Minimal UI Integration

```typescript
// services/storage.ts
export const uploadQuestionImage = async (file: File): Promise<string> => {
  const formData = new FormData();
  formData.append('image', file);
  
  const res = await fetch('/api/storage/images/upload', {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${await getToken()}` },
    body: formData,
  });
  
  const data = await res.json();
  return data.data.url;
};

// In your component
const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
  const file = e.target.files?.[0];
  if (!file) return;
  
  const url = await uploadQuestionImage(file);
  setImages([...images, url]);
};
```

---

## 🔧 Required Environment Variables

```env
DO_SPACES_ENDPOINT=https://nyc3.digitaloceanspaces.com
DO_SPACES_REGION=nyc3
DO_SPACES_KEY=your_key
DO_SPACES_SECRET=your_secret
DO_SPACES_BUCKET=your-bucket
DO_SPACES_PUBLIC_URL=https://your-bucket.nyc3.digitaloceanspaces.com
```

---

## 🎯 Response Format

### Success (201)
```json
{
  "success": true,
  "message": "Image uploaded successfully",
  "data": {
    "id": "abc-123",
    "url": "https://bucket.digitaloceanspaces.com/...",
    "filename": "image.jpg",
    "size": 245678
  }
}
```

### Error (400/401/500)
```json
{
  "success": false,
  "message": "Error description",
  "data": null
}
```

---

## 🔄 Migration Commands

```bash
# Generate migration
npm run db:generate

# Apply migration
npm run db:migrate

# Rollback (if needed)
npm run db:rollback
```

---

## 📚 Full Documentation

- [STORAGE_API.md](./STORAGE_API.md) - Complete API docs
- [MIGRATION_GUIDE.md](./MIGRATION_GUIDE.md) - Database migration
- [UI_INTEGRATION_EXAMPLE.ts](./UI_INTEGRATION_EXAMPLE.ts) - Full examples
- [STORAGE_IMPLEMENTATION_SUMMARY.md](./STORAGE_IMPLEMENTATION_SUMMARY.md) - Complete overview

---

## ⚡ Performance Tips

1. Use direct S3 URLs (faster)
2. Don't use proxy unless needed
3. Enable caching
4. Compress images before upload
5. Use Next.js Image component with proper config

---

## 🎨 Next.js Config

```javascript
// next.config.js
module.exports = {
  images: {
    remotePatterns: [{
      protocol: 'https',
      hostname: '*.digitaloceanspaces.com',
    }],
  },
};
```

---

## 📞 Testing with cURL

```bash
# Upload
curl -X POST http://localhost:3000/api/storage/images/upload \
  -H "Authorization: Bearer TOKEN" \
  -F "image=@test.jpg"

# Get metadata
curl http://localhost:3000/api/storage/IMAGE_ID \
  -H "Authorization: Bearer TOKEN"

# Delete
curl -X DELETE http://localhost:3000/api/storage/IMAGE_ID \
  -H "Authorization: Bearer TOKEN"
```

---

**Need help?** Check the full documentation files in the `/docs` folder.
