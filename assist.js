const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,5)
const dd=d=>d?d.split('-').reverse().join('/'):''
const plain=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
const san=x=>String(x??'').replace(/[;\n\r\t]/g,' ').replace(/^(?=[=+@-])/,"'")
const pc=x=>(x*100).toFixed(1)+'%'
const nn=id=>num(val(id).replace(',','.'))
const ses=(k,v)=>{try{if(v!=null)sessionStorage.setItem(k,v);return sessionStorage.getItem(k)}catch(e){return null}}
const FM=d=>new Date(Date.UTC(+d.slice(0,4),+d.slice(5,7),0)).toISOString().slice(0,10)
const baixar=(n,t,m='text/plain',bom='')=>{try{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([bom+t],{type:m+';charset=utf-8'}));a.download=n;document.body.append(a);a.click();a.remove()}catch(e){}}
const emp=()=>cfg.empresas.find(e=>e.id===cfg.emp)||cfg.empresas[0]
const reg=t=>{db.hist.push({t:new Date().toISOString(),por:cfg.eu||'—',txt:t});if(db.hist.length>600)db.hist.splice(0,db.hist.length-600);salvar()}
const tab=(k,d)=>cfg[k]||d
const tabs=(k,l,d)=>`<div class="tabs">${l.map(([v,n])=>bt('tabx',n,k+'|'+v,v===tab(k,d)?'p':'')).join('')}</div>`
const titulo=t=>`<h2 class="tit">${t}</h2>`
const rd=(p,ks)=>Object.fromEntries(ks.map(k=>[k,val(p+k)]))
const sha=async s=>{try{const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}catch(e){let h=5381;for(const c of s)h=(h*33^c.charCodeAt(0))>>>0;return'x'+h}}
let pend='',am='',unl=false,lastHash=location.hash
const dlQuem=()=>{const s=livro(db.ops),n=new Set([...db.contactos.map(c=>c.nome),...s.receber.map(x=>x.nome),...s.pagar.map(x=>x.nome)]);return`<datalist id="dl_quem">${[...n].map(x=>`<option value="${esc(x)}">`).join('')}</datalist>`}
const TEMPLATES={
'Cobrança a cliente':[4,['Confirmar o valor e o documento da dívida','Enviar a mensagem de cobrança (Finanças → Contas)','Combinar por escrito a data de pagamento','Registar o recebimento com o comprovativo','Passou de 15 dias: falar directamente e suspender novo crédito']],
'Pagamento a fornecedor':[4,['Conferir a factura: quantidade, preço, IVA e NIF','Confirmar quem autorizou','Ver se há saldo disponível','Pagar e guardar o comprovativo','Registar em Pagar fornecedor com o nº do documento']],
'Emitir factura':[5,['Confirmar os dados e o NIF do cliente','Emitir no software de facturação validado pela AGT','Conferir o total e o IVA','Enviar ao cliente','Registar a venda no sistema']],
'Reconciliação bancária':[3,['Descarregar o extracto do banco','Colar em Finanças → Tesouraria → Reconciliação','Registar o que está no banco e falta no sistema','Explicar o que está no sistema e falta no banco','Guardar o extracto e a nota das diferenças']],
'Contagem de caixa':[11,['Contar o dinheiro com outra pessoa presente','Comparar com a caixa no sistema','Havendo diferença: registar, reportar e investigar','Assinar a folha de contagem']],
'Processar salários':[10,['Confirmar faltas, horas e adiantamentos','Calcular INSS e IRT (Análise → Calculadora)','Registar o processamento de cada trabalhador','Pagar os líquidos e guardar os comprovativos','Registar o pagamento']],
'Pagar impostos e INSS':[9,['Apurar o valor em Finanças → Impostos','Confirmar o prazo no calendário da AGT ou do INSS','Pagar e guardar o comprovativo','Registar o pagamento']],
'Fecho do mês':[2,['Registar tudo o que falta, com documentos','Reconciliar o banco','Contar a caixa','Cobrar vencidos e planear pagamentos','Gerar o relatório mensal (Relatórios)','Rever os indicadores e explicar os desvios']]}
const PROBLEMAS=[
['O dinheiro no sistema não bate com o que existe',['Conta o dinheiro ou vê o saldo no banco','Regista o que faltava: despesas e recebimentos do dia','Confere se algum registo foi para Caixa em vez de Banco','Procura duplicados em Análise → Alertas','Se sobrar diferença: regista, reporta e investiga']],
['Tenho lucro mas pouco dinheiro',['Finanças → Contas: quanto os clientes ainda devem','Finanças → Posição: quanto está parado em stock','Equipamento e empréstimos reduzem o dinheiro sem serem despesas','Cobra os vencidos e pede sinal nas próximas vendas']],
['O banco não bate com o sistema',['Cola o extracto em Finanças → Tesouraria → Reconciliação','Regista o que está no banco e falta aqui: taxas, juros, depósitos','Confirma o que está aqui e falta no banco: transferências por chegar','Guarda o extracto e escreve a explicação']],
['Um cliente não paga',['Envia a mensagem de cobrança','Propõe data e valor por escrito','Suspende novas vendas a crédito','Regista a ocorrência em Administração','Passados 60 dias, fala com o responsável sobre o que fazer']],
['Os gastos passaram do orçamento',['Finanças → Custos: vê o maior gasto','Separa fixo de variável','Descobre se foi preço, quantidade ou gasto novo','Escreve o desvio e a acção para o mês seguinte']],
['Falta dinheiro na previsão',['Finanças → Tesouraria: vê em que semana fica negativo','Cobra primeiro o que vence antes','Reordena os pagamentos: Estado e salários primeiro','Fala com o fornecedor antes do vencimento, não depois']]]
function agenda(s){
const h=hoje(),a=[],[y,m,dia]=h.split('-').map(Number),inss=-s.b('343'),irt=-s.b('342')
s.receber.filter(x=>x.falta>.5).forEach(x=>a.push({d:x.venc,k:'Cobrar',t:x.nome,v:x.falta,doc:x.doc}))
s.pagar.filter(x=>x.falta>.5).forEach(x=>a.push({d:x.venc,k:'Pagar',t:x.nome,v:x.falta}))
db.tarefas.filter(t=>t.estado!=='concluída'&&t.prazo).forEach(t=>a.push({d:t.prazo,k:t.tipo==='Compromisso'?'Compromisso':'Tarefa',t:t.titulo+(t.resp?' · '+t.resp:'')}))
db.docs.filter(x=>x.venc).forEach(x=>a.push({d:x.venc,k:'Documento',t:`${x.tipo}: ${x.titulo} termina`}))
if(inss>.5)a.push({d:new Date(Date.UTC(y,m-1+(dia<=10?0:1),10)).toISOString().slice(0,10),k:'Imposto',t:'INSS (confirma o prazo)',v:inss})
if(irt>.5)a.push({d:FM(h),k:'Imposto',t:'IRT retido (confirma o prazo na AGT)',v:irt})
return a.sort((x,y)=>x.d.localeCompare(y.d))}
const linhaAg=(x,h)=>{const d=Math.round((Date.parse(x.d)-Date.parse(h))/864e5)
return`<div class="ag"><span class="b k-${x.k}">${x.k}</span><span>${esc(x.t)}<br><small class="${d<0?'x':''}">${d<0?`atrasado ${-d} d`:d===0?'hoje':`${dd(x.d)} · em ${d} d`}</small></span><span>${x.v?kz(x.v):''}</span></div>`+(x.k==='Cobrar'?bt('copiar','Copiar mensagem de cobrança',`Bom dia, ${x.t}. ${d<0?'Venceu':'Vence'} em ${x.d} o valor de ${kz(x.v)}${x.doc?` (doc. ${x.doc})`:''}. Pode confirmar o pagamento e enviar o comprovativo? Obrigado.`.replace(/["<]/g,''),'s'):'')}
const kpi=(n,v,c='')=>`<div class="kpi"><small>${n}</small><b class="${c}">${v}</b></div>`
function painel(){
const s=livro(db.ops),h=hoje(),ag=agenda(s),atr=ag.filter(x=>x.d<h),hj=ag.filter(x=>x.d===h),sem=ag.filter(x=>x.d>h&&x.d<=soma(h,7)),ab=db.tarefas.filter(t=>t.estado!=='concluída').length,al=[...alertas(s)]
if(db.ops.length&&(!cfg.copia||Date.parse(h)-Date.parse(cfg.copia)>7*864e5))al.push('Faz uma cópia de segurança (Mais → Segurança e dados).')
const dt=new Date(h+'T12:00:00').toLocaleDateString('pt-PT',{weekday:'long',day:'numeric',month:'long'})
const T=[['fin','Finanças','Tesouraria e contabilidade'],['adm','Administração','Documentos e processos'],['ops','Operações','Tarefas e acompanhamento'],['agenda','Agenda','Vencimentos e prazos'],['rel','Relatórios','Mapas e análises'],['ana','Análise e apoio','Cálculos e indicadores'],['ass','Assistente','Orientação passo a passo'],['form','Formação','Aprendizagem prática']]
return`<section class="hero"><small>${dt}</small><h2>Olá${cfg.eu?', '+esc(cfg.eu):''}</h2><p>${atr.length?`<b class="x">${atr.length} atrasado(s)</b> · `:''}${hj.length} para hoje · ${sem.length} esta semana · ${ab} tarefa(s) aberta(s)</p>${cfg.modo==='treino'?'<p><small>Estás no Treino: dados de exemplo, separados do real.</small></p>':''}</section>`
+`<div class="kg">${kpi('Dinheiro',kz(s.dinheiro))}${kpi('Lucro',kz(s.lucro),s.lucro<0?'x':'ok')}${kpi('A receber',kz(s.b('31')))}${kpi('Dívidas',kz(s.passivo))}</div>`
+(al.length?card('Alertas',al.slice(0,5).map(a=>`<p class="x">• ${esc(a)}</p>`).join('')):'')
+card('Hoje e atrasos',[...atr.slice(-4),...hj].map(x=>linhaAg(x,h)).join('')||'<p>Nada atrasado nem para hoje.</p>')
+(sem.length?card('Próximos 7 dias',sem.slice(0,6).map(x=>linhaAg(x,h)).join('')+'<a href="#agenda">Ver agenda completa</a>'):'')
+card('O que te pediram?',`${campo('q_t','Escreve e guarda já como tarefa','text')}${bt('rapida','Guardar tarefa','','o')}`)
+`<div class="tiles">${T.map(([r,t,d])=>`<a class="tile" href="#${r}"><b>${t}</b><small>${d}</small></a>`).join('')}</div><a class="tile bar" href="#seg"><b>Base de dados e segurança</b><small>Separação por empresa · Cópias de segurança · Acessos · Histórico</small></a>`}
function fin(){const s=livro(db.ops),t=tab('ft','reg')
return titulo('Finanças')+tabs('ft',[['reg','Registar'],['pos','Posição'],['tes','Tesouraria'],['con','Contas'],['cus','Custos'],['imp','Impostos']],'reg')+({reg:()=>registo(Object.keys(OPS))+diario(s),pos:()=>ferramenta(1,s),tes:()=>ferramenta(2,s),con:()=>ferramenta(3,s),cus:()=>custos(s)+orcamento(s),imp:()=>fiscal(s)+folha()+registo(['salario','pagarsal','pagarimp','pagariva','impind','despesa'])}[t]||(()=>''))()}
const ESTADOS=['por fazer','em curso','bloqueada','concluída']
const TIPOS=[...Object.keys(TEMPLATES),'Compromisso','Outro']
function ops(){
const h=hoje(),f=tab('tf','abertas'),atr=t=>t.estado!=='concluída'&&t.prazo&&t.prazo<h
const l=db.tarefas.filter(t=>f==='todas'||(f==='abertas'?t.estado!=='concluída':f==='atrasadas'?atr(t):t.estado==='concluída')).sort((a,b)=>(a.prazo||'9999').localeCompare(b.prazo||'9999'))
return titulo('Operações')+card('Nova tarefa ou compromisso',`<div class="g">${campo('t_titulo','O que foi pedido?','text')}${campo('t_tipo','Tipo',TIPOS.map(x=>[x,x]),'Outro')}${campo('t_pediu','Quem pediu','text')}${campo('t_resp','Responsável','text')}${campo('t_prazo','Prazo','date')}${campo('t_prio','Prioridade',[['Normal','Normal'],['Alta','Alta'],['Baixa','Baixa']],'Normal')}${campo('t_passos','Passos, um por linha (ao escolher o tipo, aparecem sozinhos)','area')}</div>${bt('novatarefa','Guardar','','p')}<p class="m">${am}</p>`)
+tabs('tf',[['abertas','Abertas'],['atrasadas','Atrasadas'],['concluidas','Concluídas'],['todas','Todas']],'abertas')
+(l.map(t=>{const a=atr(t),p=t.passos||[],ok=p.filter(x=>x.ok).length,tp=TEMPLATES[t.tipo]
return`<section><div class="r"><b>${esc(t.titulo)}</b><span class="b e${ESTADOS.indexOf(t.estado)}">${t.estado}</span></div><small>${esc(t.tipo||'')}${t.pediu?' · Pediu: '+esc(t.pediu):''}${t.resp?' · Resp.: '+esc(t.resp):''}${t.prazo?` · <span class="${a?'x':''}">${a?'atrasada · ':''}${dd(t.prazo)}</span>`:''}${t.prio==='Alta'?' · <b class="x">Alta</b>':''}</small>${p.length?`<div class="pb"><i style="width:${ok/p.length*100}%"></i></div>`+p.map((x,i)=>`<button class="s st ${x.ok?'ok':''}" data-a="passo" data-x="${t.id}_${i}">${x.ok?'✓':'○'} ${esc(x.t)}</button>`).join(''):''}<div class="g">${ESTADOS.map((e,k)=>e===t.estado?'':bt('estado',['Pôr por fazer','Iniciar','Bloquear','Concluir'][k],t.id+'_'+k,k===3?'p':'s')).join('')}${bt('rm',pend==='tarefas_'+t.id?'Confirmar':'Apagar','tarefas_'+t.id,'s')}</div>${tp?`<a href="#m${tp[0]}">Ver aula do módulo ${tp[0]}</a>`:''}</section>`}).join('')||card('','<p>Nenhuma tarefa aqui.</p>'))}
const TDOC=['Contrato','Factura','Recibo','Comprovativo','Licença ou alvará','Seguro','Outro']
const rm=(c,id)=>bt('rm',pend===c+'_'+id?'Confirmar':'Apagar',c+'_'+id,'s')
function adm(){
const s=livro(db.ops),t=tab('adt','docs'),q=cfg.q||'',h=hoje(),pq=plain(q)
const dias=d=>Math.round((Date.parse(d)-Date.parse(h))/864e5)
const docH=x=>{const d=x.venc?dias(x.venc):null;return`<div class="r"><span><b>${esc(x.titulo)}</b><br><small>${esc(x.tipo)}${x.entidade?' · '+esc(x.entidade):''}${x.ref?' · nº '+esc(x.ref):''}${x.valor?' · '+kz(num(x.valor)):''}${x.venc?` · <span class="${d<=30?'x':''}">${d<0?'terminou':'termina'} ${dd(x.venc)}</span>`:''}${x.onde?'<br>Onde está: '+esc(x.onde):''}${x.notas?'<br>'+esc(x.notas):''}</small></span><span>${rm('docs',x.id)}</span></div>`}
const conH=c=>{const dv=s.receber.filter(x=>x.nome===c.nome).reduce((a,x)=>a+x.falta,0),dev=s.pagar.filter(x=>x.nome===c.nome).reduce((a,x)=>a+x.falta,0),dg=(c.tel||'').replace(/\D/g,'');return`<div class="r"><span><b>${esc(c.nome)}</b> <span class="b e0">${esc(c.tipo)}</span><br><small>${c.nif?'NIF '+esc(c.nif)+' · ':''}${esc(c.tel||'')}${dg.length>=9?` · <a href="https://wa.me/${dg.length===9?'244'+dg:dg}">WhatsApp</a>`:''}${c.email?' · '+esc(c.email):''}${dv>.5?`<br>Deve-nos <b>${kz(dv)}</b>`:''}${dev>.5?`<br>Devemos <b>${kz(dev)}</b>`:''}${c.notas?'<br>'+esc(c.notas):''}</small></span><span>${rm('contactos',c.id)}</span></div>`}
const ocH=o=>`<div class="r"><span><b>${esc(o.titulo)}</b> <span class="b ${o.estado==='resolvida'?'e3':'e2'}">${o.estado}</span><br><small>${dd(o.data)}${o.resp?' · '+esc(o.resp):''}${o.descr?'<br>'+esc(o.descr):''}</small></span><span>${bt('occ',o.estado==='resolvida'?'Reabrir':'Resolver',o.id,'s')}${rm('ocorr',o.id)}</span></div>`
const hit=(o,ks)=>ks.some(k=>plain(o[k]).includes(pq))
const busca=q?card(`Resultados para "${esc(q)}"`,[...db.docs.filter(x=>hit(x,['titulo','entidade','ref','tipo','notas','onde'])).map(docH),...db.contactos.filter(x=>hit(x,['nome','nif','tel','email','notas'])).map(conH),...db.ocorr.filter(x=>hit(x,['titulo','descr','resp'])).map(ocH),...db.tarefas.filter(x=>hit(x,['titulo','pediu','resp'])).map(x=>`<div class="r"><span>Tarefa: <b>${esc(x.titulo)}</b> <small>(${x.estado})</small></span></div>`)].join('')||'<p>Nada encontrado.</p>'):''
const forms={
docs:`<div class="g">${campo('d_titulo','Título','text')}${campo('d_tipo','Tipo',TDOC.map(x=>[x,x]))}${campo('d_entidade','Cliente ou fornecedor','text')}${campo('d_ref','Nº do documento','text')}${campo('d_data','Data','date',h)}${campo('d_venc','Termina em (validade)','date')}${campo('d_valor','Valor (Kz)','number')}${campo('d_onde','Onde está o ficheiro (pasta, gaveta, link)','text')}${campo('d_notas','Notas','text')}</div>${bt('novodoc','Guardar documento','','p')}<p><small>Guarda a ficha para encontrares depressa. O ficheiro em si fica onde o guardaste.</small></p>`,
cont:`<div class="g">${campo('c_nome','Nome','text')}${campo('c_tipo','Tipo',[['Cliente','Cliente'],['Fornecedor','Fornecedor'],['Outro','Outro']])}${campo('c_nif','NIF','text')}${campo('c_tel','Telefone','text')}${campo('c_email','Email','text')}${campo('c_notas','Notas','text')}</div>${bt('novocont','Guardar contacto','','p')}`,
ocorr:`<div class="g">${campo('o_titulo','O que aconteceu','text')}${campo('o_data','Data','date',h)}${campo('o_resp','Responsável','text')}${campo('o_descr','Detalhes','text')}</div>${bt('novaocc','Guardar ocorrência','','p')}`}
const lista={docs:[...db.docs].sort((a,b)=>b.data.localeCompare(a.data)).map(docH),cont:[...db.contactos].sort((a,b)=>a.nome.localeCompare(b.nome)).map(conH),ocorr:[...db.ocorr].sort((a,b)=>b.data.localeCompare(a.data)).map(ocH)}[t]
return titulo('Administração')+card('Procurar em tudo',`${campo('adm_q','Nome, documento, NIF, ocorrência…','text',q)}${bt('procurar','Procurar','','p')}${q?bt('limpar','Limpar'):''}`)+busca+tabs('adt',[['docs','Documentos'],['cont','Clientes e fornecedores'],['ocorr','Ocorrências']],'docs')+card('Novo registo',forms[t]+`<p class="m">${am}</p>`)+card(`Lista (${lista.length})`,lista.join('')||'<p>Ainda não há registos.</p>')}
function agendaP(){const s=livro(db.ops),h=hoje(),ag=agenda(s),g=[['Atrasado',x=>x.d<h],['Hoje',x=>x.d===h],['Próximos 7 dias',x=>x.d>h&&x.d<=soma(h,7)],['Próximos 30 dias',x=>x.d>soma(h,7)&&x.d<=soma(h,30)],['Mais tarde',x=>x.d>soma(h,30)]]
return titulo('Agenda de vencimentos')+g.map(([n,f])=>{const l=ag.filter(f);return l.length?card(`${n} (${l.length})`,l.map(x=>linhaAg(x,h)).join('')):''}).join('')+(ag.length?'':card('','<p>Sem vencimentos. Regista vendas, compras e tarefas com prazo e aparecem aqui.</p>'))+'<p><small>Cobranças e pagamentos usam o vencimento que registaste. Os impostos são estimativas: confirma na AGT e no INSS.</small></p>'}
const mesDados=(s,m)=>{const r={rec:0,cmv:0,pes:0,out:0};for(const d of s.diario){if(d.o.op==='inicial'||!d.o.data.startsWith(m))continue;for(const[c,D,C]of d.L){if(c==='61'||c==='62')r.rec+=C-D;if(c==='71')r.cmv+=D-C;if(c==='72')r.pes+=D-C;if(c==='75')r.out+=D-C}}return r}
const CALCS={
pct:['Percentagens',[['a','Percentagem %'],['b','Valor']],v=>`${v.a}% de ${kz(v.b)} = <b>${kz(v.b*v.a/100)}</b><br>Valor + ${v.a}%: ${kz(v.b*(1+v.a/100))}<br>Valor − ${v.a}%: ${kz(v.b*(1-v.a/100))}`],
var:['Variação entre dois valores',[['a','Valor antes'],['b','Valor depois']],v=>v.a?`Diferença: <b>${kz(v.b-v.a)}</b> (${((v.b-v.a)/v.a*100).toFixed(1)}%)`:'O valor antes não pode ser zero.'],
mar:['Preço para uma margem',[['a','Custo'],['b','Margem desejada %']],v=>v.b>=0&&v.b<100?`Preço: <b>${kz(v.a/(1-v.b/100))}</b><br>Margem = lucro ÷ preço. Acréscimo sobre o custo (markup): ${(v.b/(100-v.b)*100).toFixed(1)}%`:'A margem tem de ficar entre 0 e 100.'],
iva:['IVA e retenção',[['a','Valor'],['b','Taxa IVA %',14]],v=>`Se ${kz(v.a)} é sem IVA: IVA ${kz(v.a*v.b/100)}, total <b>${kz(v.a*(1+v.b/100))}</b><br>Se já inclui IVA: base ${kz(v.a/(1+v.b/100))}, IVA ${kz(v.a-v.a/(1+v.b/100))}<br>Retenção de 6,5% sobre ${kz(v.a)}: ${kz(v.a*.065)}`],
sal:['Salário (IRT e INSS 2026)',[['a','Salário base'],['b','Subsídio de alimentação'],['c','Subsídio de transporte']],v=>{const x=salario(v.a,v.b,v.c);return linhas([['Total bruto',x.total],['INSS 3%',-x.inss],['Matéria colectável IRT',x.colet],['IRT',-x.irt],['Líquido a receber',x.liq,1],['INSS 8% da empresa',x.pat],['Custo total da empresa',x.custo,1]])}],
prest:['Prestação de empréstimo',[['a','Valor emprestado'],['b','Taxa anual %'],['c','Meses']],v=>{if(!(v.a>0&&v.c>0))return'Preenche valor e meses.';const r=v.b/1200,p=r?v.a*r/(1-(1+r)**-v.c):v.a/v.c;return`Prestação: <b>${kz(p)}</b> por mês<br>Total pago: ${kz(p*v.c)}<br>Juros: ${kz(p*v.c-v.a)}`}],
amo:['Amortização linear',[['a','Valor do bem'],['b','Vida útil (anos)'],['c','Valor residual']],v=>v.b>0?`Por ano: <b>${kz((v.a-v.c)/v.b)}</b><br>Por mês: ${kz((v.a-v.c)/v.b/12)}`:'A vida útil tem de ser maior que zero.'],
cam:['Conversão cambial',[['a','Valor'],['b','Taxa de câmbio (escreve a de hoje)']],v=>`${kz(v.a)} × ${v.b} = <b>${(v.a*v.b).toLocaleString('pt-PT')}</b>`]}
function ana(){const s=livro(db.ops),t=tab('at','ind'),k=tab('ck','pct'),C=CALCS[k]||CALCS.pct
const vistas={ind:()=>indic(s),ale:()=>verificar(s),
cal:()=>card('Calculadora profissional',`<label class="w">Escolhe o cálculo<select id="calc_t">${Object.entries(CALCS).map(([i,c])=>`<option value="${i}"${i===k?' selected':''}>${c[0]}</option>`).join('')}</select></label><div class="g">${C[1].map(([i,r,d])=>campo('k_'+i,r,'number',d??'')).join('')}</div>${bt('calc','Calcular','','p')}<div class="m" id="calc_r"></div>`),
sim:()=>card('Simulador de decisões',`<div class="g">${campo('sim_m','Mês de base','month',hoje().slice(0,7))}${campo('sim_v','Vendas: variação %','text')}${campo('sim_p','Preço: variação %','text')}${campo('sim_c','Custo da mercadoria: variação %','text')}${campo('sim_f','Nova despesa fixa por mês','text')}${campo('sim_s','Novo salário bruto','text')}${campo('sim_d','Dias extra de prazo aos clientes','text')}</div>${bt('sim','Simular','','p')}<div id="sim_r"></div>`)}
return titulo('Análise e apoio')+tabs('at',[['ind','Indicadores'],['ale','Alertas'],['cal','Calculadora'],['sim','Simulador']],'ind')+vistas[t]()}
function ass(){const s=livro(db.ops),h=hoje(),ag=agenda(s).filter(x=>x.d<=soma(h,7)).slice(0,8),al=alertas(s).slice(0,4),g=cfg.guia,q=cfg.aq||'',pq=plain(q)
const res=q?AULAS.flatMap((a,i)=>a.termos.filter(([n,d])=>plain(n+' '+d).includes(pq)).map(([n,d])=>[n,d,i+1])).slice(0,8):[]
return titulo('Assistente')+'<p><small>Orientação por regras, não é inteligência artificial: usa os teus dados e as aulas.</small></p>'
+card('O que fazer agora',(ag.length?ag.map(x=>linhaAg(x,h)).join(''):'<p>Nada urgente nos próximos 7 dias.</p>')+al.map(a=>`<p class="x">• ${esc(a)}</p>`).join(''))
+card('Como faço…?',campo('a_tipo','Escolhe a tarefa',Object.keys(TEMPLATES).map(k=>[k,k]),g||'')+bt('guia','Mostrar passos','','p')+(g&&TEMPLATES[g]?`<ol>${TEMPLATES[g][1].map(p=>`<li>${esc(p)}</li>`).join('')}</ol>${bt('criarguia','Criar tarefa com estes passos','','o')}<a href="#m${TEMPLATES[g][0]}">Ver aula do módulo ${TEMPLATES[g][0]}</a>`:''))
+card('O que significa…?',campo('a_q','Escreve uma palavra (IVA, balanço, margem…)','text',q)+bt('procassist','Procurar','','p')+res.map(([n,d,m])=>`<details open><summary>${esc(n)}</summary><p>${esc(d)}</p><small>Módulo ${m}</small></details>`).join('')+(q&&!res.length?'<p>Não encontrei. Tenta outra palavra.</p>':''))
+card('Algo não bate?',PROBLEMAS.map(([t,p])=>`<details><summary>${t}</summary><ol>${p.map(x=>`<li>${esc(x)}</li>`).join('')}</ol></details>`).join(''))}
function relat(t){const s=livro(db.ops),h=hoje(),n=emp().nome
if(t==='fin')return{n:'relatorio-financeiro',txt:relatorio(s),csv:csv(s).replace(/\t/g,';')}
if(t==='con'){const a=l=>l.filter(x=>x.falta>.5).sort((x,y)=>x.venc.localeCompare(y.venc)),r=a(s.receber),p=a(s.pagar),f=x=>`${x.nome} · doc ${x.doc||'—'} · vence ${x.venc} · ${kz(x.falta)}`,sm=l=>kz(l.reduce((q,x)=>q+x.falta,0))
return{n:'mapa-de-contas',txt:`MAPA DE CONTAS · ${n} · ${h}\n\nA RECEBER: ${sm(r)}\n${r.map(f).join('\n')||'—'}\n\nA PAGAR: ${sm(p)}\n${p.map(f).join('\n')||'—'}`,csv:['Tipo;Entidade;Documento;Data;Vencimento;Em falta',...r.map(x=>['Receber',x.nome,x.doc,x.data,x.venc,Math.round(x.falta)].map(san).join(';')),...p.map(x=>['Pagar',x.nome,x.doc,x.data,x.venc,Math.round(x.falta)].map(san).join(';'))].join('\n')}}
if(t==='adm'){const ab=db.tarefas.filter(x=>x.estado!=='concluída'),at=ab.filter(x=>x.prazo&&x.prazo<h),oc=db.ocorr.filter(x=>x.estado!=='resolvida'),dv=db.docs.filter(x=>x.venc&&x.venc<=soma(h,60)).sort((x,y)=>x.venc.localeCompare(y.venc))
return{n:'relatorio-administrativo',txt:`RELATÓRIO ADMINISTRATIVO · ${n} · ${h}\n\n1. Tarefas: ${ab.length} abertas, ${at.length} atrasadas, ${db.tarefas.length-ab.length} concluídas.\n${ab.map(x=>`- [${x.estado}] ${x.titulo}${x.resp?' · '+x.resp:''}${x.prazo?' · prazo '+x.prazo:''}`).join('\n')}\n\n2. Ocorrências abertas: ${oc.length}\n${oc.map(x=>`- ${x.data} ${x.titulo}${x.resp?' ('+x.resp+')':''}`).join('\n')}\n\n3. Documentos a terminar em 60 dias: ${dv.length}\n${dv.map(x=>`- ${x.tipo}: ${x.titulo} · ${x.venc}`).join('\n')}\n\n4. Contactos: ${db.contactos.filter(x=>x.tipo==='Cliente').length} clientes, ${db.contactos.filter(x=>x.tipo==='Fornecedor').length} fornecedores.`,csv:['Tarefa;Tipo;Estado;Pediu;Responsável;Prazo',...db.tarefas.map(x=>[x.titulo,x.tipo,x.estado,x.pediu,x.resp,x.prazo].map(san).join(';'))].join('\n')}}
const de=cfg.ra_de||soma(h,-7),ate=cfg.ra_ate||h,l=db.hist.filter(x=>x.t.slice(0,10)>=de&&x.t.slice(0,10)<=ate),q={};l.forEach(x=>q[x.por]=(q[x.por]||0)+1)
const hr=x=>new Date(x.t).toLocaleString('pt-PT',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})
return{n:'resumo-de-actividade',txt:`RESUMO DE ACTIVIDADE · ${n} · ${dd(de)} a ${dd(ate)}\n${l.length} acção(ões). Por pessoa: ${Object.entries(q).map(([k,v])=>`${k} ${v}`).join(', ')||'—'}\n\n${l.map(x=>`${hr(x)} · ${x.por} · ${x.txt}`).join('\n')}`,csv:['Data;Quem;Acção',...l.map(x=>[hr(x),x.por,x.txt].map(san).join(';'))].join('\n')}}
function rel(){const t=tab('rt','fin'),r=relat(t)
return titulo('Relatórios')+tabs('rt',[['fin','Financeiro'],['con','Contas'],['adm','Administrativo'],['act','Actividade']],'fin')
+(t==='act'?card('Período',`<div class="g">${campo('ra_de','De','date',cfg.ra_de||soma(hoje(),-7))}${campo('ra_ate','Até','date',cfg.ra_ate||hoje())}</div>${bt('filtraact','Aplicar','','p')}`):'')
+card('Pré-visualização',`<textarea id="saida" rows="14" readonly>${esc(r.txt)}</textarea><div class="g">${bt('copsaida','Copiar texto')}${bt('dltxt','Descarregar .txt',r.n)}${bt('dlcsv','Descarregar Excel (.csv)',t)}${bt('cpcsv','Copiar para colar no Excel',t)}${bt('pdf','Guardar como PDF','','p')}</div><p><small>Descarregar e PDF funcionam na versão do GitHub. Dentro do Claude o telemóvel pode bloquear: usa Copiar.</small></p>`)}
function seg(){const cur=cfg.emp,hr=x=>new Date(x.t).toLocaleString('pt-PT',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})
return titulo('Segurança e dados')
+card('Empresas (dados separados)',cfg.empresas.map(e=>`<div class="r"><span>${esc(e.nome)}${e.id===cur?' <b class="ok">· activa</b>':''}</span><span>${e.id===cur?'':bt('emp','Abrir',e.id,'s')}</span></div>`).join('')+`<div class="g">${campo('ne_nome','Nova empresa','text')}${campo('re_nome','Nome da empresa activa','text',emp().nome)}</div><div class="g">${bt('novaemp','Criar empresa','','p')}${bt('renemp','Guardar nome')}</div>${cur!=='treino'?bt('delemp',pend==='delemp'?'Toca outra vez: apaga a empresa activa e os seus dados':'Apagar empresa activa'):''}<p><small>Cada empresa tem os seus dados. O Treino nunca se mistura com o real.</small></p>`)
+card('Quem usa',campo('eu','O teu nome (fica em cada registo e no histórico)','text',cfg.eu)+bt('eu','Guardar nome'))
+card('Acesso (PIN)',(cfg.pin?`<p class="ok">PIN activo.</p>${campo('pin0','PIN actual','password')}${bt('pinoff','Retirar PIN')}`:`<div class="g">${campo('pin1','Novo PIN (4 a 8 números)','password')}${campo('pin2','Repetir PIN','password')}</div>${bt('pinset','Activar PIN','','p')}`)+`<p class="m">${am}</p><p><small>Bloqueio simples contra olhares curiosos. Não encripta os dados. Se esqueceres o PIN, só limpando os dados do site: faz a cópia antes.</small></p>`)
+card('Cópia de segurança',`<p>Os dados ficam só neste aparelho. Última cópia: <b>${cfg.copia?dd(cfg.copia):'nunca'}</b>. Faz uma por semana e guarda fora do telemóvel.</p><div class="g">${bt('exportar','Copiar cópia','','p')}${bt('dlbackup','Descarregar .json')}</div><textarea id="saida" rows="4" placeholder="Para restaurar: cola aqui o texto da cópia ou escolhe o ficheiro"></textarea><input type="file" id="fimp" accept=".json,.txt">${bt('importar','Restaurar (substitui os dados)')}${bt('apagar',armado==='a'?'Toca outra vez: apaga tudo desta empresa':'Apagar os dados desta empresa')}<p class="m" id="seg_r">${msg}</p>`)
+card('Histórico de actividades',db.hist.slice(-40).reverse().map(x=>`<div class="r"><span>${esc(x.txt)}<br><small>${hr(x)} · ${esc(x.por)}</small></span></div>`).join('')||'<p>Ainda sem actividade.</p>'+'<p><small>O nome vem do campo "Quem usa": serve para organização, não prova quem fez.</small></p>')}
function impl(){return titulo('Como implementar numa empresa')+EMPRESAS.map(([t,a,b,c,d])=>card(t,`<p><b>Base:</b> ${a}</p><p><b>Controlo:</b> ${b}</p><p><b>Prioridade:</b> ${c}</p><p><b>Arranque:</b> ${d}</p>`)).join('')
+card('Em qualquer empresa: primeiro dia','<ol><li>Pede autorização para usar ferramentas com dados da empresa.</li><li>Cria a empresa em Segurança e regista os saldos iniciais com prova.</li><li>Lista quem deve e a quem se deve.</li><li>Combina quem autoriza cada pagamento.</li><li>Regista todos os dias e faz cópia à semana.</li><li>No fim do mês: reconciliar e gerar o relatório.</li></ol><p><b>Limite:</b> sistema de apoio num só aparelho, sem contas de utilizador. Não é software certificado nem substitui contabilista.</p>')
+card('O teu CV (só o que já provaste)',(AULAS.map((_,i)=>nota(i)>=4?`<p>• ${CV[i]}</p>`:'').join('')||'<p>Ainda nada. Uma linha aparece quando acertares 4 de 5 no teste do módulo.</p>')+`<p>Antes de a escrever, explica o tema em voz alta sem olhar.</p>${bt('cv','Copiar linhas')}`)}
const mais=()=>titulo('Mais')+[['rel','Relatórios','Mapas, PDF e Excel'],['ana','Análise e apoio','Indicadores, alertas, calculadora, simulador'],['ass','Assistente','O que fazer e como fazer'],['form','Formação','12 módulos, testes e missões'],['impl','Como implementar numa empresa','Regional, nacional, multinacional'],['seg','Segurança e dados','Empresas, PIN, cópias, histórico']].map(([h,t,d])=>`<a class="it" href="#${h}"><span><b>${t}</b><br><small>${d}</small></span><span>›</span></a>`).join('')
Object.assign(VISTAS,{inicio:painel,fin,adm,ops,agenda:agendaP,rel,ana,ass,seg,impl,mais});delete VISTAS.trabalho
const cria=(col,campos,pre,msgErro,obrig,extra)=>{const o=rd(pre,campos);if(!o[obrig]){am=msgErro;return}db[col].push({id:uid(),...o,...extra});am=''}
Object.assign(ACOES,{
tabx:x=>{const[k,v]=x.split('|');cfg[k]=v;salvar()},
rapida:()=>{const t=val('q_t');if(!t)return;db.tarefas.push({id:uid(),titulo:t,tipo:'Outro',estado:'por fazer',passos:[],criada:hoje()});reg('Tarefa criada: '+t)},
novatarefa:()=>{const t=rd('t_',['titulo','tipo','pediu','resp','prazo','prio']);if(!t.titulo){am='Escreve o que foi pedido.';return}db.tarefas.push({id:uid(),...t,estado:'por fazer',passos:val('t_passos').split('\n').map(x=>x.trim()).filter(Boolean).map(x=>({t:x,ok:false})),criada:hoje()});am='';reg('Tarefa criada: '+t.titulo)},
estado:x=>{const[id,k]=x.split('_'),t=db.tarefas.find(y=>y.id===id);if(!t||!ESTADOS[+k])return;t.estado=ESTADOS[+k];if(+k===3)t.fim=hoje();reg(`Tarefa "${t.titulo}": ${t.estado}`)},
passo:x=>{const[id,i]=x.split('_'),t=db.tarefas.find(y=>y.id===id);if(!t||!t.passos[+i])return;t.passos[+i].ok=!t.passos[+i].ok;salvar()},
rm:x=>{const[c,id]=x.split('_');if(!['tarefas','docs','contactos','ocorr'].includes(c))return;if(pend!==x){pend=x;return}const it=db[c].find(y=>y.id===id);db[c]=db[c].filter(y=>y.id!==id);pend='';reg(`Apagado: ${it?.titulo||it?.nome||''}`)},
novodoc:()=>{cria('docs',['titulo','tipo','entidade','ref','data','venc','valor','onde','notas'],'d_','Escreve o título do documento.','titulo');if(!am)reg('Documento guardado: '+val('d_titulo'))},
novocont:()=>{cria('contactos',['nome','tipo','nif','tel','email','notas'],'c_','Escreve o nome.','nome');if(!am)reg('Contacto guardado: '+val('c_nome'))},
novaocc:()=>{cria('ocorr',['titulo','data','resp','descr'],'o_','Escreve o que aconteceu.','titulo',{estado:'aberta'});if(!am)reg('Ocorrência registada: '+val('o_titulo'))},
occ:x=>{const o=db.ocorr.find(y=>y.id===x);if(o){o.estado=o.estado==='resolvida'?'aberta':'resolvida';reg(`Ocorrência "${o.titulo}": ${o.estado}`)}},
procurar:()=>{cfg.q=val('adm_q');salvar()},limpar:()=>{cfg.q='';salvar()},
guia:()=>{cfg.guia=val('a_tipo');salvar()},procassist:()=>{cfg.aq=val('a_q');salvar()},
criarguia:()=>{const t=TEMPLATES[cfg.guia];if(!t)return;db.tarefas.push({id:uid(),titulo:cfg.guia,tipo:cfg.guia,estado:'por fazer',passos:t[1].map(x=>({t:x,ok:false})),criada:hoje()});reg('Tarefa criada: '+cfg.guia);location.hash='ops'},
filtraact:()=>{cfg.ra_de=val('ra_de');cfg.ra_ate=val('ra_ate');salvar()},
emp:x=>{if(!cfg.empresas.some(e=>e.id===x))return;salvar();cfg.emp=x;cfg.modo=x==='treino'?'treino':'real';db=carregar();gravar('tc_cfg',cfg);msg=''},
novaemp:()=>{const n=val('ne_nome').slice(0,40);if(!n)return;const id='e'+Date.now().toString(36);cfg.empresas.push({id,nome:n});ACOES.emp(id);reg('Empresa criada: '+n)},
renemp:()=>{const n=val('re_nome').slice(0,40);if(n){emp().nome=n;salvar()}},
delemp:()=>{if(cfg.emp==='treino')return;if(pend!=='delemp'){pend='delemp';return}const id=cfg.emp;cfg.empresas=cfg.empresas.filter(e=>e.id!==id);try{localStorage.removeItem('tc_'+id)}catch(e){}pend='';ACOES.emp('treino')}})
const _reg=ACOES.registar,_des=ACOES.desfazer
ACOES.registar=()=>{const n=db.ops.length,r=_reg();if(db.ops.length>n){const o=db.ops.at(-1);reg(`${OPS[o.op][0]}${o.quem?' · '+o.quem:''} · ${kz(o.preco!=null?num(o.qtd)*num(o.preco):num(o.valor))}`)}return r}
ACOES.desfazer=()=>{const n=db.ops.length,r=_des();if(db.ops.length<n)reg('Desfez o último registo financeiro');return r}
const pacote=()=>{salvar();return JSON.stringify({v:2,t:new Date().toISOString(),cfg:{empresas:cfg.empresas,eu:cfg.eu,feito:cfg.feito},dbs:Object.fromEntries(cfg.empresas.map(e=>[e.id,ler('tc_'+e.id,null)||vazio()]))})}
const okdb=x=>x&&Array.isArray(x.ops)&&x.ops.every(o=>OPS[o.op]&&typeof o.data==='string')
const ra=(id,h)=>{const el=$(id);if(el)el.textContent=h}
Object.assign(PARCIAIS,{
exportar:()=>{copiar(pacote());cfg.copia=hoje();reg('Cópia de segurança copiada')},
dlbackup:()=>{baixar(`copia-assistente-${hoje()}.json`,pacote(),'application/json');cfg.copia=hoje();reg('Cópia de segurança descarregada')},
importar:()=>{try{const d=JSON.parse(val('saida')),cheia=d&&d.dbs&&d.cfg
if(cheia?!(Array.isArray(d.cfg.empresas)&&d.cfg.empresas.every(e=>/^[a-z0-9]+$/i.test(e.id)&&typeof e.nome==='string')&&Object.values(d.dbs).every(okdb)):!okdb(d))throw 0
if(pend!=='imp'){pend='imp';return ra('seg_r','Isto substitui os dados. Toca outra vez em Restaurar para confirmar.')}
pend=''
if(cheia){for(const e of d.cfg.empresas)gravar('tc_'+e.id,{...vazio(),...d.dbs[e.id]});cfg.empresas=d.cfg.empresas;if(!cfg.empresas.some(e=>e.id==='treino'))cfg.empresas.unshift({id:'treino',nome:'Treino'});if(!cfg.empresas.some(e=>e.id===cfg.emp))cfg.emp='treino';cfg.modo=cfg.emp==='treino'?'treino':'real';cfg.feito=d.cfg.feito||cfg.feito;db=carregar()}else db={...vazio(),...d}
salvar();msg='Dados restaurados.';desenhar()}catch(e){pend='';ra('seg_r','O texto colado não é uma cópia válida.')}},
dltxt:x=>baixar(`${x}-${hoje()}.txt`,$('saida').value),
dlcsv:x=>baixar(`${relat(x).n}-${hoje()}.csv`,relat(x).csv,'text/csv','\ufeff'),
cpcsv:x=>copiar(relat(x).csv.replace(/;/g,'\t')),
pdf:()=>{$('imp').textContent=$('saida').value;try{print()}catch(e){}},
calc:()=>{const k=tab('ck','pct');$('calc_r').innerHTML=CALCS[k][2]({a:nv('k_a'),b:nv('k_b'),c:nv('k_c')})},
sim:()=>{const s=livro(db.ops),m=val('sim_m')||hoje().slice(0,7),r=mesDados(s,m);if(!r.rec)return $('sim_r').innerHTML='<p>Sem receitas registadas nesse mês. Escolhe outro mês.</p>'
const v=nn('sim_v')/100,p=nn('sim_p')/100,c=nn('sim_c')/100,rec1=r.rec*(1+v)*(1+p),cmv1=r.cmv*(1+v)*(1+c),pes1=r.pes+nn('sim_s')*1.08,out1=r.out+nn('sim_f'),l0=r.rec-r.cmv-r.pes-r.out,l1=rec1-cmv1-pes1-out1
$('sim_r').innerHTML=tabela(['','Agora','Simulado'],[['Receitas',kz(r.rec),kz(rec1)],['Custo da mercadoria',kz(r.cmv),kz(cmv1)],['Pessoal',kz(r.pes),kz(pes1)],['Outros gastos',kz(r.out),kz(out1)],['<b>Resultado</b>',`<b>${kz(l0)}</b>`,`<b class="${l1>=l0?'ok':'x'}">${kz(l1)}</b>`],['Margem',pc(l0/r.rec),rec1?pc(l1/rec1):'—']])+`<p>A decisão ${l1>=l0?'melhora':'piora'} o resultado em <b>${kz(Math.abs(l1-l0))}</b> por mês.</p>`+(nn('sim_d')?`<p>Prazo maior: cerca de ${kz(rec1/30*nn('sim_d'))} ficam presos nos clientes. Confirma se a caixa aguenta.</p>`:'')+'<p><small>Estimativa simples: assume que o resto fica igual.</small></p>'},
pinset:async()=>{const a=val('pin1'),b=val('pin2');if(!/^\d{4,8}$/.test(a)){am='O PIN tem 4 a 8 números.';return desenhar()}if(a!==b){am='Os dois PIN são diferentes.';return desenhar()}cfg.salt=uid();cfg.pin=await sha(cfg.salt+a);unl=true;am='PIN activo.';reg('PIN activado');desenhar()},
pinoff:async()=>{if(await sha((cfg.salt||'')+val('pin0'))!==cfg.pin){am='PIN actual errado.';return desenhar()}delete cfg.pin;am='PIN retirado.';reg('PIN retirado');desenhar()}})
const bloq=()=>{$('lock').hidden=!(cfg.pin&&!unl&&!ses('tc_unl'))}
$('lkb').onclick=async()=>{if(await sha((cfg.salt||'')+$('lk').value)===cfg.pin){unl=true;ses('tc_unl','1');$('lk').value='';$('lkm').textContent='';bloq()}else $('lkm').textContent='PIN errado.'}
$('lk').onkeydown=e=>{if(e.key==='Enter')$('lkb').click()}
document.addEventListener('click',e=>{const b=e.target.closest('button[data-a]');if(b&&!['rm','importar','delemp'].includes(b.dataset.a))pend=''},true)
document.addEventListener('change',e=>{const i=e.target.id
if(i==='t_tipo'){const t=TEMPLATES[e.target.value];$('t_passos').value=t?t[1].join('\n'):''}
if(i==='calc_t'){cfg.ck=e.target.value;salvar();desenhar()}
if(i==='fimp'&&e.target.files[0])e.target.files[0].text().then(t=>{$('saida').value=t})})
const NAV={inicio:'inicio',fin:'fin',adm:'adm',ops:'ops',agenda:'ops'}
const _d=desenhar
desenhar=function(){if(lastHash!==location.hash){am='';pend='';lastHash=location.hash}
try{_d()}catch(e){$('app').innerHTML=card('Erro',`<p class="x">${esc(e.message)}</p>`)}
const k=NAV[location.hash.slice(1)||'inicio']||'mais'
document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('on',a.getAttribute('href')==='#'+k))
bloq()}
