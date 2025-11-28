// Public Google Drive File Sharing via Cloudflare Workers
// ========== CONFIGURATION ==========
const ADMIN_PASSWORD = 'your_secure_password_here';
const ROOT_FOLDER_ID = 'YOUR_FOLDER_ID_HERE';
const SERVICE_ACCOUNT = {
  client_email: "your-service-account@your-project.iam.gserviceaccount.com",
  private_key: "-----BEGIN PRIVATE KEY-----\nYOUR_PRIVATE_KEY_HERE\n-----END PRIVATE KEY-----\n"
};

addEventListener('fetch', event => {
  event.respondWith(handleRequest(event.request));
});

async function handleRequest(request) {
  const url = new URL(request.url);
  const path = url.pathname;
  const isAdmin = await checkAdminAuth(request);
  
  if (path === '/' || path === '') return handleHome(isAdmin);
  if (path === '/list') return handleList(url.searchParams.get('folderId'));
  if (path === '/download') return handleDownload(url.searchParams.get('fileId'));
  if (path === '/view') return handleView(url.searchParams.get('fileId'));
  if (path === '/admin') return handleAdminLogin();
  if (path === '/admin-auth' && request.method === 'POST') return handleAdminAuth(request);
  if (path === '/logout') return handleLogout();
  
  if (path === '/upload' && request.method === 'POST') {
    if (!isAdmin) return new Response('Unauthorized', { status: 401 });
    return handleUpload(request, url.searchParams.get('folderId'));
  }
  if (path === '/delete' && request.method === 'POST') {
    if (!isAdmin) return new Response('Unauthorized', { status: 401 });
    return handleDelete(url.searchParams.get('fileId'));
  }
  
  // Direct file access by path
  if (path !== '/' && !path.startsWith('/admin') && !path.startsWith('/list') && 
      !path.startsWith('/download') && !path.startsWith('/upload') && !path.startsWith('/delete') && 
      !path.startsWith('/logout') && !path.startsWith('/view')) {
    return handlePathDownload(path);
  }

  return new Response('Not Found', { status: 404 });
}

async function checkAdminAuth(request) {
  const cookie = request.headers.get('Cookie');
  if (!cookie) return false;
  const match = cookie.match(/admin_auth=([^;]+)/);
  return match ? match[1] === btoa(ADMIN_PASSWORD) : false;
}

async function handleAdminAuth(request) {
  const body = await request.json();
  if (body.password === ADMIN_PASSWORD) {
    return new Response('OK', {
      headers: {'Set-Cookie': `admin_auth=${btoa(ADMIN_PASSWORD)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=86400`}
    });
  }
  return new Response('Invalid password', { status: 401 });
}

function handleLogout() {
  return new Response('Logged out', {
    status: 302,
    headers: {'Location': '/', 'Set-Cookie': 'admin_auth=; Path=/; Max-Age=0'}
  });
}

function handleAdminLogin() {
  return new Response(`<!DOCTYPE html><html><head><title>Admin Login</title><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>*{margin:0;padding:0;box-sizing:border-box}body{font-family:sans-serif;background:linear-gradient(135deg,#667eea,#764ba2);min-height:100vh;display:flex;align-items:center;justify-content:center}.box{background:#fff;padding:40px;border-radius:15px;max-width:400px;width:100%}h2{margin-bottom:20px;text-align:center}input{width:100%;padding:12px;margin:10px 0;border:2px solid #ddd;border-radius:8px}button{width:100%;padding:12px;background:#4285f4;color:#fff;border:none;border-radius:8px;cursor:pointer;margin-top:10px}button:hover{background:#357ae8}.back{text-align:center;margin-top:20px}.back a{color:#4285f4;text-decoration:none}</style></head><body><div class="box"><h2>🔐 Admin Login</h2><form id="f"><input type="password" id="p" placeholder="Enter password" required><button type="submit">Login</button></form><div class="back"><a href="/">← Back</a></div></div><script>document.getElementById('f').onsubmit=async e=>{e.preventDefault();const r=await fetch('/admin-auth',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({password:document.getElementById('p').value})});r.ok?window.location.href='/':alert('Wrong password!')}</script></body></html>`, {
    headers: { 'Content-Type': 'text/html; charset=utf-8' }
  });
}

function handleHome(isAdmin) {
  return new Response(`<!DOCTYPE html>
<html>
<head>
  <title>File Share</title>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
  <style>
    *{margin:0;padding:0;box-sizing:border-box}
    body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;background:#f5f5f5;color:#333}
    .header{background:#fff;padding:20px;box-shadow:0 2px 4px rgba(0,0,0,.1);display:flex;justify-content:space-between;align-items:center}
    .title{font-size:32px;font-weight:700;color:#1a3a52}
    .title span{color:#5c7a92}
    .header-btns{display:flex;gap:10px}
    .btn{padding:10px 20px;border:none;border-radius:5px;cursor:pointer;font-size:14px;font-weight:500;text-decoration:none;display:inline-block}
    .btn-admin{background:#d1d5db;color:#4b5563}
    .btn-admin:hover{background:#c0c4cc}
    .btn-logout{background:#475569;color:#fff}
    .btn-logout:hover{background:#334155}
    .container{max-width:1200px;margin:20px auto;padding:0 20px}
    .card{background:#fff;border-radius:8px;box-shadow:0 1px 3px rgba(0,0,0,.1);padding:20px;margin-bottom:20px}
    .card-title{font-size:18px;font-weight:600;margin-bottom:15px;display:flex;align-items:center;gap:8px}
    .upload-zone{border:2px dashed #cbd5e1;border-radius:8px;padding:40px;text-align:center;margin:20px 0}
    .upload-zone h3{font-size:20px;margin-bottom:10px}
    .upload-zone p{color:#64748b;margin-bottom:20px}
    .btn-choose{background:#64748b;color:#fff;padding:12px 24px;border-radius:5px;border:none;cursor:pointer;font-size:14px}
    .btn-choose:hover{background:#475569}
    input[type="file"]{display:none}
    .table-container{overflow-x:auto}
    .table{width:100%;border-collapse:collapse}
    .table th{background:#f8fafc;padding:12px;text-align:left;font-weight:600;font-size:14px;color:#64748b;border-bottom:2px solid #e2e8f0}
    .table td{padding:16px 12px;border-bottom:1px solid #e2e8f0;vertical-align:middle}
    .file-icon{font-size:28px;margin-right:10px;width:32px;text-align:center}
    .file-info{display:flex;align-items:center}
    .file-name{font-weight:500;font-size:14px;color:#1e293b}
    .file-actions{display:flex;gap:8px;white-space:nowrap}
    .btn-download{background:#22c55e;color:#fff;padding:8px 16px;border-radius:5px;border:none;cursor:pointer;font-size:13px;text-decoration:none;display:inline-flex;align-items:center;gap:5px;white-space:nowrap}
    .btn-download:hover{background:#16a34a}
    .btn-copy{background:#f97316;color:#fff;padding:8px 12px;border-radius:5px;border:none;cursor:pointer;font-size:13px;display:inline-flex;align-items:center;gap:4px}
    .btn-copy:hover{background:#ea580c}
    .btn-delete{background:#ef4444;color:#fff;padding:8px 16px;border-radius:5px;border:none;cursor:pointer;font-size:13px;display:inline-flex;align-items:center;gap:4px}
    .btn-delete:hover{background:#dc2626}
    .btn-open{background:#3b82f6;color:#fff;padding:8px 16px;border-radius:5px;border:none;cursor:pointer;font-size:13px;display:inline-flex;align-items:center;gap:4px}
    .btn-open:hover{background:#2563eb}
    .btn-view{background:#8b5cf6;color:#fff;padding:8px 16px;border-radius:5px;border:none;cursor:pointer;font-size:13px;display:inline-flex;align-items:center;gap:4px;text-decoration:none}
    .btn-view:hover{background:#7c3aed}
    .empty{text-align:center;padding:60px 20px;color:#94a3b8}
    .empty-icon{font-size:64px;margin-bottom:15px}
    .loading{text-align:center;padding:40px;color:#64748b}
    .breadcrumb{padding:15px 0;display:flex;align-items:center;flex-wrap:wrap;gap:5px}
    .bc-item{color:#3b82f6;cursor:pointer;font-size:14px;padding:5px 10px;border-radius:4px}
    .bc-item:hover{background:#eff6ff;text-decoration:underline}
    .bc-sep{color:#94a3b8;margin:0 5px}
    .btn-text{display:inline}
    
    /* File viewer styles */
    .viewer-container{max-width:1000px;margin:20px auto;padding:0 20px}
    .viewer-header{display:flex;justify-content:space-between;align-items:center;margin-bottom:20px;padding-bottom:15px;border-bottom:1px solid #e2e8f0}
    .viewer-title{font-size:24px;font-weight:600}
    .viewer-actions{display:flex;gap:10px}
    .viewer-content{background:#fff;border-radius:8px;box-shadow:0 1px 3px rgba(0,0,0,.1);padding:20px;margin-bottom:20px}
    .media-container{display:flex;justify-content:center;align-items:center;min-height:400px}
    .media-container img{max-width:100%;max-height:70vh;border-radius:8px;box-shadow:0 4px 6px rgba(0,0,0,.1)}
    .media-container video{max-width:100%;max-height:70vh;border-radius:8px;box-shadow:0 4px 6px rgba(0,0,0,.1)}
    .media-container audio{width:100%;max-width:500px}
    .unsupported-file{padding:60px 20px;text-align:center;color:#64748b}
    
    @media(max-width:768px){
      .header{padding:15px}
      .title{font-size:24px}
      .table{font-size:13px}
      .table th:nth-child(3),.table td:nth-child(3){display:none}
      .file-name{font-size:13px;max-width:120px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
      .btn-download,.btn-copy,.btn-delete,.btn-open,.btn-view{padding:8px;min-width:36px;justify-content:center}
      .btn-text{display:none}
      .file-actions{gap:4px}
      .viewer-header{flex-direction:column;align-items:flex-start;gap:15px}
      .viewer-title{font-size:20px}
    }
  </style>
</head>
<body>
  <div class="header">
    <div class="title">File<span>Share</span></div>
    <div class="header-btns">
      ${isAdmin ? '<a href="/logout" class="btn btn-logout"><i class="fas fa-sign-out-alt"></i> Logout</a>' : '<a href="/admin" class="btn btn-admin"><i class="fas fa-user-shield"></i> Admin</a>'}
    </div>
  </div>
  <div class="container">
    ${isAdmin ? '<div class="card"><div class="upload-zone"><h3><i class="fas fa-cloud-upload-alt"></i> Upload Files</h3><p>Drop zone and to drop file here</p><label for="fileInput" class="btn-choose"><i class="fas fa-plus"></i> Choose Files</label><input type="file" id="fileInput" multiple></div></div>' : ''}
    <div class="card">
      <div class="card-title"><i class="fas fa-folder"></i> File Share</div>
      <div class="breadcrumb" id="breadcrumb">
        <span class="bc-item" onclick="load('${ROOT_FOLDER_ID}')"><i class="fas fa-home"></i> Home</span>
      </div>
      <div class="table-container">
        <div id="list"><div class="loading">Loading...</div></div>
      </div>
    </div>
  </div>
  <script>
    const RF='${ROOT_FOLDER_ID}';
    let cid=RF,path=[{id:RF,name:'Home'}];
    const adm=${isAdmin};
    
    ${isAdmin ? "document.getElementById('fileInput').onchange=function(){if(this.files.length>0){up()}};" : ''}
    
    async function load(id=RF){
      cid=id;
      document.getElementById('list').innerHTML='<div class="loading">Loading...</div>';
      try{
        const r=await fetch('/list?folderId='+id),d=await r.json();
        if(d.error){
          document.getElementById('list').innerHTML='<div class="empty"><div class="empty-icon"><i class="fas fa-exclamation-circle"></i></div><p>Error: '+d.error.message+'</p></div>';
          return;
        }
        if(!d.files||!d.files.length){
          document.getElementById('list').innerHTML='<div class="empty"><div class="empty-icon"><i class="fas fa-folder-open"></i></div><p>Empty folder</p></div>';
          return;
        }
        const folders=d.files.filter(f=>f.mimeType==='application/vnd.google-apps.folder'),
              files=d.files.filter(f=>f.mimeType!=='application/vnd.google-apps.folder');
        let h='<table class="table"><thead><tr><th>File</th><th>Name</th><th>Size</th><th></th></tr></thead><tbody>';
        [...folders,...files].forEach(f=>{
          const isFolder=f.mimeType==='application/vnd.google-apps.folder',
                ic=isFolder?'<i class="fas fa-folder"></i>':gi(f.name),
                sz=f.size?fb(f.size):'-',
                fpath=gp()+'/'+encodeURIComponent(f.name);
          
          h+=\`<tr>
            <td><div class="file-info"><span class="file-icon">\${ic}</span></div></td>
            <td><div class="file-name" title="\${eh(f.name)}">\${eh(f.name)}</div></td>
            <td>\${sz}</td>
            <td><div class="file-actions">
              \${isFolder?
                \`<button class="btn-open" onclick="opn('\${f.id}','\${eh(f.name)}')"><i class="fas fa-folder-open"></i><span class="btn-text"> Open</span></button>\`:
                \`<a href="/view?fileId=\${f.id}" class="btn-view"><i class="fas fa-eye"></i><span class="btn-text"> View</span></a>
                 <a href="\${fpath}" class="btn-download" download><i class="fas fa-download"></i><span class="btn-text"> Download</span></a>
                 <button class="btn-copy" onclick="cp('\${fpath}')"><i class="fas fa-link"></i><span class="btn-text"> Copy</span></button>
                 \${adm?\`<button class="btn-delete" onclick="del('\${f.id}','\${eh(f.name)}')"><i class="fas fa-trash"></i><span class="btn-text"> Delete</span></button>\`:''}\`
              }
            </div></td>
          </tr>\`;
        });
        h+='</tbody></table>';
        document.getElementById('list').innerHTML=h;
      }catch(e){
        document.getElementById('list').innerHTML='<div class="empty"><div class="empty-icon"><i class="fas fa-exclamation-circle"></i></div><p>'+e.message+'</p></div>';
      }
    }
    
    function gp(){
      const parts=path.slice(1).map(p=>encodeURIComponent(p.name));
      return parts.length>0?'/'+parts.join('/'):'';
    }
    
    function opn(id,n){
      path.push({id,name:n});
      ubc();
      load(id);
    }
    
    function ubc(){
      let h='';
      path.forEach((f,i)=>{
        if(i>0)h+='<span class="bc-sep">›</span>';
        h+=\`<span class="bc-item" onclick="nav(\${i})">\${i===0?'<i class="fas fa-home"></i> ':''}\${eh(f.name)}</span>\`;
      });
      document.getElementById('breadcrumb').innerHTML=h;
    }
    
    function nav(i){
      path=path.slice(0,i+1);
      ubc();
      load(path[i].id);
    }
    
    async function up(){
      const inp=document.getElementById('fileInput'),fs=inp.files;
      if(!fs.length)return;
      const origZone=document.querySelector('.upload-zone h3').textContent;
      document.querySelector('.upload-zone h3').innerHTML='<i class="fas fa-spinner fa-spin"></i> Uploading...';
      try{
        for(let i=0;i<fs.length;i++){
          const formData=new FormData();
          formData.append('file',fs[i]);
          document.querySelector('.upload-zone h3').innerHTML=\`<i class="fas fa-spinner fa-spin"></i> Uploading \${i+1}/\${fs.length}...\`;
          const r=await fetch('/upload?folderId='+cid,{method:'POST',body:formData});
          if(!r.ok)throw new Error('Failed: '+fs[i].name);
        }
        alert('✅ Upload complete!');
        inp.value='';
        load(cid);
      }catch(e){
        alert('❌ Failed: '+e.message);
      }finally{
        document.querySelector('.upload-zone h3').innerHTML='<i class="fas fa-cloud-upload-alt"></i> Upload Files';
      }
    }
    
    async function del(id,n){
      if(!confirm(\`Delete "\${n}"?\`))return;
      try{
        const r=await fetch('/delete?fileId='+id,{method:'POST'});
        if(r.ok){
          alert('✅ Deleted!');
          load(cid);
        }else{
          alert('❌ Failed!');
        }
      }catch(e){
        alert('❌ Failed: '+e.message);
      }
    }
    
    function cp(p){
      const url=window.location.origin+p;
      if(navigator.clipboard){
        navigator.clipboard.writeText(url).then(()=>alert('✅ Link copied!\\n\\n'+url)).catch(()=>prompt('Copy this link:',url));
      }else{
        prompt('Copy this link:',url);
      }
    }
    
    function gi(n){
      const e=n.split('.').pop().toLowerCase();
      const ic={
        'pdf':'<i class="fas fa-file-pdf"></i>',
        'doc':'<i class="fas fa-file-word"></i>',
        'docx':'<i class="fas fa-file-word"></i>',
        'txt':'<i class="fas fa-file-alt"></i>',
        'xls':'<i class="fas fa-file-excel"></i>',
        'xlsx':'<i class="fas fa-file-excel"></i>',
        'csv':'<i class="fas fa-file-csv"></i>',
        'ppt':'<i class="fas fa-file-powerpoint"></i>',
        'pptx':'<i class="fas fa-file-powerpoint"></i>',
        'jpg':'<i class="fas fa-file-image"></i>',
        'jpeg':'<i class="fas fa-file-image"></i>',
        'png':'<i class="fas fa-file-image"></i>',
        'gif':'<i class="fas fa-file-image"></i>',
        'bmp':'<i class="fas fa-file-image"></i>',
        'mp4':'<i class="fas fa-file-video"></i>',
        'avi':'<i class="fas fa-file-video"></i>',
        'mov':'<i class="fas fa-file-video"></i>',
        'mkv':'<i class="fas fa-file-video"></i>',
        'mp3':'<i class="fas fa-file-audio"></i>',
        'wav':'<i class="fas fa-file-audio"></i>',
        'flac':'<i class="fas fa-file-audio"></i>',
        'zip':'<i class="fas fa-file-archive"></i>',
        'rar':'<i class="fas fa-file-archive"></i>',
        '7z':'<i class="fas fa-file-archive"></i>',
        'tar':'<i class="fas fa-file-archive"></i>',
        'apk':'<i class="fas fa-mobile-alt"></i>',
        'exe':'<i class="fas fa-cog"></i>',
        'iso':'<i class="fas fa-compact-disc"></i>'
      };
      return ic[e]||'<i class="fas fa-file"></i>';
    }
    
    function fb(b){
      if(!b)return '0 B';
      const k=1024,s=['B','KB','MB','GB','TB'],i=Math.floor(Math.log(b)/Math.log(k));
      return(b/Math.pow(k,i)).toFixed(2)+' '+s[i];
    }
    
    function eh(t){
      return t.replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[m]));
    }
    
    load(RF);
  </script>
</body>
</html>`, {
    headers: { 'Content-Type': 'text/html; charset=utf-8' }
  });
}

async function getAccessToken() {
  if (typeof FILE_TOKENS !== 'undefined') {
    try {
      const cached = await FILE_TOKENS.get('access_token', 'json');
      if (cached && cached.expires_at > Date.now()) return cached.token;
    } catch (e) {}
  }
  
  const now = Math.floor(Date.now() / 1000);
  const jwt = {
    iss: SERVICE_ACCOUNT.client_email,
    scope: 'https://www.googleapis.com/auth/drive',
    aud: 'https://oauth2.googleapis.com/token',
    exp: now + 3600,
    iat: now
  };
  
  const header = btoa(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const payload = btoa(JSON.stringify(jwt));
  const unsigned = header + '.' + payload;
  
  const key = await importKey(SERVICE_ACCOUNT.private_key);
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(unsigned));
  const signed = unsigned + '.' + btoa(String.fromCharCode(...new Uint8Array(sig))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
  
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: signed
    })
  });
  
  const data = await res.json();
  if (data.error) throw new Error(data.error_description);
  
  if (typeof FILE_TOKENS !== 'undefined') {
    try {
      await FILE_TOKENS.put('access_token', JSON.stringify({
        token: data.access_token,
        expires_at: Date.now() + (data.expires_in * 1000) - 60000
      }));
    } catch (e) {}
  }
  
  return data.access_token;
}

async function importKey(pem) {
  const b64 = pem.replace(/-----BEGIN PRIVATE KEY-----|-----END PRIVATE KEY-----|\s/g, '');
  const der = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
  return await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
}

async function handleList(folderId) {
  try {
    const token = await getAccessToken();
    const id = folderId || ROOT_FOLDER_ID;
    const res = await fetch(
      `https://www.googleapis.com/drive/v3/files?q='${id}'+in+parents+and+trashed=false&fields=files(id,name,mimeType,size)&orderBy=folder,name`,
      { headers: { 'Authorization': `Bearer ${token}` } }
    );
    const data = await res.json();
    return new Response(JSON.stringify(data), {
      headers: { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' }
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: { message: e.message } }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

async function handleDownload(fileId) {
  if (!fileId) return new Response('Missing file ID', { status: 400 });
  
  try {
    const token = await getAccessToken();
    const meta = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}?fields=name,mimeType`, { headers: { 'Authorization': `Bearer ${token}` } });
    const m = await meta.json();
    const file = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`, { headers: { 'Authorization': `Bearer ${token}` } });
    
    return new Response(file.body, {
      headers: {
        'Content-Type': m.mimeType || 'application/octet-stream',
        'Content-Disposition': `attachment; filename="${encodeURIComponent(m.name)}"`,
        'Access-Control-Allow-Origin': '*'
      }
    });
  } catch (e) {
    return new Response('Download failed: ' + e.message, { status: 500 });
  }
}

async function handleView(fileId) {
  if (!fileId) return new Response('Missing file ID', { status: 400 });
  
  try {
    const token = await getAccessToken();
    const meta = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}?fields=id,name,mimeType,size`, { 
      headers: { 'Authorization': `Bearer ${token}` } 
    });
    const fileData = await meta.json();
    
    if (fileData.error) {
      return new Response('File not found', { status: 404 });
    }
    
    const downloadUrl = `/download?fileId=${fileId}`;
    const filePath = await getFilePath(fileId, token);
    
    let mediaContent = '';
    const mimeType = fileData.mimeType || '';
    
    if (mimeType.startsWith('image/')) {
      mediaContent = `<div class="media-container"><img src="${downloadUrl}" alt="${fileData.name}"></div>`;
    } else if (mimeType.startsWith('video/')) {
      mediaContent = `<div class="media-container"><video controls><source src="${downloadUrl}" type="${mimeType}">Your browser does not support the video tag.</video></div>`;
    } else if (mimeType.startsWith('audio/')) {
      mediaContent = `<div class="media-container"><audio controls><source src="${downloadUrl}" type="${mimeType}">Your browser does not support the audio tag.</audio></div>`;
    } else {
      mediaContent = `
        <div class="unsupported-file">
          <div class="empty-icon"><i class="fas fa-file"></i></div>
          <h3>Preview not available</h3>
          <p>This file type cannot be previewed in the browser.</p>
        </div>
      `;
    }
    
    const html = `<!DOCTYPE html>
<html>
<head>
  <title>${fileData.name} - File Share</title>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
  <style>
    *{margin:0;padding:0;box-sizing:border-box}
    body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;background:#f5f5f5;color:#333}
    .header{background:#fff;padding:20px;box-shadow:0 2px 4px rgba(0,0,0,.1);display:flex;justify-content:space-between;align-items:center}
    .title{font-size:32px;font-weight:700;color:#1a3a52}
    .title span{color:#5c7a92}
    .header-btns{display:flex;gap:10px}
    .btn{padding:10px 20px;border:none;border-radius:5px;cursor:pointer;font-size:14px;font-weight:500;text-decoration:none;display:inline-block}
    .btn-admin{background:#d1d5db;color:#4b5563}
    .btn-admin:hover{background:#c0c4cc}
    .btn-logout{background:#475569;color:#fff}
    .btn-logout:hover{background:#334155}
    .btn-back{background:#64748b;color:#fff}
    .btn-back:hover{background:#475569}
    
    .viewer-container{max-width:1000px;margin:20px auto;padding:0 20px}
    .viewer-header{display:flex;justify-content:space-between;align-items:center;margin-bottom:20px;padding-bottom:15px;border-bottom:1px solid #e2e8f0}
    .viewer-title{font-size:24px;font-weight:600}
    .viewer-actions{display:flex;gap:10px}
    .viewer-content{background:#fff;border-radius:8px;box-shadow:0 1px 3px rgba(0,0,0,.1);padding:20px;margin-bottom:20px}
    .media-container{display:flex;justify-content:center;align-items:center;min-height:400px}
    .media-container img{max-width:100%;max-height:70vh;border-radius:8px;box-shadow:0 4px 6px rgba(0,0,0,.1)}
    .media-container video{max-width:100%;max-height:70vh;border-radius:8px;box-shadow:0 4px 6px rgba(0,0,0,.1)}
    .media-container audio{width:100%;max-width:500px}
    .unsupported-file{padding:60px 20px;text-align:center;color:#64748b}
    
    .btn-download{background:#22c55e;color:#fff;padding:8px 16px;border-radius:5px;border:none;cursor:pointer;font-size:13px;text-decoration:none;display:inline-flex;align-items:center;gap:5px}
    .btn-download:hover{background:#16a34a}
    .btn-copy{background:#f97316;color:#fff;padding:8px 12px;border-radius:5px;border:none;cursor:pointer;font-size:13px;display:inline-flex;align-items:center;gap:4px}
    .btn-copy:hover{background:#ea580c}
    
    @media(max-width:768px){
      .header{padding:15px}
      .title{font-size:24px}
      .viewer-header{flex-direction:column;align-items:flex-start;gap:15px}
      .viewer-title{font-size:20px}
    }
  </style>
</head>
<body>
  <div class="header">
    <div class="title">File<span>Share</span></div>
    <div class="header-btns">
      <a href="/" class="btn btn-back"><i class="fas fa-arrow-left"></i> Back</a>
    </div>
  </div>
  <div class="viewer-container">
    <div class="viewer-header">
      <div class="viewer-title"><i class="fas fa-file"></i> ${fileData.name}</div>
      <div class="viewer-actions">
        <a href="${downloadUrl}" class="btn-download" download><i class="fas fa-download"></i> Download</a>
        <button class="btn-copy" onclick="copyLink()"><i class="fas fa-link"></i> Copy Link</button>
      </div>
    </div>
    <div class="viewer-content">
      ${mediaContent}
    </div>
  </div>
  <script>
    function copyLink() {
      const url = window.location.origin + '${filePath}';
      if (navigator.clipboard) {
        navigator.clipboard.writeText(url).then(() => {
          alert('✅ Link copied!\\n\\n' + url);
        }).catch(() => {
          prompt('Copy this link:', url);
        });
      } else {
        prompt('Copy this link:', url);
      }
    }
  </script>
</body>
</html>`;
    
    return new Response(html, {
      headers: { 'Content-Type': 'text/html; charset=utf-8' }
    });
  } catch (e) {
    return new Response('View failed: ' + e.message, { status: 500 });
  }
}

async function getFilePath(fileId, token) {
  try {
    // Get file metadata to find parent folder
    const metaRes = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}?fields=name,parents`, {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const meta = await metaRes.json();
    
    if (!meta.parents || meta.parents.length === 0) {
      return '/' + encodeURIComponent(meta.name);
    }
    
    // Build path by traversing up the folder hierarchy
    let pathParts = [encodeURIComponent(meta.name)];
    let currentParent = meta.parents[0];
    
    while (currentParent && currentParent !== ROOT_FOLDER_ID) {
      const parentRes = await fetch(`https://www.googleapis.com/drive/v3/files/${currentParent}?fields=name,parents`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const parentData = await parentRes.json();
      
      if (parentData.error || !parentData.name) break;
      
      pathParts.unshift(encodeURIComponent(parentData.name));
      currentParent = parentData.parents && parentData.parents[0];
    }
    
    return '/' + pathParts.join('/');
  } catch (e) {
    console.error('Error building file path:', e);
    return '/download?fileId=' + fileId;
  }
}

async function handlePathDownload(fullPath) {
  try {
    const token = await getAccessToken();
    const pathParts = fullPath.substring(1).split('/').map(p => decodeURIComponent(p));
    let currentFolderId = ROOT_FOLDER_ID;
    
    for (let i = 0; i < pathParts.length - 1; i++) {
      const folderName = pathParts[i];
      const folderRes = await fetch(
        `https://www.googleapis.com/drive/v3/files?q=name='${folderName}'+and+'${currentFolderId}'+in+parents+and+mimeType='application/vnd.google-apps.folder'+and+trashed=false&fields=files(id)`,
        { headers: { 'Authorization': `Bearer ${token}` } }
      );
      const folderData = await folderRes.json();
      if (!folderData.files || folderData.files.length === 0) {
        return new Response('Folder not found: ' + folderName, { status: 404 });
      }
      currentFolderId = folderData.files[0].id;
    }
    
    const fileName = pathParts[pathParts.length - 1];
    const fileRes = await fetch(
      `https://www.googleapis.com/drive/v3/files?q=name='${fileName}'+and+'${currentFolderId}'+in+parents+and+trashed=false&fields=files(id,name,mimeType)`,
      { headers: { 'Authorization': `Bearer ${token}` } }
    );
    const fileData = await fileRes.json();
    if (!fileData.files || fileData.files.length === 0) {
      return new Response('File not found: ' + fileName, { status: 404 });
    }
    
    const file = fileData.files[0];
    const downloadRes = await fetch(
      `https://www.googleapis.com/drive/v3/files/${file.id}?alt=media`,
      { headers: { 'Authorization': `Bearer ${token}` } }
    );
    
    return new Response(downloadRes.body, {
      headers: {
        'Content-Type': file.mimeType || 'application/octet-stream',
        'Content-Disposition': `attachment; filename="${encodeURIComponent(file.name)}"`,
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'public, max-age=3600'
      }
    });
  } catch (e) {
    return new Response('Download failed: ' + e.message, { status: 500 });
  }
}

async function handleUpload(request, folderId) {
  try {
    const formData = await request.formData();
    const file = formData.get('file');
    if (!file) return new Response('No file', { status: 400 });
    
    const token = await getAccessToken();
    const id = folderId || ROOT_FOLDER_ID;
    
    // First, create the file metadata
    const metadata = {
      name: file.name,
      parents: [id]
    };
    
    // Upload metadata
    const metaRes = await fetch('https://www.googleapis.com/drive/v3/files?uploadType=resumable', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(metadata)
    });
    
    if (!metaRes.ok) {
      const error = await metaRes.text();
      throw new Error(`Metadata upload failed: ${error}`);
    }
    
    const location = metaRes.headers.get('Location');
    if (!location) {
      throw new Error('No upload location received');
    }
    
    // Upload file content
    const uploadRes = await fetch(location, {
      method: 'PUT',
      headers: {
        'Content-Type': file.type || 'application/octet-stream',
        'Content-Length': file.size.toString()
      },
      body: file
    });
    
    if (!uploadRes.ok) {
      const error = await uploadRes.text();
      throw new Error(`File upload failed: ${error}`);
    }
    
    const result = await uploadRes.json();
    return new Response(JSON.stringify(result), { 
      headers: { 'Content-Type': 'application/json' } 
    });
  } catch (e) {
    return new Response('Upload failed: ' + e.message, { status: 500 });
  }
}

async function handleDelete(fileId) {
  if (!fileId) return new Response('Missing file ID', { status: 400 });
  
  try {
    const token = await getAccessToken();
    const res = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${token}` }
    });
    return new Response(JSON.stringify({ success: res.status === 204 }), {
      headers: { 'Content-Type': 'application/json' }
    });
  } catch (e) {
    return new Response('Delete failed: ' + e.message, { status: 500 });
  }
}