/* ====== Firebase News, komentar, dan reply ====== */
const escapeHtml=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]));
const toDate=value=>value&&typeof value.toDate==='function'?value.toDate():value instanceof Date?value:new Date(value||0);
let fbApp=null,fbAuth=null,fbDb=null,fbStorage=null,currentUser=null,newsSubscription=null,preparedNewsImage=null;
const fbConfig=window.ZEPHYRA_FIREBASE_CONFIG||{};
const fbReady=()=>Boolean(window.firebase&&fbConfig.apiKey&&fbConfig.projectId&&fbConfig.apiKey!=='GANTI_API_KEY');

async function recoverFirestoreState(error){
const message=String(error?.message||error||'');if(!/INTERNAL ASSERTION FAILED|Unexpected state/i.test(message))return false;
const key='zephyra_firestore_recovery';const now=Date.now();let last=0;try{last=Number(sessionStorage.getItem(key)||0)}catch(e){}
if(now-last<60000)return true;
try{sessionStorage.setItem(key,String(now))}catch(e){}
try{if(fbDb&&fbDb.terminate)await fbDb.terminate()}catch(e){}
try{if(firebase?.firestore?.clearPersistence)await firebase.firestore().clearPersistence()}catch(e){}
try{if(indexedDB?.databases){const databases=await indexedDB.databases();await Promise.all(databases.map(db=>db.name&&/firestore/i.test(db.name)?new Promise(resolve=>{const request=indexedDB.deleteDatabase(db.name);request.onsuccess=resolve;request.onerror=resolve;request.onblocked=resolve}):Promise.resolve()))}}catch(e){}
setTimeout(()=>location.reload(),50);return true;
}

window.addEventListener('error',event=>recoverFirestoreState(event.error||event.message));
window.addEventListener('unhandledrejection',event=>recoverFirestoreState(event.reason));

function initFirebase(){
if(!fbReady()){const host=$('#public-news');if(host)host.innerHTML='<p class="empty-news">Firebase belum dikonfigurasi. Isi firebase-config.js dulu.</p>';return false}
try{fbApp=firebase.apps.length?firebase.app():firebase.initializeApp(fbConfig);fbAuth=firebase.auth();fbDb=firebase.firestore();if(firebase.storage)fbStorage=firebase.storage();return true}catch(error){const host=$('#public-news');if(host)host.innerHTML='<p class="empty-news">Firebase gagal dimuat: '+escapeHtml(error.message)+'</p>';return false}
}
function isAdmin(){const emails=(window.ZEPHYRA_ADMIN_EMAILS||[]).map(x=>String(x||'').trim().toLowerCase());const email=String(currentUser?.email||'').trim().toLowerCase();return Boolean(email&&emails.includes(email))}
function authAvatar(user){const name=user&&user.displayName?user.displayName:'Guest';return `<span class="auth-avatar">${escapeHtml(name.slice(0,1).toUpperCase())}</span>`}

async function loginFirebase(){
if(!initFirebase())return;
try{await fbAuth.signInWithPopup(new firebase.auth.GoogleAuthProvider())}catch(error){const message=error?.code==='auth/popup-blocked'?'Popup login diblokir browser. Izinkan popup lalu coba lagi.':(error?.message||'Login gagal');toast(message)}
}
async function logoutFirebase(){if(fbAuth)await fbAuth.signOut()}

async function convertImageToWebP(file){
if(!file||!file.type.startsWith('image/'))throw new Error('Pilih file gambar yang valid.');
if(file.size>20*1024*1024)throw new Error('Ukuran gambar maksimal 20 MB.');
let bitmap,sourceWidth,sourceHeight;try{bitmap=await createImageBitmap(file);sourceWidth=bitmap.width;sourceHeight=bitmap.height}catch(error){const url=URL.createObjectURL(file);const image=await new Promise((resolve,reject)=>{const element=new Image;element.onload=()=>resolve(element);element.onerror=()=>reject(new Error('Format gambar tidak didukung browser ini.'));element.src=url});sourceWidth=image.naturalWidth;sourceHeight=image.naturalHeight;try{bitmap=image}finally{URL.revokeObjectURL(url)}}
const maxSize=1000,scale=Math.min(1,maxSize/Math.max(sourceWidth,sourceHeight));const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(sourceWidth*scale));canvas.height=Math.max(1,Math.round(sourceHeight*scale));const context=canvas.getContext('2d',{alpha:true});context.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close?.();const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',.82));if(!blob)throw new Error('Browser tidak dapat mengubah gambar menjadi WebP.');return blob;
}

async function prepareNewsImage(file){
const status=$('#admin-status');try{status.textContent='Mengubah gambar menjadi WebP...';const blob=await convertImageToWebP(file);preparedNewsImage=blob;const url=URL.createObjectURL(blob);$('#news-image-preview-img').src=url;$('#news-image-preview-meta').textContent=`WebP · ${Math.round(blob.size/1024)} KB · ${blob.type}`;$('#news-image-preview').hidden=false;status.textContent='Gambar siap dipublikasikan sebagai WebP.'}catch(error){preparedNewsImage=null;$('#news-image-preview').hidden=true;status.textContent=error.message}
}

async function submitNews(event){
if(!event)return;event.preventDefault();if(!isAdmin()){toast('Hanya admin yang bisa memposting news');return}
const title=$('#news-title').value.trim(),body=$('#news-body').value.trim(),status=$('#admin-status'),postType=document.querySelector('[name="post-type"]:checked')?.value||'text';
if(!title||!body){status.textContent='Judul dan isi wajib diisi.';return}
const pollOptions=postType==='poll'?Array.from($$('#poll-options input')).map(input=>input.value.trim()).filter(Boolean):[];
if(postType==='poll'&&pollOptions.length<2){status.textContent='Voting membutuhkan minimal dua opsi.';return}
if(postType==='image'&&!preparedNewsImage){status.textContent='Upload gambar terlebih dahulu.';return}
status.textContent='Memublikasikan...';
try{
let imageData='',imageFormat='';
if(postType==='image'){if(preparedNewsImage.size>700000)throw new Error('Hasil WebP terlalu besar. Pilih gambar yang lebih sederhana atau resolusi lebih kecil.');imageData=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(new Error('Gambar gagal dikonversi.'));reader.readAsDataURL(preparedNewsImage)});imageFormat='webp'}
await fbDb.collection('news').add({title,body,postType,imageData,imageFormat,pollOptions,author:currentUser.displayName||currentUser.email,authorUid:currentUser.uid,createdAt:firebase.firestore.FieldValue.serverTimestamp()});event.target.reset();preparedNewsImage=null;$('#news-image-preview').hidden=true;document.querySelector('[name="post-type"][value="text"]').checked=true;togglePostFields();status.textContent='Postingan berhasil dipublikasikan.';toast('Postingan berhasil dipublikasikan');$('#admin-modal')?.close();
}catch(error){status.textContent=error.message}
}

function togglePostFields(){const type=document.querySelector('[name="post-type"]:checked')?.value||'text';$('#image-url-field').hidden=type!=='image';$('#poll-fields').hidden=type!=='poll'}

async function copyText(text){try{await navigator.clipboard.writeText(text);toast('Link disalin')}catch(e){const i=document.createElement('textarea');i.value=text;i.style.cssText='position:fixed;opacity:0';document.body.appendChild(i);i.select();document.execCommand('copy');i.remove();toast('Link disalin')}}
async function sharePost(postId){const base=/^https?:$/.test(location.protocol)?location.origin:'https://zephyra.ofcwebs.my.id';const url=new URL('/news/'+encodeURIComponent(postId),base);await copyText(url.href)}

async function submitComment(postId,form){
if(!currentUser){toast('Login dulu untuk berkomentar');return}
const input=form.querySelector('[name="comment"]'),text=input.value.trim();if(!text)return;
await fbDb.collection('news').doc(postId).collection('comments').add({text,name:currentUser.displayName||currentUser.email,photoURL:currentUser.photoURL||'',uid:currentUser.uid,createdAt:firebase.firestore.FieldValue.serverTimestamp()});input.value='';const card=document.querySelector('#post-'+CSS.escape(postId));if(card)await renderComments(postId,card);
}
async function submitReply(postId,commentId,form){
if(!currentUser){toast('Login dulu untuk membalas komentar');return}
const input=form.querySelector('[name="reply"]'),text=input.value.trim();if(!text)return;
await fbDb.collection('news').doc(postId).collection('comments').doc(commentId).collection('replies').add({text,name:currentUser.displayName||currentUser.email,photoURL:currentUser.photoURL||'',uid:currentUser.uid,createdAt:firebase.firestore.FieldValue.serverTimestamp()});input.value='';const card=document.querySelector('#post-'+CSS.escape(postId));if(card)await renderComments(postId,card);
}

let activeCommentPostId=null;

function bindCommentActions(postId,card){
card.querySelectorAll('[data-comment-form]').forEach(form=>form.onsubmit=e=>{e.preventDefault();submitComment(postId,form).catch(error=>toast(error.message))});
card.querySelectorAll('[data-reply-toggle]').forEach(button=>button.onclick=()=>{const form=card.querySelector('[data-reply-form="'+button.dataset.replyToggle+'"]');if(form)form.hidden=!form.hidden});
card.querySelectorAll('[data-reply-form]').forEach(form=>form.onsubmit=e=>{e.preventDefault();submitReply(postId,form.dataset.replyForm,form).catch(error=>toast(error.message))});
card.querySelectorAll('[data-share-post]').forEach(button=>button.onclick=()=>sharePost(postId));
card.querySelectorAll('[data-open-comments]').forEach(button=>button.onclick=()=>openComments(postId));
}

async function openComments(postId){
if(!initFirebase())return;activeCommentPostId=postId;
const modal=$('#comment-modal'),list=$('#comment-modal-list'),avatar=$('#comment-modal-avatar'),input=modal.querySelector('[name="comment"]');avatar.textContent=currentUser?(currentUser.displayName||currentUser.email||'Z').slice(0,1).toUpperCase():'G';input.disabled=!currentUser;input.placeholder=currentUser?'Tambahkan komentar...':'Login dulu untuk berkomentar';modal.querySelector('#comment-modal-form button').disabled=!currentUser;list.innerHTML='<p class="empty-comments">Memuat komentar...</p>';modal.showModal();await renderCommentModal(postId)
}

async function renderCommentModal(postId){
const list=$('#comment-modal-list');if(!list)return;
try{const snapshot=await fbDb.collection('news').doc(postId).collection('comments').orderBy('createdAt','asc').get();if(snapshot.empty){list.innerHTML='<p class="empty-comments ig-empty">Belum ada komentar.</p>';return}
const comments=await Promise.all(snapshot.docs.map(async doc=>{const c=doc.data(),replies=await fbDb.collection('news').doc(postId).collection('comments').doc(doc.id).collection('replies').orderBy('createdAt','asc').get();return{id:doc.id,...c,replies:replies.docs.map(r=>({id:r.id,...r.data()}))}}));
list.innerHTML=comments.map(c=>`<article class="ig-comment" id="modal-comment-${escapeHtml(c.id)}"><div class="ig-comment-main">${c.photoURL?`<img src="${escapeHtml(c.photoURL)}" alt="">`:authAvatar({displayName:c.name})}<div><p><b>${escapeHtml(c.name||'Pengguna')}</b> ${escapeHtml(c.text).replace(/\n/g,'<br>')}</p><small>${escapeHtml(toDate(c.createdAt).toLocaleString('id-ID'))}</small></div></div><button type="button" class="ig-reply-toggle" data-modal-reply="${escapeHtml(c.id)}">Balas</button><form class="ig-reply-form" data-modal-reply-form="${escapeHtml(c.id)}" hidden><input name="reply" maxlength="500" placeholder="Balas komentar..." ${currentUser?'':'disabled'}><button type="submit" ${currentUser?'':'disabled'}>Posting</button></form><div class="ig-replies">${c.replies.map(r=>`<div class="ig-comment-main ig-reply"><div class="ig-reply-line"></div>${r.photoURL?`<img src="${escapeHtml(r.photoURL)}" alt="">`:authAvatar({displayName:r.name})}<div><p><b>${escapeHtml(r.name||'Pengguna')}</b> ${escapeHtml(r.text).replace(/\n/g,'<br>')}</p><small>${escapeHtml(toDate(r.createdAt).toLocaleString('id-ID'))}</small></div></div>`).join('')}</div></article>`).join('');
list.querySelectorAll('[data-modal-reply]').forEach(button=>{button.setAttribute('aria-expanded','false');button.onclick=()=>{const form=list.querySelector('[data-modal-reply-form="'+button.dataset.modalReply+'"]');if(!form)return;form.hidden=!form.hidden;button.setAttribute('aria-expanded',form.hidden?'false':'true')}});
list.querySelectorAll('[data-modal-reply-form]').forEach(form=>form.onsubmit=async e=>{e.preventDefault();if(!currentUser)return toast('Login dulu untuk membalas');const input=form.querySelector('[name="reply"]'),text=input.value.trim();if(!text)return;await fbDb.collection('news').doc(postId).collection('comments').doc(form.dataset.modalReplyForm).collection('replies').add({text,name:currentUser.displayName||currentUser.email,photoURL:currentUser.photoURL||'',uid:currentUser.uid,createdAt:firebase.firestore.FieldValue.serverTimestamp()});input.value='';await renderCommentModal(postId)});
}catch(error){list.innerHTML='<p class="empty-comments">Komentar gagal dimuat.</p>'}
}

async function renderComments(postId,card){
const box=card.querySelector('.comments-list');if(!box)return;
try{
const snapshot=await fbDb.collection('news').doc(postId).collection('comments').orderBy('createdAt','asc').get();if(snapshot.empty){box.innerHTML='<p class="empty-comments">Belum ada komentar.</p>';return}
const comments=await Promise.all(snapshot.docs.map(async doc=>{const c=doc.data();const replies=await fbDb.collection('news').doc(postId).collection('comments').doc(doc.id).collection('replies').orderBy('createdAt','asc').get();return {id:doc.id,...c,replies:replies.docs.map(r=>({id:r.id,...r.data()}))}}));
box.innerHTML=comments.map(c=>`<article class="comment-item" id="comment-${escapeHtml(c.id)}"><div class="comment-head">${c.photoURL?`<img src="${escapeHtml(c.photoURL)}" alt="">`:authAvatar({displayName:c.name})}<b>${escapeHtml(c.name||'Pengguna')}</b><small>${escapeHtml(toDate(c.createdAt).toLocaleString('id-ID'))}</small></div><p>${escapeHtml(c.text).replace(/\n/g,'<br>')}</p><button type="button" class="reply-toggle" data-reply-toggle="${escapeHtml(c.id)}">Balas</button><form class="reply-form" data-reply-form="${escapeHtml(c.id)}" hidden><input name="reply" maxlength="500" placeholder="Tulis balasan..." required><button class="btn" type="submit">Kirim</button></form><div class="reply-list">${c.replies.map(r=>`<div class="reply-item"><div class="comment-head">${r.photoURL?`<img src="${escapeHtml(r.photoURL)}" alt="">`:authAvatar({displayName:r.name})}<b>${escapeHtml(r.name||'Pengguna')}</b><small>${escapeHtml(toDate(r.createdAt).toLocaleString('id-ID'))}</small></div><p>${escapeHtml(r.text).replace(/\n/g,'<br>')}</p></div>`).join('')}</div></article>`).join('');bindCommentActions(postId,card);
}catch(error){box.innerHTML='<p class="empty-comments">Komentar gagal dimuat.</p>'}
}

async function deletePost(postId){
  if(!postId) return;
if(!isAdmin()){toast('Akses admin diperlukan untuk menghapus');return}
if(!confirm('Hapus news beserta voting dan komentar terkait?'))return;
try{
const postRef=fbDb.collection('news').doc(postId);
const votes=await postRef.collection('pollVotes').get();const comments=await postRef.collection('comments').get();
for(const vote of votes.docs)await vote.ref.delete();
for(const comment of comments.docs){const replies=await comment.ref.collection('replies').get();for(const reply of replies.docs)await reply.ref.delete();await comment.ref.delete()}
await postRef.delete();toast('News dan data terkait berhasil dihapus')
}catch(error){const message=/permission-denied|Missing or insufficient permissions/i.test(error.message)?'Hapus gagal: rules atau email admin belum dipublish dengan benar.':(error.message||'Gagal menghapus news');toast(message)}
}

function getGuestVoterId(){
const key='zephyra_voter_id';let id='';try{id=localStorage.getItem(key)||''}catch(e){}
if(!id){id=(crypto?.randomUUID?crypto.randomUUID():Math.random().toString(36).slice(2)+Date.now().toString(36));try{localStorage.setItem(key,id)}catch(e){}}
return id
}

async function submitPollVote(postId,optionIndex,card){
const voterId=getGuestVoterId();if(!voterId){toast('Tidak bisa membuat identitas voting');return}
try{await fbDb.collection('news').doc(postId).collection('pollVotes').doc(voterId).set({optionIndex,voterId,method:currentUser?'login':'guest',loggedUid:currentUser?.uid||null,updatedAt:firebase.firestore.FieldValue.serverTimestamp()});toast('Pilihan voting disimpan');await renderPoll(postId,card)}catch(error){const code=error?.code||error?.name||'';const message=/permission-denied|Missing or insufficient permissions/i.test(String(error?.message||''))?'Voting gagal [permission-denied]: publish rules guest voting di Firebase Console.':code?`Voting gagal [${code}]: ${error?.message||'Periksa console Firestore.'}`:(error?.message||'Gagal menyimpan voting');toast(message)}
}

async function renderPoll(postId,card){
const post=card.__post;if(!post||post.postType!=='poll'||!Array.isArray(post.pollOptions))return;
const snapshot=await fbDb.collection('news').doc(postId).collection('pollVotes').get(),counts=post.pollOptions.map(()=>0);let myVote=-1;
snapshot.docs.forEach(doc=>{const vote=doc.data(),index=Number(vote.optionIndex);if(index>=0&&index<counts.length)counts[index]++;const voterId=getGuestVoterId();if(doc.id===voterId)myVote=index});
const total=counts.reduce((sum,count)=>sum+count,0),box=card.querySelector('.poll-options');if(!box)return;
box.innerHTML=post.pollOptions.map((option,index)=>{const percent=total?Math.round(counts[index]/total*100):0;return `<button type="button" class="poll-option ${myVote===index?'chosen':''}" data-poll-option="${index}"><span>${escapeHtml(option)}</span><i><em style="width:${percent}%"></em></i><strong>${percent}%</strong></button>`}).join('')+`<small class="poll-total">${total} suara</small>`;
box.querySelectorAll('[data-poll-option]').forEach(button=>button.onclick=()=>submitPollVote(postId,Number(button.dataset.pollOption),card));
}


// Delegasi klik delete (fix: tombol delete kadang tidak menerima klik karena binding/render ulang)
document.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-delete-post]');
  if (!btn) return;
  e.preventDefault();
  e.stopPropagation();
  const postId = btn.getAttribute('data-delete-post');
  if (postId) deletePost(postId);
});
/* ====== Kartu postingan + sorotan link share ====== */
const NEWS_DEFAULT_TITLE=document.title||'Zephyra SMP';
function newsCardHtml(doc){const post=doc.data(),postType=['text','announcement','image','poll'].includes(post.postType)?post.postType:'text',date=toDate(post.createdAt).toLocaleString('id-ID'),kindLabel={text:'Berita',announcement:'Pengumuman',image:'Gambar',poll:'Voting'}[postType];const image=postType==='image'&&(post.imageData||post.imageUrl)?`<img class="news-image" src="${escapeHtml(post.imageData||post.imageUrl)}" alt="${escapeHtml(post.title||'Gambar news')}">`:'';return `<article class="news-item social-post slab post-${postType}" data-post-id="${escapeHtml(doc.id)}" id="post-${escapeHtml(doc.id)}"><header class="social-post-head"><span class="post-avatar">${escapeHtml((post.author||'Z').slice(0,1).toUpperCase())}</span><div><b>${escapeHtml(post.author||'Zephyra SMP')}</b><small>${escapeHtml(date)} · ${kindLabel}</small></div>${isAdmin()?`<button type="button" class="delete-post" data-delete-post="${escapeHtml(doc.id)}" aria-label="Hapus postingan" title="Hapus postingan"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3m-8 0 1 13h8l1-13M10 11v5m4-5v5"/></svg><span>Hapus</span></button>`:''}</header>${image}<div class="social-post-body"><h3>${escapeHtml(post.title)}</h3><p>${escapeHtml(post.body).replace(/\n/g,'<br>')}</p>${postType==='poll'?'<div class="poll-options" aria-label="Pilihan voting"></div>':''}</div><div class="ig-action-bar"><button type="button" data-open-comments aria-label="Buka komentar"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 11.5a8.5 8.5 0 0 1-8.8 8.5 9.7 9.7 0 0 1-3.5-.7L3 21l1.7-5.1A8.2 8.2 0 0 1 3.5 12a8.5 8.5 0 0 1 8.5-8.5 8.5 8.5 0 0 1 8.5 8z"/></svg><span>Komentar</span></button><button type="button" data-share-post aria-label="Salin link postingan"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 12 16 4m-5 0h5v5M9 7H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4"/></svg><span>Bagikan</span></button>${isAdmin()?`<button type="button" class="delete-post action-delete" data-delete-post="${escapeHtml(doc.id)}" aria-label="Hapus postingan"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3m-8 0 1 13h8l1-13M10 11v5m4-5v5"/></svg><span>Hapus</span></button>`:''}</div></article>`}

function newsFocusIdFromUrl(){
if(typeof newsFocusId==='function')return newsFocusId();
const match=(location.pathname||'').match(/\/news\/([^/?#]+)/)||(location.hash||'').match(/^#\/?news\/([^/?#]+)/);
let id=(match&&match[1])||new URLSearchParams(location.search).get('post')||'';
try{id=decodeURIComponent(id)}catch(error){}
return String(id||'').trim();
}

function setNewsTitle(post){document.title=post&&post.title?post.title+' · Zephyra SMP':NEWS_DEFAULT_TITLE}
function resetNewsTitle(){document.title=NEWS_DEFAULT_TITLE}

function bindNewsCards(postMap){
$$('.news-item[data-post-id]').forEach(card=>{const postId=card.dataset.postId,post=postMap.get(postId)||{};card.__post=post;bindCommentActions(postId,card);/* delete di-handle via event delegation */renderComments(postId,card);if(post.postType==='poll')renderPoll(postId,card).catch(()=>{})});
}

function highlightSharedPost(postId,postMap,host){
const card=document.querySelector('#post-'+CSS.escape(postId));
if(!card)return;
card.classList.add('is-target');
const post=postMap.get(postId);if(post)setNewsTitle(post);
let calls=0;
const align=()=>{if(calls++>2||!card.isConnected)return;card.scrollIntoView({behavior:calls===1?'smooth':'auto',block:'start'})};
requestAnimationFrame(align);
const images=[...host.querySelectorAll('img')];
Promise.all(images.map(img=>img.complete?Promise.resolve():new Promise(resolve=>{img.addEventListener('load',resolve,{once:true});img.addEventListener('error',resolve,{once:true})}))).then(()=>setTimeout(align,80));
setTimeout(align,800);
}

async function loadNews(){
if(!initFirebase())return;if(newsSubscription){newsSubscription();newsSubscription=null}
const host=$('#public-news');if(!host)return;
setNewsTitle(null);
newsSubscription=fbDb.collection('news').orderBy('createdAt','desc').onSnapshot(snapshot=>{
const docs=snapshot.docs.filter(d=>d.id!=='site-settings');
if(!docs.length){host.innerHTML='<p class="empty-news">Belum ada news.</p>';return}
host.innerHTML=docs.map(newsCardHtml).join('');
const postMap=new Map(docs.map(d=>[d.id,d.data()]));
bindNewsCards(postMap);
const focusId=newsFocusIdFromUrl();
if(focusId)highlightSharedPost(focusId,postMap,host);
},async error=>{if(await recoverFirestoreState(error))return;host.innerHTML='<p class="empty-news">News gagal dimuat: '+escapeHtml(error.message)+'</p>'});
}

function updateAuthUI(user){currentUser=user||null;const login=$('#auth-login'),logout=$('#auth-logout'),name=$('#auth-name'),status=$('#auth-status'),adminButton=$('#open-admin-panel'),sheetAdmin=$('#sheet-admin');if(login)login.hidden=Boolean(user);if(logout)logout.hidden=!user;if(adminButton)adminButton.hidden=!isAdmin();if(sheetAdmin)sheetAdmin.hidden=!isAdmin();
const navLogin=$('#auth-login-nav');if(navLogin){navLogin.hidden=false;navLogin.setAttribute('aria-label',user?'Akun: '+(user.displayName||user.email):'Akun, login')}
const pfAvatar=$('#pf-avatar'),pfIco=$('.pf-ico');if(pfAvatar&&pfIco){const url=user&&user.photoURL;pfAvatar.hidden=!url;pfIco.hidden=Boolean(url);if(url)pfAvatar.src=url;else pfAvatar.removeAttribute('src')}
const who=$('#profile-who');if(who)who.textContent=user?(user.displayName||user.email):'Guest';
const menuLogin=$('#menu-login'),menuAdmin=$('#menu-admin'),menuLogout=$('#menu-logout');if(menuLogin)menuLogin.hidden=Boolean(user);if(menuAdmin)menuAdmin.hidden=!isAdmin();if(menuLogout)menuLogout.hidden=!user;
if(name)name.innerHTML=user?(authAvatar(user)+' '+escapeHtml(user.displayName||user.email)):'Guest';if(status)status.textContent=user?'Kamu bisa berkomentar dan membalas.':'Kamu bisa baca semua news dan komentar.';if($('#public-news'))loadNews()}

function switchAdminTab(name){const tab=name==='site'?'site':'news';$$('.atab').forEach(b=>{const on=b.dataset.atab===tab;b.classList.toggle('on',on);b.setAttribute('aria-selected',String(on))});$$('[data-apanel]').forEach(p=>p.hidden=p.dataset.apanel!==tab);if(tab==='site')fillSiteForm()}
async function fillSiteForm(){const s=await (typeof window.getSiteSettings==='function'?window.getSiteSettings():Promise.resolve(null))||{};const set=(id,v)=>{const el=$('#'+id);if(el)el.value=v==null?'':String(v)};set('site-ip',s.ip||CFG.ip);set('site-port',s.port||CFG.port);set('site-bport',s.bport||CFG.bport);set('site-ver',s.ver||CFG.ver);set('site-mc',s.mc||CFG.mc);set('site-status',s.webStatus==='offline'?'offline':'online');set('site-note',s.webNote||'')}
function openAdminPanel(tab){if(!isAdmin())return toast('Khusus admin');switchAdminTab(tab);const m=$('#admin-modal');if(m&&!m.open)m.showModal()}
/* dialog admin harus di body agar bisa dibuka dari halaman mana pun (bukan cuma News) */
const adminModalEl=$('#admin-modal');if(adminModalEl&&adminModalEl.parentElement!==document.body)document.body.appendChild(adminModalEl);

if($('#news-form'))$('#news-form').addEventListener('submit',submitNews);
$('#news-image-file')?.addEventListener('change',event=>{const file=event.target.files?.[0];if(file)prepareNewsImage(file)});
$('#comment-modal-close')?.addEventListener('click',()=>$('#comment-modal').close());
$('#comment-modal-form')?.addEventListener('submit',async e=>{e.preventDefault();if(!currentUser){toast('Login dulu untuk berkomentar');return}if(!activeCommentPostId)return;const input=e.currentTarget.querySelector('[name="comment"]'),text=input.value.trim();if(!text)return;await fbDb.collection('news').doc(activeCommentPostId).collection('comments').add({text,name:currentUser.displayName||currentUser.email,photoURL:currentUser.photoURL||'',uid:currentUser.uid,createdAt:firebase.firestore.FieldValue.serverTimestamp()});input.value='';await renderCommentModal(activeCommentPostId)});
document.querySelectorAll('[name="post-type"]').forEach(radio=>radio.onchange=togglePostFields);
$('#add-poll-option')?.addEventListener('click',()=>{const box=$('#poll-options'),count=box.querySelectorAll('input').length;if(count>=6)return toast('Maksimal 6 opsi voting');const input=document.createElement('input');input.type='text';input.maxLength=80;input.placeholder=`Opsi ${count+1}`;box.appendChild(input)});
$('#open-admin-panel')?.addEventListener('click',()=>openAdminPanel('news'));
$('#admin-modal-close')?.addEventListener('click',()=>$('#admin-modal').close());
if($('#sheet-admin'))$('#sheet-admin').onclick=()=>{const d=$('#more-sheet');if(d)d.close();openAdminPanel('news')};
if($('#auth-login'))$('#auth-login').onclick=loginFirebase;
if($('#auth-logout'))$('#auth-logout').onclick=logoutFirebase;
$$('.atab').forEach(b=>b.onclick=()=>switchAdminTab(b.dataset.atab));
$('#site-form')?.addEventListener('submit',async e=>{
e.preventDefault();
if(!isAdmin())return toast('Khusus admin');
const msg=$('#site-msg'),btn=$('#site-submit'),val=id=>String($('#'+id)?.value||'').trim();
const data={ip:val('site-ip'),port:val('site-port'),bport:val('site-bport'),ver:val('site-ver'),mc:val('site-mc'),webStatus:$('#site-status')?.value==='offline'?'offline':'online',webNote:val('site-note'),updatedAt:firebase.firestore.FieldValue.serverTimestamp()};
if(!data.ip||!data.port||!data.bport)return toast('IP dan port wajib diisi');
if(btn)btn.disabled=true;if(msg)msg.textContent='Menyimpan...';
try{await fbDb.collection('news').doc('site-settings').set(data,{merge:true});if(typeof window.applySiteSettings==='function')window.applySiteSettings(data);if(msg)msg.textContent='Tersimpan. Pengunjung akan melihat perubahan ini.';toast('Pengaturan situs disimpan')}
catch(error){if(msg)msg.textContent='Gagal menyimpan: '+(error.message||error);toast('Gagal menyimpan pengaturan')}
finally{if(btn)btn.disabled=false}
});
window.loginNav=loginFirebase;window.logoutNav=logoutFirebase;window.openAdminPanelNav=()=>openAdminPanel('site');
if(fbReady()){initFirebase();if(fbAuth)fbAuth.onAuthStateChanged(updateAuthUI)}

// Boot app setelah semua script (data + app + news) siap
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startApp);
else startApp();
