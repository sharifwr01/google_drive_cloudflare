# Google Drive File Share

A powerful and secure file sharing application built on Cloudflare Workers that allows you to share files from your Google Drive with a beautiful web interface.

![File Share](https://img.shields.io/badge/Google%20Drive-File%20Share-blue)
![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers-orange)
![License](https://img.shields.io/badge/License-MIT-green)

## 🌟 Features

### 🔐 Authentication & Security
- **Admin Panel** with password protection
- Secure session management with HTTP-only cookies
- Role-based access control for upload/delete operations

### 📁 File Management
- **Browse** files and folders with intuitive navigation
- **Upload** multiple files with drag & drop support
- **Download** files directly or via shareable links
- **Delete** files (admin only)
- **Breadcrumb navigation** for easy folder traversal

### 👁️ File Preview & Media Support
- **Image Preview**: View images directly in the browser
- **Video Player**: Stream videos with native HTML5 player
- **Audio Player**: Listen to audio files in-browser
- **File Type Icons**: Beautiful Font Awesome icons for all file types
- **Unsupported Files**: Graceful fallback for non-previewable files

### 📱 User Experience
- **Responsive Design** works on desktop and mobile
- **File Size Formatting** (KB, MB, GB, TB)
- **Copy Shareable Links** with one click
- **Loading States** and error handling
- **Empty State** handling for better UX

# Public Google Drive File Sharing Setup Guide

## 📋 এই System কি করে?

এটি একটি **Public File Sharing Platform** যেখানে:
- ✅ যে কেউ files browse এবং download করতে পারবে
- ✅ Direct link দিয়ে file access করা যাবে (যেমন: `yoursite.workers.dev/folder/file.pdf`)
- ✅ শুধু admin (তুমি) upload/delete করতে পারবে
- ✅ সম্পূর্ণ ফ্রি এবং fast (Cloudflare CDN)

---

## 🎯 প্রয়োজনীয় জিনিস

- Google Account
- Cloudflare Account (ফ্রি)
- 30-45 মিনিট সময়

---

## 🔧 Step 1: Google Cloud Console Setup

### 1.1 Project তৈরি করো

1. যাও: **https://console.cloud.google.com**
2. Login করো
3. উপরে **"Select a project"** > **"NEW PROJECT"**
4. Project name: `Public File Share`
5. **"CREATE"** ক্লিক করো

### 1.2 Google Drive API Enable করো

1. বাম menu > **"APIs & Services"** > **"Library"**
2. Search করো: `Google Drive API`
3. **"Google Drive API"** > **"ENABLE"**

### 1.3 Service Account তৈরি করো

1. বাম menu > **"APIs & Services"** > **"Credentials"**
2. **"+ CREATE CREDENTIALS"** > **"Service Account"**
3. Service account name: `file-share-bot`
4. **"CREATE AND CONTINUE"** > Role: **Editor** > **"CONTINUE"** > **"DONE"**

### 1.4 Service Account Key Download করো

1. Credentials page এ **Service Accounts** section এ যাও
2. তোমার service account এ ক্লিক করো
3. **"KEYS"** tab > **"ADD KEY"** > **"Create new key"**
4. **JSON** select করো > **"CREATE"**
5. একটা JSON file download হবে - **এটা সংরক্ষণ করো!**

### 1.5 Service Account Email নোট করো

JSON file open করো notepad দিয়ে। তুমি দেখবে:

```json
{
  "client_email": "file-share-bot@your-project.iam.gserviceaccount.com",
  "private_key": "-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
}
```

এই দুইটা জিনিস পরে লাগবে।

---

## 📁 Step 2: Google Drive Folder Setup

### 2.1 Folder তৈরি করো

1. **Google Drive** এ যাও: https://drive.google.com
2. **"+ New"** > **"New folder"**
3. Folder name: `Public Files` (বা যেকোনো নাম)
4. **"Create"**

### 2.2 Service Account কে Access দাও

1. Folder এ **right click** > **"Share"**
2. **Service account email** paste করো (যেমন: `file-share-bot@...`)
3. Permission: **Editor**
4. **"Send"** (warning ignore করো)

### 2.3 Folder ID খুঁজে বের করো

1. Folder open করো
2. Browser address bar দেখো:
   ```
   https://drive.google.com/drive/folders/1A2B3C4D5E6F7G8H9I0J
   ```
3. শেষের অংশটা হলো **Folder ID**: `1A2B3C4D5E6F7G8H9I0J`
4. এটা copy করো

---

## ☁️ Step 3: Cloudflare Workers Setup

### 3.1 Account তৈরি করো

1. যাও: **https://dash.cloudflare.com/sign-up**
2. Sign up করো (free)
3. Email verify করো

### 3.2 Worker তৈরি করো

1. বাম menu > **"Workers & Pages"**
2. **"Create application"** > **"Create Worker"**
3. Worker name: `public-files` (lowercase only)
4. **"Deploy"**
5. তোমার URL হবে: `https://public-files.YOUR_USERNAME.workers.dev`

### 3.3 Code Deploy করো

1. **"Edit code"** ক্লিক করো
2. সব default code মুছে দাও
3. আমার দেওয়া worker code সম্পূর্ণটা paste করো

### 3.4 Configuration Update করো

Code এর শুরুতে এই 3টা জিনিস পরিবর্তন করো:

```javascript
const ADMIN_PASSWORD = 'your_secure_password_here';  // তোমার strong password
const ROOT_FOLDER_ID = 'YOUR_FOLDER_ID_HERE';  // Google Drive folder ID
const SERVICE_ACCOUNT = {
  client_email: "file-share-bot@your-project.iam.gserviceaccount.com",  // JSON থেকে
  private_key: "-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"  // JSON থেকে
};
```

**উদাহরণ:**
```javascript
const ADMIN_PASSWORD = 'MyStr0ngP@ss2024!';
const ROOT_FOLDER_ID = '1A2B3C4D5E6F7G8H9I0J';
const SERVICE_ACCOUNT = {
  client_email: "file-share-bot@myproject.iam.gserviceaccount.com",
  private_key: "-----BEGIN PRIVATE KEY-----\nMIIEvQIBADANB...full key here...\n-----END PRIVATE KEY-----\n"
};
```

⚠️ **গুরুত্বপূর্ণ:** `private_key` তে `\n` characters থাকবে, সেগুলো রাখতে হবে!

### 3.5 Save and Deploy

1. **"Save and Deploy"** ক্লিক করো
2. কয়েক সেকেন্ড অপেক্ষা করো
3. Success message দেখলে done!

---

## 🗄️ Step 4: KV Storage Setup (Optional কিন্তু Recommended)

KV storage token cache করে রাখে যাতে প্রতিবার API call করতে না হয়।

### 4.1 KV Namespace তৈরি করো

1. Cloudflare dashboard > **"Workers & Pages"** > বাম menu > **"KV"**
2. **"Create a namespace"**
3. Namespace name: `FILE_TOKENS`
4. **"Add"**

### 4.2 Worker এর সাথে Bind করো

1. **"Workers & Pages"** > তোমার worker select করো
2. **"Settings"** tab > **"Variables"**
3. Scroll down করে **"KV Namespace Bindings"** খুঁজো
4. **"Add binding"**
5. Variable name: `FILE_TOKENS`
6. KV namespace: `FILE_TOKENS` select করো
7. **"Save"**

---

## 🧪 Step 5: Testing

### 5.1 Basic Test

1. তোমার worker URL এ যাও: `https://public-files.YOUR_USERNAME.workers.dev`
2. Files দেখা যাচ্ছে কিনা check করো

### 5.2 Admin Login Test

1. উপরে **"Admin"** button ক্লিক করো
2. তোমার password দাও (যেটা code এ set করেছিলে)
3. Login হলে **"Logout"** button দেখবে

### 5.3 Upload Test

1. Admin login করো
2. **"Choose Files"** ক্লিক করো
3. একটা ছোট file (1-5 MB) select করো
4. Upload complete হলে file list এ দেখা যাবে

### 5.4 Download Test

1. যেকোনো file এর **Download** button ক্লিক করো
2. File download হবে

### 5.5 Direct Link Test

1. যেকোনো file এর **🔗** button ক্লিক করো
2. Link copy হবে (যেমন: `https://yoursite.workers.dev/filename.pdf`)
3. Incognito window open করো
4. সেই link paste করো
5. File সরাসরি download হবে

---

## 🎯 Features এবং ব্যবহার

### Direct File Access

**Root এ file:**
```
File: document.pdf
Link: https://yoursite.workers.dev/document.pdf
```

**Folder এর ভিতরে:**
```
Folder: firmware
File: update.zip
Link: https://yoursite.workers.dev/firmware/update.zip
```

**Multiple folders:**
```
Path: docs/2024/report.pdf
Link: https://yoursite.workers.dev/docs/2024/report.pdf
```

### Public Sharing

যেকোনো file এর link যে কাউকে share করতে পারবে:
- WhatsApp, Facebook, Email anywhere
- কোনো Google account লাগবে না
- Direct download হবে fast speed এ

### Admin Features

শুধু তুমি (admin login করে):
- Files upload করতে পারবে
- Files delete করতে পারবে
- Folders navigate করতে পারবে

---

## ❌ সমস্যা সমাধান

### সমস্যা ১: "Token error" বা API fails

**সমাধান:**
- Service account email সঠিক আছে কিনা check করো
- Private key পুরোটা copy হয়েছে কিনা verify করো
- Google Drive folder এ service account কে Editor permission দিয়েছো কিনা দেখো

### সমস্যা ২: Files দেখা যাচ্ছে না

**সমাধান:**
- Folder ID সঠিক আছে কিনা check করো
- Browser console open করো (F12) error দেখো
- Service account কে folder access দিয়েছো কিনা verify করো

### সমস্যা ৩: Admin login কাজ করছে না

**সমাধান:**
- Password সঠিক দিচ্ছো কিনা check করো
- Browser cookies enable আছে কিনা দেখো
- Incognito mode এ try করো

### সমস্যা ৪: Upload fail করছে

**সমাধান:**
- File size 100MB এর কম কিনা check করো
- Admin login করা আছে কিনা verify করো
- Service account এর Editor permission আছে কিনা দেখো

### সমস্যা ৫: Direct link কাজ করছে না

**সমাধান:**
- File name সঠিকভাবে URL encode হয়েছে কিনা check করো
- File টা সঠিক folder এ আছে কিনা verify করো
- Space বা special characters থাকলে automatic encode হবে

---

## 🔒 Security Best Practices

### 1. Strong Password ব্যবহার করো

```javascript
// ❌ খারাপ
const ADMIN_PASSWORD = '123456';

// ✅ ভালো
const ADMIN_PASSWORD = 'MyV3ry$tr0ng#P@ss2024!';
```

### 2. Service Account Credentials সুরক্ষিত রাখো

- ❌ GitHub এ push করো না
- ❌ Public করো না
- ✅ শুধু Cloudflare Workers code এ রাখো

### 3. Regular Monitoring

- মাসে একবার Google Cloud Console check করো
- API usage monitor করো
- Unexpected files upload হয়েছে কিনা দেখো

---

## 📊 Limits

### Cloudflare Workers Free Plan:
- 100,000 requests/day
- 100MB file size limit
- যথেষ্ট personal/small business use এর জন্য

### Google Drive Free:
- 15 GB storage
- Service account এর own quota আছে

---

## 🚀 Advanced Tips

### Custom Domain Setup

যদি তোমার নিজের domain থাকে (যেমন: files.yourdomain.com):

1. Cloudflare এ domain add করো
2. Worker Settings > Triggers > **Custom Domains**
3. **"Add Custom Domain"** ক্লিক করো
4. তোমার subdomain দাও (files.yourdomain.com)
5. Automatic DNS configure হবে

### Multiple Folders

বিভিন্ন type এর content এর জন্য আলাদা folders:
```
Root Folder
├── documents/
├── images/
├── software/
└── archives/
```

Direct links:
- `yoursite.workers.dev/documents/report.pdf`
- `yoursite.workers.dev/images/photo.jpg`
- `yoursite.workers.dev/software/app.exe`

---

## ✅ Final Checklist

Setup complete হয়েছে কিনা:

- ✅ Google Cloud project তৈরি
- ✅ Drive API enable করা
- ✅ Service account তৈরি এবং key download
- ✅ Google Drive folder তৈরি এবং share করা
- ✅ Folder ID পাওয়া
- ✅ Cloudflare worker তৈরি
- ✅ Code deploy এবং config update করা
- ✅ KV storage setup (optional)
- ✅ Admin login test করা
- ✅ Upload/Download test করা
- ✅ Direct link test করা

---

## 🎉 সম্পন্ন!

এখন তোমার নিজের **Public File Sharing Platform** ready! 

### এখন কি করতে পারবে:

✅ যেকোনো file upload করো (admin login করে)
✅ Direct link generate হবে automatically
✅ যে কাউকে link share করো - সরাসরি download হবে
✅ Folder organization maintain করো
✅ Fast download speeds (Cloudflare CDN)
✅ কোনো server maintenance লাগবে না

### শেয়ার করো:

তোমার worker URL এখন share করতে পারো:
- Social media posts
- WhatsApp groups
- Email newsletters
- Website links

**Happy File Sharing! 🚀**
