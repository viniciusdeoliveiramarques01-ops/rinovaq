const form=document.getElementById('searchForm'),input=document.getElementById('query');
const resultsForm=document.getElementById('resultsSearchForm'),resultsInput=document.getElementById('resultsQuery');
const hero=document.getElementById('hero'),workspace=document.getElementById('workspace');
const resultsBox=document.getElementById('results'),answerBox=document.getElementById('aiAnswer'),toast=document.getElementById('toast');
const aiCompact=document.getElementById('aiCompact');
let lastResults=[],lastImages=[],currentQuery='',currentMode='all';
function notify(msg){toast.textContent=msg;toast.classList.add('show');setTimeout(()=>toast.classList.remove('show'),4200)}
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function host(u){try{return new URL(u).hostname.replace(/^www\./,'')}catch{return u||''}}
function setTab(mode){currentMode=mode;document.querySelectorAll('#searchTabs button').forEach(b=>b.classList.toggle('active',b.dataset.mode===mode));}
function renderKnowledge(q,items,images){
 const title=document.getElementById('knowledgeTitle'),sub=document.getElementById('knowledgeSubtitle'),txt=document.getElementById('knowledgeText'),visual=document.getElementById('knowledgeVisual'),links=document.getElementById('knowledgeLinks');
 title.textContent=q;sub.textContent=items[0]?host(items[0].url):'Informações da pesquisa';
 txt.textContent=items[0]?.description||`Veja resultados, páginas e imagens relacionados a ${q}.`;
 if(images?.length){visual.innerHTML=`<img src="${esc(images[0].url)}" alt="Imagem relacionada a ${esc(q)}" loading="lazy">`;}else{visual.innerHTML=`<div class="knowledge-placeholder">${esc((q.trim()[0]||'R').toUpperCase())}</div>`;}
 links.innerHTML=items.slice(0,3).map(x=>`<a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${esc(x.title)} ↗</a>`).join('');
}
function renderResults(items,images,mode){
 lastResults=items;lastImages=images;const count=mode==='images'?images.length:items.length;document.getElementById('resultCount').textContent=`${count} resultados`;
 document.getElementById('resultsTitle').textContent=mode==='images'?'Imagens':mode==='news'?'Notícias':mode==='videos'?'Vídeos':mode==='ai'?'Fontes consultadas pela Akemi':'Resultados da Web';
 if(mode==='images'){
  resultsBox.innerHTML=images.length?`<div class="image-grid">${images.map(x=>`<a class="image-card" href="${esc(x.url)}" target="_blank" rel="noopener noreferrer"><img src="${esc(x.url)}" alt="${esc(x.description||'Imagem do resultado de pesquisa')}" loading="lazy"><span>${esc(x.description||'Abrir imagem')}</span></a>`).join('')}</div>`:'<p class="answer">Nenhuma imagem retornada para esta pesquisa. Tente outro termo.</p>';return;
 }
 resultsBox.innerHTML=items.length?items.map((x,i)=>`<article class="result"><div><span class="result-favicon">${esc((host(x.url)[0]||'W').toUpperCase())}</span><span class="result-url">${esc(host(x.url))}${x.age?' · '+esc(x.age):''}</span></div><a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${esc(x.title)}</a><p>${esc(x.description)}</p></article>`).join(''):'<p class="answer">Nenhum resultado foi encontrado.</p>';
}
async function askAkemi(q,items){
 aiCompact.classList.remove('hidden');answerBox.innerHTML='<div class="loading"><i></i><i></i><i></i> Akemi está analisando as fontes...</div>';
 const a=await fetch('/api/answer',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({query:q,results:items})});const ad=await a.json();if(!a.ok)throw new Error(ad.error||'Não foi possível gerar a resposta.');answerBox.textContent=ad.answer||'Não foi possível gerar uma resposta.';
}
async function runSearch(q,mode='all',withAI=true){
 currentQuery=q;setTab(mode);hero.classList.add('hidden');workspace.classList.remove('hidden');document.getElementById('queryTitle').textContent=q;if(resultsInput)resultsInput.value=q;
 aiCompact.classList.add('hidden');resultsBox.innerHTML='<div class="loading"><i></i><i></i><i></i> Carregando resultados...</div>';document.getElementById('knowledgeTitle').textContent=q;document.getElementById('knowledgeText').textContent='Buscando informações relacionadas...';document.getElementById('knowledgeVisual').innerHTML='<div class="knowledge-placeholder">R</div>';window.scrollTo({top:0,behavior:'smooth'});
 try{
  const r=await fetch('/api/search',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({query:q,mode:mode==='ai'?'all':mode})});const d=await r.json();if(!r.ok)throw new Error(d.error||'Não foi possível pesquisar.');
  lastResults=d.results||[];lastImages=d.images||[];renderResults(lastResults,lastImages,mode==='ai'?'all':mode);renderKnowledge(q,lastResults,lastImages);
  if(mode==='ai')await askAkemi(q,lastResults);
 }catch(e){if(mode==='ai')aiCompact.classList.remove('hidden');answerBox.textContent=e.message; if(!lastResults.length&&!lastImages.length)resultsBox.innerHTML='<article class="result"><p>Confira a conexão e as configurações da Tavily no arquivo .env. Para respostas da Akemi, confira também o Gemini.</p></article>';notify(e.message);}
}
form.addEventListener('submit',e=>{e.preventDefault();const q=input.value.trim();if(q)runSearch(q,'all',false)});
document.querySelectorAll('[data-query]').forEach(b=>b.addEventListener('click',()=>{input.value=b.dataset.query;runSearch(b.dataset.query,'all',false)}));
document.querySelectorAll('#searchTabs button').forEach(b=>b.addEventListener('click',()=>{const m=b.dataset.mode;if(m==='more'||m==='tools'){notify('Mais filtros serão adicionados em uma próxima versão.');return;}if(m==='shopping'||m==='shorts'){notify('Esta categoria ainda não está conectada à pesquisa.');return;}if(m!==currentMode)runSearch(currentQuery,m,m==='all'||m==='ai')}));
if(resultsForm)resultsForm.addEventListener('submit',e=>{e.preventDefault();const q=resultsInput.value.trim();if(q)runSearch(q,'all',false)});
document.getElementById('backTop').addEventListener('click',()=>{workspace.classList.add('hidden');hero.classList.remove('hidden');input.value='';input.focus();window.scrollTo({top:0,behavior:'smooth'});});
