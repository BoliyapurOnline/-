/* Japanese Learning Studio — private Google Drive sync
 * Uses each signed-in student's hidden appDataFolder. No shared-folder note exposure.
 * Configure the public OAuth Web Client ID in JLS_DRIVE_CLIENT_ID before enabling.
 */
(function(){
'use strict';
const CLIENT_ID='PASTE_GOOGLE_OAUTH_CLIENT_ID.apps.googleusercontent.com';
const SCOPE='https://www.googleapis.com/auth/drive.appdata';
const FILE_NAME='japanese-learning-studio-private-notes.json';
let tokenClient=null,accessToken=null,fileId=null,syncTimer=null,syncBusy=false;
const $=id=>document.getElementById(id);
function status(msg){const el=$('driveSyncStatus');if(el)el.textContent=msg}
function configured(){return CLIENT_ID && !CLIENT_ID.startsWith('PASTE_') && CLIENT_ID.endsWith('.apps.googleusercontent.com')}
function localData(){
 let lesson={},notes=[];
 try{lesson=JSON.parse(localStorage.getItem('jls_lesson_notes_v1')||'{}')}catch(e){}
 try{notes=JSON.parse(localStorage.getItem('jls_study_notes_v1')||'[]')}catch(e){}
 return {schema:1,updatedAt:new Date().toISOString(),lessonNotes:lesson,studyNotes:notes};
}
function mergeData(local,remote){
 const lesson={...(remote.lessonNotes||{}),...(local.lessonNotes||{})};
 const byId=new Map();
 [...(remote.studyNotes||[]),...(local.studyNotes||[])].forEach(n=>{
  if(!n||n.id==null)return;
  const k=String(n.id),old=byId.get(k);
  if(!old || String(n.updatedAt||'')>=String(old.updatedAt||''))byId.set(k,n);
 });
 return {schema:1,updatedAt:new Date().toISOString(),lessonNotes:lesson,studyNotes:[...byId.values()].sort((a,b)=>String(b.updatedAt||'').localeCompare(String(a.updatedAt||'')))};
}
async function api(path,options={}){
 const res=await fetch('https://www.googleapis.com/drive/v3/'+path,{...options,headers:{Authorization:'Bearer '+accessToken,...(options.headers||{})}});
 if(!res.ok)throw new Error('Google Drive API '+res.status);
 return res.status===204?null:res.json();
}
async function locateFile(){
 const q=encodeURIComponent("name='"+FILE_NAME+"' and 'appDataFolder' in parents and trashed=false");
 const data=await api('files?spaces=appDataFolder&q='+q+'&fields=files(id,name,modifiedTime)');
 fileId=data.files&&data.files[0]?data.files[0].id:null;
 return fileId;
}
async function writeCloud(payload){
 const metadata={name:FILE_NAME,mimeType:'application/json',...(fileId?{}:{parents:['appDataFolder']})};
 const boundary='jls_'+Math.random().toString(36).slice(2);
 const body='--'+boundary+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n'+JSON.stringify(metadata)+'\r\n--'+boundary+'\r\nContent-Type: application/json\r\n\r\n'+JSON.stringify(payload)+'\r\n--'+boundary+'--';
 const url=fileId?'https://www.googleapis.com/upload/drive/v3/files/'+fileId+'?uploadType=multipart':'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart';
 const res=await fetch(url,{method:fileId?'PATCH':'POST',headers:{Authorization:'Bearer '+accessToken,'Content-Type':'multipart/related; boundary='+boundary},body});
 if(!res.ok)throw new Error('Drive save failed: '+res.status);
 const result=await res.json();if(result.id)fileId=result.id;
}
async function syncNow(){
 if(!accessToken||syncBusy)return;
 syncBusy=true;status('☁️ Google Drive-এ Sync হচ্ছে...');
 try{const merged=mergeData(localData(),window.__JLS_REMOTE_DATA__||{});await writeCloud(merged);
  localStorage.setItem('jls_lesson_notes_v1',JSON.stringify(merged.lessonNotes));
  localStorage.setItem('jls_study_notes_v1',JSON.stringify(merged.studyNotes));
  window.__JLS_REMOTE_DATA__=merged;
  if(typeof window.renderStudyNotes==='function')window.renderStudyNotes();
  status('✅ ব্যক্তিগত Google Drive-এ Sync সম্পন্ন হয়েছে।');
 }catch(e){console.error(e);status('⚠️ Sync হয়নি। ইন্টারনেট/API অনুমতি পরীক্ষা করো।')}
 finally{syncBusy=false}
}
function queueSync(){if(!accessToken)return;clearTimeout(syncTimer);syncTimer=setTimeout(syncNow,900)}
async function onToken(token){
 accessToken=token.access_token;
 try{
  await locateFile();
  if(fileId){
   const remote=await api('files/'+fileId+'?alt=media');
   const merged=mergeData(localData(),remote||{});
   localStorage.setItem('jls_lesson_notes_v1',JSON.stringify(merged.lessonNotes));
   localStorage.setItem('jls_study_notes_v1',JSON.stringify(merged.studyNotes));
   window.__JLS_REMOTE_DATA__=merged;
   if(typeof window.renderStudyNotes==='function')window.renderStudyNotes();
  }
  status('✅ Google Drive সংযুক্ত। তোমার Notes ব্যক্তিগত App Storage-এ থাকবে।');
  await syncNow();
 }catch(e){console.error(e);status('⚠️ Drive সংযোগে সমস্যা হয়েছে। API ও OAuth সেটিংস পরীক্ষা করো।')}
}
function connect(){
 if(!configured()){status('Client ID বসানো বাকি। Google Cloud থেকে OAuth Web Client ID তৈরি করতে হবে।');return}
 if(!window.google||!google.accounts||!google.accounts.oauth2){status('Google Login library লোড হয়নি। পেজ Refresh করো।');return}
 tokenClient=google.accounts.oauth2.initTokenClient({client_id:CLIENT_ID,scope:SCOPE,callback:onToken});
 tokenClient.requestAccessToken({prompt:'consent'});
}
function disconnect(){accessToken=null;fileId=null;status('এই browser থেকে Drive Sync সংযোগ বিচ্ছিন্ন হয়েছে।')}
window.JLSDriveSync={connect,disconnect,queueSync,syncNow,isConfigured:configured};
document.addEventListener('DOMContentLoaded',()=>{
 const b=$('connectGoogleDrive');if(b)b.addEventListener('click',connect);
 if(!configured())status('Google Drive Sync প্রস্তুত; OAuth Client ID যুক্ত হলে Connect করা যাবে।');
});
})();