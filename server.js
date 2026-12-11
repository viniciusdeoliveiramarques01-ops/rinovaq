// RINOVAQ — backend Node.js sem dependências externas
const http = require('http');
const fs = require('fs');
const path = require('path');
const ENV_FILE = path.join(__dirname, '.env');
if (fs.existsSync(ENV_FILE)) {
  for (const line of fs.readFileSync(ENV_FILE, 'utf8').split(/\r?\n/)) {
    const t=line.trim(); if(!t || t.startsWith('#')) continue;
    const i=t.indexOf('='); if(i<1) continue;
    const k=t.slice(0,i).trim(); let v=t.slice(i+1).trim();
    if((v.startsWith('"')&&v.endsWith('"'))||(v.startsWith("'")&&v.endsWith("'"))) v=v.slice(1,-1);
    if(!process.env[k]) process.env[k]=v;
  }
}
const PORT=process.env.PORT||3000;
const TAVILY_API_KEY=process.env.TAVILY_API_KEY;
const GEMINI_API_KEY=process.env.GEMINI_API_KEY;
const GEMINI_MODEL=process.env.GEMINI_MODEL||'gemini-3.5-flash-lite';
const ROOT=path.join(__dirname,'public');
function send(res,status,body,type='application/json; charset=utf-8'){
  res.writeHead(status,{'Content-Type':type,'Access-Control-Allow-Origin':'*'});
  res.end(type.startsWith('application/json')?JSON.stringify(body):body);
}
function readBody(req){return new Promise((resolve,reject)=>{let d='';req.on('data',c=>{d+=c;if(d.length>1e6)reject(new Error('Payload muito grande.'));});req.on('end',()=>{try{resolve(JSON.parse(d||'{}'));}catch{reject(new Error('JSON inválido.'));}});req.on('error',reject);});}
async function searchWeb(q,mode='all'){
  if(!TAVILY_API_KEY) throw new Error('Configure TAVILY_API_KEY no arquivo .env.');
  const body={api_key:TAVILY_API_KEY,query:q,search_depth:'basic',max_results:8,include_answer:false,include_images:true};
  if(mode==='images') body.include_images=true;
  if(mode==='news') body.topic='news';
  if(mode==='videos'){body.query=`${q} vídeos`;body.include_domains=['youtube.com','youtu.be','vimeo.com'];}
  const r=await fetch('https://api.tavily.com/search',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  const data=await r.json().catch(()=>({}));
  if(!r.ok) throw new Error('Falha na busca Tavily: '+(data.detail||data.error||`HTTP ${r.status}`));
  return {results:(data.results||[]).map(x=>({title:x.title||'Resultado',url:x.url,description:x.content||x.snippet||'',age:x.published_date||''})),images:(data.images||[]).map(x=>typeof x==='string'?{url:x,description:''}:{url:x.url,description:x.description||''}).filter(x=>x.url)};
}
const AKEMI_PERSONA=`Você é Akemi, assistente virtual da MARKez IA integrada ao buscador RINOVAQ. Fale em português brasileiro natural, com clareza, simpatia e objetividade. Você é uma IA, não uma pessoa. Não atribua sua criação ao Google; Gemini é apenas uma tecnologia usada nos bastidores. Use os resultados como fontes, cite [1], [2] etc. Não invente fatos ou links. Se as fontes forem insuficientes, avise.`;
function sourcePrompt(q,results){const src=results.map((x,i)=>`[${i+1}] ${x.title}\nURL: ${x.url}\nResumo: ${x.description}`).join('\n\n');return `${AKEMI_PERSONA}\n\nPERGUNTA:\n${q}\n\nFONTES:\n${src||'Nenhuma fonte fornecida.'}\n\nResponda com clareza e cite as fontes numeradas quando usar informações delas.`;}
async function askGemini(prompt){
  if(!GEMINI_API_KEY) throw new Error('Chave Gemini não configurada.');
  const url=`https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;
  const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':GEMINI_API_KEY},body:JSON.stringify({contents:[{role:'user',parts:[{text:prompt}]}],generationConfig:{temperature:0.7,maxOutputTokens:1400}})});
  const d=await r.json().catch(()=>({})); if(!r.ok) throw new Error(d.error?.message||`Gemini HTTP ${r.status}`);
  const a=(d.candidates?.[0]?.content?.parts||[]).map(p=>p.text||'').join('').trim(); if(!a) throw new Error('Gemini retornou uma resposta vazia.'); return a;
}
async function answerWithAI(q,results){
  const prompt=sourcePrompt(q,results);
  if(!GEMINI_API_KEY) throw new Error('Chave Gemini não configurada. Abra o arquivo .env e preencha GEMINI_API_KEY.');
  try {
    return {answer:await askGemini(prompt),provider:'Gemini'};
  } catch(e) {
    const msg=String(e.message||e);
    if(/API key not valid|API_KEY_INVALID|invalid api key|unauthenticated|401|403/i.test(msg)) {
      throw new Error('A autenticação do Gemini foi recusada. Confira se GEMINI_API_KEY contém a chave atual do Google AI Studio, sem aspas ou espaços. Se a chave apareceu em uma imagem, revogue-a e gere outra. Detalhe: '+msg);
    }
    throw new Error('A Akemi não conseguiu consultar o Gemini. Verifique o modelo e a disponibilidade da API. Detalhe: '+msg);
  }
}
const server=http.createServer(async(req,res)=>{
  if(req.method==='OPTIONS'){res.writeHead(204,{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'GET,POST,OPTIONS','Access-Control-Allow-Headers':'Content-Type'});return res.end();}
  if(req.method==='POST'&&(req.url==='/api/search'||req.url==='/api/answer')){
    try{const b=await readBody(req);const q=String(b.query||'').trim();if(!q)return send(res,400,{error:'Digite o que deseja pesquisar.'});if(q.length>500)return send(res,400,{error:'A pesquisa deve ter até 500 caracteres.'});
      if(req.url==='/api/search')return send(res,200,await searchWeb(q,String(b.mode||'all')));
      const results=Array.isArray(b.results)?b.results.slice(0,8):[];return send(res,200,await answerWithAI(q,results));
    }catch(e){return send(res,500,{error:e.message||'Erro interno.'});}
  }
  let p=req.url.split('?')[0];if(p==='/')p='/index.html';const file=path.normalize(path.join(ROOT,p));if(!file.startsWith(ROOT))return send(res,403,{error:'Acesso negado.'});
  fs.readFile(file,(err,data)=>{if(err)return send(res,404,'Página não encontrada.','text/plain; charset=utf-8');const ext=path.extname(file);const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml'};send(res,200,data,types[ext]||'application/octet-stream');});
});
server.listen(PORT,()=>console.log(`RINOVAQ rodando em http://localhost:${PORT}`));
