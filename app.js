const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const brl=n=>Number(n).toLocaleString('pt-BR',{style:'currency',currency:'BRL',maximumFractionDigits:0});
const DAY=864e5, CATS=['Arte / Entretenimento','Casa / Moradia','Educação / Aprendizagem','Empreendedorismo / Empresas','Esportes / Atletas','Eventos / Comemorações','Fome / Desnutrição','Projetos Sociais / Voluntariado','Saúde / Tratamentos','Sonhos / Outros','Tragédias / Desastres / Acidentes','Viagens'];
const now=Date.now();
const seed=[
{id:'ex1',ex:1,title:'Novo telhado para a biblioteca do bairro',desc:'A biblioteca comunitária recebe mais de 200 crianças por semana, mas o telhado cede a cada chuva forte e já perdemos livros.\n\nCom a meta, trocamos as telhas e o forro e voltamos a abrir aos sábados.',goal:12000,raised:7350,cat:'Educação',org:'Associação Leitura Viva',end:now+18*DAY,donors:[{n:'Marta',v:100,m:'Contem comigo!'},{n:'Anônimo',v:50,m:''}]},
{id:'ex2',ex:1,title:'Cirurgia do Thor, cão resgatado',desc:'Thor foi encontrado ferido na estrada e precisa de uma cirurgia na pata traseira. O valor cobre a operação, os exames e duas semanas de recuperação.',goal:4500,raised:3980,cat:'Animais',org:'Patas Unidas',end:now+6*DAY,donors:[{n:'Rafael',v:200,m:'Melhoras, Thor!'}]},
{id:'ex3',ex:1,title:'Cestas básicas para o inverno',desc:'Queremos montar 80 cestas básicas para famílias da vizinhança durante os meses mais frios. Cada R$ 100 viram uma cesta completa.',goal:8000,raised:2140,cat:'Cestas básicas para famílias de comunidades no final do ano',org:'Grupo Vizinhança Solidária',end:now+30*DAY,donors:[]}
];
let db=null;try{db=JSON.parse(localStorage.getItem('mut2'))}catch(e){}
if(!Array.isArray(db))db=[];
let store=null;
(async()=>{try{
 if(!window.claude||!claude.use)return;
 store=await claude.use('db');if(!store)return;
 store.collection('campanhas').orderBy('created','desc').onSnapshot(s=>{
  db=s.docs.map(d=>Object.assign({},d.data(),{id:d.id}));
  const a=document.activeElement,h=location.hash.slice(1);
  if(h!=='criar'&&!(a&&a.closest&&a.closest('#app form')))route(true);
 },()=>{});
}catch(e){}})();
async function publish(c){
 publish.ok=false;
 if(store){try{const r=Object.assign({},c);delete r.id;await store.collection('campanhas').doc(c.id).set(r);db.unshift(c);publish.ok=true;return 'Vaquinha publicada e salva em Campanhas. Compartilhe o link!'}catch(e){return 'Não foi possível publicar: é preciso permissão de edição neste site.'}}
 db.unshift(c);save();publish.ok=true;
 return save.ok?'Vaquinha salva em Campanhas neste navegador.':'A vaquinha foi criada, mas a imagem é grande demais para ficar salva neste navegador.';
}
async function patch(c,ch){
 if(store){try{await store.collection('campanhas').doc(c.id).update(ch)}catch(e){return false}}
 Object.assign(c,ch);if(!store)save();return true;
}
const save=()=>{try{localStorage.setItem('mut2',JSON.stringify(db));save.ok=true}catch(e){save.ok=false}};
let filter='Todas',pendImg='',qc='Todas',ql='Todas',qt='',qdone=false;
const nz=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const hit=(c,q)=>{const h=nz(c.title+' '+c.desc+' '+c.org+' '+c.cat);return nz(q).split(/\s+/).filter(Boolean).every(w=>h.includes(w))};
const UFS=[['AC','Acre'],['AL','Alagoas'],['AP','Amapá'],['AM','Amazonas'],['BA','Bahia'],['CE','Ceará'],['DF','Distrito Federal'],['ES','Espírito Santo'],['GO','Goiás'],['MA','Maranhão'],['MT','Mato Grosso'],['MS','Mato Grosso do Sul'],['MG','Minas Gerais'],['PA','Pará'],['PB','Paraíba'],['PR','Paraná'],['PE','Pernambuco'],['PI','Piauí'],['RJ','Rio de Janeiro'],['RN','Rio Grande do Norte'],['RS','Rio Grande do Sul'],['RO','Rondônia'],['RR','Roraima'],['SC','Santa Catarina'],['SP','São Paulo'],['SE','Sergipe'],['TO','Tocantins']];
const opts=(list,cur)=>list.map(k=>{const v=Array.isArray(k)?k[0]:k,t=Array.isArray(k)?k[1]:k;return `<option value="${esc(v)}"${v===cur?' selected':''}>${esc(t)}</option>`}).join('');
const pct=c=>Math.min(100,c.raised/c.goal*100);
const left=c=>Math.ceil((c.end-Date.now())/DAY);
const pic=c=>/^data:image\/(jpeg|png|webp);base64,/.test(c.img||'')?c.img:'';
const leftTxt=c=>{const d=left(c);return d<0?'Encerrada':d===0?'Termina hoje':d===1?'1 dia restante':d+' dias restantes'};
function bricks(p,cls){const f=Math.round(Math.min(100,p)/5);return `<div class="bricks ${p>=100?'done':''} ${cls||''}" role="img" aria-label="${Math.round(p)}% da meta">${Array.from({length:20},(_,i)=>`<i class="${i<f?'on':''}" style="--i:${i}"></i>`).join('')}</div>`}
function listView(){
 const items=qdone?db.filter(c=>(qc==='Todas'||c.cat===qc)&&(ql==='Todas'||c.loc===ql)&&hit(c,qt)):[];
 return `<section class="hero"><h1>Ajude e transforme vidas.</h1>
 <p>Crie uma vaquinha para a sua causa, compartilhe o link e acompanhe a meta crescer tijolo por tijolo.</p>
 <div class="cta"><a class="btn acc" href="#criar">Criar vaquinha</a><a class="btn ghost" href="#lista" data-act="goto">Buscar campanhas</a></div>
 ${bricks(70,'hero')}</section>
 <section class="panel" id="lista" style="margin-top:36px"><h2 style="font-size:28px;margin-bottom:6px">Buscar vaquinhas</h2><p class="meta" style="margin:0 0 16px">Escolha a categoria e a localização para encontrar campanhas.</p>
 <form id="busca" novalidate><label for="qt" style="margin-top:0">Palavra-chave</label><input id="qt" name="qt" type="search" value="${esc(qt)}" placeholder="Busque por título, descrição ou organizador" autocomplete="off"><div class="srow" style="margin-top:12px">
 <div><label for="qc">Categoria</label><select id="qc" name="qc"><option value="Todas">Todas as categorias</option>${opts(CATS,qc)}</select></div>
 <div><label for="ql">Localização</label><select id="ql" name="ql"><option value="Todas">Todas as localizações</option>${opts(UFS,ql)}</select></div>
 <button class="btn">Buscar</button></div></form></section>
 ${qdone?`<h2 class="sec" style="font-size:24px">Resultados (${items.length})</h2>`:''}
 
 ${!qdone?'':items.length?`<div class="grid">${items.map(c=>`<a class="card" href="#c/${esc(c.id)}">${pic(c)?`<img class="cimg" src="${pic(c)}" alt="">`:''}<span class="tag">${esc(c.cat)}</span><h3>${esc(c.title)}</h3><div class="meta">por ${esc(c.org)}${c.loc?' · '+esc(c.loc):''}${c.ex?' · exemplo':''}</div><div style="margin-top:14px">${bricks(pct(c))}</div><div class="nums"><span><strong>${brl(c.raised)}</strong> de ${brl(c.goal)}</span><span class="meta">${leftTxt(c)}</span></div></a>`).join('')}</div>`:`<div class="empty">Nenhuma campanha encontrada com esses filtros. <a href="#criar">Crie a primeira.</a></div>`}`;
}
const canDelete=c=>Boolean(ownerId&&c&&c.owner&&c.owner===ownerId);
async function removeCampaign(c){
 if(!canDelete(c))return false;
 if(store){try{await store.collection('campanhas').doc(c.id).delete()}catch(e){return false}}
 db=db.filter(x=>x.id!==c.id);
 if(!store)save();
 return true;
}
function detailView(id){
 const c=db.find(x=>x.id===id);
 if(!c)return `<div class="empty" style="margin-top:40px">Campanha não encontrada. <a href="#">Voltar às campanhas</a></div>`;
 const open=left(c)>=0;
 return `<div class="two"><div>
 <a href="#" class="meta">‹ Todas as campanhas</a>
 <span class="tag" style="display:block;margin-top:14px">${esc(c.cat)}</span><h1>${esc(c.title)}</h1>
 <div class="meta">Organizada por ${esc(c.org)}${c.loc?' · '+esc(c.loc):''}</div>
 ${pic(c)?`<img class="dimg" src="${pic(c)}" alt="Imagem da campanha ${esc(c.title)}">`:''}
 <div style="margin:22px 0 8px">${bricks(pct(c))}</div>
 <div class="nums"><span><span class="big">${brl(c.raised)}</span> arrecadados de ${brl(c.goal)}</span><span class="meta">${leftTxt(c)}</span></div>
 <h2 class="sec" style="font-size:22px">Sobre a campanha</h2><p class="body">${esc(c.desc)}</p>
 <h2 class="sec" style="font-size:22px">Quem já ajudou (${c.donors.length})</h2><p class="meta">Os valores são informados pelos doadores; o site não confirma pagamentos.</p>
 ${c.donors.length?`<ul class="donors">${c.donors.map(d=>`<li><strong>${esc(d.n)}</strong> doou ${brl(d.v)}${d.m?`<div class="meta">${esc(d.m)}</div>`:''}</li>`).join('')}</ul>`:'<p class="meta">Ainda não há doações. Seja a primeira pessoa a ajudar.</p>'}
 </div>
 <aside class="panel">${open?`<h2 style="font-size:24px">Ajudar com uma doação</h2>
 <form id="donate" data-id="${esc(c.id)}" novalidate>
 <label for="dv">Valor (R$)</label><input id="dv" name="v" type="number" min="1" step="1" inputmode="numeric" placeholder="50">
 <div class="quick">${[20,50,100,200].map(v=>`<button class="chip" type="button" data-act="amt" data-v="${v}">R$ ${v}</button>`).join('')}</div>
 <label for="dn">Seu nome</label><input id="dn" name="n" maxlength="60" value="${esc(me)}" placeholder="Deixe vazio para doar como anônimo">${me?`<div class="hint">Você está doando como ${esc(me)}. Apague o nome para doar como anônimo.</div>`:''}
 <label for="dm">Mensagem (opcional)</label><input id="dm" name="m" maxlength="120">
 <div class="err" id="err" role="alert"></div>
 <button class="btn acc" style="width:100%;margin-top:8px">Continuar para o pagamento</button>
 <p class="hint">${c.pix||normLink(c.link)?'O pagamento vai direto para o organizador. O site não confirma pagamentos.':'Esta campanha ainda não cadastrou uma forma de pagamento.'}</p></form><div id="pixbox"></div>`:`<h2 style="font-size:24px">Campanha encerrada</h2><p class="meta">O prazo terminou, então esta campanha não recebe novas doações.</p>`}
 <button class="btn ghost" style="width:100%;margin-top:16px" data-act="heart" data-id="${esc(c.id)}">♥ Dar um coração (${c.hearts||0})</button><button class="btn ghost" style="width:100%;margin-top:10px" data-act="share">Copiar link da campanha</button>${canDelete(c)?`<button class="btn danger" style="width:100%;margin-top:10px" data-act="delete" data-id="${esc(c.id)}">Excluir minha vaquinha</button><p class="hint" style="text-align:center">Somente o criador desta campanha pode excluí-la.</p>`:''}</aside></div>`;
}
function createView(){pendImg='';
 const min=new Date(now+DAY).toISOString().slice(0,10);
 return `<div class="two"><form class="panel" id="create" novalidate>
 <h1 style="font-size:36px;margin-bottom:6px">Criar vaquinha</h1><p class="meta" style="margin:0">Conte sua história com clareza. Campanhas que explicam como o dinheiro será usado arrecadam mais.</p>
 <label for="t">Título</label><input id="t" name="t" maxlength="90" placeholder="Ex.: Cadeira de rodas para o seu João">
 <label for="d">Descrição</label><textarea id="d" name="d" placeholder="Quem precisa de ajuda, por quê e como o valor será usado."></textarea>
 <label for="g">Meta (R$)</label><input id="g" name="g" type="number" min="100" step="50" inputmode="numeric" placeholder="5000">
 <label for="e">Data limite</label><input id="e" name="e" type="date" min="${min}">
 <label for="c">Categoria</label><select id="c" name="c">${CATS.map(k=>`<option>${esc(k)}</option>`).join('')}</select>
 <label for="pt">Chave Pix (opcional se usar link)</label><select id="pt" name="pt"><option value="">Selecione o tipo de chave</option><option value="cpf">CPF</option><option value="cnpj">CNPJ</option><option value="email">E-mail</option><option value="tel">Telefone</option><option value="evp">Chave aleatória</option></select><input id="pk" name="pk" placeholder="Digite a chave Pix" autocomplete="off" style="margin-top:8px"><div class="hint">Todas as doações vão direto para esta chave. Confira com cuidado: o site não consegue corrigir nem devolver um Pix. O nome do recebedor será o de “Nome de quem organiza”.</div>
 <label for="pl">Link de pagamento (opcional)</label><input id="pl" name="pl" type="url" placeholder="https://..." autocomplete="off"><div class="hint">Aceitamos qualquer link https. Links de PagBank, Mercado Pago, PicPay, Stripe e PayPal aparecem como verificados; os demais mostram um aviso ao doador. Você pode usar a chave Pix, o link ou os dois.</div>
 <label for="l">Localização (estado)</label><select id="l" name="l"><option value="">Selecione o estado</option>${opts(UFS,'')}</select>
 <label for="img">Imagem da vaquinha (opcional)</label><input id="img" type="file" accept="image/*">
 <div class="hint">JPG, PNG ou WebP, até 10 MB. A imagem é reduzida automaticamente.</div>
 <div class="prev" id="prev"></div><button type="button" class="chip" id="rm" data-act="rmimg" hidden>Remover imagem</button>
 <label for="o">Nome de quem organiza</label><input id="o" name="o" maxlength="60" value="${esc(me)}">
 <label style="display:flex;gap:8px;align-items:center;font-weight:400;margin-top:12px"><input type="checkbox" name="ong" style="width:auto"> Sou uma ONG ou instituição</label>
 <div class="err" id="err" role="alert"></div>
 <button class="btn" style="margin-top:8px">Publicar vaquinha</button></form>
 <aside class="panel"><h2 style="font-size:22px">Antes de publicar</h2><p class="meta">Este é um protótipo: sua campanha fica salva em Campanhas e não recebe pagamentos reais.</p></aside></div>`;
}
function arrecadarView(){return `<section class="hero" style="padding-bottom:20px"><h1 style="font-size:clamp(34px,6vw,60px)">Arrecade para o que importa.</h1><p>Crie sua vaquinha em poucos minutos e compartilhe com quem pode ajudar.</p><div class="cta"><a class="btn acc" href="#criar">Crie sua vaquinha</a></div></section>
<div class="grid">${[['1. Conte sua história','Defina título, meta, prazo, categoria e estado, e adicione uma imagem.'],['2. Compartilhe o link','Copie o link da campanha e envie para família, amigos e redes.'],['3. Acompanhe a meta','Veja a barra de tijolos encher a cada doação e quem ajudou.']].map(s=>`<div class="panel"><h3 style="font-size:22px">${s[0]}</h3><p class="meta">${s[1]}</p></div>`).join('')}</div>`}
function sobreView(){return `<section class="hero" style="padding-bottom:20px"><h1 style="font-size:clamp(34px,6vw,60px)">Sobre a Vaquinha do Bem</h1><p>Somos uma plataforma de vaquinhas online para juntar pessoas em torno de causas, sonhos e emergências. Cada campanha mostra a meta, o prazo e quem já ajudou.</p><p>Este site é um protótipo: as doações são simuladas e nenhum pagamento real é processado.</p><div class="cta"><a class="btn acc" href="#doar">Quero doar</a><a class="btn ghost" href="#criar">Criar vaquinha</a></div></section>`}
let lmode='in';
const b64=a=>btoa(String.fromCharCode(...new Uint8Array(a)));
async function hashPw(p,salt){const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(p),'PBKDF2',false,['deriveBits']);return b64(await crypto.subtle.deriveBits({name:'PBKDF2',salt,iterations:150000,hash:'SHA-256'},k,256))}
const users=()=>{try{return JSON.parse(localStorage.getItem('mut_users'))||[]}catch(e){return []}};
const putUsers=u=>{try{localStorage.setItem('mut_users',JSON.stringify(u));return true}catch(e){return false}};
function setMode(m){lmode=m;$('#lname').hidden=m==='in';$('#lcred').hidden=m==='guest';$('#tgu').setAttribute('aria-pressed',m==='guest');$('#tin').setAttribute('aria-pressed',m==='in');$('#tup').setAttribute('aria-pressed',m==='up');$('#lsub').textContent=m==='up'?'Criar conta':'Entrar';$('#lp').autocomplete=m==='in'?'current-password':'new-password';$('#lerr').textContent=''}
async function doLogin(f){
 let le=$('#lerr'),em=f.le.value.trim().toLowerCase(),pw=f.lp.value,nm=f.ln.value.trim();
 if(lmode==='guest'){const g=nm;if(g.length<2){le.textContent='Digite seu nome (mínimo 2 letras).';return}me=g;try{localStorage.setItem('mut_me',me)}catch(x){}f.reset();$('#dlg').close();renderAcct();if(location.hash.startsWith('#c/'))route(true);toast('Bem-vindo(a), '+me+'!');return}
 if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)){le.textContent='Digite um e-mail válido.';return}
 if(pw.length<8){le.textContent='A senha precisa ter pelo menos 8 caracteres.';return}
 if(!(window.crypto&&crypto.subtle)){le.textContent='Este navegador não permite entrar por aqui.';return}
 const u=users(),i=u.findIndex(x=>x.e===em);
 if(lmode==='up'||i<0){
  if(!nm)nm=em.split('@')[0];if(nm.length<2){le.textContent='Digite seu nome (mínimo 2 letras).';return}
  if(i>=0){le.textContent='Já existe uma conta com esse e-mail. Use a aba Entrar.';return}
  const s=crypto.getRandomValues(new Uint8Array(16));
  u.push({e:em,n:nm,s:b64(s),h:await hashPw(pw,s)});
  if(!putUsers(u)){le.textContent='Não foi possível salvar a conta neste navegador.';return}
  me=nm;
 }else{
  if(i<0){le.textContent='E-mail ou senha incorretos.';return}
  const s=Uint8Array.from(atob(u[i].s),c=>c.charCodeAt(0));
  if(await hashPw(pw,s)!==u[i].h){le.textContent='E-mail ou senha incorretos.';return}
  me=u[i].n;
 }
 try{localStorage.setItem('mut_me',me)}catch(x){}
 f.reset();$('#dlg').close();renderAcct();if(location.hash.startsWith('#c/'))route(true);toast((lmode==='up'||i<0?'Conta criada! ':'')+'Bem-vindo(a), '+me+'!');
}
const card=c=>`<a class="card" href="#c/${esc(c.id)}">${pic(c)?`<img class="cimg" src="${pic(c)}" alt="">`:''}<span class="tag">${esc(c.cat)}</span><h3>${esc(c.title)}</h3><div class="meta">por ${esc(c.org)}${c.loc?' · '+esc(c.loc):''} · ♥ ${c.hearts||0}</div><div style="margin-top:14px">${bricks(pct(c))}</div><div class="nums"><span><strong>${brl(c.raised)}</strong> de ${brl(c.goal)}</span><span class="meta">${leftTxt(c)}</span></div></a>`;
const panels=a=>`<div class="grid">${a.map(s=>`<div class="panel"><h3 style="font-size:22px">${s[0]}</h3><p class="meta">${s[1]}</p></div>`).join('')}</div>`;
function extraView(h){
 const head=(t,p)=>`<section class="hero" style="padding-bottom:12px"><h1 style="font-size:clamp(32px,6vw,56px);max-width:none">${t}</h1><p>${p}</p></section>`;
 const grid=a=>`<div class="grid">${a.map(card).join('')}</div>`;
 if(h==='amadas'){const a=db.filter(c=>(c.hearts||0)>0||c.donors.length>0).sort((x,y)=>(y.hearts||0)-(x.hearts||0)||y.donors.length-x.donors.length).slice(0,12);return head('Mais amadas','As vaquinhas que mais receberam corações e doações.')+(a.length?grid(a):`<div class="empty">Ainda não há campanhas amadas. Abra uma vaquinha e toque no coração.</div>`)}
 if(h==='dados')return dataView();
 if(h==='coracoes')return head('Corações','O coração é uma forma gratuita de apoiar uma vaquinha. Cada pessoa pode dar um coração por campanha, e as mais amadas ganham destaque.')+`<div class="cta" style="display:flex;gap:12px;flex-wrap:wrap;margin-bottom:24px"><a class="btn acc" href="#amadas">Ver as mais amadas</a><a class="btn ghost" href="#doar">Escolher uma vaquinha</a></div>`;
 if(h==='causas')return head('Causas','Escolha uma causa para ver as vaquinhas.')+`<div class="grid">${CATS.map((k,i)=>`<a class="card" href="#causa/${i}"><h3 style="font-size:20px">${esc(k)}</h3><div class="meta">${db.filter(c=>c.cat===k).length} vaquinhas</div></a>`).join('')}</div>`;
 if(h==='ongs'){const a=db.filter(c=>c.ong);return head('ONGs','Organizações e instituições que arrecadam pela plataforma.')+(a.length?grid(a):`<div class="empty">Nenhuma ONG cadastrada ainda. Ao criar uma vaquinha, marque “Sou uma ONG ou instituição”.</div>`)}
 if(h==='anuncios')return head('Anúncios','Divulgue sua vaquinha para alcançar mais gente.')+panels([['Compartilhe o link','Abra sua campanha e use “Copiar link da campanha” para enviar por mensagem e redes sociais.'],['Capriche na história','Uma imagem boa e uma descrição clara aumentam a chance de ajuda.'],['Anúncios pagos','Em breve. Ainda não estão disponíveis neste protótipo.']]);
 if(h==='equipes')return head('Equipes','Organize uma vaquinha junto com outras pessoas.')+panels([['Vários organizadores','Convide quem vai cuidar da campanha com você. Em breve.'],['Meta em conjunto','Turmas, grupos e times poderão arrecadar juntos. Em breve.']])+`<div style="margin:24px 0"><a class="btn acc" href="#criar">Criar vaquinha</a></div>`;
 return '';
}
document.addEventListener('click',e=>{if(!e.target.closest('.dd'))document.querySelectorAll('.dd.open').forEach(d=>d.classList.remove('open'))});
document.addEventListener('keydown',e=>{if(e.key==='Escape')document.querySelectorAll('.dd.open').forEach(d=>d.classList.remove('open'))});
function dataView(){const nd=db.reduce((n,c)=>n+(c.donors||[]).length,0);return `<section class="hero" style="padding-bottom:12px"><h1 style="font-size:clamp(32px,6vw,56px);max-width:none">Exportar dados</h1><p>Salve no seu computador as informações do site: ${db.length} campanhas e ${nd} doações.</p></section><div class="grid">${[['Campanhas (.csv)','Planilha com título, descrição, categoria, estado, organizador, meta e valor arrecadado.','campanhas'],['Doações (.csv)','Planilha com doador, valor e mensagem de cada doação.','doacoes'],['Backup completo (.json)','Tudo em um só arquivo, incluindo as imagens das campanhas.','backup']].map(s=>`<div class="panel"><h3 style="font-size:22px">${s[0]}</h3><p class="meta">${s[1]}</p><button class="btn" type="button" data-act="export" data-k="${s[2]}">Baixar</button></div>`).join('')}</div><p class="note">Senhas e contas de acesso não entram nos arquivos.</p>`}
let dl=null;
async function doExport(k){
 if(!dl){try{dl=await claude.use('downloads')}catch(e){}}
 if(!dl){dl={save:async({filename,data})=>{const u=URL.createObjectURL(new Blob([data]));const a=document.createElement('a');a.href=u;a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000)}}}
 const d=new Date().toISOString().slice(0,10),fmt=t=>t?new Date(t).toLocaleDateString('pt-BR'):'';
 const cell=v=>{let s=String(v==null?'':v);if(/^[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'};
 const row=a=>a.map(cell).join(';');
 let name,data;
 if(k==='campanhas'){name='vaquinha-do-bem-campanhas-'+d+'.csv';data='\ufeff'+[row(['ID','Título','Descrição','Categoria','Estado','Organizador','ONG','Meta (R$)','Arrecadado (R$)','Corações','Nº de doações','Data limite','Criada em']),...db.map(c=>row([c.id,c.title,c.desc,c.cat,c.loc||'',c.org,c.ong?'Sim':'Não',c.goal,c.raised,c.hearts||0,(c.donors||[]).length,fmt(c.end),fmt(c.created)]))].join('\r\n')}
 else if(k==='doacoes'){name='vaquinha-do-bem-doacoes-'+d+'.csv';data='\ufeff'+[row(['ID da campanha','Campanha','Doador','Valor (R$)','Mensagem']),...db.flatMap(c=>(c.donors||[]).map(x=>row([c.id,c.title,x.n,x.v,x.m||''])))].join('\r\n')}
 else{name='vaquinha-do-bem-backup-'+d+'.json';data=JSON.stringify({exportadoEm:new Date().toISOString(),campanhas:db},null,1)}
 try{await dl.save({filename:name,data});toast('Arquivo pronto para salvar.')}catch(e){toast(e&&e.code==='declined'?'Download cancelado.':'Não foi possível salvar o arquivo.')}
}
const UFN=Object.fromEntries(UFS);
function normPix(t,v){v=(v||'').trim();
 if(t==='cpf'){const d=v.replace(/\D/g,'');return d.length===11?d:''}
 if(t==='cnpj'){const d=v.replace(/\D/g,'');return d.length===14?d:''}
 if(t==='email')return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)&&v.length<=77?v.toLowerCase():'';
 if(t==='tel'){let d=v.replace(/\D/g,'');if(d.length===10||d.length===11)d='55'+d;return d.length===12||d.length===13?'+'+d:''}
 if(t==='evp')return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v)?v.toLowerCase():'';
 return ''}
function crc16(s){let c=0xFFFF;for(let i=0;i<s.length;i++){c^=s.charCodeAt(i)<<8;for(let j=0;j<8;j++)c=c&0x8000?((c<<1)^0x1021)&0xFFFF:(c<<1)&0xFFFF}return c.toString(16).toUpperCase().padStart(4,'0')}
function pixPayload(c,amt){
 const f=(id,v)=>id+String(v.length).padStart(2,'0')+v;
 const clean=(s,n)=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Za-z0-9 ]/g,'').toUpperCase().trim().slice(0,n)||'NA';
 let p=f('00','01')+f('26',f('00','br.gov.bcb.pix')+f('01',c.pix))+f('52','0000')+f('53','986');
 if(amt>0)p+=f('54',amt.toFixed(2));
 p+=f('58','BR')+f('59',clean(c.org,25))+f('60',clean(UFN[c.loc]||'Brasil',15))+f('62',f('05','***'));
 p+='6304';return p+crc16(p)}
function maskPix(c){const k=c.pix||'',t=c.pixType;
 if(t==='cpf')return '***.'+k.slice(3,6)+'.'+k.slice(6,9)+'-**';
 if(t==='cnpj')return '**.'+k.slice(2,5)+'.***/'+k.slice(8,12)+'-**';
 if(t==='email'){const p=k.split('@');return p[0].slice(0,2)+'***@'+p[1]}
 if(t==='tel')return k.slice(0,5)+'*****'+k.slice(-2);
 return k.slice(0,8)+'-****-****-****-'+k.slice(-4)}
const PAYHOSTS=['pag.ae','pagseguro.uol.com.br','pagbank.com.br','mpago.la','mpago.li','mercadopago.com.br','mercadopago.com','picpay.me','picpay.com','buy.stripe.com','donate.stripe.com','checkout.stripe.com','paypal.me','paypal.com'];
function normLink(v){v=(v||'').trim();if(!v)return '';let u;try{u=new URL(v)}catch(e){return ''}
 if(u.protocol!=='https:'||u.username||u.password||!u.hostname.includes('.'))return '';
 return u.href}
function linkInfo(u){const h=new URL(u).hostname.toLowerCase();
 const verified=PAYHOSTS.some(d=>h===d||h.endsWith('.'+d));
 const spoof=!verified&&/(pagseguro|pagbank|mercadopago|mpago|picpay|paypal|stripe|vakinha|nubank|itau|bradesco|santander)/.test(h);
 return {host:h,verified,spoof}}
let pend=null;
function showPix(c,v,n,m){
 pend={id:c.id,v,n,m};
 let h=`<h3 style="font-size:20px;margin-top:20px">Pague ${brl(v)}</h3><p class="meta">Recebedor: <strong>${esc(c.org)}</strong></p>`;
 if(c.pix){
  const code=pixPayload(c,v);let qr='';
  try{if(typeof qrcode==='function'){const q=qrcode(0,'M');q.addData(code);q.make();qr=`<div class="qr"><img src="${q.createDataURL(5,2)}" alt="QR Code do Pix"></div>`}}catch(e){}
  h+=`<h4 style="margin:16px 0 0">Por Pix</h4>${qr}<p class="meta">Chave: ${esc(maskPix(c))}</p><label for="pc">Pix Copia e Cola</label><textarea id="pc" readonly rows="3" style="min-height:0">${esc(code)}</textarea><button type="button" class="btn ghost" style="width:100%;margin-top:8px" data-act="copypix">Copiar código</button><p class="hint">Abra o app do seu banco, escolha Pix e leia o QR Code ou cole o código. Confira o nome do recebedor antes de confirmar.</p>`;
 }
 const lk=normLink(c.link);
 if(lk){
  const li=linkInfo(lk);
  const warn=li.verified?'':`<p class="note" style="border:1.5px solid var(--err);color:var(--ink);margin-top:8px"><strong>${li.spoof?'Atenção:':'Aviso:'}</strong> ${li.spoof?'o endereço <strong>'+esc(li.host)+'</strong> lembra o nome de um serviço conhecido, mas não é o endereço oficial dele. Pode ser golpe. Só pague se tiver certeza de que confia no organizador.':'este link leva a <strong>'+esc(li.host)+'</strong>, um site que não verificamos. Confira o endereço e só pague se confiar no organizador.'}</p>`;
  h+=`<h4 style="margin:16px 0 0">${c.pix?'Ou por link de pagamento':'Por link de pagamento'}</h4>${warn}<a class="btn" style="display:block;text-align:center;margin-top:8px" href="${esc(lk)}" target="_blank" rel="noopener noreferrer">${li.verified?'Abrir pagamento':'Continuar mesmo assim'} (${esc(li.host)})</a><p class="hint">O link abre em outra aba. Confira o endereço e o nome do recebedor antes de pagar.</p>`;
 }
 h+=`<button type="button" class="btn acc" style="width:100%;margin-top:12px" data-act="paid">Já fiz o pagamento</button>`;
 $('#pixbox').innerHTML=h;$('#pixbox').scrollIntoView({behavior:'smooth',block:'nearest'});
}
function toast(t){const el=$('#toast');el.textContent=t;el.classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(()=>el.classList.remove('show'),2600)}
function route(keep){renderAcct();{const n=$('#mainnav');n&&n.classList.remove('open');document.querySelectorAll('.dd.open').forEach(d=>d.classList.remove('open'))}
 const h=location.hash.slice(1);
 if(h==='doar'){qc='Todas';ql='Todas';qt='';qdone=true}
 if(h.startsWith('causa/')){qc=CATS[+h.slice(6)]||'Todas';ql='Todas';qt='';qdone=true}
 const xv=extraView(h);
 $('#app').innerHTML=xv?xv:h==='criar'?createView():h==='sobre'?sobreView():h==='arrecadar'?arrecadarView():h.startsWith('c/')?detailView(decodeURIComponent(h.slice(2))):listView();
 if(!keep&&!h.startsWith('lista'))window.scrollTo(0,0);if(!keep&&(h==='doar'||h==='buscar'||h.startsWith('causa/'))){const l=$('#lista');l&&l.scrollIntoView();if(h==='buscar'){const q=$('#qt');q&&q.focus()}}
}
let me='',ownerId='';
try{me=localStorage.getItem('mut_me')||'';ownerId=localStorage.getItem('mut_owner_id')||'';if(!ownerId){ownerId='owner_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2);localStorage.setItem('mut_owner_id',ownerId)}}catch(e){}
function renderAcct(){const a=$('#acct');if(!a)return;a.innerHTML=me?`<span class="meta" style="padding:0 6px">Olá, ${esc(me)}</span><button class="lb" type="button" data-act="logout">Sair</button>`:`<button class="lb" type="button" data-act="login">Entrar</button>`}
addEventListener('hashchange',()=>route());
setTimeout(()=>{let seen=false;try{seen=sessionStorage.getItem('mut_seen')==='1';sessionStorage.setItem('mut_seen','1')}catch(e){}if(!me&&!seen){const d=$('#dlg');if(d&&d.showModal){setMode('in');d.showModal();$('#le').focus()}}},400);
document.addEventListener('change',e=>{
 const i=e.target;if(i.id!=='img')return;
 const f=i.files[0],err=$('#err');if(!f)return;
 if(!/^image\//.test(f.type)){err.textContent='Escolha um arquivo de imagem (JPG, PNG ou WebP).';i.value='';return}
 if(f.size>10e6){err.textContent='A imagem passa de 10 MB. Escolha uma menor.';i.value='';return}
 err.textContent='';
 const r=new FileReader();
 r.onload=()=>{const im=new Image();
  im.onload=()=>{const s=Math.min(1,700/Math.max(im.width,im.height)),cv=document.createElement('canvas'),x=cv.getContext('2d');cv.width=Math.round(im.width*s);cv.height=Math.round(im.height*s);x.fillStyle='#fff';x.fillRect(0,0,cv.width,cv.height);x.drawImage(im,0,0,cv.width,cv.height);let q=.75;pendImg=cv.toDataURL('image/jpeg',q);while(pendImg.length>180000&&q>.25){q-=.1;pendImg=cv.toDataURL('image/jpeg',q)}$('#prev').innerHTML=`<img src="${pendImg}" alt="Pré-visualização da imagem">`;$('#rm').hidden=false};
  im.onerror=()=>{err.textContent='Não foi possível ler essa imagem. Tente outro arquivo.';i.value=''};
  im.src=r.result};
 r.readAsDataURL(f)});
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-act]');if(!b)return;
 const a=b.dataset.act;
 if(a==='filter'){filter=b.dataset.k;route();setTimeout(()=>{const l=$('#lista');l&&l.scrollIntoView()},0)}
 else if(a==='amt'){$('#dv').value=b.dataset.v}
 else if(a==='goto'){e.preventDefault();$('#lista').scrollIntoView({behavior:'smooth'})}
 else if(a==='menu'){const n=$('#mainnav'),o=n.classList.toggle('open');b.setAttribute('aria-expanded',o)}
 else if(a==='login'){setMode('in');$('#dlg').showModal();$('#le').focus()}
 else if(a==='logout'){me='';try{localStorage.removeItem('mut_me')}catch(x){}renderAcct();if(location.hash.startsWith('#c/'))route(true);toast('Você saiu.')}
 else if(a==='dd'){const d=b.parentElement,o=!d.classList.contains('open');document.querySelectorAll('.dd.open').forEach(x=>x.classList.remove('open'));d.classList.toggle('open',o);b.setAttribute('aria-expanded',o)}
 else if(a==='delete'){const c=db.find(x=>x.id===b.dataset.id);if(!c)return;if(!canDelete(c)){toast('Somente quem criou a campanha pode excluí-la.');return}if(!confirm('Excluir esta vaquinha? Esta ação não pode ser desfeita.'))return;removeCampaign(c).then(ok=>{if(ok){location.hash='doar';toast('Vaquinha excluída.')}else toast('Não foi possível excluir a vaquinha. Verifique a permissão de edição.')})}
 else if(a==='heart'){const c=db.find(x=>x.id===b.dataset.id);if(!c)return;let hs=[];try{hs=JSON.parse(localStorage.getItem('mut_h'))||[]}catch(x){}
  if(hs.includes(c.id)){toast('Você já deu um coração a esta campanha.');return}
  patch(c,{hearts:(c.hearts||0)+1}).then(ok=>{if(ok){hs.push(c.id);try{localStorage.setItem('mut_h',JSON.stringify(hs))}catch(x){}route(true);toast('Coração enviado!')}else toast('Não foi possível enviar o coração: é preciso permissão de edição neste site.')})}
 else if(a==='paid'){if(!pend)return;const c=db.find(x=>x.id===pend.id);if(!c)return;const p=pend;
  patch(c,{raised:c.raised+p.v,donors:[{n:p.n,v:p.v,m:p.m,pix:1},...c.donors]}).then(ok=>{if(ok){pend=null;route(true);toast('Obrigado! Sua doação de '+brl(p.v)+' foi registrada.')}else toast('Não foi possível registrar a doação: é preciso permissão de edição neste site.')})}
 else if(a==='copypix'){const t=$('#pc');t.select();try{navigator.clipboard.writeText(t.value).then(()=>toast('Código copiado'),()=>toast('Copie o código selecionado'))}catch(x){toast('Copie o código selecionado')}}
 else if(a==='export'){doExport(b.dataset.k)}
 else if(a==='closedlg'){$('#dlg').close()}
 else if(a==='lmode'){setMode(b.dataset.m)}
 else if(a==='google'){$('#lerr').textContent='O login com Google ainda não está disponível neste protótipo. Use e-mail e senha.'}
 else if(a==='rmimg'){pendImg='';$('#prev').innerHTML='';$('#img').value='';b.hidden=true}
 else if(a==='share'){const u=location.href;try{navigator.clipboard.writeText(u).then(()=>toast('Link copiado'),()=>toast('Copie o link na barra do navegador'))}catch(x){toast('Copie o link na barra do navegador')}}
});
document.addEventListener('submit',e=>{
 e.preventDefault();const f=e.target,err=$('#err');
 if(f.id==='login'){doLogin(f);return}
 if(f.id==='busca'){qc=f.qc.value;ql=f.ql.value;qt=f.qt.value.trim();qdone=true;route(true);const l=$('#lista');l&&l.scrollIntoView();return}
 if(f.id==='donate'){
  const c=db.find(x=>x.id===f.dataset.id),v=Math.round(Number(f.v.value));
  if(!(v>=1)){err.textContent='Informe um valor de pelo menos R$ 1.';f.v.focus();return}
  if(!c.pix&&!normLink(c.link)){err.textContent='Esta campanha ainda não cadastrou uma forma de pagamento.';return}showPix(c,v,f.n.value.trim()||'Anônimo',f.m.value.trim());
 }else if(f.id==='create'){
  const t=f.t.value.trim(),d=f.d.value.trim(),g=Number(f.g.value),en=f.e.value?new Date(f.e.value+'T23:59:59').getTime():0,o=f.o.value.trim(),pix=normPix(f.pt.value,f.pk.value),lnk=normLink(f.pl.value);
  const m=t.length<5?['t','Escreva um título com pelo menos 5 letras.']:d.length<30?['d','Descreva a campanha com pelo menos 30 caracteres.']:!(g>=100)?['g','A meta mínima é R$ 100.']:!(en>Date.now())?['e','Escolha uma data limite no futuro.']:!f.l.value?['l','Selecione o estado da campanha.']:(f.pk.value.trim()||f.pt.value)&&!pix?['pk','Escolha o tipo e digite uma chave Pix válida.']:f.pl.value.trim()&&!lnk?['pl','O link precisa ser um endereço completo que comece com https://']:!pix&&!lnk?['pk','Informe uma chave Pix ou um link de pagamento.']:!o?['o','Informe o nome de quem organiza.']:null;
  if(m){err.textContent=m[1];f[m[0]].focus();return}
  const id='u'+Date.now().toString(36);
  const done=publish({id,title:t,desc:d,goal:Math.round(g),raised:0,cat:f.c.value,org:o,end:en,donors:[],img:pendImg,loc:f.l.value,ong:f.ong.checked,pix,pixType:f.pt.value,link:lnk,created:Date.now(),owner:ownerId});
  done.then(m=>{if(publish.ok)location.hash='c/'+id;toast(m)});
 }
});
route();
