/* Tusher Nihongo Academy — Supabase account + private learning-data sync.
   Only the Supabase anon/public key belongs here. Never add service_role keys. */
(function(){
  'use strict';
  const SUPABASE_URL = 'https://fqberthfsphbcbalmrit.supabase.co';
  // Always return authentication flows to the published GitHub Pages site,
  // never to localhost or an editor preview origin.
  const APP_URL = 'https://boliyapuronline.github.io/-/';
  const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZxYmVydGhmc3BoYmNiYWxtcml0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTgxMzU0ODgsImV4cCI6MjExMzcxMTQ4OH0.2Wo8dwu4B9-FCUZOSVeh2mdLbURCpbJP7k_CPD-hPLQ';
  const TABLE = 'user_private_data';
  const SYNC_KEYS = [
    'jls_lesson_notes_v1','jls_study_notes_v1','jls_vocab_study_status_v1',
    'jls_kanji_practice_v1','jls_kanji_flashcards_v1','jls_kanji_quiz_stats',
    'jls_radical_practice_v1','jls_n5_listening_attempts_v1','jls_n5_listening_heard_v1',
    'jls_n4_listening_attempts_v1','jls_n4_listening_heard_v1'
  ];
  let client=null, currentUser=null, syncing=false, syncTimer=null, loadedUserId=null;
  const $ = id => document.getElementById(id);
  const safeParse = value => { try { return JSON.parse(value); } catch (_) { return value; } };
  const localPayload = () => {
    const out={};
    SYNC_KEYS.forEach(k=>{const v=localStorage.getItem(k);if(v!==null)out[k]=safeParse(v);});
    return out;
  };
  const mergeValues = (cloud, local) => {
    if(Array.isArray(cloud)&&Array.isArray(local)){
      const map=new Map();
      [...cloud,...local].forEach(v=>map.set(JSON.stringify(v),v));
      return [...map.values()];
    }
    if(cloud&&local&&typeof cloud==='object'&&typeof local==='object'&&!Array.isArray(cloud)&&!Array.isArray(local)){
      const out={...cloud};
      Object.keys(local).forEach(k=>out[k]=k in out?mergeValues(out[k],local[k]):local[k]);
      return out;
    }
    return local===undefined?cloud:local;
  };
  const applyPayload = payload => {
    SYNC_KEYS.forEach(k=>{
      if(Object.prototype.hasOwnProperty.call(payload,k)){
        try{localStorage.setItem(k,JSON.stringify(payload[k]));}catch(e){console.warn('Local restore failed',k,e);}
      }
    });
  };
  function friendlyAuthError(err){
    const raw=String(err&&err.message||'Authentication failed.');
    const msg=raw.toLowerCase();
    if(msg.includes('email rate limit exceeded')||msg.includes('rate limit')) return 'Supabase সাময়িকভাবে ইমেইল পাঠানো সীমিত করেছে। বারবার Signup/Reset চাপবে না। কিছুক্ষণ অপেক্ষা করো; স্থায়ী সমাধানের জন্য Supabase Dashboard-এ Custom SMTP সেটআপ প্রয়োজন। আগে থেকে অ্যাকাউন্ট থাকলে Signup নয়, Login ব্যবহার করো।';
    if(msg.includes('invalid login credentials')) return 'Email বা Password সঠিক নয়। আগে অ্যাকাউন্ট তৈরি করা থাকলে সঠিক তথ্য দিয়ে Login করো; প্রয়োজন হলে Password reset ব্যবহার করো।';
    if(msg.includes('email not confirmed')) return 'তোমার Email এখনো Confirm করা হয়নি। Inbox/Spam থেকে confirmation link খুলে তারপর Login করো।';
    return raw;
  }
  function setStatus(message,error){
    const el=$('academyAuthStatus');
    if(el){el.textContent=message;el.classList.toggle('is-error',!!error);}
  }
  function setBusy(busy){
    document.querySelectorAll('[data-auth-submit]').forEach(b=>{b.disabled=busy;b.textContent=busy?'অপেক্ষা করুন…':(b.dataset.label||'Continue');});
  }
  function ensureUi(){
    if(!$('academyAccountBtn')){
      const host=document.querySelector('.head-actions');
      if(host){
        const b=document.createElement('button');b.type='button';b.id='academyAccountBtn';b.className='btn ghost';b.textContent='👤 Account';b.addEventListener('click',openModal);host.appendChild(b);
      }
    }
    if($('academyAuthModal'))return;
    const style=document.createElement('style');
    style.textContent=`
      #academyAccountBtn{border-color:#d9c18c;background:linear-gradient(120deg,#d8bd82,#f0dfb6);color:#1c2b49;font-weight:800}
      #academyAuthModal{position:fixed;inset:0;z-index:99999;display:none;align-items:center;justify-content:center;padding:16px;background:rgba(8,17,36,.68);backdrop-filter:blur(7px)}
      #academyAuthModal.open{display:flex}
      .academy-auth-card{width:min(100%,470px);max-height:90vh;overflow:auto;background:#fff;border:1px solid #e6eaf2;border-radius:22px;padding:22px;box-shadow:0 24px 80px #06122b55;color:#17233e;font-family:'Hind Siliguri',sans-serif}
      .academy-auth-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}
      .academy-auth-head h2{margin:0;font-size:24px}.academy-auth-head p{margin:4px 0 15px;color:#68758b;font-size:13px}
      .academy-auth-close{border:0;background:#eef1f7;border-radius:10px;width:38px;height:38px;font-size:20px;cursor:pointer}
      .academy-auth-tabs{display:flex;gap:8px;margin:10px 0 15px}.academy-auth-tabs button{flex:1;padding:10px;border:1px solid #dce3ef;border-radius:11px;background:#f6f8fc;color:#33415c;font:700 14px 'Hind Siliguri';cursor:pointer}
      .academy-auth-tabs button.active{background:#203d75;color:#fff;border-color:#203d75}
      .academy-auth-field{display:block;margin:11px 0;color:#34415b;font-size:13px;font-weight:700}
      .academy-auth-field input{display:block;width:100%;margin-top:5px;padding:12px;border:1px solid #dce3ef;border-radius:11px;font:15px Arial,sans-serif;outline:none}
      .academy-auth-field input:focus{border-color:#5276d8;box-shadow:0 0 0 3px #315efb17}
      .academy-auth-primary,.academy-auth-google{width:100%;padding:12px;border:0;border-radius:11px;font:700 15px 'Hind Siliguri';cursor:pointer;margin-top:8px}
      .academy-auth-primary{background:linear-gradient(110deg,#1b356b,#315efb);color:#fff}.academy-auth-google{background:#fff;border:1px solid #dce3ef;color:#273650}
      .academy-auth-primary:disabled,.academy-auth-google:disabled{opacity:.6;cursor:wait}
      #academyAuthStatus{min-height:22px;margin:11px 0 0;font-size:13px;color:#087e70;line-height:1.55}
      #academyAuthStatus.is-error{color:#b42318}
      .academy-auth-divider{text-align:center;color:#8a94a6;font-size:12px;margin:10px 0}
      .academy-auth-foot{font-size:12px;color:#758096;line-height:1.6;margin-top:14px}
      .academy-auth-account{padding:14px;border:1px solid #e1e8f2;border-radius:14px;background:#f7f9fd;margin:12px 0}
      .academy-auth-account strong{display:block;overflow-wrap:anywhere}.academy-auth-account small{color:#667085}
      .academy-auth-actions{display:flex;gap:8px;flex-wrap:wrap}.academy-auth-actions button{flex:1}
      .academy-auth-link{border:0;background:none;color:#315efb;text-decoration:underline;font:600 13px 'Hind Siliguri';cursor:pointer;padding:7px 0}
      @media(max-width:520px){.academy-auth-card{padding:18px;border-radius:18px}.academy-auth-head h2{font-size:21px}}
    `;
    document.head.appendChild(style);
    const modal=document.createElement('div');modal.id='academyAuthModal';modal.innerHTML=`
      <div class="academy-auth-card" role="dialog" aria-modal="true" aria-labelledby="academyAuthTitle">
        <div class="academy-auth-head"><div><h2 id="academyAuthTitle">🇯🇵 Your Academy Account</h2><p>তোমার Notes ও Learning Progress নিজের অ্যাকাউন্টে নিরাপদে রাখো।</p></div><button class="academy-auth-close" id="academyAuthClose" aria-label="Close">×</button></div>
        <div id="academyAuthSignedOut">
          <div class="academy-auth-tabs"><button type="button" id="academyLoginTab" class="active">Login</button><button type="button" id="academySignupTab">Create Account</button></div>
          <form id="academyAuthForm">
            <label class="academy-auth-field">Email address<input id="academyAuthEmail" type="email" autocomplete="email" required placeholder="you@example.com"></label>
            <label class="academy-auth-field">Password<input id="academyAuthPassword" type="password" minlength="6" autocomplete="current-password" required placeholder="কমপক্ষে ৬ অক্ষর"></label>
            <button class="academy-auth-primary" id="academyAuthSubmit" data-auth-submit data-label="Login" type="submit">Login</button>
          </form>
          <button class="academy-auth-link" type="button" id="academyForgotPassword">পাসওয়ার্ড ভুলে গেছ?</button>
          <div class="academy-auth-divider">অথবা</div>
          <button class="academy-auth-google" type="button" id="academyGoogleLogin">🌐 Continue with Google</button>
          <p class="academy-auth-foot">Google Login চালাতে Supabase Dashboard-এ Google Provider ও OAuth credentials চালু করতে হবে। Email Login/Signup আলাদাভাবে কাজ করবে।</p>
        </div>
        <div id="academyAuthSignedIn" hidden>
          <div class="academy-auth-account"><strong id="academyUserEmail"></strong><small>ব্যক্তিগত অ্যাকাউন্ট · Cloud sync enabled</small></div>
          <p class="academy-auth-foot">এই অ্যাকাউন্টের Notes ও Learning Progress অন্য ব্যবহারকারীর অ্যাকাউন্ট থেকে আলাদা থাকবে।</p>
          <div class="academy-auth-actions"><button class="academy-auth-primary" type="button" id="academySyncNow">↻ Sync now</button><button class="academy-auth-google" type="button" id="academySignOut">Log out</button></div>
        </div>
        <p id="academyAuthStatus" role="status" aria-live="polite"></p>
      </div>`;
    document.body.appendChild(modal);
    $('academyAuthClose').addEventListener('click',closeModal);
    modal.addEventListener('click',e=>{if(e.target===modal)closeModal();});
    $('academyLoginTab').addEventListener('click',()=>setMode('login'));
    $('academySignupTab').addEventListener('click',()=>setMode('signup'));
    $('academyAuthForm').addEventListener('submit',submitEmailAuth);
    $('academyForgotPassword').addEventListener('click',sendPasswordReset);
    $('academyGoogleLogin').addEventListener('click',googleLogin);
    $('academySignOut').addEventListener('click',signOut);
    $('academySyncNow').addEventListener('click',()=>syncUserData(true));
  }
  function setMode(mode){
    const signup=mode==='signup';
    $('academyLoginTab').classList.toggle('active',!signup);$('academySignupTab').classList.toggle('active',signup);
    $('academyAuthSubmit').textContent=signup?'Create Account':'Login';$('academyAuthSubmit').dataset.label=signup?'Create Account':'Login';
    $('academyAuthPassword').autocomplete=signup?'new-password':'current-password';
    $('academyForgotPassword').hidden=signup;
    $('academyAuthTitle').textContent=signup?'Create your Academy Account':'Welcome Back';
    $('academyAuthForm').dataset.mode=mode;setStatus('',false);
  }
  function openModal(){ensureUi();$('academyAuthModal').classList.add('open');}
  function closeModal(){$('academyAuthModal')?.classList.remove('open');}
  async function submitEmailAuth(e){
    e.preventDefault();if(!client)return;
    const email=$('academyAuthEmail').value.trim(),password=$('academyAuthPassword').value,mode=$('academyAuthForm').dataset.mode||'login';
    setBusy(true);setStatus(mode==='signup'?'অ্যাকাউন্ট তৈরি হচ্ছে…':'লগইন হচ্ছে…',false);
    try{
      const result=mode==='signup'?await client.auth.signUp({email,password,options:{emailRedirectTo:APP_URL}}):await client.auth.signInWithPassword({email,password});
      if(result.error)throw result.error;
      if(mode==='signup'&&!result.data.session)setStatus('অ্যাকাউন্ট তৈরি হয়েছে। Email inbox থেকে confirmation link খুলে তারপর Login করো।',false);
      else setStatus('সফল হয়েছে। তোমার ব্যক্তিগত ডেটা Sync হচ্ছে…',false);
    }catch(err){setStatus(friendlyAuthError(err),true);}
    finally{setBusy(false);}
  }
  async function sendPasswordReset(){
    if(!client)return;const email=$('academyAuthEmail').value.trim();
    if(!email){setStatus('আগে Email address লিখো।',true);return;}
    try{const {error}=await client.auth.resetPasswordForEmail(email,{redirectTo:APP_URL});if(error)throw error;setStatus('Password reset link তোমার Email-এ পাঠানো হয়েছে।',false);}
    catch(e){setStatus(friendlyAuthError(e),true);}
  }
  async function googleLogin(){
    if(!client)return;
    try{const {error}=await client.auth.signInWithOAuth({provider:'google',options:{redirectTo:APP_URL}});if(error)throw error;}
    catch(e){setStatus(e.message||'Google Login চালু করা যায়নি।',true);}
  }
  async function syncUserData(showMessage){
    if(!currentUser||syncing)return;
    const syncUser=currentUser;
    syncing=true;if(showMessage)setStatus('তোমার ডেটা Cloud-এ Sync হচ্ছে…',false);
    try{
      const {data:row,error}=await client.from(TABLE).select('data').eq('user_id',syncUser.id).maybeSingle();
      if(error)throw error;
      // A different account may have signed in while the request was running.
      // Never apply one user's cloud data to another user's browser session.
      if(!currentUser||currentUser.id!==syncUser.id)return;
      const local=localPayload(),cloud=row&&row.data&&typeof row.data==='object'?row.data:{};
      const merged=mergeValues(cloud,local);
      applyPayload(merged);
      if(!currentUser||currentUser.id!==syncUser.id)return;
      const {error:saveError}=await client.from(TABLE).upsert({user_id:syncUser.id,data:merged,updated_at:new Date().toISOString()},{onConflict:'user_id'});
      if(saveError)throw saveError;
      if(showMessage)setStatus('✅ তোমার Notes ও Learning Progress নিরাপদে Sync হয়েছে।',false);
    }catch(e){console.error('Supabase sync failed',e);if(showMessage)setStatus('Cloud Sync হয়নি: '+(e.message||'Database setup বাকি আছে।'),true);}
    finally{syncing=false;}
  }
  function scheduleSync(){
    if(!currentUser||syncing)return;
    clearTimeout(syncTimer);syncTimer=setTimeout(()=>syncUserData(false),1400);
  }
  async function handleSession(session){
    const user=session?.user||null;
    if(!user){
      // Keep guest data on first visit, but clear private data after a signed-in
      // session ends so the next person using this browser cannot see it.
      if(loadedUserId)SYNC_KEYS.forEach(k=>localStorage.removeItem(k));
      currentUser=null;loadedUserId=null;renderAccountButton();return;
    }
    // If the browser switches directly from one account to another, do not
    // merge the previous account's local cache into the newly signed-in user.
    if(loadedUserId&&loadedUserId!==user.id)SYNC_KEYS.forEach(k=>localStorage.removeItem(k));
    currentUser=user;renderAccountButton();
    if(loadedUserId!==user.id){loadedUserId=user.id;await syncUserData(true);}
  }
  function renderAccountButton(){
    const b=$('academyAccountBtn');if(!b)return;
    b.textContent=currentUser?'👤 '+(currentUser.email||'My Account'):'👤 Login / Sign up';
    b.title=currentUser?'Account settings and cloud sync':'Login to save private learning data';
  }
  async function signOut(){
    if(!client)return;
    try{
      await syncUserData(false);
      const {error}=await client.auth.signOut();if(error)throw error;
      SYNC_KEYS.forEach(k=>localStorage.removeItem(k));
      currentUser=null;loadedUserId=null;renderAccountButton();setStatus('Logout হয়েছে। এই ডিভাইসে তোমার ব্যক্তিগত learning data clear করা হয়েছে।',false);
    }catch(e){setStatus('Logout সম্পন্ন হয়নি: '+(e.message||''),true);}
  }
  function installStorageSync(){
    const original=Storage.prototype.setItem;
    Storage.prototype.setItem=function(key,value){
      const result=original.call(this,key,value);
      if(this===localStorage&&SYNC_KEYS.includes(String(key)))scheduleSync();
      return result;
    };
  }
  async function init(){
    ensureUi();
    if(!window.supabase||!window.supabase.createClient){setStatus('Supabase library লোড হয়নি। Internet connection পরীক্ষা করো।',true);return;}
    client=window.supabase.createClient(SUPABASE_URL,SUPABASE_ANON_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
    installStorageSync();
    client.auth.onAuthStateChange((event,session)=>{setTimeout(()=>handleSession(session),0);});
    const {data,error}=await client.auth.getSession();
    if(error){setStatus(error.message,true);return;}
    await handleSession(data.session);
    if(location.hash.includes('access_token')||location.hash.includes('error_description'))openModal();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
  window.TusherAcademyAuth={open:openModal,sync:()=>syncUserData(true),getUser:()=>currentUser};
})();